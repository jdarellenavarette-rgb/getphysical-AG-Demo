import React, { useRef } from "react";
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator } from "react-native";
import { WebView, type WebViewHandle, type WebViewMessageEvent } from "../../lib/webview";
import { Plus, Minus, Compass } from "../../theme/icons";
import type { FacilityRow } from "sodia-core";
import { useThemeStore } from "../../theme/theme";
import type { UserCoordinates } from "../../services/locationService";
import { buildLeafletMapHtml } from "./mapHtmlBuilder";
import { buildMapboxHtml } from "./mapboxHtmlBuilder";

const MAPBOX_TOKEN = process.env.EXPO_PUBLIC_MAPBOX_TOKEN ?? "";

interface DiscoverMapCanvasProps {
  facilities: readonly FacilityRow[];
  selectedId: string | null;
  userCoords: UserCoordinates;
  onSelectPin: (id: string) => void;
  onRefreshLocation?: () => void;
  /** Space taken at the top by the search bar floating over the map, so the map's own buttons sit below it. */
  topInset?: number;
}

export function DiscoverMapCanvas({
  facilities,
  selectedId,
  userCoords,
  onSelectPin,
  onRefreshLocation,
  topInset = 0,
}: DiscoverMapCanvasProps) {
  const { colors, themeMode } = useThemeStore();
  const webViewRef = useRef<WebViewHandle>(null);
  const isLight = themeMode === "light";

  const palette = {
    isLight,
    card: colors.bgCard,
    text: colors.textPrimary,
    border: colors.borderColor,
    activeColor: colors.accentSolid,
    accent: colors.accent,
  };
  // Mapbox when its public token is set (EXPO_PUBLIC_MAPBOX_TOKEN); otherwise the gray Leaflet map.
  const mapHtml = MAPBOX_TOKEN
    ? buildMapboxHtml({ facilities, selectedId, userCoords, palette, token: MAPBOX_TOKEN })
    : buildLeafletMapHtml({
        facilities,
        selectedId,
        userCoords,
        palette,
        apiKey: process.env.EXPO_PUBLIC_MAPS_API_KEY,
      });

  const handleMessage = (event: WebViewMessageEvent) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data.type === "SELECT_VENUE" && data.id) {
        onSelectPin(data.id);
      }
    } catch (e) {
      console.warn("Map message parse error:", e);
    }
  };

  const recenterMap = () => {
    onRefreshLocation?.();
    webViewRef.current?.postMessage(JSON.stringify({ type: "RECENTER" }));
  };

  const zoomIn = () => {
    webViewRef.current?.postMessage(JSON.stringify({ type: "ZOOM_IN" }));
  };

  const zoomOut = () => {
    webViewRef.current?.postMessage(JSON.stringify({ type: "ZOOM_OUT" }));
  };

  return (
    <View style={[styles.mapContainer, { backgroundColor: colors.bgScreen }]}>
      <WebView
        ref={webViewRef}
        originWhitelist={["*"]}
        source={{ html: mapHtml }}
        style={styles.webView}
        scrollEnabled={false}
        javaScriptEnabled
        domStorageEnabled
        onMessage={handleMessage}
        renderLoading={() => (
          <View style={[styles.loadingBox, { backgroundColor: colors.bgScreen }]}>
            <ActivityIndicator size="small" color={colors.accent} />
            <Text style={[styles.loadingText, { color: colors.textMuted }]}>Loading map…</Text>
          </View>
        )}
        startInLoadingState
      />

      {/* TOP FLOATING GPS STATUS PILL */}
      <View
        style={[
          styles.gpsStatusPill,
          { top: topInset + 12, backgroundColor: colors.bgCard, borderColor: colors.borderColor },
        ]}
      >
        <View style={[styles.pulseDot, { backgroundColor: colors.textMuted }]} />
        <Text style={[styles.gpsStatusText, { color: colors.textPrimary }]}>
          {userCoords.isSimulated ? "Location off · distances hidden" : (userCoords.addressLabel ?? "Your location")}
        </Text>
      </View>

      {/* FLOATING MAP NAVIGATION HUD CONTROLS */}
      <View style={[styles.hudControls, { top: topInset + 12 }]}>
        <TouchableOpacity
          onPress={recenterMap}
          style={[styles.hudButton, { backgroundColor: colors.bgCard, borderColor: colors.borderColor }]}
          activeOpacity={0.8}
        >
          <Compass size={18} color={colors.accent} />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={zoomIn}
          style={[styles.hudButton, { backgroundColor: colors.bgCard, borderColor: colors.borderColor }]}
          activeOpacity={0.8}
        >
          <Plus size={16} color={colors.textPrimary} />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={zoomOut}
          style={[styles.hudButton, { backgroundColor: colors.bgCard, borderColor: colors.borderColor }]}
          activeOpacity={0.8}
        >
          <Minus size={16} color={colors.textPrimary} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  mapContainer: {
    flex: 1,
    position: "relative",
    overflow: "hidden",
  },
  webView: {
    flex: 1,
    backgroundColor: "transparent",
  },
  loadingBox: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  loadingText: {
    fontSize: 11,
    fontWeight: "600",
  },
  gpsStatusPill: {
    position: "absolute",
    top: 12,
    left: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 3,
  },
  pulseDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  gpsStatusText: {
    fontSize: 11,
    fontWeight: "700",
  },
  hudControls: {
    position: "absolute",
    right: 14,
    top: 12,
    gap: 8,
  },
  hudButton: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 3,
  },
});
