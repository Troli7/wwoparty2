import * as T from "three";
import { box, group, mesh, batchRigid, sky, sun } from "./world";
import {
  type Festival,
  beats,
  rune,
  target,
  iceGoal,
  pad,
  descent,
  flag,
  skiHazard,
  patrol,
  memory,
  roll,
} from "./festival";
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
const brass = 0xc99756,
  coal = 0x23212a,
  steel = 0x445260;
export function sign(
  g: T.Group,
  text: string,
  x: number,
  y: number,
  z: number,
  width: number,
  fg = "#ffe1a0",
  bg = "#191d25",
) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = fg;
  ctx.lineWidth = 4;
  ctx.strokeRect(7, 7, 498, 114);
  ctx.fillStyle = fg;
  ctx.font = "bold 72px Georgia";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 256, 67, 466);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  const o = new T.Mesh(
    new T.PlaneGeometry(width, width * 0.25),
    new T.MeshBasicMaterial({ map }),
  );
  o.position.set(x, y, z);
  g.add(o);
  return o;
}
export function hazeLamp(
  g: T.Group,
  x: number,
  y: number,
  z: number,
  c: number,
  r: number,
) {
  const lamp = new T.PointLight(c, r * 2.7, r, 2);
  lamp.position.set(x, y, z);
  g.add(lamp);
  return lamp;
}
function disc(
  g: T.Group,
  r: number,
  c: number,
  x: number,
  y: number,
  z: number,
  h = 0.1,
) {
  return mesh(g, new T.CylinderGeometry(r, r, h, 32), c, x, y, z);
}
function yard(root: T.Group, tint: number, rock: boolean) {
  const m = group(root);
  box(m, 0x27232a, 0, -0.43, 0, 32, 0.72, 22);
  for (let i = -12; i <= 12; i++)
    for (let j = -9; j <= 9; j++) {
      const o = box(m, tint, i, -0.102, j, 0.986, 0.2, 0.986);
      o.material.color.multiplyScalar(0.73 + roll(i, j) * 0.4);
    }
  for (const s of [-1, 1]) {
    for (let i = -6; i <= 6; i++) {
      const h = rock ? 1 + roll(i, s) * 2.5 : 0.62;
      box(m, steel, s * 11.24, h / 2 - 1, i * 1.52, 1.58, h + 2, 1.49);
      box(m, brass, s * 11.24, h + 0.03, i * 1.52, 1.6, 0.09, 1.51);
      if (i % 3 === 0)
        neon(root, 0xffac4c, 10.48 * s, 1.4, i * 1.52, 0.25, 0.66, 0.24);
    }
    for (let i = -8; i <= 8; i++) {
      const h = s > 0 ? 0.25 : 2.5 + roll(i, 1) * 2;
      box(m, coal, i * 1.48, h / 2 - 1, s * 9.67, 1.45, h + 2, 1.5);
      box(m, steel, i * 1.48, h, s * 9.67, 1.46, 0.13, 1.56);
      if (s < 0) box(m, brass, i * 1.48, 1.45, -8.89, 0.16, 2.9, 0.12);
    }
    hazeLamp(root, s * 9, 2, 0, 0xff7c36, 8);
  }
  batchRigid(m);
}
function side(root: T.Group, mode: Festival) {
  const g = group(root);
  const space = mode === "lunar",
    wood = mode === "bow";
  if (space) {
    const stars = instances(root, 330, new T.OctahedronGeometry(1));
    for (let i = 0; i < 320; i++)
      stars.add(
        i % 4 ? 0xf9edd3 : 0x729fee,
        roll(i, 1) * 100 - 50,
        roll(i, 2) * 45 - 20,
        -18 - roll(i, 3) * 10,
        0.074,
        0.074,
        0.074,
      );
    stars.flush();
    const moon = mesh(
      g,
      new T.IcosahedronGeometry(5, 2),
      0x46699c,
      -11,
      11,
      -14,
    );
    moon.scale.x = 1.19;
  } else {
    box(g, wood ? 0x3c5044 : 0x282534, 0, 6, -6, 38, 19, 0.4);
    for (let i = -6; i <= 6; i++) {
      const x = i * 2.6;
      box(g, wood ? 0x614133 : steel, x, 6, -5.7, 0.3, 18, 0.58);
      if (!wood)
        for (let y = 0; y < 16; y += 1)
          box(g, 0x393844, x + 1.3, y, -5.75, 2.45, 0.95, 0.18);
      if (wood)
        for (let j = 0; j < 3; j++)
          mesh(
            g,
            new T.ConeGeometry(2 - j * 0.34, 5, 7),
            [0x1b362d, 0x27483a, 0x385540][j],
            x,
            1.4 + j * 1.8 + roll(1, i),
            -4.1,
          );
    }
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 36; i++) {
      const h = roll(s, i) * 2;
      mesh(
        g,
        new T.IcosahedronGeometry(0.6 + h, 0),
        space ? 0x595664 : wood ? 0x514339 : 0x33303c,
        s * (10 + roll(s, 20 + i) * 4),
        i * 0.46,
        -2,
      );
    }
    if (!wood && !space) {
      box(g, coal, s * 9.36, 5.75, 0, 0.63, 12.5, 1.4);
      neon(root, 0xff813e, s * 9, 5.75, 0.2, 0.07, 12, 0.14);
      hazeLamp(root, s * 8, 5, 1, 0xff7935, 7);
    }
  }
  box(g, space ? 0x6a6275 : wood ? 0x766043 : coal, 0, -0.55, 0, 38, 1.1, 14);
  for (let i = -18; i < 18; i++)
    mesh(
      g,
      new T.IcosahedronGeometry(0.52 + roll(3, i), 0),
      space ? 0x686778 : 0x39303a,
      i,
      -0.59,
      -1.7,
    );
  batchRigid(g);
}
function sideCam(space = false) {
  skybox(space ? 0x070b1f : 0x282633, 25, 55, space ? 0x9caaff : 0xffcf96);
  view(0, 7.2, 22, 0, 5.65, 0, frame(23, 15.4, 22));
}
export function festivalStage(game: Festival, root: T.Group): Frame {
  if (game === "ink" || game === "mine" || game === "watch") {
    const mining = game === "mine",
      watch = game === "watch";
    yard(root, mining ? 0x49332e : watch ? 0x5b5853 : 0x433d48, mining);
    const pieces = instances(root, 220);
    const gems = instances(root, 36, new T.OctahedronGeometry(1));
    if (mining) {
      disc(root, 1.72, brass, 0, 0.012, 0);
      disc(root, 1.56, coal, 0, 0.065, 0);
      const cart = group(root);
      for (const s of [-1, 1]) {
        for (const i of [-1, 1])
          box(cart, 0x958271, s * 8.15 + i * 0.53, 0.044, 0, 0.1, 0.063, 17);
        for (let i = -8; i <= 8; i++)
          box(cart, 0x32201b, s * 8.15, 0.016, i, 1.67, 0.04, 0.32);
      }
      batchRigid(cart);
      sign(root, "BANK", 0, 0.18, 0, 2.42).rotation.x = -1.57;
      hazeLamp(root, 0, 2, 0, 0xffbb33, 6);
    }
    if (mining) {
      const shards = instances(root, 160, new T.OctahedronGeometry(1));
      for (const s of [-1, 1])
        for (let i = 0; i < 42; i++) {
          const x = s * (10.65 + roll(s, i) * 0.87),
            z = (roll(s, i + 67) - 0.5) * 17;
          shards.add(
            i % 3 ? 0x86523b : 0xec933a,
            x,
            1.04,
            z,
            0.59,
            roll(i, 6) * 2.54,
            0.48,
          );
        }
      shards.flush();
      for (const s of [-1, 1]) {
        const cart = group(root, s * 8.15, 0.42, s * 6.57);
        box(cart, coal, 0, 0, 0, 1.45, 0.76, 1.97);
        for (let i = -1; i <= 1; i++)
          mesh(
            cart,
            new T.IcosahedronGeometry(0.43, 0),
            0xb0732e,
            0.16 * i,
            0.44,
            0.49 * i,
          );
        batchRigid(cart);
      }
    }
    const guard = group(root, 0, 0.2, -8.25);
    guard.visible = watch;
    if (watch) {
      const helmet = mesh(
        guard,
        new T.IcosahedronGeometry(1.07, 1),
        steel,
        0,
        1,
        0,
      );
      helmet.scale.set(1.2, 1.06, 1);
      for (const i of [-1, 1])
        box(guard, coal, i * 0.86, 0.85, 0.39, 0.45, 0.86, 0.92);
    }
    const warning = watch
      ? neon(root, 0x2def9c, 0, 0.12, -7.55, 19, 0.15, 0.43)
      : null;
    const visor = watch
      ? neon(guard, 0xff3333, 0, 1.26, 0.94, 1.71, 0.31, 0.31)
      : null;
    const scan = watch ? hazeLamp(root, 0, 2, 0, 0xff2424, 15) : null;
    if (watch) {
      const detail = group(root);
      for (const s of [-1, 1]) {
        for (let n = -5; n <= 5; n++) {
          box(detail, brass, s * 5.9, 0.015, n * 1.42, 0.12, 0.02, 1.3);
          box(detail, 0x653436, s * 8.5, 0.045, n * 1.42, 3, 0.04, 1.37);
        }
        for (let j = 0; j < 3; j++)
          box(detail, brass, 0, 0.04, s * (7.3 + j * 0.24), 12, 0.07, 0.12);
      }
      batchRigid(detail);
    }
    return (m, p, me, t) => {
      skybox(
        mining ? 0x241622 : 0x292e3b,
        27,
        51,
        mining ? 0xfca969 : 0xffe6cc,
      );
      view(0, 23, watch ? 11 : 7, 0, 0, 0.92, frame(25, watch ? 21 : 18, 24));
      if (game === "ink") {
        m.shared.tiles.forEach((v, i) =>
          pieces.add(
            v < 0 ? 0x73737d : colors[v],
            ((i % 16) - 7.5) * 1.3,
            0.012,
            (Math.floor(i / 16) - 4.5) * 1.3,
            1.25,
            0.085,
            1.25,
          ),
        );
        pieces.flush();
      } else if (mining) {
        for (const o of m.shared.ore)
          gems.add(
            0xffba24,
            o.x,
            0.6 + 0.11 * Math.sin(t * 4 + o.x),
            o.z,
            0.38,
            0.6,
            0.38,
            t * 2,
          );
        for (const q of p)
          if (q.sim!.progress)
            gems.add(
              0xffc333,
              q.x,
              1.83,
              q.z,
              0.14 + 0.036 * q.sim!.progress,
              0.26,
              0.18,
              t,
            );
        gems.flush();
      } else {
        const phase = patrol(m.seed, t),
          c = [0x31ffae, 0xffb629, 0xff2311][phase];
        guard.rotation.y = phase === 2 ? 0 : Math.sin(t * 2) * 0.82;
        visor!.material.emissive.setHex(c);
        scan!.color.setHex(c);
        scan!.intensity = phase === 2 ? 125 : 35;
        scan!.position.z = 4 * Math.sin(t * 4);
        warning!.material.emissive.setHex(c);
        for (let j = -7; j <= 7; j++)
          for (const s of [-1, 1])
            pieces.add(c, s * 6.2, 0.12, j, 0.31, 0.09, 0.75);
        pieces.flush();
      }
    };
  }
  if (game === "ski") {
    const pines = instances(root, 260, new T.ConeGeometry(1, 1, 7)),
      snow = instances(root, 430),
      flakes = instances(root, 180, new T.OctahedronGeometry(1));
    const ground = box(root, 0xc0d4ef, 0, -0.24, 0, 70, 0.46, 100);
    return (m, players, me, t) => {
      const d = descent(t);
      skybox(0xb1c3e3, 17, 47, 0xffeee0);
      view(me.x * 0.52, 9, 10 - d, me.x * 0.25, 0, -d - 5, 64);
      ground.position.z = -d;
      ground.position.y = -0.24;
      for (let j = Math.floor(d / 2) - 5; j < d / 2 + 26; j++) {
        for (const s of [-1, 1]) {
          const x = s * (9.8 + roll(m.seed, j) * 5),
            h = 2 + roll(m.seed + 1, j) * 4;
          pines.add(0x25424b, x, h / 2, -j * 2, 1.68, h, 1.68);
          pines.add(0xeff4ff, x, h * 0.76, -j * 2, 1.19, h * 0.7, 1.19);
          snow.add(0x42546c, s * 8.25, 0.32, -j * 2, 0.1, 0.7, 0.1);
          snow.add(0xa73536, s * 8.25, 0.54, -j * 2, 0.076, 0.25, 2);
        }
      }
      for (
        let j = Math.max(0, Math.floor((d - 20) / 12));
        j <= d / 12 + 3;
        j++
      ) {
        const x = flag(m.seed, j),
          z = -14 - j * 12,
          w = Math.max(1.05, 1.88 - t * 0.021);
        for (const k of [-1, 1]) {
          snow.add(0x263e59, x + k * w, 1, z, 0.1, 2.1, 0.1);
          snow.add(
            j % 2 ? 0xdf3e2e : 0x1d61c7,
            x + k * (w + 0.55),
            1.69,
            z,
            1.1,
            0.65,
            0.085,
          );
        }
        snow.add(0x77bbde, x, 0.012, z, 2 * w, 0.03, 0.17);
        const haz = skiHazard(m.seed, j);
        pines.add(0x4b5868, haz.x, 0.65, haz.z, 1.15, 1.3, 1.15);
        snow.add(0xdbe8f8, haz.x, 1.25, haz.z, 0.72, 0.35, 0.72);
      }
      for (const q of players)
        if (!q.out)
          for (const k of [-1, 1])
            snow.add(
              colors[q.id],
              q.x + k * 0.15,
              0.041,
              q.z,
              0.115,
              0.08,
              1.56,
              q.face,
            );
      for (let i = 0; i < 155; i++)
        flakes.add(
          0xffffff,
          roll(m.seed, i) * 34 - 17,
          12 - ((i * 7.9 + t * 3) % 12),
          -d + 10 - ((i * 7.36) % 32),
          0.034,
          0.034,
          0.034,
        );
      flakes.flush();
      snow.flush();
      pines.flush();
    };
  }
  if (game === "curl") {
    yard(root, 0x697f9b, false);
    const ring = group(root);
    for (const [i, r] of [3, 1.85, 0.95].entries())
      disc(
        ring,
        r,
        [0xa42f3d, 0xf6ede4, 0x2263ad][i],
        0,
        0.04 + i * 0.032,
        0,
        0.034,
      );
    const stones = colors.map((c) => {
      const g = group(root);
      disc(g, 0.56, coal, 0, 0.16, 0, 0.32);
      disc(g, 0.53, c, 0, 0.37, 0, 0.15);
      box(g, brass, 0, 0.55, 0, 0.55, 0.18, 0.16);
      batchRigid(g);
      return g;
    });
    const line = instances(root, 15);
    return (m, players, me, t) => {
      skybox(0x262538, 27, 54, 0xe2edff);
      view(0, 24, 7, 0, 0, 0.53, frame(25, 22, 24));
      const goal = iceGoal(m.seed, Math.floor(t / 8));
      ring.position.set(goal.x, 0, goal.z);
      stones.forEach((g) => (g.visible = false));
      players.forEach((p) => {
        const o = stones[p.id];
        o.visible = true;
        o.position.set(p.x, 0, p.z);
      });
      if (!me.sim!.fall)
        for (let i = 1; i <= 13; i++)
          line.add(
            0xffdb7d,
            me.x + i * 0.52 * Math.sin(me.face),
            0.19,
            me.z - i * 0.52 * Math.cos(me.face),
            0.09,
            0.075,
            0.22,
            -me.face,
          );
      line.flush();
    };
  }
  if (game === "lunar") {
    side(root, game);
    const base = group(root),
      ship = group(root);
    box(base, coal, 0, 0.05, 0, 3.3, 0.16, 2);
    neon(base, 0xffac25, 0, 0.16, 0.84, 3.3, 0.08, 0.23);
    for (const s of [-1, 1]) {
      box(ship, brass, s * 0.47, -0.26, 0, 0.11, 0.73, 0.11).rotation.z =
        s * 0.52;
      box(ship, 0xb7bfca, s * 0.66, -0.55, 0, 0.38, 0.08, 0.45);
      box(ship, steel, s * 0.46, 0.1, 0, 0.22, 0.52, 0.33);
      neon(base, 0xffaa44, s * 1.63, 0.32, 0, 0.11, 0.47, 0.11);
    }
    mesh(ship, new T.IcosahedronGeometry(0.52, 1), 0xcacdd6);
    box(ship, 0x18354e, 0, 0.14, 0.395, 0.59, 0.22, 0.19);
    batchRigid(ship);
    const jet = glow(
      mesh(ship, new T.ConeGeometry(0.19, 0.89, 8), 0x62deff, 0, -0.83, 0),
      0x19bbee,
    );
    jet.rotation.z = Math.PI;
    return (m, p, me, t) => {
      sideCam(true);
      const s = me.sim!;
      base.position.x = pad(m.seed, s.progress);
      ship.position.set(me.x, me.y, 0);
      ship.rotation.z = me.face;
      jet.visible = s.fall;
      jet.scale.y = 0.7 + 0.3 * Math.sin(t * 45);
    };
  }
  if (game === "bow") {
    side(root, game);
    const bow = group(root, -8, 1.6),
      bull = group(root, 7.4, 4);
    mesh(bow, new T.TorusGeometry(1, 0.069, 5, 24, 2.2), brass).rotation.z =
      -1.1;
    box(bow, 0xeee9bf, 0.46, 0, 0, 0.023, 1.8, 0.025);
    const shaft = group(root);
    box(shaft, 0xffd989, 0, 0, 0, 1.15, 0.06, 0.06);
    mesh(shaft, new T.ConeGeometry(0.14, 0.37, 5), 0xf5dfaa, 0.53).rotation.z =
      -1.57;
    for (const [i, r] of [1.46, 1.13, 0.77, 0.46].entries()) {
      const o = disc(
        bull,
        r,
        [0xca4e29, 0xf4e8cc, 0x283244, 0xffbf22][i],
        0,
        0,
        i * 0.08,
      );
      o.rotation.x = 1.57;
    }
    bull.rotation.y = -0.46;
    const preview = instances(root, 8);
    return (m, p, me, t) => {
      sideCam();
      const s = me.sim!;
      bull.position.y = target(m.seed, t);
      bow.rotation.z = s.angle;
      shaft.position.set(me.x, me.y, 0.45);
      shaft.rotation.z = s.fall ? Math.atan2(s.vy, s.vx) : s.angle;
      if (!s.fall)
        for (let i = 2; i <= 7; i++)
          preview.add(
            0xffbc41,
            -8 + Math.cos(s.angle) * i * 0.56,
            1.6 + Math.sin(s.angle) * i * 0.56,
            0.25,
            0.09,
            0.09,
            0.1,
          );
      preview.flush();
    };
  }

  side(root, game);
  if (game === "shield") {
    const wall = instances(root, 160),
      ball = glow(
        mesh(root, new T.IcosahedronGeometry(0.23, 1), 0xffcb43),
        0xffbc22,
      ),
      bat = group(root);
    box(bat, steel, 0, 0.59, 0, 3, 0.44, 1);
    neon(bat, 0x55ffee, 0, 0.82, 0, 3, 0.1, 1);
    for (const i of [-1, 1])
      box(bat, brass, i * 1.35, 0.61, 0, 0.25, 0.56, 1.05);
    neon(root, 0xff6532, 0, 0, 0.32, 18, 0.09, 0.3);
    return (m, players, me, t) => {
      sideCam();
      const s = me.sim!;
      bat.position.x = me.x;
      bat.scale.x = s.guard > 0 ? 1.63 : 1;
      ball.position.set(s.levels[0], s.levels[1], 0);
      for (let j = 0; j < 27; j++)
        if (!s.levels.includes(j, 2)) {
          const x = -8 + (j % 9) * 2,
            y = 8.42 + Math.floor(j / 9) * 0.85;
          wall.add(
            [0x2989a1, 0xb86538, 0xcfa560][Math.floor(j / 9)],
            x,
            y,
            0,
            1.94,
            0.76,
            0.83,
          );
          wall.add(0xffcc75, x, y + 0.31, 0.42, 1.86, 0.05, 0.038);
        }
      wall.flush();
    };
  }
  const forge = game === "forge";
  if (!forge) {
    const shrine = group(root);
    for (const s of [-1, 1])
      for (let j = 0; j < 7; j++) {
        box(shrine, 0x40525d, s * 7.9, 1.1 + j * 1.6, 0.67, 1.24, 1.53, 0.81);
        mesh(
          shrine,
          new T.OctahedronGeometry(0.39),
          0x59deca,
          s * 7.9,
          1.1 + j * 1.6,
          1.11,
        );
      }
    batchRigid(shrine);
  }
  const keys = Array.from("ASDF").map((k, i) => {
    const x = (i - 1.5) * 3.35;
    const base = box(
      root,
      0x373741,
      x,
      forge ? 2.36 : 5.7,
      0,
      2.88,
      forge ? 1.32 : 4.5,
      0.87,
    );
    sign(root, k, x, forge ? 2.36 : 5.7, 0.46, 2.68);
    for (const j of [-1, 1]) {
      box(root, brass, x + j * 1.52, 6, 0, 0.087, 11, 0.24);
      if (!forge)
        mesh(
          root,
          new T.OctahedronGeometry(0.36),
          brass,
          x,
          5.7 + j * 1.45,
          0.62,
        );
    }
    return base;
  });
  const bars = instances(root, 90);
  if (forge) neon(root, 0xffc241, 0, 3.55, 0, 13.4, 0.09, 0.35);
  const furnaces = group(root);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 8; i++) {
      box(
        furnaces,
        i % 2 ? steel : coal,
        s * 7.9,
        0.65 + i * 1.48,
        -0.4,
        1.27,
        1.4,
        1.5,
      );
      neon(
        root,
        forge ? 0xff7312 : 0x48c6db,
        s * 7.9,
        0.65 + i * 1.48,
        0.37,
        0.73,
        0.147,
        0.08,
      );
    }
  }
  batchRigid(furnaces);
  return (m, p, me, t) => {
    sideCam();
    if (!forge) {
      sun.color.setHex(0x91ceff);
      sky.color.setHex(0x7d89bf);
    }
    const s = me.sim!,
      a = memory(m.seed, t);
    keys.forEach((base, i) => {
      const active = forge
        ? s.guard > 0 && i === rune(m.seed, s.progress)
        : a.active === i || (s.guard > 0 && s.vx === i);
      base.material.emissive.setHex(
        active
          ? forge
            ? 0xff7108
            : 0x1de6b9
          : s.delay > 0 || s.fall
            ? 0x791b16
            : 0x131320,
      );
      base.position.z = active ? 0.012 : 0;
    });
    if (forge)
      for (let i = s.progress + 1; i <= s.progress + 9; i++) {
        const y = 3.55 + (beats(i) - t) * 4.7,
          x = (rune(m.seed, i) - 1.5) * 3.35;
        if (y > 12.2 || beats(i) > 46) continue;
        bars.add(0xf17d28, x, y, 0, 2.56, 0.66, 0.54);
        bars.add(0xffde90, x, y, 0.3, 2.33, 0.16, 0.03);
      }
    else
      for (let j = 0; j < a.count; j++)
        bars.add(
          j < s.origin ? 0x1dffae : 0x746c72,
          (j - (a.count - 1) / 2) * 0.81,
          2,
          0,
          0.64,
          0.18,
          0.35,
        );
    bars.flush();
  };
}
