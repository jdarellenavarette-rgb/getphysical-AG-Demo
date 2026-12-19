import React, { useEffect, useState } from "react";
import { View, Text, TextInput, TouchableOpacity, Pressable, StyleSheet, Switch } from "react-native";
import { Modal } from "../common/Modal";
import { Check, ShieldCheck } from "lucide-react-native";
import { REPORT_DETAILS_MAX, REPORT_REASONS, reportKindLabel, type ReportReason } from "sodia-core";
import { useThemeStore } from "../../theme/theme";
import { reportContent } from "../../services/safetyService";
import { useBlockStore } from "../../store/blockStore";
import { useReportStore, type ReportScope } from "../../store/reportStore";
import { haptics } from "../../lib/haptics";

/** The report form for one screen: why, optional details, and whether to block them too. */
export function ReportSheetHost({ scope }: { scope: ReportScope }) {
  const { colors } = useThemeStore();
  const request = useReportStore((state) => (state.request?.scope === scope ? state.request : null));
  const close = useReportStore((state) => state.close);
  const alreadyBlocked = useBlockStore((state) => state.blocked.some((p) => p.id === request?.owner?.id));
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [details, setDetails] = useState("");
  const [alsoBlock, setAlsoBlock] = useState(false);
  const [state, setState] = useState<{ status: "idle" | "sending" | "sent" | "error"; message?: string }>({
    status: "idle",
  });

  useEffect(() => {
    setReason(null);
    setDetails("");
    setAlsoBlock(false);
    setState({ status: "idle" });
  }, [request?.targetId, request?.kind]);

  if (!request) return null;
  const owner = request.owner;

  const send = async () => {
    if (!reason || state.status === "sending") return;
    setState({ status: "sending" });
    const result = await reportContent({
      kind: request.kind,
      targetId: request.targetId,
      reason,
      details: details.trim() || undefined,
    });
    if (!result.ok) return setState({ status: "error", message: result.message });
    if (alsoBlock && owner) {
      const failed = await useBlockStore.getState().block({
        id: owner.id,
        name: owner.name,
        username: owner.username ?? null,
        avatar: owner.avatar ?? "",
      });
      if (failed) return setState({ status: "error", message: `Reported, but not blocked. ${failed}` });
    }
    haptics.success();
    setState({ status: "sent" });
  };

  return (
    <Modal visible transparent animationType="fade" onRequestClose={close}>
      <Pressable style={styles.backdrop} onPress={close} accessibilityLabel="Close">
        <Pressable style={[styles.sheet, { backgroundColor: colors.bgCard }]} onPress={() => undefined}>
          {state.status === "sent" ? (
            <View style={styles.done}>
              <ShieldCheck size={36} color={colors.accent} />
              <Text style={[styles.title, { color: colors.textPrimary }]}>Thanks for telling us</Text>
              <Text style={[styles.body, { color: colors.textMuted }]}>
                The GetPhysical team will review it. The person isn't told who reported them.
                {alsoBlock && owner ? ` You've blocked ${owner.name}.` : ""}
              </Text>
              <TouchableOpacity onPress={close} style={[styles.primary, { backgroundColor: colors.accentSolid }]}>
                <Text style={styles.primaryText}>Done</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>
              <Text style={[styles.title, { color: colors.textPrimary }]}>
                Report {reportKindLabel(request.kind).toLowerCase()}
              </Text>
              <Text style={[styles.body, { color: colors.textMuted }]}>Why are you reporting this?</Text>
              <View accessibilityRole="radiogroup">
                {REPORT_REASONS.map((r) => (
                  <TouchableOpacity
                    key={r.value}
                    onPress={() => setReason(r.value)}
                    style={styles.option}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: reason === r.value }}
                  >
                    <Text style={[styles.optionText, { color: colors.textPrimary }]}>{r.label}</Text>
                    {reason === r.value && <Check size={18} color={colors.accent} />}
                  </TouchableOpacity>
                ))}
              </View>
              {reason === "SELF_HARM" && (
                <Text style={[styles.help, { color: colors.textPrimary, borderColor: colors.borderColor }]}>
                  If someone is in danger right now, call 911. For someone to talk to, the NCMH crisis line is 1553
                  (free, any time).
                </Text>
              )}
              <TextInput
                value={details}
                onChangeText={setDetails}
                placeholder="Anything else we should know? (optional)"
                placeholderTextColor={colors.textMuted}
                maxLength={REPORT_DETAILS_MAX}
                multiline
                style={[styles.details, { color: colors.textPrimary, backgroundColor: colors.bgInput }]}
                accessibilityLabel="Details"
              />
              {owner && !alreadyBlocked && (
                <View style={styles.blockRow}>
                  <Text style={[styles.optionText, { color: colors.textPrimary, flex: 1 }]}>
                    Also block {owner.name}
                  </Text>
                  <Switch
                    value={alsoBlock}
                    onValueChange={setAlsoBlock}
                    accessibilityLabel={`Also block ${owner.name}`}
                  />
                </View>
              )}
              {state.status === "error" && <Text style={styles.error}>{state.message}</Text>}
              <TouchableOpacity
                onPress={() => void send()}
                disabled={!reason || state.status === "sending"}
                style={[
                  styles.primary,
                  { backgroundColor: colors.accentSolid },
                  (!reason || state.status === "sending") && styles.dim,
                ]}
                accessibilityRole="button"
                accessibilityState={{ disabled: !reason, busy: state.status === "sending" }}
              >
                <Text style={styles.primaryText}>{state.status === "sending" ? "Sending…" : "Send report"}</Text>
              </TouchableOpacity>
            </>
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.45)", justifyContent: "flex-end" },
  sheet: { borderTopLeftRadius: 18, borderTopRightRadius: 18, padding: 20, paddingBottom: 32, maxHeight: "92%" },
  title: { fontSize: 17, fontWeight: "700" },
  body: { fontSize: 13, lineHeight: 19, marginTop: 6, marginBottom: 6 },
  option: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 9 },
  optionText: { fontSize: 15, fontWeight: "600" },
  help: { fontSize: 13, lineHeight: 19, borderWidth: 1, borderRadius: 10, padding: 10, marginVertical: 6 },
  details: { minHeight: 64, borderRadius: 10, padding: 10, fontSize: 14, marginTop: 8, textAlignVertical: "top" },
  blockRow: { flexDirection: "row", alignItems: "center", paddingVertical: 10 },
  error: { color: "#D0007A", fontSize: 13, marginTop: 6 },
  primary: { borderRadius: 12, paddingVertical: 14, alignItems: "center", marginTop: 12, alignSelf: "stretch" },
  primaryText: { color: "#FFFFFF", fontSize: 15, fontWeight: "700" },
  dim: { opacity: 0.5 },
  done: { alignItems: "center", gap: 8, paddingVertical: 8 },
});
