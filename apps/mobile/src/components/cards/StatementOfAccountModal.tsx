import React, { useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from "react-native";
import { Modal } from "../common/Modal";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ArrowLeft, Ticket, FileText } from "../../theme/icons";
import { useThemeStore } from "../../theme/theme";
import type { PassRow } from "sodia-core";
import { useEcosystemStore } from "../../store/ecosystemStore";
import {
  formatPhp,
  isCourtPass,
  passCharge,
  passChargeLabel,
  passStatusLabel,
  passTitle,
  passVenueName,
} from "../../lib/passDisplay";
import { useEdgeSwipeBack } from "../../hooks/useDismissGestures";
import { SATIN_INK, satin } from "../../theme/brand";

interface StatementOfAccountModalProps {
  visible: boolean;
  passes: readonly PassRow[];
  onClose: () => void;
  onSelectPass: (pass: PassRow) => void;
}

export function StatementOfAccountModal({ visible, passes, onClose, onSelectPass }: StatementOfAccountModalProps) {
  const insets = useSafeAreaInsets();
  const edgeBack = useEdgeSwipeBack(() => onClose());
  const { colors } = useThemeStore();
  const [filter, setFilter] = useState<"all" | "passes" | "courts">("all");

  const { facilities, purchases, venueNames } = useEcosystemStore();

  const shown = passes.filter((p) =>
    filter === "all" ? true : filter === "courts" ? isCourtPass(p) : !isCourtPass(p),
  );
  const totalSpent = passes.reduce((sum, p) => sum + (passCharge(purchases[p.id])?.totalChargePhp ?? 0), 0);

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View {...edgeBack} style={[styles.container, { backgroundColor: colors.bgScreen }]}>
        {/* HEADER BAR WITH SAFE NOTCH INSET */}
        <View
          style={[
            styles.topBar,
            {
              paddingTop: insets.top + 10,
              backgroundColor: colors.bgHeader,
              borderBottomColor: colors.borderColor,
            },
          ]}
        >
          <TouchableOpacity
            onPress={onClose}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            style={styles.backBtn}
          >
            <ArrowLeft size={20} color={colors.textPrimary} />
            <Text style={[styles.backBtnText, { color: colors.textPrimary }]}>Wallet</Text>
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>Statement</Text>
          <View style={{ width: 44 }} />
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
          {/* LEDGER OVERVIEW CARD */}
          <View style={[styles.summaryCard, { backgroundColor: colors.bgCard, borderColor: colors.borderColor }]}>
            <Text style={[styles.summaryLabel, { color: colors.textMuted }]}>Total spent</Text>
            <Text style={[styles.summaryAmount, { color: colors.textPrimary }]}>{formatPhp(totalSpent)}</Text>
            <View style={styles.summaryMetaRow}>
              <Text style={[styles.summaryMeta, { color: colors.textMuted }]}>
                {passes.length} {passes.length === 1 ? "pass" : "passes"}
              </Text>
            </View>
          </View>

          {/* FILTER ROW */}
          <View style={styles.filterRow}>
            {(["all", "passes", "courts"] as const).map((fil) => (
              <TouchableOpacity
                key={fil}
                onPress={() => setFilter(fil)}
                style={[
                  styles.filterPill,
                  { backgroundColor: colors.bgCardSecondary, borderColor: colors.borderColor },
                  filter === fil && styles.filterPillActive,
                ]}
              >
                <Text
                  style={[styles.filterText, { color: colors.textMuted }, filter === fil && styles.filterTextActive]}
                >
                  {fil === "all" ? `All (${passes.length})` : fil === "passes" ? "Passes" : "Courts"}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* TRANSACTION LIST OR EMPTY STATE */}
          {shown.length === 0 ? (
            <View style={[styles.emptyCard, { backgroundColor: colors.bgCard, borderColor: colors.borderColor }]}>
              <Ticket size={36} color={colors.textMuted} />
              <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
                {passes.length === 0 ? "No purchases yet" : "Nothing in this category"}
              </Text>
              <Text style={[styles.emptySub, { color: colors.textMuted }]}>
                Your passes, memberships and court bookings will appear here.
              </Text>
            </View>
          ) : (
            <View style={styles.txList}>
              {shown.map((p) => (
                <TouchableOpacity
                  key={p.id}
                  onPress={() => onSelectPass(p)}
                  style={[styles.txRow, { backgroundColor: colors.bgCard, borderColor: colors.borderColor }]}
                >
                  <View style={[styles.txIconWrap, { backgroundColor: colors.accentMuted }]}>
                    <FileText size={16} color={colors.accent} />
                  </View>
                  <View style={styles.txDetails}>
                    <Text style={[styles.txTitle, { color: colors.textPrimary }]}>
                      {passTitle(p, passVenueName(p, facilities, purchases[p.id], venueNames))}
                    </Text>
                    <Text style={[styles.txDate, { color: colors.textMuted }]}>
                      {p.created_at ? new Date(p.created_at).toLocaleDateString() : ""} •{" "}
                      {passVenueName(p, facilities, purchases[p.id], venueNames)}
                    </Text>
                  </View>
                  <View style={styles.txRight}>
                    <Text style={[styles.txPrice, { color: colors.textPrimary }]}>
                      {passChargeLabel(p, purchases[p.id])}
                    </Text>
                    <Text style={[styles.txStatus, { color: colors.textMuted }]}>{passStatusLabel(p)}</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {/* FOOTER CLOSE BUTTON */}
          <TouchableOpacity onPress={onClose} style={[styles.footerBackBtn, { backgroundColor: colors.bgInput }]}>
            <Text style={[styles.footerBackText, { color: colors.textPrimary }]}>Close Statement</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  backBtn: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 44, paddingVertical: 4 },
  backBtnText: { fontSize: 13, fontWeight: "600" },
  headerTitle: { fontSize: 12, fontWeight: "800" },
  content: { padding: 16 },
  summaryCard: { borderRadius: 16, padding: 18, marginBottom: 16, borderWidth: 1 },
  summaryLabel: { fontSize: 10, fontWeight: "700" },
  summaryAmount: { fontSize: 28, fontWeight: "800", marginTop: 6 },
  summaryMetaRow: { flexDirection: "row", gap: 6, marginTop: 6 },
  summaryMeta: { fontSize: 11, fontWeight: "600" },
  filterRow: { flexDirection: "row", gap: 8, marginBottom: 14 },
  filterPill: { borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6, borderWidth: 1 },
  filterPillActive: { ...satin, borderColor: "transparent" },
  filterText: { fontSize: 11, fontWeight: "600" },
  filterTextActive: { color: SATIN_INK },
  emptyCard: { borderRadius: 14, padding: 32, alignItems: "center", borderWidth: 1 },
  emptyTitle: { fontSize: 14, fontWeight: "600", marginTop: 10 },
  emptySub: { fontSize: 11, textAlign: "center", marginTop: 4, maxWidth: 260 },
  txList: { gap: 8, marginBottom: 16 },
  txRow: { flexDirection: "row", alignItems: "center", borderRadius: 12, padding: 12, borderWidth: 1 },
  txIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  txDetails: { flex: 1, marginLeft: 12 },
  txTitle: { fontSize: 13, fontWeight: "600" },
  txDate: { fontSize: 11, marginTop: 2 },
  txRight: { alignItems: "flex-end" },
  txPrice: { fontSize: 13, fontWeight: "700" },
  txStatus: { fontSize: 10, fontWeight: "700", marginTop: 2 },
  footerBackBtn: { borderRadius: 10, paddingVertical: 12, alignItems: "center", marginTop: 8, marginBottom: 24 },
  footerBackText: { fontSize: 13, fontWeight: "600" },
});
