import { maxPlayers } from "./capacity";
import {councilProps} from "./councilProps";
import * as T from "three";
import { scene, group, mesh, box, batchRigid, type Match } from "./world";

export const TABLE_R = 3.35;
export const TABLE_TOP = 1.06;
export const SEAT_R = 4.12;

export function seatAngle(index: number, count: number) {
  const n = Math.max(2, count);
  return (index * Math.PI * 2) / n + Math.PI * 0.12;
}

export function seatPosition(index: number, count: number) {
  const a = seatAngle(index, count);
  return {
    x: Math.sin(a) * SEAT_R,
    z: Math.cos(a) * SEAT_R,
    angle: a,
    face: a + Math.PI,
  };
}

const room = group(scene);
room.visible = false;

// --- Dark atmospheric chamber (octagonal hall, wood & stone, rafters) ---
const chamber = group(room);
const floor = mesh(
  chamber,
  new T.CylinderGeometry(12.2, 12.2, 0.3, 16),
  0x181215,
  0,
  -0.15,
  0,
);
floor.castShadow = false;

// Dark crimson rug with brass rim beneath the round table
const rug = mesh(
  chamber,
  new T.CylinderGeometry(5.65, 5.65, 0.03, 32),
  0x36141d,
  0,
  0.015,
  0,
);
rug.castShadow = false;
const rugTrim = mesh(
  chamber,
  new T.TorusGeometry(5.62, 0.06, 6, 40),
  0x8c6734,
  0,
  0.03,
  0,
);
rugTrim.rotation.x = Math.PI / 2;
rugTrim.castShadow = false;

// Octagonal dark walls, pilasters, wainscoting, ceiling beams & banners
const WALL_R = 11.0;
const WALL_H = 8.4;
for (let i = 0; i < 8; i++) {
  const a = (i * Math.PI * 2) / 8;
  const wall = group(chamber, Math.sin(a) * WALL_R, 0, Math.cos(a) * WALL_R);
  wall.rotation.y = a + Math.PI;
  // Main stone/timber wall slab
  box(wall, i % 2 ? 0x1a151c : 0x161218, 0, WALL_H / 2, 0, 9.6, WALL_H, 0.55);
  // Lower dark timber wainscot
  box(wall, 0x241815, 0, 1.3, 0.32, 9.4, 2.6, 0.18);
  box(wall, 0x3b261b, 0, 2.62, 0.38, 9.4, 0.14, 0.24);
  // Corner stone pilaster
  box(wall, 0x25202a, 4.55, WALL_H / 2, 0.42, 0.9, WALL_H, 0.85);
  box(wall, 0x3a323e, 4.55, 0.45, 0.48, 1.1, 0.9, 1.0);
  // Gothic tall dark arch panel / drapery
  box(wall, 0x2c141d, 0, 5.1, 0.33, 1.65, 3.4, 0.12);
  box(wall, 0x7c5a2c, 0, 6.85, 0.36, 1.85, 0.16, 0.16);
  // Subtle roof beam radiating from center
  box(wall, 0x1d1310, 0, WALL_H - 0.25, 5.2, 0.45, 0.48, 11.2);
}
// Dark vaulted ceiling cap
box(chamber, 0x0e0b10, 0, WALL_H + 0.15, 0, 23, 0.3, 23);
batchRigid(chamber,[floor,rug,rugTrim]);
// Beyond the hall, stone fragments drift around an eclipsed sun.
const voidScene=group(room);
const disc=mesh(voidScene,new T.SphereGeometry(3.55,32,20),0x060513,0,6,-16);
const halo=mesh(voidScene,new T.TorusGeometry(3.7,.24,10,64),0xff8d4a,0,6,-16);
halo.material.emissive.setHex(0xff580e);
const shards=new T.InstancedMesh(new T.DodecahedronGeometry(1),new T.MeshStandardMaterial({color:0x534560,flatShading:true}),68);
shards.frustumCulled=false;shards.instanceMatrix.setUsage(T.DynamicDrawUsage);
voidScene.add(shards);
const drift=new T.Object3D();
const storm=new T.PointLight(0x91baff,0,20);
storm.position.set(-2,6,-3);room.add(storm);
const windows=Array.from({length:8},(_,i)=>{
 const a=i*Math.PI/4,w=group(room,Math.sin(a)*10.38,0,Math.cos(a)*10.38);
 w.rotation.y=a+Math.PI;
 const glass=box(w,0x151933,0,4.76,.05,2.4,3.8,.08);
 glass.material.emissive.setHex(0x4365a7);
 for(const d of [-1,0,1])box(w,0x261b26,d*1.14,4.76,.15,.12,3.85,.16);
 for(const h of [3,4.5,6.51])box(w,0x554055,0,h,.17,2.54,.12,.17);
 for(const d of [-1,1])box(w,0x281e2d,d*.54,5.98,.16,.12,1.55,.18).rotation.z=d*.78;
 const curtain=box(w,0x721c35,0,4.78,.31,2.55,3.83,.08);
 batchRigid(w,[glass,curtain]);return {glass,curtain}
});
const fractures=Array.from({length:12},(_,i)=>{
 const g=group(room);g.rotation.y=i*2.399;
 for(let j=0;j<10;j++){
   const line=box(g,0xff6538,j%2?.13:0,.062,2.8+j*.64,.045,.02,.78);
   line.rotation.y=(j%2?1:-1)*.33;
 }
 const o=batchRigid(g)!;o.material.emissive.setHex(0xde3311);return o;
});
export function drop(c:NonNullable<Match["council"]>){
 return c.step==="collapse"?Math.min(16,4.9*Math.max(0,c.timer-1.6)**2):0;
}

