import { dalgonaTinOrder } from "./partyGames";
import { resolveColor } from "./rules";

export type DalgonaSend = (data: {
  shape?: number;
  progress?: number;
  cracks?: number;
  done?: boolean;
  broken?: boolean;
}) => void;

export type DalgonaPlayerView = {
  id: number;
  name: string;
  color?: number;
  out: boolean;
  finishTime: number;
  sim?: { origin: number; progress: number; hp: number };
};

type Sound = (kind: "crunch" | "crack" | "pop" | "break" | "tin") => void;
type Point = { x: number; y: number };
type Pen = CanvasRenderingContext2D;
const names = ["Koło", "Trójkąt", "Gwiazda", "Parasol · +30 pkt!"];
const tau = Math.PI * 2;
const polar = (a: number, r: number) => ({ x: Math.sin(a)*r, y: -Math.cos(a)*r });
const mix = (a: Point, b: Point, t: number) => ({
  x: a.x + (b.x-a.x)*t, y: a.y + (b.y-a.y)*t,
});
const distance = (a: Point, b: Point) => Math.hypot(a.x-b.x, a.y-b.y);

function randomSource(seed: number) {
  let n = seed >>> 0;
  return () => ((n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296);
}


// Coordinates use a 480-unit canvas with the cookie centred at (0,0).
function contour(shape: number): Point[] {
  if (!shape) return Array.from({length: 144}, (_,i) => polar(tau*i/144, 130));
  const points: Point[] = [];
  function line(a: Point, b: Point, n: number) {
    for (let i=0; i<n; i++) points.push(mix(a,b,i/n));
  }
  if (shape < 3) {
    const sides = shape === 1 ? 3 : 10;
    const vertex = (i: number) => polar(tau*i/sides, shape === 2 && i%2 ? 66 : 148);
    for (let i=0; i<sides; i++) line(vertex(i),vertex(i+1),shape === 1 ? 48 : 16);
    return points;
  }
  for (let i=0; i<66; i++) {
    const a = Math.PI*i/66;
    points.push({x:-143*Math.cos(a), y:4-132*Math.sin(a)});
  }
  function scallop(x: number, end: number) {
    for (let i=0; i<11; i++) points.push({x:x+(end-x)*i/11, y:4-17*Math.sin(Math.PI*i/11)});
  }
  scallop(143,78); scallop(78,13);
  line({x:13,y:4},{x:13,y:95},14);
  function hook(r: number, reverse: boolean, n: number) {
    for (let i=0; i<n; i++) {
      const a = Math.PI*(reverse ? 1-i/n : i/n);
      points.push({x:-32+r*Math.cos(a),y:95+r*Math.sin(a)});
    }
  }
  hook(45,false,22);
  line({x:-77,y:95},{x:-51,y:95},4);
  hook(19,true,10);
  line({x:-13,y:95},{x:-13,y:4},14);
  scallop(-13,-78); scallop(-78,-143);
  return points;
}

function pathOf(points: Point[], closed = true) {
  const path = new Path2D();
  for (const p of points) path.lineTo(p.x,p.y);
  if (closed) path.closePath();
  return path;
}
function disk(c: Pen, x: number, y: number, r: number, fill: string | CanvasGradient) {
  c.beginPath(); c.arc(x,y,r,0,tau); c.fillStyle = fill; c.fill();
}

// Bake pores, toasted edge and recessed stamp once per resolution.
function bake(size: number, seed: number, stamp: Path2D) {
  const layer = document.createElement("canvas");
  layer.width = layer.height = size;
  const c = layer.getContext("2d")!;
  c.translate(size/2,size/2); c.scale(size/480,size/480);
  const rand = randomSource(seed);
  const crust = c.createRadialGradient(-37,-46,4,0,0,208);
  ["#ffda80","#f4b24d","#d98425","#ae500e","#813509"].forEach((color,i) =>
    crust.addColorStop([0,.66,.94,.985,1][i],color));
  disk(c,0,5,208,"#672708");
  disk(c,0,0,208,crust);
  for (let i=0; i<5600; i++) {
    const {x,y} = polar(tau*rand(),203*Math.sqrt(rand()));
    const r = .3 + Math.pow(rand(),6)*2.6;
    disk(c,x,y+.8,r,"#fff4af45"); disk(c,x,y,r,"#89300238");
  }
  c.lineJoin = "round";
  c.translate(0,2); c.lineWidth=9; c.strokeStyle="#ffe192"; c.stroke(stamp);
  c.translate(0,-2); c.strokeStyle="#b35c16"; c.stroke(stamp);
  c.lineWidth=4; c.strokeStyle="#803607"; c.stroke(stamp);
  return layer;
}

class Round {
  root = document.createElement("div");
  abort = new AbortController();
  canvas: HTMLCanvasElement;
  ctx: Pen;
  picker: HTMLElement;
  stage: HTMLElement;
  panel: HTMLElement;
  prompt: HTMLElement;
  meter: HTMLElement;
  counter: HTMLElement;
  order: number[];
  shape = -1;
  points: Point[] = [];
  stamp = new Path2D();
  texture?: HTMLCanvasElement;
  carved: boolean[] = [];
  count = 0;
  cracks: Path2D[] = [];
  particles: (Point & {vx:number;vy:number;life:number;gold:boolean})[] = [];
  keys = new Set<string>();
  angle = 0;
  pointer = -1;
  tip: Point = {x:0,y:0};
  over = false;
  last?: Point;
  travel = 0;
  stress = 0;
  grace = 0;
  nextCrunch = 0;
  lastSend = -1;
  dirty = false;
  end?: "done" | "broken";
  endedAt = 0;
  elapsed = 0;
  panelKey = "";

  constructor(public seed: number, public id: number, public send: DalgonaSend, public sound?: Sound) {
    this.order = dalgonaTinOrder(seed,id);
    this.root.className = "dg";
    this.root.innerHTML = `
      <div class="dg-shade">
        <div class="dg-picker">
          <strong></strong><div class="dg-timer"><i></i></div>
          <div class="dg-tins">${this.order.map((_,i) => `
            <button type="button"><span class="dg-tin"><span class="dg-lid"></span></span>
            <b>PUSZKA ${i+1}</b></button>`).join("")}</div>
        </div>
        <div class="dg-stage" hidden>
          <strong></strong>
          <canvas aria-label="Ciastko dalgona"></canvas>
          <div class="dg-guide" aria-live="polite"></div>
          <div class="dg-controls">A / D lub Q / E · obrót &nbsp; Puszczenie LPM · odpoczynek</div>
        </div>
      </div>
      <div class="dg-panel"></div>`;
    const get = <T extends HTMLElement = HTMLElement>(q: string) => this.root.querySelector<T>(q)!;
    this.picker = get(".dg-picker"); this.counter = get(".dg-picker strong");
    this.stage = get(".dg-stage"); this.prompt = get(".dg-guide");
    this.meter = get(".dg-stage strong"); this.panel = get(".dg-panel");
    this.canvas = get<HTMLCanvasElement>("canvas"); this.ctx = this.canvas.getContext("2d")!;
    const signal = this.abort.signal;
    this.picker.querySelectorAll("button").forEach((b,i) =>
      b.addEventListener("click",()=>this.pick(i),{signal}));
    this.canvas.addEventListener("pointerdown", e => {
      if (e.button !== 0 || this.pointer !== -1 || this.end) return;
      this.move(e);
      if (this.ready) {
        const p = this.local();
        if (this.ctx.isPointInPath(this.stamp,p.x,p.y)) this.finish("done");
        return;
      }
      this.canvas.setPointerCapture(e.pointerId);
      this.pointer = e.pointerId;
      this.trace();
    },{signal});
    this.canvas.addEventListener("pointermove", e => {
      if (this.pointer !== -1 && e.pointerId !== this.pointer) return;
      this.move(e);
      if (this.pointer !== -1) this.trace();
    },{signal});
    this.canvas.addEventListener("pointerleave",()=>this.over=false,{signal});
    for (const type of ["pointerup","pointercancel","lostpointercapture"] as const)
      this.canvas.addEventListener(type,e=>{
        if (this.pointer === e.pointerId) this.lift();
      },{signal});
    window.addEventListener("blur",()=>{this.keys.clear();this.lift()},{signal});
    window.addEventListener("keydown",e=>{
      if (this.stage.hidden || this.stage.parentElement!.hidden || this.end || !/^Key[ADQE]$/.test(e.code) ||
        (e.target instanceof HTMLElement && e.target.closest("input,textarea,select,[contenteditable]"))) return;
      e.preventDefault(); e.stopImmediatePropagation(); this.keys.add(e.code);
    },{signal,capture:true});
    window.addEventListener("keyup",e=>this.keys.delete(e.code),{signal});
    document.body.append(this.root);
  }

  pick(i: number) {
    if (this.shape >= 0 || this.end) return;
    this.shape = this.order[i];
    this.points = contour(this.shape);
    this.carved = this.points.map(()=>false);
    this.stamp = pathOf(this.points);
    const buttons = this.picker.querySelectorAll("button");
    buttons.forEach(b=>b.disabled=true);
    const button = buttons[i];
    button.classList.add("dg-open");
    const icon = document.createElement("canvas");
    icon.width = icon.height = 360;
    const c = icon.getContext("2d")!;
    c.translate(180,180); c.lineWidth=11; c.lineJoin="round"; c.strokeStyle="#682905"; c.stroke(this.stamp);
    button.querySelector(".dg-tin")!.prepend(icon);
    button.querySelector("b")!.textContent = names[this.shape];
    this.sound?.("tin"); this.send({shape:this.shape});
  }

  get progress() { return this.points.length ? Math.floor(100*this.count/this.points.length) : 0 }
  get ready() { return this.progress >= 93 }
  move(e: PointerEvent) {
    const r = this.canvas.getBoundingClientRect();
    this.tip = {x:(e.clientX-r.left)*480/r.width-240,y:(e.clientY-r.top)*480/r.height-240};
    this.over = true;
  }
  local() {
    const {x,y} = this.tip, s = Math.sin(this.angle), c = Math.cos(this.angle);
    return {x:x*c+y*s,y:y*c-x*s};
  }
  lift() { this.pointer=-1; this.last=undefined; this.travel=0 }
  sprinkle(p: Point, gold=false) {
    const v = polar(Math.random()*tau,(gold ? 300 : 96)*Math.random());
    this.particles.push({...p,vx:v.x,vy:v.y-48,life:gold ? 1 : .45,gold});
  }
  trace() {
    if (this.end || this.ready) return;
    const p = this.local(), a = this.last ?? p;
    const length = distance(a,p);
    this.travel += length;
    this.last = p;
    const tolerance = [13,12.5,11.5,11][this.shape];
    // Project each segment midpoint onto the swept needle stroke.
    this.points.forEach((v,i)=>{
      if (this.carved[i]) return;
      const m = mix(v,this.points[(i+1)%this.points.length],.5);
      const t = length ? ((m.x-a.x)*(p.x-a.x)+(m.y-a.y)*(p.y-a.y))/(length*length) : 0;
      if (distance(m,mix(a,p,Math.max(0,Math.min(1,t)))) > tolerance) return;
      this.carved[i]=true; this.count++; this.dirty=true;
      for(let j=0;j<3;j++) this.sprinkle(m);
    });
  }

  report() {
    this.send({progress:this.progress,cracks:this.cracks.length});
    this.lastSend=this.elapsed; this.dirty=false;
  }
  finish(end: "done" | "broken") {
    this.end=end; this.endedAt=this.elapsed; this.lift();
    this.sound?.(end === "done" ? "pop" : "break");
    if (end === "done") {
      this.points.forEach(p=>this.sprinkle(p,true));
      this.send({progress:101,done:true});
    } else this.send({progress:this.progress,cracks:3,broken:true});
  }
  strain(dt: number) {
    if (this.pointer === -1 || this.ready) {
      this.stress=Math.max(0,this.stress-dt*4);
      return;
    }
    this.trace();
    const p=this.local();
    const off = this.points.every(v=>distance(v,p)>[10.5,10,9,8.5][this.shape]);
    const speed = this.travel / Math.max(dt,.008);
    this.travel=0;
    if (this.elapsed < this.grace) return;
    const rate = (off ? 2.65 : -.48) + Math.min(4,Math.max(0,speed-330)/130);
    this.stress=Math.max(0,this.stress+dt*rate);
    if (this.stress>.25 && this.elapsed>=this.nextCrunch) {
      this.nextCrunch=this.elapsed+.28; this.sound?.("crunch");
    }
    if (this.stress<1) return;
    const dir = Math.atan2(p.x,-p.y) + this.cracks.length*.58;
    const start = polar(dir,Math.min(144,Math.hypot(p.x,p.y)));
    const edge = polar(dir,207);
    this.cracks.push(pathOf(Array.from({length:13},(_,i)=>{
      const v=mix(start,edge,i/12);
      const jitter=i && i<12 ? Math.random()*16-8 : 0;
      return {x:v.x+Math.cos(dir)*jitter,y:v.y+Math.sin(dir)*jitter};
    }),false));
    this.stress=.25; this.grace=this.elapsed+.45;
    this.sound?.("crack");
    if (this.cracks.length>=3) this.finish("broken");
    else this.report();
  }

  draw(dt: number) {
    const c=this.ctx, size=Math.max(1,Math.round(this.canvas.clientWidth*devicePixelRatio));
    if (size!==this.texture?.width) {
      this.canvas.width=this.canvas.height=size;
      this.texture=bake(size,this.seed,this.stamp);
    }
    const age=this.elapsed-this.endedAt;
    c.clearRect(0,0,size,size);
    c.save(); c.translate(size/2,size/2); c.scale(size/480,size/480);
    c.save(); c.rotate(this.angle);
    const cookie=()=>{
      c.drawImage(this.texture!,-240,-240,480,480);
      c.lineJoin="round"; c.strokeStyle="#481607"; c.lineWidth=3;
      this.cracks.forEach(path=>c.stroke(path));
      c.lineCap="round";
      if (this.ready) {
        c.shadowBlur=18; c.shadowColor="#ffba00"; c.strokeStyle="#fff7a4"; c.lineWidth=8;
        c.stroke(this.stamp); c.shadowBlur=0;
      } else {
        c.beginPath();
        this.points.forEach((v,i)=>{
          if (!this.carved[i]) return;
          const b=this.points[(i+1)%this.points.length];
          c.moveTo(v.x,v.y); c.lineTo(b.x,b.y);
        });
        c.lineWidth=8; c.strokeStyle="#421606"; c.stroke();
        c.lineWidth=3; c.strokeStyle="#ffdc72"; c.stroke();
      }
    };
    if (this.end==="broken") {
      for (const sign of [-1,1]) {
        c.save(); c.translate(sign*age*97,age*age*260); c.rotate(sign*age*.52);
        c.beginPath(); c.moveTo(0,-230);
        for(let i=1;i<=23;i++) c.lineTo(i%2 ? -10 : 9,-230+i*20);
        c.lineTo(sign*240,230); c.lineTo(sign*240,-230); c.closePath();
        c.clip(); cookie(); c.restore();
      }
    } else {
      cookie();
      if (this.end==="done") {
        c.fillStyle="#21110e"; c.fill(this.stamp);
        c.save(); c.translate(0,-age*52); c.scale(1+age*.24,1+age*.24);
        c.clip(this.stamp); cookie(); c.restore();
      }
    }
    this.particles=this.particles.filter(p=>{
      p.x+=dt*p.vx; p.y+=dt*p.vy; p.vy+=dt*180; p.life-=dt;
      c.globalAlpha=Math.max(0,Math.min(1,p.life*3));
      if (p.gold) {
        c.fillStyle="#fff7ad"; c.fillRect(p.x-5,p.y-1,10,2); c.fillRect(p.x-1,p.y-5,2,10);
      } else disk(c,p.x,p.y,2,"#ffdf88");
      return p.life>0;
    });
    c.restore();
    if (this.grace>this.elapsed) disk(c,0,0,210,`rgba(255,24,8,${(this.grace-this.elapsed)*.9})`);
    if (this.over && !this.end) {
      c.translate(this.tip.x,this.tip.y);
      if (this.stress>0) {
        c.beginPath(); c.arc(0,0,13+this.stress*(14+3*Math.sin(this.elapsed*27)),0,tau);
        c.strokeStyle=`rgba(255,28,21,${this.stress})`; c.lineWidth=2+5*this.stress; c.stroke();
      }
      c.rotate(.68);
      c.shadowColor="#20080099"; c.shadowBlur=4; c.shadowOffsetY=this.pointer<0 ? 8 : 2;
      const steel=c.createLinearGradient(-5,0,5,0);
      steel.addColorStop(0,"#424550"); steel.addColorStop(.4,"white"); steel.addColorStop(1,"#535765");
      c.fillStyle=steel; c.beginPath(); c.moveTo(0,0); c.lineTo(-5,-114); c.lineTo(5,-114); c.fill();
      c.shadowBlur=c.shadowOffsetY=0;
      disk(c,0,-114,6,"#ffda79");
    }
    c.restore();
  }

  rivals(players: DalgonaPlayerView[]) {
    const rows = [...players].sort((a,b)=>Number(b.id===this.id)-Number(a.id===this.id)).map(p=>{
      const mine=p.id===this.id;
      const done=p.finishTime>0 || (p.sim?.progress??0)>100 || (mine && this.end==="done");
      const hp=Math.min(p.sim?.hp??3, mine ? 3-this.cracks.length : 3);
      const broken=!done && (p.out || hp<=0);
      const pct=done ? 100 : mine ? this.progress : Math.floor(p.sim?.progress??0);
      const picking=this.elapsed<5 && (mine ? this.shape : p.sim?.origin??-1)<0;
      return {name:p.name,color:resolveColor(p.id,p.color??0),mine,hp,pct,
        state:done ? "won" : broken ? "lost" : "",
        label:done ? "✓ Wyciął!" : broken ? "💥 Pękło!" : picking ? "Wybiera..." : `Wycina (${pct}%)`};
    });
    const key=JSON.stringify(rows);
    if(key===this.panelKey) return;
    this.panelKey=key;
    if (this.panel.childElementCount!==rows.length+1) {
      this.panel.innerHTML='<strong>POSTĘP GRACZY</strong>'+rows.map(()=>
        '<div><b></b><small></small><span></span><i></i></div>').join("");
    }
    rows.forEach((r,i)=>{
      const row=this.panel.children[i+1] as HTMLElement;
      row.className=(r.mine ? "dg-me " : "")+r.state;
      row.style.setProperty("--dot","#"+r.color.toString(16).padStart(6,"0"));
      row.children[0].textContent=r.name+(r.mine ? " · TY" : "");
      row.children[1].textContent=r.label;
      row.children[2].textContent="◆".repeat(Math.max(0,Math.min(3,r.hp)))+"◇".repeat(Math.max(0,Math.min(3,3-r.hp)));
      (row.children[3] as HTMLElement).style.setProperty("--pct",r.pct+"%");
    });
  }

  update(time: number, players: DalgonaPlayerView[]) {
    const dt=Math.max(0,Math.min(.08,time-this.elapsed));
    this.elapsed=time;
    const me=players.find(p=>p.id===this.id);
    const watching=!me || (!this.end && (me.out || me.sim?.hp===0 || me.finishTime>0 || (me.sim?.progress??0)>100));
    const shade=this.picker.parentElement!;
    shade.hidden=watching || (!!this.end && time-this.endedAt>=1.35);
    if (watching) { this.lift(); this.keys.clear() }
    if (!shade.hidden) {
      this.picker.hidden=time>=5; this.stage.hidden=time<5;
      if (time<5) {
        this.counter.textContent=`${this.shape<0 ? "WYBIERZ PUSZKĘ" : "START ZA"} · ${(5-time).toFixed(1)}s`;
        this.picker.style.setProperty("--time",String((5-time)/5));
      } else {
        if(this.shape<0) this.pick(0);
        if (!this.end) {
          const left=this.keys.has("KeyA") || this.keys.has("KeyQ");
          const right=this.keys.has("KeyD") || this.keys.has("KeyE");
          this.angle+=(Number(right)-Number(left))*dt*1.65;
          this.strain(dt);
          if (!this.end && this.dirty && time-this.lastSend>=.15) this.report();
        }
        shade.classList.toggle("dg-fade",!!this.end && time-this.endedAt>=1.1);
        const title=`${names[this.shape]} · ${this.end==="done" ? 100 : this.progress}%`;
        if(this.meter.textContent!==title) this.meter.textContent=title;
        const hint=this.end==="done" ? "FIGURA WYCIĘTA!" : this.end ? "CIASTKO PĘKŁO!" :
          this.ready ? "KLIKNIJ LPM W ŚRODEK, ABY WYPCHNĄĆ FIGURĘ!" :
          this.stress>.5 ? "PUŚĆ LPM, ŻEBY ODPRĘŻYĆ IGŁĘ!" : "PRZYTRZYMAJ LPM I PROWADŹ IGŁĘ PO LINII";
        if(this.prompt.textContent!==hint) this.prompt.textContent=hint;
        this.draw(dt);
      }
    }
    this.rivals(players);
  }
}

let round: Round | undefined;
export function updateDalgonaUi(
  active: boolean, elapsed: number, seed: number, meId: number,
  players: DalgonaPlayerView[], onSend: DalgonaSend, onSound?: Sound,
): void {
  if (!active) return hideDalgonaUi();
  if (round && (round.seed!==seed || round.id!==meId || elapsed<round.elapsed-1))
    hideDalgonaUi();
  round ??= new Round(seed,meId,onSend,onSound);
  round.send=onSend; round.sound=onSound;
  round.update(elapsed,players);
}

export function hideDalgonaUi(): void {
  round?.abort.abort();
  round?.root.remove();
  round=undefined;
}
