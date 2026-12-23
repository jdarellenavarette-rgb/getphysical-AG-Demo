import type { FacilityRow } from "sodia-core";
import type { UserCoordinates } from "../../services/locationService";

interface BuildMapHtmlOptions {
  facilities: readonly FacilityRow[];
  selectedId: string | null;
  userCoords: UserCoordinates;
  isLight: boolean;
  /** The theme's solid accent for the selected pin (white lettering on it). */
  activeColor?: string;
  apiKey?: string;
}

export function buildLeafletMapHtml({
  facilities,
  selectedId,
  userCoords,
  isLight,
  activeColor = "#D0007A",
  apiKey,
}: BuildMapHtmlOptions): string {
  const effectiveKey = apiKey || process.env.EXPO_PUBLIC_MAPS_API_KEY || "";

  const primaryTileUrl = isLight
    ? `https://maps.geoapify.com/v1/tile/osm-bright-smooth/{z}/{x}/{y}.png?apiKey=${effectiveKey}`
    : `https://maps.geoapify.com/v1/tile/dark-matter-purple-roads/{z}/{x}/{y}.png?apiKey=${effectiveKey}`;

  const fallbackTileUrl = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";

  const venuesJson = JSON.stringify(
    facilities
      .filter((f) => f.lat != null && f.lng != null)
      .map((f) => ({
        id: f.id,
        name: f.name,
        lat: f.lat,
        lng: f.lng,
        // The venue's own price, or its name when it has not set one: never a made-up figure.
        label: (() => {
          const price = f.day_pass_price_php ?? f.court_hourly_price_php;
          return price != null ? `₱${price}` : f.name.length > 14 ? `${f.name.slice(0, 13)}…` : f.name;
        })(),
        isSelected: f.id === selectedId,
      })),
  );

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
    .price-pin {
      display:flex; align-items:center; gap:4px; padding:5px 9px; border-radius:999px;
      font-weight:800; font-size:12px; background:${isLight ? "#FFFFFF" : "#141418"};
      color:${isLight ? "#0F172A" : "#FFFFFF"}; border:1.5px solid ${isLight ? "#CBD5E1" : "rgba(255,255,255,0.2)"};
      box-shadow:0 3px 8px rgba(0,0,0,0.3); cursor:pointer; white-space:nowrap;
    }
    .price-pin.active { background:${activeColor}; color:#FFFFFF; border-color:#FFFFFF; transform:scale(1.12); z-index:999 !important; }
    .dot { width:6px; height:6px; border-radius:3px; background:#10B981; }
    .gps-halo { width:24px; height:24px; border-radius:12px; background:rgba(59,130,246,0.3); display:flex; align-items:center; justify-content:center; animation:pulse 2s infinite; }
    .gps-dot { width:12px; height:12px; border-radius:6px; background:#3B82F6; border:2px solid #FFF; }
    @keyframes pulse { 0%{ transform:scale(0.9); opacity:0.9; } 70%{ transform:scale(1.5); opacity:0; } 100%{ transform:scale(0.9); opacity:0; } }
    .leaflet-control-attribution { display:none !important; }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    const userLat = ${userCoords.latitude};
    const userLng = ${userCoords.longitude};
    const map = L.map('map', { zoomControl:false }).setView([userLat, userLng], 14);

    const primaryUrl = '${primaryTileUrl}';
    const fallbackUrl = '${fallbackTileUrl}';
    const tiles = L.tileLayer(primaryUrl, { maxZoom: 19 }).addTo(map);
    tiles.on('tileerror', function() {
      if (!this._fallbackApplied) {
        this._fallbackApplied = true;
        this.setUrl(fallbackUrl);
      }
    });

    // User GPS Marker
    const userIcon = L.divIcon({ className:'', html:'<div class="gps-halo"><div class="gps-dot"></div></div>', iconSize:[24, 24], iconAnchor:[12, 12] });
    L.marker([userLat, userLng], { icon:userIcon }).addTo(map).bindPopup('<b>You</b><br>${userCoords.addressLabel ?? "Current Location"}');

    // Venue Markers
    const venues = ${venuesJson};
    const escapeHtml = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[c]);
    venues.forEach(v => {
      const pinClass = v.isSelected ? 'price-pin active' : 'price-pin';
      const icon = L.divIcon({ className:'', html:'<div class="' + pinClass + '"><span class="dot"></span>' + escapeHtml(v.label) + '</div>', iconAnchor:[35, 16] });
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