// --- Great Round Table ---
const table = group(room);
// Heavy carved pedestal base + 4 buttresses
mesh(table, new T.CylinderGeometry(0.95, 1.35, 0.96, 10), 0x2b1a12, 0, 0.48, 0);
mesh(table, new T.CylinderGeometry(1.55, 1.75, 0.2, 12), 0x24150f, 0, 0.1, 0);
for (let i = 0; i < 4; i++) {
  const a = (i * Math.PI) / 2 + Math.PI / 4;
  const strut = box(
    table,
    0x331f14,
    Math.sin(a) * 1.15,
    0.42,
    Math.cos(a) * 1.15,
    0.34,
    0.72,
    1.1,
  );
  strut.rotation.y = a;
}
// Tabletop oak slab
mesh(
  table,
  new T.CylinderGeometry(TABLE_R, TABLE_R - 0.08, 0.18, 28),
  0x3d2517,
  0,
  TABLE_TOP - 0.09,
  0,
);
// Inner dark baize cloth surface
mesh(
  table,
  new T.CylinderGeometry(TABLE_R - 0.42, TABLE_R - 0.42, 0.03, 28),
  0x241720,
  0,
  TABLE_TOP + 0.006,
  0,
);
// Ornate brass edge ring and inner gold rune circle
const outerRim = mesh(
  table,
  new T.TorusGeometry(TABLE_R - 0.04, 0.055, 7, 36),
  0xa47a3c,
  0,
  TABLE_TOP - 0.02,
  0,
);
outerRim.rotation.x = Math.PI / 2;
const innerRim = mesh(
  table,
  new T.TorusGeometry(1.38, 0.028, 6, 32),
  0xb98d44,
  0,
  TABLE_TOP + 0.02,
  0,
);
innerRim.rotation.x = Math.PI / 2;
for (let i = 0; i < 8; i++) {
  const a = (i * Math.PI) / 4;
  const spoke = box(
    table,
    0x7c5a2c,
    Math.sin(a) * 2.02,
    TABLE_TOP + 0.014,
    Math.cos(a) * 2.02,
    0.04,
    0.015,
    1.22,
  );
  spoke.rotation.y = a;
}
// Decorative little gold coins & brass goblets near the edge
for (let i = 0; i < 6; i++) {
  const a = i * 1.07 + 0.35;
  mesh(
    table,
    new T.CylinderGeometry(0.11, 0.11, 0.035, 10),
    0xdba63e,
    Math.sin(a) * 2.45,
    TABLE_TOP + 0.025,
    Math.cos(a) * 2.45,
  );
}
batchRigid(table);

