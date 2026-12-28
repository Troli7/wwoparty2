import * as T from "three";
import { batchRigid, scene, group, mesh, box } from "./world";
import { resolveColor } from "./rules";
export function fighter(id: number) {
  let currentColor = resolveColor(id, 0);
  const leather = 0x392b24,
    iron = 0x242126;
  const dyeMat = new T.MeshStandardMaterial({
    color: currentColor,
    emissive: currentColor,
    emissiveIntensity: 0.36,
    roughness: 0.92,
    flatShading: true,
  });
  const dyed: T.Object3D[] = [];
  const root = group(scene),
    body = group(root),
    head = group(body, 0, 0.81, 0.04);
  function tube(
    p: T.Object3D,
    c: number,
    y: number,
    a: number,
    b: number,
    h: number,
    z = 0,
  ) {
    return mesh(p, new T.CylinderGeometry(a, b, h, 8), c, 0, y, z);
  }
  function dye(m: T.Mesh) {
    (m.material as T.Material).dispose();
    m.material = dyeMat;
    dyed.push(m);
    return m;
  }
  dye(tube(body, currentColor, 0.302, 0.327, 0.218, 0.595));
  tube(body, leather, 0.082, 0.256, 0.256, 0.1);
  box(body, 0xbd8747, 0, 0.08, 0.249, 0.125, 0.09, 0.04);
  box(body, leather, 0, 0.36, 0.25, 0.085, 0.59, 0.055).rotation.z = -0.71;
  const backs = Array.from({ length: 8 }, () => group(body, 0, 0.53, -0.25));
  box(backs[0], leather, 0, -0.19, -0.021, 0.38, 0.43, 0.19);
  box(backs[0], 0x785337, 0, -0.105, -0.11, 0.41, 0.19, 0.065);
  const scarf = tube(body, leather, 0.575, 0.317, 0.365, 0.15);
  const sash = box(body, leather, 0.12, 0.385, 0.31, 0.14, 0.38, 0.06);
  sash.rotation.z = 0.21;
  head.rotation.x = -0.19;
  const hood = dye(mesh(head, new T.IcosahedronGeometry(0.353, 1), currentColor));
  hood.scale.set(0.98, 1.08, 1.02);
  box(head, iron, 0, 0.003, 0.32, 0.444, 0.157, 0.091);
  box(head, leather, 0, -0.12, 0.263, 0.355, 0.112, 0.129);
  tube(head, leather, 0.132, 0.335, 0.37, 0.075);
  box(head, 0xb88855, 0, 0.134, 0.35, 0.095, 0.073, 0.04);
  const arms: T.Group[] = [],
    legs: T.Group[] = [];
  for (const k of [-1, 1]) {
    const eye = box(
      head,
      0xffdca2,
      k * 0.104,
      0.012,
      0.34,
      0.092,
      0.032,
      0.012,
    );
    eye.material.emissive.setHex(0xffaa44);
    const arm = group(body, 0.36 * k, 0.48, 0);
    dye(tube(arm, currentColor, -0.13, 0.124, 0.091, 0.365));
    tube(arm, leather, -0.318, 0.11, 0.096, 0.112, 0.044);
    dye(box(arm, currentColor, 0, -0.417, 0.075, 0.174, 0.18, 0.18));
    box(arm, leather, 0, -0.524, 0.13, 0.182, 0.172, 0.2);
    arms.push(arm);
    const leg = group(root, 0.142 * k, 0.03, 0);
    dye(tube(leg, currentColor, -0.161, 0.145, 0.117, 0.353));
    tube(leg, leather, -0.43, 0.122, 0.102, 0.276);
    box(leg, leather, 0, -0.592, 0.051, 0.212, 0.176, 0.344);
    box(leg, iron, 0, -0.659, 0.051, 0.221, 0.055, 0.352);
    legs.push(leg);
  }
  const marker = mesh(scene, new T.RingGeometry(0.45, 0.525, 36), 0x92dbff);
  marker.material.emissive.setHex(0x398bd9);
  marker.rotation.x = -Math.PI / 2;
  marker.castShadow = false;
  const hats = Array.from({ length: 16 }, () => group(head, 0, 0.26, 0));
  mesh(hats[1], new T.CylinderGeometry(0.39, 0.34, 0.18, 8), 0xffbd30);
  for (let i = 0; i < 8; i++)
    mesh(
      hats[1],
      new T.ConeGeometry(0.12, 0.22, 4),
      0xffbd30,
      0.32 * Math.sin((i * Math.PI) / 4),
      0.15,
      0.32 * Math.cos((i * Math.PI) / 4),
    );
  for (const k of [-1, 1]) {
    mesh(
      hats[2],
      new T.ConeGeometry(0.126, 0.46, 7),
      0xeed6aa,
      k * 0.33,
      0.095,
    ).rotation.z = -k * 0.67;
    mesh(
      hats[4],
      new T.ConeGeometry(0.18, 0.35, 4),
      0xe76a29,
      k * 0.21,
      0.13,
    ).rotation.z = -k * 0.26;
  }
  mesh(hats[3], new T.CylinderGeometry(0.45, 0.45, 0.06, 14), 0x241d29);
  mesh(
    hats[3],
    new T.CylinderGeometry(0.314, 0.29, 0.45, 14),
    0x261d2d,
    0,
    0.23,
  );
  mesh(
    hats[3],
    new T.CylinderGeometry(0.31, 0.31, 0.088, 14),
    0xcd2448,
    0,
    0.11,
  );
  tube(hats[5], 0x382a52, 0, 0.52, 0.52, 0.065);
  mesh(
    hats[5],
    new T.ConeGeometry(0.34, 0.74, 8),
    0x554073,
    0,
    0.36,
  ).rotation.z = 0.22;
  tube(hats[5], 0xd79842, 0.09, 0.32, 0.34, 0.075);
  tube(hats[6], 0x69768a, 0, 0.31, 0.4, 0.24);
  box(hats[6], 0xa52721, 0, 0.225, 0, 0.105, 0.27, 0.68);
  box(hats[6], 0xe8b865, 0, -0.17, 0.39, 0.066, 0.23, 0.05);
  tube(hats[7], 0xae601e, 0, 0.31, 0.4, 0.2);
  tube(hats[7], iron, -0.08, 0.42, 0.42, 0.06);
  mesh(
    hats[7],
    new T.IcosahedronGeometry(0.125, 1),
    0xffda73,
    0,
    0.03,
    0.37,
  ).material.emissive.setHex(0xffaa44);
  const gold = 0xe6a640;
  tube(hats[8], iron, 0.03, 0.45, 0.39, 0.19);
  for (let i = 0; i < 3; i++) {
    const f = group(hats[8]);
    f.rotation.y = (i * 2 * Math.PI) / 3;
    box(f, 0x332732, 0, 0.07, 0.33, 0.72, 0.24, 0.065).rotation.x = 0.3;
    box(f, gold, 0, 0.185, 0.366, 0.71, 0.036, 0.076);
  }
  tube(hats[9], 0x773f22, 0, 0.53, 0.52, 0.06);
  tube(hats[9], 0x8e552b, 0.14, 0.24, 0.32, 0.29);
  tube(hats[9], iron, 0.09, 0.316, 0.32, 0.08);
  tube(hats[10], 0xe8dec3, 0.075, 0.405, 0.326, 0.21);
  box(hats[10], iron, 0, -0.015, 0.35, 0.51, 0.054, 0.28);
  box(hats[10], gold, 0, 0.107, 0.373, 0.11, 0.11, 0.04);
  tube(hats[11], 0x9b192a, 0.05, 0.355, 0.36, 0.15).rotation.z = 0.22;
  tube(hats[12], 0x542129, 0.03, 0.24, 0.44, 0.28);
  tube(hats[15], 0x943811, 0.16, 0.095, 0.15, 0.21);
  for (const k of [-1, 1]) {
    box(hats[12], 0xaf4425, k * 0.343, -0.12, 0, 0.11, 0.33, 0.42);
    box(hats[12], gold, 0.11 * k, 0.16, 0.36, 0.06, 0.37, 0.075).rotation.z =
      -k * 0.7;
    box(hats[13], 0xeee1ce, 0.16 * k, 0.23, 0, 0.138, 0.55, 0.13).rotation.z =
      -k * 0.17;
    box(hats[13], 0xde8666, 0.16 * k, 0.25, 0.07, 0.07, 0.4, 0.024).rotation.z =
      -k * 0.17;
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + 0.24 * k;
      mesh(
        hats[15],
        new T.IcosahedronGeometry(0.234, 1),
        0xde691f,
        0.19 * Math.cos(a),
        0,
        0.19 * Math.sin(a),
      ).scale.y = 1.1;
    }
  }
  mesh(
    hats[14],
    new T.TorusGeometry(0.367, 0.039, 6, 24),
    0xffc42c,
    0,
    0.246,
  ).rotation.x = 1.4;
  const suits = Array.from({ length: 7 }, () => group(body));
  for (let i = 1; i < 7; i++) {
    const g = suits[i],
      c = [iron, 0x3c505d, 0x632130, 0x422c5f, 0x8996a0, 0x365335, 0x1e2c47][i];
    tube(g, c, 0.277, 0.348, 0.275, 0.418);
    tube(g, c, 0.048, 0.28, 0.335, 0.188);
    for (const k of [-1, 1]) {
      box(
        g,
        i === 4 ? 0xbcc5cc : c,
        0.346 * k,
        0.472,
        0,
        i === 4 ? 0.31 : 0.219,
        i === 4 ? 0.23 : 0.14,
        0.36,
      ).rotation.z = -k * 0.19;
      box(
        g,
        i === 5 ? leather : gold,
        0.112 * k,
        0.28,
        0.316,
        0.038,
        0.39,
        0.04,
      ).rotation.z = i === 2 ? k * 0.43 : 0;
      for (let j = 0; j < 3; j++)
        box(
          g,
          i === 5 ? 0x9b7452 : gold,
          k * 0.171,
          0.16 + j * 0.107,
          0.289,
          0.049,
          0.047,
          0.05,
        );
    }
    if (i === 1 || i === 6)
      for (let j = 0; j < 3; j++)
        box(g, gold, 0, 0.22 + j * 0.094, 0.345, 0.33, 0.028, 0.044);
    if (i === 3)
      mesh(g, new T.OctahedronGeometry(0.093), 0x6aedea, 0, 0.38, 0.38);
    if (i === 5)
      box(g, leather, 0, 0.27, 0.363, 0.095, 0.58, 0.051).rotation.z = 0.87;
    batchRigid(g);
  }
  for (let j = -2; j <= 2; j++) {
    box(
      backs[2],
      j % 2 ? 0x8a1826 : 0xb4232e,
      j * 0.113,
      -0.4,
      -0.14,
      0.122,
      0.85,
      0.065,
    ).rotation.z = j * 0.05;
    box(backs[2], gold, j * 0.13, -0.78, -0.18, 0.13, 0.06, 0.05);
  }
  const wings: T.Group[] = [];
  for (const k of [-1, 1])
    for (const i of [3, 4]) {
      const g = group(backs[i], k * 0.08, 0, -0.13);
      wings.push(g);
      for (let j = 0; j < 5; j++)
        box(
          g,
          i === 3 ? [0x282534, 0x433d56][j % 2] : [0xe9dbc0, 0xfff9e3][j % 2],
          k * (0.23 + 0.065 * j),
          -0.25 + 0.11 * j,
          -0.015 * j,
          0.147,
          0.49,
          0.068,
        ).rotation.z = -k * (0.54 + j * 0.09);
      batchRigid(g);
    }
  tube(backs[5], leather, -0.19, 0.14, 0.114, 0.64, -0.15);
  for (let i = -1; i < 2; i++)
    box(backs[5], 0xe7d2a4, i * 0.081, 0.064, -0.15, 0.027, 0.56, 0.032);
  tube(backs[6], 0xb37933, -0.18, 0.166, 0.166, 0.59, -0.145);
  for (const y of [-0.42, 0.09])
    tube(backs[6], iron, y, 0.177, 0.177, 0.07, -0.145);
  mesh(
    backs[7],
    new T.IcosahedronGeometry(0.242, 1),
    0xbe773c,
    0,
    -0.26,
    -0.16,
  ).scale.z = 0.54;
  box(backs[7], leather, 0, 0.045, -0.16, 0.104, 0.57, 0.082);
  for (const g of backs) batchRigid(g);
  for (const g of hats) batchRigid(g);
  for (const g of [...arms, ...legs, head]) batchRigid(g, dyed);
  batchRigid(body, [scarf, sash, ...dyed]);
  let equipped = "";
  function wear(hatId: number, dye = 0, suit = 0, pack = 0, colorPick = 0) {
    const key = `${hatId}/${dye}/${suit}/${pack}/${colorPick}`;
    if (equipped === key) return;
    equipped = key;
    suits.forEach((g, i) => (g.visible = i === suit));
    backs.forEach((g, i) => (g.visible = i === pack));
    const tint = [leather, 0xe03128, 0x21dbc8, 0xffbc22, 0xbb65ef, 0xffefcf][
      dye
    ];
    scarf.material.color.setHex(tint);
    sash.material.color.setHex(tint);
    hats.forEach((g, i) => (g.visible = i === hatId));
    const hex = resolveColor(id, colorPick);
    if (hex !== currentColor) {
      currentColor = hex;
      dyeMat.color.setHex(hex);
      dyeMat.emissive.setHex(hex);
    }
  }
  wear(0);
  let phase = 0, previousHeight=0, wasAir=false, landing=0, stride=0;
  // Damped angular joints attached to the server-driven capsule.
  const joints=[root,head,...arms,...legs];
  const angles=new Float32Array(joints.length),vel=new Float32Array(joints.length);
  let loose=false, lean=0;
  function ragdoll(dt:number,stun:number,side:number){
    const hit=stun>0;
    if(hit&&!loose){
      lean=side;
      for(let j=0;j<joints.length;j++){
        angles[j]=joints[j].rotation.x;
        vel[j]=(j===0?-10:j===1?6:(j%2?1:-1)*10)*(1+Math.min(stun,.45));
      }
    }
    loose=hit;
    if(!hit && Math.abs(angles[0])<.015 && Math.abs(vel[0])<.1){root.rotation.z=0;return;}
    const steps=Math.max(1,Math.ceil(dt*120)),h=dt/steps;
    for(let i=0;i<steps;i++)for(let j=0;j<joints.length;j++){
      const target=hit?(j===0?-1.35:j===1?.3:j<4?-1.12:-.25):0;
      const gravity=j>1?12*Math.sin(angles[j]+angles[0]):0;
      vel[j]+=((target-angles[j])*(hit?52:168)-vel[j]*(hit?6:22)-gravity)*h;
      angles[j]+=vel[j]*h;
      const limit=j===1?.48:j===0?1.49:1.9;
      if(Math.abs(angles[j])>limit){angles[j]=Math.sign(angles[j])*limit;vel[j]*=-.28;}
    }
    const weight=hit?1:Math.min(1,Math.abs(angles[0])*1.5);
    joints.forEach((g,j)=>g.rotation.x=T.MathUtils.lerp(g.rotation.x,angles[j],weight));
    root.rotation.z=lean*weight*.72;
    arms[0].rotation.z-=weight*.82;arms[1].rotation.z+=weight*.82;
    legs[0].rotation.z-=weight*.28;legs[1].rotation.z+=weight*.28;
  }
  function animate(
    dt: number,
    speed: number,
    air: boolean,
    punch: number,
    stun: number,
    dash: number,
    side=0,
  ) {
    stride=T.MathUtils.damp(stride,Math.min(speed,10),14,dt);
    const falling=air && root.position.y<previousHeight-.001;
    if(wasAir&&!air)landing=1;
    previousHeight=root.position.y;wasAir=air;
    landing*=Math.exp(-dt*12);
    phase+=dt*(5+stride*1.76);
    head.rotation.set(-0.19, 0, 0);
    body.rotation.x = 0;
    arms[0].rotation.y = arms[1].rotation.y = 0;
    legs[0].rotation.z = legs[1].rotation.z = 0;
    backs[2].rotation.x = 0.28 + 0.035 * speed + Math.sin(phase) * 0.07;
    for (const g of wings)
      g.rotation.y = Math.sign(g.position.x) * (0.32 + 0.24 * Math.sin(phase));
    const step = Math.sin(phase) * Math.min(1, stride / 3);
    body.position.y =
      -.16*landing+.085 * Math.abs(step) + 0.012 * Math.sin(performance.now() / 275 + id);
    body.rotation.z = step * 0.083;
    body.rotation.x=landing*.38+(falling?.18:0);
    body.rotation.y = step * 0.19 + punch * 0.45;
    root.rotation.x = T.MathUtils.damp(
      root.rotation.x,
      stun > 0 ? -0.72 : dash > 0 ? 0.46 : Math.min(0.3, speed * 0.05),
      16,
      dt,
    );
    legs.forEach((leg, i) => {
      const a = step * (i ? 1 : -1);
      leg.rotation.x = air ? (falling?(i?.28:-.36):i?-1.2:.68) : a*.92-landing*.54;
      arms[i].rotation.x = air
        ? (falling?-1.52:-.68)
        : -0.29 - a * 0.72 - (i ? punch * 1.24 : 0);
      arms[i].rotation.z = (i ? 1 : -1) * (air ? (falling?1.42:.88) : .15+landing*.46);
    });
    ragdoll(dt,stun,side);
    marker.position.set(root.position.x, 0.034, root.position.z);
    marker.visible = Math.hypot(root.position.x, root.position.z) < 8.96;
  }
  let lastTeam = -1;
  function setTeam(team: number) {
    if (lastTeam === team) return;
    lastTeam = team;
    const hex =
      team === 1 ? 0xff4b3e : team === 2 ? 0x35a7ff : team === 3 ? 0xffc830 : 0x92dbff;
    const em =
      team === 1 ? 0xd9291e : team === 2 ? 0x1b75d0 : team === 3 ? 0xd99b10 : 0x398bd9;
    marker.material.color.setHex(hex);
    marker.material.emissive.setHex(em);
  }
  /**
   * Podium / wardrobe victory pose. Call after animate(); overrides limbs.
   * Returns vertical lift (world units, before root scale) to add to root.y.
   */
  function celebrate(kind: number, t: number) {
    const s = Math.sin,
      c = Math.cos,
      ease = (x: number) => x * x * (3 - 2 * x);
    const [la, ra] = arms,
      [ll, rl] = legs;
    let lift = 0;
    root.rotation.x = root.rotation.z = 0;
    body.position.y = 0;
    switch (kind) {
      case 1: {
        // Taniec: hip sway, alternating disco pumps, side steps
        const b = t * 7.2;
        body.rotation.z = s(b) * 0.2;
        body.rotation.y = s(b * 0.5) * 0.35;
        body.position.y = Math.abs(s(b)) * 0.06;
        la.rotation.set(-1.6 - s(b) * 1.1, 0, -0.35);
        ra.rotation.set(-1.6 + s(b) * 1.1, 0, 0.35);
        ll.rotation.x = Math.max(0, s(b)) * 0.55;
        rl.rotation.x = Math.max(0, -s(b)) * 0.55;
        head.rotation.z = s(b) * 0.18;
        lift = Math.abs(s(b)) * 0.05;
        break;
      }
      case 2: {
        // Salto: crouch, launch, full backflip, land, repeat every 2.2s
        const p = t % 2.2;
        if (p < 0.35) {
          const u = p / 0.35;
          body.position.y = -0.12 * ease(u);
          ll.rotation.x = rl.rotation.x = -0.6 * u;
          la.rotation.set(0.6 * u, 0, -0.2);
          ra.rotation.set(0.6 * u, 0, 0.2);
        } else if (p < 1.15) {
          const u = (p - 0.35) / 0.8;
          lift = 4 * 0.95 * u * (1 - u);
          root.rotation.x = -Math.PI * 2 * ease(u);
          const tuck = s(u * Math.PI);
          ll.rotation.x = rl.rotation.x = -1.3 * tuck;
          la.rotation.set(-2.6 * (1 - tuck) - 0.8 * tuck, 0, -0.4);
          ra.rotation.set(-2.6 * (1 - tuck) - 0.8 * tuck, 0, 0.4);
        } else {
          const u = Math.min(1, (p - 1.15) / 0.5);
          body.position.y = -0.1 * s(u * Math.PI);
          la.rotation.set(-2.9, 0, -0.5 - 0.3 * u);
          ra.rotation.set(-2.9, 0, 0.5 + 0.3 * u);
        }
        break;
      }
      case 3: {
        // Siłacz: double biceps flex with pulsing chest
        const pulse = 0.5 + 0.5 * s(t * 4.2);
        la.rotation.set(-0.15, 0, -1.45 - 0.15 * pulse);
        ra.rotation.set(-0.15, 0, 1.45 + 0.15 * pulse);
        la.rotation.y = -1.1 - 0.35 * pulse;
        ra.rotation.y = 1.1 + 0.35 * pulse;
        body.rotation.x = -0.12 - 0.06 * pulse;
        body.rotation.y = s(t * 1.3) * 0.4;
        ll.rotation.z = -0.18;
        rl.rotation.z = 0.18;
        head.rotation.x = -0.35;
        lift = 0.02 * pulse;
        break;
      }
      case 4: {
        // Wirujący bąk: pirouette on one leg, arms out
        const spin = t * 9 + s(t * 1.5) * 2;
        body.rotation.y = spin;
        la.rotation.set(-0.2, 0, -1.5 + s(t * 6) * 0.15);
        ra.rotation.set(-0.2, 0, 1.5 - s(t * 6) * 0.15);
        ll.rotation.x = -0.9;
        rl.rotation.x = 0;
        lift = 0.06 + Math.abs(s(t * 3)) * 0.12;
        break;
      }
      case 5: {
        // Ukłon mistrza: sweeping bow, then a wave to the crowd
        const p = t % 3.4;
        if (p < 1.6) {
          const u = s(Math.min(1, p / 1.6) * Math.PI);
          body.rotation.x = 0.75 * u;
          head.rotation.x = -0.19 + 0.3 * u;
          ra.rotation.set(-0.3 - 1.1 * u, 0, 0.2);
          ra.rotation.y = 0.9 * u;
          la.rotation.set(0.6 * u, 0, -0.5 * u - 0.15);
          ll.rotation.x = 0.35 * u;
          rl.rotation.x = -0.15 * u;
        } else {
          ra.rotation.set(-2.7, 0, 0.35 + s(t * 11) * 0.4);
          la.rotation.set(-0.25, 0, -0.18);
          body.rotation.z = -0.08;
          head.rotation.z = -0.12;
        }
        break;
      }
      case 6: {
        // Okrzyk bojowy: stomp and fist-pump, roaring head tilt
        const b = t * 5;
        const pump = Math.max(0, s(b));
        ra.rotation.set(-2.2 - pump * 0.9, 0, 0.25);
        la.rotation.set(-0.5 + pump * 0.3, 0, -0.55);
        la.rotation.y = -0.6;
        head.rotation.x = -0.45 - pump * 0.25;
        body.rotation.x = -0.1 * pump;
        body.rotation.z = s(b * 0.5) * 0.08;
        ll.rotation.x = Math.max(0, s(b * 0.5)) * -0.9;
        rl.rotation.x = Math.max(0, -s(b * 0.5)) * -0.9;
        lift = pump * 0.04;
        break;
      }
      default: {
        // Skoki radości: star jumps with arms up
        const p = (t * 1.6) % 1,
          air = s(p * Math.PI);
        lift = 0.42 * air;
        la.rotation.set(-2.6 - 0.3 * air, 0, -0.35 - 0.55 * air);
        ra.rotation.set(-2.6 - 0.3 * air, 0, 0.35 + 0.55 * air);
        ll.rotation.x = rl.rotation.x = 0;
        ll.rotation.z = -0.35 * air;
        rl.rotation.z = 0.35 * air;
        head.rotation.x = -0.4 * air - 0.19;
        body.position.y = -0.05 * c(p * Math.PI * 2) * (1 - air);
      }
    }
    return lift;
  }
  /** Seated pose at the dark council table (Challenge mode). */
  function sit(t: number, active: boolean, headYaw = 0) {
    const [la, ra] = arms,
      [ll, rl] = legs;
    root.rotation.x = root.rotation.z = 0;
    body.position.y = -0.04 + Math.sin(t * 2.1 + id) * 0.012;
    body.rotation.set(
      active ? 0.14 : 0.05,
      Math.sin(t * 0.9 + id * 1.7) * (active ? 0.14 : 0.07),
      Math.sin(t * 1.3 + id) * 0.03,
    );
    // Legs bent forward under the round table
    ll.rotation.set(-1.38, 0, -0.08);
    rl.rotation.set(-1.38, 0, 0.08);
    // Arms resting toward the tabletop; active picker gestures slightly
    const g = active ? Math.sin(t * 4.5) * 0.22 : Math.sin(t * 1.5 + id) * 0.05;
    la.rotation.set(-0.92 + g, 0.18, -0.22);
    ra.rotation.set(-0.92 - g, -0.18, 0.22);
    head.rotation.set(
      active ? -0.05 + Math.sin(t * 3.1) * 0.06 : -0.14 + Math.sin(t * 1.4 + id) * 0.05,
      headYaw + Math.sin(t * 1.1 + id * 2.3) * (active ? 0.14 : 0.2),
      Math.sin(t * 1.6 + id) * 0.04,
    );
    backs[2].rotation.x = 0.12;
    for (const w of wings) w.rotation.y = Math.sign(w.position.x) * 0.25;
  }
  return {
    root,
    marker,
    animate,
    celebrate,
    sit,
    get color() {
      return currentColor;
    },
    wear,
    setTeam,
  };
}
