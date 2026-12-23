import React, { useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { Modal } from "../common/Modal";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Controller, useForm, type FieldPath } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft } from "../../theme/icons";
import { profileEditSchema, withScheme, type ProfileEditInput } from "sodia-core";
import { useThemeStore } from "../../theme/theme";
import { useEcosystemStore } from "../../store/ecosystemStore";
import { useEdgeSwipeBack } from "../../hooks/useDismissGestures";
import { updateMyProfile } from "../../services/accountService";
import { isUsernameAvailable } from "../../services/authService";
import { haptics } from "../../lib/haptics";
import { ProfileImagesEditor } from "./ProfileImagesEditor";
import { SportsPicker } from "./SportsPicker";
import { SATIN_INK, satin } from "../../theme/brand";

type TextField = Exclude<FieldPath<ProfileEditInput>, "sports" | `sports.${number}`>;
const FIELDS: { name: TextField; label: string; multiline?: boolean; max: number; hint?: string }[] = [
  { name: "firstName", label: "First name", max: 40 },
  { name: "lastName", label: "Last name", max: 40 },
  { name: "username", label: "Username", max: 24 },
  { name: "bio", label: "Bio", multiline: true, max: 150 },
  { name: "city", label: "City", max: 60, hint: "e.g. Quezon City" },
  { name: "website", label: "Website", max: 200, hint: "e.g. yourname.com" },
];

/** Your profile and cover photos, name, username, bio, city, website and sports. The date of birth stays as set. */
export function EditProfileModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const edgeBack = useEdgeSwipeBack(() => onClose());
  const { colors } = useThemeStore();
  const { profile, setProfile } = useEcosystemStore();
  const [failure, setFailure] = useState<string | null>(null);
  const form = useForm<ProfileEditInput>({ resolver: zodResolver(profileEditSchema), mode: "onChange" });
  const { isSubmitting, errors } = form.formState;

  // Each open starts from the profile as it is now.
  useEffect(() => {
    if (!visible) return;
    setFailure(null);
    form.reset({
      firstName: profile.first_name ?? "",
      lastName: profile.last_name ?? "",
      username: profile.username ?? "",
      bio: profile.bio ?? "",
      city: profile.city ?? "",
      website: profile.website_url ?? "",
      sports: profile.sports ?? [],
    });
  }, [visible, profile, form]);

  const checkUsername = async (username: string) => {
    if (!username || username === profile.username || form.getFieldState("username").invalid) return;
    if (!(await isUsernameAvailable(username))) form.setError("username", { message: "That username is taken." });
  };

  const submit = form.handleSubmit(async (values) => {
    setFailure(null);
    const result = await updateMyProfile(values);
    if (result.ok) {
      haptics.success();
      setProfile({
        ...profile,
        first_name: values.firstName,
        last_name: values.lastName,
        name: `${values.firstName} ${values.lastName}`,
        username: values.username,
        bio: values.bio || null,
        city: values.city || null,
        website_url: withScheme(values.website) || null,
        sports: values.sports.length ? values.sports : null,
      });
      onClose();
      return;
    }
    haptics.warning();
    if (result.reason === "username_taken") form.setError("username", { message: result.message });
    else setFailure(result.message);
  });

  const input = { color: colors.textPrimary, borderColor: colors.borderColor, backgroundColor: colors.bgCard };
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View {...edgeBack} style={[styles.container, { backgroundColor: colors.bgScreen }]}>
        <View
          style={[
            styles.topBar,
            { paddingTop: insets.top + 10, borderBottomColor: colors.borderColor, backgroundColor: colors.bgHeader },
          ]}
        >
          <TouchableOpacity onPress={onClose} style={styles.backBtn} accessibilityRole="button">
            <ArrowLeft size={20} color={colors.textPrimary} />
            <Text style={[styles.backText, { color: colors.textPrimary }]}>Back</Text>
          </TouchableOpacity>
          <Text style={[styles.title, { color: colors.textPrimary }]}>Edit profile</Text>
          <View style={{ width: 60 }} />
        </View>

        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}>
          <ProfileImagesEditor />
          <View style={styles.body}>
            {FIELDS.map((f) => (
              <View key={f.name}>
                <Text style={[styles.label, { color: colors.textSecondary }]}>{f.label}</Text>
                <Controller
                  control={form.control}
                  name={f.name}
                  render={({ field }) => (
                    <TextInput
                      value={field.value ?? ""}
                      onChangeText={field.onChange}
                      onBlur={() => {
                        field.onBlur();
                        if (f.name === "username") void checkUsername(field.value ?? "");
                      }}
                      multiline={f.multiline}
                      maxLength={f.max}
                      autoCapitalize={f.name === "username" || f.name === "website" ? "none" : "words"}
                      placeholder={f.hint}
                      placeholderTextColor={colors.textMuted}
                      keyboardType={f.name === "website" ? "url" : "default"}
                      autoCorrect={false}
                      style={[styles.input, f.multiline && styles.multiline, input, errors[f.name] && styles.invalid]}
                      accessibilityLabel={f.label}
                    />
                  )}
                />
                <Text style={styles.error}>{errors[f.name]?.message ?? ""}</Text>
              </View>
            ))}

            <Text style={[styles.label, { color: colors.textSecondary }]}>Sports</Text>
            <Controller
              control={form.control}
              name="sports"
              render={({ field }) => <SportsPicker value={field.value ?? []} onChange={field.onChange} />}
            />
            <Text style={styles.error}>{errors.sports?.message ?? ""}</Text>

            {failure ? (
              <Text style={styles.error} accessibilityRole="alert">
                {failure}
              </Text>
            ) : null}
            <TouchableOpacity
              onPress={() => void submit()}
              disabled={isSubmitting}
              style={[styles.save, satin, isSubmitting && styles.dim]}
              accessibilityRole="button"
              accessibilityState={{ disabled: isSubmitting, busy: isSubmitting }}
            >
              {isSubmitting ? <ActivityIndicator color={SATIN_INK} /> : <Text style={styles.saveText}>Save</Text>}
            </TouchableOpacity>
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  topBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  backBtn: { flexDirection: "row", alignItems: "center", minWidth: 60, minHeight: 44 },
  backText: { fontSize: 13, fontWeight: "600", marginLeft: 4 },
  title: { fontSize: 16, fontWeight: "700" },
  body: { padding: 16 },
  label: { fontSize: 12, fontWeight: "600", marginTop: 6, marginBottom: 6 },
  input: { minHeight: 46, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, fontSize: 15 },
  multiline: { minHeight: 90, paddingTop: 12, textAlignVertical: "top" },
  invalid: { borderColor: "#F87171" },
  error: { color: "#F87171", fontSize: 12, lineHeight: 17, minHeight: 17, marginTop: 2 },
  save: { minHeight: 50, borderRadius: 14, alignItems: "center", justifyContent: "center", marginTop: 12 },
  saveText: { color: SATIN_INK, fontSize: 15, fontWeight: "700" },
  dim: { opacity: 0.6 },
});
