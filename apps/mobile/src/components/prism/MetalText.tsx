import React, { useState } from "react";
import { StyleSheet, Text, View, type StyleProp, type TextStyle } from "react-native";
import Svg, { Defs, LinearGradient, Stop, Text as SvgText } from "react-native-svg";

/**
 * Silver metal lettering for big figures and titles in Prism: bright at the top, a dark band
 * through the middle and light again below, like polished steel. The plain text underneath keeps
 * the size and is what screen readers read.
 */
export function MetalText({
  children,
  style,
  fontSize,
  fontWeight = "800",
}: {
  children: string;
  style?: StyleProp<TextStyle>;
  fontSize: number;
  fontWeight?: TextStyle["fontWeight"];
}) {
  const [box, setBox] = useState<{ width: number; height: number } | null>(null);
  return (
    <View>
      <Text
        style={[style, { fontSize, fontWeight, color: box ? "transparent" : "#D9DEE5" }]}
        onLayout={(e) => setBox({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}
      >
        {children}
      </Text>
      {box ? (
        <Svg width={box.width} height={box.height} style={StyleSheet.absoluteFill} pointerEvents="none">
          <Defs>
            <LinearGradient id="metal" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#FFFFFF" />
              <Stop offset="0.38" stopColor="#D9DEE5" />
              <Stop offset="0.55" stopColor="#8E949E" />
              <Stop offset="0.72" stopColor="#E6E9EE" />
              <Stop offset="1" stopColor="#A3A9B3" />
            </LinearGradient>
          </Defs>
          <SvgText
            fill="url(#metal)"
            fontSize={fontSize}
            fontWeight={String(fontWeight)}
            x={0}
            y={box.height * 0.5 + fontSize * 0.35}
          >
            {children}
          </SvgText>
        </Svg>
      ) : null}
    </View>
  );
}
