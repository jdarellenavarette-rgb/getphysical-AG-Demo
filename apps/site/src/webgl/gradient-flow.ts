import { BufferAttribute, BufferGeometry, Mesh, OrthographicCamera, Scene, ShaderMaterial, WebGLRenderer } from "three";
import { BRAND, runWhileVisible, type Dispose } from "./shared";

/**
 * The members panel's background: the brand gradient, flowing slowly.
 * Magenta stays towards the top, behind the white headline, so the text keeps its contrast.
 * The image is soft, so it is drawn at a fraction of the screen's resolution.
 */

const VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = position.xy * 0.5 + 0.5;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform float uTime;
  uniform float uAspect;
  uniform vec3 uCoral;
  uniform vec3 uPink;
  uniform vec3 uMagenta;

  void main() {
    float t = uTime * 0.11;
    vec2 q = vec2(vUv.x * uAspect, vUv.y) * 1.5;
    for (int i = 1; i <= 4; i++) {
      float f = float(i);
      q += (0.5 / f) * vec2(sin(q.y * f * 1.3 + t * 1.7 + f), cos(q.x * f * 1.1 - t * 1.3 + f * 2.0));
    }
    float flow = 0.5 + 0.5 * sin(q.x + q.y);
    float g = clamp(mix(1.0 - vUv.y, flow, 0.5), 0.0, 1.0);
    vec3 color = mix(uMagenta, uPink, smoothstep(0.0, 0.5, g));
    color = mix(color, uCoral, smoothstep(0.5, 1.0, g));
    gl_FragColor = vec4(color, 1.0);
  }
`;

export async function mount(
  canvas: HTMLCanvasElement,
  _placeholder: HTMLElement | null,
  section: HTMLElement,
  onSlow?: () => void,
): Promise<Dispose> {
  const renderer = new WebGLRenderer({ canvas, antialias: false, powerPreference: "low-power" });
  renderer.setPixelRatio(0.5);

  const geometry = new BufferGeometry();
  // One triangle that covers the whole view.
  geometry.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const material = new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    depthTest: false,
    uniforms: {
      uTime: { value: 0 },
      uAspect: { value: 1 },
      uCoral: { value: BRAND.coral },
      uPink: { value: BRAND.pink },
      uMagenta: { value: BRAND.magenta },
    },
  });
  const uniforms = material.uniforms as Record<string, { value: number | readonly number[] }>;
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  const scene = new Scene();
  scene.add(mesh);
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const layout = () => {
    const box = section.getBoundingClientRect();
    if (box.width === 0 || box.height === 0) return;
    renderer.setSize(box.width, box.height, false);
    uniforms.uAspect!.value = box.width / box.height;
  };
  layout();
  const resize = new ResizeObserver(layout);
  resize.observe(section);

  const stop = runWhileVisible(
    section,
    (seconds) => {
      uniforms.uTime!.value = seconds;
      renderer.render(scene, camera);
    },
    onSlow,
  );

  return () => {
    stop();
    resize.disconnect();
    geometry.dispose();
    material.dispose();
    renderer.dispose();
  };
}