// --- Carved Wooden Chairs (repositioned dynamically for active player count) ---
const chairs = Array.from({ length: maxPlayers }, () => {
  const ch = group(room);
  // Seat cushion & frame
  box(ch, 0x3a2216, 0, 0.62, 0, 0.92, 0.11, 0.86);
  box(ch, 0x4b1a23, 0, 0.69, 0, 0.78, 0.07, 0.72);
  // High backrest (behind the seated player, at -z in chair local space)
  box(ch, 0x331d13, -0.38, 1.32, -0.38, 0.11, 1.4, 0.11);
  box(ch, 0x331d13, 0.38, 1.32, -0.38, 0.11, 1.4, 0.11);
  box(ch, 0x3e2518, 0, 1.45, -0.38, 0.78, 0.95, 0.09);
  box(ch, 0x8d6731, 0, 1.98, -0.38, 0.88, 0.12, 0.13);
  // 4 legs
  for (const lx of [-0.36, 0.36]) {
    for (const lz of [-0.34, 0.34]) {
      box(ch, 0x2a1810, lx, 0.31, lz, 0.1, 0.62, 0.1);
    }
  }
  batchRigid(ch);
  ch.visible = false;
  return ch;
});

const desk=group(room);desk.add(table);
const updateProps=councilProps(desk);
// Main flickering candle point lights (bake static shadow map once on entry/count change, not 6 passes/frame!)
const candleLight = new T.PointLight(0xffa448, 25, 19, 1.3);
candleLight.position.set(0, TABLE_TOP + 1.08, 0);
candleLight.castShadow = true;
candleLight.shadow.mapSize.set(512, 512);
candleLight.shadow.bias = -0.003;
candleLight.shadow.autoUpdate = false;
candleLight.shadow.needsUpdate = true;
room.add(candleLight);

const faceFill = new T.PointLight(0xffc47e, 9.5, 14, 1.05);
faceFill.position.set(0, TABLE_TOP + 1.95, 0);
room.add(faceFill);

// Subtle cool rim overhead so dark silhouettes stay legible
const chamberRim = new T.PointLight(0x3a4d78, 3.2, 22, 1.2);
chamberRim.position.set(0, 7.2, 0);
room.add(chamberRim);

// --- Table Pointer (Golden Arrow pointing at the chosen last-place player) ---
const pointer = group(room, 0, TABLE_TOP + 0.045, 0);
const ptrStem = box(pointer, 0xffcf5a, 0, 0, 1.15, 0.13, 0.03, 1.25);
ptrStem.material.emissive.setHex(0xff9d22);
ptrStem.material.emissiveIntensity = 1.1;
ptrStem.castShadow = false;
const ptrHead = mesh(
  pointer,
  new T.ConeGeometry(0.28, 0.56, 4),
  0xffe280,
  0,
  0.02,
  1.95,
);
ptrHead.rotation.x = Math.PI / 2;
ptrHead.material.emissive.setHex(0xffb433);
ptrHead.material.emissiveIntensity = 1.35;
ptrHead.castShadow = false;
pointer.visible = false;

// --- Dramatic Overhead Spotlight Cone on the chosen player ---
const pickerBeam = group(room);
const beamCone = mesh(
  pickerBeam,
  new T.CylinderGeometry(0.28, 1.35, 6.8, 20, 1, true),
  0xffd670,
  0,
  3.4,
  0,
);
beamCone.material.emissive.setHex(0xffb838);
beamCone.material.emissiveIntensity = 0.85;
beamCone.material.transparent = true;
beamCone.material.opacity = 0.13;
beamCone.material.side = T.DoubleSide;
beamCone.material.depthWrite = false;
beamCone.castShadow = false;

const beamRing = mesh(
  pickerBeam,
  new T.RingGeometry(0.75, 0.96, 32),
  0xffda6e,
  0,
  0.05,
  0,
);
beamRing.rotation.x = -Math.PI / 2;
beamRing.material.emissive.setHex(0xffaa22);
beamRing.material.emissiveIntensity = 1.2;
beamRing.material.transparent = true;
beamRing.material.opacity = 0.75;
beamRing.castShadow = false;

const pickerLight = new T.PointLight(0xffcb66, 11, 7, 1.4);
pickerLight.position.set(0, 3.1, 0);
pickerBeam.add(pickerLight);
pickerBeam.visible = false;

