import React, { useEffect } from "react";
import { Animated, TouchableOpacity, View } from "react-native";
import { X } from "../../theme/icons";
import { Modal } from "../common/Modal";
import { usePinchZoom } from "../../hooks/usePinchZoom";
import { styles } from "./ProfileHub.styles";

/** One photo full screen: pinch or double-tap to zoom, swipe down or tap the X to close. */
export function PhotoViewer({ uri, onClose }: { uri: string | null; onClose: () => void }) {
  const zoom = usePinchZoom(onClose);
  const { reset } = zoom;

  // Each photo opens at its normal size.
  useEffect(() => {
    if (uri) reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uri]);

  return (
    <Modal visible={!!uri} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.photoModalOverlay} {...zoom.handlers}>
        {uri && (
          <Animated.Image
            source={{ uri }}
            style={[styles.fullPhoto, zoom.style]}
            resizeMode="contain"
            accessibilityLabel="Photo. Pinch or double-tap to zoom."
          />
        )}
        <TouchableOpacity
          onPress={onClose}
          style={styles.closePhotoBtn}
          accessibilityRole="button"
          accessibilityLabel="Close photo"
        >
          <X size={22} color="#FFF" />
        </TouchableOpacity>
      </View>
    </Modal>
  );
}
