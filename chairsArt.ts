import * as T from "three";
import { batchRigid, box, group, mesh, sky, sun } from "./world";
import { frame, instances, skybox, view, type Frame } from "./venues";
import { chairLayout, chairReach, chairsStopped, danceRadius } from "./chairs";
import { placeModel } from "./partyModels";
import { roll } from "./festival";

const tau = Math.PI * 2,
  sides = [-1, 1];
const gold = 0xffc864,
  bronze = 0xa86831,
  ink = 0x141224,
  velvet = 0xa30e37;
const at = (a: number, r: number) => [Math.sin(a) * r, Math.cos(a) * r] as const;
function drum(
  g: T.Group,
  c: number,
  x: number,
  y: number,
  z: number,
  r: number,
  h: number,
  bottom = r,
  n = 12,
) {
  return mesh(g, new T.CylinderGeometry(r, bottom, h, n), c, x, y, z);
}
function hoop(g: T.Group, c: number, r: number, w: number, y: number) {
  const ring = new T.Mesh(new T.RingGeometry(r - w, r, 80), new T.MeshBasicMaterial({ color: c }));
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = y;
  g.add(ring);
  return ring;
}

// Marquetry drawn once, as a single receiving surface under the dancers.
function parquet(g: T.Group) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1536;
  const c = canvas.getContext("2d")!;
  c.translate(768, 768);
  c.scale(80, 80);
  const arc = (r: number, w: number, color: string) => {
    c.beginPath();
    c.arc(0, 0, r, 0, tau);
    c.lineWidth = w;
    c.strokeStyle = color;
    c.stroke();
  };
  function kite(r: number, l: number, w: number, color: string) {
    c.beginPath();
    c.moveTo(0, r - l);
    c.lineTo(w, r);
    c.lineTo(0, r + l);
    c.lineTo(-w, r);
    c.closePath();
    c.fillStyle = color;
    c.fill();
  }
  c.fillStyle = "#151222";
  c.fillRect(-10, -10, 20, 20);
  for (let i = 0; i < 48; i++) {
    c.rotate(tau / 48);
    for (let j = 0; j < 5; j++) {
      const r = 1.65 * j;
      c.beginPath();
      c.arc(0, 0, r + 1.65, 0, tau / 48);
      c.arc(0, 0, r, tau / 48, 0, true);
      c.closePath();
      c.fillStyle = ["#302234", "#392638", "#392b3a", "#352637"][(i + j) % 4];
      c.fill();
      c.strokeStyle = "#231826";
      c.lineWidth = 0.014;
      c.stroke();
    }
  }
  for (let i = 0; i < 48; i++) {
    c.rotate(tau / 48);
    kite(8.67, 0.33, 0.15, "#a57043");
    kite(8.67, 0.21, 0.08, "#402944");
    if (i % 2 === 0) {
      kite(4.14, 1.1, 0.24, "#50323c");
      kite(4.14, 0.91, 0.19, "#342536");
    }
    if (i % 3 === 0) {
      kite(1.59, 1.59, 0.48, "#875340");
      kite(1.59, 1.48, 0.42, "#49293a");
      kite(1.59, 1.32, 0.15, "#714236");
    }
  }
  for (const r of [0.52, 1.59, 3.19, 3.27, 5.25, 8.17, 8.26, 9.07, 9.14])
    arc(r, r === 8.17 ? 0.075 : 0.024, r > 8 ? "#daa55c" : "#7f5041");
  arc(0.26, 0.5, "#af7043");
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const disc = mesh(g, new T.CircleGeometry(9.54, 96), 0xffffff);
  disc.rotation.x = -Math.PI / 2;
  disc.material.map = map;
  disc.castShadow = false;
}

