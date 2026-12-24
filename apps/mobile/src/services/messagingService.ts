import {
  EXPLICIT_COLUMNS,
  attachmentPreview,
  type AttachmentKind,
  type CrmChatMessage,
  type GetPhysicalClient,
  type MessageRow,
} from "sodia-core";
import type { DMThread } from "../components/sodia/InboxView";
import { getSessionUserId, getSupabase } from "../lib/supabase";
import type { ServiceResult } from "./serviceResult";

/**
 * Reads the signed-in athlete's conversations (facility CRM threads + DMs).
 * RLS limits every query to conversations the user participates in.
 */
export interface LoadedInbox {
  threads: DMThread[];
  messages: Record<string, CrmChatMessage[]>;
}

export function formatTimeAgo(iso: string | null): string {
  if (!iso) return "";
  const minutes = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

export function formatClock(iso: string | null): string {
  return iso ? new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "";
}

export function toChatMessage(
  row: Pick<
    MessageRow,
    | "id"
    | "conversation_id"
    | "sender_id"
    | "sender_kind"
    | "body"
    | "broadcast_id"
    | "created_at"
    | "attachment_kind"
    | "attachment_path"
    | "attachment_name"
    | "attachment_size"
    | "attachment_mime"
    | "expires_at"
    | "edited_at"
    | "unsent_at"
    | "reply_to_id"
  >,
  senderName: string,
  senderAvatar: string | undefined,
): CrmChatMessage {
  const fromFacility = row.sender_kind === "FACILITY";
  return {
    id: row.id,
    threadId: row.conversation_id,
    senderId: fromFacility ? "business" : row.sender_id,
    senderName,
    senderAvatar,
    text: row.body,
    createdAt: row.created_at ?? new Date().toISOString(),
    time: formatClock(row.created_at),
    isCrmBroadcast: row.broadcast_id !== null,
    attachment:
      row.attachment_path && row.attachment_kind
        ? {
            kind: row.attachment_kind as AttachmentKind,
            path: row.attachment_path,
            name: row.attachment_name ?? "file",
            size: row.attachment_size,
            mime: row.attachment_mime,
          }
        : undefined,
    expiresAt: row.expires_at ?? undefined,
    editedAt: row.edited_at ?? undefined,
    unsent: row.unsent_at !== null || undefined,
    replyToId: row.reply_to_id ?? undefined,
  };
}

export async function loadInbox(supabase: GetPhysicalClient, userId: string): Promise<LoadedInbox> {
  const { data: conversations, error } = await supabase
    .from("conversations")
    .select(
      `${EXPLICIT_COLUMNS.CONVERSATIONS}, facilities(name, logo_url), conversation_participants(user_id, last_read_at)`,
    )
    .order("last_message_at", { ascending: false })
    .limit(100);
  if (error) throw new Error(error.message);
  if (conversations.length === 0) return { threads: [], messages: {} };

  const ids = conversations.map((c) => c.id);
  const otherUserIds = conversations
    .flatMap((c) => c.conversation_participants.map((p) => p.user_id))
    .filter((id) => id !== userId);

  const [{ data: rows, error: messagesError }, { data: people }, { data: reactions }] = await Promise.all([
    supabase
      .from("messages")
      .select(EXPLICIT_COLUMNS.MESSAGES)
      .in("conversation_id", ids)
      // The newest 2,000 across these conversations; shown oldest first below.
      .order("created_at", { ascending: false })
      .limit(2000),
    otherUserIds.length > 0
      ? supabase.from("profiles").select("id, name, username, avatar_url").in("id", otherUserIds)
      : Promise.resolve({
          data: [] as { id: string; name: string; username: string | null; avatar_url: string | null }[],
        }),
    supabase
      .from("message_reactions")
      .select(EXPLICIT_COLUMNS.MESSAGE_REACTIONS)
      .in("conversation_id", ids)
      .not("emoji", "is", null),
  ]);
  if (messagesError) throw new Error(messagesError.message);

  const threads: DMThread[] = [];
  const messages: Record<string, CrmChatMessage[]> = {};

  for (const conversation of conversations) {
    const mine = conversation.conversation_participants.find((p) => p.user_id === userId);
    const other = people?.find((p) => conversation.conversation_participants.some((cp) => cp.user_id === p.id));
    const isFacility = conversation.kind === "FACILITY";
    const name = isFacility
      ? (conversation.facilities?.name ?? "Facility")
      : (conversation.title ?? other?.name ?? other?.username ?? "Conversation");
    const avatar = (isFacility ? conversation.facilities?.logo_url : other?.avatar_url) ?? "";

    const threadRows = (rows ?? []).filter((r) => r.conversation_id === conversation.id).reverse();
    messages[conversation.id] = threadRows.map((r) => ({
      ...toChatMessage(
        r,
        r.sender_kind === "FACILITY" ? name : r.sender_id === userId ? "You" : name,
        avatar || undefined,
      ),
      reactions: (reactions ?? [])
        .filter((x) => x.message_id === r.id && x.emoji)
        .map((x) => ({ userId: x.user_id, emoji: x.emoji ?? "" })),
    }));
    const last = threadRows[threadRows.length - 1];
    const unreadCount = threadRows.filter(
      (r) => r.sender_id !== userId && (!mine?.last_read_at || (r.created_at ?? "") > mine.last_read_at),
    ).length;

    threads.push({
      id: conversation.id,
      name,
      avatar,
      lastMessage: last
        ? last.broadcast_id
          ? (last.body.split("\n")[0] ?? "")
          : last.unsent_at
            ? "Message unsent"
            : last.body || attachmentPreview(last.attachment_kind as AttachmentKind | null)
        : "",
      timeAgo: formatTimeAgo(conversation.last_message_at),
      unreadCount,
      type: isFacility ? "facility" : conversation.kind === "GROUP" ? "group" : "direct",
      badgeText: isFacility ? "FACILITY" : undefined,
      disappearAfterSeconds: conversation.disappear_after_seconds,
      otherUserId: conversation.kind === "DIRECT" ? other?.id : undefined,
    });
  }
  return { threads, messages };
}

/** The direct conversation with another member, opened (or found) in the account. */
export async function openDirectConversation(otherUserId: string): Promise<ServiceResult<string>> {
  const supabase = getSupabase();
  if (!supabase || !(await getSessionUserId())) {
    return { ok: false, reason: "signed_out", message: "Sign in to send messages." };
  }
  const { data, error } = await supabase.rpc("open_direct_conversation", { p_other_user_id: otherUserId });
  if (!error && data) return { ok: true, data };
  if (/fetch|network/i.test(error?.message ?? "")) {
    return { ok: false, reason: "offline", message: "You're offline. Reconnect and retry." };
  }
  return { ok: false, reason: "forbidden", message: "You can't message this person." };
}
