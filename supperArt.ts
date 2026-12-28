import * as T from "three";
import { group, mesh, box, batchRigid } from "./world";
import {
  view,
  skybox,
  neon,
  glow,
  instances,
  frame,
  type Frame,
} from "./venues";
import { arch, saw, floorState, floorDrop, safeTile, stairY, summit } from "./supper";
import { hazeLamp } from "./festivalArt";
const brass = 0xbe8344,
  stone = 0x42364c,
  ink = 0x211c33,
  scarlet = 0xff4123,
  amber = 0xffb835;
export function supperStage(root: T.Group): Frame {
  const hall = group(root),
    pit = group(root),
    tower = group(root);
  const road = group(hall),
    stairs = group(tower);
  box(road, stone, 0, -0.35, -174, 12, 0.7, 370);
  for (let i = 0; i < 93; i++) {
    const z = 8 - i * 4;
    box(road, ink, 0, 0.002, z, 12, 0.012, 0.08);
    if (i % 2 === 0)
      for (const d of [-1, 1]) {
        box(road, ink, d * 6.66, 3, z, 1.3, 9, 1.4);
        for (const y of [0.5, 5.9])
          box(road, brass, d * 6.66, y, z, 1.58, 0.33, 1.55);
        box(road, 0x621831, d * 6.6, 3, z - 3.8, 0.22, 6, 6.6);
        box(road, brass, d * 5.96, 2, z, 0.86, 0.27, 0.68);
        neon(road, amber, d * 5.86, 2.52, z, 0.29, 0.88, 0.29);
        box(road, ink, d * 3.1, 7.25, z, 7, 0.58, 1.04).rotation.z = -d * 0.27;
      }
  }
  batchRigid(road);
  const gates = Array.from({ length: 5 }, () => {
    const g = group(hall);
    const blocks = [-1, 1].map((d) => {
      const block = group(g);
      box(block, 0x543041, d * 5, 1.55, 0, 10, 3.1, 0.56);
      neon(block, scarlet, 0, 1.55, 0.28, 0.1, 3.1, 0.09);
      for (let k = 0; k < 7; k++)
        box(block, brass, d * (k + 1), 1.55, 0.32, 0.11, 3.1, 0.08);
      batchRigid(block);
      return block;
    });
    const bar = group(g);
    box(bar, ink, 0, 0.35, 0, 12, 0.7, 0.56);
    neon(bar, scarlet, 0, 0.7, 0, 12, 0.1, 0.61);
    const coin = glow(mesh(g, new T.OctahedronGeometry(0.39), amber), amber);
    return { g, blocks, bar, coin };
  });
  const tiles = Array.from({ length: 25 }, (_, i) => {
    const x = (i % 5) - 2,
      z = Math.floor(i / 5) - 2,
      g = group(pit, x * 2.35, 0, z * 2.35);
    const tile = box(g, stone, 0, -0.36, 0, 2.29, 0.72, 2.29);
    const trim = box(g, brass, 0, 0.016, 0, 1.48, 0.032, 1.48);
    trim.rotation.y = Math.PI / 4;
    box(g, ink, 0, 0.046, 0, 1.3, 0.032, 1.3).rotation.y = Math.PI / 4;
    return { x, z, g, tile, trim };
  });
  const cavern = group(pit);
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8,
      x = Math.sin(a) * 9,
      z = Math.cos(a) * 9;
    mesh(cavern, new T.CylinderGeometry(0.56, 0.86, 13, 8), stone, x, -4, z);
    mesh(cavern, new T.CylinderGeometry(0.85, 0.65, 0.38, 8), brass, x, 2.5, z);
    mesh(cavern, new T.ConeGeometry(0.45, 1.5, 6), scarlet, x, 3.4, z);
  }
  box(cavern, 0xa53026, 0, -6, 0, 70, 0.3, 70);
  batchRigid(cavern);
  hazeLamp(pit, 0, 4, 0, 0xffbb60, 14);
  for (let i = -6; i <= 112; i++) {
    const z = -i * 1.5,
      y = stairY(-z);
    box(
      stairs,
      i % 2 ? stone : 0x544157,
      0,
      y - 0.39,
      z - 0.75,
      9.3,
      0.78,
      1.5,
    );
    box(stairs, brass, 0, y - 0.035, z, 9.36, 0.1, 0.08);
    for (const d of [-1, 1]) {
      if (i % 4 === 0) {
        box(stairs, ink, d * 5.5, y - 4, z, 1.1, 14, 1.3);
        box(stairs, brass, d * 5.5, y + 3, z, 1.26, 0.2, 1.42);
        mesh(stairs, new T.ConeGeometry(0.55, 2, 6), brass, d * 5.5, y + 4, z);
        neon(stairs, 0x9acfff, d * 4.92, y + 1, z, 0.16, 1.6, 0.18);
      }
      if (i % 7 === 0) {
        box(stairs, 0x45355d, d * 12, y - 11, z, 6, 39, 7);
        mesh(stairs, new T.ConeGeometry(5.3, 9, 6), ink, d * 12, y + 13, z);
      }
    }
  }
  batchRigid(stairs);
  const prize = group(tower, 0, stairY(summit) + 1.85, -summit);
  glow(mesh(prize, new T.CylinderGeometry(0.73, 0.59, 0.56, 12), amber), amber);
  for (let i = 0; i < 9; i++)
    glow(
      mesh(
        prize,
        new T.ConeGeometry(0.27, 0.76, 4),
        amber,
        0.67 * Math.sin(i * 6.98),
        0.59,
        0.67 * Math.cos(i * 6.98),
      ),
      amber,
    );
  const blades = Array.from({ length: 7 }, () => {
    const g = group(tower);
    const axle = group(g);
    mesh(
      axle,
      new T.CylinderGeometry(0.69, 0.69, 0.19, 12),
      0x92a6bc,
    ).rotation.x = Math.PI / 2;
    for (let j = 0; j < 10; j++) {
      const a = (j * Math.PI) / 5;
      mesh(
        axle,
        new T.ConeGeometry(0.17, 0.3, 4),
        scarlet,
        0.7 * Math.sin(a),
        0.7 * Math.cos(a),
        0,
      ).rotation.z = -a;
    }
    batchRigid(axle);
    const beam = neon(g, scarlet, 0, 0, 0, 9, 0.23, 0.32);
    return { g, axle, beam };
  });
  const sparks = instances(root, 110, new T.OctahedronGeometry(0.055));
  return (m, _, p, t) => {
    const s = p.sim!,
      stage = Math.max(0, s.hp);
    hall.visible = stage === 0;
    pit.visible = stage === 1;
    tower.visible = stage === 2;
    const base = stage === 2 ? stairY(-p.z) : 0;
    for (let i = 0; i < 110; i++)
      sparks.add(
        stage === 2 ? 0xaacfff : amber,
        Math.sin(i * 97.6) * 8,
        base + ((i * 0.63 + t * 1.4) % 12) - 2,
        p.z + 6 - (i % 40),
        0.7,
        1.6,
        0.7,
      );
    sparks.flush();
    if (stage === 0) {
      skybox(0x371627, 8, 47, 0xffc58a);
      view(p.x * 0.62, 4.35, p.z + 6.6, p.x * 0.65, 1, p.z - 6, 63);
      gates.forEach(({ g, blocks, bar, coin }, k) => {
        const a = arch(m.seed, s.progress + k);
        g.position.z = -a.d;
        blocks.forEach((b, j) => {
          b.visible = !a.low;
          b.position.x = a.x + (j ? 1.86 : -1.86);
        });
        bar.visible = a.low;
        coin.position.set(a.x, a.low ? 2.16 : 1.04, 0.42);
        coin.rotation.y = t * 3;
      });
    } else if (stage === 1) {
      skybox(0x411929, 15, 46, 0xffba70);
      view(0, 16, 10, 0, 0, 0, frame(19, 17, 18));
      const f = floorState(m.seed, Math.max(0, t - 45));
      tiles.forEach(({ x, z, g, tile, trim }) => {
        const good = safeTile(f, x, z),
          center = f.x === x && f.z === z;
        tile.material.color.setHex(center ? brass : good ? 0x13555e : 0x822e32);
        trim.material.emissive.setHex(
          center ? amber : good ? 0x32ffc5 : scarlet,
        );
        trim.material.emissiveIntensity = good
          ? 0.9
          : 0.7 + Math.sin(t * 14) * 0.3;
        g.position.y =
          !good && f.u >= floorDrop ? -Math.min(7, 28 * (f.u - floorDrop) ** 2) : 0;
        g.visible = g.position.y > -5;
      });
    } else {
      skybox(0x9b7191, 11, 54, 0xffe6bc);
      view(
        p.x * 0.64,
        base + 5.25,
        p.z + 7.86,
        p.x * 0.64,
        base + 1.24,
        p.z - 4,
        63,
      );
      prize.rotation.y = t * 2;
      blades.forEach(({ g, axle, beam }, i) => {
        const a = saw(m.seed, s.progress + i, t);
        g.visible = a.d < summit;
        g.position.set(a.wide ? 0 : a.x, stairY(a.d) + 0.58, -a.d);
        axle.rotation.z = t * 6;
        beam.visible = a.wide;
      });
    }
  };
}
