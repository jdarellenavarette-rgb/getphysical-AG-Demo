import React, { useState } from "react";
import { Image, StyleSheet, View, type LayoutChangeEvent } from "react-native";
import { FlashList } from "@shopify/flash-list";
import { useMediaRatio } from "../../hooks/useMediaRatio";

/**
 * A post's photos, swiped sideways with dots underneath, as on Instagram. Shown at the first photo's
 * own shape (kept between 4:5 and 1.91:1), and every photo in the post uses that frame. One photo
 * shows on its own. Reports which photo is showing, so a tap can open that one.
 */
export function PhotoCarousel({
  urls,
  onIndexChange,
}: {
  urls: readonly string[];
  onIndexChange: (index: number) => void;
}) {
  const ratio = useMediaRatio(urls[0]);
  const [width, setWidth] = useState(0);
  const [index, setIndex] = useState(0);
  const onLayout = (event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width);
  const height = width / ratio;

  if (urls.length < 2) {
    return <Image source={{ uri: urls[0] ?? "" }} style={[styles.photo, { aspectRatio: ratio }]} resizeMode="cover" />;
  }
  return (
    <View
      onLayout={onLayout}
      style={{ width: "100%", aspectRatio: ratio }}
      accessibilityLabel={`Photo ${index + 1} of ${urls.length}`}
    >
      {width > 0 && (
        <FlashList
          data={urls}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          keyExtractor={(url, i) => `${i}:${url}`}
          onMomentumScrollEnd={(event) => {
            const next = Math.round(event.nativeEvent.contentOffset.x / width);
            setIndex(next);
            onIndexChange(next);
          }}
          onScroll={(event) => {
            const next = Math.round(event.nativeEvent.contentOffset.x / width);
            if (next !== index) {
              setIndex(next);
              onIndexChange(next);
            }
          }}
          scrollEventThrottle={64}
          renderItem={({ item }) => <Image source={{ uri: item }} style={{ width, height }} resizeMode="cover" />}
        />
      )}
      <View style={styles.dots} pointerEvents="none">
        {urls.map((url, i) => (
          <View key={`${i}:${url}`} style={[styles.dot, i === index && styles.dotOn]} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  photo: { width: "100%" },
  dots: { position: "absolute", bottom: 10, alignSelf: "center", flexDirection: "row", gap: 5 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "rgba(255,255,255,0.5)" },
  dotOn: { backgroundColor: "#FFFFFF" },
});
