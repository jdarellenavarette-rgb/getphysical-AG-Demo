import React, { useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet, type ViewStyle } from "react-native";
import { QrCode, RotateCw, Zap, Radio } from "../../theme/icons";
import type { PassRow } from "sodia-core";
import { usePassTotp } from "../../hooks/usePassTotp";
import { QrCodeView } from "../common/QrCodeView";
import { useEcosystemStore } from "../../store/ecosystemStore";
import { passTitle } from "../../lib/passDisplay";
import { METAL_ACTIVE, PEARL_ACTIVE } from "../../theme/savedTheme";

/** Words on the card: white on chrome and the usual dark face; graphite on Pearl's white glass. */
const INK = PEARL_ACTIVE ? "#1C1D24" : "#FAFAFA";
const MARK = PEARL_ACTIVE ? "#4A4F5C" : "#D0007A";
import { LiquidMetal } from "../prism/LiquidMetal";

interface ExactVIPCardProps {
  pass: PassRow;
  facilityName: string;
}

/** In Prism the card's face is liquid metal; otherwise the usual dark face. */
const Face = ({ style, children }: { style: ViewStyle; children: React.ReactNode }) =>
  METAL_ACTIVE ? (
    <LiquidMetal style={[style, { backgroundColor: undefined }]} tint={1}>
      {children}
    </LiquidMetal>
  ) : (
    <View style={style}>{children}</View>
  );

