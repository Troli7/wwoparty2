import * as T from "three";
import { group, mesh, batchRigid, box } from "./world";
import { hazeLamp, sign } from "./festivalArt";
import { roll } from "./festival";
import { instances, neon, type Frame } from "./venues";
import { road } from "./events";
function mist(
  g: T.Group,
  x: number,
  y: number,
  z: number,
  c: number,
  w: number,
  h: number,
  alpha: number,
) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const pen = canvas.getContext("2d")!,
    grad = pen.createRadialGradient(32, 32, 1, 32, 32, 32);
  grad.addColorStop(0, "#ffffff");
  grad.addColorStop(0.4, "#ffffff55");
  grad.addColorStop(1, "#ffffff00");
  pen.fillStyle = grad;
  pen.fillRect(0, 0, 64, 64);
  const a = new T.Sprite(
    new T.SpriteMaterial({
      map: new T.CanvasTexture(canvas),
      color: c,
      transparent: true,
      opacity: alpha,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  a.position.set(x, y, z);
  a.scale.set(w, h, 1);
  g.add(a);
  return a;
}
export function scenery(name: string, root: T.Group): Frame {
  const details = group(root);
  let run: Frame = () => {};
  if (name === "traffic") {
    const plants = instances(root, 160, new T.IcosahedronGeometry(1, 0));
    const leaves = instances(root, 300);
    for (const x of [-14, -8, 0, 8, 14]) {
      const k = x === 0 ? 0 : Math.sign(x);
      for (const s of [-1, 1]) {
        const z = s * 10.65;
        if (k !== 0) {
          mesh(
            details,
            new T.CylinderGeometry(0.13, 0.21, 3.8, 7),
            0x43332a,
            x,
            1.9,
            z,
          );
          for (let i = 0; i < 8; i++)
            plants.add(
              [0x475840, 0x61703d, 0x928139][i % 3],
              x + roll(x, i) * 2 - 1,
              3.1 + roll(i, x),
              z + roll(i + 8, x) - 0.5,
              1.23,
              0.97,
              1.35,
            );
        }
        for (let j = 0; j < 21; j++)
          leaves.add(
            j % 2 ? 0xa47733 : 0xd9a54c,
            x + roll(j, x) * 3 - 1,
            0.095,
            s * (7.4 + roll(x, j) * 2),
            0.114,
            0.016,
            0.06,
            j * 0.67,
          );
      }
    }
    plants.flush();
    leaves.flush();
    for (let x = -16; x < 17; x += 4) {
      for (const i of [-1, 1]) {
        box(details, 0x353639, x + i * 1.6, 2.1, -9.87, 0.21, 4.7, 0.34);
        box(details, 0x282e37, x + i * 0.59, 1.5, -9.82, 0.095, 3, 0.18);
      }
      box(details, 0x56352c, x, 2.66, -9.47, 3.66, 0.19, 0.91);
      for (let j = -4; j <= 4; j++)
        box(
          details,
          j % 2 ? 0xbc683d : 0xddb97a,
          x + j * 0.4,
          2.49,
          -9.05,
          0.38,
          0.29,
          0.12,
        );
    }
    for (const s of [-1, 1])
      for (let i = -16; i <= 16; i += 4) {
        box(details, 0x1b2024, i, 0.025, s * 7.1, 1.1, 0.04, 0.32);
        for (let n = -3; n <= 3; n++)
          box(
            details,
            0x64666a,
            i + n * 0.136,
            0.052,
            s * 7.1,
            0.04,
            0.04,
            0.31,
          );
      }
    for (const x of [-12, 0, 12]) mist(root, x, 3.31, -8, 0xffcf73, 4, 4, 0.5);
  } else if (name === "depot" || name === "stack") {
    const wide = name === "stack" ? 25 : 10;
    for (const x of [-wide + 1, 0, wide - 1]) {
      for (let j = 0; j < 3; j++) {
        const z = j * 6 - 6;
        box(details, 0x282424, x, 6.9, z, 0.14, 2.6, 0.14);
        mesh(
          details,
          new T.CylinderGeometry(0.26, 0.64, 0.48, 10),
          0x40342c,
          x,
          5.67,
          z,
        );
        neon(root, 0xffd990, x, 5.42, z, 0.78, 0.08, 0.56);
        mist(root, x, 5.28, z, 0xffbf57, 3, 2, 0.48);
      }
    }
    for (const s of [-1, 1]) {
      for (let j = -8; j < 9; j += 4) {
        for (let k = 0; k < 4; k++)
          box(
            details,
            0x714832,
            s * (wide - 0.23),
            0.4 + k * 1.6,
            j,
            1.02,
            0.12,
            3.81,
          );
        for (let k = 0; k < 3; k++) {
          const c = [0x98633b, 0x875332, 0x653f2d][k];
          box(
            details,
            c,
            s * (wide - 0.2),
            0.98 + k * 1.62,
            j + 0.42,
            1.04,
            1.04,
            1.81,
          );
          box(
            details,
            0xb19875,
            s * (wide - 0.74),
            1 + k * 1.62,
            j + 0.45,
            0.06,
            0.36,
            0.71,
          );
        }
        box(
          details,
          0x393136,
          s * (wide - 0.68),
          2.82,
          j - 1.8,
          0.12,
          5.84,
          0.12,
        );
      }
      for (let i = -5; i <= 5; i++) {
        box(details, 0x473b32, s * 4.52, 0.012, i * 1.56, 0.058, 0.018, 1.36);
        box(
          details,
          0xb58a41,
          s * 4.34,
          0.018,
          i * 1.56,
          0.24,
          0.02,
          0.57,
        ).rotation.y = 0.62 * s;
      }
    }
    if (name === "depot") {
      sign(root, "13", 0, 3.45, -8.79, 4.2);
      const other = sign(root, "13", 0, 3.45, 8.94, 4.2);
      other.rotation.y = Math.PI;
      box(details, 0x4c3a2e, 0, 4.1, 9.42, 22, 8.2, 0.25);
      box(details, 0x2d2621, 0, 8.9, 0, 22, 0.55, 19);
      for (let j = -4; j <= 4; j++)
        box(details, 0x694e37, j * 2.35, 7.88, 0, 0.26, 0.35, 18);
    } else {
      for (let i = -22; i < 22; i += 4)
        for (let k = 0; k < 3; k++)
          box(
            details,
            0x805536,
            i + 0.7 * k,
            0.49 + k * 0.92,
            -7,
            2.35,
            0.86,
            1.55,
          );
    }
    const dust = instances(root, 160, new T.OctahedronGeometry(1));
    run = (_m, _p, _me, t) => {
      for (let i = 0; i < 150; i++)
        dust.add(
          0xffde90,
          Math.sin(i * 31.1) * wide + 0.43 * Math.sin(t + i),
          (i * 0.472 + t * 0.18) % 7,
          -8 + roll(3, i) * 16,
          0.016,
          0.016,
          0.016,
        );
      dust.flush();
    };
  } else if (name === "wings") {
    const palms = instances(root, 160, new T.ConeGeometry(1, 1, 6));
    for (let i = 0; i < 18; i++) {
      const x = Math.sin(68 * i) * 15,
        z = Math.cos(27 * i) * 11;
      for (let j = 0; j < 5; j++)
        palms.add(
          0x244634,
          x + 0.75 * Math.sin(j),
          -1.92,
          z + 0.65 * Math.cos(j),
          0.25,
          0.84,
          0.28,
        );
    }
    palms.flush();
    const wake = instances(root, 300);
    run = (m, players, me, t) => {
      for (let j = 0; j < 150; j++) {
        const x = 17 * Math.sin(j * 19) + 0.21 * Math.cos(t + j),
          z = 12 * Math.sin(7 * j + 0.1 * t);
        wake.add(
          j % 2 ? 0x519298 : 0x79a9a0,
          x,
          -2.72,
          z,
          0.27,
          0.03,
          0.044,
          0.4,
        );
      }
      for (const p of players)
        if (!p.out)
          for (const d of [-1, 1])
            for (let j = 1; j <= 6; j++) {
              const a = p.face,
                dist = 0.51 + j * 0.33;
              wake.add(
                0xc8d4c9,
                p.x - dist * Math.sin(a) + d * 0.74 * Math.cos(a),
                0.33,
                p.z - dist * Math.cos(a) - d * 0.74 * Math.sin(a),
                0.07 - j * 0.009,
                0.02,
                0.21,
                a,
              );
            }
      wake.flush();
    };
  } else if (name === "rally") {
    const arch = instances(root, 260);
    const rocks = instances(root, 300, new T.IcosahedronGeometry(1, 0));
    const horizon = mist(root, 0, 11, -39, 0xffb345, 31, 23, 0.5);
    run = (m, p, me, t) => {
      const d = -me.z;
      horizon.position.set(6, 11, -d - 52);
      for (let j = Math.floor(d / 5) - 2; j < d / 5 + 16; j++) {
        const z = -5 * j,
          x = road(-z);
        for (const s of [-1, 1]) {
          for (let i = 0; i < 5; i++) {
            const g = roll(m.seed, j * 5 + i);
            rocks.add(
              i % 2 ? 0x855840 : 0x947356,
              x + s * (7.8 + g * 6),
              -0.2,
              z + i,
              1.35,
              g * 2.1,
              1.22,
            );
          }
          if (j % 5 === 0) {
            arch.add(0x27232a, x + s * 6.92, 1.21, z, 0.17, 2.8, 0.23);
            arch.add(0xffbf42, x + s * 6.92, 2.44, z, 1.52, 1.29, 0.17);
            arch.add(0x252326, x + s * 6.92, 2.44, z + 0.1, 0.33, 0.79, 0.07);
          }
        }
      }
      for (let j = 0; j < 6; j++) {
        const at = 80 + 100 * j,
          mid = road(at);
        if (Math.abs(at - d) > 70) continue;
        for (const s of [-1, 1]) {
          arch.add(0x483a35, mid + s * 6.91, 3.1, -at, 0.32, 6.2, 0.38);
          arch.add(0xffaf3c, mid + s * 6.92, 2, -at, 0.45, 1.4, 0.51);
        }
        arch.add(0x382d2e, mid, 6.12, -at, 14, 0.62, 0.44);
        for (let i = -7; i <= 7; i++)
          arch.add(
            i % 2 ? 0xf9dda4 : 0xd45025,
            mid + i * 0.89,
            6.18,
            -at + 0.26,
            0.86,
            0.37,
            0.11,
          );
      }
      rocks.flush();
      arch.flush();
    };
  } else if (name === "deep") {
    const fish = instances(root, 90, new T.OctahedronGeometry(1));
    const lamp = hazeLamp(root, 0, 0, 1.3, 0x5be7ff, 5.6);
    const glints = Array.from({ length: 6 }, (_, i) =>
      mist(root, 0, 0, -1.5, 0x2bb9d8, 3, 17, 0.19),
    );
    run = (m, p, me, t) => {
      lamp.position.set(me.x + 0.89, me.y, 1.8);
      glints.forEach((g, i) =>
        g.position.set(me.x - 12 + 6 * i + Math.sin(0.36 * t + i), 3.7, -2),
      );
      for (let i = 0; i < 40; i++) {
        const x = me.x + ((i * 3.23 + t * 0.74) % 39) - 14,
          y = 3 * Math.sin(i * 4.8 + 0.41 * t);
        fish.add(0x176480, x, y, -3, 0.39, 0.123, 0.12);
        fish.add(0x15516e, x - 0.39, y, -3, 0.14, 0.18, 0.1);
      }
      fish.flush();
    };
  } else if (name === "climb") {
    const pipes = instances(root, 200),
      foam = instances(root, 160, new T.IcosahedronGeometry(1, 0));
    run = (m, p, me, t) => {
      const water = -5 + t * 0.91 + t * t * 0.018;
      for (const s of [-1, 1])
        for (let j = Math.floor(me.y / 3) - 5; j < me.y / 3 + 6; j++) {
          pipes.add(0x564738, s * 7.3, j * 3, -2, 0.25, 3.1, 0.39);
          pipes.add(0x8e6a41, s * 7.3, j * 3, -2, 0.39, 0.19, 0.61);
          pipes.add(0x432d24, s * 6.52, j * 3, -2, 0.13, 3.2, 0.23);
        }
      for (let i = 0; i < 120; i++)
        foam.add(
          i % 2 ? 0x48a8b7 : 0x9fe0dd,
          Math.sin(i * 84) * 10,
          water + 0.08 * Math.sin(i + t * 6),
          Math.sin(i * 44) * 1.6,
          0.24,
          0.12,
          0.17,
        );
      pipes.flush();
      foam.flush();
    };
  }
  batchRigid(details);
  return run;
}
