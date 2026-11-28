import {
  BoxGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshLambertMaterial,
  TorusGeometry,
} from "three";
import { rand } from "../core/utils";

export interface ManePart {
  mesh: Mesh;
  amp: number;
  zOffset: number;
  periodOffset: number;
}

export interface LionModel {
  root: Group;
  fan: Group;
  propeller: Group;
  head: Group;
  mane: Group;
  maneParts: ManePart[];
  mustaches: Mesh[];
  leftEar: Mesh;
  rightEar: Mesh;
  leftEye: Mesh;
  rightEye: Mesh;
  leftIris: Mesh;
  rightIris: Mesh;
  leftKnee: Mesh;
  rightKnee: Mesh;
  mouth: Mesh;
  smile: Mesh;
  lips: Mesh;
}

/** Builds the low-poly lion and fan. Geometry is in scene units, centred on the origin. */
export function createLionModel(): LionModel {
  const material = (color: number) =>
    new MeshLambertMaterial({ color, flatShading: true });
  const yellow = material(0xfdd276);
  const red = material(0xad3525);
  const orange = material(0xe55d2b);
  const white = material(0xffffff);
  const purple = material(0x451954);
  const grey = material(0x653f4c);
  const black = material(0x302925);

  const root = new Group();
  const head = new Group();
  const mane = new Group();
  const maneParts: ManePart[] = [];
  const mustaches: Mesh[] = [];

  const body = new Mesh(
    new CylinderGeometry(30, 80, 140, 4),
    yellow,
  );
  body.position.set(0, -30, -60);
  body.castShadow = true;
  body.receiveShadow = true;
  root.add(body);

  const kneeGeom = new BoxGeometry(25, 80, 80);
  kneeGeom.translate(0, 50, 0);
  const leftKnee = new Mesh(kneeGeom, yellow);
  leftKnee.position.set(65, -110, -20);
  leftKnee.rotation.z = -0.3;
  const rightKnee = leftKnee.clone();
  rightKnee.position.x = -65;
  rightKnee.rotation.z = 0.3;

  const footGeom = new BoxGeometry(40, 20, 20);
  const backLeftFoot = new Mesh(footGeom, yellow);
  backLeftFoot.position.set(75, -90, 30);
  const backRightFoot = backLeftFoot.clone();
  backRightFoot.position.x = -75;
  const frontLeftFoot = new Mesh(footGeom, yellow);
  frontLeftFoot.position.set(22, -90, 40);
  const frontRightFoot = frontLeftFoot.clone();
  frontRightFoot.position.x = -22;
  root.add(
    leftKnee,
    rightKnee,
    backLeftFoot,
    backRightFoot,
    frontLeftFoot,
    frontRightFoot,
  );

  const maneGeom = new BoxGeometry(40, 40, 15);
  for (let row = 0; row < 4; row += 1) {
    for (let col = 0; col < 4; col += 1) {
      const mesh = new Mesh(maneGeom, red);
      mesh.position.set(col * 40 - 60, row * 40 - 60, 0);
      mesh.castShadow = true;

      const edge = col === 0 || col === 3 || row === 0 || row === 3;
      const corner = (col === 0 || col === 3) && (row === 0 || row === 3);
      const amp = corner ? -12 : edge ? rand(4, 12) : rand(0, 4);
      maneParts.push({
        mesh,
        amp,
        zOffset: 0,
        periodOffset: rand(0, Math.PI * 2),
      });
      mane.add(mesh);
    }
  }
  mane.position.set(0, -10, 80);
  head.add(mane);

  const face = new Mesh(new BoxGeometry(80, 80, 80), yellow);
  face.position.z = 135;
  face.castShadow = true;
  head.add(face);

  const spotGeom = new BoxGeometry(4, 4, 4);
  [
    [-39, 25, 140],
    [-39, 5, 150],
    [-39, -15, 160],
    [39, 25, 140],
    [39, 5, 150],
    [39, -15, 160],
  ].forEach((position) => {
    const spot = new Mesh(spotGeom, red);
    spot.position.set(position[0]!, position[1]!, position[2]!);
    head.add(spot);
  });

  const eyeGeom = new BoxGeometry(5, 30, 30);
  const leftEye = new Mesh(eyeGeom, white);
  leftEye.position.set(40, 25, 120);
  const rightEye = leftEye.clone();
  rightEye.position.x = -40;
  head.add(leftEye, rightEye);

  const irisGeom = new BoxGeometry(4, 10, 10);
  const leftIris = new Mesh(irisGeom, purple);
  leftIris.position.set(42, 25, 120);
  const rightIris = leftIris.clone();
  rightIris.position.x = -42;
  head.add(leftIris, rightIris);

  const nose = new Mesh(new BoxGeometry(40, 40, 20), grey);
  nose.position.set(0, 25, 170);
  head.add(nose);

  const mouth = new Mesh(new BoxGeometry(20, 20, 10), black);
  mouth.position.set(0, -30, 171);
  mouth.scale.set(0.5, 0.5, 1);
  head.add(mouth);

  const smile = new Mesh(
    new TorusGeometry(12, 4, 4, 16, Math.PI),
    black,
  );
  smile.position.set(0, -15, 173);
  smile.rotation.z = -Math.PI;
  head.add(smile);

  const lips = new Mesh(new BoxGeometry(40, 15, 20), orange);
  lips.position.set(0, -45, 165);
  head.add(lips);

  const earGeom = new BoxGeometry(20, 20, 20);
  const leftEar = new Mesh(earGeom, yellow);
  leftEar.position.set(50, 50, 105);
  const rightEar = leftEar.clone();
  rightEar.position.x = -50;
  head.add(leftEar, rightEar);

  const mustacheGeom = new BoxGeometry(30, 2, 1);
  mustacheGeom.translate(15, 0, 0);
  [
    { x: 30, y: -5, z: 175, rot: 0 },
    { x: 35, y: -12, z: 175, rot: Math.PI / 8 },
    { x: 35, y: 2, z: 175, rot: -Math.PI / 8 },
    { x: -30, y: -5, z: 175, rot: Math.PI },
    { x: -35, y: -12, z: 175, rot: Math.PI - Math.PI / 8 },
    { x: -35, y: 2, z: 175, rot: Math.PI + Math.PI / 8 },
  ].forEach((data) => {
    const mustache = new Mesh(mustacheGeom, grey);
    mustache.position.set(data.x, data.y, data.z);
    mustache.rotation.z = data.rot;
    mustache.userData.baseRotationZ = data.rot;
    mustaches.push(mustache);
    head.add(mustache);
  });

  head.position.y = 60;
  root.add(head);

  const fan = new Group();
  fan.position.z = 350;
  const core = new Mesh(new BoxGeometry(10, 10, 20), grey);
  const sphere = new Mesh(new BoxGeometry(10, 10, 3), yellow);
  sphere.position.z = 15;
  const propeller = new Group();
  const bladeGeom = new BoxGeometry(10, 30, 2);
  bladeGeom.translate(0, 25, 0);
  for (let i = 0; i < 4; i += 1) {
    const blade = new Mesh(bladeGeom, i % 2 ? red : grey);
    blade.rotation.z = (i / 4) * Math.PI * 2;
    propeller.add(blade);
  }
  fan.add(core, propeller, sphere);

  root.traverse((object) => {
    if ((object as Mesh).isMesh) {
      object.castShadow = true;
      object.receiveShadow = true;
    }
  });

  return {
    root,
    fan,
    propeller,
    head,
    mane,
    maneParts,
    mustaches,
    leftEar,
    rightEar,
    leftEye,
    rightEye,
    leftIris,
    rightIris,
    leftKnee,
    rightKnee,
    mouth,
    smile,
    lips,
  };
}
