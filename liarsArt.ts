import * as T from "three";
import { batchRigid, box, group, mesh } from "./world";
import { type Frame, frame, glow, instances, neon, skybox, view } from "./venues";
import { placeModel } from "./partyModels";
import { courtPhase } from "./liars";

const ink = 0x170f20, slate = 0x29233c, wood = 0x602332, oak = 0x903f32;
const gold = 0xe9a64a, brass = 0x99572d, light = 0xffdd8b, wine = 0x96183b;
const teal = 0x0d4047, fire = 0xff8a30, tau = Math.PI * 2;
const sides = [-1, 1];

function drum(g: T.Group, c: number, x: number, y: number, z: number, radius: number, h: number, n = 12) {
  return mesh(g, new T.CylinderGeometry(radius, radius, h, n), c, x, y, z);
}

function oval(g: T.Group, c: number, w: number, d: number, y: number, h: number) {
  drum(g, c, 0, y, 0.25, 1, h, 48).scale.set(w, 1, d);
}

// A gilded sun behind the bench, flanked by leaded lancet windows and
// two suspended scale pans. Keep the static pieces in one draw call.
function chamber(g: T.Group) {
  box(g, ink, 0, -0.22, 0, 40, 0.4, 32);
  for (let x = -9; x <= 9; x++) {
    for (let z = -4; z <= 5; z++)
      box(g, (x + z) % 2 ? 0x292336 : 0x352a42, x * 2, -0.07, z * 2, 1.98, 0.14, 1.98);
  }
  for (const [w, d, c, y] of [[8.1, 5.57, ink, .01], [7.95, 5.42, brass, .024],
    [7.85, 5.32, wine, .038], [7.54, 5.02, gold, .05], [7.5, 4.98, 0x55182d, .06]])
    oval(g, c, w, d, y, .012);
  for (let i = 0; i < 48; i++) {
    const a = i * tau / 48;
    box(g, gold, Math.sin(a) * 7.7, .07, .25 + Math.cos(a) * 5.17, .135, .016, .135).rotation.y = a + Math.PI / 4;
  }
  box(g, slate, 0, 5, -8.7, 42, 12, 1);
  box(g, ink, 0, 1.1, -8.05, 42, 2.2, .5);
  for (const y of [.22, 1.92, 2.15]) box(g, brass, 0, y, -7.76, 40, .1, .2);
  box(g, 0x490f2a, 0, 3.8, -7.91, 6.7, 8, .26);
  for (const r of [2.28, 2.4])
    mesh(g, new T.TorusGeometry(r, .039, 5, 56), gold, 0, 2.38, -7.02);
  for (let i = 0; i < 32; i++) {
    const a = i * tau / 32;
    const ray = mesh(g, new T.OctahedronGeometry(1), i % 2 ? brass : gold,
      Math.sin(a) * 2.37, 2.38 + Math.cos(a) * 2.37, -7.1);
    ray.scale.set(.11, i % 2 ? .4 : .8, .075);
    ray.rotation.z = -a;
  }
  for (const s of sides) {
    for (let i = 0; i < 4; i++) {
      const col = s * (3.53 + 3.72 * i);
      drum(g, 0x38334d, col, 4, -7.2, .46, 8, 8);
      for (const h of [.3, .64, 2.12, 5.63, 5.92])
        drum(g, h === .3 ? ink : brass, col, h, -7.2, .6, .18, 8);
      const x = col + s * 1.86;
      box(g, ink, x, 3.78, -8, 2.47, 3.77, .35);
      for (let j = -2; j <= 2; j++) {
        const h = 3.72 - .58 * Math.abs(j);
        neon(g, [0x42397a, 0x645da3, 0x7763aa][2 - Math.abs(j)],
          x + j * .43, 2.22 + h / 2, -7.8, .37, h, .09);
      }
      for (const y of [2.64, 3.96]) {
        box(g, ink, x, y, -7.66, 2.37, .08, .11);
        box(g, gold, x, y, -7.56, .28, .28, .08).rotation.z = Math.PI / 4;
      }
      for (const sign of sides)
        box(g, brass, x + sign * .57, 5.41, -7.52, .12, 1.94, .17).rotation.z = sign * .63;
      box(g, wine, col, 3.8, -6.68, .69, 3.3, .1);
      box(g, gold, col, 2.37, -6.61, .7, .06, .075);
      box(g, gold, col, 3.06, -6.61, .39, .39, .075).rotation.z = Math.PI / 4;
    }
    // Suspended scales against the dark red drape.
    box(g, gold, s * 2.69, 3.91, -6.28, 1.58, .08, .09);
    for (const sign of sides)
      box(g, light, s * 2.8 + sign * .23, 3.37, -6.28, .028, 1.2, .036).rotation.z = sign * .42;
    mesh(g, new T.CylinderGeometry(.63, .22, .21, 12), gold, s * 2.8, 2.73, -6.28);
    // Carved gallery rail, with a second tier of pews in the shadows.
    for (let i = 0; i < 3; i++) {
      const x = s * (8.4 + i * 1.85);
      box(g, wood, x, .49 + .19 * i, .6, .34, 1 + .38 * i, 12.5);
      box(g, oak, x, 1.05 + .38 * i, .6, .54, .17, 12.65);
      box(g, gold, x, .93 + .38 * i, .6, .55, .045, 12.55);
      for (let j = 0; j < 7; j++) {
        const z = -5.42 + j * 2;
        box(g, wood, x, .75 + .2 * i, z, .57, 1.54 + .4 * i, .54);
        drum(g, brass, x, 1.53 + .4 * i, z, .34, .17, 8);
        mesh(g, new T.OctahedronGeometry(.25), gold, x, 1.76 + .4 * i, z);
      }
    }
  }
}

