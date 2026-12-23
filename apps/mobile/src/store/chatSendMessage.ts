import type { CrmChatMessage } from "sodia-core";
import { getSessionUserId, getSupabase } from "../lib/supabase";
import { formatClock } from "../services/messagingService";
import { sendErrorText } from "../services/messageErrors";
import { getInboxUserId, useCrmMessagingStore, type CrmMessagingState } from "./crmMessagingStore";

// Read when sending, not on load: this file and the store import each other.
type Patch = Partial<CrmMessagingState> | ((state: CrmMessagingState) => Partial<CrmMessagingState>);
const set = (patch: Patch) => useCrmMessagingStore.setState(patch);

/** Sends a text message, shown at once and taken back if it does not save; optionally a reply to an earlier one. */
export async function sendTextMessage(threadId: string, text: string, replyToId?: string): Promise<boolean> {
  const body = text.trim();
  if (!body) return false;
  const supabase = getSupabase();
  const userId = getInboxUserId() ?? (await getSessionUserId());
  if (!supabase || !userId) {
    set({ lastError: "Sign in to send messages." });
    return false;
  }
  const optimisticId = `pending_${Date.now()}`;
  const optimistic: CrmChatMessage = {
    id: optimisticId,
    threadId,
    senderId: userId,
    senderName: "You",
    text: body,
    time: "Sending…",
    createdAt: new Date().toISOString(),
    replyToId,
  };
  set((state) => ({
    threadMessages: { ...state.threadMessages, [threadId]: [...(state.threadMessages[threadId] ?? []), optimistic] },
    lastError: null,
  }));

  const { data, error } = await supabase
    .from("messages")
    .insert({ conversation_id: threadId, body, reply_to_id: replyToId ?? null })
    .select("id, created_at")
    .single();

  set((state) => ({
    threadMessages: {
      ...state.threadMessages,
      [threadId]: (state.threadMessages[threadId] ?? []).flatMap((m) => {
        if (m.id !== optimisticId) return [m];
        if (error) return []; // roll back the bubble: it was not sent
        // Drop it if the Realtime echo already delivered the confirmed row.
        if ((state.threadMessages[threadId] ?? []).some((x) => x.id === data.id)) return [];
        return [
          {
            ...m,
            id: data.id,
            time: formatClock(data.created_at ?? new Date().toISOString()),
            createdAt: data.created_at ?? m.createdAt,
          },
        ];
      }),
    },
    // Only a saved message moves its conversation to the top of the inbox.
    threads: error
      ? state.threads
      : [
          ...state.threads
            .filter((t) => t.id === threadId)
            .map((t) => ({ ...t, lastMessage: body, timeAgo: "Just now" })),
          ...state.threads.filter((t) => t.id !== threadId),
        ],
    lastError: error ? sendErrorText(error.message) : state.lastError,
  }));
  return !error;
}
