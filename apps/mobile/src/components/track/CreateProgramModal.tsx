import React, { useState } from "react";
import { View, Text, ScrollView, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform } from "react-native";
import { Modal } from "../common/Modal";
import { X, Plus, Trash2, Dumbbell, Calendar, Check } from "lucide-react-native";
import * as Crypto from "expo-crypto";
import { useThemeStore } from "../../theme/theme";
import { useEdgeSwipeBack } from "../../hooks/useDismissGestures";
import { useTrackingStore, type TrainingProgram } from "../../store/trackingStore";
import { useProgramDraft } from "../../hooks/useProgramDraft";
import { showAlert } from "../../lib/alerts";
import { styles } from "./CreateProgramModal.styles";

interface CreateProgramModalProps {
  visible: boolean;
  onClose: () => void;
}

export function CreateProgramModal({ visible, onClose }: CreateProgramModalProps) {
  const { colors } = useThemeStore();
  const edgeBack = useEdgeSwipeBack(() => onClose());
  const { saveProgram } = useTrackingStore();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const { days, addDay, removeDay, updateDayName, addExercise, removeExercise, updateExercise } = useProgramDraft();

  const handleSave = () => {
    if (!title.trim()) return showAlert("Title Missing", "Please enter a title for your program.");
    const newProg: TrainingProgram = {
      id: Crypto.randomUUID(),
      title: title.trim(),
      description: description.trim() || "Custom athletic program",
      days,
    };
    saveProgram(newProg);
    showAlert("Program Saved!", `"${title}" has been added to your Training Vault.`);
    setTitle("");
    setDescription("");
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent={false} onRequestClose={onClose}>
      <KeyboardAvoidingView
        {...edgeBack}
        style={[styles.container, { backgroundColor: colors.bgScreen }]}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View style={[styles.navHeader, { borderBottomColor: colors.borderColor }]}>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <X size={22} color={colors.textPrimary} />
          </TouchableOpacity>
          <View style={styles.headerTitleWrap}>
            <Dumbbell size={18} color="#E11D48" />
            <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>Create Program</Text>
          </View>
          <TouchableOpacity onPress={handleSave} style={styles.saveHeaderBtn}>
            <Check size={16} color="#FFFFFF" strokeWidth={3} />
            <Text style={styles.saveHeaderText}>Save</Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          style={styles.content}
          contentContainerStyle={styles.scrollInner}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={[styles.label, { color: colors.textMuted }]}>PROGRAM TITLE</Text>
          <TextInput
            style={[
              styles.input,
              { backgroundColor: colors.bgCard, color: colors.textPrimary, borderColor: colors.borderColor },
            ]}
            placeholder="e.g. 5-Day Power & Hypertrophy"
            placeholderTextColor={colors.textMuted}
            value={title}
            onChangeText={setTitle}
          />
          <Text style={[styles.label, { color: colors.textMuted, marginTop: 12 }]}>FOCUS & DESCRIPTION</Text>
          <TextInput
            style={[
              styles.input,
              styles.textArea,
              { backgroundColor: colors.bgCard, color: colors.textPrimary, borderColor: colors.borderColor },
            ]}
            placeholder="e.g. Progressive overload split with target RPE 8-9."
            placeholderTextColor={colors.textMuted}
            value={description}
            onChangeText={setDescription}
            multiline
          />

          <View style={styles.daysHeaderRow}>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Training Days ({days.length})</Text>
            <TouchableOpacity onPress={addDay} style={styles.addDayBtn}>
              <Plus size={14} color="#E11D48" />
              <Text style={styles.addDayText}>Add Day</Text>
            </TouchableOpacity>
          </View>

          {days.map((day, dIdx) => (
            <View
              key={day.id}
              style={[styles.dayCard, { backgroundColor: colors.bgCard, borderColor: colors.borderColor }]}
            >
              <View style={styles.dayCardHeader}>
                <View style={styles.dayTitleRow}>
                  <Calendar size={15} color="#E11D48" />
                  <TextInput
                    style={[styles.dayNameInput, { color: colors.textPrimary }]}
                    value={day.dayName}
                    onChangeText={(val) => updateDayName(dIdx, val)}
                  />
                </View>
                <TouchableOpacity onPress={() => removeDay(dIdx)} style={styles.iconBtn}>
                  <Trash2 size={16} color={colors.textMuted} />
                </TouchableOpacity>
              </View>

              {day.exercises.map((ex, eIdx) => (
                <View key={eIdx} style={[styles.exerciseRow, { backgroundColor: colors.bgCardSecondary }]}>
                  <TextInput
                    style={[styles.exerciseInput, { color: colors.textPrimary }]}
                    value={ex.name}
                    onChangeText={(val) => updateExercise(dIdx, eIdx, "name", val)}
                    placeholder="Exercise name"
                    placeholderTextColor={colors.textMuted}
                  />
                  <View style={styles.exControlsRow}>
                    <View style={styles.metricInputWrap}>
                      <Text style={[styles.metricLabel, { color: colors.textMuted }]}>Sets</Text>
                      <TextInput
                        style={[styles.metricInput, { color: colors.textPrimary }]}
                        keyboardType="numeric"
                        value={String(ex.sets)}
                        onChangeText={(v) => updateExercise(dIdx, eIdx, "sets", parseInt(v) || 1)}
                      />
                    </View>
                    <View style={styles.metricInputWrap}>
                      <Text style={[styles.metricLabel, { color: colors.textMuted }]}>Reps</Text>
                      <TextInput
                        style={[styles.metricInput, { color: colors.textPrimary }]}
                        keyboardType="numeric"
                        value={String(ex.reps)}
                        onChangeText={(v) => updateExercise(dIdx, eIdx, "reps", parseInt(v) || 1)}
                      />
                    </View>
                    <View style={styles.metricInputWrap}>
                      <Text style={[styles.metricLabel, { color: colors.textMuted }]}>Kg</Text>
                      <TextInput
                        style={[styles.metricInput, { color: colors.textPrimary }]}
                        keyboardType="numeric"
                        value={String(ex.weightKg)}
                        onChangeText={(v) => updateExercise(dIdx, eIdx, "weightKg", parseInt(v) || 0)}
                      />
                    </View>
                    <TouchableOpacity onPress={() => removeExercise(dIdx, eIdx)} style={styles.delExBtn}>
                      <Trash2 size={14} color="#EF4444" />
                    </TouchableOpacity>
                  </View>
                </View>
              ))}

              <TouchableOpacity onPress={() => addExercise(dIdx)} style={styles.addExRowBtn}>
                <Plus size={14} color="#10B981" />
                <Text style={styles.addExRowText}>Add Exercise to {day.dayName.split(":")[0]}</Text>
              </TouchableOpacity>
            </View>
          ))}
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}
