import type { Driver } from "./simulation";

export const titanBounds=[11.6,8.35] as const;
// HP indexed by the initial number of hunters, fixed until the round ends.
const healthByHunters=[12,12,25,37,53,70,90,110,131,154];
export const titanHealth=(hunters:number)=>healthByHunters[hunters]??154;
export const roofBounds=[13,10.4] as const;
export const streetBounds=[13.4,9.7] as const;

export type Magazine={x:number;z:number;left:number;size:number};
export function reload(s:Driver["sim"]){
  const ammo=s.ammo;
  if(ammo && Math.hypot(s.x-ammo.x,s.z-ammo.z)>=2.6){
    ammo.x=s.x;ammo.z=s.z;ammo.left=ammo.size;
  }
}
export function shoot(s:Driver["sim"],size:number){
  const ammo=s.ammo??={x:s.x,z:s.z,left:size,size};
  if(!ammo.left)return false;
  ammo.left--;
  return true;
}

// The same footprints are used by movement and contact resolution.
// Split the correction unless a wall leaves only one player free to move.
export function separate(players:Driver[],bounds:readonly number[],cover:number[][]=[],margin=1.25,boss=false){
  const [width,depth]=bounds;
  function push(s:Driver["sim"],dx:number,dz:number){
    const x=Math.max(-width,Math.min(width,s.x+dx)),z=Math.max(-depth,Math.min(depth,s.z+dz));
    const valid=(x:number,z:number)=>!cover.some(([u,v])=>Math.abs(x-u)<margin&&Math.abs(z-v)<margin);
    if(valid(x,s.z))s.x=x;
    if(valid(s.x,z))s.z=z;
  }
  for(let pass=0;pass<6;pass++){
    let contact=false;
    for(let i=0;i<players.length;i++)for(let j=i+1;j<players.length;j++){
      const p=players[i],q=players[j],a=p.sim,b=q.sim;
      const dx=b.x-a.x,dz=b.z-a.z;
      const heavy=boss && p.team!==q.team;
      const min=heavy?1.77:1.28;
      if(dx*dx+dz*dz>=min*min-.0001)continue;
      contact=true;
      const d=Math.hypot(dx,dz),angle=p.id*1.71+q.id*.73;
      const x=d?dx/d:Math.sin(angle),z=d?dz/d:Math.cos(angle);
      const gap=min-d,share=heavy?(p.team===2?.06:.94):.5;
      const ax=a.x,az=a.z;
      push(a,-x*gap*share,-z*gap*share);
      const remain=gap+(a.x-ax)*x+(a.z-az)*z;
      push(b,x*remain,z*remain);
      const rest=min-(b.x-a.x)*x-(b.z-a.z)*z;
      if(rest>.001)push(a,-x*rest,-z*rest);
    }
    if(!contact)break;
  }
}

// Keep moving tangentially past cover while seeking a new firing position.
export function reposition(p:Driver,t:number){
  const {x,z,angle}=p.sim, a=p.id*2.4+Math.floor(t/1.35)*1.97;
  const dx=Math.cos(a)-x*.08,dz=Math.sin(a)-z*.08;
  return [dx*Math.sin(angle)+dz*Math.cos(angle),dz*Math.sin(angle)-dx*Math.cos(angle)];
}
