import { echoState, echoVisible } from "./echo";
import { liarsHand } from "./liars";
import { maxPlayers } from "./capacity";
import { games, hats, scarves, suits, packs, trails, victories, playerColors, type Game } from "./rules";
import { createServer } from "node:http";
import { networkInterfaces } from "node:os";
import { randomInt, randomUUID } from "node:crypto";
import sirv from "sirv";
import { Server } from "socket.io";
import { arena, init } from "./arena";
await init;
const http = createServer(
  sirv(process.env.GAME_DIST || "dist", { dev: !process.env.RENDER }),
);
const io = new Server(http, {
  maxHttpBufferSize: 16384,
  serveClient: false,
  perMessageDeflate: false,
  pingInterval: 15000,
  pingTimeout: 30000,
});
const ips = Object.values(networkInterfaces())
  .flat()
  .filter(
    (a) =>
      a?.family === "IPv4" &&
      !a.internal &&
      /^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(a.address),
  )
  .map((a) => a!.address);
const lan =
  process.env.LAN_IP || ips.find((ip) => !ip.endsWith(".1")) || ips[0];
function createRoom(solo: boolean) {
  return { solo, game: arena(), lastKey: "" };
}
type Room = ReturnType<typeof createRoom>;
const rooms = new Map<string, Room>();
type Player = Room["game"]["players"][number];
type Seat = {room:Room; code:string; player:Player; socketId:string; expiry?:NodeJS.Timeout; revision?:number; ready?:boolean};
const seats = new Map<string,Seat>();
const botNames = [
  "Kruk",
  "Cień",
  "Iskra",
  "Wilk",
  "Sowa",
  "Grom",
  "Mgła",
  "Orzeł",
  "Kobra",
];
function release(token:string) {
  const seat=seats.get(token);
  if(!seat)return;
  seats.delete(token);
  clearTimeout(seat.expiry);
  const {room,code,player}=seat;
  room.game.remove(player);
  room.lastKey="";
  const hasHuman=[...seats.values()].some(s=>s.room===room);
  if(room.solo||!room.game.players.length||!hasHuman){
    rooms.delete(code);
    room.game.world.free();
  }
}
const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function makeCode() {
  return Array.from(
    { length: 6 },
    () => alphabet[randomInt(alphabet.length)],
  ).join("");
}
const allowed = new Set(
  "KeyW KeyA KeyS KeyD KeyQ KeyE ArrowUp ArrowLeft ArrowDown ArrowRight Space ShiftLeft ShiftRight KeyF KeyG".split(
    " ",
  ),
);
io.on("connection", (socket) => {
  let token = "", code = "",
    room: Room | undefined,
    player: ReturnType<Room["game"]["add"]> | undefined,
    lastChat = 0;
  function leave() {
    if (!room || !player) return;
    socket.leave(code);
    release(token);
    token="";
    room = undefined;
    player = undefined;
  }
  function attach(r:Room,p:Player) {
    room=r;
    player=p;
    token=randomUUID();
    seats.set(token,{room:r,code,player:p,socketId:socket.id});
    socket.data.wwPlayer = p;
    socket.join(code);
    r.lastKey="";
    socket.emit("entered",{code,id:p.id,solo:r.solo,lan,token});
  }
  socket.on("resume", (key)=>{
    if(room)return;
    const seat=seats.get(key);
    if(!seat)return socket.emit("expired");
    // A replacement transport can arrive before the previous heartbeat expires.
    if(seat.socketId){
      const previous=io.sockets.sockets.get(seat.socketId);
      if(!previous || seat.room.game.status().phase==="lobby"&&!seat.room.solo)return socket.emit("expired");
      previous.emit("replaced");
      previous.disconnect(true);
    }
    seats.delete(key);
    clearTimeout(seat.expiry);
    const p=seat.player;
    const roster=seat.room.game.players;
    if(roster[0].bot && roster[0]!==p)roster.unshift(...roster.splice(roster.indexOf(p),1));
    p.bot=false;
    if(seat.room.solo)seat.room.game.pause(false);
    p.ready=seat.revision===seat.room.game.status().revision && !!seat.ready;
    p.keys.clear(); p.taps.clear();
    code=seat.code;
    attach(seat.room,p);
  });
  socket.data.leave=leave;
  socket.on("kick",(id)=>{
    if(!room || !player || room.game.players[0]!==player || id===player.id)return;
    for(const [key,seat] of seats) if(seat.room===room && seat.player.id===id){
      const peer=io.sockets.sockets.get(seat.socketId);
      if(peer){peer.data.leave();peer.emit("kicked");}
      release(key);
      return;
    }
    if (room.game.status().phase === "lobby") {
      const targetBot = room.game.players.find((p) => p.id === id && p.bot);
      if (targetBot) {
        room.game.remove(targetBot);
        room.lastKey = "";
      }
    }
  });
  socket.on("bot", (action) => {
    if (
      !room ||
      !player ||
      room.game.players[0] !== player ||
      room.game.status().phase !== "lobby"
    )
      return;
    const g = room.game;
    if (action === "add") {
      if (g.players.length >= maxPlayers) return;
      let id = 0;
      while (g.players.some((p) => p.id === id)) id++;
      const taken = new Set(g.players.map((p) => p.name.toLowerCase()));
      const name =
        botNames.find((n) => !taken.has(n.toLowerCase())) ||
        "Bot " + (id + 1);
      g.players.push(g.add(id, name, true));
      room.lastKey = "";
    } else if (action === "remove") {
      for (let i = g.players.length - 1; i >= 0; i--) {
        const candidate = g.players[i];
        if (candidate.bot && ![...seats.values()].some((s) => s.player === candidate)) {
          g.remove(candidate);
          room.lastKey = "";
          break;
        }
      }
    }
  });
  socket.on("enter", (data) => {
    const fail = (msg: string) => socket.emit("problem", msg);
    if (room || !data || typeof data.name !== "string") return;
    const name = data.name.trim().replace(/\s+/g, " ").slice(0, 16);
    if (!name) return fail("Podaj nick.");
    const solo = data.mode === "solo";
    if (data.mode === "join") {
      code = String(data.code).trim().toUpperCase();
      const found = rooms.get(code);
      if (!found || found.solo)
        return fail("Nie znaleziono pokoju. Sprawdź kod.");
      if (found.game.status().phase !== "lobby")
        return fail("Mecz trwa. Dołącz po powrocie do lobby.");
      if (found.game.players.length >= maxPlayers) return fail("Pokój jest pełny.");
      if (
        found.game.players.some(
          (p) => p.name.toLowerCase() === name.toLowerCase(),
        )
      )
        return fail("Ten nick jest już zajęty.");
      room = found;
    } else {
      do {
        code = makeCode();
      } while (rooms.has(code));
      room = createRoom(solo);
      rooms.set(code, room);
    }
    const g = room.game;
    let id = 0;
    while (g.players.some((p) => p.id === id)) id++;
    player = g.add(
      id,
      name,
      false,
      Number.isInteger(data.hat) && hats[data.hat] ? data.hat : 0,
    );
    if (Number.isInteger(data.color) && playerColors[data.color])
      player.color = data.color;
    g.players.push(player);
    if (solo)
      ["Kruk", "Cień", "Iskra"].forEach((n, i) =>
        g.players.push(g.add(i + 1, n, true)),
      );
    attach(room,player);
  });
  socket.on("ready", (revision) => {
    if (!player || !room) return;
    const m = room.game.status();
    if (
      m.revision === revision &&
      (m.phase === "intro" || m.phase === "results" || m.phase === "awards")
    )
      player.ready = true;
  });
  socket.on("dress", (hat, scarf, suit, pack, trail, win, color) => {
    if (!player || room?.game.status().phase !== "lobby") return;
    if (Number.isInteger(suit) && suits[suit]) player.suit = suit;
    if (Number.isInteger(pack) && packs[pack]) player.pack = pack;
    if (Number.isInteger(hat) && hats[hat]) player.hat = hat;
    if (Number.isInteger(scarf) && scarves[scarf]) player.scarf = scarf;
    if (Number.isInteger(trail) && trails[trail]) player.trail = trail;
    if (Number.isInteger(win) && victories[win]) player.win = win;
    if (Number.isInteger(color) && playerColors[color]) player.color = color;
  });
  socket.on("latency", (ack) => {
    if (typeof ack === "function") ack();
  });
  socket.on("input", (data) => {
    if (!player || !Array.isArray(data?.keys) || !Array.isArray(data?.taps))
      return;
    player.keys.clear();
    for (const k of data.keys) if (allowed.has(k)) player.keys.add(k);
    for (const k of data.taps) if (allowed.has(k)) player.taps.add(k);
    if (typeof data.pitch === "number" && Number.isFinite(data.pitch))
      player.pitch = Math.max(-1, Math.min(1, player.pitch + data.pitch));
    if (typeof data.aim === "number" && Number.isFinite(data.aim)) {
      if (data.aim >= 10 && data.aim <= 14) player.aim = Math.round(data.aim);
      else player.aim = Math.max(-2.5, Math.min(2.5, player.aim + data.aim));
    }
  });
  socket.on("match", (action, pick) => {
    if (!room || room.game.players[0] !== player) return;
    if (action === "start") room.game.start(pick);
    if (action === "lobby" && room.game.status().phase === "final")
      room.game.lobby();
  });
  socket.on("target",(target,version)=>{
    if(room&&player&&Number.isInteger(target))room.game.chooseTarget(player.id,target,version);
  });
  socket.on("bet", (target, version) => {
    if (room && player && Number.isInteger(target)) room.game.placeBet(player.id,target,version);
  });
  socket.on("decree", (choice, version) => {
    if (room && player && Number.isInteger(choice)) room.game.voteDecree(player.id, choice, version);
  });
  socket.on("dalgona", (data) => {
    if (room && player && data && typeof data === "object")
      room.game.dalgonaUpdate(player.id, data);
  });
  socket.on("liars", (data) => {
    if (room && player && data && typeof data === "object")
      room.game.submitCards(player.id, data);
  });
  socket.on("tactics", (data) => {
    if (room && player && data && typeof data === "object" && typeof data.action === "string")
      room.game.tacticsAction(player.id, data);
  });
  socket.on("pick", (chosen) => {
    if (!room || !player || typeof chosen !== "string") return;
    if (!games.includes(chosen as Game)) return;
    room.game.pickGame(player.id, chosen as Game);
  });
  socket.on("pause", (v) => {
    if (room?.solo) room.game.pause(!!v);
  });
  socket.on("restart", () => {
    if (room?.solo) room.game.restart();
  });
  socket.on("chat", (s) => {
    if (
      !player ||
      typeof s !== "string" ||
      !s.trim() ||
      Date.now() - lastChat < 350
    )
      return;
    lastChat = Date.now();
    io.to(code).emit("chat", player.name + " · " + s.trim().slice(0, 140));
  });
  socket.on("leave", leave);
  socket.on("disconnect",()=>{
    const seat=seats.get(token);
    if(!room || !player || !seat ||
        (!room.solo && room.game.status().phase==="lobby")) return leave();
    const g=room.game;
    seat.socketId="";
    seat.revision=g.status().revision;
    seat.ready=player.ready;
    player.keys.clear(); player.taps.clear();
    player.bot=true;
    player.ready=true;
    if(g.players[0]===player){
      const next=g.players.findIndex(p=>!p.bot);
      if(next>0)g.players.unshift(...g.players.splice(next,1));
    }
    room.lastKey="";
    const key=token;
    seat.expiry=setTimeout(()=>release(key),90000);
  });
});
let frame = 0,
  previous = performance.now(),
  accumulator = 0;
