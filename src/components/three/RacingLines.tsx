"use client";

import { forwardRef } from "react";
import {
  BoxGeometry,
  Mesh,
  PerspectiveCamera,
  Scene,
  ShaderMaterial,
  type IUniform,
} from "three";
import { ThreeHost, disposeObject3D, type ThreeSetup } from "../core/ThreeHost";
import type { CanvasEffectProps, InteractiveProps } from "../core/types";
import { clamp, pointerPosition, rand, toInt } from "../core/utils";

export interface RacingLinesProps extends CanvasEffectProps, InteractiveProps {
  /** Box rows along the tunnel's depth (2–40). Rebuilds the scene when changed. @default 14 */
  rows?: number;
  /** Box columns side by side (2–40). Rebuilds the scene when changed. @default 16 */
  cols?: number;
}

interface RacingOptions {
  rows: number;
  cols: number;
  interactive: boolean;
}

const vertexShader = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const fragmentShader = `
  uniform float r;
  uniform float g;
  uniform float b;
  uniform float distanceZ;
  uniform float distanceX;
  uniform float pulse;
  uniform float speed;
  varying vec2 vUv;

  void main() {
    vec2 position = abs(-1.0 + 2.0 * vUv);
    float edging = abs((pow(position.y, 5.0) + pow(position.x, 5.0)) / 2.0);
    float perc = (0.2 * pow(speed + 1.0, 2.0) + edging * 0.8) * distanceZ * distanceX;
    float red = r * perc + pulse;
    float green = g * perc + pulse;
    float blue = b * perc + pulse;
    gl_FragColor = vec4(red, green, blue, 1.0);
  }
`;

interface Rgb {
  r: number;
  g: number;
  b: number;
}

type Uniforms = Record<
  "r" | "g" | "b" | "distanceX" | "distanceZ" | "pulse" | "speed",
  IUniform<number>
>;

interface BoxData {
  slow: Rgb;
  fast: Rgb;
  uniforms: Uniforms;
  baseX: number;
  baseY: number;
  posZ: number;
  driftX: number;
  driftTargetX: number;
}

const SIZE = { width: 92, height: 28, depth: 142 };
const GAP = 20;
const PLANE_OFFSET = 230;
const SPEED_NORMAL = 4;
const SPEED_FAST = 34;

