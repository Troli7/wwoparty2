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
  ballistas, mill, bridgeEnd, plankValue, sawPosition, flame, flameSection, flameEnd,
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
    for (const team of [1, 2]) {
      const z = bridgeEnd(team);
      box(g, team === 1 ? 0x5c2422 : 0x1d3e61, 0, -.35, z, 19.5, .7, mill.depth * 2);
      for (let i = 0; i < 24; i++)
        box(g, i % 2 ? 0x744830 : 0x89593a, (i - 11.5) * .81, -.12, z * .59, .78, .23, 2.15);
      box(g, 0x282331, 0, .02, Math.sign(z) * sawPosition(1,0).z, 17.4, .04, .18);
    }
    neon(g, 0x103a4f, 0, -3.5, 0, 42, 0.2, 34);
    batchRigid(g);
    const planks = instances(root, 128);
    const circles = instances(root, 32, new T.RingGeometry(.88,1,32).rotateX(-Math.PI/2));
    const blades = instances(root, 2, new T.CylinderGeometry(.76,.76,.14,24));
    const teeth = instances(root, 32);
    return (m, players, me, t) => {
      skybox(0x1b2b3b, 20, 56, 0xffe2b8);
      view(0, 19.5, 13.5, 0, 0, 0.6, frame(22, 17, 23));
      const tiles = m.shared.tiles;
      const goal = tiles[2] || 12;
      for (let i = 0; i < 2; i++) {
        const z = bridgeEnd(i + 1);
        const width = 18 / goal;
        for (let j = 0; j < goal; j++) {
          const built = j < tiles[i];
          planks.add(built ? (i ? BLUE : RED) : 0x352c2c, -9 + (j + .5) * width,
            built ? .14 : .035, z, width * .91, built ? .28 : .07, 1.8);
        }
        const locked = !tiles[i] || tiles[3 + i] > 0 || (me.team !== i + 1 && (me.sim?.origin || me.sim?.progress));
        circles.add(locked ? 0x797581 : 0xff6622, 0, .32, z, mill.sabotage, 1, mill.sabotage);
        const saw = sawPosition(i, t);
        blades.add(0xb9cbd4, saw.x, .38, saw.z, 1, 1, 1);
        circles.add(0xff3515, saw.x, .47, saw.z, mill.radius, 1, mill.radius);
        for (let k = 0; k < 12; k++) {
          const a = k * Math.PI / 6 + t * 7;
          teeth.add(0xdee8f3, saw.x + .74 * Math.sin(a), .38, saw.z + .74 * Math.cos(a), .2,.17,.3,a + .4);
        }
        teeth.add(0xff5824, saw.x, .49, saw.z, .35, .1, .35, t * 7);
      }
      for (const o of m.shared.ore) {
        const gold = plankValue(o.index) === 2;
        planks.add(gold ? GOLD : 0xc48b48, o.x, .3, o.z, 1.5, .22, .55, Math.sin(t + o.x) * .2);
        if (gold) circles.add(GOLD, o.x, .1, o.z, .95, 1, .95);
      }
      for (const q of players) if (!q.out && q.sim?.progress)
        for (let i = 0; i < q.sim.progress; i++)
          planks.add(q.sim.progress === 2 ? GOLD : 0xc48b48, q.x, 1.85 + .25 * i, q.z, 1.4, .2, .45, q.face);
      blades.flush();
      teeth.flush();
      circles.flush();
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
    const footprint = new T.BufferGeometry();
    const corners = new T.BufferAttribute(new Float32Array(12), 3);
    footprint.setAttribute("position", corners);
    footprint.setIndex([0,2,1, 1,2,3]);
    const breathCone = glow(mesh(root, footprint, 0xff5511), 0xff3300);
    breathCone.frustumCulled = false;
    breathCone.material.transparent = true;
    breathCone.material.depthWrite = false;
    breathCone.material.side = T.DoubleSide;
    const proj = instances(root, 32, new T.IcosahedronGeometry(1, 1));
    const splash = instances(root, 8, new T.RingGeometry(flame.splash - .14, flame.splash, 36).rotateX(-Math.PI/2));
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
        const erupt = warn <= flame.active;
        for (let i = 0; i < 2; i++) {
          const z = i ? flameEnd(m.shared.tiles) : flame.start;
          const {left,right} = flameSection(m.shared.tiles, z);
          corners.setXYZ(i * 2, left, .09, z);
          corners.setXYZ(i * 2 + 1, right, .09, z);
        }
        corners.needsUpdate = true;
        breathCone.material.color.setHex(erupt ? 0xff2b00 : 0xffaa22);
        breathCone.material.emissive.setHex(erupt ? 0xff2200 : 0xcc6600);
        breathCone.material.opacity = erupt ? .92 : .42 + Math.sin(t * 18) * .12;
      }
      const tiles = m.shared.tiles;
      if (tiles[10] > 0) splash.add(0xff3311, tiles[11], .16, tiles[12], 1, 1, 1);
      for (const sh of m.bullets) {
        if (sh.dz > 0) {
          proj.add(0xff5511, sh.x, .85, sh.z, flame.impact, flame.impact, flame.impact);
          splash.add(0xffb722, sh.x, .13, sh.z, 1, 1, 1);
        } else proj.add(0x33ffee, sh.x, 1.1, sh.z, .23, .23, .7, Math.atan2(sh.dx,sh.dz));
      }
      splash.flush();
      proj.flush();
    };
  }

  return () => {};
}
