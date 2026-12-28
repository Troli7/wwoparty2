import * as T from "three";
import { box, group, mesh, batchRigid } from "./world";
import { colors } from "./events";
import {
  type Frame,
  view,
  skybox,
  frame,
  instances,
  neon,
  glow,
} from "./venues";
import { roll } from "./festival";
import {
  type TacticsGame,
  bountyNpcPos,
  auctionChestInfo,
} from "./tacticsGames";

const ink = 0x171628,
  iron = 0x39435a,
  brass = 0xd59649,
  wood = 0x673b2d,
  wine = 0x742339,
  cream = 0xffe6aa,
  flame = 0xff8731,
  tau = Math.PI * 2;
const sides = [-1, 1];
function drum(
  g: T.Group,
  c: number,
  x: number,
  y: number,
  z: number,
  r: number,
  h: number,
  n = 16,
) {
  return mesh(g, new T.CylinderGeometry(r, r, h, n), c, x, y, z);
}
function ring(g: T.Group, c: number, y: number, r: number, w: number) {
  mesh(g, new T.TorusGeometry(r, w, 5, 48), c, 0, y, 0).rotation.x =
    Math.PI / 2;
}
function cameraFor(w: number, h: number, night = false) {
  skybox(night ? 0x141b39 : 0x1d1223, 22, 46, night ? 0xc1dbff : 0xffddaa);
  view(0, 18, 12, 0, 0, 0, frame(w, h, 19));
}
function candle(g: T.Group, x: number, y: number, z: number) {
  drum(g, brass, x, y + 0.05, z, 0.19, 0.1);
  drum(g, cream, x, y + 0.26, z, 0.085, 0.38);
  glow(
    mesh(g, new T.OctahedronGeometry(0.105), flame, x, y + 0.58, z),
    flame,
  ).scale.y = 1.6;
}
function manor(root: T.Group): Frame {
  const room = group(root);
  for (let i = 0; i < 32; i++)
    box(
      room,
      i % 2 ? 0x402631 : 0x492f37,
      0,
      -0.11,
      i * 0.5 - 7.75,
      22,
      0.21,
      0.49,
    );
  for (const [w, d, c, y] of [
    [14, 9, brass, 0.005],
    [13.84, 8.84, wine, 0.012],
    [13.2, 8.2, 0x43172c, 0.019],
    [13, 8, wine, 0.026],
  ])
    box(room, c, 0, y, 0, w, 0.01, d);
  for (let i = -5; i <= 5; i++)
    box(room, 0xa4483f, i * 1.1, 0.035, 0, 0.68, 0.01, 0.68).rotation.y =
      Math.PI / 4;
  box(room, 0x263336, 0, 2.4, -8.45, 22, 5, 0.65);
  for (const s of sides) {
    box(room, wood, s * 11.1, 0.42, 0, 0.3, 0.85, 16);
    box(room, brass, s * 11.1, 0.87, 0, 0.38, 0.07, 16);
    for (let i = 0; i < 3; i++) {
      const x = s * (3.65 + 2.86 * i);
      box(room, 0x271928, x, 2, -8, 2.8, 4, 0.5);
      for (const sign of sides)
        box(room, wood, x + sign * 1.35, 2, -7.76, 0.16, 4.2, 0.69);
      for (let j = 0; j < 5; j++) {
        box(room, wood, x, 0.19 + j * 0.79, -7.73, 2.8, 0.14, 0.62);
        for (let l = 0; l < 11; l++) {
          const u = roll(i + 19 * j, l),
            h = 0.38 + 0.25 * u;
          box(
            room,
            [wine, 0x265050, 0x815439, 0x344263][Math.floor(u * 4)],
            x + (l - 5) * 0.216,
            0.26 + j * 0.79 + h / 2,
            -7.72,
            0.19,
            h,
            0.34,
          );
        }
      }
    }
    box(room, 0x87706a, s * 1.68, 1, -7.77, 0.5, 2, 0.81);
    candle(room, s * 1.6, 2.2, -7.6);
  }
  box(room, ink, 0, 0.95, -7.91, 3, 2, 0.4);
  box(room, 0xbd9671, 0, 2.07, -7.8, 4.3, 0.26, 1);
  box(room, brass, 0, 3.54, -8, 2.2, 2.45, 0.22);
  box(room, 0x281831, 0, 3.54, -7.85, 2, 2.25, 0.13);
  mesh(room, new T.IcosahedronGeometry(0.66), brass, 0, 3.54, -7.65).scale.z =
    0.3;
  batchRigid(room);
  const fire = instances(root, 11, new T.OctahedronGeometry(0.5));
  const cubes = instances(root, 300),
    drums = instances(root, 180, new T.CylinderGeometry(0.5, 0.5, 1, 10));
  const shades = instances(root, 32, new T.CylinderGeometry(0.27, 0.5, 1, 8));
  function prop(x: number, z: number, k: number) {
    if (k === 0) {
      drums.add(0x995435, x, 0.55, z, 1.08, 1.1, 1.08);
      for (const y of [0.12, 0.87, 1.08])
        drums.add(iron, x, y, z, 1.13, 0.09, 1.13);
      drums.add(brass, x + 0.24, 1.12, z, 0.15, 0.06, 0.15);
    } else if (k === 2) {
      drums.add(brass, x, 0.09, z, 0.7, 0.18, 0.7);
      drums.add(brass, x, 0.68, z, 0.11, 1.24, 0.11);
      shades.add(cream, x, 1.36, z, 0.92, 0.6, 0.92);
      drums.add(brass, x, 1.69, z, 0.13, 0.1, 0.13);
    } else {
      const h = k === 1 ? 1.06 : 0.74;
      cubes.add(k === 1 ? 0xaa6539 : wood, x, h / 2, z, 1.2, h, 1);
      for (const side of sides) {
        cubes.add(
          k === 1 ? wood : brass,
          x + side * 0.45,
          h / 2,
          z,
          0.11,
          h + 0.05,
          1.08,
        );
        cubes.add(
          k === 1 ? wood : brass,
          x,
          h / 2 + side * (h * 0.5 - 0.07),
          z,
          1.27,
          0.1,
          1.06,
        );
      }
      if (k === 3) cubes.add(brass, x, 0.5, z + 0.55, 0.22, 0.25, 0.08);
    }
  }
  return (m, players, me, t) => {
    cameraFor(26, 19);
    for (let i = 0; i < 11; i++)
      fire.add(
        i % 2 ? flame : cream,
        (i - 5) * 0.22,
        0.55,
        -7.47,
        0.5,
        1 + 0.58 * Math.sin(t * 8 + i),
        0.44,
      );
    fire.flush();
    for (const o of m.shared.ore) prop(o.x, o.z, o.index);
    for (const p of players)
      if (!p.out && !p.spectator && p.team === 1 && p.sim?.origin)
        prop(p.x, p.z, p.sim.origin - 1);
    cubes.flush();
    drums.flush();
    shades.flush();
  };
}

