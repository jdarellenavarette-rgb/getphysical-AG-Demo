import React, { useState } from "react";
import { View, Text, TouchableOpacity, ScrollView } from "react-native";
import { Play, Pause, Square, CheckCircle2, RotateCcw, Send } from "../../theme/icons";
import { useFeedStore } from "../../store/feedStore";
import { useThemeStore } from "../../theme/theme";
import { useTrackingStore, type MoveSportType } from "../../store/trackingStore";
import { useGpsRoute } from "../../hooks/useGpsRoute";
import { useStopwatch, formatDuration as formatTime, formatPace as paceOf } from "../../hooks/useStopwatch";
import { StravaRouteMap } from "./StravaRouteMap";
import { RecordingLockHint } from "./RecordingLockHint";
import { SPORTS_LIST } from "./trackConstants";
import { haptics } from "../../lib/haptics";
import { SATIN_INK, styles } from "./MoveTrackerView.styles";
import { showAlert } from "../../lib/alerts";
import { refreshTrackingHistory } from "../../services/trackingHistory";
import { Refreshable } from "../common/Refreshable";

/** Activities shorter than this are not saved. */
const MIN_SAVE_SECONDS = 10;

export function MoveTrackerView() {
  const addPost = useFeedStore((state) => state.addPost);
  const { colors } = useThemeStore();
  const { saveMoveActivity } = useTrackingStore();

  const [selectedSport, setSelectedSport] = useState<MoveSportType>("run");
  const [isActive, setIsActive] = useState(false);
  const [isFinished, setIsFinished] = useState(false);
  const [sharedToFeed, setSharedToFeed] = useState(false);
  const { distanceKm, currentCoords, route, resetRoute, background } = useGpsRoute(isActive);
  const { seconds, reset: resetStopwatch } = useStopwatch(isActive);
  const formatPace = () => paceOf(seconds, distanceKm);

  const activeSportObj = SPORTS_LIST.find((s) => s.id === selectedSport) || SPORTS_LIST[0]!;
  const calBurned = Math.round(
    distanceKm > 0 ? distanceKm * activeSportObj.rateKcal : (seconds / 60) * (activeSportObj.rateKcal * 0.05),
  );

  // The sport is fixed once recording starts, so a saved activity cannot change type.
  const canChangeSport = !isActive && seconds === 0 && !isFinished;
  const statusLabel = isActive ? "Recording" : seconds > 0 ? "Paused" : "Ready";

  const handleFinish = () => {
    // Nothing worth keeping yet: offer to discard instead of saving an empty activity.
    if (seconds < MIN_SAVE_SECONDS) {
      showAlert("Too short to save", "Keep going, or discard this activity.", [
        { text: "Cancel", style: "cancel" },
        { text: "Discard", style: "destructive", onPress: handleReset },
      ]);
      return;
    }
    haptics.success();
    setIsActive(false);
    setIsFinished(true);
    saveMoveActivity({
      sport: selectedSport,
      title: `${activeSportObj.label} Session`,
      durationSeconds: seconds,
      distanceKm: +distanceKm.toFixed(3),
      paceMinKm: formatPace(),
      avgSpeedKmH: +(distanceKm / (seconds / 3600 || 1)).toFixed(1),
      caloriesBurned: calBurned,
      routeCoords: route,
    });
  };

  const confirmDiscard = () => {
    showAlert("Discard this activity?", "Nothing from it will be saved.", [
      { text: "Cancel", style: "cancel" },
      { text: "Discard", style: "destructive", onPress: handleReset },
    ]);
  };

  const handleReset = () => {
    setIsActive(false);
    resetStopwatch();
    resetRoute();
    setIsFinished(false);
    setSharedToFeed(false);
  };

  const setRunning = (running: boolean, starting = false) => {
    (starting ? haptics.impact : haptics.tap)();
    setIsActive(running);
  };

  return (
    <Refreshable onRefresh={refreshTrackingHistory}>
      <ScrollView
        style={[styles.container, { backgroundColor: colors.bgScreen }]}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.sportSelectorRow}
          contentContainerStyle={{ gap: 8 }}
        >
          {SPORTS_LIST.map((sp) => (
            <TouchableOpacity
              key={sp.id}
              onPress={() => canChangeSport && setSelectedSport(sp.id)}
              disabled={!canChangeSport}
              accessibilityRole="button"
              accessibilityState={{ selected: selectedSport === sp.id, disabled: !canChangeSport }}
              style={[
                styles.sportPill,
                { backgroundColor: colors.bgCardSecondary, borderColor: colors.borderColor },
                selectedSport === sp.id && styles.sportPillActive,
                !canChangeSport && selectedSport !== sp.id && { opacity: 0.4 },
              ]}
            >
              <Text style={styles.sportEmoji}>{sp.icon}</Text>
              <Text
                style={[
                  styles.sportLabel,
                  { color: colors.textMuted },
                  selectedSport === sp.id && styles.sportLabelActive,
                ]}
              >
                {sp.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <View style={styles.statusRow}>
          <View style={[styles.livePill, { backgroundColor: colors.accentMuted }]}>
            <View style={[styles.livePulse, { backgroundColor: colors.accent }]} />
            <Text style={[styles.liveText, { color: colors.accent }]}>{statusLabel}</Text>
          </View>
        </View>
        {isActive && background === "off" && <RecordingLockHint />}

        <View style={styles.hudContainer}>
          <Text style={[styles.hudTimer, { color: colors.textPrimary }]}>{formatTime(seconds)}</Text>
          <View style={styles.dualMetricsRow}>
            <View style={styles.metricCol}>
              <Text style={[styles.metricVal, { color: colors.textPrimary }]}>{distanceKm.toFixed(2)}</Text>
              <Text style={[styles.metricLabel, { color: colors.textMuted }]}>Distance (km)</Text>
            </View>
            <View style={[styles.metricDivider, { backgroundColor: colors.borderColor }]} />
            <View style={styles.metricCol}>
              <Text style={[styles.metricVal, { color: colors.textPrimary }]}>{formatPace()}</Text>
              <Text style={[styles.metricLabel, { color: colors.textMuted }]}>Pace (/km)</Text>
            </View>
            <View style={[styles.metricDivider, { backgroundColor: colors.borderColor }]} />
            <View style={styles.metricCol}>
              <Text style={[styles.metricVal, { color: colors.energy }]}>{calBurned}</Text>
              <Text style={[styles.metricLabel, { color: colors.textMuted }]}>Calories</Text>
            </View>
          </View>
        </View>

        {!isFinished ? (
          <View style={styles.actionWrap}>
            {!isActive && seconds === 0 ? (
              <TouchableOpacity
                onPress={() => setRunning(true, true)}
                style={styles.startBtn}
                accessibilityRole="button"
              >
                <Play size={20} color={SATIN_INK} fill={SATIN_INK} style={{ marginRight: 8 }} />
                <Text style={styles.startBtnText}>Start {activeSportObj.label.toLowerCase()}</Text>
              </TouchableOpacity>
            ) : (
              <View style={styles.circularControlsRow}>
                {isActive ? (
                  <TouchableOpacity
                    onPress={() => setRunning(false)}
                    style={styles.pauseCircleBtn}
                    accessibilityRole="button"
                    accessibilityLabel="Pause"
                  >
                    <Pause size={28} color={SATIN_INK} fill={SATIN_INK} />
                    <Text style={styles.circleBtnLabelSatin}>Pause</Text>
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity
                    onPress={() => setRunning(true)}
                    style={styles.resumeCircleBtn}
                    accessibilityRole="button"
                    accessibilityLabel="Resume"
                  >
                    <Play size={28} color={SATIN_INK} fill={SATIN_INK} />
                    <Text style={styles.circleBtnLabel}>Resume</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity
                  onPress={handleFinish}
                  style={[styles.stopCircleBtn, { backgroundColor: colors.textPrimary }]}
                  accessibilityRole="button"
                  accessibilityLabel="Finish"
                >
                  <Square size={24} color={colors.bgScreen} fill={colors.bgScreen} />
                  <Text style={[styles.circleBtnLabelDark, { color: colors.bgScreen }]}>Finish</Text>
                </TouchableOpacity>
              </View>
            )}
            {!isActive && seconds > 0 && (
              <TouchableOpacity onPress={confirmDiscard} style={styles.discardBtn} accessibilityRole="button">
                <Text style={[styles.discardBtnText, { color: colors.textMuted }]}>Discard activity</Text>
              </TouchableOpacity>
            )}
          </View>
        ) : (
          <View style={[styles.finishedCard, { backgroundColor: colors.bgCard, borderColor: colors.borderColor }]}>
            <CheckCircle2 size={36} color={colors.accent} />
            <Text style={[styles.finishedTitle, { color: colors.textPrimary }]}>{activeSportObj.label} saved</Text>
            <Text style={[styles.finishedDesc, { color: colors.textMuted }]}>
              {distanceKm.toFixed(2)} km in {formatTime(seconds)} • {calBurned} kcal
            </Text>
            {!sharedToFeed ? (
              <TouchableOpacity
                onPress={() => {
                  addPost(
                    `${activeSportObj.label} completed: ${distanceKm.toFixed(2)} km in ${formatTime(seconds)}.`,
                    undefined,
                    {
                      id: `stamp_move_${Date.now()}`,
                      type: "move",
                      title: `${activeSportObj.label} session`,
                      primaryMetric: `${distanceKm.toFixed(2)} km`,
                      isVerified: false,
                    },
                  );
                  setSharedToFeed(true);
                }}
                style={styles.shareFeedBtn}
              >
                <Send size={14} color={SATIN_INK} style={{ marginRight: 6 }} />
                <Text style={styles.shareFeedText}>Share to Feed</Text>
              </TouchableOpacity>
            ) : (
              <Text style={[styles.sharedText, { color: colors.textMuted }]}>✓ Shared to Feed</Text>
            )}
            <TouchableOpacity onPress={handleReset} style={styles.resetBtn}>
              <RotateCcw size={14} color={colors.textMuted} style={{ marginRight: 6 }} />
              <Text style={[styles.resetBtnText, { color: colors.textMuted }]}>New Activity</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* 4. REAL ROUTE MAP */}
        <StravaRouteMap routeCoords={route} currentPos={currentCoords} isTracking={isActive} />
      </ScrollView>
    </Refreshable>
  );
}
