import React from "react";
import { Platform, Text } from "react-native";
import { useThemeStore } from "../../theme/theme";

/** Shown while recording when the phone will not keep sending positions with the screen locked. */
export function RecordingLockHint() {
  const { colors } = useThemeStore();
  const message =
    Platform.OS === "web"
      ? "The screen stays on while you record. Don't lock it or switch apps: a browser stops recording then. The GetPhysical phone app keeps recording with the screen locked."
      : "Recording pauses when the screen locks. To keep recording, set location access to \u201cAlways\u201d in your phone\u2019s settings.";
  return (
    <Text
      accessibilityRole="text"
      style={{ color: colors.textMuted, fontSize: 12, lineHeight: 17, textAlign: "center", marginBottom: 12 }}
    >
      {message}
    </Text>
  );
}
