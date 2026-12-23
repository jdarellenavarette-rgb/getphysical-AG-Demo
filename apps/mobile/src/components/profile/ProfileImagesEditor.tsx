import React, { useState } from "react";
import { View, Text, TouchableOpacity, Image, StyleSheet, ActivityIndicator } from "react-native";
import { Camera, ImagePlus, Trash2 } from "lucide-react-native";
import { useThemeStore } from "../../theme/theme";
import { useEcosystemStore } from "../../store/ecosystemStore";
import { changeProfileImage, removeProfileImage, type ProfileImage } from "../../services/profileService";
import { ActionMenu, type MenuAction } from "../safety/ActionMenu";
import { Avatar } from "../common/Avatar";
import { showAlert } from "../../lib/alerts";
import { haptics } from "../../lib/haptics";

/** The cover photo with the profile photo over it, each with a camera button to change or remove it. */
export function ProfileImagesEditor() {
  const { colors } = useThemeStore();
  const { profile, setProfile } = useEcosystemStore();
  const [busy, setBusy] = useState<ProfileImage | null>(null);
  const [menu, setMenu] = useState<MenuAction[] | null>(null);
  const current = (kind: ProfileImage) => (kind === "avatar" ? profile.avatar_url : profile.cover_url);
  const apply = (kind: ProfileImage, url: string | null) =>
    setProfile({
      ...useEcosystemStore.getState().profile,
      ...(kind === "avatar" ? { avatar_url: url } : { cover_url: url }),
    });

  const change = async (kind: ProfileImage) => {
    setBusy(kind);
    const result = await changeProfileImage(kind, current(kind));
    setBusy(null);
    if (!result.ok) return showAlert("Photo not changed", result.message);
    if (result.data) {
      haptics.success();
      apply(kind, result.data);
    }
  };
  const remove = async (kind: ProfileImage) => {
    setBusy(kind);
    const result = await removeProfileImage(kind, current(kind));
    setBusy(null);
    if (!result.ok) return showAlert("Photo not removed", result.message);
    apply(kind, null);
  };
  const open = (kind: ProfileImage) => {
    const noun = kind === "avatar" ? "profile photo" : "cover photo";
    setMenu([
      { label: `Choose a ${noun}`, Icon: ImagePlus, onPress: () => void change(kind) },
      ...(current(kind)
        ? [{ label: `Remove ${noun}`, Icon: Trash2, danger: true, onPress: () => void remove(kind) }]
        : []),
    ]);
  };

  const cameraButton = (kind: ProfileImage, label: string) => (
    <TouchableOpacity
      onPress={() => open(kind)}
      style={[styles.camera, { backgroundColor: colors.bgCard, borderColor: colors.bgScreen }]}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      {busy === kind ? (
        <ActivityIndicator size="small" color={colors.textPrimary} />
      ) : (
        <Camera size={16} color={colors.textPrimary} />
      )}
    </TouchableOpacity>
  );

  return (
    <View>
      <TouchableOpacity onPress={() => open("cover")} activeOpacity={0.9} accessibilityLabel="Change cover photo">
        <View style={[styles.cover, { backgroundColor: colors.bgCardSecondary }]}>
          {profile.cover_url ? (
            <Image source={{ uri: profile.cover_url }} style={StyleSheet.absoluteFill} />
          ) : (
            <Text style={[styles.hint, { color: colors.textMuted }]}>Add a cover photo</Text>
          )}
        </View>
      </TouchableOpacity>
      <View style={styles.coverCamera}>{cameraButton("cover", "Change cover photo")}</View>
      <View style={styles.avatarRow}>
        <View>
          <Avatar
            uri={profile.avatar_url}
            name={profile.name}
            size={96}
            style={[styles.avatar, { borderColor: colors.bgScreen }]}
          />
          <View style={styles.avatarCamera}>{cameraButton("avatar", "Change profile photo")}</View>
        </View>
      </View>
      <ActionMenu actions={menu} onClose={() => setMenu(null)} />
    </View>
  );
}

const styles = StyleSheet.create({
  cover: { height: 140, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  hint: { fontSize: 13, fontWeight: "600" },
  coverCamera: { position: "absolute", right: 12, top: 96 },
  avatarRow: { marginTop: -48, paddingHorizontal: 16 },
  avatar: { borderWidth: 4 },
  avatarCamera: { position: "absolute", right: -2, bottom: 2 },
  camera: { width: 34, height: 34, borderRadius: 17, borderWidth: 2, alignItems: "center", justifyContent: "center" },
});
