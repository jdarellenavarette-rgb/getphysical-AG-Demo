import { Alert, Platform, ToastAndroid } from "react-native";
import { usePopupStore } from "../store/popupStore";

/**
 * A short note that something worked ("Link copied"), shown for a moment without stopping you,
 * as Meta's apps do. On the web it is a banner at the bottom. A phone shows its own toast
 * (Android) or a brief alert (iOS), which also appear over open sheets.
 */
export function showToast(text: string, action?: { text: string; onPress: () => void }): void {
  if (Platform.OS === "web") {
    usePopupStore.getState().showToast({ text, action });
    return;
  }
  if (Platform.OS === "android" && !action) {
    ToastAndroid.show(text, ToastAndroid.SHORT);
    return;
  }
  Alert.alert(text, undefined, action ? [{ text: action.text, onPress: action.onPress }, { text: "OK" }] : undefined);
}
