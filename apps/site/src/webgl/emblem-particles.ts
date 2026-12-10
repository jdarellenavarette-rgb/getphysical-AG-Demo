import {
  BufferAttribute,
  BufferGeometry,
  PerspectiveCamera,
  Points,
  Scene,
  ShaderMaterial,
  WebGLRenderer,
} from "three";
import { BRAND, runWhileVisible, type Dispose } from "./shared";

/**
 * The hero: the GP emblem as a cloud of points.
 *
 * The points are sampled from the emblem artwork, so the shape is exactly the logo. They assemble
 * when the page loads, then hand over to the solid emblem, which is what shows at rest. The cloud
 * returns while the pointer is over the emblem (points move away from it) and as the visitor
 * scrolls past (points scatter). The scene is measured in CSS pixels (one unit is one pixel at depth
 * zero), so the cloud sits precisely over the static emblem it replaces.
 */

const VERTEX = /* glsl */ `
  attribute vec3 aSeed;
  uniform float uTime;
  uniform float uScale;     // width of the emblem in pixels
  uniform float uScatter;   // 0 = assembled, 1 = fully scattered
  uniform float uAlpha;     // 0 = cloud hidden (the solid emblem shows), 1 = cloud fully shown
  uniform vec2 uPointer;    // pointer position relative to the emblem's centre, in pixels
  uniform float uRadius;    // how far the pointer pushes
  uniform float uSize;
  uniform float uDistance;  // camera distance, for size attenuation
  uniform vec3 uCoral;
  uniform vec3 uPink;
  uniform vec3 uMagenta;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec3 p = vec3(position.xy * uScale, (aSeed.z - 0.5) * uScale * 0.14);

    // Idle drift: each point breathes on its own phase.
    p.xy += vec2(sin(uTime * 0.7 + aSeed.x * 6.283), cos(uTime * 0.6 + aSeed.y * 6.283)) * uScale * 0.0035;

    // Scatter: outwards along a per-point direction, with a slow swirl.
    vec3 direction = normalize(vec3(aSeed.xy - 0.5, (aSeed.z - 0.5) * 1.5) + 0.0001);
    p += direction * uScatter * uScale * (0.5 + aSeed.x * 1.6);
    p.xy += vec2(sin(aSeed.y * 40.0 + uTime), cos(aSeed.x * 40.0 + uTime)) * uScatter * uScale * 0.12;

    // Pointer: push points aside and towards the viewer.
    vec2 away = p.xy - uPointer;
    float push = smoothstep(uRadius, 0.0, length(away)) * (1.0 - uScatter);
    p.xy += normalize(away + 0.0001) * push * uRadius * 0.4;
    p.z += push * uRadius * 0.6;

    vec4 view = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * view;
    gl_PointSize = uSize * (0.7 + aSeed.y * 0.9) * (uDistance / -view.z);

    float x = position.x + 0.5;
    vColor = mix(mix(uCoral, uPink, smoothstep(0.0, 0.5, x)), uMagenta, smoothstep(0.45, 1.0, x));
    vColor += push * 0.35;
    vAlpha = (1.0 - uScatter * 0.75) * uAlpha;
  }
`;

const FRAGMENT = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    float d = length(gl_PointCoord - 0.5);
    float alpha = smoothstep(0.5, 0.32, d) * vAlpha;
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(vColor, alpha);
  }
`;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Could not load ${src}`));
    image.src = src;
  });
}

/** Points on the opaque parts of the artwork. x runs -0.5 to 0.5; y keeps the artwork's proportions. */
async function sampleEmblem(target: number): Promise<{ positions: Float32Array; seeds: Float32Array }> {
  const image = await loadImage("/brand/getphysical-emblem.png");
  const { width, height } = image;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("No 2D canvas");
  context.drawImage(image, 0, 0);
  const alpha = context.getImageData(0, 0, width, height).data;

  const opaque: number[] = [];
  for (let i = 0; i < width * height; i++) if ((alpha[i * 4 + 3] ?? 0) > 140) opaque.push(i);

  const count = Math.min(target, opaque.length);
  const positions = new Float32Array(count * 3);
  const seeds = new Float32Array(count * 3);
  for (let n = 0; n < count; n++) {
    // Evenly spread picks with a random offset inside each pixel, so no grid shows.
    const pixel = opaque[Math.floor(((n + Math.random()) / count) * opaque.length)] ?? 0;
    const x = (pixel % width) + Math.random();
    const y = Math.floor(pixel / width) + Math.random();
    positions[n * 3] = x / width - 0.5;
    positions[n * 3 + 1] = -(y / width - height / width / 2);
    positions[n * 3 + 2] = 0;
    seeds[n * 3] = Math.random();
    seeds[n * 3 + 1] = Math.random();
    seeds[n * 3 + 2] = Math.random();
  }
  return { positions, seeds };
}

const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

/**
 * @param canvas      covers `section`
 * @param placeholder the static emblem; the cloud takes its place and size
 * @param section     the hero panel
 */
