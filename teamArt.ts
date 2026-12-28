import {titanBounds} from "./combat";
import * as T from "three";
import { box, group, mesh, batchRigid } from "./world";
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
  type TeamGame,
  ctfWalls,
  paintWalls,
  sniperWalls, sniperZone, inShelter, pitch,
  tagWalls,
  kothZone,
} from "./teamGames";
import { hazeLamp, sign } from "./festivalArt";

const RED = 0xd93829;
const BLUE = 0x2682d9;
const GOLD = 0xffc830;

export function teamStage(game: TeamGame, root: T.Group): Frame {
  if (game === "tug") {
    const g = group(root);
    // Cliffside wooden decks over a misty abyss
    box(g, 0x4d3a32, -8.8, -1.6, 0, 11.4, 3.2, 6.4);
    box(g, 0x354354, 8.8, -1.6, 0, 11.4, 3.2, 6.4);
    for (const s of [-1, 1]) {
      neon(g, s < 0 ? RED : BLUE, s * 3.2, 0.05, 0, 0.3, 0.12, 6.4);
      // Team flagpoles on cliffs
      box(g, 0x2a2422, s * 9.5, 2.2, -2.5, 0.18, 4.4, 0.18);
      box(g, s < 0 ? RED : BLUE, s * 8.6, 3.6, -2.5, 1.8, 1.1, 0.1);
      hazeLamp(root, s * 6, 3.2, 0, s < 0 ? RED : BLUE, 12);
    }
    neon(g, 0x122638, 0, -5.5, 0, 36, 0.2, 24);
    batchRigid(g);
    const rope = box(root, 0xd4a96a, 0, 0.85, 0, 18, 0.2, 0.2);
    const knot = glow(
      mesh(root, new T.OctahedronGeometry(0.48), GOLD, 0, 0.85, 0),
      0xffaa00,
    );
    return (m, p, me, t) => {
      skybox(0x1b2132, 18, 54, 0xffe2b5);
      view(0, 7.8, 17.5, 0, 1.2, 0, frame(22, 13, 18));
      const rx = (m.shared.tiles[2] ?? 0) / 100;
      rope.position.x = rx;
      knot.position.x = rx;
      knot.rotation.y = t * 3;
    };
  }

  if (game === "ctf") {
    const g = group(root);
    box(g, 0x363b45, 0, -0.4, 0, 23, 0.8, 16);
    // Stone fortress floor stripes & team bases
    box(g, 0x612321, -9.5, 0.02, 0, 3.4, 0.1, 5.2);
    box(g, 0x1d3e61, 9.5, 0.02, 0, 3.4, 0.1, 5.2);
    for (const s of [-1, 1]) {
      box(g, 0x2a2d36, s * 11.4, 1.2, 0, 0.8, 2.4, 16);
      box(g, 0x2a2d36, 0, 1.2, s * 7.8, 23, 2.4, 0.8);
      // Corner watchtowers
      for (const z of [-6.8, 6.8]) {
        box(g, 0x3f4350, s * 10.8, 2.2, z, 2.0, 4.4, 2.0);
        neon(root, s < 0 ? RED : BLUE, s * 10.8, 4.6, z, 0.55, 0.55, 0.55);
      }
      hazeLamp(root, s * 9.5, 3.5, 0, s < 0 ? RED : BLUE, 12);
    }
    for (const [x, z] of ctfWalls) {
      box(g, 0x524c56, x, 1.0, z, 2.1, 2.0, 2.1);
      box(g, 0x38343d, x, 2.08, z, 2.25, 0.18, 2.25);
    }
    batchRigid(g);
    const redFlag = glow(
      mesh(root, new T.ConeGeometry(0.48, 1.6, 4), RED, -9.5, 1.2, 0),
      RED,
    );
    const blueFlag = glow(
      mesh(root, new T.ConeGeometry(0.48, 1.6, 4), BLUE, 9.5, 1.2, 0),
      BLUE,
    );
    return (m, players, me, t) => {
      skybox(0x212736, 22, 56, 0xffe4c2);
      view(0, 20.5, 13, 0, 0, 0.7, frame(25, 18, 23));
      const rHold = players.find((q) => q.id === m.shared.tiles[2]);
      const bHold = players.find((q) => q.id === m.shared.tiles[3]);
      redFlag.position.set(
        rHold ? rHold.x : -9.5,
        rHold ? 2.2 : 1.25 + 0.14 * Math.sin(t * 4),
        rHold ? rHold.z : 0,
      );
      blueFlag.position.set(
        bHold ? bHold.x : 9.5,
        bHold ? 2.2 : 1.25 + 0.14 * Math.sin(t * 4),
        bHold ? bHold.z : 0,
      );
      redFlag.rotation.y = t * 2.4;
      blueFlag.rotation.y = -t * 2.4;
    };
  }

  if (game === "soccer") {
    const g = group(root);
    // Striped stadium pitch
    for (let i = -5; i <= 5; i++)
      box(g, i % 2 ? 0x2a613b : 0x337046, i * 2.1, -0.4, 0, 2.1, 0.8, 15.5);
    box(g, 0xe8e2cc, 0, 0.02, 0, 0.18, 0.03, 14.4);
    const midCircle = mesh(g, new T.RingGeometry(2.1, 2.3, 28), 0xe8e2cc, 0, 0.03, 0);
    midCircle.rotation.x = -Math.PI / 2;
    for (const s of [-1, 1]) {
      box(g, 0x2d333d, 0, 0.55, s * (pitch.side + .2), 23, 1.1, 0.4);
      // Bleachers & floodlight towers
      box(g, 0x262c38, 0, 1.4, -9.2, 24, 1.6, 2.2);
      box(g, 0x202530, s * 11.2, 3.6, -8.4, 0.3, 7.2, 0.3);
      neon(root, 0xfff0c2, s * 11.2, 7.0, -8.2, 1.4, 0.4, 0.35);
      hazeLamp(root, s * 9.5, 6.2, -6.0, 0xffe4aa, 18);
      const { end, side, goal, post } = pitch;
      for (const sign of [-1, 1]) {
        box(g, 0x2d333d, s * (end + .2), .55, sign * (side + goal) / 2, .4, 1.1, side - goal);
        glow(mesh(g, new T.CylinderGeometry(post, post, 2.7, 12), s < 0 ? RED : BLUE,
          s * end, 1.35, sign * goal), s < 0 ? RED : BLUE);
      }
      neon(g, s < 0 ? RED : BLUE, s * end, 2.7, 0, post * 2, post * 2, goal * 2);
      box(g, 0xfff5e0, s * end, .02, 0, .08, .03, goal * 2);
    }
    batchRigid(g);
    const ball = glow(
      mesh(root, new T.IcosahedronGeometry(pitch.radius, 1), 0xfff5e0, 0, 0.65, 0),
      0xffcc66,
    );
    return (m, p, me, t) => {
      skybox(0x1d3042, 22, 58, 0xfff0d4);
      view(0, 19.5, 13.8, 0, 0, 0.8, frame(25, 18, 23));
      const b = m.shared.ore[0];
      if (b) {
        ball.position.set(b.x, pitch.radius, b.z);
        ball.rotation.set(b.z / pitch.radius, 0, -b.x / pitch.radius);
      }
    };
  }

  if (game === "koth") {
    const g = group(root);
    box(g, 0x433e4a, 0, -0.4, 0, 22, 0.8, 16);
    for (const s of [-1, 1]) {
      box(g, 0x312c38, s * 10.8, 0.85, 0, 0.8, 1.7, 16);
      box(g, 0x312c38, 0, 0.85, s * 7.8, 22, 1.7, 0.8);
      for (const z of [-6, 6]) {
        box(g, 0x4f4656, s * 10.2, 2.0, z, 1.4, 4.0, 1.4);
        neon(root, 0xffaa33, s * 10.2, 4.2, z, 0.45, 0.5, 0.45);
      }
    }
    batchRigid(g);
    const zoneRing = glow(
      mesh(root, new T.RingGeometry(2.75, 3.2, 32), GOLD, 0, 0.06, 0),
      0xffaa00,
    );
    zoneRing.rotation.x = -Math.PI / 2;
    const pillar = neon(root, GOLD, 0, 4.5, 0, 0.35, 9, 0.35);
    const beacon = hazeLamp(root, 0, 2.5, 0, GOLD, 12);
    return (m, p, me, t) => {
      skybox(0x211c2e, 20, 54, 0xffe0b2);
      view(0, 19.2, 13.5, 0, 0, 0.7, frame(23, 18, 22));
      const z = kothZone(m.seed, t);
      const owner = m.shared.tiles[2] ?? 0;
      const col = owner === 1 ? RED : owner === 2 ? BLUE : GOLD;
      zoneRing.position.set(z.x, 0.07, z.z);
      zoneRing.material.color.setHex(col);
      zoneRing.material.emissive.setHex(col);
      pillar.position.set(z.x, 4.5, z.z);
      pillar.material.color.setHex(col);
      pillar.material.emissive.setHex(col);
      beacon.position.set(z.x, 2.6, z.z);
      beacon.color.setHex(col);
    };
  }

  if (game === "payload") {
    const g = group(root);
    box(g, 0x4a3f38, 0, -0.4, 0, 23, 0.8, 15);
    // Railway rails & wooden sleepers
    box(g, 0x2a272c, 0, 0.05, -0.72, 21.5, 0.1, 0.16);
    box(g, 0x2a272c, 0, 0.05, 0.72, 21.5, 0.1, 0.16);
    for (let x = -10; x <= 10; x += 1.0)
      box(g, 0x3b281e, x, 0.02, 0, 0.28, 0.05, 2.1);
    // Fortified team gates
    for (const s of [-1, 1]) {
      box(g, 0x383236, s * 10.6, 2.2, -2.5, 1.4, 4.4, 1.4);
      box(g, 0x383236, s * 10.6, 2.2, 2.5, 1.4, 4.4, 1.4);
      box(g, 0x383236, s * 10.6, 4.2, 0, 1.4, 0.9, 6.4);
      neon(g, s < 0 ? RED : BLUE, s * 10.0, 1.8, 0, 0.3, 3.2, 4.0);
    }
    batchRigid(g);
    const cart = group(root);
    box(cart, 0x5c4332, 0, 0.78, 0, 2.4, 1.15, 1.6);
    glow(mesh(cart, new T.IcosahedronGeometry(0.6, 0), GOLD, 0, 1.55, 0), 0xff8800);
    batchRigid(cart);
    const pushRing = glow(
      mesh(root, new T.RingGeometry(2.55, 2.85, 28), GOLD, 0, 0.07, 0),
      GOLD,
    );
    pushRing.rotation.x = -Math.PI / 2;
    return (m, p, me, t) => {
      skybox(0x282024, 20, 54, 0xffd2a0);
      const cx = (m.shared.tiles[2] ?? 0) / 100;
      const pusher = m.shared.tiles[3] ?? 0;
      const col = pusher === 1 ? RED : pusher === 2 ? BLUE : GOLD;
      view(cx * 0.45, 17.5, 13.8, cx * 0.45, 0.4, 0.5, frame(22, 16, 21));
      cart.position.x = cx;
      pushRing.position.x = cx;
      pushRing.material.color.setHex(col);
      pushRing.material.emissive.setHex(col);
    };
  }

  if (game === "boss_titan") {
    const g = group(root);
    const [w,d]=titanBounds;
    // The foundry floor and its four corners share the simulation's footprint.
    box(g,0x331719,0,-1.2,0,60,.6,50);
    box(g,0x302633,0,-.52,0,2*w+1.4,.94,2*d+1.4);
    for(let i=-6;i<=6;i++)for(let j=-4;j<=4;j++){
      box(g,[0x443642,0x503b41,0x40313c][(i*i+j*j+i+9)%3],i*1.88,-.1,j*1.99,1.85,.2,1.96);
    }
    const molten=group(root);
    for(const k of [-1,1]){
      box(g,0xcc863c,k*(w+.36),.01,0,.15,.05,2*d+.85);
      box(g,0xcc863c,0,.01,k*(d+.36),2*w+.8,.05,.15);
      neon(molten,0xff4815,0,-.65,k*(d+2.6),39,.28,3.8);
      neon(molten,0xff4815,k*(w+2.2),-.65,0,3.1,.28,25);
      for(let j=-4;j<=4;j++){
        const x=j*3.25,z=k*(d+4.5);
        box(g,0x332732,x,.44,z,3.15,2.7,1.5);
        if(k<0){
          box(g,0x50404a,x,2.1,z,1.65,4.4,1.84);
          box(g,0xad6d43,x,4.4,z,2.15,.42,2);
          neon(molten,0xff6317,x,2.12,z+1,.32,3.5,.16);
        }
      }
      for(let i=-2;i<=2;i++){
        const x=k*(w+1.65),z=i*4;
        box(g,0x251e2b,x,.55,z,2,2.7,2);
        box(g,0x76504a,x,1.95,z,2.25,.25,2.25);
        mesh(g,new T.CylinderGeometry(1.05,.54,.75,8),0x241e29,x,2.42,z);
        for(let l=0;l<3;l++)glow(mesh(molten,new T.OctahedronGeometry(.55),0xffaa26,x+.43*(l-1),3.12,z),0xff5017).scale.y=l===1?2.45:1.28;
      }
      for(let i=-2;i<=2;i++){
        box(g,0xad7352,k*7,.02,i*3.1,1.04,.04,1.04).rotation.y=Math.PI/4;
        box(g,0x422f35,k*7,.05,i*3.1,.73,.03,.73).rotation.y=Math.PI/4;
      }
    }
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      box(g,0xbf8848,2.9*Math.sin(a),.02,2.9*Math.cos(a),2.43,.04,.11).rotation.y=a;
      box(g,0xe68c41,2.25*Math.sin(a),.025,2.25*Math.cos(a),.48,.05,.48).rotation.y=a+.785;
    }
    batchRigid(g);batchRigid(molten);
    const warning=group(root);
    const danger=glow(mesh(warning,new T.RingGeometry(2.9,3.05,40),0xff7c12),0xff3911);
    danger.rotation.x=-Math.PI/2;
    const disk=mesh(warning,new T.CircleGeometry(3.05,40),0xff2800,0,-.02,0);
    disk.rotation.x=-Math.PI/2;disk.material.transparent=true;disk.material.depthWrite=false;
    const core=glow(mesh(warning,new T.RingGeometry(2.94,3.05,40),0xffd989,0,.02,0),0xffbe55);
    core.rotation.x=-Math.PI/2;
    const embers=instances(root,96,new T.OctahedronGeometry(.08));
    const aura = glow(
      mesh(root, new T.RingGeometry(1.3, 1.75, 24), GOLD, 0, 0.09, 0),
      0xff8800,
    );
    aura.rotation.x = -Math.PI / 2;
    const slamRing = glow(
      mesh(root, new T.RingGeometry(4.5, 4.85, 40), 0xff3311, 0, 0.12, 0),
      0xff2200,
    );
    slamRing.rotation.x = -Math.PI / 2;
    const shots = instances(root, 40, new T.SphereGeometry(0.24, 6, 6));
    return (m, players, me, t) => {
      skybox(0x211420, 18, 54, 0xffbe94);
      view(0,24,14,0,.2,1.1,frame(29,22,26));
      const b=m.shared.tiles;
      warning.visible=b[5]>0;
      if(warning.visible){
        warning.position.set(b[6],.12,b[7]);
        core.scale.setScalar(b[5]/54);
        disk.material.opacity=.26+.15*Math.sin(t*21);
      }
      for(let j=0;j<90;j++){
        const side=j%2?1:-1,f=(t*.48+j*.716)%1;
        embers.add(0xff9031,side*(w+1.5+Math.sin(j*31+f)),f*4.6-.42,10*Math.cos(j*24.4),1-f,2*(1-f),1-f);
      }
      embers.flush();
      const titan = players.find((q) => q.team === 2 && !q.out);
      aura.visible = !!titan;
      const slamTick = m.shared.tiles[4] ?? 0;
      slamRing.visible = !!titan && slamTick > 0;
      if (titan) {
        aura.material.emissive.setHex((titan.sim?.delay??0)>0?0xffffaa:0xff8800);
        aura.position.set(titan.x, 0.09, titan.z);
        const s = 1 + 0.14 * Math.sin(t * 6);
        aura.scale.set(s, s, 1);
        if (slamTick > 0) {
          const pFrac = 1 - slamTick / 28;
          slamRing.position.set(titan.x, 0.12, titan.z);
          slamRing.scale.set(0.25 + pFrac * 0.75, 0.25 + pFrac * 0.75, 1);
        }
      }
      for (const sh of m.bullets) shots.add(0x33ffee, sh.x, 1.0, sh.z, 1, 1, 1);
      shots.flush();
    };
  }

  if (game === "boss_sniper") {
    const g = group(root);
    box(g, 0x3b3d47, 0, -0.4, 0, 21, 0.8, 30);
    neon(g, 0x33ffee, 0, 0.08, sniperZone.exit - .4, 19, 0.16, .8);
    // High Stone Sniper Watchtower behind the extraction line
    box(g, 0x2e313d, 0, 5.5, -16.8, 4.2, 11, 4.2);
    box(g, 0x454959, 0, 11.2, -16.8, 5.2, 0.8, 5.2);
    neon(root, 0xff3322, 0, 10.6, -14.5, 1.6, 0.45, 0.25);
    for (const [wx, wz] of sniperWalls) {
      const { halfWidth, depth, cover } = sniperZone;
      box(g, 0x615552, wx, .76, wz, halfWidth * 2, 1.52, depth * 2);
      box(g, 0x453d3a, wx, 1.58, wz, halfWidth * 2, .14, depth * 2);
      box(g, 0x277674, wx, .025, wz + depth + cover / 2, halfWidth * 2, .04, cover);
      for (const side of [-1, 1]) neon(g, 0x48dac5, wx + side * (halfWidth - .12), 1.69, wz, .2, .09, 1);
    }
    batchRigid(g);
    const crosshair = glow(
      mesh(root, new T.RingGeometry(sniperZone.radius - .22, sniperZone.radius, 32), 0xff2211, 0, 0.1, 0),
      0xff1100,
    );
    crosshair.rotation.x = -Math.PI / 2;
    const shields = instances(root, 10);
    const laser = neon(root, 0xff2211, 0, 6, 0, 0.09, 12, 0.09);
    return (m, p, me, t) => {
      skybox(0x1b2030, 22, 62, 0xffd5a8);
      if (me.team === 2) {
        view(0, 34, 5, 0, 0, 0, frame(24, 33, 33));
      } else {
        view(me.x * 0.4, 7.2, me.z + 9.5, me.x * 0.2, 0.6, me.z - 8, 62);
      }
      const cx = (m.shared.tiles[2] ?? 0) / 100;
      const cz = (m.shared.tiles[3] ?? 0) / 100;
      crosshair.position.set(cx, 0.1, cz);
      laser.position.set(cx, 6, cz);
      for (const q of p) if (!q.out && q.team === 1 && q.sim && inShelter(q.x,q.z)) {
        const remaining = 1 - q.sim.clock / sniperZone.shelter;
        if (remaining > 0) shields.add(0x33ffee, q.x, 2.2, q.z, 1.4 * remaining, .14, .2);
      }
      shields.flush();
    };
  }

  if (game === "boss_tag") {
    const g = group(root);
    box(g, 0x1e202c, 0, -0.4, 0, 23, 0.8, 16);
    for (const s of [-1, 1]) {
      box(g, 0x2d3042, s * 11.3, 1.2, 0, 0.8, 2.4, 16);
      box(g, 0x2d3042, 0, 1.2, s * 7.8, 23, 2.4, 0.8);
    }
    for (const [wx, wz] of tagWalls) {
      for(let k=0;k<3;k++)box(g,0x65577c,wx,.32+k*1.12,wz,2.56,.14,2.56);
      for(const d of [-1,1])neon(g,0x8e46bc,wx+d*.86,1.42,wz+1.23,.075,1.7,.06);
      box(g, 0x393c4f, wx, 1.35, wz, 2.4, 2.7, 2.4);
      neon(root, 0x9b55ff, wx, 2.85, wz, 0.55, 0.35, 0.55);
    }
    batchRigid(g);
    hazeLamp(root, 0, 5.5, 0, 0x9b55ff, 22);
    const rings = instances(root, 10, new T.RingGeometry(.72,.86,24).rotateX(-Math.PI/2));
    return (m, p, me, t) => {
      skybox(0x10111b, 16, 48, 0xb8b0ff);
      for (const q of p) if (!q.out && q.sim && (q.team === 1 ? q.sim.charge > 0 : q.sim.guard > 0))
        rings.add(q.team === 1 ? 0x45ffcf : 0xffae33, q.x, .08, q.z, 1, 1, 1);
      rings.flush();
      view(0, 19.5, 12.5, 0, 0, 0.6, frame(23, 17, 22));
    };
  }

  if (game === "team_paint") {
    const g = group(root);
    box(g, 0x2a2c36, 0, -0.4, 0, 22, 0.8, 15);
    for (const s of [-1, 1]) {
      box(g, 0x353947, s * 10.8, 1.2, 0, 0.6, 2.4, 15);
      box(g, 0x353947, 0, 1.2, s * 7.2, 22, 2.4, 0.6);
    }
    for (const [wx, wz] of paintWalls) {
      box(g, 0x525666, wx, 1.0, wz, 2.0, 2.0, 2.0);
      box(g, 0x383c4a, wx, 2.06, wz, 2.15, 0.16, 2.15);
    }
    batchRigid(g);
    const tiles = instances(root, 170);
    const bullets = instances(root, 80, new T.SphereGeometry(0.2, 6, 6));
    let yaw = 0;
    return (m, players, me, t, dt) => {
      skybox(0x212433, 14, 46, 0xffe3bd);
      yaw += (me.face - yaw) * (t < 0.1 ? 1 : 1 - Math.exp(-dt * 24));
      const dx = Math.sin(yaw),
        dz = Math.cos(yaw);
      let back = 3.7;
      for (let b = 0.35; b <= 3.7; b += 0.15) {
        const cx = me.x - dx * b + dz * 0.45,
          cz = me.z - dz * b - dx * 0.45;
        if (
          Math.abs(cx) > 10.3 ||
          Math.abs(cz) > 6.7 ||
          paintWalls.some(([wx, wz]) => Math.abs(cx - wx) < 1.25 && Math.abs(cz - wz) < 1.25)
        ) {
          back = Math.max(0.4, b - 0.2);
          break;
        }
      }
      view(
        me.x - dx * back + dz * 0.45,
        1.85 + back * 0.2,
        me.z - dz * back - dx * 0.45,
        me.x + dx * 9,
        0.9,
        me.z + dz * 9,
        65,
      );
      for (let i = 0; i < 160; i++) {
        const v = m.shared.tiles[i];
        tiles.add(
          v === 1 ? RED : v === 2 ? BLUE : 0x555866,
          ((i % 16) - 7.5) * 1.3,
          0.02,
          (Math.floor(i / 16) - 4.5) * 1.3,
          1.24,
          0.08,
          1.24,
        );
      }
      tiles.flush();
      for (const sh of m.bullets) {
        const owner = players.find((q) => q.id === sh.owner);
        bullets.add(owner?.team === 2 ? BLUE : RED, sh.x, 0.9, sh.z, 1, 1, 1);
      }
      bullets.flush();
    };
  }

  // team_bomb
  const g = group(root);
  box(g, 0x454854, 0, -0.25, 0, 2.4, 0.5, 13.5);
  neon(g, 0x160c1c, 0, -4.5, 0, 34, 0.2, 26);
  batchRigid(g);
  const plats = instances(root, 40);
  const bombs = instances(root, 20, new T.IcosahedronGeometry(0.45, 1));
  const rings = instances(root, 12, new T.TorusGeometry(2.4, 0.08, 6, 20));
  sign(root, "SAPERZY", 0, 3.5, -8.2, 5.4);
  return (m, players, me, t) => {
    skybox(0x202231, 18, 54, 0xffdcb2);
    view(0, 19.2, 13.0, 0, 0, 0.6, frame(22, 16, 22));
    for (let k = 0; k < 32; k++) {
      if (!m.shared.tiles[k]) continue;
      const isRight = k >= 16;
      const local = k % 16;
      const tx = (isRight ? 1 : -1) * (2.3 + (local % 4) * 2.1);
      const tz = (Math.floor(local / 4) - 1.5) * 3.1;
      plats.add(isRight ? BLUE : RED, tx, -0.18, tz, 1.96, 0.36, 2.92);
    }
    plats.flush();
    for (const o of m.shared.ore) {
      const armed = o.index > 0;
      const blink = armed && Math.sin(t * 25) > 0;
      bombs.add(blink ? 0xff2200 : armed ? 0xffaa00 : 0x2b2d36, o.x, 0.55, o.z, 1, 1, 1, t * 2);
      if (armed) {
        rings.add(0xff4422, o.x, 0.14, o.z, 1, 1, 1, Math.PI / 2);
      }
    }
    for (const q of players)
      if (!q.out && q.sim?.progress === 1)
        bombs.add(0xffaa00, q.x, 1.9, q.z, 0.75, 0.75, 0.75, t * 3);
    bombs.flush();
    rings.flush();
  };
}
