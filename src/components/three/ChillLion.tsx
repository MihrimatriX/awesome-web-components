"use client";

import { forwardRef } from "react";
import {
  CircleGeometry,
  DirectionalLight,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  Vector3,
} from "three";
import { ThreeHost, disposeObject3D, type ThreeSetup } from "../core/ThreeHost";
import type { CanvasEffectProps, InteractiveProps } from "../core/types";
import { clamp, mapRange, pointerPosition } from "../core/utils";
import { createLionModel } from "./lionModel";

export interface ChillLionInstructions {
  title: string;
  subtitle?: string;
}

export interface ChillLionProps extends CanvasEffectProps, InteractiveProps {
  /** Show the hint under the lion. @default true */
  showInstructions?: boolean;
  /** Replace the English hint, e.g. for a Turkish page. */
  instructions?: ChillLionInstructions;
}

interface LionOptions {
  interactive: boolean;
}

const DEFAULT_INSTRUCTIONS: ChillLionInstructions = {
  title: "Press and drag to make wind",
  subtitle: "the lion will surely appreciate",
};

const FAN_TARGET = new Vector3(0, 80, 60);
const CAMERA_DISTANCE = 680;
// Horizontal room the lion and the fan need; narrower boxes pull the camera back.
const DESIGN_ASPECT = 1.25;

