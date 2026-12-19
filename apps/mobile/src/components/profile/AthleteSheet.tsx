import React from "react";
import { AthleteProfileModal, type AthleteProfileData } from "./AthleteProfileModal";
import type { DMThread } from "../sodia/InboxView";
import { useCrmMessagingStore } from "../../store/crmMessagingStore";
import { useRequireAccount } from "../../hooks/useRequireAccount";
import { showAlert } from "../../lib/alerts";

interface AthleteSheetProps {
  athlete: AthleteProfileData | null;
  onClose: () => void;
  /** "Message" opened (or started) a chat with this person. */
  onOpenChat: (thread: DMThread) => void;
}

/** Someone's profile, from a post, a search or Activity, with a way to message them. */
export function AthleteSheet({ athlete, onClose, onOpenChat }: AthleteSheetProps) {
  const requireAccount = useRequireAccount();
  const openDirectThread = useCrmMessagingStore((state) => state.openDirectThread);
  return (
    <AthleteProfileModal
      visible={!!athlete}
      athlete={athlete}
      onClose={onClose}
      onMessageAthlete={(ath) => {
        if (!requireAccount("send a message")) return;
        void openDirectThread({ userId: ath.userId, name: ath.name, avatar: ath.avatar }).then((thread) => {
          if (thread) onOpenChat(thread);
          else showAlert("Couldn't open the chat", useCrmMessagingStore.getState().lastError ?? "Please retry.");
        });
      }}
    />
  );
}