export async function mount(
  canvas: HTMLCanvasElement,
  placeholder: HTMLElement,
  section: HTMLElement,
  onSlow?: () => void,
): Promise<Dispose> {
  const compact = window.innerWidth < 768;
  const { positions, seeds } = await sampleEmblem(compact ? 7000 : 22000);

  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: "high-performance" });
  const pixelRatio = Math.min(window.devicePixelRatio || 1, compact ? 1.5 : 2);
  renderer.setPixelRatio(pixelRatio);
  renderer.setClearColor(0x000000, 0);

  // Point size follows the emblem's size, so the cloud looks the same on a phone and on a large monitor.
  const baseSize = (compact ? 2.8 : 2.4) * pixelRatio;

  const scene = new Scene();
  const camera = new PerspectiveCamera(35, 1, 1, 10000);

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(positions, 3));
  geometry.setAttribute("aSeed", new BufferAttribute(seeds, 3));

  const material = new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uScale: { value: 1 },
      uScatter: { value: 1 },
      uAlpha: { value: 1 },
      uPointer: { value: [9999, 9999] },
      uRadius: { value: 90 },
      uSize: { value: baseSize },
      uDistance: { value: 1 },
      uCoral: { value: BRAND.coral },
      uPink: { value: BRAND.pink },
      uMagenta: { value: BRAND.magenta },
    },
  });
  const uniforms = material.uniforms as Record<string, { value: number | number[] }>;

  const points = new Points(geometry, material);
  points.frustumCulled = false;
  scene.add(points);

  /** Size the renderer to the section and place the cloud over the placeholder. */
  const layout = () => {
    const box = section.getBoundingClientRect();
    const spot = placeholder.getBoundingClientRect();
    if (box.width === 0 || box.height === 0) return;
    renderer.setSize(box.width, box.height, false);
    const distance = box.height / (2 * Math.tan((camera.fov * Math.PI) / 360));
    camera.aspect = box.width / box.height;
    camera.position.set(0, 0, distance);
    camera.far = distance * 4;
    camera.updateProjectionMatrix();
    uniforms.uDistance!.value = distance;
    uniforms.uScale!.value = spot.width;
    uniforms.uRadius!.value = Math.max(60, spot.width * 0.22);
    uniforms.uSize!.value = baseSize * Math.min(1.8, Math.max(1, spot.width / 416));
    points.position.set(
      spot.left + spot.width / 2 - (box.left + box.width / 2),
      -(spot.top + spot.height / 2 - (box.top + box.height / 2)),
      0,
    );
  };
  layout();
  const resize = new ResizeObserver(layout);
  resize.observe(section);

  // Pointer, relative to the cloud's centre. Far away until the pointer first moves.
  const pointer = { x: 9999, y: 9999, tiltX: 0, tiltY: 0 };
  // How much the pointer is disturbing the emblem, eased between 0 and 1.
  let touch = 0;
  let shown = -1;
  const onPointerMove = (event: PointerEvent) => {
    const box = section.getBoundingClientRect();
    pointer.x = event.clientX - (box.left + box.width / 2) - points.position.x;
    pointer.y = -(event.clientY - (box.top + box.height / 2)) - points.position.y;
    pointer.tiltY = ((event.clientX - box.left) / box.width - 0.5) * 0.5;
    pointer.tiltX = ((event.clientY - box.top) / box.height - 0.5) * 0.3;
  };
  const onPointerLeave = () => {
    pointer.x = 9999;
    pointer.y = 9999;
    pointer.tiltX = 0;
    pointer.tiltY = 0;
  };
  window.addEventListener("pointermove", onPointerMove, { passive: true });
  document.documentElement.addEventListener("pointerleave", onPointerLeave);

  const stop = runWhileVisible(
    section,
    (seconds) => {
      const intro = 1 - easeOutCubic(clamp01(seconds / 1.8));
      const scrolled = clamp01(window.scrollY / (section.offsetHeight * 0.85));
      uniforms.uTime!.value = seconds;
      const scatter = Math.max(intro, scrolled * scrolled);
      uniforms.uScatter!.value = scatter;
      uniforms.uPointer!.value = [pointer.x, pointer.y];

      // At rest the solid emblem shows and the cloud is hidden. The cloud takes over only while
      // something is moving it: the entrance, the pointer passing over it, or scrolling away.
      const scale = uniforms.uScale!.value as number;
      const near = Math.abs(pointer.x) < scale * 0.75 && Math.abs(pointer.y) < scale * 0.5;
      touch += ((near ? 1 : 0) - touch) * 0.09;
      const cloud = clamp01(Math.max(scatter * 5, touch * 1.4));
      uniforms.uAlpha!.value = cloud;
      const rounded = Math.round(cloud * 100) / 100;
      if (rounded !== shown) {
        shown = rounded;
        section.style.setProperty("--cloud", String(rounded));
      }
      points.rotation.y += (pointer.tiltY - points.rotation.y) * 0.06;
      points.rotation.x += (pointer.tiltX - points.rotation.x) * 0.06;
      renderer.render(scene, camera);
    },
    onSlow,
  );

  return () => {
    stop();
    section.style.removeProperty("--cloud");
    resize.disconnect();
    window.removeEventListener("pointermove", onPointerMove);
    document.documentElement.removeEventListener("pointerleave", onPointerLeave);
    geometry.dispose();
    material.dispose();
    renderer.dispose();
  };
}
