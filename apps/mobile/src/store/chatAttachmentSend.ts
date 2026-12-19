import { attachmentPreview, type CrmChatMessage } from "sodia-core";
import { getSessionUserId, getSupabase } from "../lib/supabase";
import { formatClock } from "../services/messagingService";
import { removeAttachment, uploadAttachment, type PickedFile } from "../services/chatAttachmentService";
import { useCrmMessagingStore } from "./crmMessagingStore";

const patchThread = (threadId: string, change: (messages: CrmChatMessage[]) => CrmChatMessage[]) =>
  useCrmMessagingStore.setState((state) => ({
    threadMessages: { ...state.threadMessages, [threadId]: change(state.threadMessages[threadId] ?? []) },
  }));

/**
 * Sends a photo, video or file with an optional caption: shown at once (from the phone's own copy),
 * uploaded to the chat's private folder, then saved as a message. If anything fails it is taken back
 * and an uploaded file removed. Resolves to whether it was sent.
 */
export async function sendAttachment(threadId: string, file: PickedFile, caption: string): Promise<boolean> {
  const supabase = getSupabase();
  const userId = await getSessionUserId();
  const fail = (message: string) => {
    patchThread(threadId, (messages) => messages.filter((m) => m.id !== optimisticId));
    useCrmMessagingStore.setState({ lastError: message });
    return false;
  };
  const optimisticId = `pending_${Date.now()}`;
  if (!supabase || !userId) return fail("Sign in to send attachments.");

  const body = caption.trim();
  patchThread(threadId, (messages) => [
    ...messages,
    {
      id: optimisticId,
      threadId,
      senderId: userId,
      senderName: "You",
      text: body,
      time: "Sending…",
      createdAt: new Date().toISOString(),
      // Until it is uploaded the bubble shows the phone's own copy.
      attachment: { kind: file.kind, path: file.uri, name: file.name, size: file.size, mime: file.mime },
    },
  ]);
  useCrmMessagingStore.setState({ lastError: null });

  const uploaded = await uploadAttachment(threadId, file);
  if (!uploaded.ok) return fail(uploaded.message);

  const { data, error } = await supabase
    .from("messages")
    .insert({
      conversation_id: threadId,
      body,
      attachment_kind: file.kind,
      attachment_path: uploaded.data,
      attachment_name: file.name.slice(0, 200),
      attachment_size: file.size,
      attachment_mime: file.mime,
    })
    .select("id, created_at, expires_at")
    .single();
  if (error) {
    await removeAttachment(uploaded.data);
    return fail(
      /RATE_LIMITED/.test(error.message)
        ? "You're sending messages too fast. Wait a little and retry."
        : /ATTACHMENTS_NOT_ALLOWED/.test(error.message)
          ? "Chats with a business are text only."
          : "Not sent. Check your connection and retry.",
    );
  }

  patchThread(threadId, (messages) =>
    messages.some((m) => m.id === data.id)
      ? messages.filter((m) => m.id !== optimisticId) // the live update already delivered it
      : messages.map((m) =>
          m.id === optimisticId
            ? {
                ...m,
                id: data.id,
                time: formatClock(data.created_at),
                createdAt: data.created_at ?? m.createdAt,
                expiresAt: data.expires_at ?? undefined,
                attachment: { ...m.attachment!, path: uploaded.data },
              }
            : m,
        ),
  );
  useCrmMessagingStore.setState((state) => ({
    threads: [
      ...state.threads
        .filter((t) => t.id === threadId)
        .map((t) => ({ ...t, lastMessage: body || attachmentPreview(file.kind), timeAgo: "Just now" })),
      ...state.threads.filter((t) => t.id !== threadId),
    ],
  }));
  return true;
}

/** Turns disappearing messages on (24 hours or 7 days) or off for a chat between members. */
export async function setDisappearing(threadId: string, seconds: number | null): Promise<string | null> {
  const supabase = getSupabase();
  if (!supabase) return "Sign in to change this.";
  const { error } = await supabase.rpc("set_disappearing_messages", {
    p_conversation_id: threadId,
    p_seconds: seconds,
  });
  if (error)
    return /NOT_AVAILABLE/.test(error.message)
      ? "Chats with a business keep their messages."
      : "That didn't save. Please retry.";
  useCrmMessagingStore.setState((state) => ({
    threads: state.threads.map((t) => (t.id === threadId ? { ...t, disappearAfterSeconds: seconds } : t)),
  }));
  return null;
}
