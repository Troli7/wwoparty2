import { maxPlayers } from "./capacity";
import {supperStage} from "./supperArt";
import { isFpp } from "./fpp";
import { fppStage } from "./fppArt";
import { scenery } from "./scenery";
import { festivalStage } from "./festivalArt";
import { isFest } from "./festival";
import { isChaos } from "./chaosGames";
import { chaosStage } from "./chaosArt";
import { isCoreTeamGame } from "./teamGames";
import { teamStage } from "./teamArt";
import { isGrand } from "./grandGames";
import { grandStage } from "./grandArt";
import { isParty } from "./partyGames";
import { partyStage } from "./partyArt";
import { isPartyTeam } from "./partyTeamGames";
import { partyTeamStage } from "./partyTeamArt";
import { isAction } from "./actionGames";
import { actionStage } from "./actionArt";
import { echoStage } from "./echoArt";
import { liarsStage } from "./liarsArt";
import { chairsStage } from "./chairsArt";
import { isTactics } from "./tacticsGames";
import { tacticsStage } from "./tacticsArt";
import { barriers as barrierLayout, getCrates } from "./events";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import carUrl from "./rally.glb?url";
import {
  batchRigid,
  scene,
  group,
  box,
  mesh,
  camera,
  sun,
  sky,
  type Match,
} from "./world";
import {
  isEvent,
  car,
  cars,
  crates,
  blocks,
  road,
  plank,
  flood,
  cavern,
  gap,
  mines,
  mineY,
  colors,
  type EventId,
} from "./events";
import { crypt, safe } from "./rules";
import type { arena } from "./arena";
type Cast = ReturnType<ReturnType<typeof arena>["snapshot"]>;
type Mode = EventId | "vault";
export type Frame = (
  m: Match,
  p: Cast,
  me: Cast[number],
  t: number,
  dt: number,
) => void;
const cache = new Map<Mode, { root: T.Group; draw: Frame }>();
let activeRoot: T.Group | undefined;
const carModel = new GLTFLoader().loadAsync(carUrl).then((g) => g.scene);
const tau = 2 * Math.PI;
const color = new T.Color(),
  fog = new T.Fog(0x171625, 24, 65);
const v = new T.Vector3(),
  obj = new T.Object3D();