const setupRacing: ThreeSetup<RacingOptions> = ({
  host,
  renderer,
  options,
  onResize,
  loop,
}) => {
  const { rows, cols } = options();
  let isPointerDown = false;
  const mouse = { x: 0, y: 0 };
  const camPos = { x: 0, y: 0, z: 520 };
  let speed = SPEED_NORMAL;

  const scene = new Scene();
  const camera = new PerspectiveCamera(92, 1, 1, 9000);
  renderer.setClearColor(0x000000, 1);

  const allDepth = rows * (SIZE.depth + GAP);
  const allWidth = cols * (SIZE.width + GAP);
  const geometry = new BoxGeometry(SIZE.width, SIZE.height, SIZE.depth);
  const boxes: Array<{ mesh: Mesh; data: BoxData }> = [];

  for (let z = 0; z < rows; z += 1) {
    for (let x = 0; x < cols; x += 1) {
      for (const side of [-1, 1]) {
        if (Math.random() < 0.38) continue;
        const slow = { r: rand(0, 0.2), g: rand(0.5, 0.9), b: rand(0.3, 0.7) };
        const fast = { r: rand(0.9, 1), g: rand(0.1, 0.7), b: rand(0.2, 0.5) };
        const uniforms: Uniforms = {
          r: { value: slow.r },
          g: { value: slow.g },
          b: { value: slow.b },
          distanceX: { value: 1 },
          distanceZ: { value: 1 },
          pulse: { value: 0 },
          speed: { value: 0 },
        };
        const material = new ShaderMaterial({ uniforms, vertexShader, fragmentShader });
        const mesh = new Mesh(geometry, material);
        scene.add(mesh);
        boxes.push({
          mesh,
          data: {
            slow,
            fast,
            uniforms,
            baseX: (x - cols / 2) * (SIZE.width + GAP),
            baseY: side * PLANE_OFFSET,
            posZ: -z * (SIZE.depth + GAP) - rand(0, 90),
            driftX: 0,
            driftTargetX: 0,
          },
        });
      }
    }
  }

  camera.position.set(0, 0, 520);
  camera.lookAt(0, 0, -1200);

  onResize((width, height) => {
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  });

  const onPointerDown = () => {
    if (options().interactive) isPointerDown = true;
  };
  const onPointerUp = () => {
    isPointerDown = false;
  };
  const onPointerMove = (event: PointerEvent) => {
    if (!options().interactive) return;
    const pos = pointerPosition(event, host);
    const rect = host.getBoundingClientRect();
    mouse.x = (pos.x / Math.max(1, rect.width)) * 2 - 1;
    mouse.y = -(pos.y / Math.max(1, rect.height)) * 2 + 1;
  };
  const onPointerLeave = () => {
    isPointerDown = false;
    mouse.x = 0;
    mouse.y = 0;
  };

  host.addEventListener("pointerdown", onPointerDown);
  host.addEventListener("pointerup", onPointerUp);
  host.addEventListener("pointercancel", onPointerLeave);
  host.addEventListener("pointerleave", onPointerLeave);
  host.addEventListener("pointermove", onPointerMove);

  const step = () => {
    speed += ((isPointerDown ? SPEED_FAST : SPEED_NORMAL) - speed) * 0.05;
    const currentSpeed = (speed - SPEED_NORMAL) / (SPEED_FAST - SPEED_NORMAL);

    for (const { mesh, data } of boxes) {
      data.posZ += speed;
      if (data.posZ > 420) {
        data.posZ -= allDepth + rand(0, 140);
        data.driftTargetX = 0;
      }

      if (Math.random() > 0.995) {
        data.driftTargetX = rand(-1.2, 1.2) * (SIZE.width + GAP);
      }

      data.driftX += (data.driftTargetX - data.driftX) * 0.08;
      mesh.position.set(data.baseX + data.driftX, data.baseY, data.posZ);

      const { uniforms } = data;
      uniforms.distanceZ.value = clamp(1 - Math.abs(data.posZ) / allDepth, 0.05, 1.2);
      uniforms.distanceX.value = clamp(
        1 - Math.abs(mesh.position.x) / (allWidth / 2),
        0.12,
        1,
      );
      uniforms.speed.value = currentSpeed;

      const color = isPointerDown ? data.fast : data.slow;
      uniforms.r.value += (color.r - uniforms.r.value) * 0.1;
      uniforms.g.value += (color.g - uniforms.g.value) * 0.1;
      uniforms.b.value += (color.b - uniforms.b.value) * 0.1;

      if (Math.random() > 0.9995 - currentSpeed * 0.005) uniforms.pulse.value = 1;
      uniforms.pulse.value -= (uniforms.pulse.value * 0.1) / (currentSpeed + 1);
    }

    camPos.x += (mouse.x * 360 - camPos.x) * 0.025;
    camPos.y += (mouse.y * 140 - camPos.y) * 0.05;
    camera.position.set(camPos.x, camPos.y, camPos.z);
    camera.rotation.y = camPos.x / -1100;
    camera.rotation.x = camPos.y / 1200;
    camera.rotation.z = (camPos.x - mouse.x * 360) / 2200;
  };

  const stop = loop(step, () => renderer.render(scene, camera));

  return () => {
    stop();
    host.removeEventListener("pointerdown", onPointerDown);
    host.removeEventListener("pointerup", onPointerUp);
    host.removeEventListener("pointercancel", onPointerLeave);
    host.removeEventListener("pointerleave", onPointerLeave);
    host.removeEventListener("pointermove", onPointerMove);
    disposeObject3D(scene);
    geometry.dispose();
  };
};

/** A Three.js tunnel of glowing boxes. Drag to steer, hold to speed up. */
export const RacingLines = forwardRef<HTMLDivElement, RacingLinesProps>(
  function RacingLines({ rows = 14, cols = 16, interactive = true, ...rest }, ref) {
    const options: RacingOptions = {
      rows: toInt(rows, 14, 2, 40),
      cols: toInt(cols, 16, 2, 40),
      interactive: Boolean(interactive),
    };

    return (
      <ThreeHost
        {...rest}
        ref={ref}
        setup={setupRacing}
        resetKey={`${options.rows}x${options.cols}`}
        options={options}
        defaultHeight={360}
        surfaceClassName="aw-racing-lines"
        label="Three.js racing lines tunnel"
      />
    );
  },
);
