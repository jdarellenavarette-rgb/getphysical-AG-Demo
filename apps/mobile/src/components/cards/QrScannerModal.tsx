import React, { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Image, Linking, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Modal } from "../common/Modal";
import { CameraView, useCameraPermissions } from "expo-camera";
import { CheckCircle2, Info, QrCode, ShieldCheck, X, XCircle, Zap, ZapOff } from "../../theme/icons";
import { useQrScanner, type ScanState } from "../../hooks/useQrScanner";
import { facilityLink } from "../../lib/appLinks";
import { useEdgeSwipeBack } from "../../hooks/useDismissGestures";
import { styles } from "./QrScannerModal.styles";

interface QrScannerModalProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
}

const KIND_LABEL = {
  USER: "Athlete",
  COACH: "Coach",
  ORGANIZER: "Organizer",
  FACILITY: "Facility",
  EVENT: "Event",
} as const;
const KIND_ACTION = {
  USER: "Follow",
  COACH: "Request to enrol",
  ORGANIZER: "Follow",
  FACILITY: "Join / view",
  EVENT: "Register",
} as const;

/**
 * Universal GetPhysical scanner: friend / coach / organizer / facility / event
 * codes (preview → confirm → redeem) and, for staff, membership-card check-in.
 */
export function QrScannerModal({ visible, onClose, title = "Scan QR" }: QrScannerModalProps) {
  const [permission, requestPermission] = useCameraPermissions();
  const edgeBack = useEdgeSwipeBack(() => onClose());
  const [flash, setFlash] = useState<"off" | "on">("off");
  const { state, onScan, confirm, reset } = useQrScanner();

  const askedThisOpen = useRef(false);

  useEffect(() => {
    if (visible) reset();
    else askedThisOpen.current = false;
  }, [visible, reset]);

  useEffect(() => {
    if (!visible || askedThisOpen.current || !permission || permission.granted || !permission.canAskAgain) return;
    askedThisOpen.current = true;
    void requestPermission();
  }, [visible, permission, requestPermission]);

  const scanning = state.phase === "scanning";

  return (
    <Modal visible={visible} animationType="slide" transparent={false} onRequestClose={onClose}>
      <View {...edgeBack} style={styles.container}>
        {permission?.granted ? (
          <CameraView
            style={StyleSheet.absoluteFill}
            enableTorch={flash === "on"}
            barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
            onBarcodeScanned={scanning ? ({ data }) => void onScan(data) : undefined}
          />
        ) : (
          <View style={styles.permissionFallback}>
            <QrCode size={64} color="#D0007A" />
            <Text style={styles.fallbackTitle}>Camera access needed</Text>
            <Text style={styles.fallbackSubtitle}>Allow camera access to scan GetPhysical QR codes.</Text>
            <TouchableOpacity
              onPress={() =>
                permission?.canAskAgain === false ? void Linking.openSettings() : void requestPermission()
              }
              style={styles.reqBtn}
              accessibilityRole="button"
            >
              <Text style={styles.reqBtnText}>
                {permission?.canAskAgain === false ? "Open Settings" : "Allow camera"}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.topBar}>
          <TouchableOpacity onPress={onClose} style={styles.iconCircle} accessibilityLabel="Close scanner">
            <X size={20} color="#FFFFFF" />
          </TouchableOpacity>
          <View style={styles.headerTitleWrap}>
            <QrCode size={16} color="#10B981" />
            <Text style={styles.headerTitle}>{title}</Text>
          </View>
          <TouchableOpacity
            onPress={() => setFlash((f) => (f === "on" ? "off" : "on"))}
            style={styles.iconCircle}
            accessibilityLabel="Toggle flashlight"
          >
            {flash === "on" ? <Zap size={20} color="#FBBF24" /> : <ZapOff size={20} color="#FFFFFF" />}
          </TouchableOpacity>
        </View>

        <View style={styles.reticleContainer}>
          <View style={styles.reticleFrame}>
            <View style={[styles.corner, styles.topLeft]} />
            <View style={[styles.corner, styles.topRight]} />
            <View style={[styles.corner, styles.bottomLeft]} />
            <View style={[styles.corner, styles.bottomRight]} />
            {scanning && <View style={styles.scanLaser} />}
          </View>
          <Text style={styles.reticleHint}>Point at a GetPhysical QR code</Text>
        </View>

        <View style={styles.bottomSheet}>
          <ScanPanel state={state} onConfirm={() => void confirm()} onReset={reset} onClose={onClose} />
          <View style={styles.footerRow}>
            <ShieldCheck size={12} color="#8E8E93" />
            <Text style={styles.footerText}>Codes are verified by GetPhysical before anything happens</Text>
          </View>
        </View>
      </View>
    </Modal>
  );
}

function ScanPanel({
  state,
  onConfirm,
  onReset,
  onClose,
}: {
  state: ScanState;
  onConfirm: () => void;
  onReset: () => void;
  onClose: () => void;
}) {
  if (state.phase === "scanning") {
    return <Text style={styles.panelText}>Friends, coaches, clubs, gyms and events all have a GetPhysical code.</Text>;
  }
  if (state.phase === "working") {
    return (
      <View style={styles.panelRow}>
        <ActivityIndicator color="#FFFFFF" />
        <Text style={styles.panelTitle}>{state.label}</Text>
      </View>
    );
  }
  if (state.phase === "preview") {
    const { kind, subject } = state.preview;
    const image = subject.avatar_url ?? subject.logo_url ?? null;
    return (
      <View>
        <View style={styles.panelRow}>
          {image ? <Image source={{ uri: image }} style={styles.avatar} /> : <View style={styles.avatar} />}
          <View style={{ flex: 1 }}>
            <Text style={styles.panelTitle} numberOfLines={1}>
              {subject.name ?? subject.title ?? "GetPhysical"}
            </Text>
            <Text style={styles.panelText} numberOfLines={2}>
              {KIND_LABEL[kind]}
              {subject.username ? ` · @${subject.username}` : ""}
              {subject.starts_at ? ` · ${new Date(subject.starts_at).toLocaleString()}` : ""}
              {typeof subject.spots_left === "number" ? ` · ${subject.spots_left} spots left` : ""}
            </Text>
          </View>
        </View>
        <View style={styles.actions}>
          <TouchableOpacity onPress={onReset} style={styles.secondaryBtn}>
            <Text style={styles.btnText}>Cancel</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={onConfirm} style={styles.primaryBtn}>
            <Text style={styles.primaryBtnText}>{KIND_ACTION[kind]}</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }
  const Icon = state.tone === "success" ? CheckCircle2 : state.tone === "info" ? Info : XCircle;
  const color = state.tone === "success" ? "#10B981" : state.tone === "info" ? "#60A5FA" : "#F87171";
  return (
    <View>
      <View style={styles.panelRow}>
        <Icon size={28} color={color} />
        <View style={{ flex: 1 }}>
          <Text style={styles.panelTitle}>{state.title}</Text>
          <Text style={styles.panelText}>{state.message}</Text>
        </View>
      </View>
      <View style={styles.actions}>
        <TouchableOpacity onPress={onReset} style={styles.secondaryBtn}>
          <Text style={styles.btnText}>Scan another</Text>
        </TouchableOpacity>
        {state.facilitySlug ? (
          <TouchableOpacity
            onPress={() => void Linking.openURL(facilityLink(state.facilitySlug!))}
            style={styles.primaryBtn}
          >
            <Text style={styles.primaryBtnText}>View passes</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity onPress={onClose} style={styles.primaryBtn}>
            <Text style={styles.primaryBtnText}>Done</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}
