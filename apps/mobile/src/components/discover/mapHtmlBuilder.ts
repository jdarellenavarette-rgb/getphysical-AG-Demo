import type { FacilityRow } from "sodia-core";
import type { UserCoordinates } from "../../services/locationService";
import { ESCAPE_JS, pinCss, venuePinsJson, type MapPalette } from "./mapShared";

interface BuildMapHtmlOptions {
  facilities: readonly FacilityRow[];
  selectedId: string | null;
  userCoords: UserCoordinates;
  palette: MapPalette;
  apiKey?: string;
}

/**
 * The Venues map without a Mapbox token: Leaflet with Geoapify's gray "Positron" (light) or "Dark
 * Matter" (dark) tiles; failing those, OpenStreetMap's tiles turned gray, so the map never looks
 * colourful and out of place. Credits stay visible, as the tile providers require.
 */
export function buildLeafletMapHtml({
  facilities,
  selectedId,
  userCoords,
  palette,
  apiKey,
}: BuildMapHtmlOptions): string {
  const isLight = palette.isLight;
  const effectiveKey = apiKey || process.env.EXPO_PUBLIC_MAPS_API_KEY || "";
  const primaryTileUrl = isLight
    ? `https://maps.geoapify.com/v1/tile/positron/{z}/{x}/{y}.png?apiKey=${effectiveKey}`
    : `https://maps.geoapify.com/v1/tile/dark-matter-dark-grey/{z}/{x}/{y}.png?apiKey=${effectiveKey}`;
  const fallbackTileUrl = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
  // OpenStreetMap's own tiles are colourful: drawn in gray, and darkened in the dark looks.
  const grayTiles = isLight
    ? "grayscale(1) contrast(0.85) brightness(1.08)"
    : "grayscale(1) invert(1) contrast(0.85) brightness(0.8)";

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <style>
    * { margin:0; padding:0; box-sizing:border-box; user-select:none; }
    html, body, #map { width:100%; height:100%; background:${isLight ? "#E5E7EB" : "#0C0C0F"}; font-family:-apple-system,BlinkMacSystemFont,sans-serif; }
    ${pinCss(palette)}
    .gray-tiles .leaflet-tile { filter:${grayTiles}; }
    .leaflet-control-attribution { font-size:9px; opacity:0.55; background:transparent !important; }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    const userLat = ${userCoords.latitude};
    const userLng = ${userCoords.longitude};
    const map = L.map('map', { zoomControl:false, attributionControl:true }).setView([userLat, userLng], 14);

    const primaryUrl = '${primaryTileUrl}';
    const fallbackUrl = '${fallbackTileUrl}';
    const tiles = L.tileLayer(primaryUrl, { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(map);
    if (!'${effectiveKey}') { document.body.classList.add('gray-tiles'); tiles.setUrl(fallbackUrl); }
    tiles.on('tileerror', function() {
      if (!this._fallbackApplied) {
        this._fallbackApplied = true;
        document.body.classList.add('gray-tiles');
        this.setUrl(fallbackUrl);
      }
    });

    // User GPS Marker
    const userIcon = L.divIcon({ className:'', html:'<div class="gps-halo"><div class="gps-dot"></div></div>', iconSize:[24, 24], iconAnchor:[12, 12] });
    L.marker([userLat, userLng], { icon:userIcon }).addTo(map).bindPopup('<b>You</b><br>${userCoords.addressLabel ?? "Current Location"}');

    // Venue Markers
    const venues = ${venuePinsJson(facilities, selectedId)};
    ${ESCAPE_JS}
    venues.forEach(v => {
      const pinClass = v.isSelected ? 'price-pin active' : 'price-pin';
      const icon = L.divIcon({ className:'', html:'<div class="pin-wrap"><div class="' + pinClass + '">' + escapeHtml(v.label) + '</div></div>', iconSize:null });
      const marker = L.marker([v.lat, v.lng], { icon:icon }).addTo(map);
      marker.on('click', () => { if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(JSON.stringify({ type:'SELECT_VENUE', id:v.id })); });
    });

    window.addEventListener('message', (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 'RECENTER') {
          map.flyTo([userLat, userLng], 15, { animate:true, duration:1.2 });
        } else if (data.type === 'ZOOM_IN') {
          map.zoomIn();
        } else if (data.type === 'ZOOM_OUT') {
          map.zoomOut();
        }
      } catch (e) {}
    });
  </script>
</body>
</html>
  `.trim();
}