setInterval(() => {
  const now = performance.now();
  accumulator += Math.min(250, now - previous);
  previous = now;
  const before = Math.floor(frame / 2);
  while (accumulator >= 1000 / 60) {
    accumulator -= 1000 / 60;
    frame++;
    for (const { game } of rooms.values()) if(game.players.some(p=>!p.bot))game.tick();
  }
  // State can only change on a simulation tick or after a socket event.
  if(Math.floor(frame/2)===before)return;
  for (const [code, r] of rooms) {
    const { game } = r;
    if(!game.players.some(p=>!p.bot))continue;
    const status = game.status(),
      phase = status.phase;
    const key = `${phase}/${status.revision}/${game.players.length}/${status.council?.step ?? ""}`;
    const important = key !== r.lastKey || game.effects.length > 0;
    // The final standings and 25-round history are immutable until someone leaves.
    if (phase === "final" && !important) continue;
    if (
      important ||
      phase === "play" || phase === "lobby" || phase === "council" || phase==="countdown" || frame % 12 < 2
    ) {
      r.lastKey = key;
      if(status.game==="tron"&&phase==="play"){
        // Two 12-bit positions and a four-bit owner replace up to 860 objects.
        const tiles=status.shared.ore.map(o=>
          (Math.round((o.z+32)*64)<<16)|(Math.round((o.x+32)*64)<<4)|(o.index&15));
        status.shared={...status.shared,ore:[],tiles};
      }
      // Hidden information must never be serialized into the room-wide packet.
      if ((status.game === "liars_court" || status.game === "echo_hunt") &&
          (phase === "intro" || phase === "countdown" || phase === "play")) {
        const roster = game.snapshot();
        const events = game.effects.splice(0);
        const hidden = roster.map(p => ({
          ...p, x: 0, y: 0, z: 0, sim: undefined, face: 0, speed: 0, echoHidden: true,
        }));
        for (const socketId of io.sockets.adapter.rooms.get(code) ?? []) {
          const peer = io.sockets.sockets.get(socketId);
          if (!peer) continue;
          const target = important ? peer : peer.volatile;
          const { id, out } = peer.data.wwPlayer as Player;
          if (status.game === "liars_court") {
            const hand = phase === "play" && !out ? liarsHand(status.shared, id) : [];
            target.emit("state", roster, events, status, hand);
          } else {
            const visible = roster.map((p, index) =>
              p.id === id || (phase === "play" && !out && !p.out &&
                echoVisible(status.shared, id, p.id)) ? p : hidden[index]);
            // Positional cues come from the public wave list, never generic particles.
            const echo = echoState(status.shared);
            const shared = out && echo
              ? { ...status.shared, echo: { ...echo, visible: [], waves: [] } }
              : status.shared;
            target.emit("state", visible, [], { ...status, shared, bullets: [] });
          }
        }
        continue;
      }
      const target = important ? io.to(code) : io.to(code).volatile;
      target.emit(
        "state",
        game.snapshot(),
        game.effects.splice(0),
        status,
      );
    }
  }
}, 8);
const port = Number(process.env.PORT || 4174);
http.listen(port, "0.0.0.0", () =>
  console.log("WWO Party http://" + lan + ":" + port),
);
