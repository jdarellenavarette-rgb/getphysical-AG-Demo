/**
 * Liquid chrome, as a small program for the graphics chip (Skia's shader language): smooth, glossy
 * ribbons of polished metal over deep black, lit like a studio product shot.
 * - The surface is a few smooth, slow waves layered at different angles (no noise, so every curve
 *   stays clean); they drift and twist over time.
 * - It reflects a studio: a large soft light, two softbox strips, and dark elsewhere. The colours
 *   split slightly at the bright edges, as light does in glass.
 * - Depth: creases between ribbons fall into shadow; edges turning away catch a bright rim.
 * - A holographic sheen in the prism colours (violet, teal, silver, gold, rose) turns with the angle.
 * - Pearl (light = 1): the same surface as white pearl glass, soft grey in the creases and pastel
 *   iridescence (lilac, sky, champagne, rose) on the slopes.
 * Uniforms: size in points, time in seconds, how much colour (0 = plain), and light (1 = Pearl).
 */
export const LIQUID_METAL_SKSL = `
uniform float2 size;
uniform float time;
uniform float tint;
uniform float light;

// The surface: a few smooth, slow waves layered at different angles. No noise, so every curve is clean.
float height(float2 p, float t) {
  float a = p.x * 0.9 + p.y * 1.6;
  float h = 0.55 * sin(a + 1.6 * sin(p.y * 0.8 - p.x * 0.3 + t * 0.22) + t * 0.12);
  h += 0.28 * sin(a * 1.8 + 1.3 * sin(p.x * 0.55 - t * 0.17) + 1.3);
  h += 0.12 * sin(p.x * 1.4 - p.y * 0.5 + t * 0.26);
  return h;
}

// A studio around the metal: a large soft light above-left, a long softbox strip, and dark elsewhere.
float studio(float3 r) {
  float big = pow(clamp(r.y * 0.55 + r.x * -0.35 + 0.45, 0.0, 1.0), 3.0);
  float strip = pow(clamp(1.0 - abs(r.x * 0.75 + r.y * 0.65 - 0.15) * 5.0, 0.0, 1.0), 2.0);
  // A second, wider strip from the other side, so small surfaces always catch some light.
  float strip2 = pow(clamp(1.0 - abs(r.x * -0.6 + r.y * 0.8 + 0.1) * 2.6, 0.0, 1.0), 2.0);
  float floorLight = 0.15 * pow(clamp(-r.y * 0.7 + 0.3, 0.0, 1.0), 2.0);
  return 0.06 + 1.6 * big + 1.5 * strip + 0.7 * strip2 + floorLight;
}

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

half4 main(float2 xy) {
  float2 p = xy / clamp(min(size.x, size.y) * 1.1, 40.0, 250.0) * 1.7;
  float t = time;
  float e = 0.01;
  float h = height(p, t);
  float hx = (height(p + float2(e, 0.0), t) - height(p - float2(e, 0.0), t)) / (2.0 * e);
  float hy = (height(p + float2(0.0, e), t) - height(p - float2(0.0, e), t)) / (2.0 * e);
  float3 n = normalize(float3(-hx * 1.25, -hy * 1.25, 1.0));
  float3 r = reflect(float3(0.0, 0.0, -1.0), n);

  // Reflection, with the colours splitting slightly at the bright edges (as light does in glass).
  float d = 0.06 * tint;
  float3 refl = float3(studio(r + float3(d, 0.0, 0.0)), studio(r), studio(r - float3(d, 0.0, 0.0)));

  // Depth: creases between ribbons fall into shadow; edges turning away catch a bright rim.
  float crease = smoothstep(-0.75, 0.35, h);
  float rim = pow(1.0 - n.z, 1.6);
  float3 col = refl * (0.12 + 0.88 * crease) + rim * 0.25 * crease;

  // Holographic sheen in the prism colours, turning with the angle of the surface.
  float3 film = prismAt((1.0 - n.z) * 1.5 + h * 0.5 + t * 0.02);
  col *= mix(float3(1.0), 0.35 + 0.95 * film, 0.7 * tint);

  if (light > 0.5) {
    // Pearl: white glass. Soft grey in the creases, bright where it faces the lights, and pastel
    // iridescence (lilac, sky, champagne, rose) on the slopes.
    float glow = clamp(refl.g * 0.45, 0.0, 1.0);
    float3 pearl = float3(0.9, 0.895, 0.92) * (0.72 + 0.28 * crease) + glow * 0.26;
    float3 pastel = mix(float3(1.0), film, 0.42);
    float sheen = smoothstep(0.18, 0.6, 1.0 - n.z);
    pearl = mix(pearl, pearl * pastel * 1.08, 0.7 * tint * sheen);
    pearl -= float3(0.13, 0.13, 0.1) * rim * (1.0 - glow);
    return half4(half3(clamp(pearl, 0.0, 1.0)), 1.0);
  }
  col = col / (1.0 + col * 0.55);
  col = pow(col, float3(1.08));
  return half4(half3(col), 1.0);
}
`;