export function ExactVIPCard({ pass, facilityName }: ExactVIPCardProps) {
  const { profile } = useEcosystemStore();
  const [isFlipped, setIsFlipped] = useState(false);
  // Codes are only computed while the back (scanner) face is showing.
  const totpState = usePassTotp(pass.id, isFlipped);
  const totp = totpState.status === "ready" ? totpState.totp : null;
  const totpStatusText =
    totpState.status === "signed_out"
      ? "Sign in to activate this pass"
      : totpState.status === "unavailable"
        ? "Pass inactive — no gate code"
        : totpState.status === "loading"
          ? "Loading secure code…"
          : totpState.offline
            ? "Offline code • Touch to flip back"
            : "Scan at the gate • Touch to flip back";

  return (
    <TouchableOpacity activeOpacity={0.92} onPress={() => setIsFlipped((prev) => !prev)} style={styles.cardContainer}>
      {!isFlipped ? (
        // FRONT FACE: HOLOGRAPHIC VIP CARD (in Prism, liquid metal under a dark veil so the words read)
        <Face style={styles.frontFace}>
          {METAL_ACTIVE ? <View style={styles.prismVeil} pointerEvents="none" /> : null}
          {/* TOP ROW: CHIP + NFC + REGISTRY BADGE */}
          <View style={styles.topRow}>
            <View style={styles.chipRow}>
              <View style={styles.metallicChip}>
                <View style={styles.chipInnerGrid} />
              </View>
              <Radio size={16} color={PEARL_ACTIVE ? "#4A4F5C" : "rgba(255,255,255,0.7)"} style={{ marginLeft: 8 }} />
            </View>
            <View style={styles.gpLogoWrap}>
              <Text style={styles.gpLogoText}>GP</Text>
              <Text style={styles.vipTag}>VIP</Text>
            </View>
          </View>

          {/* MIDDLE: FACILITY & PASS */}
          <View style={styles.middleRow}>
            <Text style={styles.facilityName}>{facilityName}</Text>
            <Text style={styles.passType}>{passTitle(pass, facilityName).toUpperCase()}</Text>
          </View>

          {/* BOTTOM ROW: MEMBER CREDENTIALS & FLIP ACTION */}
          <View style={styles.bottomRow}>
            <View>
              <Text style={styles.labelMuted}>Member</Text>
              <Text style={styles.memberName}>
                {profile.name ?? `${profile.first_name ?? ""} ${profile.last_name ?? ""}`.trim()}
              </Text>
            </View>
            <View style={styles.flipPill}>
              <RotateCw size={11} color={INK} style={{ marginRight: 4 }} />
              <Text style={styles.flipPillText}>Show QR</Text>
            </View>
          </View>
        </Face>
      ) : (
        // BACK FACE: 60S DYNAMIC TOTP SCANNER PASS
        <View style={styles.backFace}>
          <View style={styles.qrHeader}>
            <View style={styles.qrTickingRow}>
              <Zap size={13} color="#10B981" />
              <Text style={styles.qrTickingText}>ROLLING KEY • {totp ? `${totp.remainingSeconds}s REFRESH` : "—"}</Text>
            </View>
            <Text style={styles.totpFallbackHeader}>Entry code</Text>
          </View>

          <View style={styles.qrBox}>
            {totp ? (
              <QrCodeView value={totp.qrPayload} size={105} accessibilityLabel="Membership entry QR code" />
            ) : (
              <QrCode size={105} color="#D4D4D8" />
            )}
          </View>

          <View style={styles.totpCodeContainer}>
            <Text
              style={styles.totpCodeText}
              accessibilityLabel={totp ? `Gate code ${totp.code.split("").join(" ")}` : undefined}
            >
              {totp?.formattedCode ?? "––– –––"}
            </Text>
            <Text style={styles.totpSubtext}>{totpStatusText}</Text>
          </View>
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  prismVeil: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    // A soft wash on the text side: dark on chrome, white on pearl, so the words stay readable.
    backgroundImage: PEARL_ACTIVE
      ? "linear-gradient(90deg, rgba(250,249,252,0.7) 0%, rgba(250,249,252,0.25) 50%, rgba(250,249,252,0) 100%)"
      : "linear-gradient(90deg, rgba(8,8,12,0.45) 0%, rgba(8,8,12,0.12) 50%, rgba(8,8,12,0) 100%), " +
        "linear-gradient(180deg, rgba(8,8,12,0) 55%, rgba(8,8,12,0.4) 100%)",
  },
  cardContainer: {
    height: 224,
    borderRadius: 24,
    backgroundColor: "#16161A",
    borderWidth: 1.5,
    borderColor: METAL_ACTIVE ? "rgba(201, 206, 214, 0.55)" : "rgba(208, 0, 122, 0.4)",
    overflow: "hidden",
    marginHorizontal: 4,
    marginVertical: 10,
    shadowColor: "#D0007A",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 10,
  },
  frontFace: {
    flex: 1,
    padding: 22,
    justifyContent: "space-between",
    backgroundColor: "#111115",
  },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  chipRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  metallicChip: {
    width: 38,
    height: 28,
    borderRadius: 6,
    backgroundColor: "#D4AF37",
    borderWidth: 1,
    borderColor: "#F59E0B",
    padding: 3,
  },
  chipInnerGrid: {
    flex: 1,
    borderWidth: 1,
    borderColor: "rgba(0,0,0,0.25)",
    borderRadius: 3,
  },
  gpLogoWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(208, 0, 122, 0.2)",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#D0007A",
  },
  gpLogoText: {
    color: INK,
    fontSize: 14,
    fontWeight: "800",
  },
  vipTag: {
    color: MARK,
    fontSize: 10,
    fontWeight: "800",
  },
  middleRow: {
    marginVertical: 10,
  },
  facilityName: {
    color: INK,
    fontSize: 22,
    fontWeight: "800",
    letterSpacing: -0.5,
  },
  passType: {
    color: MARK,
    fontSize: 12,
    marginTop: 4,
    fontWeight: "700",
  },
  bottomRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
  },
  labelMuted: {
    color: PEARL_ACTIVE ? "#5C5F6B" : "#71717A",
    fontSize: 9,
    fontWeight: "700",
  },
  memberName: { color: INK, fontSize: 15, fontWeight: "700", marginTop: 2 },
  flipPill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: PEARL_ACTIVE ? "rgba(255,255,255,0.6)" : "#27272A",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.15)",
  },
  flipPillText: { color: INK, fontSize: 11, fontWeight: "600" },
  backFace: { flex: 1, padding: 16, alignItems: "center", justifyContent: "center", backgroundColor: "#0C0C0E" },
  qrHeader: { alignItems: "center", marginBottom: 6 },
  qrTickingRow: { flexDirection: "row", alignItems: "center" },
  qrTickingText: { color: "#10B981", fontSize: 10, fontWeight: "700", marginLeft: 4 },
  totpFallbackHeader: { color: "#71717A", fontSize: 9, fontWeight: "600", marginTop: 1 },
  qrBox: { padding: 10, backgroundColor: "#FFFFFF", borderRadius: 14, marginVertical: 6 },
  totpCodeContainer: { alignItems: "center" },
  totpCodeText: { color: "#FAFAFA", fontSize: 22, fontWeight: "800" },
  totpSubtext: { color: "#71717A", fontSize: 10, marginTop: 2 },
});
