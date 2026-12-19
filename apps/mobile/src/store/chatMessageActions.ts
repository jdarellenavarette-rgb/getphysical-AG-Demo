import type { RealtimeChannel } from "@supabase/supabase-js";
import type { CrmChatMessage, MessageReactionRow, MessageRow } from "sodia-core";
import { getSessionUserId, getSupabase } from "../lib/supabase";
import { cleanUpExpiredMessageFiles } from "../services/chatAttachmentService";
import { useCrmMessagingStore } from "./crmMessagingStore";

const UNSENT_PREVIEW = "Message unsent";

type Change = (message: CrmChatMessage) => CrmChatMessage | null;

interface Before {
  message: CrmChatMessage;
  index: number;
}

/** Changes (or, returning null, removes) one message in a chat; returns how and where it was, to put it back. */
function changeMessage(threadId: string, messageId: string, change: Change): Before | undefined {
  const index = (useCrmMessagingStore.getState().threadMessages[threadId] ?? []).findIndex((m) => m.id === messageId);
  const message = useCrmMessagingStore.getState().threadMessages[threadId]?.[index];
  if (!message) return undefined;
  useCrmMessagingStore.setState((state) => {
    const messages = state.threadMessages[threadId] ?? [];
    const next = messages.flatMap((m) => {
      if (m.id !== messageId) return [m];
      const changed = change(m);
      return changed ? [changed] : [];
    });
    const last = next[next.length - 1];
    return {
      threadMessages: { ...state.threadMessages, [threadId]: next },
      // The chat list shows what is now the last message.
      threads:
        messages[messages.length - 1]?.id === messageId
          ? state.threads.map((t) =>
              t.id === threadId
                ? { ...t, lastMessage: !last ? "" : last.unsent ? UNSENT_PREVIEW : last.text || t.lastMessage }
                : t,
            )
          : state.threads,
    };
  });
  return { message, index };
}

/** Puts a message back as it was, in its place, after a change that did not save. */
function restore(threadId: string, { message: before, index }: Before, error: string) {
  useCrmMessagingStore.setState((state) => {
    const messages = state.threadMessages[threadId] ?? [];
    const next = messages.some((m) => m.id === before.id)
      ? messages.map((m) => (m.id === before.id ? before : m))
      : [...messages.slice(0, index), before, ...messages.slice(index)];
    return { threadMessages: { ...state.threadMessages, [threadId]: next }, lastError: error };
  });
}

function errorText(message: string): string {
  if (/EDIT_WINDOW_OVER/.test(message)) return "Messages can only be edited for 48 hours.";
  if (/NOT_AVAILABLE/.test(message)) return "Chats with a business keep their messages.";
  if (/ALREADY_UNSENT|NOT_FOUND/.test(message)) return "That message is no longer there.";
  return "That didn't save. Check your connection and retry.";
}

async function run(
  threadId: string,
  before: Before | undefined,
  call: () => PromiseLike<{ error: { message: string } | null }>,
): Promise<boolean> {
  if (!before) return false;
  useCrmMessagingStore.setState({ lastError: null });
  const { error } = await call();
  if (error) restore(threadId, before, errorText(error.message));
  return !error;
}

/** Changes the text or caption of one of my messages (within 48 hours). */
export async function editMessage(threadId: string, messageId: string, text: string): Promise<boolean> {
  const supabase = getSupabase();
  const body = text.trim();
  if (!supabase) return false;
  const before = changeMessage(threadId, messageId, (m) =>
    m.text === body ? m : { ...m, text: body, editedAt: new Date().toISOString() },
  );
  if (before?.message.text === body) return true;
  return run(threadId, before, () => supabase.rpc("edit_message", { p_message_id: messageId, p_body: body }));
}

/** Removes one of my messages for everyone; its file, if any, is deleted from storage too. */
export async function unsendMessage(threadId: string, messageId: string): Promise<boolean> {
  const supabase = getSupabase();
  if (!supabase) return false;
  const before = changeMessage(threadId, messageId, (m) => ({
    ...m,
    text: "",
    attachment: undefined,
    editedAt: undefined,
    reactions: undefined,
    unsent: true,
  }));
  const done = await run(threadId, before, () => supabase.rpc("unsend_message", { p_message_id: messageId }));
  if (done && before?.message.attachment) void cleanUpExpiredMessageFiles();
  return done;
}

/** Hides a message from me only; the others in the chat keep it. */
export async function deleteForMe(threadId: string, messageId: string): Promise<boolean> {
  const supabase = getSupabase();
  if (!supabase) return false;
  const before = changeMessage(threadId, messageId, () => null);
  return run(threadId, before, () => supabase.rpc("delete_message_for_me", { p_message_id: messageId }));
}

/** Puts my reaction on a message, changes it, or (with null) takes it back. */
export async function reactToMessage(threadId: string, messageId: string, emoji: string | null): Promise<boolean> {
  const supabase = getSupabase();
  const userId = await getSessionUserId();
  if (!supabase || !userId) return false;
  const before = changeMessage(threadId, messageId, (m) => withReaction(m, userId, emoji));
  return run(threadId, before, () => supabase.rpc("react_to_message", { p_message_id: messageId, p_emoji: emoji }));
}

function withReaction(message: CrmChatMessage, userId: string, emoji: string | null): CrmChatMessage {
  const others = (message.reactions ?? []).filter((r) => r.userId !== userId);
  return { ...message, reactions: emoji ? [...others, { userId, emoji }] : others };
}

/** Live updates: edits and unsends from the other people in a chat, and everyone's reactions. */
export function listenForMessageChanges(channel: RealtimeChannel): RealtimeChannel {
  return channel
    .on("postgres_changes", { event: "UPDATE", schema: "public", table: "messages" }, ({ new: row }) => {
      const updated = row as MessageRow;
      changeMessage(updated.conversation_id, updated.id, (m) =>
        updated.unsent_at
          ? { ...m, text: "", attachment: undefined, editedAt: undefined, reactions: undefined, unsent: true }
          : { ...m, text: updated.body, editedAt: updated.edited_at ?? undefined },
      );
    })
    .on("postgres_changes", { event: "*", schema: "public", table: "message_reactions" }, ({ new: row }) => {
      const reaction = row as Partial<MessageReactionRow>;
      if (!reaction.conversation_id || !reaction.message_id || !reaction.user_id) return;
      const userId = reaction.user_id;
      changeMessage(reaction.conversation_id, reaction.message_id, (m) =>
        withReaction(m, userId, reaction.emoji ?? null),
      );
    });
}