function furniture(g: T.Group) {
  for (let i = 0; i < 3; i++) {
    box(g, wood, 0, .12 + i * .24, -5.67, 8.6 - i * .48, .24, 5.21 - i * .54);
    box(g, brass, 0, .21 + i * .24, -5.66, 8.65 - i * .48, .055, 5.27 - i * .54);
  }
  box(g, ink, 0, 1.22, -4.87, 5.1, 1.26, 2.22);
  for (let i = -2; i <= 2; i++) {
    box(g, wood, i, 1.2, -3.74, .94, .86, .16);
    box(g, brass, i, 1.2, -3.63, .43, .43, .09).rotation.z = Math.PI / 4;
    box(g, wine, i, 1.2, -3.57, .29, .29, .08).rotation.z = Math.PI / 4;
  }
  box(g, brass, 0, 1.74, -4.87, 5.51, .12, 2.49);
  box(g, oak, 0, 1.85, -4.87, 5.65, .16, 2.53);
  drum(g, ink, 1.84, 1.98, -4.22, .44, .1);
  drum(g, gold, 1.84, 2.045, -4.22, .39, .04);
  drum(g, wood, 1.84, 2.08, -4.22, .36, .05);
  for (let i = 0; i < 3; i++) {
    const y = 2.03 + i * .189, a = i * .21 - .24;
    box(g, i === 1 ? teal : wine, -1.78, y, -4.44, 1, .184, .79).rotation.y = a;
    box(g, light, -1.78, y, -4.42, .94, .11, .8).rotation.y = a;
  }
  oval(g, ink, 4.82, 2.5, .4, .64);
  oval(g, gold, 5.21, 2.9, .65, .095);
  oval(g, oak, 5.27, 2.96, .75, .15);
  oval(g, wood, 5.13, 2.82, .825, .05);
  oval(g, gold, 4.99, 2.7, .856, .022);
  oval(g, teal, 4.95, 2.66, .872, .017);
  oval(g, 0x206065, 4.48, 2.35, .89, .014);
  oval(g, 0x123e46, 4.4, 2.28, .9, .012);
  for (const radius of [1.32, 1.4]) {
    const hoop = mesh(g, new T.TorusGeometry(radius, .018, 4, 48), brass, 0, .922, .25);
    hoop.rotation.x = Math.PI / 2;
  }
  for (let i = 0; i < 16; i++) {
    const a = i * tau / 16;
    const point = mesh(g, new T.OctahedronGeometry(1), i % 2 ? brass : gold,
      Math.sin(a) * 1.14, .92, .25 + Math.cos(a) * 1.14);
    point.rotation.y = a;
    point.scale.set(.097, .015, i % 2 ? .24 : .47);
  }
}

