import { games, rules, seconds, type Game } from "./rules";
import { isTeamGame } from "./teamGames";
import { isFpp } from "./fpp";

export function suit(id:Game){
  if(id==="echo_hunt")return ["#77f1ff","#10436c","FPP","◎"];
  if(id==="liars_court")return ["#ffda82","#762538","BLEF","♠"];
  if(id==="death_chairs")return ["#ffd28c","#8f273e","REFLEKS","♫"];
  if(id.startsWith("boss_"))return ["#ff7957","#721c25","1 VS RESZTA","♛"];
  if(isTeamGame(id))return ["#67efc3","#055348","DRUŻYNY","⚑"];
  if(isFpp(id)||/sniper|laser|tron|pulse|lunar|magnet|keyboard/.test(id))return ["#72eaff","#123876",isFpp(id)?"FPP":"TECHNIKA","✧"];
  if(/ice|ski|curl|deep|echo/.test(id))return ["#aadeff","#323084","MRÓZ","❄"];
  if(/lava|forge|duel|meteor|hotfloor|cannon|demolition|derby/.test(id))return ["#ffb044","#852e10","ŻYWIOŁ","✹"];
  if(/beach|corsairs|fishing|driftshaft|smuggle|captain_says|sinking_ship|sky_drop|train_heist/.test(id))return ["#59e4fa","#054c65","PRZYGODA","⚓"];
  if(/mill|boulder|fireflies|beacon|maze|blind_maze|bow/.test(id))return ["#bee978","#25482b","DZICZ","♠"];
  if(/castle|king|crown|shield|gladiator|ronin|blade|sumo|dalgona|glass_bridge|bounty_hunt|roulette_gun|defuse|auction/.test(id))return ["#ffdd80","#704020","ARENA","⚔"];
  return ["#d5a5ff","#492763","WYZWANIE","✦"];
}

export function paintCard(c:CanvasRenderingContext2D,id:Game,img:HTMLImageElement){
  const [ink,shade,label,mark]=suit(id),num=games.indexOf(id)+1;
  c.save();
  const metal=c.createLinearGradient(0,0,410,660);
  [ink,"#fff8cd",ink,"#875236","#ffedaa",ink].forEach((col,i)=>metal.addColorStop(i/5,col));
  c.fillStyle="#100d19"; c.fillRect(0,0,480,680);
  const bg=c.createRadialGradient(240,290,100,240,290,420);
  bg.addColorStop(0,ink); bg.addColorStop(.55,shade);bg.addColorStop(1,"#100918");
  c.fillStyle=bg;c.fillRect(10,10,460,660);
  c.strokeStyle=metal;
  function line(path:string,w:number,fill?:string){
    const p=new Path2D(path);
    if(fill){c.fillStyle=fill;c.fill(p)}
    c.lineWidth=w;c.stroke(p);
  }
  c.globalAlpha=.32;
  for(let i=0;i<36;i++){
    const a=i*Math.PI/18;
    line("M240 290 L"+(240+600*Math.cos(a))+" "+(290+600*Math.sin(a)),2);
  }
  c.globalAlpha=1;
  c.lineWidth=5;c.strokeRect(9,9,462,662);
  line("M20 64 L64 20 H416 L460 64 V616 L416 660 H64 L20 616Z",2);
  const frame=new Path2D(
    mark==="♛"?"M32 411V77L132 115L240 50L348 115L448 77V411L240 486Z":
    /✧|❄|⚑/.test(mark)?"M32 391V134L94 72H386L448 134V391L391 448H89Z":
    /⚓|♠|⚔/.test(mark)?"M32 402V217Q32 109 240 57Q448 109 448 217V402L240 476Z":
    "M32 408V144Q98 144 98 76H382Q382 144 448 144V408Q382 408 382 460H98Q98 408 32 408Z");
  c.save();c.clip(frame);
  c.filter="saturate(140%) brightness(119%)";
  c.drawImage(img,-35,50,550,430);c.filter="none";
  const vignette=c.createRadialGradient(240,252,95,240,252,275);
  vignette.addColorStop(0,"#09081800");vignette.addColorStop(1,"#050312ef");
  c.fillStyle=vignette;c.fillRect(0,0,480,500);c.restore();
  c.lineWidth=8;c.stroke(frame);c.strokeStyle="#fff6ca";c.lineWidth=2;c.stroke(frame);
  c.strokeStyle=metal;
  c.textAlign="center";c.textBaseline="middle";
  function text(s:string,y:number,font:string,col:string,x=240,w=408){
    c.fillStyle=col;c.font=font;c.fillText(s,x,y,w);
  }
  line("M82 40H398L370 91H110Z",3,"#100c19");
  text(label,67,"bold 26px Segoe UI",ink);
  text(String(num).padStart(2,"0"),44,"bold 24px Georgia","#ffefbf",47);
  text("✦",45,"32px Georgia",ink,433);
  line("M23 454L119 426H361L457 454V603L355 634H125L23 603Z",4,"#100c19");
  line("M145 427H335M240 380L287 427L240 474L193 427Z",5,shade);
  text(mark,429,"48px Segoe UI Symbol","#fff3c9");
  const title=rules[id][0].replace(/^FPP · /,"").replace(/\s*\(1 vs Reszta\)/i,"").toUpperCase();
  const words=title.split(" ");
  let split=0;
  for(let j=1;j<words.length;j++)
    if(Math.abs(words.slice(0,j).join(" ").length-title.length/2)<Math.abs(split-title.length/2))split=words.slice(0,j).join(" ").length;
  const rows=title.length>12&&split?[title.slice(0,split),title.slice(split+1)]:[title];
  rows.forEach((s,i)=>text(s,539+(i-(rows.length-1)/2)*51,"bold 48px Georgia","#fff3d4"));
  line("M69 612H163M317 612H411",3);
  text(seconds[id]+" SEK",614,"bold 25px Segoe UI",ink);
  text("✦",649,"24px Georgia","#ffe9ac");
  c.restore();
}
