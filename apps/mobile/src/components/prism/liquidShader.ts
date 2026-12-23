/**
 * Liquid chrome, as a small program for the graphics chip (Skia's shader language), after the
 * holographic-metal look: glossy ribbons flowing diagonally over deep black.
 * - The surface is a field of diagonal waves, bent by slow noise so the ribbons twist and drift.
 * - It reflects a set of studio light strips; each colour reflects at a slightly different angle,
 *   so the strips split into rainbow at their edges, as in glass.
 * - A thin-film sheen in the prism colours (violet, teal, silver, gold, rose) turns with the
 *   angle of the surface, like holographic foil; flat parts stay black.
 * Uniforms: size in pixels, time in seconds, and how much colour (0 = plain chrome).
 */
export const LIQUID_METAL_SKSL = `
uniform float2 size;
uniform float time;
uniform float tint;

float hash(float2 p) { return fract(sin(dot(p, float2(127.1, 311.7))) * 43758.5453); }
float noise(float2 p) {
  float2 i = floor(p); float2 f = fract(p); float2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + float2(1.0, 0.0)), u.x), mix(hash(i + float2(0.0, 1.0)), hash(i + float2(1.0, 1.0)), u.x), u.y);
}
float fbm(float2 p) { float v = 0.0; float a = 0.5; for (int i = 0; i < 3; i++) { v += a * noise(p); p = p * 2.1 + 3.7; a *= 0.5; } return v; }

// The surface: diagonal ribbons, bent by slow noise, as in poured liquid chrome.
float height(float2 p, float t) {
  float2 w = float2(fbm(p * 0.6 + float2(0.0, t * 0.05)), fbm(p * 0.6 + float2(5.3, 1.7) - t * 0.04));
  float2 q = p + 0.7 * w;
  float a = (q.x * 1.2 + q.y * 2.0) * 2.6 + 2.2 * sin(q.y * 1.2 - q.x * 0.8 + t * 0.2);
  return 0.22 * sin(a) + 0.07 * sin(2.1 * a + 1.3 + q.x);
}

// The five prism colours in a loop: violet, teal, silver, gold, rose, and back to violet.
float3 prismAt(float x) {
  float3 c0 = float3(0.62, 0.49, 1.0);
  float3 c1 = float3(0.31, 0.82, 0.86);
  float3 c2 = float3(0.92, 0.94, 0.98);
  float3 c3 = float3(1.0, 0.78, 0.45);
  float3 c4 = float3(0.96, 0.5, 0.75);
  float p = fract(x) * 5.0;
  float k = smoothstep(0.0, 1.0, fract(p));
  if (p < 1.0) return mix(c0, c1, k);
  if (p < 2.0) return mix(c1, c2, k);
  if (p < 3.0) return mix(c2, c3, k);
  if (p < 4.0) return mix(c3, c4, k);
  return mix(c4, c0, k);
}

// Studio lights reflected in the metal: thin bright strips and a soft glow from above.
float lights(float3 r, float shift) {
  float a = r.x * 1.3 - r.y * 0.9 + shift;
  float strips = 1.6 * pow(0.5 + 0.5 * sin(a * 5.0), 24.0) + 0.7 * pow(0.5 + 0.5 * sin(a * 2.3 + 1.7), 8.0);
  // Broad chrome: a smooth grey reflection so the ribbons read as solid metal.
  float chrome = 0.2 * pow(0.5 + 0.5 * sin(a * 1.4 + 0.6), 2.0);
  return strips + chrome + 0.2 * pow(clamp(r.y * 0.5 + 0.5, 0.0, 1.0), 4.0);
}

half4 main(float2 xy) {
  // About 250 points per wave, so a card and a full screen show ribbons of the same width; small
  // things (the + button) get finer ribbons so they still show the chrome.
  float2 p = xy / clamp(min(size.x, size.y) * 1.1, 40.0, 250.0);
  float t = time;
  float e = 0.004;
  float h = height(p, t);
  float hx = height(p + float2(e, 0.0), t) - h;
  float hy = height(p + float2(0.0, e), t) - h;
  float3 n = normalize(float3(-hx / e * 0.6, -hy / e * 0.6, 1.0));
  float3 r = reflect(float3(0.0, 0.0, -1.0), n);

  // Each colour reflects a little differently, so the strips split into rainbow at their edges.
  float d = 0.035 * tint;
  float3 c = float3(lights(r, 0.0), lights(r, d), lights(r, 2.0 * d));
  float3 col = mix(float3(lights(r, d)), c, 0.85);

  // Where the surface faces you it is dark; the slopes (the ribbons' edges) catch the light.
  float slope = clamp(1.0 - n.z, 0.0, 1.0);
  float body = smoothstep(0.03, 0.4, slope);
  col *= 0.02 + 1.7 * body;
  // Thin-film rainbow, as on a holographic foil: the colour turns with the angle of the surface.
  float3 film = prismAt(slope * 1.8 + h * 1.4 + time * 0.03);
  col = mix(col, col * (0.25 + 1.25 * film), 0.8 * tint * smoothstep(0.05, 0.45, slope));
  // A faint cool sheen on the dark metal, so it reads as chrome and not as empty black.
  col += float3(0.012, 0.014, 0.02) * (0.5 + 0.5 * h);
  col = col / (1.0 + col * 0.35);
  return half4(half3(col), 1.0);
}
`;
