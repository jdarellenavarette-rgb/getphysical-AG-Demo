import type { FacilityRow } from "sodia-core";

/** The theme colours the map page draws its pins and "you are here" dot in. */
export interface MapPalette {
  isLight: boolean;
  /** Pin fill and lettering, and its outline. */
  card: string;
  text: string;
  border: string;
  /** The chosen venue's pin (white lettering on it), and the "you are here" dot. */
  activeColor: string;
  accent: string;
}

/** The venues with a location, as the map page's pins: the venue's own price, or its name. */
export function venuePinsJson(facilities: readonly FacilityRow[], selectedId: string | null): string {
  return JSON.stringify(
    facilities
      .filter((f) => f.lat != null && f.lng != null)
      .map((f) => {
        const price = f.day_pass_price_php ?? f.court_hourly_price_php;
        return {
          id: f.id,
          lat: f.lat,
          lng: f.lng,
          // The venue's own price, or its name when it has not set one: never a made-up figure.
          label: price != null ? `₱${price}` : f.name.length > 14 ? `${f.name.slice(0, 13)}…` : f.name,
          isSelected: f.id === selectedId,
        };
      }),
  );
}

/** Pin and "you are here" styles shared by both map pages, in the theme's colours. */
export function pinCss(p: MapPalette): string {
  return `
    .pin-wrap { position:absolute; transform:translate(-50%, -50%); }
    .price-pin {
      display:flex; align-items:center; padding:5px 10px; border-radius:999px;
      font-weight:800; font-size:12px; background:${p.card}; color:${p.text}; border:1px solid ${p.border};
      box-shadow:0 2px 8px rgba(0,0,0,${p.isLight ? "0.12" : "0.45"}); cursor:pointer; white-space:nowrap;
    }
    .price-pin.active { background:${p.activeColor}; color:#FFFFFF; border-color:${p.activeColor}; transform:scale(1.12); z-index:999 !important; }
    .gps-halo { width:24px; height:24px; border-radius:12px; background:${p.accent}40; display:flex; align-items:center; justify-content:center; animation:pulse 2s infinite; }
    .gps-dot { width:12px; height:12px; border-radius:6px; background:${p.accent}; border:2px solid ${p.isLight ? "#FFFFFF" : "#0C0C0F"}; }
    @keyframes pulse { 0%{ transform:scale(0.9); opacity:0.9; } 70%{ transform:scale(1.5); opacity:0; } 100%{ transform:scale(0.9); opacity:0; } }`;
}

/** Turns text into safe HTML inside the map page. */
export const ESCAPE_JS = `const escapeHtml = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[c]);`;
