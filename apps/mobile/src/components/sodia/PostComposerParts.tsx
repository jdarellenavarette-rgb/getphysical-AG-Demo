import React from "react";
import { View, Text, TextInput, TouchableOpacity, Image } from "react-native";
import { X, MapPin, Check, Video } from "../../theme/icons";
import type { FacilityRow } from "sodia-core";
import { useThemeStore } from "../../theme/theme";
import { formatClipDuration, type PostMedia } from "../../hooks/usePostMedia";
import { styles } from "./CreatePostModal.styles";

/** The attached photo or video, with a button to remove it. */
export function MediaPreview({
  media,
  onRemove,
  extra = 0,
}: {
  media: PostMedia;
  onRemove: () => void;
  /** How many more photos come after this one. */
  extra?: number;
}) {
  return (
    <View style={styles.mediaPreviewCard}>
      {extra > 0 && (
        <View style={styles.moreBadge} accessibilityLabel={`${extra + 1} photos`}>
          <Text style={styles.moreBadgeText}>1/{extra + 1}</Text>
        </View>
      )}
      {media.kind === "photo" ? (
        <Image source={{ uri: media.uri }} style={styles.previewImage} />
      ) : (
        <View style={[styles.previewImage, styles.videoPlaceholder]}>
          <Video size={28} color="#FFFFFF" />
          <Text style={styles.videoPlaceholderText}>Video attached {formatClipDuration(media.durationSeconds)}</Text>
        </View>
      )}
      <TouchableOpacity
        onPress={onRemove}
        style={styles.removeMediaBtn}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        accessibilityRole="button"
        accessibilityLabel="Remove attachment"
      >
        <X size={14} color="#FFF" />
      </TouchableOpacity>
    </View>
  );
}

interface VenueTagPickerProps {
  facilities: readonly FacilityRow[];
  selected: FacilityRow | undefined;
  onSelect: (facilityId: string) => void;
  onClear: () => void;
}

/** The tagged venue, or the venues that can be tagged. */
export function VenueTagPicker({ facilities, selected, onSelect, onClear }: VenueTagPickerProps) {
  const { colors } = useThemeStore();
  if (selected) {
    return (
      <View style={[styles.venueCard, { backgroundColor: colors.accentMuted, borderColor: colors.accentMuted }]}>
        <MapPin size={16} color={colors.accent} />
        <View style={{ flex: 1, marginLeft: 8 }}>
          <Text style={[styles.venueName, { color: colors.textPrimary }]}>{selected.name}</Text>
          <Text style={[styles.venueSub, { color: colors.accent }]}>Tagged venue</Text>
        </View>
        <TouchableOpacity
          onPress={onClear}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          accessibilityRole="button"
          accessibilityLabel="Remove venue tag"
        >
          <X size={15} color={colors.textMuted} />
        </TouchableOpacity>
      </View>
    );
  }
  return (
    <View style={styles.venueChoices}>
      <Text style={[styles.venueChoicesLabel, { color: colors.textMuted }]}>Tag a venue (optional)</Text>
      <View style={styles.venueChipRow}>
        {facilities.map((fac) => (
          <TouchableOpacity
            key={fac.id}
            onPress={() => onSelect(fac.id)}
            style={[styles.venueChip, { borderColor: colors.borderColor }]}
            accessibilityRole="button"
          >
            <MapPin size={12} color={colors.accent} />
            <Text style={[styles.venueChipText, { color: colors.textPrimary }]}>{fac.name}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

interface StatusComposerProps {
  text: string;
  onChangeText: (text: string) => void;
  maxLength: number;
  colors: readonly { id: string; color: string }[];
  selectedColor: string;
  onSelectColor: (color: string) => void;
}

/** A text-only status on a coloured background. */
export function StatusComposer({
  text,
  onChangeText,
  maxLength,
  colors,
  selectedColor,
  onSelectColor,
}: StatusComposerProps) {
  return (
    <View style={styles.statusBox}>
      <View style={[styles.statusCanvas, { backgroundColor: selectedColor }]}>
        <TextInput
          style={styles.statusTextInput}
          placeholder="What's on your mind?"
          placeholderTextColor="rgba(255,255,255,0.6)"
          multiline
          value={text}
          onChangeText={onChangeText}
          maxLength={maxLength}
        />
      </View>
      <View style={styles.paletteRow}>
        {colors.map((bg) => (
          <TouchableOpacity
            key={bg.id}
            onPress={() => onSelectColor(bg.color)}
            style={[
              styles.colorDot,
              { backgroundColor: bg.color },
              selectedColor === bg.color && styles.colorDotActive,
            ]}
          >
            {selectedColor === bg.color && <Check size={12} color="#FFFFFF" strokeWidth={3} />}
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}
