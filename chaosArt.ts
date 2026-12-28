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
  type ChaosGame,
  roofCover,
  crownPillars,
  crownPads,
  hexTilePos, hexCount, hexFloors, hexHeight, hexStep,
  crownDeck, tronHalf, tronTrailLimit, sword,
  bridgeFeature, bridgePlanks,
  pendulumX,
  sumoArenaR,
  sumoGeyser,
  bladeAngles,
  meteorState,
  gladiatorSpikes,
} from "./chaosGames";
import { hazeLamp, sign } from "./festivalArt";
import { roll } from "./festival";

export function chaosStage(game: ChaosGame, root: T.Group): Frame {
  if (game === "sumo") {
    const base = group(root);
    const ring = mesh(
      base,
      new T.CylinderGeometry(7.8, 8.4, 1.4, 48),
      0x343038,
      0,
      -0.7,
      0,
    );
    const topRing = mesh(
      base,
      new T.CylinderGeometry(7.4, 7.6, 0.14, 48),
      0x47414d,
      0,
      0.01,
      0,
    );
    const rim = glow(
      mesh(base, new T.TorusGeometry(7.7, 0.2, 6, 48), 0xff5a1f, 0, 0.06, 0),
      0xff3300,
    );
    rim.rotation.x = Math.PI / 2;
    rim.rotation.z = Math.PI / 8;

    const lava = neon(root, 0xb8220c, 0, -2.1, 0, 64, 0.25, 64);
    const rocks = instances(root, 140, new T.DodecahedronGeometry(1, 0));
    for (let i = 0; i < 64; i++) {
      const a = (i * Math.PI * 2) / 64;
      const r = 10.5 + roll(3, i) * 9;
      rocks.add(
        i % 3 ? 0x2a2126 : 0x3b2824,
        Math.sin(a) * r,
        -1.2 + roll(i, 5) * 3.4,
        Math.cos(a) * r,
        1.5 + roll(1, i) * 1.4,
        2.2 + roll(2, i) * 3.8,
        1.5,
      );
    }
    rocks.flush();
    const embers = instances(root, 90, new T.OctahedronGeometry(0.12));
    const geyserWarn = glow(
      mesh(root, new T.RingGeometry(1.15, 1.5, 24), 0xff4400, 0, 0.08, 0),
      0xff2200,
    );
    geyserWarn.rotation.x = -Math.PI / 2;
    const geyser = glow(
      mesh(root, new T.CylinderGeometry(1.05, 1.35, 3.6, 10), 0xff771a, 0, -1, 0),
      0xff4400,
    );
    hazeLamp(root, 0, 5, 0, 0xff5a1f, 22);
    return (m, p, me, t) => {
      skybox(0x211116, 18, 56, 0xffad6e);
      view(0, 17, 15.5, 0, 0, 0.6, frame(20, 18, 22));
      const arenaR = sumoArenaR(t);
      const sc = arenaR / 7.8;
      ring.scale.set(sc, 1, sc);
      topRing.scale.set(sc, 1, sc);
      rim.scale.set(sc, sc, 1);
      lava.position.y = -2.1 + 0.08 * Math.sin(t * 2.5);
      const { gx, gz, warn, active } = sumoGeyser(m.seed, t, arenaR);
      geyserWarn.visible = warn;
      geyserWarn.position.set(gx, 0.09, gz);
      geyser.visible = active;
      geyser.position.set(gx, 1.5, gz);
      for (let i = 0; i < 70; i++) {
        embers.add(
          i % 2 ? 0xff7b29 : 0xffcc44,
          Math.sin(i * 19 + t * 0.3) * 14,
          ((i * 0.61 + t * 1.1) % 7) - 1.5,
          Math.cos(i * 23 + t * 0.25) * 14,
          1,
          1,
          1,
        );
      }
      embers.flush();
    };
  }

  if (game === "sniper") {
    const g = group(root);
    // Detailed moonlit industrial rooftop
    box(g, 0x353944, 0, -0.4, 0, 28, 0.8, 22.8);
    // Roof gravel tiles & seams
    for (let x = -9; x <= 9; x += 3) box(g, 0x2c303a, x, 0.01, 0, 0.08, 0.02, 18);
    for (let z = -7; z <= 7; z += 3.5) box(g, 0x2c303a, 0, 0.01, z, 22, 0.02, 0.08);
    // Parapet walls with coping
    for (const s of [-1, 1]) {
      box(g, 0x282b36, s * 13.95, 0.55, 0, 0.55, 1.5, 22.8);
      box(g, 0x4b4f5c, s * 13.95, 1.32, 0, 0.7, 0.14, 23);
      box(g, 0x282b36, 0, 0.55, s * 11.35, 28, 1.5, 0.55);
      box(g, 0x4b4f5c, 0, 1.32, s * 11.35, 28.2, 0.14, 0.7);
      // Corner floodlight posts
      box(g, 0x21242d, s * 13.45, 2.2, -8.5, 0.16, 4.4, 0.16);
      neon(root, 0xffd788, s * 13.45, 4.3, -8.3, 0.65, 0.22, 0.35);
      hazeLamp(root, s * 9.5, 4.0, -7.5, 0xffbb66, 12);
    }
    for(const dir of [-1,1]){
      for(let j=-4;j<=4;j++){
        box(g,0x614962,dir*12,.025,j*2.35,.17,.04,1.9);
        box(g,0xf2bc59,j*2.7,.025,dir*9.5,1.7,.05,.22).rotation.y=.38;
      }
      for(let i=0;i<4;i++){
        const x=dir*12.7,z=dir*10;
        box(g,0x2e333d,x+i*.24,3.8,z,.12,7.6,.12);
        box(g,0xa05639,x+.3,2+i*1.35,z,1.2,.12,.12);
      }
      neon(root,0xff2648,dir*12.7+.3,7.73,dir*10,.42,.3,.42);
    }
    // Brick chimneys & HVAC cover units
    for (const [idx, [cx, cz]] of roofCover.entries()) {
      const h = idx % 2 ? 2.4 : 2.1;
      box(g, idx % 2 ? 0x5c3c34 : 0x4a5564, cx, h / 2, cz, 2.05, h, 2.05);
      box(g, 0x2b2d34, cx, h + 0.1, cz, 2.25, 0.22, 2.25);
      if (idx % 2 === 0) {
        // Fan grille detail on HVAC
        box(g, 0x242830, cx, h + 0.24, cz, 1.3, 0.12, 1.3);
      } else {
        // Chimney flues
        mesh(g, new T.CylinderGeometry(0.28, 0.3, 0.6, 8), 0x3b2c2a, cx - 0.45, h + 0.4, cz);
        mesh(g, new T.CylinderGeometry(0.28, 0.3, 0.6, 8), 0x3b2c2a, cx + 0.45, h + 0.4, cz);
      }
    }
    // Distant misty skyline with glowing windows
    const city = instances(root, 180);
    for (let i = 0; i < 28; i++) {
      const a = (i * Math.PI * 2) / 28;
      const dist = 21 + roll(5, i) * 11;
      const h = 10 + roll(i, 8) * 16;
      const bx = Math.sin(a) * dist;
      const bz = Math.cos(a) * dist;
      city.add(0x191e2b, bx, h / 2 - 10, bz, 4.8, h, 4.8);
      for (let w = 0; w < 3; w++) {
        city.add(
          w % 2 ? 0xffc870 : 0x8cc8ff,
          bx * 0.9,
          -2 + w * 2.4 + roll(w, i) * 2,
          bz * 0.9,
          0.55,
          0.75,
          0.55,
        );
      }
    }
    city.flush();
    batchRigid(g);

    const medkit = glow(
      mesh(root, new T.OctahedronGeometry(0.42), 0x33ffee, 0, 1.1, 0),
      0x22ccbb,
    );
    const laser = neon(root, 0xff4433, 0, 1.0, 0, 0.05, 0.05, 8);
    const bullets = instances(root, 60, new T.SphereGeometry(0.16, 6, 6));
    let yaw = 0;
    return (m, p, me, t, dt) => {
      skybox(0x1a1e34, 14, 52, 0xffc590);
      yaw += (me.face - yaw) * (t < 0.1 ? 1 : 1 - Math.exp(-dt * 24));
      const dx = Math.sin(yaw),
        dz = Math.cos(yaw);
      let back = 3.5;
      for (let b = 0.35; b <= 3.5; b += 0.15) {
        const cx = me.x - dx * b + dz * 0.48,
          cz = me.z - dz * b - dx * 0.48;
        if (
          Math.abs(cx) > 13.45 ||
          Math.abs(cz) > 10.88 ||
          roofCover.some(([rx, rz]) => Math.abs(cx - rx) < 1.25 && Math.abs(cz - rz) < 1.25)
        ) {
          back = Math.max(0.4, b - 0.2);
          break;
        }
      }
      view(
        me.x - dx * back + dz * 0.48,
        1.85 + back * 0.2,
        me.z - dz * back - dx * 0.48,
        me.x + dx * 10,
        1.0,
        me.z + dz * 10,
        64,
      );
      laser.visible = !me.out;
      laser.position.set(me.x + dx * 4.5, 1.02, me.z + dz * 4.5);
      laser.rotation.y = yaw;
      medkit.visible = t % 12 > 2.5;
      medkit.position.y = 1.05 + 0.18 * Math.sin(t * 4);
      medkit.rotation.y = t * 2.5;
      for (const sh of m.bullets)
        bullets.add(colors[sh.owner], sh.x, 1.05, sh.z, 1, 1, 1);
      bullets.flush();
    };
  }

  if (game === "blade") {
    const g = group(root);
    mesh(g, new T.CylinderGeometry(8.1, 8.6, 1.1, 24), 0x2d323b, 0, -0.55, 0);
    // Steel hazard rim & floor ribs
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      box(g, 0x414754, 0, 0.02, 0, 15.8, 0.04, 0.25).rotation.y = a;
    }
    mesh(g, new T.CylinderGeometry(1.25, 1.45, 3.4, 12), 0x483f47, 0, 1.7, 0);
    // Surrounding foundry furnace walls & glowing slag moat
    neon(g, 0xcc3812, 0, -1.8, 0, 32, 0.2, 32);
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI * 2) / 12;
      box(g, 0x23262e, Math.sin(a) * 12.2, 3, Math.cos(a) * 12.2, 1.1, 10, 1.1);
    }
    batchRigid(g);
    const lowBeam = neon(root, 0xff3322, 0, 0.56, 0, 15.8, 0.18, 0.18);
    const highBeam = neon(root, 0xc43bff, 0, 1.42, 0, 15.8, 0.22, 0.22);
    hazeLamp(root, 0, 4.0, 0, 0xff5228, 18);
    return (m, p, me, t) => {
      skybox(0x171420, 16, 48, 0xffba8c);
      view(
        me.x * 0.3,
        12.5,
        me.z * 0.3 + 13.5,
        me.x * 0.15,
        0.5,
        me.z * 0.15,
        frame(19, 16, 18),
      );
      const active = t >= 1.5;
      lowBeam.material.emissive.setHex(active ? 0xff2211 : 0xffaa22);
      highBeam.material.emissive.setHex(active ? 0xc43bff : 0x5588ff);
      const { lowA, highA } = bladeAngles(t);
      lowBeam.rotation.y = -lowA;
      highBeam.rotation.y = -highA;
    };
  }

  if (game === "hex") {
    const g = group(root);
    // 6 tall obsidian tower pillars framing the hex tiers (rotated so none block front camera)
    for (let i = 0; i < 6; i++) {
      const a = ((i + 0.5) * Math.PI * 2) / 6;
      box(g, 0x242938, Math.sin(a) * 15, 8, Math.cos(a) * 15, 1.2, 29, 1.2);
      neon(root, 0x4be0c8, Math.sin(a) * 14.4, 19, Math.cos(a) * 14.4, 0.25, 1.2, 0.25);
    }
    neon(g, 0x1e0e2e, 0, -5, 0, 38, 0.2, 38);
    batchRigid(g);

    const hexGeo = new T.CylinderGeometry(1.14, 1.08, 0.38, 6);
    const hexInst = instances(root, hexCount * hexFloors, hexGeo);
    const layerColors = [0xc3537f, 0x8654c8, 0x2ea87c, 0x3886d1, 0xe08636];
    let camY = hexHeight(hexFloors - 1);
    return (m, p, me, t, dt) => {
      skybox(0x141828, 18, 56, 0xeadcff);
      camY += (me.y - camY) * (t < 0.1 ? 1 : 1 - Math.exp(-dt * 8));
      view(0, camY + 20, 15, 0, camY - 0.5, 1, frame(26, 19, 24));
      const tiles = m.shared.tiles;
      for (let i = 0; i < tiles.length; i++) {
        const st = tiles[i];
        if (st === -1) continue;
        const l = Math.floor(i / hexCount);
        // Hide floors above the local player as soon as they fall through.
        if (hexHeight(l) > me.y + hexStep * 0.1) continue;
        const idx = i % hexCount;
        const pos = hexTilePos(l, idx);
        const col = st > 0 ? (st > 36 ? 0xff3b2f : 0xffcc33) : layerColors[l];
        hexInst.add(
          col,
          pos.x,
          pos.y - 0.19,
          pos.z,
          1,
          1,
          1,
        );
      }
      hexInst.flush();
    };
  }

  if (game === "crown") {
    const g = group(root);
    box(g, 0x3b3845, 0, -0.4, 0, 21, 0.8, 17);
    // Checkered stone tiles
    for (let x = -8; x <= 8; x += 2)
      for (let z = -6; z <= 6; z += 2)
        if ((x + z) % 4 === 0) box(g, 0x484454, x, 0.01, z, 1.92, 0.04, 1.92);
    // Perimeter gothic battlements
    for (const s of [-1, 1]) {
      box(g, 0x2c2836, s * 10.3, 0.9, 0, 0.8, 1.8, 17);
      box(g, 0x2c2836, 0, 0.9, s * 8.3, 21, 1.8, 0.8);
    }
    const { radius, height } = crownDeck;
    mesh(g, new T.CylinderGeometry(radius, radius, 0.22, 32), 0x675584, 0, height-0.11, 0);
    mesh(g, new T.TorusGeometry(radius, 0.055, 6, 32), 0xffc745, 0, height, 0).rotation.x = Math.PI/2;
    for (const [x, z] of crownPillars) {
      mesh(g, new T.CylinderGeometry(0.85, 0.95, 3.8, 8), 0x5c5360, x, 1.9, z);
      box(g, 0x3e3642, x, 3.9, z, 2.0, 0.35, 2.0);
      neon(root, 0xffaa33, x, 4.3, z, 0.45, 0.55, 0.45);
      hazeLamp(root, x, 4.5, z, 0xff9933, 9);
    }
    for (const [px, pz] of crownPads) {
      mesh(g, new T.CylinderGeometry(1.0, 1.1, 0.16, 12), 0x2a333e, px, 0.08, pz);
      neon(root, 0x33ffee, px, 0.18, pz, 1.35, 0.08, 1.35);
    }
    batchRigid(g);
    const crownMesh = glow(
      mesh(root, new T.OctahedronGeometry(0.5), 0xffd43b, 0, 1.6, 0),
      0xffb700,
    );
    const beam = neon(root, 0xffd43b, 0, 5, 0, 0.25, 10, 0.25);
    const halo = hazeLamp(root, 0, 2.4, 0, 0xffc830, 10);
    return (m, players, me, t) => {
      skybox(0x1d1a2c, 20, 54, 0xffe4b5);
      view(0, 19, 13.5, 0, 0, 0.8, frame(22, 18, 22));
      const holder = players.find((q) => q.sim?.progress === 1);
      const cx = holder ? holder.x : 0;
      const cz = holder ? holder.z : 0;
      crownMesh.position.set(cx, (holder ? holder.y + 1.52 : height + 1.3) + 0.16 * Math.sin(t * 5), cz);
      crownMesh.rotation.y = t * 3;
      beam.position.set(cx, 5, cz);
      beam.visible = !holder;
      halo.position.set(cx, crownMesh.position.y, cz);
    };
  }

  if (game === "dodge") {
    const g = group(root);
    box(g, 0x2b3a4a, 0, -0.4, 0, 20.5, 0.8, 16);
    box(g, 0xe8d5a8, 0, 0.02, 0, 0.18, 0.03, 15.2);
    // Bleachers & floodlights around sunken court
    for (const s of [-1, 1]) {
      box(g, 0x465161, s * 10.1, 0.55, 0, 0.5, 1.2, 16);
      box(g, 0x465161, 0, 0.55, s * 7.8, 20.5, 1.2, 0.5);
      for (let tier = 0; tier < 3; tier++) {
        box(g, 0x353c48, 0, 1.2 + tier * 0.9, -9.2 - tier * 1.1, 22, 0.7, 1.0);
      }
      box(g, 0x222730, s * 10.5, 3.2, -8.2, 0.25, 6.4, 0.25);
      neon(root, 0xffe8b0, s * 10.5, 6.2, -8.0, 1.2, 0.35, 0.35);
      hazeLamp(root, s * 9.5, 5.5, -6.5, 0xffddaa, 16);
    }
    batchRigid(g);
    const orbs = instances(root, 40, new T.IcosahedronGeometry(0.42, 1));
    const aimDots = instances(root, 12);
    return (m, players, me, t) => {
      skybox(0x182334, 20, 56, 0xe2f0ff);
      view(0, 19, 13, 0, 0, 0.6, frame(22, 17, 22));
      for (const o of m.shared.ore)
        orbs.add(0x33ffee, o.x, 0.52 + 0.12 * Math.sin(t * 4 + o.x), o.z, 1, 1, 1, t);
      for (const sh of m.bullets)
        orbs.add(colors[sh.owner], sh.x, 0.9, sh.z, 1.15, 1.15, 1.15, t * 5);
      for (const q of players)
        if (!q.out && q.sim?.progress === 1)
          orbs.add(0xffd43b, q.x, 1.85, q.z, 0.74, 0.74, 0.74, t * 3);
      orbs.flush();
      if (!me.out && me.sim?.progress === 1) {
        for (let k = 1; k <= 6; k++) {
          aimDots.add(
            0xffd43b,
            me.x + Math.sin(me.face) * k * 0.9,
            0.2,
            me.z + Math.cos(me.face) * k * 0.9,
            0.14,
            0.06,
            0.14,
          );
        }
      }
      aimDots.flush();
    };
  }

  if (game === "tron") {
    const g = group(root);
    const span = 2 * tronHalf;
    box(g, 0x0e1320, 0, -0.3, 0, span+1, 0.6, span+1);
    for (let i = 1-tronHalf; i < tronHalf; i += 2) {
      box(g, 0x1b2b4a, i, 0.01, 0, 0.06, 0.02, span);
      box(g, 0x1b2b4a, 0, 0.01, i, span, 0.02, 0.06);
    }
    for (const s of [-1, 1]) {
      neon(g, 0x26e2ff, s * tronHalf, 0.7, 0, 0.28, 1.4, span+0.4);
      neon(g, 0x26e2ff, 0, 0.7, s * tronHalf, span+0.4, 1.4, 0.28);
    }
    // Synthwave horizon monoliths
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI * 2) / 16;
      const dist = tronHalf * 1.6 + (i % 3) * 4;
      box(g, 0x161d33, Math.sin(a) * dist, 5, Math.cos(a) * dist, 2.2, 12 + (i % 4) * 3, 2.2);
      neon(root, i % 2 ? 0x26e2ff : 0xff3b9a, Math.sin(a) * (dist - 1.2), 5, Math.cos(a) * (dist - 1.2), 0.16, 10, 0.16);
    }
    batchRigid(g);
    const bikes = colors.map((c) => {
      const b = group(root);
      box(b, 0x1b202e, 0, 0.34, 0, 0.76, 0.44, 1.9);
      neon(b, c, 0, 0.56, -0.1, 0.36, 0.24, 1.2);
      for (const z of [-0.68, 0.68]) {
        const w = mesh(b, new T.CylinderGeometry(0.32, 0.32, 0.28, 10), c, 0, 0.32, z);
        w.rotation.z = Math.PI / 2;
      }
      batchRigid(b);
      return b;
    });
    const trails = instances(root, tronTrailLimit);
    let yaw = 0;
    return (m, players, me, t, dt) => {
      skybox(0x080c18, 28, 78, 0x99d9ff);
      const diff = Math.atan2(Math.sin(me.face - yaw), Math.cos(me.face - yaw));
      yaw += diff * (t < 0.1 ? 1 : 1 - Math.exp(-dt * 12));
      view(
        me.x - Math.sin(yaw) * 8.2,
        6.1,
        me.z - Math.cos(yaw) * 8.2,
        me.x + Math.sin(yaw) * 7.2,
        0.5,
        me.z + Math.cos(yaw) * 7.2,
        66,
      );
      bikes.forEach((b) => (b.visible = false));
      for (const q of players) {
        if (q.out) continue;
        const b = bikes[q.id];
        b.visible = true;
        b.position.set(q.x, q.y - 0.1, q.z);
        b.rotation.y = q.face;
      }
      for (const node of m.shared.ore) {
        const owner = node.index % 16;
        trails.add(colors[owner % colors.length], node.x, 0.44, node.z, 0.36, 0.88, 0.36);
      }
      trails.flush();
    };
  }

  if (game === "meteor") {
    const g = group(root);
    box(g, 0x3b2c2a, 0, -0.4, 0, 21, 0.8, 17);
    // Canyon cliff walls
    for (let i = 0; i < 24; i++) {
      const a = (i * Math.PI * 2) / 24;
      const rx = Math.sin(a) * 13.2;
      const rz = Math.cos(a) * 10.6;
      mesh(g, new T.DodecahedronGeometry(2.4 + (i % 3), 0), 0x2f2122, rx, 1.2, rz);
    }
    batchRigid(g);
    const markers = [0, 1].map(() => {
      const m = glow(
        mesh(root, new T.RingGeometry(1.75, 2.25, 24), 0xff3311, 0, 0.06, 0),
        0xff2200,
      );
      m.rotation.x = -Math.PI / 2;
      return m;
    });
    const shocks = [0, 1].map(() => {
      const s = glow(
        mesh(root, new T.TorusGeometry(1, 0.13, 6, 28), 0xff8822, 0, 0.22, 0),
        0xff5500,
      );
      s.rotation.x = Math.PI / 2;
      return s;
    });
    const rocks = [0, 1].map(() =>
      glow(
        mesh(root, new T.DodecahedronGeometry(1.15, 0), 0x45221d, 0, 15, 0),
        0xff4400,
      ),
    );
    const craters = instances(root, 16, new T.CylinderGeometry(1.8, 1.9, 0.12, 12));
    return (m, p, me, t) => {
      skybox(0x28161a, 18, 52, 0xffaa77);
      view(0, 17.5, 13.8, 0, 0, 0.6, frame(21, 17, 21));
      const { wavePhase: wp, spots, ringR } = meteorState(m.seed, t);

      for (let k = 0; k < 2; k++) {
        const sp = spots[k];
        if (!sp) {
          markers[k].visible = rocks[k].visible = shocks[k].visible = false;
          continue;
        }
        markers[k].position.set(sp.x, 0.06, sp.z);
        markers[k].visible = wp <= 0.72;
        rocks[k].visible = wp <= 0.76;
        rocks[k].position.set(sp.x, Math.max(0.5, (0.72 - wp) * 28), sp.z);
        rocks[k].rotation.set(t * 3, t * 2, 0);
        shocks[k].visible = wp > 0.72;
        const r = Math.max(0.2, ringR);
        shocks[k].position.set(sp.x, 0.25, sp.z);
        shocks[k].scale.set(r, r, 1);
      }
      for (const c of m.shared.ore) craters.add(0x1f1414, c.x, 0.02, c.z, 1, 1, 1);
      craters.flush();
    };
  }

  if (game === "grapple") {
    const planks = instances(root, 320);
    const axes = instances(root, 60);
    const cliffs = instances(root, 120, new T.DodecahedronGeometry(1, 0));
    let camZ = 0;
    return (m, players, me, t, dt) => {
      skybox(0x303e50, 16, 62, 0xffe0b2);
      camZ += (me.z - camZ) * (t < 0.1 ? 1 : 1 - Math.exp(-dt * 10));
      view(me.x * 0.4, 5.4, camZ + 8.6, me.x * 0.2, 0.8, camZ - 11, 64);
      // Include starting fortress ramparts (seg = -3..0) so players NEVER float!
      const startSeg = Math.max(-3, Math.floor(-camZ / 3) - 4);
      for (let seg = startSeg; seg < startSeg + 30; seg++) {
        const z = -seg * 3 - 1.5;
        const feature = bridgeFeature(seg);
        const col = seg < 0 ? 0x565a66 : feature === "narrow" ? 0xc98a45 : 0x7c5032;
        for (const [cx, w] of bridgePlanks(m.seed, seg))
          planks.add(col, cx, -0.15, z, w, 0.3, 3);
        if (feature === "beam") {
          planks.add(0xbd3022, 0, 0.4, z, 6.4, 0.8, 0.72);
          for (let x = -3; x <= 3; x++)
            planks.add(0xffcd48, x, 0.41, z, 0.32, 0.82, 0.74);
        } else if (feature === "boost") {
          planks.add(0x125163, 0, 0.02, z, 2.5, 0.04, 3);
          for (const side of [-1,1]) for (const dz of [-0.6,0.6])
            planks.add(0x39ffeb, side*0.49, 0.065, z+dz, 1.22, 0.06, 0.22, -side*0.56);
        }
        for (const s of [-1, 1]) {
          planks.add(0x4a3122, s * 3.28, 0.65, z, 0.16, 1.4, 0.16);
          planks.add(0xc9a36a, s * 3.28, 1.15, z, 0.08, 0.08, 3.0);
          if (seg % 3 === 0) {
            cliffs.add(0x3a4352, s * (11 + (seg % 2) * 2), -2.5, z, 4.5, 9, 4.5);
          }
        }
        if (seg === 55) planks.add(0x33ffee, 0, 0.1, -165, 6.4, 0.16, 1.4);
      }
      planks.flush();
      cliffs.flush();
      for (let i = 1; i <= 9; i++) {
        const z = -i * 18;
        if (Math.abs(z - camZ) > 55) continue;
        const px = pendulumX(m.seed, i, t);
        axes.add(0x2d323b, px, 2.8, z, 0.22, 4.2, 0.22);
        axes.add(0xd9412b, px, 0.9, z, 1.65, 1.25, 0.32);
        axes.add(0xff3322, 0, 0.03, z, 6.2, 0.04, 0.4);
      }
      axes.flush();
    };
  }

  // gladiator
  const g = group(root);
  mesh(g, new T.CylinderGeometry(8.2, 8.7, 1, 24), 0xc7a372, 0, -0.5, 0);
  // Grate ring where spikes emerge
  const grate = mesh(g, new T.RingGeometry(4.7, 6.3, 32), 0x3b383c, 0, 0.02, 0);
  grate.rotation.x = -Math.PI / 2;
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI * 2) / 16;
    box(g, 0x8f7962, Math.sin(a) * 8.8, 1.6, Math.cos(a) * 8.8, 1.8, 3.2, 1.1).rotation.y = a;
    if (i % 2 === 0) {
      box(g, 0x5c2422, Math.sin(a) * 8.2, 2.2, Math.cos(a) * 8.2, 0.85, 1.5, 0.1).rotation.y = a;
      neon(root, 0xff8c24, Math.sin(a) * 8.8, 3.5, Math.cos(a) * 8.8, 0.5, 0.55, 0.5);
      hazeLamp(root, Math.sin(a) * 8.2, 3.8, Math.cos(a) * 8.2, 0xff8822, 8);
    }
  }
  batchRigid(g);
  sign(root, "KOLOSEUM", 0, 4.6, -9.2, 5.2);
  const spikes = instances(root, 40, new T.ConeGeometry(0.28, 1.25, 5));
  const shields = instances(root, 12, new T.TorusGeometry(0.52, 0.075, 6, 20));
  const discs = instances(root, 12, new T.CylinderGeometry(0.51, 0.51, 0.12, 16).rotateX(Math.PI/2));
  const swords = instances(root, 36);
  const sparks = instances(root, 96, new T.OctahedronGeometry(1));
  const arc = new T.RingGeometry(sword.reach-0.18, sword.reach, 28, 1,
    Math.PI/2-sword.halfArc, sword.halfArc*2).rotateX(-Math.PI/2).rotateY(Math.PI);
  const slashes = instances(root, 12, arc);
  return (m, players, me, t) => {
    skybox(0x46322a, 18, 54, 0xffd296);
    view(0, 15.8, 13.8, 0, 0.3, 0.4, frame(19, 16, 20));
    const { up, warn } = gladiatorSpikes(t);
    for (let i = 0; i < 24; i++) {
      const a = (i * Math.PI * 2) / 24;
      const r = 5.5;
      spikes.add(
        up ? 0xd93829 : warn ? 0xffbb22 : 0x555b66,
        Math.sin(a) * r,
        up ? 0.62 : warn ? 0.15 : -0.35,
        Math.cos(a) * r,
        1,
        1,
        1,
      );
    }
    spikes.flush();
    for (const q of players) {
      if (q.out || !q.sim) continue;
      const block = q.sim.charge > 0;
      const flash = Math.max(0, (q.sim.clock - 1.25) / sword.flash);
      const swing = q.sim.progress / sword.duration;
      const a = q.face + (swing ? (2*swing-1)*sword.halfArc : 0.82);
      const sx = Math.sin(a), sz = Math.cos(a);
      const y = q.y + 0.3 + (swing ? 0.2*swing : 0.05*Math.sin(t*5));
      swords.add(0x492922, q.x+sx*0.52, y, q.z+sz*0.52, 0.12, 0.12, 0.54, a);
      swords.add(0xffbb39, q.x+sx*0.78, y, q.z+sz*0.78, 0.52, 0.15, 0.12, a);
      const tip = swing ? sword.reach : 1.95;
      swords.add(swing ? 0xfff5ac : 0xc3e6ff, q.x+sx*(tip+0.78)/2, y,
        q.z+sz*(tip+0.78)/2, 0.17, 0.1, tip-0.78, a);
      if (swing) slashes.add(0xffdf56, q.x, y, q.z, 1, 1, 1, q.face);
      const angle = q.face - (block || flash ? 0 : 1.12);
      const x = q.x+Math.sin(angle)*0.68, z = q.z+Math.cos(angle)*0.68;
      const size = flash ? 1.3+flash*0.5 : block ? 1.3 : 0.82;
      const sy = q.y + (block || flash ? 0.42 : 0.14);
      discs.add(flash ? 0xffffff : block ? 0x1595ca : 0x3c465e, x, sy, z, size, size, 1, angle);
      shields.add(block || flash ? 0x33ffee : 0xe7a941, x, sy, z, size, size, 1, angle);
      if (flash) for (let k=0; k<8; k++) {
        const r = 1.6-flash, dx = r*Math.sin(k*Math.PI/4);
        sparks.add(k%2 ? 0xffffff : 0x33ffee, x+dx*Math.cos(angle),
          sy+r*Math.cos(k*Math.PI/4), z-dx*Math.sin(angle), 0.1, 0.16, 0.1);
      }
    }
    sparks.flush();
    discs.flush();
    swords.flush();
    shields.flush();
    slashes.flush();
  };
}
