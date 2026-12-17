import { create } from "zustand";
import type { RealtimeChannel } from "@supabase/supabase-js";
import type { CrmChatMessage, MessageRow } from "sodia-core";
import type { DMThread } from "../components/sodia/InboxView";
import { getSessionUserId, getSupabase } from "../lib/supabase";
import { loadInbox, toChatMessage } from "../services/messagingService";

export interface CrmNotificationToast {
  id: string;
  title: string;
  body: string;
  senderName: string;
  senderAvatar: string;
  threadId: string;
  promoCode?: string;
  timestamp: string;
}

export type InboxSyncState = "signed_out" | "loading" | "live" | "error";

export interface CrmMessagingState {
  threads: DMThread[];
  threadMessages: Record<string, CrmChatMessage[]>;
  activeToast: CrmNotificationToast | null;
  syncState: InboxSyncState;
  lastError: string | null;
  /** Thread currently on screen: its messages are read as they arrive. */
  activeThreadId: string | null;
  setActiveThread: (threadId: string | null) => void;
  /** Returns the existing thread with this person, or adds a new empty one to the inbox. */
  ensureThread: (thread: DMThread) => DMThread;
  /** The direct conversation with this person, opened in the account; null with lastError set when it can't be. */
  openDirectThread: (person: { userId: string; name: string; avatar: string }) => Promise<DMThread | null>;

  /** Load the inbox and subscribe to new messages. Returns the teardown. */
  initRealtimeSubscription: () => () => void;
  dismissToast: () => void;
  /** True once the message is saved; false (with lastError set) when it was not sent. */
  sendMessage: (threadId: string, text: string) => Promise<boolean>;
  markThreadAsRead: (threadId: string) => void;
  refreshInbox: () => Promise<void>;
}

let channel: RealtimeChannel | null = null;
let currentUserId: string | null = null;

/** Sender id used for messages written while signed out (product preview). */
export const PREVIEW_SENDER_ID = "me";

/** True when a message was written by the person using the app. */
export function isOwnMessage(senderId: string): boolean {
  return senderId === PREVIEW_SENDER_ID || (currentUserId !== null && senderId === currentUserId);
}

function teardown(): void {
  const supabase = getSupabase();
  if (supabase && channel) void supabase.removeChannel(channel);
  channel = null;
}

