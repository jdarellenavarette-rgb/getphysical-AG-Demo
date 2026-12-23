import { useCallback, useEffect, useRef, useState } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { getSessionUserId, getSupabase } from "../lib/supabase";
import { activeLabel, loadActivity } from "../services/presenceService";

/** How long "typing…" stays up after the last keystroke heard, and how often yours is sent. */
const TYPING_SHOWN_MS = 4000;
const TYPING_SEND_EVERY_MS = 2500;

/**
 * "typing…" and "Active now" for an open chat between members. Typing goes over a private
 * realtime channel only the chat's own people can join; nothing is stored.
 */
export function useChatPresence(conversationId: string, otherUserId: string | undefined, enabled: boolean) {
  const [typing, setTyping] = useState(false);
  const [lastActive, setLastActive] = useState<string | undefined>(undefined);
  const [now, setNow] = useState(() => Date.now());
  const channel = useRef<RealtimeChannel | null>(null);
  const myId = useRef<string | null>(null);
  const lastSent = useRef(0);

  useEffect(() => {
    const supabase = getSupabase();
    if (!enabled || !supabase) return;
    let hide: ReturnType<typeof setTimeout> | undefined;
    void getSessionUserId().then((id) => (myId.current = id));
    const ch = supabase
      .channel(`typing:${conversationId}`, { config: { private: true, broadcast: { self: false } } })
      .on("broadcast", { event: "typing" }, ({ payload }) => {
        if ((payload as { userId?: string }).userId === myId.current) return;
        setTyping(true);
        clearTimeout(hide);
        hide = setTimeout(() => setTyping(false), TYPING_SHOWN_MS);
      })
      .subscribe();
    channel.current = ch;
    return () => {
      clearTimeout(hide);
      channel.current = null;
      void supabase.removeChannel(ch);
    };
  }, [conversationId, enabled]);

  useEffect(() => {
    if (!enabled || !otherUserId) return;
    const check = () =>
      void loadActivity([otherUserId]).then((found) => {
        setLastActive(found[otherUserId]);
        setNow(Date.now());
      });
    check();
    const timer = setInterval(check, 60_000);
    return () => clearInterval(timer);
  }, [otherUserId, enabled]);

  /** Call as you type: tells the other person, at most every few seconds. */
  const notifyTyping = useCallback(() => {
    const ch = channel.current;
    if (!ch || Date.now() - lastSent.current < TYPING_SEND_EVERY_MS) return;
    lastSent.current = Date.now();
    void ch.send({ type: "broadcast", event: "typing", payload: { userId: myId.current } });
  }, []);

  return { typing, activeText: activeLabel(lastActive, now), notifyTyping };
}
