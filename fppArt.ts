import * as T from "three";
import { group, box, mesh, batchRigid, camera } from "./world";
import { type Frame, neon, glow, view, skybox, instances } from "./venues";
import { hazeLamp } from "./festivalArt";
import { roll } from "./festival";
import { type Fpp, hoop, railGate, lantern, volley, relic } from "./fpp";

const brass = 0xcb8538,
  gold = 0xffbd36,
  aqua = 0x31ffda,
  iron = 0x253047,
  red = 0xff3929;
function ring(g: T.Group, color: number, r: number, thick: number) {
  return glow(mesh(g, new T.TorusGeometry(r, thick, 6, 36), color), color);
}
function gem(
  g: T.Group,
  c: number,
  x: number,
  y: number,
  z: number,
  r: number,
) {
  const o = glow(mesh(g, new T.OctahedronGeometry(r), c, x, y, z), c);
  o.scale.y = 1.5;
  return o;
}
function cockpit(root: T.Group) {
  const g = group(root);
  for (const d of [-1, 1]) {
    box(g, iron, d * 0.35, -0.32, -0.52, 0.14, 0.15, 0.37).rotation.x = 0.45;
    box(g, brass, d * 0.35, -0.265, -0.61, 0.145, 0.045, 0.09);
    box(g, 0x714137, d * 0.35, -0.22, -0.65, 0.145, 0.13, 0.14);
    for (let i = 0; i < 3; i++)
      box(g, 0xbc7751, d * 0.35, -0.17, -0.68 + i * 0.034, 0.14, 0.054, 0.03);
  }
  batchRigid(g);
  return g;
}
function hold(g: T.Group) {
  g.position.copy(camera.position);
  g.quaternion.copy(camera.quaternion);
}
export function fppStage(game: Fpp, root: T.Group): Frame {
  const set = group(root);
  if (game === "driftshaft") {
    const cart = cockpit(root);
    box(cart, iron, 0, -0.31, -0.71, 1.3, 0.24, 0.055);
    box(cart, brass, 0, -0.19, -0.71, 1.33, 0.038, 0.07);
    for (let i = -1; i <= 1; i++)
      neon(cart, aqua, i * 0.055, -0.24, -0.677, 0.035, 0.012, 0.01);
    const tunnel = group(root);
    box(tunnel, 0x3c3037, 0, -0.15, -29, 12, 0.3, 78);
    for (const d of [-1, 1]) {
      box(tunnel, 0x312438, d * 5.7, 2, -30, 1, 7, 80);
      for (let lane = -1; lane <= 1; lane++)
        box(tunnel, 0x9ca5ab, lane * 2.7 + d * 0.61, 0.09, -29, 0.12, 0.17, 78);
    }
    box(tunnel, 0x231e30, 0, 5.6, -30, 12, 1, 80);
    for (let i = 0; i < 19; i++) {
      const z = 5 - i * 4;
      for (let k = 0; k < 4; k++)
        box(tunnel, 0x715048, 0, 0.01, z - k, 9, 0.09, 0.26);
      box(tunnel, 0x805241, 0, 4.7, z, 11, 0.4, 0.43);
      for (const d of [-1, 1]) {
        box(tunnel, 0x724331, d * 4.74, 2.4, z, 0.39, 5, 0.43);
        box(tunnel, brass, d * 4.18, 4, z, 0.22, 1.8, 0.26).rotation.z =
          d * 0.8;
        neon(tunnel, 0xff9634, d * 4.46, 2.7, z, 0.18, 0.51, 0.22);
        for (let k = 0; k < 3; k++) {
          const rock = mesh(
            tunnel,
            new T.DodecahedronGeometry(0.95),
            0x554458,
            d * 5.23,
            k * 1.6 + 0.38,
            z - 1.8,
          );
          rock.scale.z = 1.9;
          gem(
            tunnel,
            0x38aac7,
            d * 4.65,
            0.48,
            z - 1.3 - k * 0.41,
            0.22 + k * 0.11,
          ).rotation.z = d * 0.43;
        }
      }
    }
    batchRigid(tunnel);
    const gates = Array.from({ length: 3 }, () => {
      const g = group(root),
        walls = [-1, 0, 1].map((l) => {
          const w = group(g, l * 2.7, 0, 0);
          box(w, iron, 0, 1.6, 0, 2.58, 3.2, 0.46);
          for (const y of [0.5, 2.5])
            for (const d of [-1, 1])
              neon(w, red, d * 0.36, y, 0.26, 0.88, 0.13, 0.04).rotation.z =
                d * 0.6;
          return w;
        });
      const beam = group(g);
      box(beam, 0xb44923, 0, 0, 0, 9, 0.83, 0.33);
      for (let i = -8; i <= 8; i++)
        box(beam, iron, i * 0.51, 0, 0.18, 0.24, 0.86, 0.04).rotation.z = 0.34;
      neon(beam, gold, 0, 0.42, 0, 9, 0.07, 0.39);
      const jewel = gem(g, gold, 0, 1.6, 0, 0.36);
      return { g, walls, beam, jewel };
    });
    hazeLamp(root, 0, 3, -4, 0xffa252, 10);
    return (m, _, p, t) => {
      const s = p.sim!;
      skybox(0x291e34, 8, 49, 0xffc583);
      const y = p.y + 0.81;
      view(p.x, y, 0, p.x, y - 0.32, -6, 75);
      hold(cart);
      tunnel.position.z = -p.z % 4;
      gates.forEach(({ g, walls, beam, jewel }, i) => {
        const gate = railGate(m.seed, s.progress + i);
        g.position.z = -gate.distance - p.z;
        walls.forEach(
          (w, k) => (w.visible = gate.kind === 0 && k - 1 !== gate.lane),
        );
        beam.visible = gate.kind !== 0;
        beam.position.y = gate.kind === 1 ? 0.48 : 1.75;
        jewel.position.set(gate.lane * 2.7, [1.4, 1.96, 0.6][gate.kind], 0.56);
        jewel.rotation.y = t * 3;
      });
    };
  }
  if (game === "sunflight") {
    const wing = cockpit(root);
    box(wing, iron, 0, -0.255, -0.67, 1.45, 0.052, 0.054);
    for (const d of [-1, 1]) {
      box(wing, 0xcc4934, d * 0.69, -0.19, -0.72, 0.54, 0.11, 0.44).rotation.z =
        d * 0.27;
      box(wing, brass, d * 0.54, 0.04, -0.73, 0.019, 0.73, 0.02).rotation.z =
        -d * 0.48;
    }
    const land = group(root);
    box(land, 0x3f94af, 0, -7, -45, 160, 1, 320);
    for (let i = 0; i < 55; i++) {
      const j = i % 16;
      const x = (i % 2 ? 1 : -1) * (16 + roll(4, j) * 24),
        z = 12 - i * 3;
      const h = 7 + roll(7, j) * 19;
      mesh(land, new T.ConeGeometry(9, h, 7), 0x526986, x, h / 2 - 7, z);
      mesh(
        land,
        new T.ConeGeometry(3.2, h * 0.36, 7),
        0xffefe2,
        x,
        h * 0.82 - 6.85,
        z,
      );
      for (let k = 0; k < 4; k++) {
        const c = mesh(
          land,
          new T.DodecahedronGeometry(2 + roll(k, j)),
          0xffecdf,
          x + k * 2 - 4,
          9 + h * 0.44,
          z,
        );
        c.scale.set(1.7, 0.67, 1);
      }
    }
    batchRigid(land);
    const sun = glow(
      mesh(root, new T.IcosahedronGeometry(6, 2), 0xffdf91, 14, 18, -65),
      0xffda73,
    );
    const hoops = Array.from({ length: 5 }, () => {
      const g = group(root);
      ring(g, 0x055971, 2.29, 0.21);
      ring(g, aqua, 2.14, 0.095).position.z = 0.13;
      ring(g, gold, 0.74, 0.043);
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        box(
          g,
          brass,
          Math.sin(a) * 2.3,
          Math.cos(a) * 2.3,
          0.14,
          0.26,
          0.55,
          0.22,
        ).rotation.z = -a;
      }
      return g;
    });
    return (m, _, p, t) => {
      skybox(0xf6c29f, 14, 94, 0xffe6cd);
      view(p.x, p.y, 0, p.x, p.y, -8, 76);
      hold(wing);
      wing.rotateZ(-p.sim!.vx * 0.022);
      land.position.z = -p.z % 48;
      sun.position.y = 18 + Math.sin(t * 0.13);
      hoops.forEach((g, i) => {
        const h = hoop(m.seed, p.sim!.progress + i);
        g.position.set(h.x, h.y, -h.distance - p.z);
        g.rotation.z = t * 0.53 + i;
      });
    };
  }

  if (game === "sanctum") {
    for (let i = -5; i < 5; i++)
      for (let j = -5; j < 5; j++)
        box(
          set,
          (i + j) % 2 ? 0x50516a : 0x565872,
          i * 2 + 1,
          -0.12,
          j * 2 + 1,
          1.98,
          0.24,
          1.98,
        );
    for (let k = 0; k < 4; k++) {
      const wall = group(root);
      wall.rotation.y = (k * Math.PI) / 2;
      box(wall, 0x252439, 0, 2, -10, 20, 5, 0.6);
      for (let i = -3; i <= 3; i++) {
        const x = i * 3;
        mesh(
          wall,
          new T.CylinderGeometry(0.42, 0.55, 6, 8),
          0x66627b,
          x,
          3,
          -9.78,
        );
        for (const y of [0.36, 4, 5.7])
          box(wall, brass, x, y, -9.72, 1.12, 0.24, 1.1);
        gem(wall, 0xab67ff, x, 2.8, -9.2, 0.25);
        mesh(
          wall,
          new T.ConeGeometry(1.55, 4 + roll(k, i) * 8, 5),
          0x413c61,
          x,
          7,
          -12,
        );
      }
      box(wall, 0x414157, 0, 5.9, -9.77, 20, 0.43, 1.1);
      neon(wall, gold, 0, 0.13, -9.34, 19, 0.045, 0.05);
      batchRigid(wall);
    }
    const altar = group(root, 0, 0.06, 0);
    ring(altar, gold, 1.65, 0.07).rotation.x = Math.PI / 2;
    ring(altar, gold, 1.28, 0.045).rotation.x = Math.PI / 2;
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      box(
        altar,
        brass,
        Math.sin(a) * 1.46,
        0,
        Math.cos(a) * 1.46,
        0.21,
        0.08,
        0.21,
      ).rotation.y = a + 0.785;
    }
    const crown = gem(root, gold, 0, 2.7, 0, 0.54);
    hazeLamp(root, 0, 2, 0, gold, 8);
    for (const d of [-1, 1]) hazeLamp(root, 5 * d, 3, -4 * d, 0xa65aff, 11);
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8;
      const ray = group(root);
      ray.rotation.y = a;
      for (let j = 0; j < 4; j++)
        box(ray, brass, 0, 0.009, 2.1 + j * 0.43, 0.08, 0.012, 0.27);
      batchRigid(ray);
    }
    batchRigid(set);
    const stones = Array.from({ length: 10 }, () => {
      const g = group(root);
      gem(g, 0xc848ff, 0, 0, 0, 0.38);
      ring(g, 0xff90ff, 0.52, 0.028).rotation.x = 1.05;
      return g;
    });
    const hands = cockpit(root);
    const loot = [-1, 0, 1].map((d) =>
      gem(hands, 0xcd59ff, 0.35 + d * 0.052, -0.118, -0.69, 0.026),
    );
    return (m, _, p, t) => {
      skybox(0x43365c, 7, 33, 0xe6bbff);
      const s = p.sim!;
      view(
        p.x,
        1.28,
        p.z,
        p.x + Math.sin(s.angle),
        1.16,
        p.z - Math.cos(s.angle),
        s.delay ? 86 : 78,
      );
      hold(hands);
      loot.forEach((o, i) => (o.visible = i < s.charge));
      stones.forEach((g, i) => {
        const r = relic(m.seed, i);
        g.visible = !(m.shared.tiles[i] > t);
        g.position.set(r.x, 0.89 + 0.12 * Math.sin(t * 3 + i), r.z);
        g.rotation.y = t * 2 + i;
      });
      crown.rotation.y = t;
      altar.rotation.y = -t * 0.32;
    };
  }

  const fair = game === "fireflies";
  box(set, 0x352638, 0, -0.25, -8, 60, 0.5, 48);
  for (let i = -10; i <= 10; i++) {
    box(set, 0x814436, i * 1.25, 0, -5, 1.23, 0.09, 15);
    const h = 4 + roll(45, i) * 12;
    box(set, 0x2d233b, i * 3, h / 2, -24, 3, h, 4);
    for (let j = 1; j < h - 1; j += 2)
      neon(set, 0xff9556, i * 3, j, -21.96, 1.42, 0.49, 0.06);
    mesh(
      set,
      new T.ConeGeometry(3.3, 2, 4),
      0x14162c,
      i * 3,
      h + 1,
      -24,
    ).rotation.y = 0.785;
    for (const d of [-1, 1]) {
      const x = d * (fair ? 11 : 6),
        z = i * 2;
      box(set, 0x922f34, x, 3, z, 0.29, 6, 0.29);
      box(set, iron, x, 6, z, 3, 0.18, 2.2);
      const lamp = glow(
        mesh(
          set,
          new T.CylinderGeometry(0.31, 0.31, 0.74, 8),
          0xff6833,
          x - d * 0.48,
          5,
          z,
        ),
        0xf94a16,
      );
      for (const y of [4.6, 5.4])
        box(set, brass, lamp.position.x, y, z, 0.55, 0.1, 0.56);
    }
  }
  if (fair) {
    // Scalloped awnings and rows of small prizes behind the shooting lanes.
    for (let k = -2; k <= 2; k++) {
      const x = k * 5.2;
      box(set, 0x312646, x, 3.3, -17, 5.1, 6.6, 0.38);
      for (const d of [-1, 1])
        box(set, brass, x + d * 2.5, 3.4, -16.5, 0.14, 6.8, 0.14);
      for (let i = -4; i <= 4; i++) {
        const c = i % 2 ? 0xa82d46 : 0xf7c990;
        box(set, c, x + i * 0.57, 6.84, -16.3, 0.57, 0.17, 2.5).rotation.x =
          0.31;
        box(set, c, x + i * 0.57, 6.24, -15.12, 0.57, 0.54, 0.12);
        neon(set, gold, x + i * 0.57, 6, -15, 0.09, 0.09, 0.09);
      }
      for (const y of [0.42, 3.1]) {
        box(set, 0x9a4f38, x, y, -16.35, 5, 0.13, 1.22);
        for (let i = -3; i <= 3; i++) {
          const c = i % 2 ? 0x694f93 : 0x286780;
          mesh(
            set,
            new T.CylinderGeometry(0.13, 0.21, 0.45, 6),
            c,
            x + i * 0.65,
            y + 0.3,
            -16.1,
          );
          mesh(
            set,
            new T.IcosahedronGeometry(0.22),
            c,
            x + i * 0.65,
            y + 0.64,
            -16.1,
          );
        }
      }
    }
  } else {
    for (const d of [-1, 1]) box(set, 0x952635, d * 4, 4, -17, 0.64, 8, 0.64);
    for (const y of [6.4, 8]) box(set, 0xbc3826, 0, y, -17, 12, 0.47, 0.68);
    box(set, iron, 0, 8.4, -17, 13, 0.44, 1);
  }
  glow(
    mesh(set, new T.IcosahedronGeometry(3, 2), 0xffdfab, -5, 12, -20),
    0xffce88,
  );
  for (let i = 0; i < 45; i++) {
    const x = i * 0.6 - 13;
    neon(set, i % 2 ? gold : red, x, 7 + 0.012 * x * x, -10, 0.13, 0.24, 0.13);
  }
  batchRigid(set);
  const petals = instances(root, 95, new T.OctahedronGeometry(1));
  function night(t: number) {
    skybox(fair ? 0x262047 : 0x42172f, 10, 38, 0xffac83);
    for (let i = 0; i < 95; i++)
      petals.add(
        0xff8891,
        roll(3, i) * 20 - 10 + Math.sin(t + i),
        10 - ((i * 0.73 + t * 0.73) % 10),
        -roll(6, i) * 18,
        0.056,
        0.025,
        0.045,
        t + i,
      );
    petals.flush();
  }
  if (fair) {
    const gun = group(root);
    box(gun, 0x552c24, 0.25, -0.24, -0.47, 0.115, 0.15, 0.57);
    for (const [z, r, len, c] of [
      [-0.67, 0.065, 0.51, iron],
      [-0.94, 0.075, 0.09, brass],
      [-0.53, 0.074, 0.09, brass],
    ]) {
      mesh(
        gun,
        new T.CylinderGeometry(r, r, len, 10),
        c,
        0.25,
        -0.15,
        z,
      ).rotation.x = Math.PI / 2;
    }
    box(gun, brass, 0.25, -0.076, -0.88, 0.022, 0.052, 0.032);
    const flash = gem(gun, gold, 0.25, -0.15, -1.03, 0.095);
    const targets = Array.from({ length: 8 }, () => {
      const g = group(root);
      const body = mesh(g, new T.SphereGeometry(0.86, 12, 8), aqua);
      for (const d of [-1, 1]) box(g, brass, 0, d * 0.8, 0, 0.7, 0.14, 0.58);
      const cross = group(g);
      for (const d of [-1, 1])
        box(cross, iron, 0, 0, 0.89, 0.19, 1.16, 0.06).rotation.z = d * 0.785;
      const star = gem(g, 0xfff8a6, 0, 0, 0.87, 0.31);
      return { g, body, cross, star };
    });
    return (m, _, p, t) => {
      night(t);
      const s = p.sim!;
      view(
        0,
        2,
        0,
        Math.sin(s.angle),
        2 + Math.tan(s.vy),
        -Math.cos(s.angle),
        66,
      );
      hold(gun);
      gun.translateZ(s.clock * 0.47);
      gun.rotateX(
        s.hp ? s.clock * 0.75 : -Math.sin((s.delay * Math.PI) / 1.55) * 0.7,
      );
      flash.visible = s.clock > 0.09;
      targets.forEach(({ g, body, cross, star }, i) => {
        const l = lantern(m.seed, i, t);
        g.visible = !(s.levels[i] > t);
        g.position.set(l.x, l.y, l.z);
        g.lookAt(camera.position);
        cross.visible = l.value < 0;
        star.visible = l.value === 5;
        body.material.color.setHex(
          l.value === 5 ? gold : l.value < 0 ? red : aqua,
        );
        body.material.emissive.copy(body.material.color).multiplyScalar(0.52);
      });
    };
  }
  const shield = group(root);
  mesh(shield, new T.CylinderGeometry(0.32, 0.33, 0.06, 12), iron).rotation.x =
    Math.PI / 2;
  ring(shield, brass, 0.31, 0.024).position.z = 0.035;
  const rune = ring(shield, aqua, 0.22, 0.012);
  rune.position.z = 0.036;
  gem(shield, gold, 0, 0, 0.06, 0.085);
  const seals = [-1, 0, 1].map((i) => {
    const g = group(root, i * 3.86, 1.65, -8);
    ring(g, brass, 1.23, 0.084);
    const lit = ring(g, red, 1.05, 0.052);
    const timer = ring(g, gold, 1, 0.038);
    for (let k = 0; k < 8; k++)
      box(
        g,
        brass,
        Math.sin(k * 0.785) * 1.24,
        Math.cos(k * 0.785) * 1.24,
        0,
        0.22,
        0.22,
        0.22,
      ).rotation.z = k * 0.785;
    return { lit, timer };
  });
  const orb = gem(root, red, 0, 0, 0, 0.39);
  hazeLamp(root, 0, 3, -6, 0xff5233, 9);
  return (m, _, p, t) => {
    night(t);
    view(0, 1.65, 0, 0, 1.65, -8, 73);
    const s = p.sim!,
      v = volley(m.seed, s.progress),
      left = v.time - t;
    const u = Math.max(0, Math.min(1, left / 1.22));
    orb.position.set(
      v.side * (0.6 + 3.26 * u),
      1.65 + Math.sin(u * Math.PI) * 0.52,
      -1.3 - u * 6.7,
    );
    orb.rotation.y = t * 7;
    orb.visible = left < 1.22;
    orb.scale.setScalar(0.52 + u * 0.48);
    seals.forEach(({ lit, timer }, i) => {
      lit.visible = timer.visible = i === v.side + 1;
      timer.scale.setScalar(1 + u * 0.85);
      lit.material.emissive.setHex(left < 0.32 ? aqua : red);
    });
    shield.position.set(s.angle * 0.48, s.clock ? 1.54 : 1.07, -0.93);
    shield.rotation.set(s.clock ? 0 : -0.56, -s.angle * 0.33, t * 0.55);
    rune.visible = s.clock > 0;
  };
}