function palace(root: T.Group, texture: T.Texture) {
  parquet(root);
  const hall = group(root),
    candles: number[][] = [];
  box(hall, ink, 0, -0.24, 0, 50, 0.4, 27);
  for (let x = -12; x <= 12; x++)
    for (let z = -6; z <= 6; z++) {
      if (Math.hypot(x, z) < 4.03) continue;
      box(hall, (x + z) % 2 ? 0x302438 : 0x453449, x * 2, -0.08, z * 2, 1.98, 0.12, 1.98);
    }
  function candelabrum(x: number, z: number, y: number) {
    drum(hall, bronze, x, y + 0.08, z, 0.27, 0.15, 0.41);
    drum(hall, gold, x, y + 0.74, z, 0.051, 1.32, 0.1);
    drum(hall, bronze, x, y + 0.39, z, 0.13, 0.31, 0.22);
    box(hall, gold, x, y + 1.11, z, 1.03, 0.06, 0.085);
    for (let j = -1; j <= 1; j++) {
      const u = x + j * 0.49,
        h = y + (j ? 1.32 : 1.65);
      drum(hall, gold, u, h - 0.12, z, 0.15, 0.28, 0.05);
      drum(hall, 0xffe6af, u, h + 0.15, z, 0.067, 0.32);
      candles.push([u, h + 0.43, z]);
    }
  }
  // Velvet swags, gilded pilasters, stained glass and organ pipes.
  box(hall, ink, 0, 3, -10.65, 48, 7, 0.6);
  for (let i = -4; i <= 4; i++) {
    const x = i * 5;
    box(hall, 0x54203a, x, 2.4, -10.24, 4.84, 5, 0.25);
    for (let j = -7; j <= 7; j++) {
      const u = x + j * 0.31,
        h = 3.24 + 0.022 * j * j;
      if (i === 0) {
        const height = 3.8 - 0.27 * Math.abs(j);
        drum(hall, j % 2 ? bronze : gold, u, height / 2, -9.98, 0.136, height);
        drum(hall, ink, u, height + 0.01, -9.98, 0.105, 0.025);
        box(hall, ink, u, 0.78, -9.837, 0.17, 0.14, 0.016);
      } else {
        const tint = [0x304670, 0x40648c, 0x594677][Math.abs(j) % 3];
        box(hall, tint, u, 2.12, -10.06, 0.291, 4.16, 0.15);
        box(hall, j % 2 ? 0x580e2a : velvet, u, h + 0.6, -9.84, 0.34, 1.45, 0.31);
        box(hall, gold, u, h - 0.12, -9.78, 0.34, 0.075, 0.34);
      }
    }
    for (const s of sides) {
      for (let j = 0; j < 4; j++) {
        const u = x + s * (1.68 + 0.21 * j);
        drum(hall, j % 2 ? 0x6a0d2b : velvet, u, 2.2, -9.68, 0.22, 4.4, 0.15, 7).rotation.z =
          -s * 0.065 * (3 - j);
      }
      box(hall, gold, x + s * 2.08, 1.38, -9.4, 0.76, 0.12, 0.17);
      mesh(hall, new T.OctahedronGeometry(0.155), gold, x + s * 1.83, 1.09, -9.36).scale.y = 1.8;
    }
    const u = x + 2.5;
    drum(hall, 0x312337, u, 2.6, -9.52, 0.32, 5.2, 0.43, 10);
    for (const y of [0.13, 0.35, 1.08, 3.6, 3.88, 4.02])
      drum(hall, y === 0.35 ? bronze : gold, u, y, -9.52, y < 0.5 ? 0.6 : 0.47, 0.14);
    if (Math.abs(u) < 16) candelabrum(u, -8.96, 0.29);
  }
  for (const s of sides) {
    // Side galleries with alternating velvet boxes and crystal chandeliers.
    box(hall, 0x411528, s * 12.7, 0.32, 0, 5, 0.77, 19);
    for (const y of [0.07, 0.84, 1.23]) box(hall, bronze, s * 10.15, y, 0, 0.24, 0.14, 19);
    for (let j = -13; j <= 13; j++) {
      drum(hall, 0x39263a, s * 10.15, 0.57, j * 0.7, 0.096, 1.22, 0.16, 8);
      drum(hall, gold, s * 10.15, 0.98, j * 0.7, 0.13, 0.15);
    }
    for (const z of [-6.6, -2.2, 2.2, 6.6]) {
      candelabrum(s * 10.14, z, 1.26);
      for (let i = 0; i < 5; i++) {
        const x = s * (11.17 + 0.87 * i);
        box(hall, 0x361528, x, 0.94, z, 0.75, 0.49, 3.96);
        box(hall, velvet, x + s * 0.31, 1.36, z, 0.24, 0.82, 3.96);
        box(hall, bronze, x + s * 0.31, 1.79, z, 0.29, 0.06, 3.96);
      }
    }
    for (const z of [-4.6, 3.9]) {
      const x = s * 12.3;
      drum(hall, bronze, x, 6.53, z, 0.046, 5.4);
      drum(hall, bronze, x, 3.85, z, 0.37, 0.25, 0.23);
      drum(hall, gold, x, 4.03, z, 0.44, 0.1);
      mesh(hall, new T.TorusGeometry(1.05, 0.062, 6, 20), gold, x, 4.05, z).rotation.x = Math.PI / 2;
      mesh(hall, new T.OctahedronGeometry(0.44), 0xffd68c, x, 3.37, z).scale.y = 1.65;
      for (let j = 0; j < 10; j++) {
        const [u, v] = at((j * tau) / 10, 1.06);
        box(hall, bronze, x + u * 0.5, 4.03, z + v * 0.5, 0.08, 0.08, 1.05).rotation.y = (j * tau) / 10;
        mesh(hall, new T.OctahedronGeometry(0.14), 0xffdf9a, x + u, 3.56, z + v).scale.y = 2.3;
        drum(hall, 0xffedb5, x + u, 4.2, z + v, 0.07, 0.45);
        candles.push([x + u, 4.54, z + v]);
      }
    }
  }
  batchRigid(hall);
  const fire = new T.BufferGeometry();
  fire.setAttribute("position", new T.Float32BufferAttribute(candles.flat(), 3));
  const halos = new T.Points(
    fire,
    new T.PointsMaterial({
      size: 1.75,
      map: texture,
      color: 0xff9d42,
      transparent: true,
      opacity: 0.72,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  root.add(halos);
  const flames = instances(root, candles.length, new T.OctahedronGeometry(1));
  return (t: number) => {
    candles.forEach(([x, y, z], i) => {
      const h = 0.14 + 0.045 * Math.sin(t * 9 + i * 3.1);
      flames.add(0xffda73, x, y, z, 0.078, h, 0.078);
    });
    flames.flush();
  };
}

// Short ballroom chairs leave the rear players visible. The final throne
// has a separate, taller silhouette, also used while its model is loading.
function seatFrame(g: T.Group, royal = false) {
  const edge = royal ? gold : 0xe7a94b,
    wood = royal ? bronze : 0x50202a;
  const h = royal ? 1.94 : 1.31;
  for (const s of sides) {
    for (const z of [-0.36, 0.36]) {
      const x = 0.432 * s;
      drum(g, wood, x, 0.32, z, 0.073, 0.64, 0.04, 8);
      drum(g, edge, x, 0.12, z, 0.071, 0.091);
      drum(g, edge, x, 0.46, z, 0.084, 0.085);
    }
    drum(g, edge, s * 0.442, h / 2 + 0.24, -0.38, 0.05, h - 0.48, 0.076, 8);
    mesh(g, new T.OctahedronGeometry(0.102), edge, s * 0.442, h + 0.025, -0.38).scale.y = 1.5;
    if (royal) {
      box(g, edge, s * 0.47, 0.88, 0.03, 0.13, 0.075, 0.94);
      drum(g, edge, s * 0.47, 0.73, 0.41, 0.054, 0.36);
    }
  }
  box(g, wood, 0, 0.49, 0, 1.05, 0.17, 0.94);
  box(g, edge, 0, 0.578, 0, 1.07, 0.052, 0.96);
  box(g, velvet, 0, 0.673, 0, 1.015, 0.15, 0.91);
  box(g, edge, 0, (h + 0.78) / 2, -0.402, 0.92, h - 0.78, 0.144);
  box(g, velvet, 0, (h + 0.79) / 2, -0.4, 0.777, h - 0.91, 0.177);
  for (const y of royal ? [1.12, 1.49, 1.75] : [1.05]) {
    for (let j = -1; j <= 1; j++) {
      mesh(g, new T.OctahedronGeometry(0.04), gold, j * 0.25, y, -0.294);
    }
  }
  for (const s of sides) {
    box(g, edge, s * 0.202, h + 0.036, -0.397, 0.56, 0.11, 0.147).rotation.z = -s * 0.32;
  }
  mesh(g, new T.OctahedronGeometry(0.115), edge, 0, h + 0.16, -0.397).scale.y = 1.41;
  batchRigid(g);
}

function gramophone(root: T.Group) {
  const dais = group(root);
  const base = group(dais);
  for (const [y, r, c, h] of [
    [0.06, 1.47, bronze, 0.13],
    [0.16, 1.36, ink, 0.12],
    [0.24, 1.26, gold, 0.06],
    [0.48, 0.91, 0x651532, 0.44],
    [0.71, 1.01, bronze, 0.1],
    [0.79, 1.08, gold, 0.054],
  ])
    drum(base, c, 0, y, 0, r, h);
  batchRigid(base);
  const player = group(dais, 0, 0.82, 0);
  const model = placeModel(player, "gramophone", 2.18);
  const fallback = group(player);
  box(fallback, 0x682d24, 0, 0.28, 0, 1.65, 0.5, 1.29);
  for (const y of [0.088, 0.51]) box(fallback, gold, 0, y, 0, 1.75, 0.071, 1.39);
  drum(fallback, ink, -0.16, 0.58, 0.02, 0.56, 0.092, 0.56, 36);
  drum(fallback, gold, -0.16, 0.64, 0.02, 0.16, 0.03);
  drum(fallback, gold, 0.66, 0.97, -0.45, 0.09, 1.08);
  const horn = mesh(
    fallback,
    new T.LatheGeometry(
      [
        [0.06, 0],
        [0.12, 0.28],
        [0.26, 0.55],
        [0.54, 0.8],
        [0.87, 0.96],
        [0.88, 1.01],
        [0.81, 0.98],
        [0.48, 0.81],
        [0.22, 0.55],
        [0.085, 0.27],
        [0.04, 0],
      ].map(([x, y]) => new T.Vector2(x, y)),
      14,
    ),
    gold,
    0.66,
    1.42,
    -0.45,
  );
  horn.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(-0.57, 0.62, 0.52).normalize());
  batchRigid(fallback);
  const notes = Array.from({ length: 5 }, () => {
    const note = group(dais);
    mesh(note, new T.IcosahedronGeometry(0.11), gold).scale.set(1.34, 0.69, 1);
    box(note, gold, 0.107, 0.18, 0, 0.046, 0.44, 0.053);
    box(note, gold, 0.188, 0.35, 0, 0.201, 0.066, 0.059).rotation.z = -0.52;
    batchRigid(note);
    note.rotation.x = -0.8;
    return note;
  });
  return (z: number, t: number, stopped: boolean) => {
    dais.position.z = z;
    player.rotation.z = stopped ? 0 : 0.055 * Math.sin(t * 7.7);
    player.rotation.y = 0.27 + (stopped ? 0 : 0.16 * Math.cos(t * 3.85));
    fallback.visible = !model.userData.loaded;
    notes.forEach((note, i) => {
      const u = (t * 0.71 + i / notes.length) % 1;
      note.visible = !stopped;
      note.position.set(
        (i % 2 ? 1 : -1) * (0.84 + 1.6 * u),
        2.01 + u * 0.88 + 0.21 * Math.sin(i + u * 7),
        0.39 + u,
      );
      note.scale.setScalar(Math.sin(Math.PI * u) * 1.24);
      note.rotation.z = 0.24 * Math.sin(i + 5 * u);
    });
  };
}

function trapDoor(root: T.Group) {
  const gate = group(root);
  gate.scale.setScalar(0.78);
  box(gate, 0x080412, 0, 0.047, 0, 1.98, 0.024, 1.98);
  const leaves = sides.map((s) => {
    const hinge = group(gate, s * 0.98, 0.112, 0);
    for (let i = 0; i < 4; i++)
      box(hinge, i % 2 ? 0x47202a : 0x5b2c2d, -s * (i + 0.5) * 0.242, 0, 0, 0.232, 0.078, 1.93);
    for (const d of sides) box(hinge, bronze, -s * 0.49, 0.064, d * 0.67, 0.98, 0.061, 0.14);
    box(gate, bronze, s * 0.987, 0.089, 0, 0.105, 0.087, 2.1);
    box(gate, bronze, 0, 0.089, s * 0.987, 2.08, 0.087, 0.105);
    batchRigid(hinge);
    return hinge;
  });
  batchRigid(gate);
  const warning = hoop(gate, 0xff2642, 1.54, 0.063, 0.17);
  return (tiles: number[], age: number) => {
    gate.visible = tiles[1] === 2;
    if (!gate.visible) return;
    gate.position.set(tiles[5], 0, tiles[6]);
    warning.scale.setScalar(1 + 0.045 * Math.sin(age * 23));
    leaves.forEach((hinge, i) => {
      hinge.rotation.z = sides[i] * Math.min(1.57, Math.max(0, age - 0.12) * 5.5);
    });
  };
}

// A soft additive light footprint keeps the dance floor legible without
// a costly shadow map or real light per chair.
function poolTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const c = canvas.getContext("2d")!,
    grad = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "#fff");
  grad.addColorStop(0.52, "#ffffff66");
  grad.addColorStop(1, "#ffffff00");
  c.fillStyle = grad;
  c.fillRect(0, 0, 128, 128);
  return new T.CanvasTexture(canvas);
}
function pool(g: T.Group, map: T.Texture, c: number, r: number) {
  const light = new T.Mesh(
    new T.PlaneGeometry(2 * r, 2 * r),
    new T.MeshBasicMaterial({
      map,
      color: c,
      depthWrite: false,
      transparent: true,
      blending: T.AdditiveBlending,
    }),
  );
  light.position.y = 0.019;
  light.rotation.x = -Math.PI / 2;
  g.add(light);
  return light;
}