function judge(root: T.Group) {
  const seat = group(root, 0, 1.91, -5.28);
  const model = placeModel(seat, "judge", 2.52);
  const hood = group(seat);
  mesh(hood, new T.CylinderGeometry(.59, 1.02, 1.18, 9), slate, 0, .58, 0).scale.z = .71;
  mesh(hood, new T.DodecahedronGeometry(.89), ink, 0, 1.52, 0).scale.y = 1.1;
  mesh(hood, new T.DodecahedronGeometry(.63), 0x060412, 0, 1.52, .42).scale.z = .55;
  for (const s of sides) {
    box(hood, wine, s * .44, .55, .54, .26, 1.1, .12).rotation.z = -s * .44;
    box(hood, gold, s * .33, .55, .61, .051, 1.1, .055).rotation.z = -s * .44;
    neon(hood, fire, s * .23, 1.56, .77, .24, .065, .08).rotation.z = s * .26;
  }
  batchRigid(hood);
  const pivot = group(root, .71, 2.42, -4.22);
  const hammer = placeModel(pivot, "gavel", 1.53);
  hammer.position.set(.602, -.314, 0);
  const spare = group(pivot);
  drum(spare, oak, .53, 0, 0, .072, 1.28).rotation.z = Math.PI / 2;
  drum(spare, wood, 1.13, 0, 0, .214, .63);
  for (const h of [-.24, 0, .24]) drum(spare, gold, 1.13, h, 0, .222, .06);
  batchRigid(spare);
  mesh(pivot, new T.DodecahedronGeometry(.205), ink);
  return (time: number, age: number, look: number, dt: number) => {
    hood.visible = !model.userData.loaded;
    spare.visible = !hammer.userData.loaded;
    seat.rotation.y += (.22 * look - seat.rotation.y) * Math.min(dt * 5, 1);
    seat.rotation.x = .085 + .025 * Math.sin(time * 1.9);
    const rest = .085 + .045 * Math.sin(time * 2.8);
    pivot.rotation.z = age < .2 ? rest + age * 4.7 :
      age < .32 ? 1 - ((age - .2) / .12) ** 2 :
      age < .59 ? .48 * Math.sin((age - .32) * Math.PI / .27) : rest;
  };
}

function cardTextures() {
  return ["A", "K", "Q", "★", ""].map((letter, i) => {
    const canvas = document.createElement("canvas");
    canvas.width = 192;
    canvas.height = 256;
    const c = canvas.getContext("2d")!;
    c.fillStyle = letter ? "#fff0cb" : "#6e1134";
    c.fillRect(0, 0, 192, 256);
    c.strokeStyle = "#d99749";
    c.lineWidth = 6;
    c.strokeRect(6, 6, 180, 244);
    c.translate(96, 128);
    c.textAlign = "center";
    if (letter) {
      c.fillStyle = ["#231830", "#a82637", "#1a416b", "#9d3eaf"][i];
      c.font = "bold 150px Georgia";
      c.fillText(letter, 0, 51);
    } else {
      for (let k = 0; k < 2; k++) {
        c.beginPath();
        c.moveTo(-74 + 10 * k, 0);
        c.lineTo(0, -104 + 14 * k);
        c.lineTo(74 - 10 * k, 0);
        c.lineTo(0, 104 - 14 * k);
        c.closePath();
        c.stroke();
      }
      c.fillStyle = "#ffda79";
      c.font = "100px Georgia";
      c.fillText("♠", 0, 31);
    }
    const texture = new T.CanvasTexture(canvas);
    texture.colorSpace = T.SRGBColorSpace;
    return new T.MeshBasicMaterial({ map: texture });
  });
}

