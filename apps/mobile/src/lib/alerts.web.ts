import { usePopupStore } from "../store/popupStore";
import type { PopupButton } from "./alerts";

export type { PopupButton } from "./alerts";

/**
 * Web build of showAlert. React Native's Alert does nothing in a browser, and the browser's own
 * box can only say "OK" and "Cancel", so the app shows its own dialog, with the real buttons.
 */
export function showAlert(title: string, message?: string, buttons?: PopupButton[]): void {
  usePopupStore.getState().openDialog({
    title,
    message,
    buttons: buttons && buttons.length > 0 ? buttons : [{ text: "OK" }],
  });
}