function plaza(root: T.Group): Frame {
  const g = group(root),
    stones = instances(root, 1000);
  box(g, ink, 0, -0.22, 0, 24, 0.34, 18);
  for (let i = 0; i < 30; i++)
    for (let j = 0; j < 32; j++)
      stones.add(
        [0x505872, 0x626981, 0x555f7b][(i + j * j) % 3],
        (j - 15.5) * 0.75 + (i % 2) * 0.32,
        -0.06,
        (i - 14.5) * 0.6,
        0.72,
        0.12,
        0.57,
      );
  stones.flush();
  for (let i = -3; i <= 3; i++) {
    const x = i * 3.65,
      h = 3 + roll(331, i) * 2.5;
    box(g, i % 2 ? 0x392c46 : 0x483e53, x, h / 2, -10.6, 3.56, h, 3);
    mesh(
      g,
      new T.ConeGeometry(2.73, 1.8, 4),
      0x212139,
      x,
      h + 0.9,
      -10.6,
    ).rotation.y = Math.PI / 4;
    for (const s of sides) {
      neon(g, 0xffbb60, x + s * 0.84, 2.3, -9.06, 0.7, 1.1, 0.08);
      box(g, wood, x + s * 0.84, 2.3, -8.99, 0.07, 1.15, 0.06);
    }
  }
  for (const s of sides)
    for (const z of [-8, -3, 3, 8]) {
      const x = 11.8 * s;
      drum(g, iron, x, 1.46, z, 0.09, 2.92);
      drum(g, iron, x, 0.23, z, 0.24, 0.46);
      neon(g, cream, x, 2.89, z, 0.43, 0.65, 0.43);
      mesh(g, new T.ConeGeometry(0.51, 0.43, 4), ink, x, 3.42, z);
      drum(g, brass, x, 2.55, z, 0.37, 0.09);
    }
  drum(g, iron, 0, 0.24, 0, 1.42, 0.48, 24);
  drum(g, 0x389ace, 0, 0.48, 0, 1.32, 0.05, 24);
  ring(g, 0x959cb4, 0.5, 1.39, 0.09);
  drum(g, 0x929ab2, 0, 0.93, 0, 0.21, 1);
  drum(g, 0x7d89a4, 0, 1.41, 0, 0.72, 0.18);
  drum(g, 0x50cdec, 0, 1.51, 0, 0.63, 0.04);
  batchRigid(g);
  const bodies = instances(root, 240),
    hoods = instances(root, 20, new T.IcosahedronGeometry(0.353, 1)),
    coats = instances(root, 20, new T.CylinderGeometry(0.327, 0.218, 0.595, 8)),
    hats = instances(root, 88, new T.CylinderGeometry(0.5, 0.5, 1, 10)),
    water = instances(root, 64, new T.OctahedronGeometry(0.5));
  return (m, players, me, t) => {
    cameraFor(29, 21, true);
    for (let i = 0; i < 60; i++) {
      const a = (i * tau) / 10,
        u = (t * 1.2 + Math.floor(i / 10) / 6) % 1;
      water.add(
        0x96edff,
        Math.sin(a) * u,
        1.55 + 2 * u - 3 * u * u,
        Math.cos(a) * u,
        0.08,
        0.19,
        0.08,
      );
    }
    for (let i = 0; i < 20; i++) {
      const { x, z, angle: a, color, hat } = bountyNpcPos(m.seed, i, t);
      const c = colors[color],
        step = Math.sin(t * 8 + i),
        y = 0.66 + 0.045 * Math.abs(step);
      const part = (
        col: number,
        l: number,
        h: number,
        d: number,
        w: number,
        b: number,
        f: number,
      ) =>
        bodies.add(
          col,
          x + l * Math.cos(a) + d * Math.sin(a),
          y + h,
          z - l * Math.sin(a) + d * Math.cos(a),
          w,
          b,
          f,
          a,
        );
      coats.add(c, x, y + 0.17, z, 1, 1, 1, a);
      hoods.add(c, x, y + 0.68, z, 0.98, 1.08, 1.02, a);
      hats.add(wood, x, y - 0.05, z, 0.52, 0.1, 0.52);
      hats.add(wood, x, y + 0.44, z, 0.69, 0.14, 0.69);
      part(brass, 0, -0.05, 0.26, 0.125, 0.09, 0.04);
      part(ink, 0, 0.68, 0.32, 0.444, 0.157, 0.091);
      for (const s of sides) {
        part(cream, s * 0.104, 0.69, 0.37, 0.092, 0.04, 0.018);
        part(
          ink,
          s * 0.18,
          -0.36 + 0.07 * s * step,
          s * step * 0.16,
          0.23,
          0.55,
          0.31,
        );
        part(c, s * 0.36, 0.15, -s * step * 0.14, 0.18, 0.4, 0.26);
      }
      if (hat) {
        hats.add(ink, x, y + 0.91, z, 0.92, 0.085, 0.92);
        hats.add(
          hat === 1 ? ink : hat === 2 ? wine : brass,
          x,
          y + 1.04,
          z,
          0.62,
          hat * 0.13,
          0.62,
        );
      }
    }
    bodies.flush();
    hoods.flush();
    coats.flush();
    hats.flush();
    water.flush();
  };
}

