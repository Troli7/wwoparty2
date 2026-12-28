import * as T from "three";
import {
  group,
  mesh,
  box,
  batchRigid,
  scene,
  renderer,
  type Match,
} from "./world";
import { springs, tokenAt } from "./rules";
import { fighter } from "./fighter";
import { trailSystem } from "./flair";
import { hazeLamp, sign } from "./festivalArt";
const port = group(scene),
  timber = group(port);
const orb = mesh(port, new T.IcosahedronGeometry(0.5, 1), 0xffead0);
const coin = group(port);
mesh(coin, new T.CylinderGeometry(0.44, 0.44, 0.12, 12), 0xffb122).rotation.x =
  1.57;
for (const k of [-1, 1])
  box(coin, 0xffe189, 0, 0, 0.074 * k, 0.35, 0.35, 0.035).rotation.z = 0.785;
hazeLamp(coin, 0, 0.1, 0, 0xffb612, 3);
for (const k of [-1, 1]) {
  for (const i of [-1, 1]) {
    box(timber, 0x522f1b, k * 9.42, 1.3, i * 2.12, 0.19, 2.6, 0.19);
    box(timber, 0x815b36, k * 9.97, 0.09, i * 2.12, 1.28, 0.19, 0.19);
    for (let j = 0; j <= 4; j++)
      box(
        timber,
        k > 0 ? 0xc44029 : 0x2896c1,
        k * 9.42,
        0.3 + j * 0.48,
        i * 2.12,
        0.21,
        0.23,
        0.21,
      );
  }
  box(timber, 0xc3b194, k * 9.42, 2.6, 0, 0.2, 0.2, 4.4);
  for (let i = -6; i <= 6; i++)
    box(
      timber,
      0x8c7859,
      k * 10.08,
      1.3,
      i * 0.33,
      0.039,
      2.85,
      0.039,
    ).rotation.z = k * 0.45;
  for (let i = 0; i < 5; i++)
    box(
      timber,
      0x8c7859,
      k * (10.65 - i * 0.26),
      i * 0.56,
      0,
      0.051,
      0.041,
      4.15,
    );
  const cabin = group(timber, k * 4.85, 0, -10.65);
  box(cabin, 0x543a2b, 0, 1.44, 0, 4.3, 2.88, 2.85);
  for (let j = -1; j <= 1; j++) {
    box(cabin, 0x281f26, j * 1.25, 1.32, 1.5, 1.07, 1.76, 0.18);
    box(cabin, 0xffb85a, j * 1.25, 1.54, 1.61, 0.76, 1.02, 0.08);
    box(cabin, 0x583625, j * 1.25, 1.54, 1.68, 0.068, 1.04, 0.08);
    box(cabin, 0x583625, j * 1.25, 1.54, 1.68, 0.79, 0.068, 0.08);
  }
  for (const s of [-1, 1])
    box(cabin, 0x343448, s * 1.16, 3.37, 0, 2.8, 0.26, 3.53).rotation.z =
      -s * 0.39;
  box(cabin, 0x34251e, 1.43, 3.77, -0.4, 0.51, 1.8, 0.56);
  hazeLamp(port, k * 4.85, 2.12, -8.57, 0xff9933, 6);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    box(
      timber,
      0xb88955,
      2.23 * Math.sin(a),
      0.024,
      2.23 * Math.cos(a),
      1.08,
      0.038,
      0.045,
    ).rotation.y = a;
  }
}
for (let j = -7; j <= 7; j++)
  box(timber, 0xceb98b, 0, 0.03, j * 0.6, 0.082, 0.022, 0.38);
for (const [x, z] of springs) {
  mesh(
    timber,
    new T.CylinderGeometry(1.09, 1.14, 0.18, 12),
    0x333943,
    x,
    0.045,
    z,
  );
  const ring = mesh(
    port,
    new T.TorusGeometry(0.92, 0.058, 5, 24),
    0x40fce0,
    x,
    0.166,
    z,
  );
  ring.rotation.x = 1.57;
  ring.material.emissive.setHex(0x24cfb4);
  for (const i of [-1, 1])
    box(timber, 0x59ffcd, x + i * 0.22, 0.15, z, 0.14, 0.08, 0.72).rotation.y =
      -i * Math.sign(z) * 0.67;
}
batchRigid(timber);
sign(port, "ZATOKA", 0, 2.66, -10.5, 4.8);
for (const i of [-1, 1])
  box(port, 0x593b2a, i * 2.1, 1.27, -10.6, 0.19, 2.55, 0.18);
