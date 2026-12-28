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
import {
  type GrandGame,
  duelCover,
  pinballBumpers,
  hotRowSafe,
  hotFloorState,
  cannonTiming,
  laserState,
  magnetPolarity,
  kingBarrelCount,
  kingBarrel,
  snowballAt,
} from "./grandGames";
import { hazeLamp, sign } from "./festivalArt";
import { roll } from "./festival";

export function grandStage(game: GrandGame, root: T.Group): Frame {
  if (game === "cannon") {
    const g = group(root);
    mesh(g, new T.CylinderGeometry(8.2, 8.8, 1.2, 16), 0x453f49, 0, -0.6, 0);
    // Outer stone wall with 8 cannon emplacements
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI * 2) / 8;
      box(g, 0x322d36, Math.sin(a) * 10.2, 0.8, Math.cos(a) * 10.2, 2.2, 1.8, 2.2).rotation.y = a;
      mesh(
        g,
        new T.CylinderGeometry(0.38, 0.48, 2.1, 10),
        0x1d1f26,
        Math.sin(a) * 9.8,
        1.15,
        Math.cos(a) * 9.8,
      ).rotation.set(Math.PI / 2, 0, -a);
    }
    batchRigid(g);
    const lasers = Array.from({ length: 5 }, () =>
      neon(root, 0xff2b1a, 0, 0.9, 0, 0.08, 0.08, 19),
    );
    const balls = instances(root, 32, new T.IcosahedronGeometry(0.45, 1));
    hazeLamp(root, 0, 5, 0, 0xff9e54, 20);
    return (m, p, me, t) => {
      skybox(0x1f2230, 18, 54, 0xffd29d);
      view(0, 18.5, 14, 0, 0, 0.6, frame(22, 18, 23));
      const { wave, wp } = cannonTiming(t);
      const active = m.shared.tiles;
      lasers.forEach((l, k) => {
        const idx = active[k];
        const show = idx !== undefined && wp < 0.58 && k < active.length;
        l.visible = show;
        if (show) {
          const ang = (idx * Math.PI * 2) / 8 + Math.sin(wave * 1.7 + m.seed) * 0.22;
          l.position.set(0, 0.85, 0);
          l.rotation.y = ang;
        }
      });
      for (const sh of m.bullets) balls.add(0x222228, sh.x, 0.85, sh.z, 1, 1, 1);
      balls.flush();
    };
  }

  if (game === "bumper") {
    const base = group(root);
    const deck = mesh(base, new T.CylinderGeometry(8.6, 9.1, 1.1, 8), 0x2a3142, 0, -0.55, 0);
    const rim = glow(
      mesh(base, new T.TorusGeometry(8.5, 0.2, 6, 8), 0x26e2ff, 0, 0.06, 0),
      0x18b5d9,
    );
    rim.rotation.x = Math.PI / 2;
    rim.rotation.z = Math.PI / 8;
    const cars = colors.map((c) => {
      const b = group(root);
      mesh(b, new T.CylinderGeometry(0.76, 0.82, 0.36, 12), 0x1c2029, 0, 0.22, 0);
      mesh(b, new T.CylinderGeometry(0.62, 0.68, 0.34, 10), c, 0, 0.5, 0);
      neon(b, c, 0, 0.24, 0.72, 0.65, 0.16, 0.16);
      batchRigid(b);
      return b;
    });
    hazeLamp(root, 0, 6, 0, 0x62d9ff, 22);
    return (m, players, me, t) => {
      skybox(0x131b2e, 18, 56, 0xd4ecff);
      view(0, 17.5, 15.5, 0, 0, 0.6, frame(21, 18, 23));
      const arenaR = Math.min(8.6 * m.shared.space, Math.max(4.4, 8.6 - t * 0.068) + 8.6 * Math.max(0, m.shared.space - 1));
      const sc = arenaR / 8.6;
      deck.scale.set(sc, 1, sc);
      rim.scale.set(sc, sc, 1);
      cars.forEach((c) => (c.visible = false));
      for (const q of players) {
        if (q.out) continue;
        const c = cars[q.id];
        c.visible = true;
        c.position.set(q.x, 0.05, q.z);
        c.rotation.y = q.face;
      }
    };
  }

  if (game === "hotfloor") {
    const slabs = instances(root, 260);
    const lava = neon(root, 0xc92a0e, 0, -3.5, -45, 36, 0.2, 130);
    let camZ = 0;
    return (m, p, me, t, dt) => {
      skybox(0x281316, 14, 58, 0xffad6e);
      camZ += (me.z - camZ) * (t < 0.1 ? 1 : 1 - Math.exp(-dt * 10));
      view(me.x * 0.4, 5.8, camZ + 8.5, me.x * 0.2, 0.5, camZ - 11, 64);
      lava.position.y = -3.5 + 0.1 * Math.sin(t * 2.5);
      const { phase, warn, drop } = hotFloorState(t);
      const startRow = Math.max(-2, Math.floor(-camZ / 3.2) - 3);
      for (let row = startRow; row < startRow + 24; row++) {
        const z = -row * 3.2 - 1.6;
        const mask = row < 0 ? 0b1111 : hotRowSafe(m.seed, row);
        for (let l = 0; l < 4; l++) {
          const safe = !!(mask & (1 << l));
          if (drop && !safe) continue;
          const col =
            row === 30
              ? 0x33ffee
              : safe && phase < 0.52
                ? 0x2fd6c5
                : warn && !safe
                  ? 0xff5a1a
                  : 0x453e47;
          slabs.add(col, (l - 1.5) * 2.1, -0.18, z, 1.96, 0.36, 3.0);
        }
      }
      slabs.flush();
    };
  }

  if (game === "laser") {
    const g = group(root);
    box(g, 0x262936, 0, -0.4, 0, 14.4, 0.8, 22);
    for (const s of [-1, 1]) {
      box(g, 0x1b1e28, s * 7.4, 3.5, 0, 0.8, 7, 22);
      for (let z = -10; z <= 10; z += 4)
        neon(root, 0x33ffee, s * 6.9, 4.2, z, 0.16, 1.4, 0.16);
    }
    batchRigid(g);
    const bar = neon(root, 0xff2626, 0, 0.6, 0, 13.8, 0.25, 0.25);
    const sideWall = neon(root, 0xff8822, 0, 1.4, 0, 8.6, 2.8, 0.22);
    return (m, p, me, t) => {
      skybox(0x11131e, 14, 48, 0xbed8ff);
      view(0, 7.6, 14.5, 0, 1.4, -2, 60);
      const { wInfo, wallZ } = laserState(m.seed, t);
      bar.visible = wInfo.type === 0 || wInfo.type === 1;
      sideWall.visible = wInfo.type === 2 || wInfo.type === 3;
      if (bar.visible) {
        bar.position.set(0, wInfo.type === 0 ? 0.56 : 1.42, wallZ);
        bar.material.color.setHex(wInfo.type === 0 ? 0xff2b22 : 0xc43bff);
        bar.material.emissive.setHex(wInfo.type === 0 ? 0xff2b22 : 0xc43bff);
      }
      if (sideWall.visible) {
        sideWall.position.set(wInfo.type === 2 ? 2.4 : -2.4, 1.4, wallZ);
      }
    };
  }

  if (game === "goldrush") {
    const g = group(root);
    box(g, 0xb88f59, 0, -0.4, 0, 21, 0.8, 16);
    neon(g, 0x144e63, 0, -1.2, 0, 48, 0.2, 42);
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI * 2) / 12;
      mesh(g, new T.DodecahedronGeometry(1.3, 0), 0x6b5342, Math.sin(a) * 11.4, -0.2, Math.cos(a) * 8.6);
    }
    batchRigid(g);
    const chests = instances(root, 32);
    const coins = instances(root, 32, new T.CylinderGeometry(0.32, 0.32, 0.14, 10));
    return (m, p, me, t) => {
      skybox(0x3a2a36, 18, 56, 0xffd292);
      view(0, 18.5, 13.5, 0, 0, 0.6, frame(22, 17, 22));
      for (const o of m.shared.ore) {
        if (o.index === 3) {
          coins.add(0xffd43b, o.x, 0.45 + 0.1 * Math.sin(t * 5 + o.x), o.z, 1, 1, 1, t * 3);
        } else {
          chests.add(
            o.index === 2 ? 0xd92b24 : 0xf5b82e,
            o.x,
            0.46,
            o.z,
            1.1,
            0.85,
            0.85,
            Math.sin(t + o.x) * 0.2,
          );
        }
      }
      chests.flush();
      coins.flush();
    };
  }

  if (game === "pinball") {
    const g = group(root);
    mesh(g, new T.CylinderGeometry(8.2, 8.6, 1.0, 8), 0x2c2934, 0, -0.5, 0);
    for (const [bx, bz] of pinballBumpers) {
      mesh(g, new T.CylinderGeometry(0.95, 1.05, 1.1, 12), 0xb8803c, bx, 0.55, bz);
      neon(root, 0x33ffee, bx, 1.15, bz, 1.2, 0.16, 1.2);
    }
    batchRigid(g);
    const balls = instances(root, 16, new T.IcosahedronGeometry(0.68, 1));
    hazeLamp(root, 0, 5, 0, 0xffbc66, 20);
    return (m, p, me, t) => {
      skybox(0x1a1724, 18, 52, 0xffd8a8);
      view(0, 18.5, 13.5, 0, 0, 0.6, frame(20, 18, 22));
      for (const sh of m.bullets) balls.add(0xd9e4f2, sh.x, 0.72, sh.z, 1, 1, 1, t * 4);
      balls.flush();
    };
  }

  if (game === "iceberg") {
    const track = instances(root, 260);
    const snowballs = instances(root, 20, new T.IcosahedronGeometry(1.05, 1));
    let camZ = 0;
    return (m, p, me, t, dt) => {
      skybox(0x88a8cc, 16, 62, 0xf2f8ff);
      camZ += (me.z - camZ) * (t < 0.1 ? 1 : 1 - Math.exp(-dt * 10));
      view(me.x * 0.4, 5.8, camZ + 9.2, me.x * 0.2, 0.6, camZ - 12, 64);
      const startSeg = Math.max(-2, Math.floor(-camZ / 4) - 3);
      for (let seg = startSeg; seg < startSeg + 24; seg++) {
        const z = -seg * 4 - 2;
        track.add(seg % 2 ? 0xcbe0f5 : 0xbcd4ed, 0, -0.2, z, 11.4, 0.4, 4.0);
        if (seg > 0 && seg % 6 === 3) track.add(0x33ffee, 0, 0.03, z, 3.0, 0.06, 2.4);
        for (const s of [-1, 1]) track.add(0x526b87, s * 7.4, 2.5, z, 3.2, 7, 4.0);
      }
      track.flush();
      for (let k = 0; k < 14; k++) {
        const sb = snowballAt(m.seed, k, t);
        if (Math.abs(sb.z - camZ) < 65) snowballs.add(0xf7fbff, sb.x, 1.05, sb.z, 1, 1, 1, t * 4);
      }
      snowballs.flush();
    };
  }

  if (game === "duel") {
    const g = group(root);
    // Dusty sunset western main street!
    box(g, 0x996d44, 0, -0.4, 0, 30, 0.8, 22);
    for (const s of [-1, 1]) {
      // Wooden saloon facades flanking left & right
      box(g, 0x5c3b28, s * 15, 2.8, 0, 1.6, 5.6, 22);
      box(g, 0x3b2419, s * 14.6, 0.35, 0, 1.2, 0.7, 22);
      box(g, 0x4a2f20, 0, 1.2, s * 10.7, 30, 2.4, 0.6);
      hazeLamp(root, s * 9.5, 3.6, 0, 0xffaa44, 14);
    }
    for(const side of [-1,1]){
      for(let j=-2;j<=2;j++){
        const z=j*4.25;
        box(g,j%2?0x76513a:0x5c382c,side*14.23,3,z,.45,6+j%2,4.1);
        box(g,0x422934,side*13.9,3.7,z,1.9,.26,4.24).rotation.z=side*.16;
        for(const k of [-1,1]){
          box(g,0x38222a,side*13.95,2,z+k*1.22,.16,2.1,1.14);
          box(g,0xffc15c,side*13.82,2,z+k*1.22,.1,1.7,.88);
          box(g,0x583a33,side*13.72,2,z+k*1.22,.1,1.8,.09);
          box(g,0x583a33,side*13.72,2,z+k*1.22,.1,.09,1);
        }
      }
      for(let j=-4;j<=4;j++){
        const h=3+Math.abs(j*13%5);
        mesh(g,new T.CylinderGeometry(2.5,4,h,6),0x914427,j*4,h/2-1,side*16);
        box(g,0x503027,j*3,1.8,side*10.65,.32,3.6,.4);
      }
    }
    for (const [cx, cz] of duelCover) {
      for(const h of [.3,1.65])box(g,0x422b24,cx,h,cz,2.09,.17,2.09);
      for(const d of [-1,1])box(g,0xb47c38,cx,1,cz+d*1.02,.16,2.42,.09).rotation.z=.76;
      box(g, 0x70482b, cx, 1.0, cz, 2.0, 2.0, 2.0);
      box(g, 0xc9964a, cx, 2.08, cz, 2.1, 0.16, 2.1);
    }
    batchRigid(g);
    sign(root, "SALOON", 0, 4.2, -10.2, 5.6, "#ffda92", "#2b1912");
    const bullets = instances(root, 60, new T.SphereGeometry(0.16, 6, 6));
    let yaw = 0;
    return (m, p, me, t, dt) => {
      skybox(0x522d26, 14, 52, 0xffbe7a);
      yaw += (me.face - yaw) * (t < 0.1 ? 1 : 1 - Math.exp(-dt * 24));
      const dx = Math.sin(yaw),
        dz = Math.cos(yaw);
      let back = 3.5;
      for (let b = 0.35; b <= 3.5; b += 0.15) {
        const cx = me.x - dx * b + dz * 0.45,
          cz = me.z - dz * b - dx * 0.45;
        if (
          Math.abs(cx) > 13.7 ||
          Math.abs(cz) > 10.05 ||
          duelCover.some(([rx, rz]) => Math.abs(cx - rx) < 1.25 && Math.abs(cz - rz) < 1.25)
        ) {
          back = Math.max(0.4, b - 0.2);
          break;
        }
      }
      view(
        me.x - dx * back + dz * 0.45,
        1.85 + back * 0.2,
        me.z - dz * back - dx * 0.45,
        me.x + dx * 10,
        1.0,
        me.z + dz * 10,
        64,
      );
      for (const sh of m.bullets) bullets.add(0xffdc55, sh.x, 1.02, sh.z, 1, 1, 1);
      bullets.flush();
    };
  }

  if (game === "magnet") {
    const deck = mesh(root, new T.CylinderGeometry(8.5, 9.0, 1.0, 24), 0x2c303c, 0, -0.5, 0);
    const core = glow(
      mesh(root, new T.OctahedronGeometry(1.45, 1), 0xb84aff, 0, 1.6, 0),
      0x9933ff,
    );
    const rim = glow(
      mesh(root, new T.TorusGeometry(8.4, 0.18, 6, 32), 0x33ffee, 0, 0.08, 0),
      0x22ccbb,
    );
    rim.rotation.x = Math.PI / 2;
    const lamp = hazeLamp(root, 0, 3.0, 0, 0xb84aff, 18);
    return (m, p, me, t) => {
      skybox(0x161426, 18, 52, 0xd8c8ff);
      view(0, 18.5, 13.5, 0, 0, 0.6, frame(21, 18, 22));
      const sc = m.shared.space;
      deck.scale.set(sc, 1, sc);
      rim.scale.set(sc, sc, 1);
      const pull = magnetPolarity(t) === 0;
      const col = pull ? 0xb84aff : 0x33ffee;
      core.material.color.setHex(col);
      core.material.emissive.setHex(col);
      core.rotation.y = t * (pull ? 3.2 : -3.2);
      core.scale.setScalar(1 + 0.14 * Math.sin(t * 8));
      rim.material.color.setHex(col);
      rim.material.emissive.setHex(col);
      lamp.color.setHex(col);
    };
  }

  // king (Wieża Króla — 3D spiral stone keep!)
  const g = group(root);
  mesh(g, new T.CylinderGeometry(5.2, 5.6, 12, 16), 0x4c4854, 0, 4.5, 0);
  // Golden summit throne
  mesh(g, new T.CylinderGeometry(2.6, 2.8, 0.5, 12), 0xffc830, 0, 8.2, 0);
  const ramp = instances(root, 120);
  for (let i = 0; i < 95; i++) {
    const ang = (i / 95) * Math.PI * 3.8;
    ramp.add(
      i % 2 ? 0x6b6370 : 0x5c5461,
      Math.sin(ang) * 6.5,
      ang * 0.65 - 0.2,
      Math.cos(ang) * 6.5,
      2.2,
      0.42,
      3.2,
      ang,
    );
  }
  ramp.flush();
  batchRigid(g);
  const barrels = instances(root, 12, new T.CylinderGeometry(0.45, 0.45, 1.1, 10));
  let camAng = 0;
  return (m, p, me, t, dt) => {
    skybox(0x282d3f, 18, 58, 0xffe2b5);
    const targetAng = me.sim?.charge ?? 0;
    camAng += (targetAng - camAng) * (t < 0.1 ? 1 : 1 - Math.exp(-dt * 8));
    const camY = 3.6 + camAng * 0.65;
    view(
      Math.sin(camAng - 0.55) * 14.5,
      camY,
      Math.cos(camAng - 0.55) * 14.5,
      Math.sin(camAng + 0.25) * 5.0,
      camAng * 0.65 + 1.0,
      Math.cos(camAng + 0.25) * 5.0,
      58,
    );
    for (let k = 0; k < kingBarrelCount; k++) {
      const bAng = kingBarrel(m.seed, k, t);
      if (bAng >= 0) {
        barrels.add(0x8c522b, Math.sin(bAng) * 6.5, bAng * 0.65 + 0.55, Math.cos(bAng) * 6.5, 1, 1, 1, bAng);
      }
    }
    barrels.flush();
  };
}