export function chairsStage(root: T.Group): Frame {
  const texture = poolTexture();
  const flicker = palace(root, texture),
    record = gramophone(root),
    trap = trapDoor(root);
  const track = group(root);
  const lane = hoop(track, 0xe29d51, 1.01, 0.009, 0.025);
  const arrows = group(track);
  for (let i = 0; i < 20; i++) {
    const a = (tau * i) / 20;
    for (const s of sides) {
      const [x, z] = at(a, 1 + s * 0.012);
      box(arrows, gold, x, 0.036, z, 0.058, 0.009, 0.012).rotation.y = a + s * 0.61;
    }
  }
  batchRigid(arrows);
  const cut = new T.PointLight(0xff2140, 0, 13, 2);
  cut.position.set(0, 4.7, 0);
  root.add(cut);
  const spotlights = sides.map((s) => {
    const foot = pool(root, texture, 0xffbb60, 3.8);
    const shaft = new T.Mesh(
      new T.CylinderGeometry(0.13, 2.8, 11, 24, 1, true),
      new T.MeshBasicMaterial({
        color: 0xffcb6e,
        transparent: true,
        opacity: 0.043,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    );
    root.add(shaft);
    return { foot, shaft, s };
  });
  const master = group(root);
  seatFrame(master);
  const seats = Array.from({ length: 9 }, (_, i) => {
    const anchor = group(root),
      chair = i === 0 ? master : master.clone();
    anchor.add(chair);
    const light = pool(anchor, texture, 0xffb84f, 1.79);
    const ring = hoop(anchor, gold, 0.82, 0.057, 0.044);
    return { anchor, chair, light, ring };
  });
  const throne = group(seats[0].anchor);
  const model = placeModel(throne, "throne", 1.64);
  const temporary = group(throne);
  seatFrame(temporary, true);
  temporary.scale.setScalar(1.23);
  let zoom = 0;
  let clock = 0;
  return (m, players, me, t, dt) => {
    clock += dt;
    const b = m.shared,
      f = b.tiles,
      stopped = chairsStopped(b);
    const age = Math.max(0, t - (f[3] ?? 0)),
      live = players.filter((p) => !p.out && !p.spectator).length;
    const layout = b.ore.length ? b.ore : chairLayout(m.seed, 1, Math.max(2, live));
    const orbit = danceRadius(layout.length + 1),
      duel = layout.length === 1;
    const target = orbit + 1.22;
    zoom = !zoom || !t ? target : T.MathUtils.damp(zoom, target, 4.5, dt);
    const height = 6.9 + 1.57 * zoom;
    skybox(0x100c21, 27, 48, stopped ? 0xff918a : 0xffe6bf);
    sky.color.setHex(0xbcc7ff);
    sky.intensity = 0.93;
    sun.intensity = stopped ? 2 : 2.45;
    view(0, 22, 15.5, 0, 0, -0.44, frame(height * 1.14, height, 27.15));
    cut.intensity = stopped ? 33 + 18 * Math.exp(-age * 5) : 0;
    track.scale.set(orbit, 1, orbit);
    lane.material.color.setHex(stopped ? 0xff3049 : 0xd1924e);
    arrows.visible = !stopped;
    arrows.rotation.y = (clock * 3.85) / orbit;
    flicker(clock);
    record(-zoom - 0.95, clock, stopped);
    trap(f, age);
    for (const { foot, shaft, s } of spotlights) {
      const theta = 0.81 * clock;
      const x = s * orbit * (stopped ? 0.63 : 0.75 * Math.cos(theta)),
        z = s * orbit * 0.57 * Math.sin(theta);
      foot.position.set(x, 0.012, z);
      foot.material.color.setHex(stopped ? 0xff0a25 : 0xffad43);
      foot.material.opacity = stopped ? 0.32 : 0.15;
      const dx = 6.9 * s - x;
      shaft.position.set(x + dx / 2, 5, z);
      shaft.rotation.z = -Math.atan2(dx, 10);
      shaft.scale.y = Math.hypot(dx, 10) / 11;
      shaft.material.color.setHex(stopped ? 0xff142e : 0xffdd9b);
    }
    throne.visible = duel;
    temporary.visible = !model.userData.loaded;
    const ready = !!me?.sim && !me.sim.progress && !me.sim.fall && f[1] === 1;
    let closest = -1,
      d = chairReach;
    if (ready)
      layout.forEach((seat, i) => {
        const dist = Math.hypot(me.x - seat.x, me.z - seat.z);
        if (seat.index === -1 && (dist < d || (dist === d && closest < 0))) {
          closest = i;
          d = dist;
        }
      });
    seats.forEach(({ anchor, chair, light, ring }, i) => {
      const seat = layout[i];
      anchor.visible = !!seat;
      if (!seat) return;
      const free = seat.index === -1,
        focus = i === closest;
      anchor.position.set(seat.x, 0, seat.z);
      anchor.rotation.y = duel ? 0 : Math.atan2(seat.x, seat.z);
      chair.visible = !duel;
      const prop = duel ? throne : chair;
      const beat = stopped ? 0 : Math.sin(clock * 7.7 + i * 0.89);
      const rise = f[0] > 1 && !stopped ? Math.min(1, age * 2.7) : 1;
      prop.scale.setScalar(0.05 + 0.95 * T.MathUtils.smoothstep(rise, 0, 1));
      prop.position.y = 0.038 * Math.abs(beat);
      prop.rotation.z = 0.036 * beat;
      prop.rotation.y = 0.055 * beat;
      const tint = !free ? 0x4fe9b6 : focus ? 0xfffbc3 : stopped ? 0xffce34 : 0xffac41;
      ring.material.color.setHex(tint);
      ring.scale.setScalar(free && stopped ? chairReach / 0.82 : duel ? 1.36 : 1);
      light.material.color.setHex(tint);
      light.material.opacity = !free ? 0.11 : focus ? 0.58 : stopped ? 0.29 + 0.08 * Math.cos(t * 12) : 0.108;
    });
  };
}
