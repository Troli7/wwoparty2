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
  spotlightCrates,
  spotlightBeam,
  mazeWalls,
  molePos,
  rouletteZones,
  zoneCenter,
  rockZ, boulderLogZ,
  boulderLogLane,
  clockHands,
  clockGears,
} from "./partyGames";
import { hazeLamp, sign } from "./festivalArt";
import { roll } from "./festival";

export function partyStage(game: PartyGame, root: T.Group): Frame {
  if(game==="smuggle"||game==="corsairs"){
    const sea=game==="corsairs", quay=group(root);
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
        const x=j*2.15;
        box(quay,0x382a2a,x,.05,side*7.7,.34,1.25,.34);
        box(quay,0xb2763b,x,.7,side*7.7,.43,.16,.43);
        if(j%2===0)neon(quay,0xff983a,x,.94,side*7.7,.22,.35,.22);
      }
      for(let i=0;i<16;i++){
        const x=side*(11.7+Math.sin(i*12)*.7);
        mesh(quay,new T.DodecahedronGeometry(1.5+i%3*.3),0x293345,x,-.74,i*1.7-13);
      }
      const tower=group(quay,side*11,0,-8);
      mesh(tower,new T.CylinderGeometry(.63,1.25,4,8),0x755449,0,1.6,0);
      neon(tower,0xffbf57,0,4,0,1.1,1,1.1);
      mesh(tower,new T.ConeGeometry(1.3,1.5,8),0x843740,0,5.25,0);
    }
    batchRigid(quay);
    const beacon=group(root);
    for(let i=0;i<3;i++){
      const arc=glow(mesh(beacon,new T.TorusGeometry(1.55-i*.38,.065,5,30,4.7),0xffffff),sea?0x28bbff:0xffbc28);
      arc.rotation.x=Math.PI/2;arc.rotation.z=i*2;
    }
    const items=instances(root,48,new T.OctahedronGeometry(.42));
    const fleet=instances(root,230);
    const surf=instances(root,70);
    return (m,players,me,t)=>{
      skybox(0x161b34,24,57,0xffdeac);
      view(0,19,14,0,0,.6,frame(24,18,23));
      const [x,z]=ports[Math.floor(t/10)%4];
      beacon.position.set(sea?0:x,.14,sea?0:z);beacon.rotation.y=t*1.8;
      for(let i=0;i<60;i++){
        const x=12*Math.sin(i*2.39+t*.042),z=8*Math.sin(i*1.873+t*.09);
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

  if (game === "roulette") {
    const g = group(root);
    neon(g, 0xba250d, 0, -4.5, 0, 36, 0.2, 26);
    for (const s of [-1, 1]) {
      box(g, 0x2c2836, s * 9.5, 1.0, 0, 0.8, 2.4, 14.5);
      box(g, 0x2c2836, 0, 1.0, s * 7.2, 19.8, 2.4, 0.8);
    }
    batchRigid(g);
    const doors = Array.from({ length: 6 }, (_, i) => {
      const c = zoneCenter(i);
      const wrap = group(root, c.x, -0.3, c.z);
      const d = box(wrap, 0x4b4656, 0, 0, 0, 5.7, 0.6, 6.4);
      sign(wrap, String(i + 1), 0, 0.38, 0, 2.4, "#ffe2a0", "#1f222e").rotation.x = -Math.PI / 2;
      return { wrap, d };
    });
    return (m, p, me, t) => {
      skybox(0x21161f, 18, 52, 0xffcaa0);
      view(0, 19.5, 12.5, 0, 0, 0.6, frame(21, 16, 22));
      const cycle = 4.6;
      const round = Math.floor(t / cycle);
      const phase = (t % cycle) / cycle;
      const bad = rouletteZones(m.seed, round);
      const dropped = t > 1.2 && phase > 0.52 && phase < 0.84;
      doors.forEach(({ wrap, d }, i) => {
        const isBad = bad.includes(i);
        wrap.visible = !(dropped && isBad);
        d.material.color.setHex(
          isBad && phase > 0.1 ? (phase > 0.35 ? 0xd93025 : 0xd98425) : 0x3b8f7e,
        );
        wrap.position.y = isBad && phase > 0.42 && !dropped ? -0.3 + Math.sin(t * 45) * 0.05 : -0.3;
      });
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

  if (game === "whack") {
    const g = group(root);
    box(g, 0x355739, 0, -0.4, 0, 20, 0.8, 15.5);
    for (let i = 0; i < 9; i++) {
      const mp = molePos(i);
      mesh(g, new T.CylinderGeometry(1.05, 1.2, 0.25, 10), 0x4f3b2c, mp.x, 0.06, mp.z);
    }
    batchRigid(g);
    const moles = instances(root, 12, new T.CylinderGeometry(0.62, 0.72, 1.1, 10));
    const hammers = instances(root, 12);
    return (m, players, me, t) => {
      skybox(0x26342c, 18, 54, 0xffe4b8);
      view(0, 18.5, 12.5, 0, 0, 0.6, frame(21, 16, 22));
      for (let i = 0; i < 9; i++) {
        const kind = m.shared.tiles[i];
        if (!kind) continue;
        const mp = molePos(i);
        const col = kind === 3 ? 0xd92822 : kind === 2 ? 0x38d9ff : 0xffc830;
        moles.add(col, mp.x, 0.55 + 0.1 * Math.sin(t * 10 + i), mp.z, 1, 1, 1);
      }
      moles.flush();
      for (const q of players) {
        if (!q.out && q.sim && q.sim.progress > 0) {
          hammers.add(
            0xd4a45a,
            q.x + Math.sin(q.face) * 0.9,
            0.5,
            q.z + Math.cos(q.face) * 0.9,
            0.9,
            0.55,
            0.55,
            q.face,
          );
        }
      }
      hammers.flush();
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
    box(g, 0x35485c, 0, -0.4, 0, 21, 0.8, 16);
    for (const s of [-1, 1]) {
      neon(g, 0x62d9ff, s * 10.3, 0.4, 0, 0.25, 0.8, 16);
      neon(g, 0x62d9ff, 0, 0.4, s * 7.8, 21, 0.8, 0.25);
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
      skybox(0x283c54, 18, 56, 0xffe8c2);
      view(0, 19.5, 13.5, 0, 0, 0.6, frame(22, 17, 22));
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
    for (const o of m.shared.ore)
      relics.add(0xffd43b, o.x, 0.8 + 0.14 * Math.sin(t * 4 + o.x), o.z, 1, 1.2, 1, t * 2);
    relics.flush();
  };
}
