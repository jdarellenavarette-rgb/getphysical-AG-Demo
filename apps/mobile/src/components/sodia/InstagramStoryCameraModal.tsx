import React, { useState, useEffect, useRef } from "react";
import { View, Text, TouchableOpacity, StyleSheet, Image, TextInput, Linking } from "react-native";
import { Modal } from "../common/Modal";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as ImagePicker from "expo-image-picker";
import { X, Zap, ZapOff, RefreshCw, ChevronLeft, Send, Camera, Image as ImageIcon } from "../../theme/icons";
import { useEcosystemStore } from "../../store/ecosystemStore";
import { useStoriesStore } from "../../store/storiesStore";
import { Avatar } from "../common/Avatar";
import { useEdgeSwipeBack } from "../../hooks/useDismissGestures";
import { showAlert } from "../../lib/alerts";
import { styles } from "./InstagramStoryCameraModal.styles";

interface InstagramStoryCameraModalProps {
  visible: boolean;
  onClose: () => void;
}

export function InstagramStoryCameraModal({ visible, onClose }: InstagramStoryCameraModalProps) {
  const { profile } = useEcosystemStore();
  const addStory = useStoriesStore((state) => state.addStory);
  const edgeBack = useEdgeSwipeBack(() => handleClose());
  const [permission, requestPermission] = useCameraPermissions();
  const [facing, setFacing] = useState<"back" | "front">("back");
  const [flash, setFlash] = useState<"off" | "on">("off");
  const [selectedMediaUri, setSelectedMediaUri] = useState<string | null>(null);
  const [storyText, setStoryText] = useState("");
  // "Aa": the words across the middle of the photo, large, instead of a caption at the bottom.
  const [textOnPhoto, setTextOnPhoto] = useState(false);

  const cameraRef = useRef<CameraView>(null);

  const askedThisOpen = useRef(false);

  useEffect(() => {
    if (!visible) {
      askedThisOpen.current = false;
      return;
    }
    if (askedThisOpen.current || !permission || permission.granted || !permission.canAskAgain) return;
    askedThisOpen.current = true;
    void requestPermission();
  }, [visible, permission, requestPermission]);

  const cameraReady = permission?.granted === true;

  const handleCapture = async () => {
    if (!cameraRef.current || !cameraReady) return;
    try {
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.85, skipProcessing: false });
      if (photo?.uri) setSelectedMediaUri(photo.uri);
    } catch {
      showAlert("Couldn't take the photo", "Please try again, or choose one from your gallery.");
    }
  };

  const handlePickFromGallery = async () => {
    try {
      const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.8 });
      if (!res.canceled && res.assets[0]?.uri) setSelectedMediaUri(res.assets[0].uri);
    } catch {
      showAlert("Gallery unavailable", "Your photo library could not be opened. Check photo access in Settings.");
    }
  };

  // Once the OS stops showing the prompt, the only way forward is the Settings app.
  const handleEnableCamera = () => {
    if (permission && !permission.canAskAgain) void Linking.openSettings();
    else void requestPermission();
  };

  const handleClose = () => {
    setSelectedMediaUri(null);
    setStoryText("");
    setTextOnPhoto(false);
    onClose();
  };

  const handlePublishStory = () => {
    if (!selectedMediaUri) return;
    const uri = selectedMediaUri;
    const caption = storyText.trim();
    handleClose();
    // Shown at once; if it can't be shared, it is taken back and the reason shown.
    void addStory(uri, caption, textOnPhoto ? "CENTER" : "BOTTOM").then((shared) => {
      if (!shared) showAlert("Story not shared", useStoriesStore.getState().lastError ?? "Please retry.");
    });
  };

  return (
    <Modal visible={visible} animationType="slide" transparent={false} onRequestClose={handleClose}>
      <View {...edgeBack} style={styles.container}>
        {selectedMediaUri ? (
          <View style={styles.previewContainer}>
            <Image source={{ uri: selectedMediaUri }} style={styles.previewMedia} resizeMode="cover" />
            <View style={styles.previewTopBar}>
              <TouchableOpacity
                onPress={() => setSelectedMediaUri(null)}
                style={styles.topIconBtn}
                accessibilityRole="button"
                accessibilityLabel="Retake"
              >
                <ChevronLeft size={28} color="#FFFFFF" />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setTextOnPhoto((on) => !on)}
                style={[styles.topIconBtn, textOnPhoto && { backgroundColor: "#FFFFFF" }]}
                accessibilityRole="button"
                accessibilityLabel="Text on photo"
                accessibilityState={{ selected: textOnPhoto }}
              >
                <Text style={{ color: textOnPhoto ? "#000" : "#FFF", fontSize: 18, fontWeight: "800" }}>Aa</Text>
              </TouchableOpacity>
            </View>
            <View style={textOnPhoto ? styles.centerTextZone : styles.overlayContent}>
              <TextInput
                style={textOnPhoto ? styles.centerTextInput : styles.floatingStoryInput}
                placeholder={textOnPhoto ? "Type something…" : "Add a caption…"}
                placeholderTextColor="rgba(255,255,255,0.7)"
                value={storyText}
                onChangeText={setStoryText}
                multiline
              />
            </View>
            <View style={styles.previewBottomTray}>
              <TouchableOpacity onPress={handlePublishStory} style={styles.yourStoryBtn} accessibilityRole="button">
                <View style={styles.yourStoryAvatarRing}>
                  <Avatar uri={profile.avatar_url} name={profile.name} size={28} style={styles.yourStoryAvatar} />
                  <View style={styles.storyAddBadge}>
                    <Text style={styles.storyAddPlus}>+</Text>
                  </View>
                </View>
                <Text style={styles.yourStoryLabel}>Your Story</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handlePublishStory}
                style={styles.sendCircleBtn}
                accessibilityRole="button"
                accessibilityLabel="Share to your story"
              >
                <Send size={18} color="#000" />
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <View style={styles.cameraContainer}>
            {cameraReady ? (
              <CameraView
                ref={cameraRef}
                style={StyleSheet.absoluteFill}
                facing={facing}
                enableTorch={flash === "on"}
              />
            ) : (
              <View style={styles.permissionScreen}>
                <Camera size={52} color="#FFFFFF" />
                <Text style={styles.permTitle}>Camera Access Required</Text>
                <Text style={styles.permDesc}>
                  Allow access to your camera to capture live workout stories and reels directly in the GetPhysical app.
                </Text>
                <TouchableOpacity onPress={handleEnableCamera} style={styles.enablePermBtn} accessibilityRole="button">
                  <Text style={styles.enablePermBtnText}>
                    {permission && !permission.canAskAgain ? "Open Settings" : "Enable Camera"}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => void handlePickFromGallery()} style={styles.pickGalleryBtn}>
                  <Text style={styles.pickGalleryText}>Choose from Gallery</Text>
                </TouchableOpacity>
              </View>
            )}

            <View style={styles.cameraTopBar}>
              <TouchableOpacity
                onPress={handleClose}
                style={styles.topIconBtn}
                accessibilityRole="button"
                accessibilityLabel="Close camera"
              >
                <X size={26} color="#FFFFFF" />
              </TouchableOpacity>
              {cameraReady && (
                <TouchableOpacity
                  onPress={() => setFlash((f) => (f === "off" ? "on" : "off"))}
                  style={styles.topIconBtn}
                  accessibilityRole="button"
                  accessibilityLabel={flash === "on" ? "Turn flash off" : "Turn flash on"}
                >
                  {flash === "on" ? (
                    <Zap size={22} color="#FBBF24" fill="#FBBF24" />
                  ) : (
                    <ZapOff size={22} color="#FFFFFF" />
                  )}
                </TouchableOpacity>
              )}
            </View>

            <View style={styles.cameraBottomControls}>
              <View style={styles.shutterRow}>
                <TouchableOpacity
                  onPress={() => void handlePickFromGallery()}
                  style={[styles.galleryPreviewSquare, styles.galleryIconWrap]}
                  accessibilityRole="button"
                  accessibilityLabel="Choose from gallery"
                >
                  <ImageIcon size={20} color="#FFFFFF" />
                </TouchableOpacity>

                {cameraReady ? (
                  <TouchableOpacity
                    onPress={() => void handleCapture()}
                    activeOpacity={0.8}
                    style={styles.shutterOuterRing}
                    accessibilityRole="button"
                    accessibilityLabel="Take photo"
                  >
                    <View style={styles.shutterInnerCircle} />
                  </TouchableOpacity>
                ) : (
                  <View style={[styles.shutterOuterRing, { opacity: 0 }]} />
                )}

                {cameraReady ? (
                  <TouchableOpacity
                    onPress={() => setFacing((f) => (f === "back" ? "front" : "back"))}
                    style={styles.flipCameraBtn}
                    accessibilityRole="button"
                    accessibilityLabel="Flip camera"
                  >
                    <RefreshCw size={22} color="#FFFFFF" />
                  </TouchableOpacity>
                ) : (
                  <View style={styles.flipCameraBtn} />
                )}
              </View>
            </View>
          </View>
        )}
      </View>
    </Modal>
  );
}
