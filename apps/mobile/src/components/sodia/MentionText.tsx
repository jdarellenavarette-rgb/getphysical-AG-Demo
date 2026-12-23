import React from "react";
import { Text, type StyleProp, type TextStyle } from "react-native";
import { useThemeStore } from "../../theme/theme";
import { findByUsername } from "../../services/profileService";
import { usePersonSheet } from "../../store/personSheetStore";
import { athleteProfileFromPost } from "../../lib/athleteProfile";
import { showAlert } from "../../lib/alerts";

const MENTION = /(@[A-Za-z0-9_.]{3,24})/g;

/** Text with @mentions in the accent colour; tapping one opens that person's profile. */
export function MentionText({
  text,
  style,
  numberOfLines,
  onOpen,
}: {
  text: string;
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
  /** Called before the profile opens, e.g. to close the sheet the text is in. */
  onOpen?: () => void;
}) {
  const { colors } = useThemeStore();
  const showPerson = usePersonSheet((state) => state.show);

  const open = async (handle: string) => {
    const result = await findByUsername(handle);
    if (!result.ok || !result.data) {
      showAlert("Not found", `There's no one called ${handle} on GetPhysical.`);
      return;
    }
    onOpen?.();
    showPerson(athleteProfileFromPost(result.data.id, result.data.name, result.data.avatar_url));
  };

  return (
    <Text style={style} numberOfLines={numberOfLines}>
      {text.split(MENTION).map((part, i) =>
        i % 2 === 1 ? (
          <Text
            key={i}
            onPress={() => void open(part)}
            style={{ color: colors.accent, fontWeight: "600" }}
            accessibilityRole="link"
          >
            {part}
          </Text>
        ) : (
          part
        ),
      )}
    </Text>
  );
}