function hall(root: T.Group, workshop = false) {
  const g = group(root);
  drum(g, workshop ? 0x293449 : 0x321f33, 0, -0.24, 0, 8.6, 0.47, 48);
  for (const r of [4.6, 6.6, 7.9])
    ring(g, workshop ? iron : brass, 0.01, r, 0.046);
  for (let i = 0; i < 20; i++) {
    const a = (tau * i) / 20,
      x = 7.6 * Math.sin(a),
      z = 7.6 * Math.cos(a);
    if (workshop) {
      box(g, i % 2 ? 0xeba32e : ink, x, 0.018, z, 2.4, 0.03, 0.43).rotation.y =
        a;
      if (z < 0) {
        box(g, iron, x, 1.3, z, 1.9, 2.6, 0.65).rotation.y = a;
        neon(g, 0x63dfff, x, 2.65, z, 1.8, 0.08, 0.56).rotation.y = a;
      }
    } else {
      drum(g, wood, x, 0.48, z, 0.32, 0.96);
      candle(g, x, 0.96, z);
      if (z < -0.1 && i % 2 === 0) {
        drum(g, 0x442941, x, 2.4, z, 0.48, 4.8);
        for (const y of [0.23, 4.55]) drum(g, brass, x, y, z, 0.57, 0.17);
      }
    }
  }
  if (!workshop) {
    drum(g, wood, 0, 0.49, 0, 4.15, 0.98, 48);
    drum(g, 0x145046, 0, 1, 0, 4.04, 0.05, 48);
    ring(g, brass, 1.04, 4.08, 0.09);
    ring(g, brass, 1.04, 2.65, 0.025);
    ring(g, brass, 1.04, 2.53, 0.025);
    for (let i = 0; i < 12; i++) {
      const a = (i * tau) / 12;
      box(
        g,
        brass,
        2.26 * Math.sin(a),
        1.04,
        2.26 * Math.cos(a),
        0.21,
        0.028,
        0.21,
      ).rotation.y = a + Math.PI / 4;
    }
  }
  batchRigid(g);
}
function workshop(root: T.Group): Frame {
  hall(root, true);
  const benches = Array.from({ length: 10 }, () => {
    const g = group(root);
    box(g, iron, 0, 0.79, 0, 1.87, 0.17, 1.06);
    for (const s of sides) {
      box(g, ink, s * 0.72, 0.36, 0, 0.13, 0.72, 0.87);
      box(g, brass, s * 0.87, 0.9, 0, 0.08, 0.04, 1.04);
    }
    for (let j = -1; j <= 1; j++)
      drum(g, 0xbc3027, 0, 1.02, j * 0.25, 0.145, 1.23).rotation.z =
        Math.PI / 2;
    for (const x of [-0.4, 0.4]) box(g, ink, x, 1.07, 0, 0.12, 0.33, 0.81);
    box(g, ink, 0, 1.24, 0, 0.73, 0.11, 0.44);
    for (let i = 0; i < 4; i++) {
      const wire = mesh(
        g,
        new T.TorusGeometry(0.23, 0.021, 5, 12, Math.PI),
        [0xff3527, 0x39bfff, brass, 0x39ef71][i],
        0,
        1.19,
        i * 0.1 - 0.15,
      );
      wire.rotation.y = 0.35;
    }
    batchRigid(g);
    const led = neon(g, red, 0, 1.31, 0, 0.61, 0.05, 0.18);
    return { g, led };
  });
  return (m, players, me, t) => {
    cameraFor(16, 14, true);
    for (const o of benches) o.g.visible = false;
    for (const p of players) {
      if (p.out || p.spectator || !p.sim) continue;
      const o = benches[p.sim.slot];
      if (!o) continue;
      o.g.visible = true;
      o.g.position.set(0.76 * p.x, 0, 0.76 * p.z);
      o.g.rotation.y = p.sim.angle;
      o.led.scale.x = Math.max(0.04, p.sim.charge / 22);
      const c = p.sim.charge < 5 ? red : 0x36ffbe;
      o.led.material.color.setHex(c);
      o.led.material.emissive.setHex(c);
      o.led.material.emissiveIntensity =
        1 + Math.sin(t * (p.sim.charge < 5 ? 19 : 6));
    }
  };
}
const red = 0xff3322;
function table(root: T.Group, gun: boolean): Frame {
  hall(root);
  const chairs = instances(root, 40),
    coins = instances(root, 30, new T.CylinderGeometry(0.5, 0.5, 1, 12));
  const hero = group(root, 0, 1.68, 0),
    lights: T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>[] = [];
  if (gun) {
    box(hero, iron, 0, 0, 0.86, 0.46, 0.43, 1.7);
    box(hero, brass, 0, 0.26, 1.51, 0.1, 0.13, 0.2);
    drum(hero, ink, 0, 0, 1.72, 0.19, 0.08).rotation.x = Math.PI / 2;
    box(hero, wood, 0, -0.18, -0.89, 0.52, 0.62, 1.14).rotation.x = -0.41;
    box(hero, brass, 0, 0.09, -0.59, 0.49, 0.35, 0.47);
    drum(hero, 0x687a90, 0, 0.21, 0, 0.58, 0.68, 12);
    for (let i = 0; i < 6; i++) {
      const x = 0.36 * Math.sin((i * tau) / 6),
        z = 0.36 * Math.cos((i * tau) / 6);
      lights.push(glow(drum(hero, brass, x, 0.566, z, 0.115, 0.05), brass));
    }
    neon(hero, flame, 0, 0.224, 1.01, 0.07, 0.025, 0.78);
  } else {
    drum(root, brass, 0, 1.18, 0, 1.66, 0.25, 32);
    drum(root, ink, 0, 1.33, 0, 1.54, 0.12, 32);
    box(hero, wood, 0, 0.32, 0, 2.15, 1.17, 1.5);
    box(hero, 0x8c4c2b, 0, 1, 0, 2.23, 0.38, 1.57);
    for (const s of sides)
      box(hero, brass, s * 0.79, 0.53, 0, 0.19, 1.48, 1.65);
    lights.push(
      neon(hero, brass, 0, 0.8, 0, 2.25, 0.09, 1.63),
      neon(hero, brass, 0, 0.69, 0.83, 0.4, 0.47, 0.12),
    );
    box(hero, ink, 0, 0.7, 0.905, 0.1, 0.18, 0.04);
  }
  batchRigid(hero, lights);
  return (m, players, me, t) => {
    cameraFor(16, 14);
    const a = m.shared.tiles;
    for (const p of players) {
      if (p.spectator || !p.sim) continue;
      const angle = p.sim.angle;
      chairs.add(wood, p.x, 0.24, p.z, 1.12, 0.44, 1, angle);
      chairs.add(wine, p.x * 1.1, 0.77, p.z * 1.1, 1.14, 1.22, 0.19, angle);
      if (p.out) continue;
      const active = gun && p.id === a[0];
      coins.add(
        active ? cream : colors[p.id],
        p.x * 0.73,
        1.08,
        p.z * 0.73,
        0.63,
        0.1,
        0.63,
      );
      if (!gun && p.sim.levels[1])
        coins.add(brass, p.x * 0.65, 1.19, p.z * 0.65, 0.35, 0.29, 0.35);
    }
    chairs.flush();
    coins.flush();
    const target = players.find((p) => p.id === a[5]);
    hero.rotation.y = gun
      ? a[1] && target
        ? Math.atan2(target.x, target.z)
        : t * 3.4
      : Math.sin(t * 0.77) * 0.46;
    hero.position.y = gun
      ? 1.77 + 0.08 * Math.sin(t * 3)
      : 1.66 + 0.055 * Math.sin(t * 2);
    for (const [i, l] of lights.entries()) {
      const c = gun
        ? i < a[3]
          ? red
          : i < a[2]
            ? cream
            : ink
        : auctionChestInfo(a[2]).color;
      l.material.color.setHex(c);
      l.material.emissive.setHex(c);
      l.material.emissiveIntensity = a[1] ? 1.7 : 0.6 + 0.4 * Math.sin(t * 5);
    }
  };
}

export function tacticsStage(game: TacticsGame, root: T.Group): Frame {
  if (game === "boss_prophunt") return manor(root);
  if (game === "bounty_hunt") return plaza(root);
  if (game === "defuse") return workshop(root);
  return table(root, game === "roulette_gun");
}
