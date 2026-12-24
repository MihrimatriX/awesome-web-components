"use client";

import {
  BoxGeometry,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  MathUtils,
  Mesh,
  PerspectiveCamera,
  Scene,
  ShaderMaterial,
} from "three";
import { disposeObject3D, ThreeHost, type ThreeSetup } from "../core/ThreeHost";
import type { CanvasEffectProps, InteractiveProps } from "../core/types";
import { clamp, pointerOffset, rand, toInt } from "../core/utils";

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
  attribute vec4 place;
  attribute vec4 tint;
  varying vec2 vUv;
  varying float vShade;
  varying vec4 vTint;
  void main() {
    vUv = uv;
    vShade = place.w;
    vTint = tint;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position + place.xyz, 1.0);
  }
`;

const fragmentShader = `
  uniform float speed;
  varying vec2 vUv;
  varying float vShade;
  varying vec4 vTint;

  void main() {
    vec2 position = abs(-1.0 + 2.0 * vUv);
    float edging = abs((pow(position.y, 5.0) + pow(position.x, 5.0)) / 2.0);
    float perc = (0.2 * pow(speed + 1.0, 2.0) + edging * 0.8) * vShade;
    gl_FragColor = vec4(vTint.rgb * perc + vTint.a, 1.0);
  }
