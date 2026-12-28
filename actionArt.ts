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
import { hazeLamp } from "./festivalArt";
import { roll } from "./festival";
import {
  type ActionGame,
  type Dynamite,
  trainGates,
  liner,
  slab,
  fuse,
} from "./actionGames";

const dark = 0x202335,
  steel = 0x63778c,
  gold = 0xffbc43,
  red = 0xe73626,
  white = 0xfff4da;
const signs = [-1, 1];
function drum(
  g: T.Group,
  c: number,
  x: number,
  y: number,
  z: number,
  r: number,
  h: number,
) {
  return mesh(g, new T.CylinderGeometry(r, r, h, 12), c, x, y, z);
}
function express(root: T.Group): Frame {
  const train = group(root),
    rocks = group(root),
    tiesGroup = group(root);
  for (let i = 0; i < 6; i++) {
    const z = (i - 2.5) * 7;
    box(train, i ? 0x263953 : 0x85252c, 0, -1.55, z, 5.16, 2.77, 6.65);
    box(train, steel, 0, -0.12, z, 5.2, 0.24, 6.9);
    for (const side of signs) {
      neon(train, gold, side * 2.39, 0.012, z, 0.065, 0.025, 6.7);
      for (let k = -2; k <= 2; k++) {
        box(train, dark, side * 2.6, -1.4, z + k * 1.25, 0.12, 2.4, 0.15);
        neon(
          train,
          0xffd789,
          side * 2.61,
          -0.95,
          z + k * 1.25 + 0.49,
          0.08,
          0.42,
          0.65,
        );
        box(
          train,
          0x405169,
          side * 1.21,
          0.012,
          z + k * 1.29,
          1.95,
          0.025,
          1.22,
        );
      }
      for (const off of [-2.4, -1.3, 1.3, 2.4])
        drum(train, dark, side * 1.85, -3, z + off, 0.63, 0.4).rotation.z =
          Math.PI / 2;
    }
    if (i < 5) {
      box(train, dark, 0, -0.5, z + 3.5, 4, 0.78, 0.62);
      drum(train, 0xdf622c, 0, 0.12, z + 3.5, 0.15, 5.15).rotation.z =
        Math.PI / 2;
    }
  }
  drum(train, dark, 0, -1.9, -23, 1.54, 4.2).rotation.x = Math.PI / 2;
  drum(train, dark, 0, 0.1, -23, 0.62, 1.6);
  glow(drum(train, white, 0, -1.45, -25.15, 0.58, 0.21), 0xffbd63).rotation.x =
    Math.PI / 2;
  hazeLamp(root, 0, -1, -26, 0xffcd86, 8);
  glow(
    mesh(train, new T.SphereGeometry(3, 24, 16), white, -11, 11, -47),
    0xffd5a5,
  );
  box(train, 0x492c31, 0, -3.96, 0, 45, 0.4, 145);
  for (const side of signs) {
    box(train, steel, 1.85 * side, -3.64, 0, 0.18, 0.23, 145);
    for (let i = 0; i < 40; i++) {
      const h = 7 + roll(31, (i % 10) + side) * 15;
      for (let j = 0; j < 4; j++)
        mesh(
          rocks,
          new T.CylinderGeometry(3.6 - j * 0.45, 4.3 - j * 0.45, h / 4, 7),
          [0x773732, 0xa84b37, 0x7d3434, 0xc35e41][j],
          side * (10 + roll(89, i % 10) * 4),
          -4 + (h * (j + 0.5)) / 4,
          i * 4 - 80,
        );
    }
  }
  for (let i = -75; i < 46; i++)
    box(tiesGroup, 0x55382b, 0, -3.79, i, 5.3, 0.16, 0.35);
  batchRigid(train);
  batchRigid(rocks);
  batchRigid(tiesGroup);
  const smoke = instances(root, 15, new T.IcosahedronGeometry(1, 1)),
    beams = instances(root, 48),
    bags = instances(root, 10, new T.DodecahedronGeometry(0.5)),
    ties = instances(root, 20);
  return (m, _, me, t) => {
    skybox(0x282444, 19, 64, 0xffc7a6);
    rocks.position.z = (t * 10) % 40;
    tiesGroup.position.z = (t * 10) % 1;
    for (let i = 0; i < 15; i++) {
      const u = (i / 15 + t * 0.7) % 1,
        r = 0.35 + u;
      smoke.add(0x7c7482, Math.sin(i * 3) * u, 1 + 6 * u, -23 + 7 * u, r, r, r);
    }
    for (const { z, high } of trainGates(t)) {
      const y = high ? 1.38 : 0.41,
        c = high ? 0x35edff : 0xff7822;
      for (const side of signs)
        beams.add(dark, side * 3.2, -0.7, z, 0.35, 5.8, 0.4);
      beams.add(dark, 0, y, z, 6.6, 0.47, 0.45);
      for (let i = -4; i <= 4; i++)
        beams.add(c, i * 0.69, y, z + 0.24, 0.43, 0.36, 0.06);
    }
    for (const o of m.shared.ore) {
      const y = 0.55 + 0.11 * Math.sin(4 * t + o.index);
      bags.add(0xffbf13, o.x, y, o.z, 0.98, 1.16, 0.98, t);
      ties.add(0xa34b0e, o.x, y + 0.35, o.z, 0.45, 0.12, 0.45, t);
      ties.add(0xffeb59, o.x, y + 0.49, o.z, 0.42, 0.18, 0.42, t);
    }
    smoke.flush();
    bags.flush();
    ties.flush();
    beams.flush();
    view(me.x * 0.66, 6.2, me.z + 7.7, me.x * 0.4, 0.65, me.z - 4.9, 62);
  };
}
function linerStage(root: T.Group): Frame {
  const hull = group(root),
    sea = group(root);
  box(hull, 0x162338, 0, -2.16, 0, 13.3, 4, 32);
  for (let i = -16; i <= 16; i++)
    box(hull, i % 2 ? 0xa66642 : 0xc78753, i * 0.4, -0.085, 0, 0.384, 0.17, 32);
  for (const sign of signs) {
    for (let i = -15; i <= 15; i++) {
      drum(hull, gold, sign * 6.57, 0.4, i, 0.044, 0.84);
      glow(drum(hull, white, sign * 6.68, -1, i, 0.23, 0.09), gold).rotation.z =
        Math.PI / 2;
    }
    box(hull, gold, sign * 6.57, 0.84, 0, 0.09, 0.08, 32);
    box(hull, white, sign * 6.68, -0.32, 0, 0.12, 0.35, 32);
    const x = sign * 4.25;
    drum(hull, red, x, 2.7, -18, 1.24, 5.5);
    drum(hull, dark, x, 5.18, -18, 1.26, 1.25);
    neon(hull, gold, x, 1.8, -16.65, 2.2, 0.16, 0.12);
  }
  box(hull, white, 0, 0.8, -18, 13, 2, 4);
  box(hull, 0x194462, 0, 1.9, -18, 7, 1.4, 3);
  box(hull, white, 0, 2.65, -18, 8, 0.18, 3.8);
  box(sea, 0x083855, 0, -0.2, 0, 160, 0.4, 160);
  for (let i = 0; i < 50; i++)
    mesh(
      sea,
      new T.ConeGeometry(1 + roll(6, i) * 4, 2 + roll(8, i) * 8, 6),
      0x92c9e6,
      (i % 2 ? 1 : -1) * (14 + roll(4, i) * 35),
      0,
      roll(2, i) * 75 - 48,
    );
  batchRigid(hull);
  batchRigid(sea);
  const stuff = instances(hull, 120),
    foam = instances(root, 150, new T.IcosahedronGeometry(0.5));
  return (m, _, me, t) => {
    skybox(0x384b73, 18, 60, 0xc2e0ff);
    const { slope, water, debris } = liner(t, m.seed),
      stretch = Math.hypot(1, slope);
    hull.rotation.x = Math.atan(slope);
    hull.scale.z = stretch;
    sea.position.y = -water * slope - 0.07;
    for (let i = 0; i < 150; i++) {
      const x = (roll(8, i) - 0.5) * 42,
        z = i < 60 ? water + 0.42 * Math.sin(t * 4 + i) : roll(42, i) * 43 - 22;
      if (i < 60 && t < 5) continue;
      foam.add(
        0x83deea,
        x,
        sea.position.y + 0.04 * Math.sin(i + t * 3),
        z,
        0.9,
        0.22,
        0.46,
      );
    }
    for (const { x, z, kind } of debris) {
      const part = (
        c: number,
        dx: number,
        y: number,
        dz: number,
        w: number,
        h: number,
        d: number,
      ) => stuff.add(c, x + dx, y, z + dz, w, h, d);
      if (kind === 0) {
        part(0x985032, 0, 0.6, 0, 1.45, 1.2, 1.2);
        for (const side of signs)
          part(0xeeb26c, side * 0.5, 0.62, 0, 0.14, 1.28, 1.25);
      } else if (kind === 1) {
        part(white, 0, 0.34, 0, 1, 0.13, 1.58);
        part(red, 0, 0.7, -0.68, 1, 0.84, 0.16);
        for (const s of signs) part(0x7c401d, s * 0.44, 0.2, 0, 0.09, 0.4, 1.6);
      } else {
        part(dark, 0, 0.86, 0, 2.35, 0.58, 1.45);
        for (let k = -8; k <= 8; k++)
          part(white, k * 0.12, 0.72, 0.83, 0.104, 0.11, 0.26);
        for (const s of signs) part(dark, s * 0.94, 0.31, 0, 0.16, 0.62, 1.05);
      }
    }
    stuff.flush();
    foam.flush();
    const y = -me.z * slope;
    view(
      me.x * 0.72,
      y + 7,
      me.z + 8,
      me.x * 0.52,
      y + 1 + 3 * slope,
      me.z - 4,
      67,
    );
  };
}
function skydive(root: T.Group): Frame {
  const plane = group(root);
  drum(plane, white, 0, 0, 0, 1, 10).rotation.z = Math.PI / 2;
  box(plane, 0x8cacc0, 0, 0, 0, 2, 0.34, 15);
  box(plane, red, -4, 1, 0, 1.6, 2, 0.27);
  for (let i = -3; i <= 3; i++)
    box(plane, dark, i, 0.12, 0.98, 0.44, 0.47, 0.1);
  for (const sign of signs)
    drum(plane, dark, 0, -0.47, sign * 4, 0.62, 2.8).rotation.z = Math.PI / 2;
  batchRigid(plane);
  const streak = instances(root, 150),
    cloud = instances(root, 160, new T.IcosahedronGeometry(1, 1)),
    packs = instances(root, 50);
  const rings = instances(
    root,
    5,
    new T.TorusGeometry(13, 0.13, 6, 56).rotateX(Math.PI / 2),
  );
  const sails = instances(
    root,
    10,
    new T.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2),
  );
  return (m, players, me, t) => {
    skybox(0x60b7ee, 22, 66, 0xffefcf);
    const open = m.shared.tiles[3],
      u = t % (55 / 3);
    plane.position.set(-6 + u * 1.5, 3 + u * 0.48, -11 - u);
    for (let i = 0; i < 17; i++) {
      const r = 0.48 + i * 0.044;
      cloud.add(
        i < 5 ? (i % 2 ? red : gold) : 0x515362,
        plane.position.x - i * 0.52,
        plane.position.y + i * 0.24 + Math.sin(9 * t + i) * 0.3,
        plane.position.z + 4,
        r,
        r,
        r,
      );
    }
    for (let i = 0; i < 130; i++) {
      const x = roll(51, i) * 42 - 21,
        z = roll(49, i) * 36 - 18,
        y = ((t * 14 + roll(55, i) * 56) % 56) - 37;
      if (Math.abs(x) > 11 || Math.abs(z) > 9)
        cloud.add(0xe6f8ff, x, y, z, 3.8, 1.3, 2.5);
      streak.add(0xc8eeff, x, y, z, 0.026, 1.75, 0.026);
    }
    for (let i = 0; i < 5; i++)
      rings.add(
        i % 2 ? white : gold,
        0,
        ((t * 14 + 12 * i) % 60) - 52,
        0,
        1,
        1,
        0.81,
      );
    function pack(x: number, y: number, z: number) {
      packs.add(0xff620c, x, y, z, 0.92, 0.88, 0.53);
      packs.add(white, x, y, z, 0.22, 0.92, 0.56);
      packs.add(white, x, y, z, 0.96, 0.2, 0.56);
    }
    for (const o of m.shared.ore)
      if (!open) pack(o.x, 0.92 + Math.sin(t * 5 + o.index) * 0.2, o.z);
    for (const p of players)
      if (!p.out && !p.spectator && p.sim?.origin) {
        if (open) {
          sails.add(colors[p.id], p.x, p.y + 2.35, p.z, 1.68, 1.1, 1.68);
          for (const s of signs)
            streak.add(white, p.x + s * 0.7, p.y + 1.23, p.z, 0.04, 2.25, 0.04);
        } else pack(p.x, p.y + 1.17, p.z);
      }
    cloud.flush();
    streak.flush();
    rings.flush();
    packs.flush();
    sails.flush();
    view(
      me.x * 0.25,
      21,
      14 + me.z * 0.22,
      me.x * 0.18,
      0,
      me.z * 0.22,
      frame(29, 24, 24),
    );
  };
}
function stadium(root: T.Group): Frame {
  const field = group(root);
  box(field, 0x865037, 0, -0.24, 0, 30, 0.48, 24);
  for (let i = 0; i < 18; i++) {
    const track = mesh(
      field,
      new T.RingGeometry(2.8, 2.94, 40, 1, 0, 4.7),
      0x603929,
      roll(45, i) * 18 - 9,
      0.01 + i * 0.001,
      roll(33, i) * 12 - 6,
    );
    track.rotation.set(-Math.PI / 2, 0, i);
  }
  for (const s of signs) {
    for (let i = -13; i <= 13; i++)
      drum(field, i % 4 ? dark : red, i, 0.39, s * 10.45, 0.53, 0.78);
    for (let i = -10; i <= 10; i++)
      drum(field, i % 4 ? dark : white, s * 13.45, 0.39, i, 0.53, 0.78);
    for (let j = 0; j < 6; j++) {
      box(
        field,
        j % 2 ? 0x733125 : 0x364058,
        0,
        j * 0.63,
        s * (12 + j),
        34,
        0.68,
        1.1,
      );
      box(field, steel, s * (15 + j), j * 0.63, 0, 1.1, 0.68, 23);
    }
    for (const k of signs) {
      const x = s * 14,
        z = k * 11;
      drum(field, steel, x, 4, z, 0.15, 8);
      box(field, dark, x, 8, z, 3.2, 1.65, 0.24);
      for (let i = -2; i <= 2; i++)
        for (const j of signs)
          neon(
            field,
            white,
            x + i * 0.6,
            8 + j * 0.36,
            z - k * 0.16,
            0.5,
            0.5,
            0.15,
          );
    }
  }
  batchRigid(field);
  const cars = colors.map((c) => {
    const car = group(root);
    box(car, dark, 0, 0.4, 0, 1.56, 0.36, 2.25);
    box(car, c, 0, 0.7, 0, 1.6, 0.46, 2.26);
    box(car, 0x182535, 0, 1.04, -0.17, 1.31, 0.55, 1.21);
    box(car, c, 0, 1.34, -0.17, 1.37, 0.13, 1.27);
    box(car, white, 0, 1.414, -0.17, 0.23, 0.025, 1.27);
    box(car, white, 0, 0.95, 0.77, 0.23, 0.04, 0.68);
    for (const side of signs) {
      box(car, steel, 0, 0.48, side * 1.17, 1.77, 0.27, 0.15);
      box(car, steel, side * 0.82, 0.7, 0, 0.1, 0.29, 1.04);
      neon(car, 0xffe6a8, side * 0.52, 0.78, 1.14, 0.33, 0.2, 0.08);
      neon(car, red, side * 0.52, 0.78, -1.14, 0.35, 0.18, 0.08);
      for (const k of signs) {
        drum(
          car,
          0x141521,
          side * 0.81,
          0.38,
          k * 0.73,
          0.38,
          0.28,
        ).rotation.z = Math.PI / 2;
        drum(car, steel, side * 0.96, 0.38, k * 0.73, 0.21, 0.04).rotation.z =
          Math.PI / 2;
        box(car, steel, side * 0.64, 1.1, k * 0.53 - 0.17, 0.09, 0.52, 0.1);
      }
    }
    batchRigid(car);
    return car;
  });
  const smoke = instances(root, 100, new T.DodecahedronGeometry(1)),
    barrels = instances(root, 24, new T.CylinderGeometry(0.5, 0.5, 1, 12));
  return (m, players, me, t) => {
    skybox(0x252139, 28, 58, 0xffe5bf);
    cars.forEach((c) => (c.visible = false));
    for (const p of players) {
      const c = cars[p.id];
      if (!c || p.out || !p.sim || p.spectator) continue;
      c.visible = true;
      c.position.set(p.x, 0, p.z);
      c.rotation.y = p.sim.angle;
      const ax = Math.sin(c.rotation.y),
        az = Math.cos(c.rotation.y);
      for (let i = 0; i < 8; i++) {
        const u = (i / 8 + t * 1.6) % 1,
          r = 0.14 + 0.25 * u;
        if (p.sim.hp <= 2)
          smoke.add(
            p.sim.hp === 1 && u < 0.36 ? 0xff6512 : 0x4d4647,
            p.x + ax * 0.68,
            1 + 2 * u,
            p.z + az * 0.68,
            r,
            r,
            r,
          );
        if (p.sim.charge && i < 2)
          smoke.add(
            0x47e9ff,
            p.x - ax * (1.3 + 0.44 * i),
            0.43,
            p.z - az * (1.3 + 0.44 * i),
            0.25,
            0.25,
            0.25,
          );
      }
    }
    for (const { x, z } of m.shared.ore) {
      barrels.add(red, x, 0.62, z, 1.03, 1.24, 1.03);
      for (const k of signs)
        barrels.add(dark, x, 0.62 + k * 0.4, z, 1.09, 0.12, 1.09);
      barrels.add(gold, x, 0.62, z, 1.06, 0.22, 1.06);
    }
    barrels.flush();
    smoke.flush();
    view(0, 27, 17, 0, 0, 0, frame(34, 28, 30));
  };
}
function scaffold(root: T.Group): Frame {
  const pit = group(root);
  neon(pit, 0xef4312, 0, -5, 0, 44, 0.3, 44);
  for (const s of signs) {
    for (let i = -10; i <= 10; i++) {
      box(pit, i % 2 ? dark : gold, i, -1, s * 10, 0.98, 1.2, 0.43);
      box(pit, i % 2 ? dark : gold, s * 10, -1, i, 0.43, 1.2, 0.98);
    }
    for (const k of signs) {
      for (const off of signs)
        box(pit, steel, 10 * s + 0.46 * off, 1, 10 * k, 0.19, 12, 0.26);
      for (let j = 0; j < 10; j++)
        box(pit, gold, 10 * s, j - 3, 10 * k, 0.13, 1.38, 0.19).rotation.z =
          j % 2 ? 0.76 : -0.76;
      neon(pit, red, 10 * s, 7.2, 10 * k, 0.46, 0.36, 0.46);
    }
  }
  batchRigid(pit);
  hazeLamp(root, 0, -2.8, 0, 0xff6611, 13);
  const tiles = instances(root, 600),
    sticks = instances(root, 50),
    embers = instances(root, 100, new T.IcosahedronGeometry(0.08));
  const rings = instances(
    root,
    90,
    new T.TorusGeometry(1, 0.044, 6, 36).rotateX(Math.PI / 2),
  );
  let last: number[] = [],
    blasts: { i: number; t: number }[] = [];
  return (m, _, me, t) => {
    skybox(0x412a36, 20, 51, 0xffe3bf);
    if (t < 0.1) {
      last = [];
      blasts = [];
    }
    for (let i = 0; i < 72; i++) {
      const state = m.shared.tiles[i],
        { x, y, z } = slab(i);
      if (state === 2) {
        if (last[i] === 1) blasts.push({ i, t });
        continue;
      }
      const burning = state === 1;
      const c = burning
        ? Math.sin(t * 23) > 0
          ? 0xffb52b
          : 0xec4b12
        : i < 36
          ? 0x93654a
          : 0xaeb9bb;
      const cut =
        y > me.y && Math.abs(x - me.x) < 3.4 && z > me.z - 2 && z < me.z + 5;
      if (!cut) {
        tiles.add(c, x, y - 0.19, z, 2.39, 0.38, 2.39);
        for (const k of signs) {
          tiles.add(dark, x + k * 0.98, y - 0.4, z, 0.2, 0.23, 2.46);
          tiles.add(
            burning ? 0x602725 : gold,
            x,
            y + 0.012,
            z + k * 0.99,
            1.91,
            0.026,
            0.076,
          );
          if (burning)
            tiles.add(
              0x542131,
              x + 0.21 * k,
              y + 0.025,
              z + 0.46 * k,
              0.11,
              0.04,
              1.2,
              k * 0.61,
            );
        }
      }
      if (i < 36) tiles.add(steel, x, -2.5, z, 0.39, 4.6, 0.39);
      else if (!cut) tiles.add(steel, x + 1, 1.35, z + 1, 0.17, 2.83, 0.17);
    }
    last = m.shared.tiles.slice();
    blasts = blasts.filter((a) => t - a.t < 0.42 && a.t <= t);
    for (const a of blasts) {
      const { x, y, z } = slab(a.i),
        r = 0.3 + (t - a.t) * 7;
      rings.add(0xffcb49, x, y + 0.3, z, r, 1, r);
    }
    for (const b of m.bullets as Dynamite[]) {
      const { x, y, z } = fuse(b);
      sticks.add(red, b.x, y, b.z, 0.24, 0.25, 0.82, t * 9);
      sticks.add(white, b.x, y, b.z, 0.27, 0.27, 0.17, t * 9);
      embers.add(gold, b.x, y + 0.24, b.z, 2, 2, 2);
      rings.add(0xff5d26, x, b.tier * 3.2 + 0.07, z, 2.2, 1, 2.2);
    }
    for (let i = 0; i < 80; i++)
      embers.add(
        gold,
        roll(72, i) * 20 - 10,
        -5 + ((i * 0.19 + t * 1.7) % 7),
        roll(93, i) * 20 - 10,
        0.6,
        1.5,
        0.6,
      );
    tiles.flush();
    sticks.flush();
    embers.flush();
    rings.flush();
    view(0, 23, 14, 0, 1.5, 0, frame(23, 22, 23));
  };
}
export function actionStage(game: ActionGame, root: T.Group): Frame {
  switch (game) {
    case "train_heist":
      return express(root);
    case "sinking_ship":
      return linerStage(root);
    case "sky_drop":
      return skydive(root);
    case "derby":
      return stadium(root);
    case "demolition":
      return scaffold(root);
  }
}
