import React, { useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { ArrowLeft } from "../../theme/icons";
import { LiftTracker } from "./LiftTracker";
import { MoveTrackerView } from "./MoveTrackerView";
import { FoodTrackerView } from "./FoodTrackerView";
import { JourneyView } from "./JourneyView";
import { NasmBiometricsModal } from "../profile/NasmBiometricsModal";
import { useThemeStore } from "../../theme/theme";
import { UnsavedNotice } from "./UnsavedNotice";
import { TrackToday, type TrackScreen } from "./TrackToday";

const TITLES: Record<TrackScreen, string> = { lift: "Lift", move: "Move", food: "Food", journey: "Your journey" };

/** Track: today at a glance, and from there each tracker (Lift, Move, Food) and your journey. */
export function TrackHub() {
  const [screen, setScreen] = useState<TrackScreen | null>(null);
  const [isGoalOpen, setIsGoalOpen] = useState(false);
  const { colors } = useThemeStore();

  return (
    <View style={[styles.container, { backgroundColor: colors.bgScreen }]}>
      <UnsavedNotice />
      {screen === null ? (
        <TrackToday onOpen={setScreen} onEditGoal={() => setIsGoalOpen(true)} />
      ) : (
        <>
          <View style={[styles.bar, { borderBottomColor: colors.borderColor }]}>
            <TouchableOpacity
              onPress={() => setScreen(null)}
              style={styles.back}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              accessibilityRole="button"
              accessibilityLabel="Back to today"
            >
              <ArrowLeft size={22} color={colors.textPrimary} />
            </TouchableOpacity>
            <Text style={[styles.barTitle, { color: colors.textPrimary }]}>{TITLES[screen]}</Text>
          </View>
          <View style={styles.body}>
            {screen === "lift" && <LiftTracker />}
            {screen === "move" && <MoveTrackerView />}
            {screen === "food" && <FoodTrackerView />}
            {screen === "journey" && <JourneyView />}
          </View>
        </>
      )}
      <NasmBiometricsModal visible={isGoalOpen} onClose={() => setIsGoalOpen(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  bar: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 8, height: 48, borderBottomWidth: 1 },
  back: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  barTitle: { fontSize: 17, fontWeight: "700" },
  body: { flex: 1 },
});
