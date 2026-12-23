import React, { useEffect } from "react";
import { Modal, Platform, Pressable, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { usePopupStore } from "../../store/popupStore";
import { useThemeStore } from "../../theme/theme";
import type { PopupButton } from "../../lib/alerts";

const TOAST_MS = 2600;

/** The app's own dialog and toast, drawn above everything else. Mounted once, at the root. */
export function PopupHost() {
  return (
    <>
      <DialogHost />
      <ToastHost />
    </>
  );
}

function DialogHost() {
  const { colors } = useThemeStore();
  const dialog = usePopupStore((state) => state.dialogs[0]);
  const close = usePopupStore((state) => state.closeDialog);
  const cancel = dialog?.buttons.find((b) => b.style === "cancel");
  const press = (button: PopupButton | undefined) => {
    close();
    button?.onPress?.();
  };
  // Escape cancels, as in any dialog on a computer.
  useEffect(() => {
    if (Platform.OS !== "web" || !dialog || typeof window === "undefined") return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && press(cancel);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dialog]);
  if (!dialog) return null;
  // Cancel goes first (left), the action last, as on iOS; three or more stack.
  const ordered = [
    ...dialog.buttons.filter((b) => b.style === "cancel"),
    ...dialog.buttons.filter((b) => b.style !== "cancel"),
  ];
  const stacked = ordered.length > 2;
  return (
    <Modal visible transparent animationType="fade" onRequestClose={() => press(cancel)}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={() => cancel && press(cancel)} accessibilityLabel="Close" />
        <View style={[styles.card, { backgroundColor: colors.bgCard }]} accessibilityRole="alert">
          <Text style={[styles.title, { color: colors.textPrimary }]}>{dialog.title}</Text>
          {dialog.message ? (
            <Text style={[styles.message, { color: colors.textSecondary }]}>{dialog.message}</Text>
          ) : null}
          <View style={[styles.buttons, stacked && styles.stacked, { borderTopColor: colors.borderColor }]}>
            {ordered.map((button, i) => (
              <TouchableOpacity
                key={button.text}
                onPress={() => press(button)}
                style={[
                  styles.button,
                  !stacked && i > 0 && { borderLeftWidth: 1, borderLeftColor: colors.borderColor },
                  stacked && i > 0 && { borderTopWidth: 1, borderTopColor: colors.borderColor },
                ]}
                accessibilityRole="button"
              >
                <Text
                  style={[
                    styles.buttonText,
                    { color: button.style === "destructive" ? "#E5484D" : colors.textPrimary },
                    button.style !== "cancel" && styles.buttonStrong,
                  ]}
                >
                  {button.text}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </View>
    </Modal>
  );
}

function ToastHost() {
  const { colors } = useThemeStore();
  const toast = usePopupStore((state) => state.toast);
  const hide = usePopupStore((state) => state.hideToast);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => hide(toast.id), TOAST_MS);
    return () => clearTimeout(timer);
  }, [toast, hide]);
  if (!toast) return null;
  const banner = (
    <View style={styles.toastWrap} pointerEvents="box-none">
      <View style={styles.toast} accessibilityRole="alert" accessibilityLiveRegion="polite">
        <Text style={styles.toastText}>{toast.text}</Text>
        {toast.action ? (
          <TouchableOpacity
            onPress={() => {
              hide(toast.id);
              toast.action?.onPress();
            }}
            accessibilityRole="button"
          >
            {/* The toast is always dark: the theme's accent where it reads on dark, else white. */}
            <Text style={[styles.toastAction, { color: colors.mode === "dark" ? colors.accent : "#FFFFFF" }]}>
              {toast.action.text}
            </Text>
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
  // On the web it goes straight into the page, above any open sheet, without blocking taps.
  if (Platform.OS === "web" && typeof document !== "undefined") {
    const { createPortal } = require("react-dom") as {
      createPortal: (node: React.ReactNode, container: Element) => React.ReactPortal;
    };
    return createPortal(banner, document.body);
  }
  return banner;
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.45)",
    padding: 32,
  },
  card: { width: "100%", maxWidth: 300, borderRadius: 16, overflow: "hidden" },
  title: { fontSize: 17, fontWeight: "700", textAlign: "center", paddingHorizontal: 18, paddingTop: 20 },
  message: { fontSize: 14, lineHeight: 19, textAlign: "center", paddingHorizontal: 18, paddingTop: 6 },
  buttons: { flexDirection: "row", borderTopWidth: 1, marginTop: 18 },
  stacked: { flexDirection: "column" },
  button: { flex: 1, minHeight: 46, alignItems: "center", justifyContent: "center", paddingHorizontal: 10 },
  buttonText: { fontSize: 16 },
  buttonStrong: { fontWeight: "700" },
  toastWrap: {
    position: Platform.OS === "web" ? ("fixed" as "absolute") : "absolute",
    left: 0,
    right: 0,
    bottom: 96,
    alignItems: "center",
    zIndex: 2147483647,
  },
  toast: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    maxWidth: 420,
    marginHorizontal: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: "#262628",
  },
  toastText: { color: "#FFFFFF", fontSize: 14, fontWeight: "600", flexShrink: 1 },
  toastAction: { fontSize: 14, fontWeight: "700" },
});