export function liarsStage(root: T.Group): Frame {
  const room = group(root);
  chamber(room);
  furniture(room);
  const candles: { x: number; y: number; z: number }[] = [];
  for (const s of sides) {
    for (const [x, z] of [[3.52, -4.18], [7.6, -2.35], [7.9, 2.73]]) {
      const h = x < 4 ? 1.94 : 1.23;
      drum(room, brass, s * x, .21, z, .47, .28);
      drum(room, gold, s * x, h / 2, z, .105, h);
      box(room, brass, s * x, h, z, 1.14, .113, .13);
      for (let i = -1; i <= 1; i++) {
        const px = s * x + i * .47;
        const height = i === 0 ? .79 : .45;
        drum(room, brass, px, h + .11, z, .173, .16);
        drum(room, light, px, h + .17 + height / 2, z, .096, height);
        candles.push({ x: px, y: h + height + .33, z });
      }
    }
  }
  batchRigid(room);
  const magistrate = judge(root);
  const lightPool = new T.PointLight(0xff9b49, 19, 8);
  lightPool.position.set(0, 4.12, -3.2);
  root.add(lightPool);
  const glowRing = glow(mesh(root, new T.TorusGeometry(.8, .048, 5, 36), light), gold);
  glowRing.rotation.x = Math.PI / 2;
  const pulse = glow(mesh(root, new T.TorusGeometry(1, .045, 4, 48), light), fire);
  pulse.rotation.x = Math.PI / 2;
  const flames = instances(root, candles.length, new T.OctahedronGeometry(.5));
  const flecks = instances(root, 90, new T.OctahedronGeometry(.5));
  const chairs = instances(root, 60);
  const piles = instances(root, 50);
  const faces = cardTextures();
  const cards = Array.from({ length: 3 }, () => {
    const pivot = group(root);
    box(pivot, light, 0, 0, 0, .74, .99, .055);
    const geo = new T.PlaneGeometry(.723, .97);
    const back = new T.Mesh(geo, faces[4]);
    const front = new T.Mesh(geo, faces[0]);
    back.position.z = .03;
    front.position.z = -.03;
    front.rotation.y = Math.PI;
    pivot.add(front, back);
    return { pivot, front };
  });
  let turn = -1, age = 0, verdictAge = Infinity;
  return (m, players, _me, t, dt) => {
    const a = m.shared.tiles;
    const verdict = a[6] === courtPhase.lie || a[6] === courtPhase.truth;
    if (a[2] !== turn) {
      turn = a[2];
      age = 0;
    }
    age += dt;
    verdictAge = !verdict ? Infinity : Number.isFinite(verdictAge) ? verdictAge + dt : 0;
    const sinceHit = verdictAge - .32;
    const impact = sinceHit < 0 || sinceHit > .65 ? 0 : Math.exp(-sinceHit * 6.2);
    const shake = impact * .075;
    skybox(0x160e25, 20, 36, 0xffd5aa);
    view(shake * Math.sin(t * 85), 9.3 + shake * Math.cos(t * 65), 15,
      0, .6, 0, frame(19.2, 13 - .48 * impact, 17.35));
    const active = players.find(p => p.id === a[0]);
    const claimant = players.find(p => p.id === a[4]);
    const focus = verdict ? players.find(p => p.id === a[7]) : active;
    magistrate(t, verdictAge, (focus?.x ?? 0) / 6, dt);
    lightPool.intensity = 17 + 1.1 * Math.sin(t * 4.5) + impact * 58;
    lightPool.color.setHex(impact > .1 ? 0xff4729 : 0xffa456);
    pulse.visible = sinceHit >= 0 && sinceHit < .54;
    if (pulse.visible) {
      pulse.position.set(1.84, 2.11 + sinceHit * .7, -4.22);
      pulse.scale.setScalar(.23 + sinceHit * 3);
      pulse.material.transparent = true;
      pulse.material.opacity = 1 - sinceHit / .54;
    }
    glowRing.visible = !!focus && !focus.out;
    if (focus) {
      glowRing.position.set(focus.x, .104, focus.z);
      glowRing.scale.setScalar(1 + .085 * Math.sin(t * 6));
      glowRing.material.emissive.setHex(verdict ? 0xff2525 : gold);
    }
    for (const p of players) {
      if (p.spectator || !p.sim) continue;
      const { x, z, sim } = p;
      const dx = Math.sin(sim.angle), dz = Math.cos(sim.angle);
      const bx = x - dx * .46, bz = z - dz * .46;
      chairs.add(wood, x, .24, z, 1.07, .35, .9, sim.angle);
      chairs.add(wine, x, .437, z, 1.05, .14, .89, sim.angle);
      chairs.add(wood, bx, .76, bz, 1.09, 1.2, .17, sim.angle);
      chairs.add(p === focus ? light : brass, bx, 1.385, bz, 1.13, .093, .21, sim.angle);
      if (p.out) continue;
      const px = x * .685, pz = .25 + (z - .25) * .582;
      const h = .033 * sim.points;
      if (h > 0) {
        piles.add(0xffebc6, px, .924 + h / 2, pz, .48, h, .67, sim.angle);
        piles.add(wine, px, .941 + h, pz, .46, .026, .65, sim.angle);
        piles.add(p === focus ? light : gold, px, .96 + h, pz, .18, .017, .18, sim.angle + Math.PI / 4);
      }
    }
    chairs.flush();
    piles.flush();
    for (const [i, { pivot, front }] of cards.entries()) {
      pivot.visible = !!claimant && i < a[5];
      if (!pivot.visible || !claimant) continue;
      const slide = 1 - Math.min(1, Math.max(0, (age - i * .055) / .42)) ** .65;
      const flip = verdict ? Math.min(1, Math.max(0, (verdictAge - i * .08) / .43)) : 0;
      const offset = (i - (a[5] - 1) / 2);
      const lift = .7 * Math.sin(Math.PI * slide);
      pivot.position.set(slide * claimant.x * .68 + offset * (.83 + flip * .22),
        1 + lift + 1.04 * flip, .25 + slide * claimant.z * .57);
      pivot.rotation.set(-1.48 + flip * 1.03, flip * Math.PI, offset * -.105 + slide * 1.84);
      pivot.scale.setScalar(1 + .3 * flip);
      front.visible = verdict;
      if (verdict) front.material = faces[a[9 + i]];
    }
    candles.forEach(({ x, y, z }, i) => {
      const f = Math.sin(9 * t + i) * .47 + Math.sin(14 * t + i * 19) * .53;
      flames.add(0xffb52a, x + .036 * f, y, z, .17, .41 + f * .14, .17);
    });
    flames.flush();
    for (let i = 0; i < 68; i++) {
      const s = .016 + .027 * (.5 + .5 * Math.sin(i + t * 1.72));
      flecks.add(light, 9.5 * Math.sin(i * 43.5) + .21 * Math.sin(i + t * .6),
        (i * 3.64 + t * .19) % 6, 5.3 * Math.cos(i * 76) - 1.1, s, s * 1.46, s);
    }
    if (sinceHit >= 0 && sinceHit < .61) {
      for (let i = 0; i < 20; i++) {
        const r = sinceHit * (1.7 + i % 4);
        flecks.add(light, 1.84 + Math.cos(i * 8) * r,
          2.12 + sinceHit * (4.8 + i % 3 - 10 * sinceHit), -4.22 + Math.sin(i * 8) * r, .05, .13, .05);
      }
    }
    flecks.flush();
  };
}
