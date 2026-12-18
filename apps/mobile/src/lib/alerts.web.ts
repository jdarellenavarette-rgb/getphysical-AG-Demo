import type { PopupButton } from "./alerts";

export type { PopupButton } from "./alerts";

/**
 * Web build of showAlert. React Native's Alert does nothing in a browser, so confirmations never
 * appeared (discard a workout, delete a post, the guest's sign-in prompt). The browser's own
 * boxes stand in: OK/Cancel for a question, OK for a notice.
 */
export function showAlert(title: string, message?: string, buttons?: PopupButton[]): void {
  const text = message ? `${title}\n\n${message}` : title;
  const actions = (buttons ?? []).filter((button) => button.style !== "cancel");
  const cancel = (buttons ?? []).find((button) => button.style === "cancel");
  if (typeof window === "undefined") return;

  // A notice, or a single button: show it, then run that button.
  if (!cancel && actions.length <= 1) {
    window.alert(text);
    actions[0]?.onPress?.();
    return;
  }
  // A question: OK runs the action (the first one, when there are several), Cancel the cancel button.
  const action = actions[0];
  const label = action ? `\n\nOK: ${action.text}  ·  Cancel: ${cancel?.text ?? "Cancel"}` : "";
  if (window.confirm(`${text}${label}`)) action?.onPress?.();
  else cancel?.onPress?.();
}
