import { Alert } from "react-native";

/** A button on a pop-up. At most one is `cancel`; the others act. */
export interface PopupButton {
  text: string;
  style?: "default" | "cancel" | "destructive";
  onPress?: () => void;
}

/**
 * A pop-up that works everywhere: the phone's own on iOS and Android. The web build swaps in
 * alerts.web.ts, because React Native's Alert does nothing in a browser.
 */
export function showAlert(title: string, message?: string, buttons?: PopupButton[]): void {
  Alert.alert(title, message, buttons);
}
