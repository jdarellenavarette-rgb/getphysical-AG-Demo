import type { FacilityRow } from "sodia-core";
import type { UserCoordinates } from "../../services/locationService";
import { ESCAPE_JS, pinCss, venuePinsJson, type MapPalette } from "./mapShared";

const GL = "https://api.mapbox.com/mapbox-gl-js/v3.9.0";

/**
 * The Venues map drawn by Mapbox: its quiet gray "Light" style in Light and Pearl, "Dark" in Dark and
 * Prism, with the venues' price pins and "you are here" in the theme's colours. Mapbox's logo and
 * credits stay visible, as its terms require. Talks to the app with the same messages as before.
 */
export function buildMapboxHtml({
  facilities,
  selectedId,
  userCoords,
  palette,
  token,
}: {
  facilities: readonly FacilityRow[];
  selectedId: string | null;
  userCoords: UserCoordinates;
  palette: MapPalette;
  token: string;
}): string {
  const style = palette.isLight ? "mapbox://styles/mapbox/light-v11" : "mapbox://styles/mapbox/dark-v11";
  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="${GL}/mapbox-gl.css" />
  <script src="${GL}/mapbox-gl.js"></script>
  <style>
    * { margin:0; padding:0; box-sizing:border-box; user-select:none; }
    html, body, #map { width:100%; height:100%; background:${palette.isLight ? "#EDEDF0" : "#0C0C0F"}; font-family:-apple-system,BlinkMacSystemFont,sans-serif; }
    ${pinCss(palette)}
    .mapboxgl-ctrl-attrib, .mapboxgl-ctrl-logo { opacity:0.55; }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    const userLat = ${userCoords.latitude};
    const userLng = ${userCoords.longitude};
    ${ESCAPE_JS}
    mapboxgl.accessToken = ${JSON.stringify(token)};
    const map = new mapboxgl.Map({
      container: 'map', style: '${style}', center: [userLng, userLat], zoom: 13.5,
      attributionControl: false, pitchWithRotate: false, dragRotate: false,
    });
    map.addControl(new mapboxgl.AttributionControl({ compact: true }), 'bottom-left');
    map.touchZoomRotate.disableRotation();

    // Mapbox moves the outer element; the pulsing halo animates inside it.
    const here = document.createElement('div');
    here.innerHTML = '<div class="pin-wrap"><div class="gps-halo"><div class="gps-dot"></div></div></div>';
    new mapboxgl.Marker({ element: here }).setLngLat([userLng, userLat]).addTo(map);

    ${venuePinsJson(facilities, selectedId)}.forEach((v) => {
      // Mapbox places the outer element; the pill inside it is free to grow and scale.
      const pin = document.createElement('div');
      pin.innerHTML = '<div class="' + (v.isSelected ? 'price-pin active' : 'price-pin') + '">' + escapeHtml(v.label) + '</div>';
      pin.addEventListener('click', (e) => {
        e.stopPropagation();
        if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(JSON.stringify({ type:'SELECT_VENUE', id:v.id }));
      });
      new mapboxgl.Marker({ element: pin }).setLngLat([v.lng, v.lat]).addTo(map);
    });

    window.addEventListener('message', (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 'RECENTER') map.flyTo({ center: [userLng, userLat], zoom: 15, duration: 1200 });
        else if (data.type === 'ZOOM_IN') map.zoomIn();
        else if (data.type === 'ZOOM_OUT') map.zoomOut();
      } catch (e) {}
    });
  </script>
</body>
</html>`;
}
