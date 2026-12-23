import React from "react";
import { Image, TouchableOpacity, View } from "react-native";
import { X } from "lucide-react-native";
import { Modal } from "../common/Modal";
import { SheetBackdrop } from "../common/SheetParts";
import { useSwipeDownAnywhere } from "../../hooks/useDismissGestures";
import { styles } from "./ProfileHub.styles";

/** One photo full screen; tap outside, swipe down or the X to close. */
export function PhotoViewer({ uri, onClose }: { uri: string | null; onClose: () => void }) {
  const swipe = useSwipeDownAnywhere(() => onClose());
  return (
    <Modal visible={!!uri} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.photoModalOverlay} {...swipe}>
        <SheetBackdrop onPress={onClose} />
        <TouchableOpacity
          onPress={onClose}
          style={styles.closePhotoBtn}
          accessibilityRole="button"
          accessibilityLabel="Close photo"
        >
          <X size={22} color="#FFF" />
        </TouchableOpacity>
        {uri && <Image source={{ uri }} style={styles.fullPhoto} resizeMode="contain" />}
      </View>
    </Modal>
  );
}