const spin = mesh(orb, new T.TorusGeometry(0.48, 0.044, 6, 16), 0x3c2a20);
mesh(orb, new T.TorusGeometry(0.48, 0.044, 6, 16), 0x3c2a20).rotation.y = 1.57;
export function harbour(m: Match | undefined, dt: number, t: number) {
  port.visible = !!m?.hub;
  if (!m?.hub) return;
  const b = m.hub.ball;
  orb.position.lerp(b, 1 - Math.exp(-dt * 30));
  spin.rotation.x = t * 3;
  orb.rotation.z = -b.x * 1.8;
  orb.rotation.x = b.z * 1.8;
  const a = tokenAt(m.hub.token);
  coin.position.set(a.x, 0.92 + 0.15 * Math.sin(t * 3.5), a.z);
  coin.rotation.y = t * 2.45;
}
const room = new T.Scene(),
  lens = new T.PerspectiveCamera(33, 1, 0.1, 12);
room.background = new T.Color(0x162332);
const warm = new T.DirectionalLight(0xffe0b0, 2.6);
warm.position.set(-2, 3, 4);
room.add(warm, new T.HemisphereLight(0xd2e6ff, 0xd7b692, 1.53));
const mannequins = new Map<number, ReturnType<typeof fighter>>();
const windowBox = document.querySelector<HTMLElement>("#turntable")!;
const showcase = trailSystem(room, 260);
let previewMode: "run" | "win" = "run",
  previewClock = 0,
  previewLocked = 0;
/** Force the wardrobe mannequin to show the running trail or the victory pose for a moment. */
export function preview(mode: "run" | "win") {
  previewMode = mode;
  previewClock = 0;
  previewLocked = 4.5;
}
export function wardrobe(id: number, look: number[], dt: number, t: number) {
  if (!windowBox.offsetWidth) return;
  if (!mannequins.has(id)) {
    const m = fighter(id);
    room.add(m.root);
    scene.remove(m.marker);
    m.root.rotation.order = "YXZ";
    mannequins.set(id, m);
  }
  for (const [index, avatar] of mannequins) avatar.root.visible = index === id;
  const avatar = mannequins.get(id)!;
  avatar.wear(look[0], look[1], look[2], look[3], look[6] ?? 0);
  previewClock += dt;
  previewLocked = Math.max(0, previewLocked - dt);
  if (!previewLocked && previewClock > (previewMode === "run" ? 4 : 3.6)) {
    previewMode = previewMode === "run" ? "win" : "run";
    previewClock = 0;
  }
  avatar.root.position.set(0, 0, 0);
  if (previewMode === "run") {
    const yaw = t * 0.89;
    avatar.root.rotation.y = yaw;
    avatar.animate(dt, (look[4] ?? 0) > 0 ? 4.6 : 0, false, 0, 0, 0);
    // Treadmill: particles stream backwards as if the mannequin were running forward.
    const fx = Math.sin(yaw),
      fz = Math.cos(yaw);
    showcase.run(id, look[4] ?? 0, -fx * 0.1, -0.6, -fz * 0.1, fx * 4.5, fz * 4.5, dt, 0.9);
  } else {
    avatar.root.rotation.y = 0.35 * Math.sin(t * 0.7);
    avatar.animate(dt, 0, false, 0, 0, 0);
    avatar.root.position.y = avatar.celebrate(look[5] ?? 0, previewClock) * 0.85;
    showcase.aura(100 + id, look[4] ?? 0, 0, -0.55, 0, dt, t);
  }
  const r = windowBox.getBoundingClientRect();
  showcase.update(dt, t, r.height * renderer.getPixelRatio());
  lens.aspect = r.width / r.height;
  lens.position.set(0, 0.68, 4.43);
  lens.lookAt(0, 0.46, 0);
  lens.updateProjectionMatrix();
  renderer.autoClear = false;
  renderer.setScissorTest(true);
  renderer.setScissor(r.left, innerHeight - r.bottom, r.width, r.height);
  renderer.setViewport(r.left, innerHeight - r.bottom, r.width, r.height);
  renderer.clearDepth();
  renderer.render(room, lens);
  renderer.setScissorTest(false);
  renderer.setViewport(0, 0, innerWidth, innerHeight);
  renderer.autoClear = true;
}
