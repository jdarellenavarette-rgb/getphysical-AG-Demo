import React from "react";
import { Text, Linking, type StyleProp, type TextStyle } from "react-native";
import { splitLinks } from "sodia-core";

/** Message text in which web links can be tapped. */
export function LinkedText({
  text,
  style,
  linkColor,
}: {
  text: string;
  style: StyleProp<TextStyle>;
  linkColor: string;
}) {
  return (
    <Text style={style}>
      {splitLinks(text).map((part, index) =>
        part.url ? (
          <Text
            key={index}
            style={{ color: linkColor, textDecorationLine: "underline" }}
            onPress={() => void Linking.openURL(part.url!)}
            accessibilityRole="link"
          >
            {part.text}
          </Text>
        ) : (
          <Text key={index}>{part.text}</Text>
        ),
      )}
    </Text>
  );
}
