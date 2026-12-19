import React from "react";
import { Modal as NativeModal, Pressable, StyleSheet, View, type ModalProps } from "react-native";
import { useBreakpoint } from "../../hooks/useBreakpoint";

/** Sheets and menus keep a phone's width; full screens (messages, a profile, settings) a little more. */
const SHEET_WIDTH = 560;
const PAGE_WIDTH = 720;

/**
 * React Native's Modal, adapted for a tablet or computer: what slides up over a phone shows in a
 * centred column instead, over a dimmed page, and a click beside it closes it. Phones are unchanged.
 */
export function Modal({ children, transparent, onRequestClose, ...props }: ModalProps) {
  const breakpoint = useBreakpoint();
  if (breakpoint === "phone") {
    return (
      <NativeModal transparent={transparent} onRequestClose={onRequestClose} {...props}>
        {children}
      </NativeModal>
    );
  }
  const close = () => onRequestClose?.({} as Parameters<NonNullable<ModalProps["onRequestClose"]>>[0]);
  return (
    <NativeModal transparent onRequestClose={onRequestClose} {...props}>
      <View style={styles.surround}>
        <Pressable style={StyleSheet.absoluteFill} onPress={close} accessibilityLabel="Close" />
        <View style={transparent ? styles.sheetColumn : styles.page}>{children}</View>
      </View>
    </NativeModal>
  );
}

const styles = StyleSheet.create({
  surround: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(0,0,0,0.6)" },
  sheetColumn: { width: "100%", maxWidth: SHEET_WIDTH, height: "100%" },
  page: {
    width: "100%",
    maxWidth: PAGE_WIDTH,
    height: "100%",
    maxHeight: 920,
    borderRadius: 16,
    overflow: "hidden",
  },
});