// --- Gentle floating candle dust/embers (single InstancedMesh = 1 draw call!) ---
const EMBER_COUNT = 24;
const emberData = Array.from({ length: EMBER_COUNT }, (_, i) => ({
  a: i * 1.73,
  r: 0.4 + (i % 7) * 0.42,
  speed: 0.25 + (i % 5) * 0.09,
  phase: i * 0.71,
}));
const emberMat = new T.MeshStandardMaterial({
  color: 0xffcf6e,
  emissive: 0xff9e32,
  emissiveIntensity: 1.6,
  roughness: 0.6,
  flatShading: true,
});
const emberMesh = new T.InstancedMesh(
  new T.OctahedronGeometry(1, 0),
  emberMat,
  EMBER_COUNT,
);
emberMesh.castShadow = false;
emberMesh.frustumCulled = false;
room.add(emberMesh);
const emberDummy = new T.Object3D();

const chamberBg = new T.Color(0x08060b);
const chamberFog = new T.FogExp2(0x08060b, 0.048);

let smoothedPtrAngle = 0;
let lastChairCount = -1;

export function updateCouncil(
  m: Match | undefined,
  playerIds: number[],
  t: number,
  dt: number,
) {
  const active = m?.phase === "council" && !!m.council;
  const wasVisible = room.visible;
  room.visible = active;
  if (!active || !m?.council) return;

  const c = m.council;
  scene.background = chamberBg;
  scene.fog = chamberFog;

  // Arrange chairs evenly for the active players
  const count = Math.max(2, playerIds.length);
  if (!wasVisible || count !== lastChairCount) {
    lastChairCount = count;
    for (let i = 0; i < chairs.length; i++) {
      const ch = chairs[i];
      ch.visible = i < count;
      if (ch.visible) {
        const pos = seatPosition(i, count);
        ch.position.set(pos.x, 0, pos.z);
        ch.rotation.y = pos.face;
      }
    }
    candleLight.shadow.needsUpdate = true;
  }

  const fall=drop(c),collapse=c.step==="collapse",age=c.roundNext;
  const act=age===25?5:Math.floor((age-1)/5);
  chamberBg.setHex([0x160d0a,0x101727,0x290d15,0x100b23,0x0d1029,0x140917][act]);
  chamberFog.color.copy(chamberBg);
  chamberFog.density=[.032,.04,.045,.066,.032,.024][act];
  chamberRim.color.setHex([0xeaaa63,0x699ffc,0xff361c,0x8960ff,0x627eff,0xff6834][act]);
  voidScene.visible=age>=21;
  chamber.visible=age<25;
  floor.scale.setScalar(age>=21?.49:1);
  if(voidScene.visible){
    const shift=(age-21)*.19;
    disc.visible=halo.visible=age===25;
    disc.position.x=age===25?.48*Math.sin(t*.21):0;
    disc.position.y=halo.position.y=6.9;
    halo.material.emissiveIntensity=1.6+.34*Math.sin(t*2);
    for(let i=0;i<shards.count;i++){
      const a=i*2.399+t*(i%2?.054:-.042),r=6.9+i%9*.38+shift;
      const size=.13+(i%6)*.083;
      drift.scale.set(size,size*.74,size*1.52);
      drift.position.set(Math.sin(a)*r,-2.1+(i%14)*.54+.62*Math.sin(t+i),Math.cos(a)*r);
      drift.rotation.set(t*.16+i,t*.27+i*3,a);drift.updateMatrix();
      shards.setMatrixAt(i,drift.matrix);
    }
    shards.instanceMatrix.needsUpdate=true;
  }
  const flash=age<6?0:Math.pow(Math.max(0,Math.cos(t*1.68)),32)*(.35+.65*Math.sin(t*26)**2);
  storm.intensity=flash*(age<16?12:38);
  windows.forEach(({glass,curtain},i)=>{
    glass.parent!.visible=age<25;
    glass.material.emissive.setHex(act===2?0xa52215:act>=3?0x6636ad:0x4365a7);
    glass.material.emissiveIntensity=.1+age*.022+flash*1.8;
    curtain.scale.x=Math.max(.08,1-age*.058);
    curtain.position.x=(1-curtain.scale.x)*1.24*(i%2?1:-1);
    curtain.rotation.z=age<6?0:.08*Math.sin(t*3+i);
  });
  fractures.forEach((o,i)=>{
    o.visible=age>=11+i&&age<21&&!fall;
    o.material.emissive.setHex(age>=16&&!collapse?0x6357ff:0xf74419);
    o.material.emissiveIntensity=(collapse?2.3:.63)+.34*Math.sin(t*3+i);
  });
  for(const o of [floor,rug,rugTrim])o.position.y=(o===floor?-.15:.015)-fall*2;
  for(const ch of chairs)ch.position.y=-fall;
  desk.position.set(collapse?.055*Math.sin(t*53):0,-fall*1.36,0);
  desk.rotation.z=collapse?.045*Math.sin(t*23):0;
  // Multiplier-driven candle color & intensity
  const mult = c.multiplier || 1;
  const flicker =
    Math.sin(t * 14.3) * 0.08 +
    Math.sin(t * 23.7 + 1.2) * 0.05 +
    Math.cos(t * 9.1) * 0.05;
  const milestoneBoost =
    c.step === "milestone"
      ? 1 + 0.55 * Math.sin(Math.min(1, c.timer / Math.max(0.1, c.duration)) * Math.PI)
      : 1;


  updateProps(m,playerIds,t);
  const finale=m.ceremony;
  const dark=finale?.kind==="dark";
  const win=finale?.kind==="crown";
  const lightHex=win?0xffcc68:collapse||c.step==="betray"?0xff5534:m.silent?0x9aabff:act===2?0xff7048:act===3?0xbe9eff:mult===2?0xffbf48:0xffa448;
  const strength=dark?.025+Math.max(0,c.timer-1.25)*.21:win?1.9:1-.56*m.round/25;
  chamberRim.intensity=dark?.15:win?7:[3.8,5.6,8.2,5.8,9,10][act];
  emberMesh.visible=!finale || win;
  candleLight.color.setHex(lightHex);
  candleLight.intensity = strength * (22 + mult * 3.5) * milestoneBoost * (1 + flicker * 0.28);
  faceFill.color.setHex(lightHex);
  faceFill.intensity = strength * (6.8 + mult * 1.1) * milestoneBoost * (1 + flicker * 0.14);

  // Floating dust / embers (single InstancedMesh update)
  emberMat.emissive.setHex(act===3||act===4?0x968cff:mult >= 3 ? 0xff4b66 : 0xffb13d);
  for (let i = 0; i < EMBER_COUNT; i++) {
    const u = emberData[i];
    const h = (t * u.speed + u.phase) % 2.8;
    const a = u.a + t * 0.32;
    const r = u.r + Math.sin(t * 1.4 + u.phase) * 0.2;
    const s = (0.022 + 0.02 * Math.sin((h / 2.8) * Math.PI)) * (mult >= 2 ? 1.35 : 1);
    emberDummy.position.set(Math.sin(a) * r, TABLE_TOP + 0.3 + h, Math.cos(a) * r);
    emberDummy.scale.setScalar(s);
    emberDummy.updateMatrix();
    emberMesh.setMatrixAt(i, emberDummy.matrix);
  }
  emberMesh.instanceMatrix.needsUpdate = true;

  // Pointer & spotlight on the last-place picker
  const focusId=finale?.kind==="duel" ? finale.remaining[Math.floor(c.timer/1.2)%finale.remaining.length] : win ? finale!.champions[0] : c.pickerId;
  const pickerIdx = playerIds.indexOf(focusId);
  const showPicker =
    pickerIdx >= 0 && (c.step === "focus" || c.step === "finale");
  pointer.visible = showPicker && !finale;
  pickerBeam.visible = showPicker;
  if (showPicker) {
    const seat = seatPosition(pickerIdx, count);
    if (c.step === "focus" && c.timer < 0.25) {
      smoothedPtrAngle = seat.angle + 1.8;
    }
    const diff = seat.angle - smoothedPtrAngle;
    smoothedPtrAngle +=
      Math.atan2(Math.sin(diff), Math.cos(diff)) * (1 - Math.exp(-dt * 6.5));
    pointer.rotation.y = smoothedPtrAngle;
    const pulse = 1 + 0.12 * Math.sin(t * 6);
    pointer.scale.set(pulse, 1, 1);

    pickerBeam.position.set(seat.x, 0, seat.z);
    beamRing.scale.setScalar(1 + 0.08 * Math.sin(t * 5));
    pickerLight.intensity = 10 + 3 * Math.sin(t * 8);
  }


}
