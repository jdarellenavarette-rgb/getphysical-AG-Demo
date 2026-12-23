/**
 * Liquid metal, as a small program for the graphics chip (Skia's shader language). Noise is folded
 * into itself twice ("domain warping"), which makes the surface flow and bend like molten metal;
 * the folds are turned into chrome bands, tinted with the prism colours, with a moving highlight.
 * Uniforms: size in pixels, time in seconds, and how much prism colour (0 = pure chrome).
 */
export const LIQUID_METAL_SKSL = `
uniform float2 size;
uniform float time;
uniform float tint;

float hash(float2 p) { return fract(sin(dot(p, float2(127.1, 311.7))) * 43758.5453); }

float noise(float2 p) {
  float2 i = floor(p);
  float2 f = fract(p);
  float2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + float2(1.0, 0.0)), u.x),
             mix(hash(i + float2(0.0, 1.0)), hash(i + float2(1.0, 1.0)), u.x), u.y);
}

float fbm(float2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = p * 2.03 + float2(1.7, 9.2);
    a *= 0.5;
  }
  return v;
}

// The five prism colours in a loop: violet, teal, silver, gold, rose, and back to violet.
float3 prismAt(float x) {
  float3 c0 = float3(0.616, 0.486, 1.0);
  float3 c1 = float3(0.31, 0.82, 0.77);
  float3 c2 = float3(0.91, 0.93, 0.96);
  float3 c3 = float3(0.95, 0.77, 0.43);
  float3 c4 = float3(0.94, 0.49, 0.69);
  float p = fract(x) * 5.0;
  float k = smoothstep(0.0, 1.0, fract(p));
  if (p < 1.0) return mix(c0, c1, k);
  if (p < 2.0) return mix(c1, c2, k);
  if (p < 3.0) return mix(c2, c3, k);
  if (p < 4.0) return mix(c3, c4, k);
  return mix(c4, c0, k);
}

half4 main(float2 xy) {
  float2 uv = xy / max(size.y, 1.0) * 1.15;
  float t = time * 0.12;
  float2 q = float2(fbm(uv + float2(0.0, t)), fbm(uv + float2(5.2, 1.3) - t));
  float2 r = float2(fbm(uv + 3.2 * q + float2(1.7, 9.2) + 0.8 * t), fbm(uv + 3.2 * q + float2(8.3, 2.8) - 0.6 * t));
  float f = fbm(uv + 3.0 * r);

  // Chrome: sharp light and dark bands along the folds.
  float band = 0.5 + 0.5 * cos(6.28318 * (f * 2.4 + r.x * 0.9));
  float3 chrome = mix(float3(0.07, 0.075, 0.09), float3(0.95, 0.96, 0.98), pow(band, 1.7));

  // Prism: the five colours, drifting across the folds and tinting the chrome.
  float3 prism = prismAt(f * 1.6 + r.x * 0.6 + t * 0.25);
  float3 color = chrome * mix(float3(1.0), 0.15 + 1.0 * prism, tint);

  // A soft moving highlight, as light catching the surface.
  float glint = pow(clamp(1.0 - abs(f * 2.0 - 1.0 - 0.35 * sin(time * 0.35)), 0.0, 1.0), 14.0);
  color += glint * 0.4;
  return half4(half3(color), 1.0);
}
`;
