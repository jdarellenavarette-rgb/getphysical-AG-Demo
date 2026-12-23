import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Check, CloudOff, Ticket } from "../../theme/icons";
import { calculateHybridServiceFee } from "sodia-core";
import { useThemeStore } from "../../theme/theme";
import { SATIN_INK, satin } from "../../theme/brand";
import { formatPhp } from "../../lib/passDisplay";
import type { FacilityPassOption, VenuePlansState } from "../../hooks/useVenuePlans";

interface VenuePlansSectionProps {
  plans: VenuePlansState;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onRetry: () => void;
}

function feeNote(option: FacilityPassOption): string {
  const fee = calculateHybridServiceFee(option.pricePhp, option.billingKind);
  return fee.serviceFeePhp > 0 ? `+ ${formatPhp(fee.serviceFeePhp)} service fee` : "No service fee";
}

/** The venue's plans: loading placeholders, a retry on failure, one line when nothing is on sale. */
export function VenuePlansSection({ plans, selectedId, onSelect, onRetry }: VenuePlansSectionProps) {
  const { colors } = useThemeStore();
  const box = { backgroundColor: colors.bgCardSecondary, borderColor: colors.borderColor };
  // Without app payments the plans are a price list: nothing to choose, nothing to check out.
  const payAtDesk = plans.status === "ready" && plans.payAtDesk;

  return (
    <View style={styles.section}>
      <Text style={[styles.header, { color: colors.textMuted }]}>{payAtDesk ? "Plans" : "Choose a plan"}</Text>

      {plans.status === "loading" ? (
        <View accessibilityLabel="Loading plans" style={styles.list}>
          <View style={[styles.card, styles.skeleton, box]} />
          <View style={[styles.card, styles.skeleton, box]} />
        </View>
      ) : plans.status === "error" ? (
        <View style={[styles.messageBox, box]}>
          <CloudOff size={20} color={colors.textMuted} />
          <Text style={[styles.messageText, { color: colors.textSecondary }]}>
            Couldn't load this venue's plans. {plans.message}
          </Text>
          <TouchableOpacity onPress={onRetry} style={styles.retryBtn} accessibilityRole="button">
            <Text style={[styles.retryText, { color: colors.accent }]}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : plans.options.length === 0 ? (
        <View style={[styles.messageBox, box]}>
          <Ticket size={20} color={colors.textMuted} />
          <Text style={[styles.messageText, { color: colors.textSecondary }]}>
            This venue isn't selling passes in the app right now. Ask at the front desk.
          </Text>
        </View>
      ) : (
        <View style={styles.list}>
          {plans.options.map((option) => {
            const isSelected = !payAtDesk && option.id === selectedId;
            return (
              <TouchableOpacity
                key={option.id}
                onPress={() => onSelect(option.id)}
                disabled={payAtDesk}
                style={[
                  styles.card,
                  box,
                  isSelected && { borderColor: colors.accent, backgroundColor: colors.accentMuted },
                ]}
                accessibilityRole={payAtDesk ? "text" : "radio"}
                accessibilityState={payAtDesk ? undefined : { selected: isSelected }}
              >
                <View style={{ flex: 1 }}>
                  <Text style={[styles.title, { color: colors.textPrimary }]}>{option.title}</Text>
                  <Text style={[styles.subtitle, { color: colors.textMuted }]}>{option.subtitle}</Text>
                  {payAtDesk ? null : (
                    <Text style={[styles.subtitle, { color: colors.textMuted }]}>{feeNote(option)}</Text>
                  )}
                </View>
                <View style={styles.priceCol}>
                  <Text style={[styles.price, { color: colors.accent }]}>{formatPhp(option.pricePhp)}</Text>
                  {payAtDesk ? null : (
                    <View
                      style={[
                        styles.radio,
                        { borderColor: colors.borderColor },
                        isSelected && { ...satin, borderColor: "transparent" },
                      ]}
                    >
                      {isSelected && <Check size={10} color={SATIN_INK} strokeWidth={3} />}
                    </View>
                  )}
                </View>
              </TouchableOpacity>
            );
          })}
          {payAtDesk ? (
            <Text style={[styles.deskNote, { color: colors.textSecondary }]}>
              Paying in the app is coming soon. For now, pay at the front desk and your pass appears in your wallet.
            </Text>
          ) : null}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { marginBottom: 14 },
  header: { fontSize: 10, fontWeight: "700", marginBottom: 10 },
  list: { gap: 10 },
  card: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderRadius: 14,
    padding: 14,
    borderWidth: 1.5,
  },
  skeleton: { height: 68, opacity: 0.6 },
  title: { fontSize: 13, fontWeight: "700" },
  subtitle: { fontSize: 11, marginTop: 3 },
  priceCol: { alignItems: "flex-end", gap: 6, marginLeft: 12 },
  price: { fontSize: 15, fontWeight: "700" },
  radio: { width: 18, height: 18, borderRadius: 9, borderWidth: 1.5, alignItems: "center", justifyContent: "center" },
  deskNote: { fontSize: 12, lineHeight: 17 },
  messageBox: { alignItems: "center", gap: 8, borderRadius: 14, borderWidth: 1, padding: 18 },
  messageText: { fontSize: 13, lineHeight: 18, textAlign: "center" },
  retryBtn: { minHeight: 44, justifyContent: "center", paddingHorizontal: 20 },
  retryText: { fontSize: 13, fontWeight: "700" },
});
