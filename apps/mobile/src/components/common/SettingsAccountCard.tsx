import React, { useState } from "react";
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { LogIn, LogOut, Pencil, Trash2 } from "../../theme/icons";
import { useThemeStore } from "../../theme/theme";
import { SATIN_INK, satin } from "../../theme/brand";
import { useEcosystemStore } from "../../store/ecosystemStore";
import { signOut } from "../../services/authService";
import { deleteMyAccount } from "../../services/accountService";
import { showAlert } from "../../lib/alerts";

/** Settings → Account: status, edit profile, sign out, and deleting the account. */
export function SettingsAccountCard({ onClose, onEditProfile }: { onClose: () => void; onEditProfile: () => void }) {
  const { colors } = useThemeStore();
  const { isGuest, setIsGuest } = useEcosystemStore();
  const [deleting, setDeleting] = useState(false);

  const confirmDelete = () =>
    showAlert(
      "Delete your account?",
      "Your profile, training, meals, posts and follows are removed and you can't sign in again. " +
        "Payments and check-ins stay with the businesses, without your name. This can't be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            setDeleting(true);
            const result = await deleteMyAccount();
            setDeleting(false);
            if (result.ok) {
              onClose();
              setIsGuest(false);
              showAlert("Account deleted", "Your account is closed. Thank you for training with GetPhysical.");
            } else {
              showAlert("Couldn't delete your account", result.message);
            }
          },
        },
      ],
    );

  return (
    <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.borderColor }]}>
      <Text style={[styles.cardHeader, { color: colors.textMuted }]}>Account</Text>
      <View style={[styles.row, { borderBottomColor: colors.borderLight }]}>
        <Text style={[styles.label, { color: colors.textSecondary }]}>Status</Text>
        <Text style={[styles.value, { color: colors.textSecondary }]}>{isGuest ? "Guest preview" : "Signed in"}</Text>
      </View>
      {!isGuest && (
        <TouchableOpacity onPress={onEditProfile} style={styles.linkRow} accessibilityRole="button">
          <Pencil size={15} color={colors.textPrimary} />
          <Text style={[styles.linkText, { color: colors.textPrimary }]}>Edit profile</Text>
        </TouchableOpacity>
      )}
      <TouchableOpacity
        onPress={async () => {
          onClose();
          if (!isGuest) await signOut();
          setIsGuest(false);
        }}
        style={[styles.authActionBtn, isGuest ? satin : { backgroundColor: colors.bgCardSecondary }]}
        accessibilityRole="button"
      >
        {isGuest ? <LogIn size={15} color={SATIN_INK} /> : <LogOut size={15} color="#F87171" />}
        <Text style={[styles.authActionBtnText, { color: isGuest ? SATIN_INK : "#F87171" }]}>
          {isGuest ? "Sign In or Create Account" : "Sign Out"}
        </Text>
      </TouchableOpacity>
      {!isGuest && (
        <TouchableOpacity
          onPress={confirmDelete}
          disabled={deleting}
          style={styles.deleteRow}
          accessibilityRole="button"
          accessibilityState={{ busy: deleting }}
        >
          {deleting ? <ActivityIndicator size="small" color="#F87171" /> : <Trash2 size={14} color="#F87171" />}
          <Text style={styles.deleteText}>Delete account</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 16, padding: 16, borderWidth: 1 },
  cardHeader: { fontSize: 10, fontWeight: "700" },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  label: { fontSize: 13 },
  value: { fontSize: 13, fontWeight: "600" },
  linkRow: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 44 },
  linkText: { fontSize: 14, fontWeight: "600" },
  authActionBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 12,
    borderRadius: 10,
    marginTop: 12,
  },
  authActionBtnText: { fontSize: 13, fontWeight: "700" },
  deleteRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    minHeight: 44,
    marginTop: 6,
  },
  deleteText: { color: "#F87171", fontSize: 13, fontWeight: "600" },
});
