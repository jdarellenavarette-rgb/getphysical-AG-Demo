import React from "react";
import { Modal } from "../common/Modal";
import { InboxView, type DMThread } from "./InboxView";
import { DMChatView } from "./DMChatView";

interface InboxModalProps {
  visible: boolean;
  /** The conversation open inside the inbox, or null for the list. */
  thread: DMThread | null;
  onSelectThread: (thread: DMThread | null) => void;
  onClose: () => void;
}

/** The inbox: the list of conversations, or one conversation. Back in a chat returns to the list. */
export function InboxModal({ visible, thread, onSelectThread, onClose }: InboxModalProps) {
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={() => (thread ? onSelectThread(null) : onClose())}>
      {thread ? (
        <DMChatView thread={thread} onBack={() => onSelectThread(null)} />
      ) : (
        <InboxView onBack={onClose} onSelectThread={onSelectThread} />
      )}
    </Modal>
  );
}
