import React, { useState } from "react";
import { ActivityIndicator, StyleSheet, Switch, Text, TextInput, TouchableOpacity, View } from "react-native";
import { Modal } from "./Modal";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, CircleCheck, LogIn } from "../../theme/icons";
import { PROBLEM_TOPICS, problemReportInputSchema, type ProblemReportInput } from "sodia-core";
import { useThemeStore } from "../../theme/theme";
import { useEcosystemStore } from "../../store/ecosystemStore";
import { useEdgeSwipeBack } from "../../hooks/useDismissGestures";
import { sendProblemReport } from "../../services/supportService";
import { haptics } from "../../lib/haptics";
import { ChoiceChips } from "./ChoiceChips";
import { EmptyState } from "./EmptyState";
import { SATIN_INK, satin } from "../../theme/brand";

const MAX = 2000;

/** "Report a problem": a topic, what happened, and whether the team may email back. */
export function ReportProblemModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const edgeBack = useEdgeSwipeBack(() => onClose());
  const { colors } = useThemeStore();
  const { isGuest, setIsGuest } = useEcosystemStore();
  const [sent, setSent] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const form = useForm<ProblemReportInput>({
    resolver: zodResolver(problemReportInputSchema),
    mode: "onChange",
    defaultValues: { topic: undefined, message: "", mayContact: true },
  });
  const { isSubmitting, errors } = form.formState;

  const close = () => {
    onClose();
    // Ready for a fresh report next time.
    setSent(false);
    setFailure(null);
    form.reset();
  };

  const submit = form.handleSubmit(async (values) => {
    setFailure(null);
    const result = await sendProblemReport(values);
    if (result.ok) {
      haptics.success();
      setSent(true);
    } else {
      haptics.warning();
      setFailure(result.message);
    }
  });

  const input = { color: colors.textPrimary, borderColor: colors.borderColor, backgroundColor: colors.bgCard };
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={close}>
      <View {...edgeBack} style={[styles.container, { backgroundColor: colors.bgScreen }]}>
        <View
          style={[
            styles.topBar,
            { paddingTop: insets.top + 10, borderBottomColor: colors.borderColor, backgroundColor: colors.bgHeader },
          ]}
        >
          <TouchableOpacity onPress={close} style={styles.backBtn} accessibilityRole="button">
            <ArrowLeft size={20} color={colors.textPrimary} />
            <Text style={[styles.backText, { color: colors.textPrimary }]}>Back</Text>
          </TouchableOpacity>
          <Text style={[styles.title, { color: colors.textPrimary }]}>Report a problem</Text>
          <View style={{ width: 60 }} />
        </View>

        {isGuest ? (
          <EmptyState
            icon={LogIn}
            title="Sign in to send a report"
            body="So we can follow up, reports are sent from your account."
            actionLabel="Sign in"
            onAction={() => {
              close();
              setIsGuest(false);
            }}
          />
        ) : sent ? (
          <EmptyState
            icon={CircleCheck}
            title="Sent. Thank you."
            body="We read every report, and reply by email when you allowed it and we need more detail."
            actionLabel="Done"
            onAction={close}
          />
        ) : (
          <View style={styles.body}>
            <Controller
              control={form.control}
              name="topic"
              render={({ field }) => (
                <ChoiceChips
                  label="What is it about?"
                  options={PROBLEM_TOPICS}
                  selected={field.value ?? null}
                  onSelect={field.onChange}
                />
              )}
            />
            {errors.topic ? <Text style={styles.error}>{errors.topic.message}</Text> : null}

            <Text style={[styles.label, { color: colors.textSecondary }]}>What happened?</Text>
            <Controller
              control={form.control}
              name="message"
              render={({ field }) => (
                <TextInput
                  value={field.value}
                  onChangeText={field.onChange}
                  onBlur={field.onBlur}
                  multiline
                  maxLength={MAX}
                  placeholder="What you were doing, what you expected, and what happened instead."
                  placeholderTextColor={colors.textMuted}
                  style={[styles.message, input, errors.message && styles.invalid]}
                  accessibilityLabel="What happened?"
                />
              )}
            />
            <View style={styles.row}>
              <Text style={styles.error}>{errors.message?.message ?? ""}</Text>
              <Text style={[styles.count, { color: colors.textMuted }]}>
                {form.watch("message").length}/{MAX}
              </Text>
            </View>

            <Controller
              control={form.control}
              name="mayContact"
              render={({ field }) => (
                <View style={styles.switchRow}>
                  <Text style={[styles.switchLabel, { color: colors.textPrimary }]}>You may email me about this</Text>
                  <Switch
                    value={field.value}
                    onValueChange={field.onChange}
                    accessibilityLabel="You may email me about this"
                  />
                </View>
              )}
            />
            <Text style={[styles.hint, { color: colors.textMuted }]}>
              Please don't include passwords or card numbers.
            </Text>

            {failure ? (
              <Text style={styles.error} accessibilityRole="alert">
                {failure}
              </Text>
            ) : null}
            <TouchableOpacity
              onPress={() => void submit()}
              disabled={isSubmitting}
              style={[styles.send, satin, isSubmitting && styles.dim]}
              accessibilityRole="button"
              accessibilityState={{ disabled: isSubmitting, busy: isSubmitting }}
            >
              {isSubmitting ? (
                <ActivityIndicator color={SATIN_INK} />
              ) : (
                <Text style={styles.sendText}>Send to GetPhysical</Text>
              )}
            </TouchableOpacity>
          </View>
        )}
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
  label: { fontSize: 12, fontWeight: "600", marginTop: 8, marginBottom: 8 },
  message: { minHeight: 140, borderWidth: 1, borderRadius: 12, padding: 12, fontSize: 15, textAlignVertical: "top" },
  invalid: { borderColor: "#F87171" },
  row: { flexDirection: "row", justifyContent: "space-between", marginTop: 4, minHeight: 18 },
  count: { fontSize: 11 },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 48,
    marginTop: 8,
  },
  switchLabel: { fontSize: 14, fontWeight: "600" },
  hint: { fontSize: 12, marginTop: 4 },
  error: { color: "#F87171", fontSize: 12, lineHeight: 17, flex: 1 },
  send: { minHeight: 50, borderRadius: 14, alignItems: "center", justifyContent: "center", marginTop: 16 },
  sendText: { color: SATIN_INK, fontSize: 15, fontWeight: "700" },
  dim: { opacity: 0.6 },
});
