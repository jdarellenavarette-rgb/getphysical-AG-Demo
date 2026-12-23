import { create } from "zustand";
import type { PopupButton } from "../lib/alerts";

export interface Dialog {
  title: string;
  message?: string;
  buttons: PopupButton[];
}

export interface Toast {
  id: number;
  text: string;
  /** One short action beside the words, such as Undo. */
  action?: { text: string; onPress: () => void };
}

/** The in-app dialog (web) and the short banner at the bottom (toast). */
export const usePopupStore = create<{
  dialogs: Dialog[];
  toast: Toast | null;
  openDialog: (dialog: Dialog) => void;
  closeDialog: () => void;
  showToast: (toast: Omit<Toast, "id">) => void;
  hideToast: (id: number) => void;
}>((set) => ({
  dialogs: [],
  toast: null,
  // A dialog that opens while one is up waits its turn.
  openDialog: (dialog) => set((state) => ({ dialogs: [...state.dialogs, dialog] })),
  closeDialog: () => set((state) => ({ dialogs: state.dialogs.slice(1) })),
  showToast: (toast) => set({ toast: { ...toast, id: Date.now() } }),
  hideToast: (id) => set((state) => (state.toast?.id === id ? { toast: null } : state)),
}));
