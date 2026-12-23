import React, { useState } from "react";
import { StyleSheet, Text, View, type StyleProp, type TextStyle } from "react-native";
import Svg, { Defs, LinearGradient, Stop, Text as SvgText } from "react-native-svg";
import { displayFont } from "../../theme/fonts";
import { useThemeStore } from "../../theme/theme";

/** Polished steel on dark (Prism); dark graphite metal on light (Pearl). Top to bottom. */
const TONES = {
  silver: ["#FFFFFF", "#D9DEE5", "#8E949E", "#E6E9EE", "#A3A9B3"],
  graphite: ["#5B6270", "#2B2F38", "#8A90A0", "#30343D", "#4A505C"],
} as const;
const OFFSETS = [0, 0.38, 0.55, 0.72, 1];
/** Room on each side: the metal lettering is centred on the plain text and may run slightly wider. */
const SPILL = 12;

/**
 * Metal lettering for big figures and titles in Prism and Pearl, in the app's headline font. The
 * plain text underneath keeps the size and is what screen readers read.
 */
export function MetalText({
  children,
  style,
  fontSize,
  fontWeight = "800",
  center = false,
}: {
  children: string;
  style?: StyleProp<TextStyle>;
  fontSize: number;
  fontWeight?: TextStyle["fontWeight"];
  /** Centred in its row (a figure in a ring) rather than at the start. */
  center?: boolean;
}) {
  const { colors } = useThemeStore();
  const [box, setBox] = useState<{ width: number; height: number } | null>(null);
  const tone = colors.pearl ? TONES.graphite : TONES.silver;
  return (
    <View style={[styles.wrap, center && styles.center]}>
      <Text
        style={[style, displayFont, { fontSize, fontWeight, color: box ? "transparent" : tone[1] }]}
        onLayout={(e) => setBox({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}
      >
        {children}
      </Text>
      {box ? (
        <Svg
          width={box.width + 2 * SPILL}
          height={box.height}
          style={[styles.metal, { left: -SPILL }]}
          pointerEvents="none"
        >
          <Defs>
            <LinearGradient id="metal" x1="0" y1="0" x2="0" y2="1">
              {tone.map((color, i) => (
                <Stop key={OFFSETS[i]} offset={OFFSETS[i]} stopColor={color} />
              ))}
            </LinearGradient>
          </Defs>
          <SvgText
            fill="url(#metal)"
            fontSize={fontSize}
            fontWeight={String(fontWeight)}
            fontFamily={displayFont.fontFamily}
            textAnchor="middle"
            x={box.width / 2 + SPILL}
            y={box.height * 0.5 + fontSize * 0.35}
          >
            {children}
          </SvgText>
        </Svg>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignSelf: "flex-start" },
  center: { alignSelf: "center" },
  metal: { position: "absolute", top: 0 },
});
