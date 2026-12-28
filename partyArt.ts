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
  type PartyGame, ports,
  glassBalconies, glassFinishZ, glassLaneX, glassPairs, glassPaneCenter, glassPaneD, glassPaneW,
  spotlightCrates,
  spotlightBeam,
  mazeWalls,
  molePos,
  rouletteState, seaArena, balloonArena, balloonCover,
  rouletteCells, rouletteSize, captainBob, keyboardKeys, keyboardPitch,
  dalgonaSeat, keyboardWord, mazeCells, mazePitch, mazeStart, blindMazeGrid,
  rockZ, boulderLogZ,
  boulderLogLane,
  clockHands,
  clockGears,
} from "./partyGames";
import { hazeLamp } from "./festivalArt";
import { roll } from "./festival";

function arenaCamera({ x, z }: { x: number; z: number }) {
  view(0, 3 * z, 1.65 * z, 0, 0, .1 * z, frame(2 * x + 5, 2 * z + 4, 2.85 * z));
}

function glassHall(root: T.Group): Frame {
  const hall = group(root), pink = 0xe034d4, gold = 0xffd95a;
  const [start, finish] = glassBalconies;
  const length = start.far - finish.near, mid = (start.far + finish.near) / 2;
  const bulbs: [number, number, number, number, number][] = [];
  const lamp = (x: number, y: number, z: number, r = .085, color = 0xffe6a3) =>
    bulbs.push([x, y, z, r, color]);

  for (const sign of [-1, 1]) {
    // Pleated velvet, with scalloped gold swags between the light strings.
    const velvet = new T.PlaneGeometry(72, 42, 576, 2);
    const pos = velvet.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const u = pos.getX(i);
      pos.setZ(i, .29 * Math.sin(u * 5.24) + .09 * Math.sin(u * 10.48));
    }
    velvet.computeVertexNormals();
    mesh(hall, velvet, 0x810928, sign * 13.5, 0, mid).rotation.y = -sign * Math.PI / 2;
    for (let j = -6; j <= 6; j++) {
      const z = mid + j * 6;
      box(hall, 0x9a5c28, sign * 12.98, 0, z, .065, 36, .065);
      for (let i = -36; i <= 36; i++) lamp(sign * 12.88, i * .5, z, .105);
      if (j < 6) for (let i = 1; i < 20; i++) {
        const dip = Math.sin(i * Math.PI / 20);
        lamp(sign * 12.84, 6 - 2 * dip, z + i * .3, .075, gold);
      }
    }
    for (const edge of [-1, 1]) {
      const x = sign * (glassLaneX + edge * glassPaneW / 2);
      box(hall, 0x38445b, x, -.28, mid, .18, .42, length);
      neon(hall, pink, x, -.055, mid, .12, .055, length);
      if (edge > 0) for (let z = start.far; z > finish.near; z -= .34)
        lamp(x + sign * .095, -.04, z, .077, 0xfff2d3);
    }
    for (let j = 0; j < 5; j++) {
      const z = -4 - j * 11 + sign * 2;
      const top = new T.Vector3(sign * 10, 14, z);
      const base = new T.Vector3(-sign * 4, -9, z - 7);
      const axis = top.clone().sub(base);
      const cone = new T.ConeGeometry(3.8, axis.length(), 20, 1, true);
      const colors = [], vertices = cone.attributes.position;
      for (let i = 0; i < vertices.count; i++) {
        const a = vertices.getY(i) > 0 ? 1 : 0;
        colors.push(a, a, a);
      }
      cone.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
      const beam = new T.Mesh(cone, new T.MeshBasicMaterial({
        color: 0xc6deff, transparent: true, opacity: .14, vertexColors: true,
        depthWrite: false, blending: T.AdditiveBlending, fog: false,
      }));
      beam.position.lerpVectors(top, base, .5);
      beam.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), axis.normalize());
      root.add(beam);
      lamp(top.x, top.y, top.z, .34, 0xe8faff);
    }
  }
  for (let i = 0; i < length / .36; i++)
    neon(hall, i % 2 ? 0x44ff66 : gold, 0, -.38, start.far - i * .36, 1.13, .07, .095);

  for (const { near, far, half } of glassBalconies) {
    const z = (near + far) / 2, depth = near - far;
    box(hall, 0x431038, 0, -.62, z, half * 2, 1.18, depth);
    box(hall, 0x9d1441, 0, -.03, z, half * 2, .06, depth);
    for (const side of [-1, 1]) {
      for (const inset of [.16, .37])
        neon(hall, gold, side * (half - inset), .008, z, .05, .016, depth);
      const x = side * (half - .28);
      for (let i = 0; i <= 4; i++) {
        const pz = far + .28 + (depth - .56) * i / 4;
        box(hall, 0xbb7728, x, .46, pz, .18, .94, .18);
        lamp(x, 1.04, pz, .155);
      }
      neon(hall, pink, x, .78, z, .12, .12, depth - .56);
    }
    for (const edge of [near, far]) {
      neon(hall, gold, 0, -.14, edge, half * 2, .07, .09);
      neon(hall, pink, 0, -.68, edge, half * 2, .09, .09);
      for (let x = -half + .2; x < half; x += .32) lamp(x, -.41, edge, .095);
    }
  }
  for (const side of [-1, 1]) {
    box(hall, 0x9b1740, side * 3.6, 1.65, glassFinishZ, .72, 3.3, .64);
    for (const r of [3.25, 3.95]) neon(hall, r < 3.5 ? pink : gold, side * r, 1.65, glassFinishZ + .33, .09, 3.3, .08);
    for (let i = 0; i < 10; i++) lamp(side * 3.6, i * .33, glassFinishZ + .36, .12);
  }
  for (const r of [3.25, 3.6, 3.95]) {
    const arch = mesh(hall, new T.TorusGeometry(r, r === 3.6 ? .34 : .07, 8, 48, Math.PI),
      r === 3.6 ? 0x9b1740 : r < 3.5 ? pink : gold, 0, 3.3, glassFinishZ);
    if (r !== 3.6) glow(arch, arch.material.color.getHex());
  }
  for (let i = 0; i <= 36; i++) {
    const a = i * Math.PI / 36;
    lamp(3.6 * Math.cos(a), 3.3 + 3.6 * Math.sin(a), glassFinishZ + .36, .12);
  }
  batchRigid(hall);
  const obj = new T.Object3D(), tint = new T.Color();
  const lights = new T.InstancedMesh(new T.SphereGeometry(1, 7, 5), new T.MeshBasicMaterial(), bulbs.length);
  bulbs.forEach(([x, y, z, radius, color], i) => {
    obj.position.set(x, y, z);
    obj.scale.setScalar(radius);
    obj.updateMatrix();
    lights.setMatrixAt(i, obj.matrix);
    lights.setColorAt(i, tint.setHex(color));
  });
  root.add(lights);

  const count = glassPairs * 2, perPane = 22;
  const centers = Array.from({ length: count }, (_, i) => glassPaneCenter(i >> 1, i % 2 ? 1 : 0));
  const panes = new T.InstancedMesh(new T.BoxGeometry(glassPaneW, .09, glassPaneD),
    new T.MeshStandardMaterial({ color: 0x7ae6f5, transparent: true, opacity: .42,
      roughness: .12, metalness: .25, depthWrite: false }), count);
  const borders = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshBasicMaterial({ color: 0xa2f8ff }), count * 4);
  const shards = new T.InstancedMesh(new T.TetrahedronGeometry(1),
    new T.MeshBasicMaterial(), count * perPane);
  for (const pool of [panes, borders, shards]) {
    pool.frustumCulled = false;
    pool.count = 0;
    pool.instanceMatrix.setUsage(T.DynamicDrawUsage);
    root.add(pool);
  }
  const brokeAt = new Float64Array(count).fill(-1);
  const bits = Array.from({ length: count * perPane }, (_, i) => ({
    x: (roll(i, 1) - .5) * glassPaneW, z: (roll(i, 2) - .5) * glassPaneD,
    up: roll(i, 3) * 3.8, spin: roll(i, 4) * 16 - 8, size: .09 + roll(i, 5) * .19,
  }));
  let camZ = 0, camX = 0, lastTime = Infinity, mask = -1;
  let localId: number | undefined;
  return (m, players, me, t, dt) => {
    skybox(0x09050f, 18, 86, 0xffd6b0);
    // venues substitutes the first survivor for me once the local player is out.
    const reset = t < lastTime;
    if (reset || t === 0) localId = me.id;
    const spectating = me.out || me.id !== localId;
    let target = me;
    if (spectating) for (const q of players)
      if (!q.out && (target.out || q.z < target.z)) target = q;
    lastTime = t;
    const blend = reset ? 1 : 1 - Math.exp(-dt * (spectating ? 4 : 10));
    camZ += (target.z - camZ) * blend;
    camX += (target.x - camX) * blend;
    view(camX * .42, 4.6, camZ + 7.4, camX * .22, .7, camZ - 14, 62);

    let nextMask = 0;
    for (let i = 0; i < count; i++) if (m.shared.tiles[i] === 1) nextMask |= 1 << i;
    if (reset || mask !== nextMask) {
      panes.count = borders.count = 0;
      obj.rotation.set(0, 0, 0);
      centers.forEach(({ x, z }, i) => {
        if (nextMask & (1 << i)) {
          if (reset || !(mask & (1 << i))) brokeAt[i] = t;
          return;
        }
        brokeAt[i] = -1;
        obj.position.set(x, -.045, z);
        obj.scale.setScalar(1);
        obj.updateMatrix();
        panes.setMatrixAt(panes.count++, obj.matrix);
        for (const side of [-1, 1]) {
          obj.position.set(x, -.01, z + side * glassPaneD / 2);
          obj.scale.set(glassPaneW, .032, .034);
          obj.updateMatrix();
          borders.setMatrixAt(borders.count++, obj.matrix);
          obj.position.set(x + side * glassPaneW / 2, -.01, z);
          obj.scale.set(.034, .032, glassPaneD);
          obj.updateMatrix();
          borders.setMatrixAt(borders.count++, obj.matrix);
        }
      });
      panes.instanceMatrix.needsUpdate = borders.instanceMatrix.needsUpdate = true;
      mask = nextMask;
    }
    shards.count = 0;
    for (let i = 0; i < count; i++) {
      const age = t - brokeAt[i];
      if (brokeAt[i] < 0 || age >= 1.1) continue;
      const { x, z } = centers[i];
      for (let j = 0; j < perPane; j++) {
        const bit = bits[i * perPane + j], size = bit.size * Math.min(1, (1.1 - age) * 4);
        obj.position.set(x + bit.x * (1 + age), age * (bit.up - 11 * age), z + bit.z * (1 + age));
        obj.rotation.set(age * bit.spin, j + age * 5, age * 9);
        obj.scale.set(size, size * .16, size * 1.6);
        obj.updateMatrix();
        shards.setColorAt(shards.count, tint.setHex(Math.sin(j + age * bit.spin * 3) > .65 ? 0xffffff : 0x73ddff));
        shards.setMatrixAt(shards.count++, obj.matrix);
      }
    }
    if (shards.count) {
      shards.instanceMatrix.needsUpdate = true;
      shards.instanceColor!.needsUpdate = true;
    }
  };
}

