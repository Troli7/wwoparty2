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
  type PartyTeamGame,
  ballistas,
  relayCheckpoint,
} from "./partyTeamGames";
import { hazeLamp, sign } from "./festivalArt";

const RED = 0xd93829;
const BLUE = 0x2682d9;
const GOLD = 0xffc830;

export function partyTeamStage(game: PartyTeamGame, root: T.Group): Frame {
  if (game === "team_basket") {
    const g = group(root);
    box(g, 0x8f5b3c, 0, -0.4, 0, 21, 0.8, 14);
    box(g, 0xf2e4c4, 0, 0.02, 0, 0.16, 0.03, 13.4);
    const mid = mesh(g, new T.RingGeometry(2.0, 2.2, 28), 0xf2e4c4, 0, 0.03, 0);
    mid.rotation.x = -Math.PI / 2;
    for (const s of [-1, 1]) {
      const arc=mesh(g,new T.RingGeometry(5.24,5.35,48,1,s<0?-Math.PI/2:Math.PI/2,Math.PI),0xffdaa1,s*9.6,.035,0);
      arc.rotation.x=-Math.PI/2;
      box(g,s<0?RED:BLUE,s*8,.025,0,4.4,.035,4.2);
      for(const d of [-1,1])box(g,0xffe6c6,s*8,.056,d*2,4.4,.015,.09);
      for(let row=0;row<3;row++){
        box(g,0x292133,0,.4+row*.68,s*(8.4+row),23,.8,1);
        for(let i=-10;i<=10;i++)box(g,i<0?0x872c32:0x204790,i,.91+row*.68,s*(8.4+row),.82,.3,.76);
      }
      for(let k=0;k<10;k++){
        const a=k*Math.PI/5;
        box(g,0xe5dcc4,s*9.4+.62*Math.sin(a),2.65,.62*Math.cos(a),.045,.74,.045);
      }
      // Backboard & glowing hoop rim
      box(g, 0x292d38, s * 10.2, 2.2, 0, 0.25, 4.4, 0.25);
      box(g, 0xf2ede0, s * 9.9, 3.6, 0, 0.14, 1.8, 2.6);
      const hoop = glow(
        mesh(root, new T.TorusGeometry(0.75, 0.09, 6, 20), s < 0 ? RED : BLUE, s * 9.4, 3.0, 0),
        s < 0 ? RED : BLUE,
      );
      hoop.rotation.x = Math.PI / 2;
      hazeLamp(root, s * 9.0, 4.2, 0, s < 0 ? RED : BLUE, 12);
    }
    batchRigid(g);
    const ball = glow(
      mesh(root, new T.IcosahedronGeometry(0.46, 1), 0xf57c20, 0, 0.65, 0),
      0xff5500,
    );
    return (m, p, me, t) => {
      skybox(0x1f2638, 20, 56, 0xffe4be);
      view(0, 19, 13.5, 0, 0.5, 0.6, frame(23, 17, 23));
      const b = m.shared.ore[0];
      if (b) {
        ball.position.set(b.x, (b.index ?? 65) / 100, b.z);
        ball.rotation.set(t * 4, t * 3, 0);
      }
    };
  }

  if (game === "team_heist") {
    const g = group(root);
    box(g, 0x323640, 0, -0.4, 0, 22, 0.8, 14.5);
    // Central gold vault pad
    box(g, 0x524530, 0, 0.02, 0, 4.6, 0.08, 10.5);
    // Armored Getaway Vans on Left (Red) & Right (Blue)
    for (const s of [-1, 1]) {
      const col = s < 0 ? RED : BLUE;
      box(g, col, s * 9.6, 1.0, 0, 2.4, 1.8, 4.4);
      box(g, 0x1d2028, s * 9.6, 1.3, 0, 2.45, 0.6, 2.4);
      neon(root, col, s * 8.2, 0.06, 0, 1.4, 0.08, 4.6);
      hazeLamp(root, s * 8.8, 3.0, 0, col, 12);
    }
    batchRigid(g);
    const bars = instances(root, 16);
    return (m, players, me, t) => {
      skybox(0x1a1d28, 20, 54, 0xffdca8);
      view(0, 19.5, 13.0, 0, 0, 0.6, frame(23, 17, 23));
      for (const o of m.shared.ore)
        bars.add(GOLD, o.x, 0.35 + 0.08 * Math.sin(t * 4 + o.x), o.z, 0.9, 0.42, 0.52, t);
      for (const q of players)
        if (!q.out && q.sim?.progress === 1)
          bars.add(GOLD, q.x, 1.85, q.z, 0.72, 0.36, 0.45, q.face);
      bars.flush();
    };
  }

  if (game === "team_bridge") {
    const g = group(root);
    // Central lumber island
    box(g, 0x4b4238, 0, -0.4, 0, 19.5, 0.8, 4.8);
    // Team staging pads north (Red) & south (Blue)
    box(g, 0x5c2422, 0, -0.35, -5.6, 19.5, 0.7, 2.4);
    box(g, 0x1d3e61, 0, -0.35, 5.6, 19.5, 0.7, 2.4);
    neon(g, 0x103a4f, 0, -3.5, 0, 42, 0.2, 34);
    batchRigid(g);
    const planks = instances(root, 40);
    return (m, players, me, t) => {
      skybox(0x1b2b3b, 20, 56, 0xffe2b8);
      view(0, 19.5, 13.5, 0, 0, 0.6, frame(22, 17, 23));
      // Draw built bridge segments on both sides (0..8)
      const goal = Math.max(8, m.shared.tiles[2] || 12);
      const rSeg = Math.round(((m.shared.tiles[0] ?? 0) / goal) * 8);
      const bSeg = Math.round(((m.shared.tiles[1] ?? 0) / goal) * 8);
      for (let i = 0; i < rSeg; i++)
        planks.add(RED, -7.8 + i * 2.2, 0.14, -5.6, 2.0, 0.28, 1.8);
      for (let i = 0; i < bSeg; i++)
        planks.add(BLUE, -7.8 + i * 2.2, 0.14, 5.6, 2.0, 0.28, 1.8);
      // Loose planks in center
      for (const o of m.shared.ore)
        planks.add(0xc48b48, o.x, 0.25, o.z, 1.5, 0.22, 0.55, Math.sin(t + o.x) * 0.2);
      for (const q of players)
        if (!q.out && q.sim?.progress === 1)
          planks.add(0xc48b48, q.x, 1.85, q.z, 1.4, 0.2, 0.45, q.face);
      planks.flush();
    };
  }

  if (game === "boss_dragon") {
    const g = group(root);
    // Castle courtyard floor + north volcanic dragon ridge
    box(g, 0x3b363d, 0, -0.4, 1.8, 21, 0.8, 11.5);
    box(g, 0x2b1e22, 0, 0.4, -5.8, 22, 2.4, 3.6);
    neon(g, 0xb8240c, 0, -2.5, -4.5, 36, 0.2, 26);
    const signals:ReturnType<typeof neon>[]=[];
    for (const [bx, bz] of ballistas) {
      box(g, 0x6b4528, bx, 0.55, bz, 1.4, 0.9, 1.4);
      box(g, 0xb88b4a, bx, 1.05, bz - 0.2, 2.1, 0.22, 0.32);
      signals.push(neon(root, 0x33ffee, bx, 1.25, bz, 0.45, 0.2, 1.2));
    }
    batchRigid(g);
    // Low-poly Fire Dragon model!
    const dragonMesh = group(root);
    box(dragonMesh, 0x9c201b, 0, 0, 0, 1.8, 1.2, 3.2);
    box(dragonMesh, 0xc73022, 0, 0.45, 1.9, 1.1, 0.85, 1.3);
    glow(box(dragonMesh, 0xffaa22, 0, 0.6, 2.5, 0.8, 0.24, 0.22), 0xff8800);
    const wingL = box(dragonMesh, 0x731818, -2.2, 0.3, -0.2, 3.4, 0.16, 1.8);
    const wingR = box(dragonMesh, 0x731818, 2.2, 0.3, -0.2, 3.4, 0.16, 1.8);
    const breathCone = glow(
      mesh(root, new T.BoxGeometry(4.8, 0.35, 9.2), 0xff5511, 0, 0.45, 0.5),
      0xff3300,
    );
    const proj = instances(root, 32, new T.IcosahedronGeometry(0.42, 1));
    return (m, players, me, t) => {
      skybox(0x211218, 18, 56, 0xffb37a);
      view(0, 18.5, 14.5, 0, 0.5, 0.5, frame(22, 17, 23));
      const d = players.find((q) => q.team === 2 && !q.out);
      signals.forEach(({material},i)=>{
        const locked=me?.team===1 && me.sim?.origin===i+1 && me.sim.levels[1]>=2;
        const color=locked?0xff3020:m.shared.tiles[6+i]>0?0xffa220:0x33ffee;
        material.color.setHex(color);
        material.emissive.setHex(color);
      });
      dragonMesh.visible = !!d;
      if (d) {
        dragonMesh.position.set(d.x, d.y, d.z);
        wingL.rotation.z = Math.sin(t * 6) * 0.35;
        wingR.rotation.z = -Math.sin(t * 6) * 0.35;
      }
      const warn = m.shared.tiles[4] ?? 0;
      breathCone.visible = warn > 0;
      if (warn > 0) {
        const bx = (m.shared.tiles[5] ?? 0) / 100;
        breathCone.position.set(bx, 0.38, 0.2);
        const erupt = warn <= 16;
        breathCone.material.color.setHex(erupt ? 0xff2b00 : 0xffaa22);
        breathCone.material.emissive.setHex(erupt ? 0xff2200 : 0xcc6600);
        breathCone.scale.y = erupt ? 2.4 : 0.45;
      }
      for (const sh of m.bullets) {
        const isFire = sh.dz > 0;
        proj.add(isFire ? 0xff5511 : 0x33ffee, sh.x, 1.1, sh.z, 1, 1, 1.6);
      }
      proj.flush();
    };
  }

  // team_relay (Sztafeta Pochodni)
  const g = group(root);
  box(g, 0x38333a, 0, -0.4, 0, 22, 0.8, 15.5);
  // Oval track visual rings
  const outer = mesh(g, new T.RingGeometry(4.2, 6.4, 32), 0x6b4536, 0, 0.02, 0);
  outer.rotation.x = -Math.PI / 2;
  outer.scale.set(1.45, 1, 1);
  batchRigid(g);
  const redCp = glow(
    mesh(root, new T.TorusGeometry(1.5, 0.14, 6, 20), RED, 0, 0.2, 0),
    RED,
  );
  redCp.rotation.x = Math.PI / 2;
  const blueCp = glow(
    mesh(root, new T.TorusGeometry(1.5, 0.14, 6, 20), BLUE, 0, 0.2, 0),
    BLUE,
  );
  blueCp.rotation.x = Math.PI / 2;
  const torches = instances(root, 4, new T.ConeGeometry(0.32, 1.1, 6));
  sign(root, "SZTAFETA", 0, 3.6, -8.2, 5.2);
  return (m, players, me, t) => {
    skybox(0x1f1a29, 18, 54, 0xffd8a4);
    view(0, 19.5, 13.0, 0, 0, 0.6, frame(23, 17, 23));
    const rc = relayCheckpoint(m.shared.tiles[0] ?? 0);
    const bc = relayCheckpoint(m.shared.tiles[1] ?? 0);
    redCp.position.set(rc.x, 0.15, rc.z);
    blueCp.position.set(bc.x, 0.15, bc.z);
    for (const q of players) {
      if (q.out) continue;
      if (q.id === m.shared.tiles[2] || q.id === m.shared.tiles[3]) {
        torches.add(
          q.team === 1 ? 0xff6b2b : 0x38d9ff,
          q.x,
          2.05 + 0.12 * Math.sin(t * 8),
          q.z,
          1,
          1,
          1,
          t * 3,
        );
      }
    }
    torches.flush();
  };
}