const setupLion: ThreeSetup<LionOptions> = ({
  host,
  renderer,
  options,
  onResize,
  loop,
}) => {
  let blowing = false;
  let windTime = 0;
  // Fan rests to the right of the lion, facing it, until the pointer takes over.
  const restPointer = { x: 130, y: 10 };
  const mouse = { ...restPointer };
  let fanSpeed = 0;
  let fanAcc = 0;

  const scene = new Scene();
  const camera = new PerspectiveCamera(60, 1, 1, 4000);
  camera.position.set(0, 0, CAMERA_DISTANCE);
  camera.lookAt(0, 0, 0);

  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true;

  const hemi = new HemisphereLight(0xffffff, 0xffffff, 0.5);
  const shadow = new DirectionalLight(0xffffff, 0.85);
  shadow.position.set(200, 230, 220);
  shadow.castShadow = true;
  shadow.shadow.camera.left = -400;
  shadow.shadow.camera.right = 400;
  shadow.shadow.camera.top = 400;
  shadow.shadow.camera.bottom = -400;
  const back = new DirectionalLight(0xffffff, 0.35);
  back.position.set(-120, 170, 80);
  scene.add(hemi, shadow, back);

  const floor = new Mesh(
    new PlaneGeometry(1000, 500),
    new MeshBasicMaterial({ color: 0xebe5e7 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -100;
  floor.receiveShadow = true;
  scene.add(floor);

  const lionShadow = new Mesh(
    new CircleGeometry(1, 48),
    new MeshBasicMaterial({
      color: 0xaaa2a7,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    }),
  );
  lionShadow.position.set(-12, -101, 22);
  lionShadow.scale.set(108, 20, 1);
  scene.add(lionShadow);

  const lion = createLionModel();
  scene.add(lion.root, lion.fan);

  onResize((width, height) => {
    const aspect = width / height;
    camera.aspect = aspect;
    // Portrait boxes (phones) would crop the fan; back the camera off instead.
    camera.position.z = CAMERA_DISTANCE * Math.max(1, DESIGN_ASPECT / aspect);
    camera.updateProjectionMatrix();
  });

  const updatePointer = (event: PointerEvent) => {
    if (!options().interactive) return;
    const pos = pointerPosition(event, host);
    const rect = host.getBoundingClientRect();
    mouse.x = mapRange(pos.x, 0, Math.max(1, rect.width), -200, 200);
    mouse.y = mapRange(pos.y, 0, Math.max(1, rect.height), -200, 200);
  };
  const onPointerDown = (event: PointerEvent) => {
    if (!options().interactive) return;
    blowing = true;
    updatePointer(event);
  };
  const onPointerUp = () => {
    blowing = false;
  };
  const onPointerLeave = () => {
    blowing = false;
    Object.assign(mouse, restPointer);
  };

  host.addEventListener("pointermove", updatePointer);
  host.addEventListener("pointerdown", onPointerDown);
  host.addEventListener("pointerup", onPointerUp);
  host.addEventListener("pointercancel", onPointerLeave);
  host.addEventListener("pointerleave", onPointerLeave);

  const step = () => {
      lion.fan.lookAt(FAN_TARGET);
      lion.fan.position.x +=
        (mapRange(mouse.x, -200, 200, -250, 250) - lion.fan.position.x) / 10;
      lion.fan.position.y +=
        (mapRange(mouse.y, -200, 200, 250, -250) - lion.fan.position.y) / 10;

      if (blowing && fanSpeed < 0.65) {
        fanAcc += 0.0015;
        fanSpeed += fanAcc;
      } else if (!blowing) {
        fanAcc = 0;
        fanSpeed *= 0.98;
      }
      lion.propeller.rotation.z += fanSpeed;

      const lookY = mapRange(mouse.x, -200, 200, -Math.PI / 4, Math.PI / 4);
      const lookX = mapRange(mouse.y, -200, 200, -Math.PI / 4, Math.PI / 4);
      const coolY = mapRange(mouse.x, -200, 200, Math.PI / 4, -Math.PI / 4);
      const coolX = mapRange(mouse.y, -200, 200, Math.PI / 4, -Math.PI / 4);
      const targetRotY = blowing ? coolY : lookY;
      const targetRotX = blowing ? coolX : lookX;
      const targetHeadZ = blowing ? 100 : 0;
      const targetHeadX = mapRange(
        mouse.x,
        -200,
        200,
        blowing ? -70 : 70,
        blowing ? 70 : -70,
      );
      const targetHeadY = mapRange(
        mouse.y,
        -200,
        200,
        blowing ? 100 : 20,
        blowing ? 20 : 100,
      );

      lion.head.rotation.y += (targetRotY - lion.head.rotation.y) / 10;
      lion.head.rotation.x += (targetRotX - lion.head.rotation.x) / 10;
      lion.head.position.z += (targetHeadZ - lion.head.position.z) / 12;
      lion.head.position.x += (targetHeadX - lion.head.position.x) / 12;
      lion.head.position.y += (targetHeadY - lion.head.position.y) / 12;

      const eyeScale = blowing ? 0.1 : 1;
      lion.leftEye.scale.y += (eyeScale - lion.leftEye.scale.y) / 14;
      lion.rightEye.scale.y = lion.leftEye.scale.y;
      lion.leftIris.scale.y +=
        ((blowing ? 0.1 : 1) - lion.leftIris.scale.y) / 14;
      lion.rightIris.scale.y = lion.leftIris.scale.y;
      lion.leftIris.scale.z += ((blowing ? 3 : 1) - lion.leftIris.scale.z) / 14;
      lion.rightIris.scale.z = lion.leftIris.scale.z;
      lion.leftIris.position.y +=
        ((blowing ? 20 : mapRange(mouse.y, -200, 200, 35, 15)) -
          lion.leftIris.position.y) /
        12;
      lion.rightIris.position.y = lion.leftIris.position.y;
      lion.leftIris.position.z +=
        ((blowing ? 120 : mapRange(mouse.x, -200, 200, 130, 110)) -
          lion.leftIris.position.z) /
        12;
      lion.rightIris.position.z +=
        ((blowing ? 120 : mapRange(mouse.x, -200, 200, 110, 130)) -
          lion.rightIris.position.z) /
        12;

      const kneeTarget = mapRange(
        mouse.x,
        -200,
        200,
        blowing ? 0.3 : -0.3,
        blowing ? -0.3 : 0.3,
      );
      lion.leftKnee.rotation.z += (kneeTarget - lion.leftKnee.rotation.z) / 12;
      lion.rightKnee.rotation.z +=
        (-kneeTarget - lion.rightKnee.rotation.z) / 12;

      const mouthX = blowing ? mapRange(mouse.x, -200, 200, -15, 15) : 0;
      const mouthY = blowing ? mapRange(mouse.y, -200, 200, -45, -40) : -30;
      const smileY = blowing ? mapRange(mouse.y, -200, 200, -20, -8) : -15;
      const smileRot = blowing
        ? mapRange(mouse.x, -200, 200, -Math.PI - 0.3, -Math.PI + 0.3)
        : -Math.PI;
      lion.mouth.position.x += (mouthX - lion.mouth.position.x) / 12;
      lion.mouth.position.y += (mouthY - lion.mouth.position.y) / 12;
      lion.mouth.position.z +=
        ((blowing ? 168 : 171) - lion.mouth.position.z) / 12;
      lion.smile.position.x += (mouthX - lion.smile.position.x) / 12;
      lion.smile.position.y += (smileY - lion.smile.position.y) / 12;
      lion.smile.position.z +=
        ((blowing ? 176 : 173) - lion.smile.position.z) / 12;
      lion.smile.rotation.z += (smileRot - lion.smile.rotation.z) / 12;
      lion.lips.position.x += (mouthX - lion.lips.position.x) / 12;
      lion.lips.position.y +=
        ((blowing ? -42 : -45) - lion.lips.position.y) / 12;

      if (blowing) {
        const dt = clamp(
          20000 / (mouse.x * mouse.x + mouse.y * mouse.y + 6000),
          0.55,
          1.2,
        );
        windTime += dt;
        lion.mane.rotation.y = -0.75 * lion.head.rotation.y;
        lion.mane.rotation.x = -0.75 * lion.head.rotation.x;

        lion.maneParts.forEach((part) => {
          part.mesh.position.z =
            part.zOffset +
            Math.cos(windTime + part.periodOffset) * part.amp * dt * 1.6;
        });

        lion.leftEar.rotation.x = (Math.cos(windTime) * Math.PI * dt) / 16;
        lion.rightEar.rotation.x = (-Math.cos(windTime) * Math.PI * dt) / 16;
        lion.mustaches.forEach((mustache, index) => {
          const amp = index < 3 ? -Math.PI / 8 : Math.PI / 8;
          mustache.rotation.y = amp + Math.cos(windTime + index) * dt * amp;
          mustache.rotation.z =
            mustache.userData.baseRotationZ + Math.cos(windTime + index) * 0.06;
        });
      } else {
        lion.mane.rotation.y += (0 - lion.mane.rotation.y) / 12;
        lion.mane.rotation.x += (0 - lion.mane.rotation.x) / 12;
        lion.maneParts.forEach((part) => {
          part.mesh.position.z += (part.zOffset - part.mesh.position.z) / 12;
        });
        lion.mustaches.forEach((mustache) => {
          mustache.rotation.y += (0 - mustache.rotation.y) / 12;
          mustache.rotation.z +=
            (mustache.userData.baseRotationZ - mustache.rotation.z) / 12;
        });
        lion.leftEar.rotation.x += (0 - lion.leftEar.rotation.x) / 12;
        lion.rightEar.rotation.x += (0 - lion.rightEar.rotation.x) / 12;
      }
  };

  const stop = loop(step, () => renderer.render(scene, camera));

  return () => {
    stop();
    host.removeEventListener("pointermove", updatePointer);
    host.removeEventListener("pointerdown", onPointerDown);
    host.removeEventListener("pointerup", onPointerUp);
    host.removeEventListener("pointercancel", onPointerLeave);
    host.removeEventListener("pointerleave", onPointerLeave);
    disposeObject3D(scene);
  };
};

const RENDERER_OPTIONS = { alpha: true, antialias: true };

/** A low-poly Three.js lion that enjoys the breeze from a fan you steer. */
export const ChillLion = forwardRef<HTMLDivElement, ChillLionProps>(
  function ChillLion(
    { showInstructions = true, instructions, interactive = true, ...rest },
    ref,
  ) {
    const text = instructions ?? DEFAULT_INSTRUCTIONS;

    return (
      <ThreeHost
        {...rest}
        ref={ref}
        setup={setupLion}
        options={{ interactive: Boolean(interactive) }}
        rendererOptions={RENDERER_OPTIONS}
        defaultHeight={360}
        surfaceClassName="aw-chill-lion"
        label="Interactive Three.js lion and fan"
      >
        {showInstructions ? (
          <div
            className="aw-chill-instructions"
            lang={instructions ? undefined : "en"}
            aria-hidden="true"
          >
            {text.title}
            {text.subtitle ? (
              <span className="aw-chill-light">{text.subtitle}</span>
            ) : null}
          </div>
        ) : null}
      </ThreeHost>
    );
  },
);