export function partyStage(game: PartyGame, root: T.Group): Frame {
  if (game === "glass_bridge") return glassHall(root);
  if(game==="smuggle"||game==="corsairs"){
    const sea=game==="corsairs", quay=group(root);
    const edgeX=sea?seaArena.x+1.35:10.75, edgeZ=sea?seaArena.z+1.35:7.7;
    box(quay,0x114255,0,-.52,0,66,.78,58);
    if(!sea){
      for(let i=0;i<30;i++)box(quay,i%3===0?0x704638:0x855840,0,-.22,i*.5-7.25,20,.43,.485);
      for(const [x,z] of ports){
        const ring=mesh(quay,new T.RingGeometry(1.48,1.66,16),0xc69b59,x,.025,z);
        ring.rotation.x=-Math.PI/2;
      }
    }
    for(const side of [-1,1]){
      for(let j=-5;j<=5;j++){
        const x=j*edgeX/5;
        box(quay,0x382a2a,x,.05,side*edgeZ,.34,1.25,.34);
        box(quay,0xb2763b,x,.7,side*edgeZ,.43,.16,.43);
        if(j%2===0)neon(quay,0xff983a,x,.94,side*edgeZ,.22,.35,.22);
      }
      for(let i=0;i<16;i++){
        const x=side*(edgeX+1+Math.sin(i*12)*.7);
        mesh(quay,new T.DodecahedronGeometry(1.5+i%3*.3),0x293345,x,-.74,(i-7.5)*(sea?1.95:1.7));
      }
      const tower=group(quay,side*(edgeX+.25),0,-edgeZ-.3);
      mesh(tower,new T.CylinderGeometry(.63,1.25,4,8),0x755449,0,1.6,0);
      neon(tower,0xffbf57,0,4,0,1.1,1,1.1);
      mesh(tower,new T.ConeGeometry(1.3,1.5,8),0x843740,0,5.25,0);
    }
    batchRigid(quay);
    const beacon=group(root);
    for(let i=0;i<3;i++){
      const arc=glow(mesh(beacon,new T.TorusGeometry((sea?seaArena.whirlpool:1.55)-i*(sea?.55:.38),.065,5,30,4.7),0xffffff),sea?0x28bbff:0xffbc28);
      arc.rotation.x=Math.PI/2;arc.rotation.z=i*2;
    }
    const items=instances(root,48,new T.OctahedronGeometry(.42));
    const fleet=instances(root,230);
    const surf=instances(root,70);
    return (m,players,me,t)=>{
      skybox(0x161b34,sea?39:24,sea?85:57,0xffdeac);
      if(sea)arenaCamera(seaArena);else view(0,19,14,0,0,.6,frame(24,18,23));
      const [x,z]=ports[Math.floor(t/10)%4];
      beacon.position.set(sea?0:x,.14,sea?0:z);beacon.rotation.y=t*1.8;
      for(let i=0;i<60;i++){
        const x=(sea?edgeX:12)*Math.sin(i*2.39+t*.042),z=(sea?edgeZ:8)*Math.sin(i*1.873+t*.09);
        if(sea||Math.abs(x)>10)surf.add(i%3?0x216174:0x30828b,x,-.105,z,.38+.32*Math.sin(i+t),.04,.055);
      }
      surf.flush();
      for(const o of m.shared.ore)if(!o.index){
        const y=.62+.13*Math.sin(t*3+o.x);
        if(sea){
          fleet.add(0x147456,o.x,y,o.z,.8,.8,.8);
          fleet.add(0xfafde7,o.x,y+.43,o.z,.64,.06,.2);
          fleet.add(0xfafde7,o.x,y+.43,o.z,.2,.06,.64);
        }else items.add(0x35ffee,o.x,y,o.z,.86,1.36,.86,t*2);
      }
      for(const p of players)if(!p.out){
        const a=p.face,x=p.x,z=p.z;
        if(sea){
          const c=p.id===me.id?0xffdb53:0xbf3242;
          const part=(col:number,d:number,y:number,w:number,h:number,l:number)=>fleet.add(col,x+Math.sin(a)*d,y,z+Math.cos(a)*d,w,h,l,a);
          part(0x472e29,0,.21,1.23,.52,1.94);
          part(0x69402c,1.04,.26,.81,.51,.4);
          part(0xce8d44,1.25,.33,.41,.42,.26);
          part(0xe4ac4d,-.98,.66,1.32,.14,.12);
          part(0xffefcf,-.78,1.58,1.43,.09,.15);
          part(0x3f2520,-.78,2.4,1.58,.075,.09);
          part(c,-.78,2.7,.65,.26,.085);
          for(const d of [-1,1]){
            const u=Math.cos(a)*d*.59,v=-Math.sin(a)*d*.59;
            fleet.add(0x70412a,x+u,.66,z+v,.12,.19,1.87,a);
            fleet.add(0x88cddd,x+u-1.42*Math.sin(a),.02,z+v-1.42*Math.cos(a),.09,.04,.48+.27*Math.sin(t*7),a-d*.3);
          }
          part(0xb17946,0,.49,1.33,.16,2);
          part(0x221f2b,.97,.76,.35,.35,1.25);
          part(0x684135,-.78,1.45,.1,2.4,.1);
          part(c,-.78,1.95,1.35,.86,.14);
          part(0xffedcd,-.78,1.95,.16,.86,.17);
          if(p.id===me.id)for(let i=0;i<5;i++)part(0xffda73,2+i*.55,.2,.09,.08,.23);
        }else for(let i=0;i<(p.sim?.progress??0);i++)items.add(0xffbf35,x+.22*(i-1.5),1.75,z,.26,.45,.26,t);
      }
      for(const sh of m.bullets)items.add(0xff9222,sh.x,.75,sh.z,.7,.7,.7);
      items.flush();fleet.flush();
    };
  }
  if (game === "seesaw") {
    const sea = neon(root, 0x10475c, 0, -3.2, 0, 56, 0.25, 56);
    const pivot = mesh(root, new T.ConeGeometry(1.4, 3.2, 8), 0x3a3230, 0, -1.7, 0);
    pivot.castShadow = false;
    const deck = group(root);
    box(deck, 0x7c5334, 0, -0.35, 0, 13.4, 0.7, 13.4);
    for (let i = -5; i <= 5; i += 2) {
      box(deck, 0x5c3b24, i, 0.02, 0, 0.14, 0.04, 13.2);
      box(deck, 0x5c3b24, 0, 0.02, i, 13.2, 0.04, 0.14);
    }
    for (const s of [-1, 1]) {
      neon(deck, 0xffaa33, s * 6.65, 0.06, 0, 0.14, 0.12, 13.4);
      neon(deck, 0xffaa33, 0, 0.06, s * 6.65, 13.4, 0.12, 0.14);
    }
    batchRigid(deck);
    hazeLamp(root, 0, 6, 0, 0xffcf88, 20);
    return (m, p, me, t) => {
      skybox(0x1b2f44, 18, 56, 0xffe4be);
      view(0, 16.5, 15.5, 0, 0, 0.5, frame(19, 17, 22));
      const tx = (m.shared.tiles[0] ?? 0) / 1000;
      const tz = (m.shared.tiles[1] ?? 0) / 1000;
      deck.scale.set(m.shared.space, 1, m.shared.space);
      deck.rotation.z = -tx;
      deck.rotation.x = tz;
      sea.position.y = -3.2 + 0.12 * Math.sin(t * 2);
    };
  }

  if (game === "spotlight") {
    const g = group(root);
    box(g, 0x262933, 0, -0.4, 0, 21, 0.8, 15.5);
    for (const s of [-1, 1]) {
      box(g, 0x1b1e26, s * 10.4, 1.4, 0, 0.7, 2.8, 15.5);
      box(g, 0x1b1e26, 0, 1.4, s * 7.6, 21, 2.8, 0.7);
    }
    for (const [cx, cz] of spotlightCrates) {
      box(g, 0x5c4738, cx, 0.9, cz, 2.0, 1.8, 2.0);
      box(g, 0x3d2f26, cx, 1.86, cz, 2.1, 0.14, 2.1);
    }
    batchRigid(g);
    const discs = [0, 1, 2].map(() => {
      const d = glow(
        mesh(root, new T.CircleGeometry(2.35, 28), 0xffe27a, 0, 0.05, 0),
        0xffc830,
      );
      d.rotation.x = -Math.PI / 2;
      return d;
    });
    const lamps = [0, 1, 2].map(() => hazeLamp(root, 0, 3.8, 0, 0xffd266, 9));
    const keys = instances(root, 12, new T.OctahedronGeometry(0.42));
    return (m, p, me, t) => {
      skybox(0x0d111c, 16, 48, 0xa8c4e8);
      view(0, 19.5, 12.5, 0, 0, 0.6, frame(22, 17, 22));
      for (let i = 0; i < 3; i++) {
        const bm = spotlightBeam(m.seed, i, t);
        discs[i].position.set(bm.x, 0.05, bm.z);
        lamps[i].position.set(bm.x, 3.6, bm.z);
      }
      for (const o of m.shared.ore)
        keys.add(0xffd43b, o.x, 0.75 + 0.14 * Math.sin(t * 4 + o.x), o.z, 1, 1.4, 1, t * 2);
      keys.flush();
    };
  }

  if (game === "keyboard") {
    const base = group(root);
    box(base,0x101523,0,-.52,0,23.5,.5,9.3);
    for (const side of [-1,1]) {
      neon(base,0x41baff,0,-.21,side*4.45,23,.06,.065);
      box(base,0x374360,side*11.54,-.22,0,.24,.14,9);
    }
    const canvas = document.createElement("canvas");
    canvas.width = 1600;
    canvas.height = 480;
    const ctx = canvas.getContext("2d")!;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "900 99px Arial";
    ctx.fillStyle = "#f4fbff";
    for (const {ch,x,z} of keyboardKeys) {
      box(base,0x080c16,x,-.16,z,2.2,.25,2.2);
      ctx.fillText(ch,800 + x*160/keyboardPitch,244 + z*160/keyboardPitch);
    }
    batchRigid(base);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    const labels = new T.Mesh(new T.PlaneGeometry(10*keyboardPitch,3*keyboardPitch),
      new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}));
    labels.rotation.x = -Math.PI/2;
    labels.position.y = .024;
    root.add(labels);
    const keys = instances(root, 78);
    return (m,players,me,t) => {
      skybox(0x101326,26,60,0xe5edff);
      view(0,18,10,0,0,0,frame(25.5,12,19));
      const s = me.sim;
      const word = keyboardWord(m.seed, me.id, s?.origin ?? 0);
      const n = s?.progress ?? 0;
      keyboardKeys.forEach(({ch,x,z},i) => {
        const wrong = s && s.delay > 0 && s.levels[0] === i;
        const next = ch === word[n], done = word.slice(0,n).includes(ch);
        const accent = wrong ? 0xff3232 : next ? 0x45ff91 : done ? 0x21976c : 0x445576;
        keys.add(accent,x,-.095,z,2.12,.15,2.12);
        keys.add(wrong ? 0xb61c35 : next ? 0x128654 : done ? 0x185143 : 0x242b40,x,-.025,z,1.96,.06,1.96);
        keys.add(accent,x,.013,z+.78,next ? 1.1+.35*Math.sin(7*t) : .46,.012,.07);
      });
      keys.flush();
    };
  }

  if (game === "dalgona") {
    const hall = group(root);
    box(hall,0x21161b,0,-.22,0,44,.4,36);
    box(hall,0x301c21,0,4,-9,36,9,.5);
    for (let j=-6;j<=6;j++) {
      box(hall,0x56352a,j*2.7,4,-8.6,.46,9,.6);
      neon(hall,0xffac43,j*2.7,3,-8.26,.085,5.6,.09);
      box(hall,0x704128,j*2.7,0,0,.045,.02,22);
    }
    for (const side of [-1,1]) {
      const z = dalgonaSeat(side>0 ? 1 : 0).tableZ;
      box(hall,0x482519,0,.78,z,17.4,.42,2.1);
      for (let j=-2;j<=2;j++)
        box(hall,j%2 ? 0x92502a : 0x804025,0,1,z+j*.4,17.5,.1,.39);
      for (const edge of [-1,1]) {
        box(hall,0xe3a040,0,.91,z+edge*1.05,17.5,.12,.08);
        for (const x of [-8,0,8]) box(hall,0x37242a,x,.35,z+edge*.77,.46,.74,.46);
      }
      const lamp = new T.SpotLight(0xffbf65,155,16,1.02,.64);
      lamp.position.set(0,8,z);
      lamp.target.position.set(0,0,z);
      root.add(lamp,lamp.target);
    }
    const seats = Array.from({length:10},(_,i)=>{
      const {x,side,tableZ:z} = dalgonaSeat(i);
      const hinge = side*.82;
      box(hall,0x4a2c20,x,.36,z+side*2.12,1.42,.72,.44);
      box(hall,0xa96833,x,.8,z+side*2.12,1.5,.2,.5);
      mesh(hall,new T.CylinderGeometry(.79,.67,.085,32),0xb6a893,x,1.1,z);
      mesh(hall,new T.TorusGeometry(.74,.045,6,32),0xffbd51,x,1.15,z).rotation.x=Math.PI/2;
      box(hall,0x392c2b,x,.8,hinge,.55,1.6,.6);
      mesh(hall,new T.CylinderGeometry(.32,.32,.94,12),0xa36b35,x,1.62,hinge).rotation.z=Math.PI/2;
      const arm = group(root,x,1.62,hinge);
      box(arm,0x984f25,0,0,side*1.18,.32,.32,2.36);
      for (const d of [.45,1.68,1.93]) box(arm,0xe19a40,0,0,side*d,.39,.39,.13);
      const reach = z-hinge;
      box(arm,0x72371b,0,0,reach,1.45,.86,1.08);
      for (const h of [-.45,.45]) box(arm,0x343038,0,h,reach,1.57,.14,1.19);
      for (const u of [-.49,.49]) {
        box(arm,0x514853,u,0,reach,.18,.94,1.14);
        box(arm,0xffb33e,u,0,reach+side*.59,.1,.13,.06);
      }
      batchRigid(arm);
      return {x,z,side,arm};
    });
    batchRigid(hall);
    const cookies = instances(root,10,new T.CylinderGeometry(.5,.5,1,32));
    const crumbs = instances(root,100);
    return (m,players,me,t)=>{
      skybox(0x170e17,26,52,0xffcc88);
      view(0,16,13,0,1,.35,frame(24,16,19));
      for (const {x,z,side,arm} of seats) {
        const s = players.find(p=>!p.spectator && p.sim?.x===x && Math.sign(p.sim.z)===side)?.sim;
        const age = s && s.hp<=0 ? 1.2-s.clock : -1;
        const strike = age<0 ? 0 : age<.16 ? (age/.16)**3 :
          age<.48 ? 1-.17*Math.sin((age-.16)*Math.PI/.32) :
          .5+.5*Math.cos(Math.min(1,(age-.48)/.72)*Math.PI);
        arm.rotation.x = -side*1.16*(1-strike);
        if (!s) continue;
        if (age<.16) {
          const closed = !m.shared.tiles[0];
          cookies.add(closed ? 0xb7844e : s.progress===101 ? 0xffdf69 : 0xed962e,
            x,closed ? 1.25 : 1.2,z,closed ? 1.36 : 1.23,closed ? .21 : .11,closed ? 1.36 : 1.23);
          if (!closed) for (let j=0;j<4-s.hp;j++) {
            const a = j*2.4;
            crumbs.add(0x702716,x+.42*Math.cos(a),1.26,z+.42*Math.sin(a),.34,.014,.034,-a);
          }
        } else {
          const u = Math.min(1,(age-.16)*2.6);
          for (let j=0;j<10;j++) {
            const a = j*2.4, r = .3+u*(.42+.1*(j%4));
            crumbs.add(0xd67a24,x+r*Math.cos(a),1.2+u*(1-u)*(2+j%3),z+r*Math.sin(a),.17,.085,.13,a+u*5);
          }
        }
      }
      cookies.flush();
      crumbs.flush();
    };
  }

  if (game === "blind_maze") {
    const stone = group(root);
    neon(stone,0x481569,0,-6,0,90,.2,mazeStart*2+46);
    for (let i=0;i<82;i++) {
      const x = (i%2 ? 1 : -1)*(8+roll(174,i)*8), z = (roll(329,i)*2-1)*(mazeStart+6);
      const h = 2+roll(32,i)*4;
      mesh(stone,new T.CylinderGeometry(.42,.95,h,5),0x241933,x,h/2-6,z);
      neon(stone,i%4 ? 0xac52fa : 0xff9941,x,h-6,z,.43,.18,.43);
    }
    for (const side of [-1,1]) {
      const z = side*(mazeStart+1.1), trim = side<0 ? 0xffbc38 : 0x5abdc3;
      box(stone,0x373047,0,-.45,z,14,.9,2.2);
      neon(stone,trim,0,.015,side*(mazeStart+.09),14,.03,.13);
      for (const x of [-6.6,6.6]) {
        box(stone,0x564465,x,1.48,z,.68,3,.8);
        for (const y of [.28,2.7]) box(stone,trim,x,y,z,.92,.3,1);
      }
      if (side < 0) box(stone,trim,0,3.2,z+side*.83,14,.35,.5);
      else for (const x of [-6,6]) box(stone,trim,x,3.2,z+.5,2,.35,.5);
      if (side<0) {
        for(let j=0;j<3;j++) box(stone,0xb87b2c,0,3.55+j*.25,z,11-j*3,.26,.7);
        mesh(stone,new T.OctahedronGeometry(.63),trim,0,4.52,z);
      }
    }
    batchRigid(stone);
    const tiles = instances(root, mazeCells.length*5);
    const tint = new T.Color(), dark = new T.Color(0x40394f), aqua = new T.Color(0x28ffe3);
    let lastSeed: number | undefined, safe: number[] = [];
    return (m,players,me,t) => {
      skybox(0x160d2b,64,100,0xffdbac);
      view(0,46,27,0,0,1.8,frame(23,2*mazeStart+5,51));
      if (lastSeed !== m.seed) safe = blindMazeGrid(lastSeed = m.seed);
      mazeCells.forEach(({x,z},i) => {
        const ticks = m.shared.tiles[i] ?? 0;
        const flash = Math.max(0,-ticks/22);
        const light = m.phase === "play" && t < 0.5 && safe[i] ? 1 : Math.max(0,ticks/90)*.38;
        const y = -.42*flash;
        tiles.add(flash ? 0xff502c : light ? 0x12bbbc : 0x201e32,x,y-.38,z,mazePitch-.04,.6,mazePitch-.04);
        tiles.add(flash ? 0xb23b34 : tint.copy(dark).lerp(aqua,light).getHex(),x,y-.1,z,mazePitch-.17,.2,mazePitch-.17);
        if (flash) for(let j=0;j<3;j++) tiles.add(0xff9a41,x+Math.sin(j*4)*.7,y+flash*j*.4,z+Math.cos(j*4)*.7,.18,.25,.16,t*6);
      });
      tiles.flush();
    };
  }

  if (game === "captain_says") {
    const ship = group(root);
    box(ship,0x103953,0,-.84,0,72,.5,68);
    for (let j=0;j<5;j++) {
      box(ship,j===3 ? 0xcb913a : 0x482733,0,-.66+j*.43,-6,14+j*.76,.43,4+j*.44);
    }
    for (let i=0;i<35;i++) box(ship,i%2 ? 0x784435 : 0x653636,(i-17)*.49,1.34,-6,.47,.15,5.9);
    for (const side of [-1,1]) {
      box(ship,0x382334,side*7.7,2.15,-6,.34,1.72,6);
      for (let j=0;j<4;j++) {
        const x = side*(3+j*1.6);
        box(ship,0x261628,x,.52,-3.23,.86,.72,.24);
        neon(ship,0xffac43,x,.52,-3.09,.61,.45,.05);
      }
      box(ship,0x382126,side*6,3.6,-7.8,.32,5,.32);
      box(ship,0xbd913d,side*6,5.85,-7.8,3.5,.18,.18);
      box(ship,0x682536,side*6,4.74,-7.8,3.2,2,.13);
      mesh(ship,new T.OctahedronGeometry(.52),0xffcf6a,side*6,4.75,-7.65);
    }
    // A masked scarlet raven with a gilded beak and a feathered tricorne.
    mesh(ship,new T.CylinderGeometry(.62,1.25,2.1,10),0xb41837,0,2.42,-4.46);
    mesh(ship,new T.SphereGeometry(1.13,16,12),0xdc2440,0,4,-4.46);
    mesh(ship,new T.SphereGeometry(1,16,12),0xfff2d5,0,4.04,-3.8).scale.set(.93,.82,.48);
    for (const side of [-1,1]) {
      box(ship,0x21182a,side*.37,4.18,-3.36,.41,.13,.13).rotation.z = side*.32;
      box(ship,0x251a2d,side*.72,5.02,-4.27,1.66,.35,1.38).rotation.z=side*.28;
      box(ship,0xf5bd4b,side*.72,5.19,-4.27,1.67,.07,1.39).rotation.z=side*.28;
    }
    mesh(ship,new T.ConeGeometry(.29,.83,5),0xffb134,0,3.93,-3.1).rotation.x=1.98;
    mesh(ship,new T.DodecahedronGeometry(.65),0x241a2c,0,5.1,-4.38);
    mesh(ship,new T.OctahedronGeometry(.64),0x34e1cb,1,5.65,-4.46).scale.x=.36;
    batchRigid(ship);
    const flags = [0xff162e,0xffffff];
    const arms = flags.map((color,i) => {
      const side = i ? 1 : -1;
      const arm = group(root,side*.74,3.06,-4.04);
      box(arm,0x9c1830,side*.86,0,0,1.87,.55,.57);
      box(arm,0xffbf4b,side*1.6,0,0,.24,.65,.65);
      const hand = group(arm,side*1.94);
      mesh(hand,new T.DodecahedronGeometry(.35),0x332139);
      box(hand,0xf1ad42,0,.82,0,.13,2.5,.13);
      neon(hand,color,side*.99,1.35,0,1.95,1.32,.12);
      batchRigid(arm);
      batchRigid(hand);
      return {arm,hand,side};
    });
    const waves = instances(root,100), rig = instances(root,90);
    const barrels = instances(root,40,new T.CylinderGeometry(1,1,1,14));
    const sinks = new Map<number,number>();
    let lastTime = Infinity;
    return (m,players,me,t,dt) => {
      skybox(0x13182c,25,66,0xffdeb7);
      view(0,14,21,0,1,-.5,frame(24,18,23));
      if (t < lastTime) sinks.clear();
      lastTime = t;
      const shown = m.shared.tiles[1];
      arms.forEach(({arm,hand,side},i) => {
        const target = side*(shown === i+1 ? .93 : -.86);
        arm.rotation.z += (target-arm.rotation.z)*(t<.1 ? 1 : 1-Math.exp(-dt*29));
        hand.rotation.z = -arm.rotation.z;
      });
      for(let j=0;j<100;j++){
        const x = (j%10-5)*3.1+Math.sin(j*47+t), z = Math.floor(j/10)*1.5-3;
        waves.add(j%4 ? 0x1b6481 : 0x4ca9be,x,-.57+Math.sin(t*2+j)*.08,z,1.65,.12,.19);
      }
      for (const p of players) {
        if (!p.sim) continue;
        const {x,z} = p;
        const dead = p.out || p.sim.hp <= 0;
        if (!dead || t < .1) sinks.delete(p.id);
        if (dead && !sinks.has(p.id)) sinks.set(p.id,t);
        const fall = dead ? Math.max(0,t-sinks.get(p.id)!) : 0;
        if (fall > 1) continue;
        const y = captainBob(x,z,t)-fall*2;
        barrels.add(0xa56538,x,y-.64,z,.96,1.28,.96);
        for(const h of [.16,.87]) barrels.add(0x322635,x,y-h,z,.99,.14,.99);
        barrels.add(p.id===me.id ? 0xffbd36 : 0xd19054,x,y-.02,z,.91,.05,.91);
        const len = (z+2.25)*Math.max(0,1-fall*3);
        rig.add(0xc39660,x,-.24,-3+len/2,.095,.095,len);
        const flag = p.sim.origin;
        if (flag && !dead) {
          const side = flag===1 ? -1 : 1;
          rig.add(0xfdc56b,x+side*.65,y+1,z,.07,1.85,.07);
          rig.add(flags[flag-1],x+side*1.09,y+1.59,z,.88,.68,.09);
        }
      }
      waves.flush(); barrels.flush(); rig.flush();
    };
  }

  if (game === "roulette") {
    const g = group(root);
    neon(g, 0xba250d, 0, -4.5, 0, 36, 0.2, 26);
    for (const s of [-1, 1]) {
      box(g, 0x2c2836, s * 9.5, 1.0, 0, 0.8, 2.4, 14.5);
      box(g, 0x2c2836, 0, 1.0, s * 7.2, 19.8, 2.4, 0.8);
    }
    batchRigid(g);
    const doors = instances(root, 16*6);
    return (m, p, me, t) => {
      skybox(0x21161f, 18, 52, 0xffcaa0);
      view(0, 19.5, 12.5, 0, 0, 0.6, frame(21, 16, 22));
      const { phase, bad, dropped } = rouletteState(m.seed, t);
      rouletteCells.forEach(({x,z}, i) => {
        const hazard = bad.includes(i);
        if (dropped && hazard) return;
        const warn = hazard && phase >= 0 && phase < 1;
        const y = warn && phase > .75 ? Math.sin(t*45)*.05 : 0;
        const w = rouletteSize.x-.12, d = rouletteSize.z-.12;
        const edge = warn ? (phase > .55 ? 0xff3020 : 0xffad25) : 0x37edaa;
        doors.add(edge,x,y-.34,z,w,.61,d);
        doors.add(warn ? 0x972d26 : 0x265257,x,y-.09,z,w-.25,.18,d-.25);
        if (warn) {
          for (const a of [-.78,.78]) doors.add(edge,x,y+.02,z,1.35,.04,.18,a);
          doors.add(edge,x,y+.02,z+1.14,(1-phase)*(w-.6),.04,.13);
        }
      });
      doors.flush();
    };
  }

  if (game === "boulder") {
    const floor = instances(root, 260);
    const logs = instances(root, 60);
    const rock = mesh(root, new T.DodecahedronGeometry(3.5, 1), 0x6b5c4f, 0, 3.2, 8);
    let camZ = 0;
    return (m, p, me, t, dt) => {
      skybox(0x2d2420, 14, 58, 0xffd098);
      camZ += (me.z - camZ) * (t < 0.1 ? 1 : 1 - Math.exp(-dt * 10));
      view(me.x * 0.35, 6.4, camZ + 9.2, me.x * 0.2, 1.0, camZ - 12, 64);
      const bZ = rockZ(t);
      rock.position.set(0, 3.3, bZ);
      rock.rotation.x = -t * 2.2;
      const startSeg = Math.max(-2, Math.floor(-camZ / 4) - 4);
      for (let seg = startSeg; seg < startSeg + 26; seg++) {
        const z = -seg * 4 - 2;
        floor.add(seg % 2 ? 0x665645 : 0x5c4d3e, 0, -0.25, z, 9.2, 0.5, 4.0);
        for (const s of [-1, 1]) {
          floor.add(0x473c32, s * 5.2, 2.2, z, 1.4, 5.2, 4.0);
          if (seg % 4 === 0) floor.add(0xff9b33, s * 4.5, 3.4, z, 0.35, 0.55, 0.35);
        }
        if (seg === 44) floor.add(0x33ffee, 0, 0.06, z, 9.0, 0.12, 1.5);
      }
      floor.flush();
      for (let k = 0; k < 14; k++) {
        const lz = boulderLogZ(m.seed, k);
        if (Math.abs(lz - camZ) > 60) continue;
        const lt = boulderLogLane(m.seed, k);
        if (lt === 0) logs.add(0x7a4826, 0, 0.48, lz, 8.6, 0.72, 0.72);
        else if (lt === 1) logs.add(0x52463d, -2.2, 1.1, lz, 4.4, 2.2, 0.9);
        else logs.add(0x52463d, 2.2, 1.1, lz, 4.4, 2.2, 0.9);
      }
      logs.flush();
    };
  }

  if (game === "pendulum") {
    const g = group(root);
    mesh(g, new T.CylinderGeometry(8.1, 8.5, 1.0, 24), 0xe6dac0, 0, -0.5, 0);
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI * 2) / 12;
      box(g, 0x262228, Math.sin(a) * 7.1, 0.04, Math.cos(a) * 7.1, 0.25, 0.08, 0.95).rotation.y = a;
    }
    mesh(g, new T.CylinderGeometry(1.15, 1.3, 1.8, 12), 0xb88940, 0, 0.9, 0);
    batchRigid(g);
    const longHand = box(root, 0x222028, 0, 0.55, 0, 15.6, 0.3, 0.34);
    const shortHand = box(root, 0xb88940, 0, 0.55, 0, 10.6, 0.32, 0.42);
    const gearWarns = [0, 1].map(() => {
      const gw = glow(
        mesh(root, new T.RingGeometry(1.15, 1.5, 20), 0xff4422, 0, 0.07, 0),
        0xff2200,
      );
      gw.rotation.x = -Math.PI / 2;
      return gw;
    });
    const gears = [0, 1].map(() =>
      mesh(root, new T.CylinderGeometry(1.1, 1.1, 0.35, 10), 0x8f6632, 0, 12, 0),
    );
    return (m, p, me, t) => {
      skybox(0x211d28, 18, 54, 0xffe2b5);
      view(0, 18.5, 13.5, 0, 0, 0.5, frame(20, 17, 22));
      const { longA, shortA } = clockHands(t);
      longHand.rotation.y = -longA;
      shortHand.rotation.y = -shortA;
      const { gp, list } = clockGears(m.seed, t);
      for (let k = 0; k < 2; k++) {
        const gItem = list[k];
        if (!gItem) {
          gearWarns[k].visible = gears[k].visible = false;
          continue;
        }
        gearWarns[k].position.set(gItem.gx, 0.07, gItem.gz);
        gearWarns[k].visible = gp < 0.78;
        gears[k].position.set(gItem.gx, Math.max(0.25, (0.72 - gp) * 20), gItem.gz);
        gears[k].rotation.y = t * 4;
        gears[k].visible = gp < 0.85;
      }
    };
  }

  if (game === "crates") {
    const g = group(root);
    box(g, 0x3b383d, 0, -0.4, 0, 13.2, 0.8, 13.2);
    for (const s of [-1, 1]) {
      box(g, 0x26242b, s * 6.8, 1.5, 0, 0.6, 3.6, 13.6);
      box(g, 0x26242b, 0, 1.5, s * 6.8, 13.6, 3.6, 0.6);
    }
    batchRigid(g);
    const stacks = instances(root, 90);
    const warn = glow(box(root, 0xff5511, 0, 0.08, 0, 2.1, 0.1, 2.1), 0xff3300);
    const star = glow(
      mesh(root, new T.OctahedronGeometry(0.5), 0xffd43b, 0, 1.5, 0),
      0xffaa00,
    );
    return (m, p, me, t) => {
      skybox(0x242029, 18, 52, 0xffd6a0);
      view(0, 17.5, 14.5, 0, 0.8, 0.4, frame(17, 16, 22));
      for (let c = 0; c < 25; c++) {
        const h = m.shared.tiles[c] ?? 0;
        const cx = ((c % 5) - 2) * 2.4;
        const cz = (Math.floor(c / 5) - 2) * 2.4;
        for (let lvl = 0; lvl < h; lvl++) {
          stacks.add(
            [0x8f5b34, 0x73492b, 0xa8703f][lvl % 3],
            cx,
            0.55 + lvl * 1.1,
            cz,
            2.25,
            1.06,
            2.25,
          );
        }
      }
      stacks.flush();
      const wc = m.shared.tiles[25] ?? -1;
      warn.visible = wc >= 0;
      if (wc >= 0) {
        const wx = ((wc % 5) - 2) * 2.4;
        const wz = (Math.floor(wc / 5) - 2) * 2.4;
        warn.position.set(wx, (m.shared.tiles[wc] ?? 0) * 1.1 + 0.08, wz);
      }
      const st = m.shared.ore[0];
      if (st) {
        const gx = Math.max(0, Math.min(4, Math.round(st.x / 2.4 + 2)));
        const gz = Math.max(0, Math.min(4, Math.round(st.z / 2.4 + 2)));
        const sh = (m.shared.tiles[gz * 5 + gx] ?? 0) * 1.1;
        star.position.set(st.x, sh + 1.15 + 0.16 * Math.sin(t * 4), st.z);
        star.rotation.y = t * 3;
      }
    };
  }

  if (game === "fishing") {
    const g = group(root);
    // Ice rim surrounding dark blue lagoon
    for (const s of [-1, 1]) {
      box(g, 0xc7e0f5, s * 10.2, 0.1, 0, 3.2, 0.6, 15);
      box(g, 0xc7e0f5, 0, 0.1, s * 6.8, 22, 0.6, 3.2);
    }
    neon(g, 0x0d3b54, 0, -0.4, 0, 18.5, 0.2, 11.5);
    batchRigid(g);
    const fish = instances(root, 16, new T.IcosahedronGeometry(0.55, 1));
    const bobbers = instances(root, 12, new T.SphereGeometry(0.32, 8, 6));
    return (m, players, me, t) => {
      skybox(0x132236, 18, 54, 0xd8ecff);
      view(0, 19.5, 10.5, 0, 0, 0.5, frame(21, 15, 22));
      for (const f of m.shared.ore) {
        const kind = f.index % 8;
        const col = kind === 3 ? 0xe03a28 : kind === 2 ? 0xffd43b : 0x7fd4ff;
        fish.add(col, f.x, -0.05, f.z, 1.35, 0.45, 0.72, f.index >= 8 ? 0 : Math.PI);
      }
      fish.flush();
      for (const q of players) {
        if (q.out) continue;
        bobbers.add(colors[q.id], q.x, 0.22 + 0.08 * Math.sin(t * 5 + q.id), q.z, 1, 1, 1);
      }
      bobbers.flush();
    };
  }

  if (game === "balloon") {
    const g = group(root);
    const edgeX = balloonArena.x + .8, edgeZ = balloonArena.z + .8;
    box(g, 0x35485c, 0, -0.4, 0, 2 * edgeX, 0.8, 2 * edgeZ);
    for (const s of [-1, 1]) {
      neon(g, 0x62d9ff, s * edgeX, 0.4, 0, 0.25, 0.8, 2 * edgeZ);
      neon(g, 0x62d9ff, 0, 0.4, s * edgeZ, 2 * edgeX, 0.8, 0.25);
    }
    for (const { x, z, r } of balloonCover) {
      mesh(g, new T.CylinderGeometry(r, r, 2.1, 16), 0x65768d, x, 1.05, z);
      mesh(g, new T.CylinderGeometry(r * .83, r, .32, 16), 0xb9cddb, x, 2.26, z);
      glow(mesh(g, new T.CylinderGeometry(r + .01, r + .01, .13, 16), 0xffc661, x, 1.94, z), 0xff8325);
    }
    batchRigid(g);
    const skiffs = colors.map((c) => {
      const b = group(root);
      box(b, c, 0, 0.42, 0, 1.1, 0.38, 1.55);
      box(b, 0x202632, 0, 0.65, -0.1, 0.65, 0.24, 0.8);
      batchRigid(b);
      return b;
    });
    const balloons = instances(root, 32, new T.SphereGeometry(0.32, 10, 8));
    const darts = instances(root, 40, new T.SphereGeometry(0.16, 6, 6));
    return (m, players, me, t) => {
      skybox(0x283c54, 36, 80, 0xffe8c2);
      arenaCamera(balloonArena);
      skiffs.forEach((s) => (s.visible = false));
      for (const q of players) {
        if (q.out) continue;
        const sk = skiffs[q.id];
        sk.visible = true;
        sk.position.set(q.x, 0.1, q.z);
        sk.rotation.y = q.face;
        const hp = q.sim?.hp ?? 0;
        for (let bIdx = 0; bIdx < hp; bIdx++) {
          const off = (bIdx - (hp - 1) / 2) * 0.58;
          balloons.add(
            colors[q.id],
            q.x - Math.sin(q.face) * 0.9 + Math.cos(q.face) * off,
            1.45 + 0.1 * Math.sin(t * 4 + bIdx),
            q.z - Math.cos(q.face) * 0.9 - Math.sin(q.face) * off,
            1,
            1.15,
            1,
          );
        }
      }
      balloons.flush();
      for (const sh of m.bullets) darts.add(0xffdc42, sh.x, 0.65, sh.z, 1, 1, 1);
      darts.flush();
    };
  }

  // maze (Labirynt Minotaura)
  const g = group(root);
  box(g, 0x38343c, 0, -0.4, 0, 22, 0.8, 15.5);
  for (const s of [-1, 1]) {
    box(g, 0x2a2730, s * 10.9, 1.3, 0, 0.8, 2.6, 15.5);
    box(g, 0x2a2730, 0, 1.3, s * 7.6, 22, 2.6, 0.8);
  }
  for (const [wx, wz] of mazeWalls) {
    box(g, 0x4c4654, wx, 1.3, wz, 2.2, 2.6, 2.2);
    neon(root, 0xffaa33, wx, 2.75, wz, 0.45, 0.35, 0.45);
  }
  batchRigid(g);
  const gateV = neon(root, 0x33ffee, 0, 1.2, 0, 0.4, 2.4, 5.8);
  const gateH = neon(root, 0x33ffee, 0, 1.2, 0, 7.0, 2.4, 0.4);
  const minotaur = group(root);
  box(minotaur, 0x8a3824, 0, 1.2, 0, 1.4, 2.1, 1.2);
  glow(box(minotaur, 0xff4411, 0, 2.1, 0.55, 0.9, 0.25, 0.25), 0xff2200);
  for (const s of [-1, 1])
    mesh(minotaur, new T.ConeGeometry(0.22, 0.85, 6), 0xeee0c4, s * 0.75, 2.45, 0).rotation.z = -s * 0.7;
  batchRigid(minotaur);
  const restRing = glow(mesh(root, new T.RingGeometry(1.24, 1.49, 32), 0xffdc69), 0xff9900);
  restRing.rotation.x = -Math.PI / 2;
  const relics = instances(root, 12, new T.OctahedronGeometry(0.45));
  let prevMx = 0, prevMz = 0;
  return (m, p, me, t) => {
    skybox(0x1b1824, 18, 52, 0xffd29a);
    view(0, 19.5, 12.5, 0, 0, 0.6, frame(23, 17, 22));
    const gs = m.shared.tiles[2] ?? 0;
    gateV.visible = gs === 0;
    gateH.visible = gs === 1;
    const nx = (m.shared.tiles[0] ?? 0) / 100;
    const nz = (m.shared.tiles[1] ?? 0) / 100;
    if (Math.hypot(nx - prevMx, nz - prevMz) > 0.005)
      minotaur.rotation.y = Math.atan2(nx - prevMx, nz - prevMz);
    prevMx = nx;
    prevMz = nz;
    minotaur.position.set(nx, 0, nz);
    restRing.visible = m.shared.tiles[3] === 1;
    minotaur.scale.y = restRing.visible ? .56 : 1;
    if (restRing.visible) {
      restRing.position.set(nx, .06, nz);
      restRing.scale.setScalar(1 + .11 * Math.sin(t * 9));
    }
    for (const o of m.shared.ore)
      relics.add(0xffd43b, o.x, 0.8 + 0.14 * Math.sin(t * 4 + o.x), o.z, 1, 1.2, 1, t * 2);
    relics.flush();
  };
}