export function view(
  x: number,
  y: number,
  z: number,
  tx: number,
  ty: number,
  tz: number,
  fov: number,
) {
  const dy = y - ty,
    dz = z - tz;
  if (dy >= 14 && Math.abs(x - tx) < 2 && dz > -2 && dz < dy * 0.56) {
    const dist = Math.hypot(dy, dz);
    const tilt = 0.54;
    y = ty + dist * Math.cos(tilt);
    z = tz + dist * Math.sin(tilt);
  }
  camera.position.set(x, y, z);
  camera.lookAt(tx, ty, tz);
  camera.fov = fov;
  camera.zoom = 1;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  sun.target.position.set(tx, ty, tz);
  sun.position.set(tx - 9, ty + 15, tz + 6);
}
export function skybox(hex: number, near: number, far: number, light: number) {
  scene.background = color.setHex(hex);
  scene.fog = fog;
  fog.color.copy(color);
  fog.near = near;
  fog.far = far;
  sky.color.setHex(0xc8dafa);
  sky.intensity = 1.04;
  sun.color.setHex(light);
  sun.intensity = 2.25;
}
export function frame(width: number, height: number, d: number) {
  return (
    (2 * Math.atan(Math.max(height, width / camera.aspect) / 2 / d) * 180) /
    Math.PI
  );
}
export function glow(
  o: T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>,
  value: number,
) {
  o.material.emissive.setHex(value);
  o.castShadow = false;
  return o;
}
export function neon(
  p: T.Group,
  c: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
) {
  return glow(box(p, c, x, y, z, w, h, d), c);
}
function pile(p: T.Group, x: number, y: number, z: number, w = 2, h = 2) {
  box(p, 0x865032, x, y, z, w, h, w);
  for (const i of [-1, 1]) {
    box(p, 0xb7804c, x + i * w * 0.42, y, z, 0.12, h, w + 0.05);
    box(p, 0x563721, x, y + i * h * 0.39, z, w + 0.04, 0.13, w + 0.06);
    box(p, 0xc3894e, x, y, z + i * w * 0.53, 0.13, h * 1.14, 0.08).rotation.z =
      0.76;
  }
}
export function instances(
  p: T.Group,
  n: number,
  geo: T.BufferGeometry = new T.BoxGeometry(),
) {
  const b = new T.InstancedMesh(
    geo,
    new T.MeshStandardMaterial({ flatShading: true }),
    n,
  );
  p.add(b);
  b.frustumCulled = false;
  b.receiveShadow = b.castShadow = true;
  b.instanceMatrix.setUsage(T.DynamicDrawUsage);
  b.count = 0;
  let index = 0;
  return {
    add(
      c: number,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      a = 0,
    ) {
      obj.position.set(x, y, z);
      obj.scale.set(w, h, d);
      obj.rotation.set(0, a, 0);
      obj.updateMatrix();
      b.setMatrixAt(index, obj.matrix);
      b.setColorAt(index++, colorTemp.setHex(c));
    },
    flush() {
      b.count = index;
      if (index > 0) {
        b.instanceMatrix.clearUpdateRanges();
        b.instanceMatrix.addUpdateRange(0, index * 16);
        b.instanceMatrix.needsUpdate = true;
        if (b.instanceColor) {
          b.instanceColor.clearUpdateRanges();
          b.instanceColor.addUpdateRange(0, index * 3);
          b.instanceColor.needsUpdate = true;
        }
      }
      index = 0;
    },
  };
}
const colorTemp = new T.Color();
function crateHall(root: T.Group, wide: number, z: number) {
  const g = group(root);
  box(g, 0x564738, 0, -0.27, 0, wide, 0.5, 34);
  box(g, 0x614539, 0, 9, -z, wide, 22, 0.55);
  for (let x = -wide / 2; x <= wide / 2; x += 4) {
    box(g, 0x342723, x, 8, -z + 0.35, 0.36, 20, 0.4);
    for (let j = 0; j < 4; j++)
      neon(g, 0xffb956, x + 1.9, 3.8 + j * 0.83, -z + 0.36, 3.29, 0.71, 0.06);
    for (let y = 2; y < 18; y += 5)
      box(g, 0x382d24, x + 2, y, -z + 0.5, 4, 0.28, 0.45);
    box(g, 0x2d2925, x, 8.4, 0, 0.4, 0.6, z * 2);
  }
  for (const s of [-1, 1]) {
    box(g, 0x5b4332, (s * wide) / 2, 6, 0, 0.4, 14, z * 2);
    for (let j = -z; j < z; j += 3) {
      box(g, 0x312822, s * (wide / 2 - 0.2), 4, j, 0.42, 8, 0.35);
      neon(g, 0xffc767, s * (wide / 2 - 0.5), 3.7, j, 0.26, 0.7, 0.25);
    }
  }
  for (let j = -z; j < z; j += 2)
    box(g, 0x332d2c, 0, 0.001, j, wide, 0.01, 0.038);
  for (let j = 0; j < 3; j++) {
    const l = new T.PointLight(0xff9a32, 55, 14);
    l.position.set((j - 1) * wide * 0.28, 4, -z + 2);
    root.add(l);
  }
  batchRigid(g);
  return g;
}
function build(mode: Mode, root: T.Group): Frame {
  if(mode==="supper")return supperStage(root);
  if (isFpp(mode)) return fppStage(mode,root);
  if (isFest(mode)) return festivalStage(mode, root);
  if (isChaos(mode)) return chaosStage(mode, root);
  if (isCoreTeamGame(mode)) return teamStage(mode, root);
  if (isGrand(mode)) return grandStage(mode, root);
  if (isParty(mode)) return partyStage(mode, root);
  if (isPartyTeam(mode)) return partyTeamStage(mode, root);
  if (isAction(mode)) return actionStage(mode, root);
  if (mode === "echo_hunt") return echoStage(root);
  if (mode === "liars_court") return liarsStage(root);
  if (mode === "death_chairs") return chairsStage(root);
  if (isTactics(mode)) return tacticsStage(mode, root);
  if (mode === "vault") {
    const tiles = Array.from({ length: 48 }, (_, i) => {
      const x = ((i % 8) - 3.5) * 2.2,
        z = (Math.floor(i / 8) - 2.5) * 2.2;
      const g = group(root, x, 0, z),
        tile = box(g, 0x704143, 0, -0.35, 0, 2.14, 0.7, 2.14);
      const gem = glow(
        mesh(g, new T.OctahedronGeometry(0.27), 0xffcf44, 0, 0.33),
        0xffa512,
      );
      return { x, z, g, tile, gem };
    });
    const hall = instances(root, 160);
    for (let j = -7; j <= 7; j++)
      for (const s of [-1, 1]) {
        hall.add(0x393246, j * 1.6, -2, s * 7.3, 1.56, 4.2, 1.2);
        hall.add(0x81604a, j * 1.6, 0.12, s * 7.3, 1.57, 0.14, 1.23);
        if (j % 2 === 0) hall.add(0x584656, s * 9.7, -1, j, 1.38, 4, 1.38);
      }
    hall.flush();
    for (const x of [-9.7, 9.7])
      for (const z of [-5, 0, 5]) {
        const lamp = new T.PointLight(0xff6423, 15, 7);
        lamp.position.set(x, 1, z);
        root.add(lamp);
        neon(root, 0xff9b27, x, 1, z, 0.4, 0.8, 0.4);
      }
    neon(root, 0x4b0d0b, 0, -5, 0, 28, 0.15, 22);
    return (m, p, me, t) => {
      skybox(0x221b2c, 25, 48, 0xffdec0);
      view(0, 21, 6, 0, 0, 0.55, frame(21, 17, 21));
      root.scale.set(m.shared.space, 1, m.shared.space);
      const c = crypt(t, m.seed);
      for (const a of tiles) {
        const ok = safe(a.x, a.z, c);
        a.gem.visible = ok;
        a.gem.rotation.y = t * 3;
        a.g.position.y = ok
          ? 0
          : c.drop
            ? -Math.min(5, c.fall * c.fall * 80)
            : c.remaining < 0.25
              ? 0.05 * Math.sin(t * 56 + a.x)
              : 0;
        a.tile.material.color.setHex(ok ? 0x30a99d : 0x864347);
        a.tile.material.emissive.setHex(ok ? 0x086754 : 0xff2000);
        a.tile.material.emissiveIntensity = ok
          ? 0.62
          : 0.08 + 0.52 * (1 - c.remaining) ** 4;
      }
    };
  }
  if (mode === "traffic") {
    const roadwork = instances(root, 720);
    roadwork.add(0x39383e, 0, -0.15, 0, 55, 0.3, 15);
    for (let i = -2; i <= 2; i++)
      for (let x = -21; x <= 21; x += 2.6)
        roadwork.add(
          i ? 0xd4cab0 : 0xffb931,
          x,
          0.01,
          i * 2.35,
          1.4,
          0.02,
          0.08,
        );
    for (const s of [-1, 1]) {
      for (let i = -12; i <= 12; i++) {
        roadwork.add(0x898581, i * 1.6, 0, s * 8.74, 1.57, 0.13, 2.9);
        roadwork.add(0xbab9ad, i * 1.6, 0.09, s * 7.36, 1.57, 0.18, 0.23);
        roadwork.add(0xe4b857, i * 1.6, 0.09, s * 9.53, 1.45, 0.04, 0.14);
      }
      for (let x = -16; x <= 16; x += 4) {
        roadwork.add(
          0x484953,
          x,
          s === 1 ? -0.7 : 2,
          s * 11,
          3.96,
          s === 1 ? 1.5 : 6,
          2,
        );
        if (s < 0) {
          for (let j = 0; j < 3; j++)
            roadwork.add(0xd3a16b, x, 1 + j * 1.53, -9.96, 2.9, 1.16, 0.11);
        }
      }
    }
    for (const k of [-1, 1]) {
      for (const x of [-10.2, -4.8, 4.8, 10.2]) {
        roadwork.add(0x282f32, x, 0.26, k * 9.15, 1.88, 0.5, 0.72);
        roadwork.add(0x38533b, x, 0.61, k * 9.15, 1.74, 0.44, 0.68);
      }
      for (const x of [-12, 0, 12]) {
        roadwork.add(0x262524, x, 1.68, k * 9.72, 0.13, 3.44, 0.13);
        roadwork.add(0x262524, x, 3.45, k * 8.92, 0.17, 0.13, 1.79);
        neon(root, 0xffdf8d, x, 3.35, k * 8, 0.61, 0.13, 0.4);
        const l = new T.PointLight(0xffbf65, 18, 8);
        l.position.set(x, 3.24, k * 8);
        root.add(l);
      }
    }
    for (const x of [-8, 8])
      for (let i = -12; i <= 12; i++)
        roadwork.add(0x77777b, x, 0.012, i * 0.57, 2.4, 0.015, 0.25);
    roadwork.flush();
    const fleet = cars.map(({ length }, i) => {
      const g = group(root),
        c = [0x963b2b, 0xb68128, 0x416174, 0x726658, 0x58613b][i % 5];
      box(g, c, 0, 0.48, 0, length, 0.55, 1.35);
      box(g, 0x211e21, length / 2, 0.32, 0, 0.07, 0.17, 1.38);
      box(g, 0x211e21, -length / 2, 0.32, 0, 0.07, 0.17, 1.38);
      box(g, 0x2c2524, length / 2, 0.52, 0, 0.09, 0.18, 0.51);
      if (length > 3) box(g, 0x6a726c, -0.87, 1.03, 0, 2.24, 1.48, 1.51);
      for (const s of [-1, 1]) {
        box(g, c, -0.15, 1, s * 0.61, 0.113, 0.51, 0.04);
        box(g, 0x1e1e22, 0.48, 0.97, s * 0.75, 0.165, 0.116, 0.19);
      }

      box(g, 0x212c35, -0.24, 0.94, 0, length * 0.55, 0.56, 1.18);
      box(g, c, -0.24, 1.23, 0, length * 0.56, 0.08, 1.23);
      for (const s of [-1, 1]) {
        neon(g, 0xffec9a, length / 2, 0.51, s * 0.46, 0.05, 0.22, 0.33);
        neon(g, 0xff3322, -length / 2, 0.51, s * 0.46, 0.05, 0.21, 0.27);
        for (const j of [-1, 1])
          mesh(
            g,
            new T.CylinderGeometry(0.28, 0.28, 0.18, 10),
            0x161820,
            j * length * 0.31,
            0.31,
            s * 0.66,
          ).rotation.x = 1.57;
      }
      batchRigid(g);
      return g;
    });
    const arrow = glow(
      mesh(root, new T.ConeGeometry(0.48, 0.97, 4), 0xffbf22),
      0xffa210,
    );
    return (m, players, me, t) => {
      skybox(0x524953, 32, 55, 0xffe6c1);
      sun.intensity = 2.8;
      view(0, 24, 12, 0, 0, 1.25, frame(30, 22.5, 26));
      sun.position.set(-15, 8, 7);
      const dir = me.sim!.points % 2 ? 1 : -1;
      arrow.rotation.x = dir * 1.57;
      arrow.position.set(me.x, 1.3, dir * 8.65);
      fleet.forEach((g, i) => {
        const a = car(i, t, m.seed);
        g.position.set(a.x, 0, a.z);
        g.rotation.y = a.dir < 0 ? Math.PI : 0;
      });
    };
  }
  if (mode === "stack") {
    crateHall(root, 54, 10);
    const cargo = instances(root, 4300),
      marks = Array.from({ length: maxPlayers }, (_, i) =>
        neon(root, colors[i], 0, 0, 0, 0.07, 1, 0.07),
      );
    const active = neon(root, 0xffce56, 0, 0.05, 1.4, 3.6, 0.1, 0.2);
    return (m, players, me, t) => {
      skybox(0x684433, 35, 78, 0xffce94);
      const high =
        Math.max(...players.map((p) => p.sim!.levels.length)) * 0.82 + 7;
      const w =
        Math.max(...players.map((p) => Math.abs(p.sim!.origin))) * 2 + 6;
      view(
        0,
        high * 0.57 + 2,
        35,
        0,
        high * 0.44,
        0,
        frame(w + 3, high * 1.25, 34),
      );
      marks.forEach((o) => (o.visible = false));
      active.position.x = me.sim!.origin;
      for (const p of players) {
        const s = p.sim!,
          x = s.origin,
          c = colors[p.id],
          mark = marks[p.id];
        mark.visible = !s.fall;
        mark.position.set(x + p.x, p.y + 1.5, 0);
        mark.scale.y = 2.35;
        if (!s.fall) {
          cargo.add(0x44332a, x + p.x, p.y + 0.74, 0, 1.95, 0.31, 1.35);
          for (let k = -3; k <= 3; k++)
            cargo.add(
              k % 2 ? 0x2a2520 : 0xffb93c,
              x + p.x + k * 0.26,
              p.y + 0.74,
              0.71,
              0.24,
              0.25,
              0.08,
            );
        }
        cargo.add(0x252127, x, 0.06, 0, 3.1, 0.12, 2.5);
        const cube = (dx: number, y: number) => {
          cargo.add(c, x + dx, y, 0, 1.77, 0.8, 1.3);
          cargo.add(0xf4dcb3, x + dx + 0.36, y, 0.675, 0.3, 0.22, 0.025);
          cargo.add(0x574839, x + dx + 0.36, y, 0.7, 0.22, 0.055, 0.022);
          for (const k of [-1, 1]) {
            cargo.add(0x342e2a, x + dx + 0.68 * k, y, 0.66, 0.08, 0.81, 0.055);
            cargo.add(0xd4a15a, x + dx, y + 0.32 * k, 0.68, 1.77, 0.05, 0.05);
          }
        };
        s.levels.forEach((dx, i) => cube(dx, 0.41 + i * 0.82));
        cube(p.x, p.y);
      }
      cargo.flush();
    };
  }

  if (mode === "rally") {
    const route = instances(root, 1200),
      trees = instances(root, 500, new T.ConeGeometry(1, 1, 6));
    const mountain = instances(root, 200, new T.IcosahedronGeometry(1, 0));
    const barriers = instances(root, 150);
    let lastSeed = -1;
    function layout(seed: number) {
      if (lastSeed === seed) return;
      lastSeed = seed;
      for (const b of barrierLayout(seed)) {
        const x = road(b.s) + b.x;
        barriers.add(0xbb4021, x, 0.47, -b.s, 1.65, 0.94, 0.78);
        for (const k of [-1, 0, 1])
          barriers.add(
            0xffedb5,
            x + k * 0.52,
            0.5,
            -b.s + 0.4,
            0.21,
            0.78,
            0.08,
          );
      }
      barriers.flush();
    }
    const cars3d = colors.map((c, i) => {
      const g = group(root);
      const stub = box(g, c, 0, 0.4, 0, 1.56, 0.74, 3);
      carModel
        .then((model) => {
          const shell = model.clone();
          shell.traverse((o) => {
            if (o instanceof T.Mesh) {
              o.castShadow = true;
              if (o.material.name === "Team") {
                o.material = o.material.clone();
                o.material.color.setHex(c);
              }
              if (o.material.name === "Brake") {
                o.material = o.material.clone();
                o.material.emissive.setHex(0xff2100);
              }
            }
          });
          g.add(shell);
          stub.visible = false;
          g.userData.lod = shell;
          g.userData.stub = stub;
        })
        .catch(() => {
          stub.visible = true;
        });
      return g;
    });
    const exhaust = cars3d.map((g) =>
      neon(g, 0x24dfff, 0, 0.34, -1.62, 0.65, 0.16, 0.53),
    );
    let distance = 0,
      x = 0;
    return (m, players, me, t, dt) => {
      layout(m.seed);
      skybox(0xba866b, 23, 88, 0xffd692);
      const k = t < 0.1 ? 1 : 1 - Math.exp(-dt * 20);
      distance += (-me.z - distance) * k;
      x += (me.x - x) * k;
      view(
        x,
        4.2,
        -distance + 8.5,
        x * 0.35 + road(distance + 10) * 0.65,
        0.48,
        -distance - 8,
        63,
      );
      cars3d.forEach((o) => (o.visible = false));
      for (const p of players) {
        const g = cars3d[p.id];
        if (!g.visible && Math.abs(g.position.z - p.z) > 4)
          g.position.set(p.x, 0, p.z);
        g.visible = true;
        const { lod, stub } = g.userData;
        if (lod) {
          lod.visible = Math.abs(p.z - me.z) < 32;
          stub.visible = !lod.visible;
        }
        g.position.lerp(v.set(p.x, 0, p.z), k);
        g.rotation.y = p.face;
        g.rotation.z = -p.sim!.vx * 0.009;
        exhaust[p.id].visible = p.sim!.delay > 0;
      }
      const start = Math.floor(distance) - 13;
      if (distance > 500)
        for (let i = 0; i < 16; i++)
          route.add(
            i % 2 ? 0x16171f : 0xffffff,
            road(580) - 4.5 + i * 0.6,
            0.035,
            -580,
            0.6,
            0.03,
            0.9,
          );

      for (let j = start; j < start + 105; j++) {
        const mid = road(j),
          a = -Math.atan((road(j + 1) - road(j - 1)) * 0.5);
        route.add(0x424149, mid, -0.095, -j, 10, 0.18, 1.52, a);
        route.add(0x61553e, mid, -0.48, -j, 55, 0.6, 1.8);
        if (j % 4 < 2)
          route.add(0xfde5a1, mid, 0.012, -j, 0.115, 0.022, 1.25, a);
        for (const s of [-1, 1]) {
          route.add(
            j % 4 < 2 ? 0xa73927 : 0xd9cbb5,
            mid + 4.66 * s,
            0.02,
            -j,
            0.34,
            0.08,
            1.35,
            a,
          );
          if (j % 3 === 0) {
            const h = 3 + Math.sin(j) * 1.6;
            trees.add(
              0x254338,
              mid + s * (9 + Math.cos(j)),
              h * 0.48,
              -j,
              1.5,
              h,
              1.5,
            );
            if (j < distance + 36)
              trees.add(
                0x395b45,
                mid + s * (9 + Math.cos(j)),
                h * 0.85,
                -j,
                1.15,
                h * 0.8,
                1.15,
              );
            route.add(0xbcb6a6, mid + 5.7 * s, 0.45, -j, 0.18, 0.9, 0.18);
          }
          if (j % 6 === 0)
            mountain.add(
              0x65514a,
              mid + s * 21,
              0,
              -j,
              11,
              7 + Math.sin(j) * 5,
              10,
            );
        }
      }
      route.flush();
      trees.flush();
      mountain.flush();
    };
  }
  if (mode === "deep") {
    const rocks = instances(root, 480, new T.IcosahedronGeometry(1, 0)),
      mineral = instances(root, 200, new T.OctahedronGeometry(0.45));
    const hulls = colors.map((c) => {
      const g = group(root);
      box(g, 0x8e7441, -0.22, 0.65, 0, 0.094, 0.36, 0.078);
      box(g, 0xba915a, -0.13, 0.82, 0, 0.25, 0.08, 0.08);
      mesh(g, new T.IcosahedronGeometry(0.42, 1), c).scale.x = 1.94;
      box(g, c, -0.15, 0.42, 0, 0.38, 0.26, 0.36);
      box(g, 0x2c363d, -0.78, 0, 0, 0.22, 0.85, 0.25);
      for (const x of [-0.32, 0.08, 0.45])
        glow(
          mesh(g, new T.SphereGeometry(0.106, 8, 6), 0x92e5fc, x, 0.05, 0.35),
          0x408cac,
        );
      neon(g, 0xffeb91, 0.78, 0, 0, 0.18, 0.12, 0.17);
      batchRigid(g);
      return g;
    });
    const bombs = mines.map((x) => {
      const g = group(root, x);
      mesh(g, new T.IcosahedronGeometry(0.49, 1), 0x282639);
      for (let j = 0; j < 4; j++)
        box(g, 0x615457, 0, 0, 0, 0.12, 1.42, 0.12).rotation.z = j * 0.785;
      neon(g, 0xf34020, 0, 0, 0.51, 0.22, 0.18, 0.08);
      batchRigid(g);
      return g;
    });
    const bubbles = instances(root, 130, new T.OctahedronGeometry(1));
    let focus = 0;
    return (m, players, me, t, dt) => {
      skybox(0x073247, 19, 40, 0x89eafd);
      focus += (me.x - focus) * (t < 0.12 ? 1 : 1 - Math.exp(-dt * 16));
      view(focus + 5, 0, 21, focus + 5, 0, 0, frame(25, 15, 21));
      for (let i = Math.floor(focus) - 20; i < focus + 34; i++) {
        for (const s of [-1, 1]) {
          const y = cavern(i) + s * gap(i);
          rocks.add(
            i % 2 ? 0x284652 : 0x263e48,
            i,
            y + s * 3.55,
            -0.85,
            1.85,
            4.1,
            2.1,
          );
          rocks.add(0x235365, i, y + s * 2.7, -5, 2.9, 5, 2);
          mineral.add(0x1da694, i, y + s * 0.42, -0.33, 0.44, 1.32, 0.5);
        }
      }
      rocks.flush();
      mineral.flush();
      for (let j = 0; j < 110; j++)
        bubbles.add(
          0x6cb3ca,
          focus + ((((j * 7.31 - t * 1.7) % 34) + 34) % 34) - 11,
          ((j * 2.734 + t * 0.56) % 15) - 7,
          -3,
          0.044,
          0.044,
          0.044,
        );
      bubbles.flush();
      bombs.forEach((g, i) => {
        g.visible = Math.abs(mines[i] - focus) < 26;
        g.position.y = mineY(mines[i], t, m.seed);
        g.rotation.z = t * 0.75;
      });
      hulls.forEach((g) => (g.visible = false));
      for (const p of [...players].sort((a, b) => a.y - b.y)) {
        const g = hulls[p.id];
        g.visible = !p.out;
        g.position.set(p.x, p.y, p.id === me.id ? 0.91 : p.z);
        g.rotation.z = p.face;
        if (p.sim!.guard > 0) g.visible = Math.sin(t * 35) > -0.5;
      }
    };
  }
  if (mode === "climb") {
    const tower = instances(root, 900),
      decks = instances(root, 240);
    for (let i = -1; i < 64; i++) {
      const y = i * 2.8;
      tower.add(0x363344, 0, y, -6, 32, 2.81, 0.5);
      for (const s of [-1, 1]) {
        tower.add(0x5e4235, s * 8.6, y, -0.8, 0.66, 2.8, 2);
        tower.add(0x80563a, s * 6, y, -5.7, 0.34, 2.83, 0.24);
        tower.add(0x99724c, s * 6, y + 0.94, -5.5, 12, 0.19, 0.2);
        tower.add(0xf1ad56, s * 4, y, -5.56, 1.2, 1.6, 0.15);
        tower.add(0x4b3938, s * 4, y, -5.4, 0.15, 1.7, 0.12);
      }
    }
    tower.flush();
    const water = neon(root, 0x137789, 0, 0, 0, 32, 0.14, 5);
    const body = box(root, 0x0d404b, 0, 0, 0, 32, 22, 5);
    let focus = 0;
    return (m, players, me, t, dt) => {
      skybox(0x473b4b, 21, 38, 0xffc48a);
      focus +=
        (Math.max(me.y, flood(t) + 2) - focus) *
        (t < 0.1 ? 1 : 1 - Math.exp(-dt * 6));
      view(0, focus + 3, 22, 0, focus + 1, 0, frame(19, 14, 22));
      water.position.y = flood(t);
      body.position.y = flood(t) - 11;
      for (
        let j = Math.max(0, Math.floor((focus - 12) / 1.65));
        j < (focus + 14) / 1.65;
        j++
      ) {
        const a = plank(j, t, m.seed);
        if (a.y < flood(t)) continue;
        decks.add(0x925332, a.x, a.y - 0.16, 0, a.w, 0.32, 1.5);
        decks.add(0xffc76a, a.x, a.y - 0.04, 0.76, a.w, 0.08, 0.07);
        for (const s of [-1, 1]) {
          decks.add(
            0x282431,
            a.x + s * a.w * 0.4,
            a.y - 0.17,
            0,
            0.17,
            0.4,
            1.6,
          );
          decks.add(
            0x664a35,
            a.x + s * a.w * 0.4,
            a.y + 0.6,
            -0.72,
            0.06,
            1.42,
            0.07,
          );
        }
      }
      decks.flush();
    };
  }
  const air = false;
  const bullets = instances(root, 100, new T.SphereGeometry(1, 8, 6));
  const cases: T.Group[] = [];
  if (!air) {
    crateHall(root, 31, 12.6);
    for (const [x, z] of crates) {
      const g = group(root, x, 0, z);
      pile(g, 0, 1, 0, 2.02, 2.2);
      batchRigid(g);
      cases.push(g);
    }
    for (let j = -11; j <= 11; j += 3.5)
      for (const s of [-1, 1])
        neon(root, 0xe29d4b, s * 11.2, 0.016, j, 0.1, 0.015, 1.9);
  }
  if (!air) batchRigid(root);
  const fleet = air
    ? colors.map((c) => {
        const g = group(root);
        mesh(g, new T.IcosahedronGeometry(0.38, 1), c).scale.set(
          0.61,
          0.7,
          2.5,
        );
        box(g, c, 0, 0, 0.18, 2.06, 0.12, 0.47);
        box(g, c, 0, 0, -0.67, 0.88, 0.12, 0.32);
        box(g, 0x292f39, 0, 0.23, 0.05, 0.26, 0.18, 0.5);
        for (const s of [-1, 1])
          box(g, 0xfff0b5, s * 0.8, 0.012, 0.18, 0.15, 0.13, 0.48);
        batchRigid(g);
        return g;
      })
    : [];
  if (air) {
    const sea = box(root, 0x185264, 0, -3, 0, 65, 0.4, 50);
    const surf = instances(root, 240);
    for (let i = 0; i < 230; i++)
      surf.add(
        i % 4 ? 0x397985 : 0x84a8a4,
        Math.sin(i * 74) * 20,
        -2.77,
        ((i * 2.731) % 29) - 14,
        0.22 + 0.38 * Math.cos(i) ** 2,
        0.03,
        0.046,
      );
    surf.flush();
    const islands = instances(root, 100, new T.IcosahedronGeometry(1, 1));
    for (let j = 0; j < 18; j++) {
      const x = Math.sin(68 * j) * 15,
        z = Math.cos(27 * j) * 11;
      islands.add(0xb69760, x, -2.86, z, 2.5, 0.51, 1.73);
      islands.add(0x355d44, x, -2.52, z, 2, 0.61, 1.4);
      islands.add(0x406653, x + 0.1, -2.15, z, 0.84, 0.67, 0.67);
    }
    islands.flush();
    for (const s of [-1, 1]) {
      neon(root, 0x67bbb0, s * 13, 0, 0, 0.06, 0.04, 17);
      neon(root, 0x67bbb0, 0, 0, s * 8.5, 26, 0.04, 0.06);
    }
  }
  let yaw = 0,
    previousSeed = -1;
  let cover = getCrates(0);
  const powerCrate = !air
    ? glow(
        mesh(root, new T.OctahedronGeometry(0.45), 0x33ffee, 0, 1.1, 0),
        0x22ccbb,
      )
    : null;
  return (m, players, me, t, dt) => {
    if (air) {
      skybox(0x40687c, 27, 51, 0xffe2b2);
      view(0, 26, 0.1, 0, 0, 0.75, frame(29, 21, 26));
      fleet.forEach((g) => (g.visible = false));
      for (const p of players) {
        const g = fleet[p.id];
        g.visible = !p.out && (p.sim!.guard <= 0 || Math.sin(t * 35) > -0.5);
        g.position.set(p.x, 0.4, p.z);
        g.rotation.y = p.face;
        g.rotation.z =
          p.sim!.charge > 0 ? (Math.PI * 2 * p.sim!.charge) / 0.36 : 0;
      }
    } else {
      if (previousSeed !== m.seed) {
        previousSeed = m.seed;
        cover = getCrates(m.seed);
        cases.forEach((g, i) => g.position.set(cover[i][0], 0, cover[i][1]));
      }
      const crates = cover;
      if (powerCrate) {
        const pSlot = Math.floor(t / 10) % 3;
        powerCrate.visible = t % 10 > 1.5;
        powerCrate.position.set(
          (pSlot - 1) * 6.8,
          1.05 + 0.2 * Math.sin(t * 4),
          0,
        );
        powerCrate.rotation.y = t * 2.5;
      }
      skybox(0x84532f, 7, 30, 0xffcb81);
      yaw += (me.face - yaw) * (t < 0.1 ? 1 : 1 - Math.exp(-dt * 27));
      const dx = Math.sin(yaw),
        dz = Math.cos(yaw);
      let back = 3.25;
      for (let b = 0.25; b <= 3.25; b += 0.15) {
        const x = me.x - dx * b,
          z = me.z - dz * b;
        if (
          Math.abs(x) > 10.72 ||
          Math.abs(z) > 8.95 ||
          crates.some(
            ([a, c]) => Math.abs(x - a) < 1.17 && Math.abs(z - c) < 1.17,
          )
        ) {
          back = b - 0.2;
          break;
        }
      }
      view(
        me.x - dx * back + dz * 0.42,
        1.88 + back * 0.255,
        me.z - dz * back - dx * 0.42,
        me.x + dx * 8,
        0.7,
        me.z + dz * 8,
        66,
      );
    }
    for (const b of m.bullets)
      bullets.add(
        colors[b.owner],
        b.x,
        air ? 0.55 : 0.9,
        b.z,
        0.19,
        0.19,
        0.19,
      );
    bullets.flush();
  };
}
export function eventView(
  m: Match | undefined,
  players: Cast,
  id: number,
  dt: number,
) {
  const mode =
    m &&
    ["intro", "countdown", "play"].includes(m.phase) &&
    (isEvent(m.game) || m.game === "vault")
      ? m.game
      : null;
  // Three updates world matrices for invisible descendants too. Detach dormant maps.
  if (activeRoot && (!mode || !players.length || activeRoot !== cache.get(mode)?.root)) {
    activeRoot.removeFromParent();
    activeRoot = undefined;
  }
  if (!mode || !m || !players.length) return null;
  if (!cache.has(mode)) {
    const root = group(scene);
    const draw = build(mode, root),
      extra = ["supper", "liars_court", "echo_hunt", "death_chairs"].includes(mode) || isFpp(mode) ? () => {} : scenery(mode, root);
    cache.set(mode, {
      root,
      draw: (...args) => {
        draw(...args);
        extra(...args);
      },
    });
  }
  const local =
    players.find((p) => p.id === id && (!p.out || mode === "echo_hunt")) ??
    players.find((p) => !p.out) ??
    players[0];
  const venue = cache.get(mode)!;
  activeRoot = venue.root;
  if (!activeRoot.parent) scene.add(activeRoot);
  venue.draw(m, players, local, m.phase === "play" ? m.elapsed : 0, dt);
  return mode;
}