export const useCrmMessagingStore = create<CrmMessagingState>((set, get) => ({
  threads: [],
  threadMessages: {},
  activeToast: null,
  syncState: "signed_out",
  lastError: null,
  activeThreadId: null,

  setActiveThread: (threadId) => {
    set({ activeThreadId: threadId });
    if (threadId) get().markThreadAsRead(threadId);
  },

  ensureThread: (thread) => {
    const existing = get().threads.find((t) => t.id === thread.id);
    if (existing) return existing;
    set((state) => ({ threads: [thread, ...state.threads] }));
    return thread;
  },

  openDirectThread: async ({ userId, name, avatar }) => {
    const supabase = getSupabase();
    if (!supabase || !(await getSessionUserId())) {
      set({ lastError: "Sign in to send messages." });
      return null;
    }
    const { data, error } = await supabase.rpc("open_direct_conversation", { p_other_user_id: userId });
    if (error || !data) {
      set({
        lastError: /fetch|network/i.test(error?.message ?? "")
          ? "You're offline. Reconnect and retry."
          : "You can't message this person.",
      });
      return null;
    }
    set({ lastError: null });
    return get().ensureThread({
      id: data,
      name,
      avatar,
      lastMessage: "",
      timeAgo: "",
      unreadCount: 0,
      type: "direct",
    });
  },

  dismissToast: () => set({ activeToast: null }),

  markThreadAsRead: (threadId) => {
    set((state) => ({
      threads: state.threads.map((t) => (t.id === threadId ? { ...t, unreadCount: 0 } : t)),
    }));
    const supabase = getSupabase();
    if (supabase && currentUserId) void supabase.rpc("mark_conversation_read", { p_conversation_id: threadId });
  },

  refreshInbox: async () => {
    const supabase = getSupabase();
    const userId = await getSessionUserId();
    currentUserId = userId;
    if (!supabase || !userId) {
      set({ threads: [], threadMessages: {}, syncState: "signed_out", activeToast: null });
      return;
    }
    set({ syncState: "loading" });
    try {
      const inbox = await loadInbox(supabase, userId);
      set({ threads: inbox.threads, threadMessages: inbox.messages, syncState: "live", lastError: null });
    } catch (error) {
      set({ syncState: "error", lastError: error instanceof Error ? error.message : "Could not load messages" });
    }
  },

  initRealtimeSubscription: () => {
    const supabase = getSupabase();
    if (!supabase) return () => undefined;

    const start = async () => {
      await get().refreshInbox();
      if (!currentUserId || channel) return;
      // postgres_changes honours RLS: only rows from the user's own threads arrive.
      channel = supabase
        .channel(`inbox:${currentUserId}`)
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, ({ new: row }) => {
          const message = row as MessageRow;
          const thread = get().threads.find((t) => t.id === message.conversation_id);
          if (!thread) {
            void get().refreshInbox(); // new conversation (e.g. first broadcast)
            return;
          }
          const existing = get().threadMessages[thread.id] ?? [];
          if (existing.some((m) => m.id === message.id)) return;
          const fromMe = message.sender_id === currentUserId && message.sender_kind === "USER";
          const isOpen = get().activeThreadId === thread.id;
          const chat = toChatMessage(message, fromMe ? "You" : thread.name, thread.avatar || undefined);
          set((state) => ({
            threadMessages: { ...state.threadMessages, [thread.id]: [...existing, chat] },
            threads: state.threads.map((t) =>
              t.id === thread.id
                ? {
                    ...t,
                    lastMessage: message.body,
                    timeAgo: "Just now",
                    unreadCount: fromMe || isOpen ? t.unreadCount : t.unreadCount + 1,
                  }
                : t,
            ),
            activeToast:
              fromMe || isOpen
                ? state.activeToast
                : {
                    id: message.id,
                    title: message.broadcast_id ? (message.body.split("\n")[0] ?? thread.name) : thread.name,
                    body: message.body,
                    senderName: thread.name,
                    senderAvatar: thread.avatar,
                    threadId: thread.id,
                    timestamp: "Just now",
                  },
          }));
          if (isOpen && !fromMe) get().markThreadAsRead(thread.id);
        })
        .subscribe();
    };

    void start();
    const { data: authListener } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN" || event === "SIGNED_OUT") {
        teardown();
        void start();
      }
    });

    return () => {
      authListener.subscription.unsubscribe();
      teardown();
    };
  },

  sendMessage: async (threadId, text) => {
    const body = text.trim();
    if (!body) return false;
    const supabase = getSupabase();
    if (!supabase || !currentUserId) {
      set({ lastError: "Sign in to send messages." });
      return false;
    }
    const optimisticId = `pending_${Date.now()}`;
    const optimistic: CrmChatMessage = {
      id: optimisticId,
      threadId,
      senderId: currentUserId,
      senderName: "You",
      text: body,
      time: "Sending…",
      createdAt: new Date().toISOString(),
    };
    set((state) => ({
      threadMessages: { ...state.threadMessages, [threadId]: [...(state.threadMessages[threadId] ?? []), optimistic] },
      lastError: null,
    }));

    const { data, error } = await supabase
      .from("messages")
      .insert({ conversation_id: threadId, body })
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
            { ...m, id: data.id, time: formatClockNow(data.created_at), createdAt: data.created_at ?? m.createdAt },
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
      lastError: error
        ? /RATE_LIMITED/.test(error.message)
          ? "You're sending messages too fast. Wait a little and retry."
          : "Message not sent. Check your connection and retry."
        : state.lastError,
    }));
    return !error;
  },
}));

function formatClockNow(iso: string | null): string {
  return new Date(iso ?? Date.now()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}