`;

type Rgb = readonly [number, number, number];

interface Box {
  slow: Rgb;
  fast: Rgb;
  baseX: number;
  y: number;
  z: number;
  driftX: number;
  driftTargetX: number;
}

const SIZE = { width: 92, height: 28, depth: 142 };
const GAP = 20;
const PLANE_OFFSET = 230;
const SPEED_NORMAL = 4;
const SPEED_FAST = 34;
const FOV = 92;
// The tunnel is only so wide. Flatter boxes than this zoom in rather than show black sides.
const WIDEST_ASPECT = 2.2;

const setupRacing: ThreeSetup<RacingOptions> = ({ host, renderer, options }) => {
  const { rows, cols } = options();
  let isPointerDown = false;
  const mouse = { x: 0, y: 0 };
  const camPos = { x: 0, y: 0, z: 520 };
  let speed = SPEED_NORMAL;

  const allDepth = rows * (SIZE.depth + GAP);
  const allWidth = cols * (SIZE.width + GAP);
  const boxes: Box[] = [];

  for (let z = 0; z < rows; z += 1) {
    for (let x = 0; x < cols; x += 1) {
      for (const side of [-1, 1]) {
        if (Math.random() < 0.38) continue;
        boxes.push({
          slow: [rand(0, 0.2), rand(0.5, 0.9), rand(0.3, 0.7)],
          fast: [rand(0.9, 1), rand(0.1, 0.7), rand(0.2, 0.5)],
          baseX: (x - cols / 2) * (SIZE.width + GAP),
          y: side * PLANE_OFFSET,
          z: -z * (SIZE.depth + GAP) - rand(0, 90),
          driftX: 0,
          driftTargetX: 0,
        });
      }
    }
  }

  // Every box in one instanced draw call: position + brightness, colour + flash.
  const place = new InstancedBufferAttribute(new Float32Array(boxes.length * 4), 4);
  const tint = new InstancedBufferAttribute(new Float32Array(boxes.length * 4), 4);
  place.setUsage(DynamicDrawUsage);
  tint.setUsage(DynamicDrawUsage);
  boxes.forEach((box, i) => {
    tint.array.set(box.slow, i * 4);
  });

  const shape = new BoxGeometry(SIZE.width, SIZE.height, SIZE.depth);
  const geometry = new InstancedBufferGeometry();
  geometry.setIndex(shape.index);
  geometry.setAttribute("position", shape.getAttribute("position"));
  geometry.setAttribute("uv", shape.getAttribute("uv"));
  geometry.setAttribute("place", place);
  geometry.setAttribute("tint", tint);
  geometry.instanceCount = boxes.length;

  const uniforms = { speed: { value: 0 } };
  const material = new ShaderMaterial({ uniforms, vertexShader, fragmentShader });
  const tunnel = new Mesh(geometry, material);
  // Three only knows the bounds of a single box, not where the instances are.
  tunnel.frustumCulled = false;

  const scene = new Scene();
  scene.add(tunnel);
  const camera = new PerspectiveCamera(FOV, 1, 1, 9000);
  renderer.setClearColor(0x000000, 1);

  const onPointerDown = () => {
    if (options().interactive) isPointerDown = true;
  };
  const onPointerUp = () => {
    isPointerDown = false;
  };
  const onPointerMove = (event: PointerEvent) => {
    if (!options().interactive) return;
    const offset = pointerOffset(event, host);
    mouse.x = offset.x;
    mouse.y = -offset.y;
  };
  const onPointerLeave = () => {
    isPointerDown = false;
    mouse.x = 0;
    mouse.y = 0;
  };

  const events = new AbortController();
  host.addEventListener("pointerdown", onPointerDown, { signal: events.signal });
  host.addEventListener("pointerup", onPointerUp, { signal: events.signal });
  host.addEventListener("pointercancel", onPointerLeave, { signal: events.signal });
  host.addEventListener("pointerleave", onPointerLeave, { signal: events.signal });
  host.addEventListener("pointermove", onPointerMove, { signal: events.signal });

  const step = () => {
    speed += ((isPointerDown ? SPEED_FAST : SPEED_NORMAL) - speed) * 0.05;
    const currentSpeed = (speed - SPEED_NORMAL) / (SPEED_FAST - SPEED_NORMAL);
    uniforms.speed.value = currentSpeed;
    const places = place.array;
    const tints = tint.array;

    boxes.forEach((box, i) => {
      const at = i * 4;
      box.z += speed;
      if (box.z > 420) {
        box.z -= allDepth + rand(0, 140);
        box.driftTargetX = 0;
      }

      if (Math.random() > 0.995) {
        box.driftTargetX = rand(-1.2, 1.2) * (SIZE.width + GAP);
      }

      box.driftX += (box.driftTargetX - box.driftX) * 0.08;
      const x = box.baseX + box.driftX;
      const distanceZ = clamp(1 - Math.abs(box.z) / allDepth, 0.05, 1.2);
      const distanceX = clamp(1 - Math.abs(x) / (allWidth / 2), 0.12, 1);
      places[at] = x;
      places[at + 1] = box.y;
      places[at + 2] = box.z;
      places[at + 3] = distanceZ * distanceX;

      const color = isPointerDown ? box.fast : box.slow;
      for (let c = 0; c < 3; c += 1) {
        tints[at + c]! += (color[c]! - tints[at + c]!) * 0.1;
      }
      if (Math.random() > 0.9995 - currentSpeed * 0.005) tints[at + 3] = 1;
      tints[at + 3]! -= (tints[at + 3]! * 0.1) / (currentSpeed + 1);
    });
    place.needsUpdate = true;
    tint.needsUpdate = true;

    camPos.x += (mouse.x * 360 - camPos.x) * 0.025;
    camPos.y += (mouse.y * 140 - camPos.y) * 0.05;
    camera.position.set(camPos.x, camPos.y, camPos.z);
    camera.rotation.y = camPos.x / -1100;
    camera.rotation.x = camPos.y / 1200;
    camera.rotation.z = (camPos.x - mouse.x * 360) / 2200;
  };

  return {
    step,
    render: () => renderer.render(scene, camera),
    resize: (width, height) => {
      const aspect = width / height;
      const halfFov = Math.tan(MathUtils.degToRad(FOV / 2)) * Math.min(1, WIDEST_ASPECT / aspect);
      camera.aspect = aspect;
      camera.fov = MathUtils.radToDeg(Math.atan(halfFov)) * 2;
      camera.updateProjectionMatrix();
    },
    dispose: () => {
      events.abort();
      disposeObject3D(scene);
      shape.dispose();
    },
  };
};

/** A Three.js tunnel of glowing boxes. Drag to steer, hold to speed up. */
export function RacingLines({
  rows = 14,
  cols = 16,
  interactive = true,
  ...rest
}: RacingLinesProps) {
  const options: RacingOptions = {
    rows: toInt(rows, 14, 2, 40),
    cols: toInt(cols, 16, 2, 40),
    interactive: Boolean(interactive),
  };

  return (
    <ThreeHost
      {...rest}
      setup={setupRacing}
      resetKey={`${options.rows}x${options.cols}`}
      options={options}
      followsPointer={options.interactive}
      defaultHeight={360}
      surfaceClassName="mxac-racing-lines"
      label="Three.js racing lines tunnel"
    />
  );
}
