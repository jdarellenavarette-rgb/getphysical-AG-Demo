import React, { useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator } from "react-native";
import { UserCheck, UserPlus, UserX } from "../../theme/icons";
import type { FriendshipState } from "sodia-core";
import { useThemeStore } from "../../theme/theme";
import { friendAction, type FriendAction } from "../../services/profileService";
import { useRequireAccount } from "../../hooks/useRequireAccount";
import { showAlert } from "../../lib/alerts";
import { haptics } from "../../lib/haptics";
import { SATIN_INK, satin } from "../../theme/brand";

interface FriendButtonProps {
  userId: string;
  name: string;
  state: FriendshipState;
  onChange: (state: FriendshipState) => void;
}

/** Add friend, Cancel request, Confirm or Delete, or Friends (with Unfriend), depending on where we stand. */
export function FriendButton({ userId, name, state, onChange }: FriendButtonProps) {
  const { colors } = useThemeStore();
  const requireAccount = useRequireAccount();
  const [busy, setBusy] = useState(false);

  const run = async (action: FriendAction) => {
    if (!requireAccount("add friends")) return;
    setBusy(true);
    const result = await friendAction(userId, action);
    setBusy(false);
    if (!result.ok) return showAlert("Not done", result.message);
    if (action === "add" || action === "confirm") haptics.success();
    onChange(result.data);
  };

  const solid = [styles.button, satin];
  const soft = [styles.button, { backgroundColor: colors.bgCard, borderColor: colors.borderColor, borderWidth: 1 }];
  const label = (text: string, light: boolean) => (
    <Text style={[styles.text, { color: light ? SATIN_INK : colors.textPrimary }]}>{text}</Text>
  );
  if (busy) {
    return (
      <View style={soft}>
        <ActivityIndicator size="small" color={colors.textPrimary} />
      </View>
    );
  }

  if (state === "INCOMING") {
    return (
      <View style={styles.pair}>
        <TouchableOpacity onPress={() => void run("confirm")} style={solid} accessibilityRole="button">
          <UserCheck size={16} color={SATIN_INK} />
          {label("Confirm", true)}
        </TouchableOpacity>
        <TouchableOpacity onPress={() => void run("delete")} style={soft} accessibilityRole="button">
          {label("Delete", false)}
        </TouchableOpacity>
      </View>
    );
  }
  if (state === "OUTGOING") {
    return (
      <TouchableOpacity onPress={() => void run("cancel")} style={soft} accessibilityRole="button">
        <UserX size={16} color={colors.textPrimary} />
        {label("Cancel request", false)}
      </TouchableOpacity>
    );
  }
  if (state === "FRIENDS") {
    return (
      <TouchableOpacity
        onPress={() =>
          showAlert(`Unfriend ${name}?`, "You'll be removed from each other's friends.", [
            { text: "Cancel", style: "cancel" },
            { text: "Unfriend", style: "destructive", onPress: () => void run("unfriend") },
          ])
        }
        style={soft}
        accessibilityRole="button"
        accessibilityLabel={`Friends with ${name}`}
      >
        <UserCheck size={16} color={colors.textPrimary} />
        {label("Friends", false)}
      </TouchableOpacity>
    );
  }
  return (
    <TouchableOpacity onPress={() => void run("add")} style={solid} accessibilityRole="button">
      <UserPlus size={16} color={SATIN_INK} />
      {label("Add friend", true)}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  pair: { flex: 1, flexDirection: "row", gap: 8 },
  button: {
    flex: 1,
    minHeight: 40,
    borderRadius: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingHorizontal: 12,
  },
  text: { fontSize: 14, fontWeight: "600" },
});
