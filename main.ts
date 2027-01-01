import { decreeInfo, twistInfo } from "./challenge";
import { suit as cardSuit } from "./cardArt";
import { maxPlayers } from "./capacity";
import {archiveOpen,updateChronicle,renderChampion} from "./chronicle";
import { suits, packs, trails, victories, playerColors, resolveColor } from "./rules";
import { harbour, wardrobe, preview } from "./harbour";
import { cardAt, highlightCard } from "./councilProps";
import { drop, updateCouncil, seatPosition } from "./councilArt";
import { trailSystem } from "./flair";
import { isFest, patrol, memory, pulsePower, beats, rune } from "./festival";
import { isChaos } from "./chaosGames";
import { isTeamGame, isBossGame } from "./teamGames";
import { isFpp, volley } from "./fpp";
import { isGrand } from "./grandGames";
import { isParty, keyboardWord } from "./partyGames";
import { isAction } from "./actionGames";
import { chairsStopped } from "./chairs";
import { echoState } from "./echo";
import { updateLiarsUi, hideLiarsUi } from "./liarsUi";
import { partySounds } from "./director";
import { isTactics } from "./tacticsGames";
import { updateTacticsUi, hideTacticsUi } from "./tacticsUi";
import { updateDalgonaUi, hideDalgonaUi } from "./dalgonaUi";
import { guides, tips, isEvent, colors as eventColors } from "./events";
import { crypt } from "./rules";
import { eventView } from "./venues";
import { render, latency } from "./graphics";
import { games, hats, scarves, fuseTime } from "./rules";
import { magnetPolarity } from "./grandGames";
import { direct, tone, impact, sfx, stepSound, councilCue } from "./director";
import { stands, stage, type Match } from "./world";
import { seconds, finish, rules } from "./rules";
import "./style.css";
import * as T from "three";
import { io } from "socket.io-client";
import { scene, camera, renderer, waves, oval } from "./world";
import { fighter } from "./fighter";
import type { arena } from "./arena";
type State = ReturnType<ReturnType<typeof arena>["snapshot"]>;
const $ = (s: string) => document.querySelector<HTMLElement>(s)!;
const input = (s: string) => $(s) as HTMLInputElement;
const socket = io();
let privateHand: number[] = [];
setInterval(() => {
  if (playing && socket.connected) {
    const sent = performance.now();
    socket.volatile
      .timeout(2000)
      .emit(
        "latency",
        (err: unknown) => err || latency(Math.round(performance.now() - sent)),
      );
  }
}, 2200);
const playlist = $("#playlist") as HTMLSelectElement;

const gear = $("#headgear") as HTMLSelectElement,
  scarf = $("#scarf") as HTMLSelectElement;
hats.forEach((n) => gear.add(new Option(n)));
gear.selectedIndex = Math.min(
  hats.length - 1,
  Math.max(0, Number(localStorage.getItem("hat") || 0)),
);
scarves.forEach((n) => scarf.add(new Option(n)));
scarf.selectedIndex = Number(localStorage.getItem("scarf") || 0);
const suit = $("#suit") as HTMLSelectElement,
  pack = $("#pack") as HTMLSelectElement;
for (const [select, list] of [
  [suit, suits],
  [pack, packs],
] as const) {
  list.forEach((n) => select.add(new Option(n)));
  select.selectedIndex = Number(localStorage.getItem(select.id) || 0);
  select.onchange = dress;
}
const trail = $("#trail") as HTMLSelectElement,
  victory = $("#victory") as HTMLSelectElement;
trails.forEach((n) => trail.add(new Option(n)));
victories.forEach((n) => victory.add(new Option(n)));
trail.selectedIndex = Math.min(
  trails.length - 1,
  Number(localStorage.getItem("trail") || 0),
);
victory.selectedIndex = Math.min(
  victories.length - 1,
  Number(localStorage.getItem("victory") || 0),
);
trail.onchange = () => {
  preview("run");
  dress();
};
victory.onchange = () => {
  preview("win");
  dress();
};
let colorPick = Math.max(
  0,
  Math.min(playerColors.length - 1, Number(localStorage.getItem("color") || 0)),
);
const swatchWrap = $("#colorSwatches");
const swatchButtons = playerColors.map(([label, hex], idx) => {
  const b = document.createElement("button");
  b.type = "button";
  b.title = label;
  b.setAttribute("aria-label", label);
  if (hex < 0) {
    b.textContent = "✦";
    b.style.background = "conic-gradient(#197acc,#c52724,#e89a20,#538632,#a05ace,#197acc)";
  } else {
    b.style.background = "#" + hex.toString(16).padStart(6, "0");
  }
  b.onclick = () => {
    colorPick = idx;
    updateSwatches();
    dress();
    b.blur();
  };
  swatchWrap.append(b);
  return b;
});
function updateSwatches() {
  swatchButtons.forEach((b, idx) => b.classList.toggle("active", idx === colorPick));
}
updateSwatches();
let closet = false;
$("#tailor").onclick = () => {
  closet = !closet;
  $("#wardrobe").hidden = !closet;
  $("#tailor").textContent = closet ? "Zamknij ×" : "Garderoba";
};
$("#shuffleLook").onclick = () => {
  for (const select of [gear, suit, scarf, pack, trail, victory])
    select.selectedIndex = Math.floor(Math.random() * select.length);
  colorPick = Math.floor(Math.random() * playerColors.length);
  updateSwatches();
  dress();
};
function dress() {
  localStorage.setItem("hat", String(gear.selectedIndex));
  localStorage.setItem("scarf", String(scarf.selectedIndex));
  localStorage.setItem("color", String(colorPick));
  for (const select of [suit, pack, trail, victory]) {
    localStorage.setItem(select.id, String(select.selectedIndex));
    select.blur();
  }
  socket.emit(
    "dress",
    gear.selectedIndex,
    scarf.selectedIndex,
    suit.selectedIndex,
    pack.selectedIndex,
    trail.selectedIndex,
    victory.selectedIndex,
    colorPick,
  );
  gear.blur();
  scarf.blur();
}
gear.onchange = scarf.onchange = dress;
const nick = input("#nick"),
  code = input("#code"),
  msg = input("#msg");
nick.value = localStorage.getItem("nick") || "";
code.value = new URLSearchParams(location.search).get("room") || "";
const models = Array.from({ length: maxPlayers }, (_, id) => {
  const label = document.createElement("div");
  $("#names").append(label);
  return { ...fighter(id), label };
});
let playing = false,
  solo = false,
  paused = false,
  me = 0,
  invite = "",
  state: State = [],
  pending = false;
const keys = new Set<string>();
let pendingAim = 0;
function send(...taps: string[]) {
  if (playing && socket.connected) {
    const aim = pendingAim;
    pendingAim = 0;
    socket.emit("input", { keys: [...keys], taps, aim });
  }
}
function clear() {
  pendingAim = 0;
  if (keys.size) {
    keys.clear();
    send();
  }
}
// Periodic anti-stuck-key heartbeat & focus guard
setInterval(() => {
  if (!playing || !socket.connected) return;
  if (!document.hasFocus() || document.hidden) {
    clear();
    return;
  }
  if (keys.size > 0 || pendingAim !== 0) send();
}, 140);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) clear();
});
window.addEventListener("contextmenu", e => { if (!e.defaultPrevented) clear(); });
window.addEventListener("pointercancel", clear);
function enter(mode: string) {
  if (pending) return;
  if (!nick.value.trim()) {
    nick.focus();
    $("#error").textContent = "Wpisz swój nick.";
    return;
  }
  if (mode === "join" && code.value.trim().length !== 6) {
    code.focus();
    $("#error").textContent = "Wpisz sześć znaków kodu.";
    return;
  }
  if (!socket.connected) {
    $("#error").textContent = "Brak połączenia z serwerem.";
    return;
  }
  pending = true;
  localStorage.setItem("nick", nick.value.trim());
  socket.emit("enter", {
    mode,
    hat: gear.selectedIndex,
    color: colorPick,
    name: nick.value,
    code: code.value,
  });
}
for (const mode of ["create", "solo", "join"])
  $("#" + mode).onclick = () => enter(mode);
code.onkeydown = nick.onkeydown = (e) => {
  if (e.key === "Enter") enter(code.value ? "join" : "create");
};
socket.on("problem", (s) => {
  pending = false;
  $("#error").textContent = s;
});
socket.on("entered", (data) => {
  pending = false;
  playing = true;
  sessionStorage.setItem("wwoSeat",data.token);
  lastView=lastCouncilStep="";
  solo = data.solo;
  dress();
  playlist.replaceChildren(
    new Option("8 losowych rund (zalecane)", "8"),
    new Option("5 losowych rund", "5"),
    new Option("3 losowe rundy", "short"),
    new Option("12 losowych rund", "12"),
    new Option("Pełny mecz · " + games.length + " rund", "full"),
  );
  for (const id of games) playlist.add(new Option(rules[id][0], id));
  me = data.id;
  state = [];
  $("main").hidden = true;
  $("#hud").hidden = false;
  $("#error").textContent = "";
  $("#restart").hidden = !solo;
  $("#copy").hidden = $("#chat").hidden = solo;
  $("#score").textContent = "0";
  $("#log").replaceChildren();
  msg.value = "";
  $(".mode").textContent = solo ? "ZATOKA  /  TRENING" : data.code;
  const url = new URL(location.href);
  url.search = solo ? "" : "?room=" + data.code;
  history.replaceState(null, "", url);
  if (data.lan && ["localhost", "127.0.0.1"].includes(url.hostname)) {
    url.hostname = data.lan;
    if (url.port === "5173") url.port = "4174";
  }
  invite = url.href;
  if (document.activeElement instanceof HTMLElement)
    document.activeElement.blur();
  camera.position.set(0, 23, 24);
  camera.lookAt(0, 0, 0);
  camera.zoom = 1;
  camera.updateProjectionMatrix();
  for (const m of models) m.root.visible = false;
});
function menu() {
  stage();
  updateChronicle();
  updateCouncil(undefined, [], 0, 0);
  delete document.body.dataset.phase;
  showTwist();
  resultView.revision = -1;
  document.body.classList.remove("racing");
  match = undefined;
  privateHand = [];
  hideLiarsUi();
  closet = false;
  wardrobeEl.hidden = true;
  tailorEl.textContent = "Garderoba";
  configModal.hidden = true;
  matchEl.hidden = true;
  cardEl.hidden = true;
  councilUi.hidden = true;
  lastView = "";
  lastCouncilStep = "";
  awardsUnlocked = false;
  oldState = [];
  trailPrev.clear();
  trailFx.clear();
  clear();
  playing = paused = pending = false;
  state = [];
  $("main").hidden = false;
  $("#hud").hidden = $("aside").hidden = true;
  history.replaceState(null, "", location.pathname);
}
$("#exit").onclick = () => {
  sessionStorage.removeItem("wwoSeat");
  socket.emit("leave");
  menu();
};
socket.on("disconnect", (reason) => {
  if(reason==="io server disconnect"){socket.connect();return;}
  menu();
  $("#error").textContent = "Utracono połączenie z serwerem.";
});
socket.on("expired",()=>{
  pending=false;
  sessionStorage.removeItem("wwoSeat");
  $("#error").textContent="Miejsce w pokoju już wygasło.";
});
socket.on("replaced",()=>{
  sessionStorage.removeItem("wwoSeat");
  menu();
  $("#error").textContent="Sesja została przeniesiona do innej karty.";
});
socket.on("kicked",()=>{
  sessionStorage.removeItem("wwoSeat");
  menu();
  $("#error").textContent="Gospodarz usunął Cię z pokoju.";
});
socket.on("connect", () => {
  const key=sessionStorage.getItem("wwoSeat");
  if(key){pending=true; socket.emit("resume",key);}
  if(!$("#error").textContent?.startsWith("Gospodarz"))$("#error").textContent = key?"Wracasz do meczu…":"";
});
socket.on("connect_error", () => {
  $("#error").textContent = "Łączenie z serwerem…";
});
$("#copy").onclick = async () => {
  try {
    await navigator.clipboard.writeText(invite);
    $("#copy").textContent = "Skopiowano";
    setTimeout(() => ($("#copy").textContent = "Kopiuj link"), 1500);
  } catch {
    prompt("Skopiuj zaproszenie", invite);
  }
};
function pause(value: boolean) {
  clear();
  paused = value;
  if (paused && document.pointerLockElement) document.exitPointerLock();
  $("aside").hidden = !paused;
  $("#heading").textContent = solo ? "Pauza" : "Lobby";
  $("#desc").textContent = solo
    ? match?.phase === "play"
      ? rules[match.game][1]
      : "Trening z botami"
    : "Pozostali gracze nadal grają.";
  const roster=$("#admin");
  roster.replaceChildren();
  if(paused && !solo && state[0]?.id===me)for(const p of state.slice(1)){
    const b=document.createElement("button");
    b.textContent="Wyrzuć · "+(p.name||"Maska "+(p.id+1))+(p.bot?(match?.phase==="lobby"?" (bot)":" (bot/offline)"):"");
    b.onclick=()=>{
      if(confirm("Usunąć gracza "+p.name+" z pokoju?")){
        socket.emit("kick",p.id);b.remove();
      }
    };
    roster.append(b);
  }
  if (solo) socket.emit("pause", paused);
}
$("#pause").onclick = () => pause(!paused);
$("#resume").onclick = () => pause(false);
$("#restart").onclick = () => {
  socket.emit("restart");
  pause(false);
};
window.onblur = () => {
  clear();
  if (playing && solo) pause(true);
};
msg.onfocus = clear;
msg.onkeydown = (e) => {
  e.stopPropagation();
  if (e.key === "Enter") {
    if (msg.value.trim()) socket.emit("chat", msg.value);
    msg.value = "";
    msg.blur();
  }
  if (e.key === "Escape") msg.blur();
};
socket.on("chat", (s) => {
  const line = document.createElement("div");
  line.textContent = s;
  const log = $("#log");
  log.append(line);
  if (log.childElementCount > 4) log.firstElementChild!.remove();
  setTimeout(() => line.remove(), 12000);
});
window.onkeydown = (e) => {
  if (!playing || e.repeat || archiveOpen()) return;
  if (e.code === "Escape") {
    pause(!paused);
    return;
  }
  if (
    paused ||
    !configModal.hidden ||
    e.target instanceof HTMLSelectElement ||
    e.target instanceof HTMLInputElement
  )
    return;
  if ((e.code === "Space" || e.code === "Enter") &&
      e.target instanceof HTMLButtonElement && e.target.closest(".result-tabs, .decree-vote")) return;
  if (e.code === "Space" && !$("#card").hidden) {
    e.preventDefault();
    document.querySelector<HTMLButtonElement>("#ready")?.click();
    return;
  }
  if (
    match?.phase === "council" &&
    match.council?.step === "pick" &&
    match.council.pickerId === me &&
    (e.code === "Digit1" || e.code === "Digit2" || e.code === "Digit3")
  ) {
    const idx = Number(e.code.slice(5)) - 1;
    const chosen = match.council.options[idx];
    if (chosen) {
      e.preventDefault();
      socket.emit("pick", chosen);
    }
    return;
  }
  if (e.code === "Enter" && !solo) {
    e.preventDefault();
    msg.focus();
    return;
  }
  if (e.code === "KeyR" && solo) socket.emit("restart");
  if (
    !/^(Key[WASDFQE]|Arrow(Left|Right|Up|Down)|Space|Shift(Left|Right))$/.test(
      e.code,
    )
  )
    return;
  e.preventDefault();
  keys.add(e.code);
  send(e.code);
};
window.onkeyup = (e) => {
  if (e.key === "Alt" || e.key === "Meta") {
    clear();
    return;
  }
  if (keys.delete(e.code)) send();
};
const isShooter = () =>
  match?.phase === "play" &&
  (match.game === "echo_hunt" || match.game === "fireflies" || match.game === "depot" ||
    match.game === "sniper" ||
    match.game === "team_paint" ||
    match.game === "duel");
renderer.domElement.onpointerleave = () => highlightCard(-1);
renderer.domElement.oncontextmenu = e => {
  if (match?.game === "echo_hunt" && match.phase === "play") e.preventDefault();
};
renderer.domElement.onpointerdown = (e) => {
  if (playing && !paused && e.button === 2 && match?.phase === "play" && match.game === "echo_hunt") {
    e.preventDefault();
    send("KeyG");
    return;
  }
  if (!playing || paused || e.button !== 0 || !configModal.hidden || closet) return;
  if(match?.phase==="council"){
    const c=match.council;
    if(c?.step==="pick" && c.pickerId===me){
      const game=c.options[cardAt(e.clientX,e.clientY)];
      if(game)socket.emit("pick",game);
    }
    return;
  }
  if (isShooter() && document.pointerLockElement !== renderer.domElement) {
    try {
      renderer.domElement.requestPointerLock?.()?.catch(() => {});
    } catch {}
  }
  keys.add("KeyF");
  send("KeyF");
};
window.addEventListener("pointerup", (e) => {
  if (e.button === 0 && keys.delete("KeyF")) send();
});
let lastMouseX: number | null = null;
document.addEventListener("pointerlockchange", () => { lastMouseX = null; });
let lastCardHover = -1;
renderer.domElement.addEventListener("pointermove", (e) => {
  if(match?.council?.step==="pick" && match.council.pickerId===me){
    const i=cardAt(e.clientX,e.clientY);
    if (i !== lastCardHover) {
      lastCardHover = i;
      if (i >= 0) sfx("card_hover", 0.94 + i * 0.06);
    }
    highlightCard(i);
    renderer.domElement.style.cursor=i>=0?"pointer":"";
  } else {
    lastCardHover = -1;
  }
  if (!playing || paused || !isShooter()) {
    lastMouseX = null;
    return;
  }
  const dx =
    document.pointerLockElement === renderer.domElement
      ? e.movementX
      : lastMouseX !== null
        ? e.clientX - lastMouseX
        : 0;
  lastMouseX = e.clientX;
  if ((match?.game === "fireflies" || match?.game === "echo_hunt") && (dx || e.movementY)) {
    socket.emit("input", {keys:[...keys], taps:[], aim:dx*.0023, pitch:-e.movementY*.0023});
    return;
  }
  if (Math.abs(dx) > 0 && Math.abs(dx) < 180) {
    pendingAim += dx * 0.0042;
    send();
  }
});
const trailFx = trailSystem(scene, 900),
  trailPrev = new Map<number, T.Vector3>(),
  qualitySelect = $("#quality") as HTMLSelectElement;
const SPARK_CAP = 72;
const sparkMesh = new T.InstancedMesh(
  new T.OctahedronGeometry(1, 0),
  new T.MeshBasicMaterial({ color: 0xffffff }),
  SPARK_CAP,
);
sparkMesh.castShadow = false;
sparkMesh.frustumCulled = false;
sparkMesh.count = 0;
scene.add(sparkMesh);
const sparkDummy = new T.Object3D();
const sparkCol = new T.Color();
const sparks = Array.from({ length: SPARK_CAP }, () => ({
  p: new T.Vector3(),
  v: new T.Vector3(),
  c: 0xffffff,
  life: 0,
}));
let index = 0;
function burst(pos: { x: number; y: number; z: number }, c: number) {
  for (let i = 0; i < 14; i++) {
    const a = sparks[index++ % SPARK_CAP];
    a.p.set(pos.x, pos.y, pos.z);
    a.c = i % 2 ? c : 0xffffff;
    a.v.set(
      Math.random() * 9 - 4.5,
      Math.random() * 6,
      Math.random() * 9 - 4.5,
    );
    a.life = 0.38;
  }
}

const tokens = models.map((m) => {
  const dot = document.createElement("span");
  dot.style.background = "#" + m.color.toString(16).padStart(6, "0");
  $("#progress").append(dot);
  return dot;
});
let match: Match | undefined,
  lastView = "";
const startButton = $("#start") as HTMLButtonElement;
const challengeBtn = $("#challengeBtn") as HTMLButtonElement;
const councilUi = $("#councilUi");
const twistBanner = document.createElement("div");
twistBanner.id = "twist-banner";
twistBanner.hidden = true;
const eclipse = document.createElement("div");
eclipse.id = "eclipse";
document.body.append(eclipse, twistBanner);
function showTwist(m?: Match) {
  const twist = m?.phase === "play" ? m.twist : undefined;
  const effect = twist?.phase === "active" ? twist.id : "";
  if (document.body.dataset.twist !== effect) document.body.dataset.twist = effect;
  if (!twist) {
    if (!twistBanner.hidden) twistBanner.hidden = true;
    return;
  }
  const { icon, title, desc } = twistInfo[twist.id];
  const seconds = Math.ceil(twist.left);
  const text = twist.phase === "warn"
    ? `⚠️ ZA CHWILĘ: ${icon} ${title} (${seconds}s)`
    : `${icon} ${title} · ${seconds}s — ${desc}`;
  if (twistBanner.textContent !== text) twistBanner.textContent = text;
  twistBanner.hidden = false;
}
const configBtn = $("#configBtn") as HTMLButtonElement;
const botBar = $("#botBar");
const addBotBtn = $("#addBot") as HTMLButtonElement;
const remBotBtn = $("#remBot") as HTMLButtonElement;
const botCountEl = $("#botCount");
addBotBtn.onclick = () => {
  sfx("click");
  socket.emit("bot", "add");
};
remBotBtn.onclick = () => {
  sfx("click");
  socket.emit("bot", "remove");
};
const configModal = $("#configModal");
const roundCountInput = $("#roundCount") as HTMLInputElement;
const gameGrid = $("#gameGrid");
const configSummary = $("#configSummary");
const pickedGames = new Set<string>();
let activeCategory = "all";
let useCustomConfig = false;

function gameCategory(id: string) {
  if (id === "echo_hunt" || isFpp(id)) return "fpp";
  if (isTeamGame(id)) return "team";
  if (
    isChaos(id) || isGrand(id) || isParty(id) || isAction(id) || isTactics(id) ||
    id === "death_chairs" || id === "liars_court"
  )
    return "chaos";
  return "classic";
}
{
  const counts: Record<string, number> = { all: games.length, classic: 0, chaos: 0, fpp: 0, team: 0 };
  for (const id of games) counts[gameCategory(id)]++;
  roundCountInput.max = String(games.length);
  const allPreset = document.querySelector<HTMLButtonElement>(".cfg-presets button:last-child");
  if (allPreset) {
    allPreset.dataset.r = String(games.length);
    allPreset.textContent = `Wszystkie (${games.length})`;
  }
  const labels: Record<string, string> = {
    all: "Wszystkie",
    classic: "Klasyczne",
    chaos: "PvP / Eliminacja",
    fpp: "FPP",
    team: "Drużynowe",
  };
  document.querySelectorAll<HTMLButtonElement>(".cfg-filters button").forEach((b) => {
    const cat = b.dataset.cat || "all";
    if (labels[cat]) b.textContent = `${labels[cat]} (${counts[cat] ?? 0})`;
  });
}
function updateConfigSummary() {
  const r = Math.max(1, Math.min(games.length, Number(roundCountInput.value) || 3));
  configSummary.textContent = pickedGames.size
    ? `Wybrano ${pickedGames.size} gier · ${r} rund`
    : `Losowe ze wszystkich · ${r} rund`;
  configBtn.textContent = useCustomConfig
    ? `⚙ ${r} rund (${pickedGames.size || "los."})`
    : "⚙ Konfiguruj";
}
function renderGameGrid() {
  gameGrid.replaceChildren();
  for (const id of games) {
    const cat = gameCategory(id);
    if (activeCategory !== "all" && cat !== activeCategory) continue;
    const item = document.createElement("label");
    item.className = `cfg-item cat-${cat}${pickedGames.has(id) ? " picked" : ""}`;
    const top = document.createElement("div");
    top.className = "cfg-item-top";
    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.checked = pickedGames.has(id);
    cb.onchange = () => {
      if (cb.checked) pickedGames.add(id);
      else pickedGames.delete(id);
      item.classList.toggle("picked", cb.checked);
      useCustomConfig = true;
      updateConfigSummary();
    };
    const titleSpan = document.createElement("span");
    titleSpan.textContent = rules[id][0];
    const tag = document.createElement("span");
    tag.className = "cfg-badge";
    tag.textContent = isBossGame(id)
      ? "1 vs RESZTA"
      : cat === "team"
        ? "DRUŻYNOWA"
        : cat === "chaos"
          ? "PVP"
          : cat === "fpp" ? "FPP" : "KLASYCZNA";
    top.append(cb, titleSpan, tag);
    const desc = document.createElement("div");
    desc.className = "cfg-item-desc";
    desc.textContent = rules[id][1];
    item.append(top, desc);
    gameGrid.append(item);
  }
  updateConfigSummary();
}
configBtn.onclick = () => {
  configModal.hidden = !configModal.hidden;
  if (!configModal.hidden) renderGameGrid();
};
$("#configClose").onclick = $("#configDone").onclick = () => {
  useCustomConfig = true;
  updateConfigSummary();
  configModal.hidden = true;
};
$("#configStart").onclick = () => {
  useCustomConfig = true;
  updateConfigSummary();
  configModal.hidden = true;
  startButton.click();
};
$("#roundDec").onclick = () => {
  roundCountInput.value = String(
    Math.max(1, (Number(roundCountInput.value) || 8) - 1),
  );
  useCustomConfig = true;
  updateConfigSummary();
};
$("#roundInc").onclick = () => {
  roundCountInput.value = String(
    Math.min(games.length, (Number(roundCountInput.value) || 8) + 1),
  );
  useCustomConfig = true;
  updateConfigSummary();
};
roundCountInput.oninput = () => {
  useCustomConfig = true;
  updateConfigSummary();
};
document.querySelectorAll<HTMLButtonElement>(".cfg-presets button").forEach((b) => {
  b.onclick = () => {
    roundCountInput.value = b.dataset.r || "8";
    useCustomConfig = true;
    updateConfigSummary();
  };
});
document.querySelectorAll<HTMLButtonElement>(".cfg-filters button").forEach((b) => {
  b.onclick = () => {
    activeCategory = b.dataset.cat || "all";
    document
      .querySelectorAll(".cfg-filters button")
      .forEach((x) => x.classList.toggle("active", x === b));
    renderGameGrid();
  };
});
$("#cfgSelectAll").onclick = () => {
  for (const id of games) {
    if (activeCategory === "all" || gameCategory(id) === activeCategory)
      pickedGames.add(id);
  }
  useCustomConfig = true;
  renderGameGrid();
};
$("#cfgClear").onclick = () => {
  pickedGames.clear();
  useCustomConfig = true;
  renderGameGrid();
};
playlist.onchange = () => {
  useCustomConfig = false;
  updateConfigSummary();
};
startButton.onclick = () => {
  startButton.blur();
  configModal.hidden = true;
  if (useCustomConfig) {
    const rounds = Math.max(
      1,
      Math.min(games.length, Number(roundCountInput.value) || 8),
    );
    socket.emit("match", "start", { rounds, games: [...pickedGames] });
  } else if (/^\d+$/.test(playlist.value)) {
    socket.emit("match", "start", { rounds: Number(playlist.value), games: [] });
  } else {
    socket.emit("match", "start", playlist.value);
  }
};
challengeBtn.onclick = () => {
  challengeBtn.blur();
  configModal.hidden = true;
  socket.emit("match", "start", "challenge");
};
$("#back").onclick = () => socket.emit("match", "lobby");

const badges = models.map((model, id) => {
  const badge = document.createElement("div");
  badge.style.setProperty(
    "--team",
    "#" + resolveColor(id, 0).toString(16).padStart(6, "0"),
  );
  badge.innerHTML = "<i><u></u></i><small></small><output></output>";
  $("#roster").append(badge);
  return {
    el: badge,
    caption: badge.querySelector("small")!,
    output: badge.querySelector("output")!,
    color: -1,
  };
});
const clockEl = $("#clock"),
  clockText = clockEl.firstElementChild!,
  detailsEl = $("#details"),
  tailorEl = $("#tailor"),
  hubInfoEl = $("#hubInfo"),
  wardrobeEl = $("#wardrobe"),
  cardEl = $("#card"),
  footerEl = $("footer"),
  matchEl = $("#match"),
  statEl = $("#stat"),
  copyEl = $("#copy"),
  actionsEl = $("#actions"),
  backEl = $("#back"),
  timerEl = $("#timer"),
  progressEl = $("#progress");
function syncPlayerColor(id: number, hex: number) {
  const b = badges[id];
  if (b && b.color !== hex) {
    b.color = hex;
    const css = "#" + hex.toString(16).padStart(6, "0");
    b.el.style.setProperty("--team", css);
    tokens[id].style.background = css;
    eventColors[id] = hex;
  }
}
function placeLabel(el: HTMLElement, ndcX: number, ndcY: number) {
  const px = Math.round((1 + ndcX) * 0.5 * innerWidth);
  const py = Math.round((1 - ndcY) * 0.5 * innerHeight);
  const key = px + "," + py;
  if (el.dataset.xy !== key) {
    el.dataset.xy = key;
    el.style.transform = `translate3d(${px}px,${py}px,0) translate(-50%,-100%)`;
  }
}
function eventScore(p: State[number], m: Match) {
  const s = p.sim!;
  if (m.game === "death_chairs") return p.out ? "×" : s.progress > 0 ? "✓" : "♫";
  if (m.game === "liars_court") return p.out ? "×" : s.hp + "♥ · " + s.points + "♠";
  if (isTeamGame(m.game)) {
    if (m.game === "boss_prophunt") return p.team === 2 ? s.hp + " ⚡" : p.out ? "×" : "✓";
    if(m.game==="boss_sniper")return p.team===2?s.points+" ×":Math.max(0,s.hp)+"♥";
    if (m.game === "boss_titan" || m.game === "boss_dragon")
      return `${Math.max(0, s.hp)}♥`;
    if (m.game === "team_paint")
      return `${m.shared.tiles[159 + p.team] ?? 0}`;
    if (m.game === "team_bomb")
      return `${m.shared.tiles[31 + p.team] ?? 0}`;
    return `${Math.round(m.shared.tiles[p.team - 1] ?? 0)}`;
  }
  if (isTactics(m.game)) {
    if (m.game === "bounty_hunt") return s.points + " · " + s.hp + "♥";
    if (m.game === "roulette_gun") return p.out ? "💥" : s.points + " pkt";
    if (m.game === "defuse") return p.out ? "💥" : s.charge.toFixed(1) + "s";
    if (m.game === "auction") return s.points + " pkt · " + s.origin + "🪙";
  }
  if (isAction(m.game)) {
    if (m.game === "derby") return s.hp + "♥ · " + s.points + " ×";
    if (m.game === "sky_drop") return s.points + " · " + s.hp + "♥";
    if (m.game === "train_heist") return s.points + " zł · " + s.hp + "♥";
    return s.hp + "♥";
  }
  if (isParty(m.game)) {
    if(m.game==="smuggle")return s.points+" pkt";
    if(m.game==="corsairs")return s.hp+"♥";
    if (m.game === "boulder")
      return p.finishTime
        ? p.finishTime.toFixed(1) + " s"
        : Math.max(0, Math.floor(-p.z)) + " m";
    if (m.game === "fishing") return s.points + " pkt";
    if (m.game === "keyboard") return s.points + " słów";
    if (m.game === "captain_says") return p.out ? "×" : s.points + " ✓";
    if (m.game === "blind_maze")
      return p.finishTime
        ? p.finishTime.toFixed(1) + " s"
        : Math.max(0, Math.round(18 - p.z)) + " m";
    if (m.game === "dalgona")
      return p.finishTime
        ? p.finishTime.toFixed(1) + " s"
        : p.out
          ? "💥"
          : Math.min(100, Math.round(s.progress)) + "%";
    if (m.game === "glass_bridge") {
      const pair = Math.max(0, Math.min(10, Math.floor((-p.z - 1.8) / 4.8) + 1));
      return p.finishTime ? p.finishTime.toFixed(1) + " s" : p.out ? "💥" : pair + "/10";
    }
    if(m.game==="roulette")return s.hp+"♥";
    if (m.game === "seesaw") return p.out ? "×" : "✓";
    if (m.game === "spotlight") return s.points + " 🔑";
    return s.points + " · " + Math.max(0, s.hp) + "♥";
  }
  if(m.game==="supper")return String(s.points);
  if (isFpp(m.game)) return String(s.points);
  if (isGrand(m.game)) {
    if (m.game === "hotfloor" || m.game === "iceberg")
      return p.finishTime
        ? p.finishTime.toFixed(1) + " s"
        : Math.max(0, Math.floor(-p.z)) + " m";
    if (m.game === "king") return Math.round(s.charge * 10 + s.points) + " ↑";
    if(m.game==="magnet")return s.hp+"♥";
    if (m.game === "bumper") return p.out ? "×" : "✓";
    return s.points + " · " + Math.max(0, s.hp) + "♥";
  }
  if (isChaos(m.game)) {
    if (m.game === "sumo") return Math.round(s.charge * 100) + "%";
    if (m.game === "grapple")
      return p.finishTime
        ? p.finishTime.toFixed(1) + " s"
        : Math.max(0, Math.floor(-p.z)) + " m";
    if (m.game === "crown") return s.points + (s.progress ? " ♛" : " pkt");
    if (m.game === "hex" || m.game === "tron") return p.out ? "×" : "✓";
    return s.points + " · " + Math.max(0, s.hp) + "♥";
  }
  if (isFest(m.game))
    return (
      s.points +
      (["shield", "ski"].includes(m.game)
        ? " · " + Math.max(0, s.hp) + "♥"
        : " pkt")
    );
  switch (m.game) {
    case "traffic":
      return s.points + " ×";
    case "rally":
      return p.finishTime
        ? p.finishTime.toFixed(1) + " s"
        : Math.max(0, Math.floor(-p.z)) + " m";
    case "deep":
      return Math.floor(p.x) + "m · " + s.hp + "♥";
    case "climb":
      return s.points + " ↑";
    case "depot":
      return s.points + " · " + Math.max(0, s.hp) + "♥";
    case "stack":
      return s.levels.length + " ▤";
    default:
      return s.points + " pkt";
  }
}
function scoreboard(m: Match) {
  if (document.body.dataset.phase !== m.phase)
    document.body.dataset.phase = m.phase;
  if (m.phase !== "play") return;
  document.body.classList.toggle("shrinking", m.shrinking);
  document.body.classList.toggle("large-room", state.length >= 9);
  const bomb = m.game === "beach" && m.phase === "play";
  const duration = bomb
    ? fuseTime(state.filter((p) => !p.out).length)
    : m.game === "echo_hunt" ? (m.elapsed >= 90 ? 15 : 90) : seconds[m.game];
  const remaining = bomb ? m.fuse : m.left;
  clockEl.style.setProperty(
    "--time",
    String((remaining / duration) * 360) + "deg",
  );
  clockEl.classList.toggle("urgent", remaining <= 5);
  const remStr = String(remaining);
  if (clockText.textContent !== remStr) clockText.textContent = remStr;
  for (const [id, badge] of badges.entries()) {
    const p = state.find((p) => p.id === id);
    badge.el.hidden = !p || p.spectator;
    if (!p) continue;
    syncPlayerColor(id, resolveColor(id, p.color ?? 0));
    const cls = [
      id === me ? "local" : "",
      p.out ? "out" : "",
      id === m.holder ? "lit" : "",
      p.team === 1 ? "team1" : p.team === 2 ? "team2" : "",
    ].join(" ");
    if (badge.el.className !== cls) badge.el.className = cls;
    if (badge.caption.textContent !== p.name) badge.caption.textContent = p.name;
    const output = badge.output;
    const value = m.game === "echo_hunt" ? (p.out ? "×" : "◆") : p.sim
      ? eventScore(p, m)
      : m.game === "castle"
        ? p.out ? "×" : Math.max(0, 3 - p.metric) + "♥"
        : m.game === "mill"
          ? "⚙" + -p.metric
          : m.game === "lava"
            ? p.finishTime
              ? p.finishTime.toFixed(1) + "s"
              : Math.floor(p.x) + "m"
            : m.game === "beach"
              ? p.out
                ? "×"
                : p.id === m.holder
                  ? m.fuse + " s"
                  : "✓"
              : m.game === "pulse"
                ? "♥ " + Math.max(0, 3 - p.metric)
                : m.game === "beacon"
                  ? Math.max(0, Math.ceil(100 - 12.5 * p.metric)) + "%"
                  : m.game === "vault"
                    ? p.out
                      ? "×"
                      : (3-p.metric)+"♥"
                    : p.out
                      ? "×"
                      : m.silent ? "—" : String(p.score);
    if (output.textContent !== value) output.textContent = value;
  }
}
let podiumTime = 0;
function ranking(final: boolean) {
  return state.filter(p=>final||!p.spectator).sort((a, b) =>
    final ? b.score - a.score : b.gain - a.gain,
  );
}
let lastCouncilStep = "",
  lastCouncilTick = -1,
  councilDrawLocked = false;
function esc(s: string) {
  return s.replace(/[&<>"']/g, (ch) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]!,
  );
}
function catBadge(id: string) {
  const cat = gameCategory(id);
  return {
    cat,
    label: isBossGame(id)
      ? "1 vs RESZTA"
      : cat === "team"
        ? "DRUŻYNOWA"
        : cat === "chaos"
          ? "PVP"
          : cat === "fpp" ? "FPP" : "KLASYCZNA",
  };
}
function playerName(id: number) {
  return state.find(p => p.id === id)?.name ?? "—";
}
function markVotes(m: Match, choice: number | undefined = m.decreeVotes?.[me]) {
  const votes = Object.values(m.decreeVotes ?? {});
  if (choice === undefined) {
    const pending = councilUi.querySelector<HTMLButtonElement>(".decree-vote button[aria-pressed=true]");
    if (pending) choice = Number(pending.value);
  }
  councilUi.querySelectorAll<HTMLButtonElement>(".decree-vote button").forEach((button, idx) => {
    const count = votes.filter(v => v === idx).length;
    const label = button.querySelector("small")!;
    const text = (choice === idx ? "✓ Twój wybór · " : "") + "Głosy: " + count;
    if (label.textContent !== text) label.textContent = text;
    if (button.disabled !== (choice !== undefined)) button.disabled = choice !== undefined;
    if (button.getAttribute("aria-pressed") !== String(choice === idx))
      button.setAttribute("aria-pressed", String(choice === idx));
  });
  const timer = councilUi.querySelector(".cn-pick-time");
  if (timer && m.council) timer.textContent = Math.ceil(Math.max(0, m.council.duration - m.council.timer)) + " s";
}
function renderCouncilUi(m: Match) {
  const c = m.council;
  if (m.phase !== "council" || !c) {
    councilUi.hidden = true;
    lastCouncilStep = "";
    return;
  }
  councilUi.hidden = false;
  if(c.step!=="pick")renderer.domElement.style.cursor="";
  const stepKey = `${m.revision}/${c.step}/${c.roundNext}/${c.pickerId}/${c.chosen}/${state.length}/${m.bets?.[me]??""}/${m.targetLocked}`;
  const isMePicker = c.pickerId === me;

  // Live lightweight updates without rebuilding DOM every packet
  if (stepKey === lastCouncilStep) {
    if (c.step === "decree") markVotes(m);
    else if (c.step === "draw") {
      const box = councilUi.querySelector<HTMLElement>(".cn-roulette");
      const nameEl = councilUi.querySelector<HTMLElement>(".cn-rname");
      const catEl = councilUi.querySelector<HTMLElement>(".cn-rcat");
      const locked = c.timer >= 2.35;
      if (locked) {
        if (!councilDrawLocked) {
          councilDrawLocked = true;
          const picked = (c.chosen || c.options[0]) as keyof typeof rules;
          if (nameEl) nameEl.textContent = rules[picked]?.[0] ?? "";
          if (catEl) catEl.textContent = catBadge(picked).label + "  •  WYLOSOWANO!";
          box?.classList.add("locked");
          tone(440, 880, 0.42, 0.11);
          setTimeout(() => tone(660, 990, 0.35, 0.08), 110);
        }
      } else {
        // Decelerating roulette index
        const prog = c.timer / 2.35;
        const idx = Math.floor(prog * prog * 4 + c.timer * (11 - prog * 6));
        if (idx !== lastCouncilTick && c.options.length) {
          lastCouncilTick = idx;
          const g = c.options[idx % c.options.length];
          if (nameEl) nameEl.textContent = rules[g]?.[0] ?? "";
          if (catEl) catEl.textContent = catBadge(g).label;
          tone(280 + (idx % 6) * 32, 320 + (idx % 6) * 32, 0.05, 0.04);
        }
      }
    } else if(c.step==="vote"||c.step==="bet"||c.step==="glove"||c.step==="betray"){
      const timer=councilUi.querySelector(".cn-pick-time");
      if(timer)timer.textContent=Math.ceil(Math.max(0,c.duration-c.timer))+" s";
      const progress=councilUi.querySelector(".bet-progress");
      if(progress)progress.textContent=Object.keys(m.bets??{}).length+" / "+state.length+(c.step==="vote"?" głosów":" typów");
    } else if (c.step === "pick") {
      const timeEl = councilUi.querySelector<HTMLElement>(".cn-pick-time");
      if (timeEl) {
        const rem = Math.max(0, Math.ceil(c.duration - c.timer));
        timeEl.textContent = rem + " s";
      }
      const pickerObj = state.find((p) => p.id === c.pickerId);
      if (pickerObj?.bot) {
        const hi = Math.floor(c.timer * 3.8) % Math.max(1, c.options.length);
        councilUi.querySelectorAll(".cn-card").forEach((el, idx) => {
          el.classList.toggle("bot-think", idx === hi);
        });
      }
    }
    return;
  }

  lastCouncilStep = stepKey;
  lastCouncilTick = -1;
  councilDrawLocked = false;
  councilUi.replaceChildren();

  // Sound cues on step entry
  if (c.step === "intro") councilCue("intro");
  else if (c.step === "milestone")
    councilCue(
      c.announcement === "silence"
        ? "silence"
        : c.announcement === "quad"
          ? "triple" // Existing finale fanfare in director.ts
          : "double",
    );
  else if (c.step === "focus") councilCue("focus");
  else if (c.step === "pick") councilCue("pick");
  else if (c.step === "reveal") {
    councilCue("reveal");
    if (m.special === "mask") setTimeout(() => councilCue("mask"), 260);
  } else if (c.step === "betray") councilCue("betray");
  else if (c.step === "vote") councilCue("court");
  else if (c.step === "glove") councilCue("glove");
  else if (c.step === "bet") councilCue("bet");
  else if (c.step === "bracket") councilCue("glove");
  else if (c.step === "decree") councilCue("court");

  if(m.ceremony){
    const f=m.ceremony;
    const cap=document.createElement("div");
    cap.className="ceremony "+f.kind;
    const names=(ids:number[])=>state.filter(p=>ids.includes(p.id)).map(p=>esc(p.name)).join("  ·  ");
    if(f.kind==="dark")cap.innerHTML="<small>XXV  /  XXV</small><strong>Ostatni płomień</strong>";
    if(f.kind==="place")cap.innerHTML=`<small>${f.rank}. MIEJSCE</small><strong>${esc(c.pickerName)}</strong><span>${f.points} pkt</span>`;
    if(f.kind==="duel")cap.innerHTML=`<small>KTO ZDOBĘDZIE KORONĘ?</small><strong>${names(f.remaining)}</strong>`;
    if(f.kind==="crown"){
      cap.innerHTML=`<small>${f.champions.length>1?"MISTRZOWIE":"MISTRZ"} WYZWANIA</small><strong>${names(f.champions)}</strong><span>${f.points} pkt</span>`;
      for(const id of f.champions){
        const seat=seatPosition(state.findIndex(p=>p.id===id),state.length);
        burst({x:seat.x,y:2.2,z:seat.z},0xffd85a);
      }
    }
    councilUi.append(cap);
    return;
  }
  // Top status pill
  const top = document.createElement("div");
  top.className = "cn-top";
  const multCls = c.multiplier >= 3 ? "x3" : c.multiplier === 2 ? "x2" : "";
  const multTxt = m.special==="glove"?"⚔ PULA 100 PKT":
    c.multiplier >= 3
      ? "🔥 FINAŁ · PUNKTY ×4"
      : c.multiplier === 2
        ? "⚡ PUNKTY ×2"
        : "PUNKTY ×1";
  top.innerHTML = `<span>🕯 TRYB WYZWANIE &nbsp;·&nbsp; RUNDA ${c.roundNext} / ${m.total}</span><span class="cn-mult ${multCls}">${multTxt}</span>`;
  if(m.silent)top.insertAdjacentHTML("beforeend",'<span class="silence">✧ CISZA</span>');
  councilUi.append(top);
  if (c.step === "bracket" && m.tournament) {
    const { matches, current, done } = m.tournament;
    const bracket = document.createElement("div");
    bracket.className = "tourney";
    for (const stage of new Set(matches.map(game => game.stageLabel))) {
      const column = document.createElement("div");
      column.innerHTML = `<h3>${stage}</h3>`;
      for (const game of matches.filter(g => g.stageLabel === stage)) {
        const slot = (id: number, from?: number) => {
          if (id < 0) return `<span class="pending">Zwycięzca #${(from ?? 0) + 1}</span>`;
          const won = game.winner === id;
          return `<span class="${won ? "won" : game.loser === id ? "lost" : ""}">${won ? "✓ " : ""}${esc(playerName(id))}</span>`;
        };
        const box = document.createElement("div");
        box.className = "pairing" + (!done && matches[current] === game ? " upcoming" : "");
        box.innerHTML = `<small>#${game.id + 1} · ${esc(rules[game.game][0])}</small>
          ${slot(game.a, game.fromA)}<em>vs</em>${slot(game.b, game.fromB)}`;
        column.append(box);
      }
      bracket.append(column);
    }
    councilUi.append(bracket);
    return;
  }
  if (c.step === "decree") {
    const panel = document.createElement("div");
    panel.className = "decree-vote";
    panel.innerHTML = '<h3>Wybierz dekret rundy · <span class="cn-pick-time"></span></h3>';
    m.decreeOptions?.forEach((id, idx) => {
      const info = decreeInfo[id];
      const button = document.createElement("button");
      button.value = String(idx);
      button.innerHTML = `<strong>${info.icon} ${info.title}</strong><span>${info.desc}</span><small></small>`;
      button.onclick = () => {
        socket.emit("decree", idx, m.revision);
        markVotes(m, idx);
      };
      panel.append(button);
    });
    councilUi.append(panel);
    markVotes(m);
    return;
  }
  if(c.step==="glove"||c.step==="betray"){
    const glove=c.step==="glove";
    const who=state.find(p=>p.id===m.actor);
    const panel=document.createElement("div");panel.className="bet-panel "+c.step;
    const active=m.actor===me&&!m.targetLocked;
    const prompt=active?(glove?"Wybierz przeciwnika":"Wskaż cel zdrady"):m.targetLocked?"Cel wybrany":esc(who?.name??"Gracz")+" wybiera rywala";
    panel.innerHTML=`<small>${glove?"⚔ Rzucenie rękawicy":"◆ Zdrada · "+(c.chosen?esc(rules[c.chosen][0]):"")}</small><h2>${prompt}</h2><p>${glove?"Wyzwany wybierze grę. Tylko ta dwójka walczy o 100 pkt. Remis daje po 50.":"Jeśli "+esc(who?.name??"gracz")+" zajmie wyższe miejsce, przejmie punkty celu z tej gry. Remis chroni przed stratą."}</p>`;
    if(active){
      const list=document.createElement("div");list.className="bet-list";
      for(const p of state.filter(p=>p.id!==me)){
        const b=document.createElement("button");b.type="button";
        b.style.setProperty("--chip","#"+resolveColor(p.id,p.color??0).toString(16).padStart(6,"0"));
        b.innerHTML="<i></i>"+esc(p.name);
        b.onclick=()=>socket.emit("target",p.id,m.revision);
        list.append(b);
      }
      panel.append(list);
    }
    panel.insertAdjacentHTML("beforeend",`<div class="bet-status"><span>Po czasie wybiera los</span><span class="cn-pick-time">${Math.ceil(c.duration-c.timer)} s</span></div>`);
    councilUi.append(panel);return;
  }
  if((c.step==="vote"||c.step==="bet")&&c.chosen){
    const vote=c.step==="vote";
    const panel=document.createElement("div");
    panel.className="bet-panel";
    const target=m.bets?.[me];
    const chosen=state.find(p=>p.id===target);
    panel.innerHTML=`<small>RUNDA ${c.roundNext}  /  ${esc(rules[c.chosen][0])}</small>
       <h2>${chosen?"Twój typ · "+esc(chosen.name):"Kto wygra tę rundę?"}</h2>
       <p>+${m.betReward} pkt za trafienie • Bez straty za pomyłkę • Remis na pierwszym miejscu też wygrywa</p>`;
    if(vote)panel.innerHTML="<small>SĄD OSTATECZNY · "+esc(rules[c.chosen][0])+"</small><h2>"+(chosen?"Twój głos · "+esc(chosen.name):"Kogo stawiasz przed sądem?")+"</h2><p>Oskarżony musi wygrać lub straci do 25 pkt z tej rundy. Przy remisie głosów decyduje los.</p>";
    const list=document.createElement("div");list.className="bet-list";
    state.forEach(p=>{
      if(vote&&p.id===me)return;
      const b=document.createElement("button");
      b.type="button";b.disabled=!!chosen;
      b.classList.toggle("selected",p.id===target);
      b.style.setProperty("--chip","#"+resolveColor(p.id,p.color??0).toString(16).padStart(6,"0"));
      b.innerHTML="<i></i>"+esc(p.name)+(p.id===me?" · Ty":"")+(p.id===target?" ✓":"");
      b.onclick=()=>socket.emit("bet",p.id,m.revision);
      list.append(b);
    });
    panel.append(list);
    panel.insertAdjacentHTML("beforeend",`<div class="bet-status"><span class="bet-progress">${Object.keys(m.bets??{}).length} / ${state.length} ${vote?"głosów":"typów"}</span><span class="cn-pick-time">${Math.ceil(c.duration-c.timer)} s</span></div>`);
    councilUi.append(panel);
    return;
  }

  if (c.step === "milestone") {
    const banner = document.createElement("div");
    banner.className = "cn-banner" + (c.announcement === "quad" ? " quad" : "");
    if(c.announcement==="silence"){
      banner.classList.add("quiet");
      banner.innerHTML="<small>RUNDA 21  /  25</small><h2>Cisza</h2><p>Od teraz widzisz tylko wyniki rund. Klasyfikację poznamy podczas wielkiego finału.</p>";
    }else if (c.announcement === "quad") {
      banner.classList.add("eclipse-note");
      banner.innerHTML = `<small>XXV · FINAŁOWY TURNIEJ 1v1</small><h2>PUNKTY ×4</h2><p>Wygrywasz pojedynek i przechodzisz dalej. O punktach decyduje miejsce w turnieju.</p>`;
    } else {
      banner.innerHTML = `<small>⚡ ZA NAMI 10 GIER ⚡</small><h2>PUNKTY ×2!</h2><p>Od teraz do 24. rundy gry dają podwójne punkty. Pojedynek ma stałą stawkę.</p>`;
    }
    councilUi.append(banner);
    councilUi.append(document.createElement("div"));
    return;
  }

  const bottom = document.createElement("div");
  bottom.className = "cn-bottom";
  if (c.step === "intro") {
    const cap = document.createElement("div");
    cap.className = "cn-caption";
    cap.innerHTML = `<small>Ciemna Sala Narad</small><strong>Zaczyna się Wyzwanie!</strong><p>25 gier · Po 10 rundach punkty ×2 · Turniej 1v1 ×4 · Przegrany wybiera kolejną grę</p>`;
    bottom.append(cap);
  } else if (c.step === "draw") {
    const r = document.createElement("div");
    r.className = "cn-roulette";
    r.innerHTML = `<small>🕯 LOSOWANIE PIERWSZEJ GRY</small><div class="cn-rname">...</div><div class="cn-rcat">Tasowanie kart na stole...</div>`;
    bottom.append(r);
  } else if (c.step === "focus") {
    const cap = document.createElement("div");
    cap.className = "cn-caption";
    cap.innerHTML = `<small>Ostatnie miejsce w poprzedniej grze</small><strong>${esc(c.pickerName)}</strong><p>${
      isMePicker
        ? "Zaraz wybierzesz następną grę spośród 3 losowych propozycji!"
        : "Za chwilę wybierze następną minigrę..."
    }</p>`;
    bottom.append(cap);
  } else if (c.step === "pick") {
    const head = document.createElement("div");
    head.className = "cn-pick-head";
    const rem = Math.max(0, Math.ceil(c.duration - c.timer));
    head.innerHTML = `<span>${
      isMePicker
        ? "🕯 TWOJA KOLEJ! Wybierz następną grę (kliknij lub 1 / 2 / 3)"
        : `🕯 ${esc(c.pickerName)} wybiera następną grę...`
    }</span><span class="cn-pick-time">${rem} s</span>`;
    if(m.special==="glove")head.firstElementChild!.textContent="⚔ "+(state.find(p=>p.id===m.actor)?.name??"")+" kontra "+c.pickerName+" · "+(isMePicker?"Wybierz grę 1 na 1":c.pickerName+" wybiera grę");
    bottom.append(head);

    const grid = document.createElement("div");
    grid.className = "cn-cards";
    c.options.forEach((g, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "cn-card " + (isMePicker ? "selectable" : "watching");
      const info = catBadge(g);
      btn.style.setProperty("--suit",cardSuit(g)[0]);
      btn.style.setProperty("--scene","url(/deck/"+g+".jpg)");
      const [gTitle, gDesc] = rules[g];
      btn.innerHTML = `<div class="cn-card-top"><span class="cn-key">${idx + 1}</span><span class="cn-badge cat-${info.cat}">${info.label}</span></div><h4>${gTitle}</h4><p>${gDesc}</p>`;
      if (isMePicker) {
        btn.onfocus=btn.onmouseenter=()=>highlightCard(idx);
        btn.onblur=btn.onmouseleave=()=>highlightCard(-1);
        btn.onclick = () => {
          btn.blur();
          socket.emit("pick", g);
        };
      } else {
        btn.disabled = true;
      }
      grid.append(btn);
    });
    bottom.append(grid);
  } else if (c.step === "reveal") {
    const picked = (c.chosen || c.options[0]) as keyof typeof rules;
    const info = catBadge(picked);
    const r = document.createElement("div");
    r.className = "cn-roulette locked";
    r.innerHTML = `<small>🕯 ${esc(c.pickerName)} WYBRAŁ(A) NASTĘPNĄ GRĘ</small><div class="cn-rname">${rules[picked]?.[0] ?? ""}</div><div class="cn-rcat">${info.label} &nbsp;•&nbsp; Przygotuj się!</div>`;
    bottom.append(r);
  }
  councilUi.append(bottom);
}

let resultView = { revision: -1, overall: false, manual: false, switchAt: 0 };
let awardsUnlocked = false;
function display(m: Match) {
  if (m.phase !== "results") resultView.revision = -1;
  updateChronicle(m,state);
  scoreboard(m);
  showTwist(m);
  renderCouncilUi(m);

  const host = state[0]?.id === me;
  const lobby = m.phase === "lobby",
    councilPhase = m.phase === "council",
    final = m.phase === "final",
    awardsPhase = m.phase === "awards",
    intro = m.phase === "intro";
  const self = state.find((p) => p.id === me);
  const race = m.game === "lava",
    tag = m.game === "beach" && !lobby;
  detailsEl.hidden = m.phase !== "play";
  if (self && !detailsEl.hidden) {
    const rank = 1 + state.filter((p) => p.metric < self.metric).length;
    detailsEl.textContent = race
      ? rank +
        ". miejsce　" +
        (self.finishTime
          ? "Meta · " + self.finishTime.toFixed(2) + " s"
          : Math.floor(self.x) +
            " / " +
            finish +
            " m" +
            (self.stun > 0 ? "　KRAKSA" : self.boost > 0 ? "　TURBO" : ""))
      : tag
        ? m.fuse + " s"
        : state.filter((p) => !p.out).length + " w grze";
  }
  tailorEl.hidden = hubInfoEl.hidden = !lobby;
  wardrobeEl.hidden = !lobby || !closet;
  if (lobby && self) {
    const text =
      "⚽  " +
      self.goals +
      "  ·  ◆  " +
      self.bonus +
      "　 LPM  Kopnij piłkę　 •　Zbierz monety　 •　Skocz na trampolinę";
    if (hubInfoEl.textContent !== text) hubInfoEl.textContent = text;
  }
  const readyLabel = () => {
    const humans=state.filter(p=>!p.bot), waiting=humans.filter(p=>!p.ready);
    const b = document.querySelector<HTMLButtonElement>("#ready");
    if (!b) return;
    const locked = awardsPhase && !awardsUnlocked;
    b.disabled = locked || !!self?.ready;
    b.textContent = locked
      ? "Trwa ogłaszanie nagród..."
      : (self?.ready
          ? "Gotowy"
          : intro
            ? "Jestem gotowy"
            : awardsPhase
              ? m.challenge
                ? "Ogłoś Zwycięzcę Wyzwania!"
                : "Ogłoś Zwycięzcę!"
              : "Gotowy") +
        "   ·   " +
        (humans.length - waiting.length) +
        "/" +
        humans.length;
    $("#waiting").textContent = locked
      ? "Poczekaj na przyznanie bonusów..."
      : waiting.length
        ? "Czekamy na " + waiting.map((p) => p.name).join(", ")
        : "Wszyscy gotowi";
  };
  const key = [
    m.phase,
    m.revision,
    m.game,
    m.round,
    m.multiplier,
    m.challenge ? 1 : 0,
    tag && m.phase === "play" ? 0 : m.left,
    m.holder,
    m.fuse,
    host,
    state.length,
    self?.out,
  ].join("/");
  if (key === lastView) {
    if (intro || m.phase === "results" || awardsPhase) readyLabel();
    return;
  }
  lastView = key;
  if (councilPhase) trailFx.clear();
  if (m.phase === "countdown") tone(430, 360, 0.16);
  if (m.phase === "play" && m.elapsed < 0.1) tone(630, 1180, 0.32);
  if (m.phase === "play" && tag && m.fuse <= 3) tone(860, 740, 0.09);
  if (m.phase === "results") tone(350, 800, 0.5);
  const controls = isEvent(m.game)
    ? guides[m.game]
    : m.game === "mill" || m.game === "pulse"
      ? [
          ["WASD", "Ruch"],
          ["Spacja", "Skok"],
        ]
      : ["castle", "beacon", "vault"].includes(m.game)
        ? [
            ["WASD", "Ruch"],
            ["Shift", "Unik"],
          ]
        : race
          ? [
              ["W / S", "Zmień tor"],
              ["Spacja", "Skok"],
            ]
          : tag
            ? [
                ["WASD", "Bieg"],
                ["Shift", "Unik"],
                ["Kontakt", "Przekaż bombę"],
              ]
            : [
                ["WASD", "Ruch"],
                ["Spacja", "Skok"],
                ["Shift", "Szarża"],
                ["LPM", "Cios"],
              ];
  if(["mill","pulse","castle","beacon","vault"].includes(m.game))controls.push(["LPM","Cios"]);
  footerEl.hidden = m.phase === "play" && m.game === "liars_court";
  footerEl.innerHTML = controls
    .map(([k, a]) => "<span><kbd>" + k + "</kbd> " + a + "</span>")
    .join("");
  cardEl.classList.toggle("intro", m.phase === "countdown");
  cardEl.classList.toggle("gala", awardsPhase);
  $("body").classList.toggle("racing", race && m.phase === "play");
  matchEl.hidden = false;
  statEl.textContent = lobby ? "Punkty lobby" : "Punkty";
  copyEl.hidden = solo || !lobby;
  actionsEl.hidden = !lobby && !final;
  backEl.hidden = !host || !final;
  playlist.hidden = !host;
  configBtn.hidden = !host;
  challengeBtn.hidden = !host;
  const botCount = state.filter((p) => p.bot).length;
  botBar.hidden = !host || !lobby;
  botCountEl.textContent = "🤖 " + botCount;
  addBotBtn.disabled = state.length >= maxPlayers;
  remBotBtn.disabled = botCount === 0;
  challengeBtn.disabled = !host || state.length < 2;
  challengeBtn.textContent = final ? "🕯 Nowe Wyzwanie" : "🕯 Wyzwanie (25 rund)";
  if (!lobby && !final) configModal.hidden = true;
  startButton.disabled = !host || state.length < 2;
  startButton.textContent = !host
    ? "Czekaj na gospodarza"
    : state.length < 2
      ? "Czekaj na drugiego gracza"
      : final
        ? "Rewanż"
        : "Rozpocznij mecz";
  const [title, desc] = rules[m.game];
  const holder = state.find((p) => p.id === m.holder);
  const multBadge =
    m.multiplier >= 3
      ? "　🔥 ×4"
      : m.multiplier === 2
        ? "　⚡ ×2"
        : "";
  timerEl.textContent =
    m.phase === "play"
      ? m.round +
        "/" +
        m.total +
        "　" +
        title +
        multBadge +
        "　" +
        m.left +
        " s" +
        (holder
          ? "\n" +
            (holder.id === me ? "Masz bombę!" : holder.name + " ma bombę") +
            " · " +
            m.fuse +
            " s"
          : "") +
        (self?.out ? "\nObserwujesz pozostałych graczy" : "")
      : "";
  const card = cardEl;
  card.hidden = lobby || councilPhase || m.phase === "play";
  card.replaceChildren();
  function line(tag: string, text: string, cls = "", parent = card) {
    const el = document.createElement(tag);
    el.className = cls;
    el.textContent = text;
    parent.append(el);
    return el;
  }
  function decreeBadge() {
    if (!m.decree) return;
    const info = decreeInfo[m.decree];
    const pair = m.decree === "pact" && m.pactPair ? " · " + m.pactPair.map(playerName).join(" + ") : "";
    const badge = line("div", "", "active-decree");
    line("strong", info.icon + " " + info.title + pair, "", badge);
    line("span", info.desc, "", badge);
  }
  if (intro) {
    const multText =
      m.multiplier >= 3
        ? "　•　🔥 FINAŁ: PUNKTY ×4"
        : m.multiplier === 2
          ? "　•　⚡ PUNKTY ×2"
          : "";
    line(
      "p",
      (m.challenge ? "🕯 WYZWANIE  •  " : "") +
        "RUNDA " +
        m.round +
        " / " +
        m.total +
        multText,
    );
    line("h2", title);
    decreeBadge();
    if(isBossGame(m.game))line("p","Twoja rola · "+({
      boss_dragon:["Rycerz · podejdź do balisty i naciśnij LPM","Smok · A/D lot, LPM ogień, Spacja pocisk"],
      boss_titan:["Łowca · LPM strzał, Spacja skok","Tytan · LPM cios, Spacja fala, Q erupcja, Shift pancerna szarża"],
      boss_tag:["Ocalały · unikaj kontaktu","Pierwszy Cień · dotknij ocalałych"],
      boss_sniper:["Uciekinier · dotrzyj do bramy","Snajper · WASD celownik, LPM strzał"],
      boss_prophunt:["Uciekinier · Spacja zamiana w przedmiot, Shift zryw","Łowca · LPM atak (6 ładunków, pudło zabiera ładunek!)"]
    } as Record<string,string[]>)[m.game][self?.team===2?1:0]);
    if(m.special==="glove")line("p","⚔ "+state.filter(p=>!p.spectator).map(p=>p.name).join(" kontra ")+" · 100 pkt"+(self?.spectator?" · Oglądasz pojedynek":""));
    if(m.special==="court")line("p","Sąd ostateczny · "+(state.find(p=>p.id===m.target)?.name??"—")+" musi wygrać, by zachować wszystkie punkty. Inaczej traci do 25 pkt.");
    if(m.special==="mask")line("p","Maskarada · Jednakowe stroje, ukryte nicki. Szukaj złotej strzałki TY.");
    if(m.special==="betray")line("p","Zdrada · Cel poznamy po grze");
    line("p", desc);
    if(["duel","sniper","team_paint","depot"].includes(m.game))
      line("p","Zmień pozycję o 2,6 m, żeby odnowić amunicję."+(m.game==="team_paint"?"":" Skok pozwala uniknąć pocisku."),"hint");
    if (state.length === 9 && isTeamGame(m.game) && !isBossGame(m.game)) {
      const rule = m.game === "tug" ? "Liczy się średnia siła na zawodnika."
        : m.game === "koth" ? "Czwórka ma +25% wpływu na osobę, +8% szybkości i o 25% krótszą przerwę między ciosami."
        : m.game === "payload" ? "Każdy z czterech graczy ma 25% więcej wpływu na strefę."
        : "Mniejsza drużyna porusza się o 8% szybciej.";
      line("p", "5 na 4 · " + rule, "hint");
    }
    const guide = line("div", "", "guide");
    for (const [key, name] of controls) {
      const item = line("span", "", "", guide);
      line("kbd", key, "", item);
      item.append(" " + name);
    }
    line(
      "p",
      {
        ...tips,
        beach:
          "Po przekazaniu masz chwilę na ucieczkę. Zapalnik trwa 10 s, przy trzech graczach 15 s, a w pojedynku 21 s.",
        lava: "Biegniesz w prawo. W przesuwa w głąb ekranu, S w twoją stronę. Na turkusowe pola wbiegnij bez skoku.",
        mill: "Koła pojawiają się w nowych miejscach. Ostrza przyspieszają, a ich oś jeździ wzdłuż tartaku. Skacz tuż przed kontaktem.",
        ice: "Lód jest śliski. Hamuj ruchem w przeciwnym kierunku. Cios działa przed tobą (LPM).",
        castle:
          "Opuść okrąg przed uderzeniem. Unik przyspiesza ruch, ale nie chroni przed trafieniem.",
        pulse:
          "Rozbłysk wskazuje źródło kolejnej fali. Skacz, gdy jej krawędź zbliża się do stóp.",
        beacon:
          "Pod portretem widzisz zapas ciepła. Poza kręgiem wystarcza na 8 sekund.",
        vault:
          "Na dojście masz od 2,45 do 1,35 sekundy. Zostaw zryw na dłuższe przejścia. Po upadku zostań na turkusowych płytach, aż podłoga wróci.",
      }[m.game],
      "hint",
    );
  } else if (m.phase === "countdown") {
    line("small",title,"fly-title");
    line("b", String(m.left));
    sfx("countdown", 0.92 + (3 - Math.min(3, m.left)) * 0.08);
  } else if (awardsPhase) {
    podiumTime = performance.now();
    awardsUnlocked = false;
    line(
      "p",
      m.challenge
        ? "🕯 FINAŁ 25 RUND WYZWANIA  •  BONUSY +100 PKT"
        : "WIELKIE PODSUMOWANIE  •  BONUSY +100 PKT",
    );
    line(
      "h2",
      m.challenge ? "Wielka Gala Wyzwania" : "Gala Nagród WWO Party",
    );
    const list = line("div", "", "gala-list");
    const suspense = line(
      "div",
      "Trwa losowanie i podliczanie statystyk z całego meczu...",
      "gala-suspense",
    );
    const galaAwards = m.awards ?? [];
    const rows = galaAwards.map((aw) => {
      const row = line("div", "", "gala-row", list);
      line("div", aw.icon, "gala-icon", row);
      const info = line("div", "", "gala-info", row);
      line("div", aw.title, "gala-title", info);
      line("div", aw.subtitle, "gala-sub", info);
      const win = line("div", "", "gala-winner", row);
      const nameEl = line("div", "???", "gala-name", win);
      const bonusEl = line("div", "⏳ Losowanie...", "gala-bonus", win);
      return { row, nameEl, bonusEl, aw };
    });
    const b = line("button", "", "gold") as HTMLButtonElement;
    b.id = "ready";
    b.disabled = true;
    line("small", "", "hint").id = "waiting";
    b.onclick = () => socket.emit("ready", m.revision);
    readyLabel();
    const names = state.map((p) => p.name);
    rows.forEach(({ row, nameEl, bonusEl, aw }, idx) => {
      const showAt = 350 + idx * 2200;
      const revealAt = showAt + 1500;
      setTimeout(() => {
        if (!row.isConnected) return;
        row.classList.add("visible");
        suspense.textContent = `Werble dla kategorii: ${aw.title}...`;
        let tick = 0;
        const spin = setInterval(() => {
          if (!row.isConnected || row.classList.contains("revealed")) {
            clearInterval(spin);
            return;
          }
          nameEl.textContent = names[tick % Math.max(1, names.length)] || "...";
          tone(280 + (tick % 8) * 35, 310 + (tick % 8) * 35, 0.06, 0.045);
          tick++;
        }, 95);
      }, showAt);
      setTimeout(() => {
        if (!row.isConnected) return;
        row.classList.add("revealed");
        nameEl.textContent = aw.winnerName;
        bonusEl.textContent = `+${aw.bonus} PKT ★`;
        burst({ x: (idx - 1) * 2.2, y: 2.0, z: 0 }, 0xffd43b);
        sfx("gala_win");
      }, revealAt);
    });
    setTimeout(() => {
      if (!b.isConnected) return;
      awardsUnlocked = true;
      suspense.textContent = m.challenge
        ? "Wszystkie 25 rund i bonusy podliczone! Chwila niepewności — kto wygrał Wyzwanie?!"
        : "Wszystkie nagrody przyznane! Chwila niepewności — czas poznać Mistrza!";
      readyLabel();
    }, 350 + rows.length * 2200 + 350);
  } else if (!card.hidden) {
    podiumTime = performance.now();
    const sorted = ranking(final);
    const dramaticFinal = final && m.total > 1 && !m.challenge;
    line(
      "p",
      final
        ? m.challenge
          ? "🕯 WIELKI FINAŁ WYZWANIA (25 RUND)"
          : "KLASYFIKACJA KOŃCOWA"
        : (m.challenge ? "🕯 WYZWANIE  •  " : "") +
          "RUNDA " +
          m.round +
          " / " +
          m.total +
          (m.multiplier > 1 ? `  •  PUNKTY ×${m.multiplier}` : ""),
    );
    const heading = line("h2", final ? (m.challenge ? (sorted[1]?.score===sorted[0]?.score?"Mistrzowie Wyzwania":"Mistrz Wyzwania") : "Podium") : "Tabela za tę rundę");
    const suspenseBanner = dramaticFinal
      ? line("div", "🥁 Werble... Podliczamy ostateczne wyniki...", "final-suspense")
      : null;
    if (!final) decreeBadge();
    if(!final && m.special==="bet"){
      const picked=state.find(p=>p.id===m.bets?.[me]);
      line("small",picked?"Twój typ · "+picked.name+(self?.betBonus?"   ✓  +"+self.betBonus+" pkt":"   ·  0 pkt"):"Bez zakładu","bet-result");
    }
    if(!final&&m.special==="betray"){
      const a=state.find(p=>p.id===m.actor),b=state.find(p=>p.id===m.target);
      line("small",a&&b?"Zdrada · "+a.name+" → "+b.name+(a.delta>0?" · przejęto "+a.delta+" pkt":" · bez przejęcia"):"Zdrada anulowana","bet-result");
    }
    if(!final&&m.special==="court"){
      const p=state.find(p=>p.id===m.target);
      if(p)line("small","Sąd ostateczny · "+p.name+(p.delta?"  "+p.delta+" pkt":" · uniewinnienie"),"bet-result");
    }
    if(!final&&m.special==="glove")line("small","Pojedynek · pula 100 pkt","bet-result");
    const table = line("div", "", "standings");
    if (!final) {
      if (resultView.revision !== m.revision)
        resultView = { revision: m.revision, overall: false, manual: false, switchAt: performance.now() + 3400 };
      const tabs = line("div", "", "result-tabs");
      card.insertBefore(tabs, heading);
      const roundTab = line("button", "Ta runda", "", tabs);
      const overallTab = line("button", "Tabela ogólna", "", tabs);
      const overall = line("div", "", "standings overall");
      table.classList.add("round-table");
      line("small", m.special === "tournament" ? "Turniej 1v1" : title, "result-game", table);
      if (m.silent) line("small", "CISZA • Klasyfikacja ogólna ukryta do finału", "silence", overall);
      const players = m.silent ? state : ranking(true);
      players.forEach((p, i) => {
        const row = line("div", m.silent ? "?" : (i + 1) + ".", "rank", overall);
        row.style.borderLeft = "3px solid #" + resolveColor(p.id, p.color ?? 0).toString(16).padStart(6, "0");
        if (p.id === me) row.style.background = "#ffe0a211";
        const change = m.round === 1 || m.silent ? 0 : p.rankDelta;
        line("span", change > 0 ? "▲ +" + change : change < 0 ? "▼ " + change : "—",
          "movement " + (change > 0 ? "up" : change < 0 ? "down" : ""), row);
        line("div", p.name, "result-name", row);
        line("small", "+" + p.gain, "round-gain", row);
        line("span", m.silent ? "? pkt" : p.score + " pkt", "", row);
      });
      function select(overallVisible: boolean) {
        resultView.overall = overallVisible;
        table.hidden = overallVisible;
        overall.hidden = !overallVisible;
        heading.textContent = overallVisible ? "Tabela ogólna" : "Tabela za tę rundę";
        roundTab.setAttribute("aria-pressed", String(!overallVisible));
        overallTab.setAttribute("aria-pressed", String(overallVisible));
      }
      select(resultView.overall);
      const timer = window.setTimeout(() => {
        if (tabs.isConnected && !resultView.manual) select(true);
      }, Math.max(0, resultView.switchAt - performance.now()));
      [roundTab, overallTab].forEach(button => {
        button.onclick = () => {
          clearTimeout(timer);
          resultView.manual = true;
          select(button === overallTab);
        };
      });
    }
    const champRows: HTMLElement[] = [];
    sorted.forEach((p, i) => {
      const rank = final ? 1 + sorted.findIndex(q => q.score === p.score) : i + 1;
      const row = line("div", rank + ". " + (final ? p.name : ""), "rank", table);
      if (!final) line("div", p.name, "result-name", row);
      row.style.borderLeft =
        "3px solid #" +
        resolveColor(p.id, p.color ?? 0).toString(16).padStart(6, "0");
      if (p.id === me) row.style.background = "#ffe0a211";
      const isTopChamp = dramaticFinal && rank === 1;
      if (isTopChamp) {
        row.classList.add("champ-hidden");
        champRows.push(row);
      } else {
        row.style.animationDelay =
          final ? (dramaticFinal ? 0.55 : 0) + (sorted.length - i) * 0.14 + "s" : i * 0.035 + "s";
      }
      const result = m.special === "tournament" ? rank + ". miejsce" : p.sim
        ? eventScore(p, m)
        : m.game === "mill"
          ? -p.metric + " ⚙"
          : m.game === "castle"
            ? Math.max(0, 3 - p.metric) + " ♥"
            : race
              ? p.finishTime
                ? p.finishTime.toFixed(2) + " s"
                : Math.floor(p.x) + " m"
              : p.out
                ? rank === 1
                  ? "Remis"
                  : "Eliminacja"
                : m.game === "pulse"
                  ? 3 - p.metric + " ♥"
                  : m.game === "beacon"
                    ? Math.ceil(100 - p.metric * 12.5) + "%"
                    : "Ocalał";
      line("small", final ? "" : result, "", row);
      if (!final) {
        if (p.delta) line("span", (p.delta > 0 ? "+" : "") + p.delta + " ◆", "result-extra", row);
        if (p.betBonus) line("span", "+" + p.betBonus + " ★", "result-extra", row);
        line("span", "+" + p.gain + " pkt", "", row);
        return;
      }
      const score = line("span", "", "", row);
      const start =
        performance.now() +
        (isTopChamp ? 2350 : (dramaticFinal ? 550 : 0) + 100 * (sorted.length - i));
      function count() {
        const now = performance.now();
        if (!score.isConnected) return;
        const t = Math.max(0, Math.min(1, (now - start) / 1050));
        score.textContent = Math.round(p.score * (1 - (1 - t) ** 3)) + " pkt";
        if (t < 1) setTimeout(count, 40);
      }
      count();
    });
    if (dramaticFinal && suspenseBanner) {
      // Suspense drumroll leading to the 1st-place reveal!
      for (let d = 0; d < 12; d++) {
        setTimeout(() => {
          if (table.isConnected) tone(155 + d * 18, 175 + d * 18, 0.09, 0.06);
        }, 250 + d * 165);
      }
      setTimeout(() => {
        if (!table.isConnected) return;
        suspenseBanner.textContent = "👑 ZWYCIĘZCA: " + sorted[0].name.toUpperCase() + "!";
        champRows.forEach((r) => {
          r.classList.remove("champ-hidden");
          r.classList.add("champ-reveal");
        });
        burst({ x: 0, y: 2.5, z: 0 }, 0xffd43b);
        burst({ x: -1.8, y: 2.2, z: 0.4 }, 0xff6b4a);
        burst({ x: 1.8, y: 2.2, z: 0.4 }, 0x46f2c8);
        sfx("gala_win");
      }, 2250);
    } else {
      sfx("gala_win");
    }
  }
  if (intro || m.phase === "results") {
    const b = line("button", "", "gold");
    b.id = "ready";
    line("small", "", "hint").id = "waiting";
    b.onclick = () => socket.emit("ready", m.revision);
    readyLabel();
  }
}
socket.on(
  "state",
  (
    players: State,
    events: { x: number; y: number; z: number; c: number }[],
    status: Match,
    hand: number[] = [],
  ) => {
    if (!playing) return;
    privateHand = hand;
    if(status.game==="tron" && status.phase==="play" && status.shared.tiles.length){
      // Packed trail samples are render-only. Physics stays at full precision.
      status.shared.ore=status.shared.tiles.map(v=>({
        index:v&15,x:((v>>>4)&4095)/64-32,z:(v>>>16)/64-32
      }));
    }
    const was = state.find((p) => p.id === me),
      now = players.find((p) => p.id === me);
    partySounds(status, match, now);
    if (status.game === "mill" && was && now && now.metric < was.metric)
      sfx("coin");
    if(status.game==="supper"&&status.phase==="play"&&now?.sim&&was?.sim){
      if(now.sim.hp!==was.sim.hp){
        councilCue("double");
        renderer.domElement.animate([{opacity:.32},{opacity:1}],{duration:480});
      }else if(now.stun>was.stun)sfx("hurt");
      else if(now.sim.clock>was.sim.clock)sfx("jump");
    }
    if (was?.sim && now?.sim && status.phase === "play") {
      if (
        now.sim.points > was.sim.points ||
        (!isFpp(status.game) && now.sim.levels.length > was.sim.levels.length)
      )
        sfx("score");
      if (now.sim.hp < was.sim.hp && status.game !== "supper") sfx("hurt");
      if (
        now.sim.ammo &&
        was.sim.ammo &&
        now.sim.ammo.left > was.sim.ammo.left
      )
        sfx("reload");
      if (isFpp(status.game)) {
        if (now.sim.guard > was.sim.guard && now.sim.origin <= 0) sfx("hurt");
        if (status.game === "fireflies" && now.sim.clock > was.sim.clock) sfx("shot");
        if (status.game === "ronin" && now.sim.clock > was.sim.clock) sfx("parry");
      }
      if (
        (status.game === "depot" ||
          status.game === "sniper" ||
          status.game === "duel" ||
          status.game === "team_paint" ||
          status.game === "balloon" ||
          (status.game === "boss_sniper" && now.team === 2) ||
          (status.game === "boss_titan" && now.team === 1)) &&
        now.sim.delay > was.sim.delay
      )
        sfx("shot");
      if (status.game === "corsairs" && now.sim.clock > was.sim.clock)
        sfx("cannon");
      if (status.game === "gladiator") {
        if (now.sim.progress > was.sim.progress) sfx("slash");
        if (now.sim.charge > was.sim.charge) sfx("parry");
      }
      if (
        !["lunar", "deep", "stack", "bow", "curl", "shield", "forge", "echo", "echo_hunt", "boss_dragon", "fishing", "king", "supper"].includes(status.game) &&
        !isFpp(status.game)
      ) {
        if (was.sim.vy <= 0 && now.sim.vy > 4.5) sfx("jump");
        else if (was.sim.vy < -5 && now.sim.vy === 0) sfx("land");
      }
      if (now.cool > was.cool + 0.5) sfx("dash");
    }
    if (was && now && status.phase === "play") {
      if (!was.out && now.out) sfx("eliminate");
      if (!now.sim && was.y <= 0.76 && now.y > 0.76 && now.stun <= 0)
        sfx("jump");
      else if (!now.sim && was.y > 0.95 && now.y <= 0.74 && now.stun <= 0)
        sfx("land");
      if (was.dash <= 0 && now.dash > 0) sfx("dash");
    }
    if (match?.phase === "countdown" && status.phase === "play") {
      sfx("go");
      if (status.special === "mask") setTimeout(() => councilCue("mask"), 180);
    }
    const racing = status.phase === "play" && status.game === "lava";
    if (progressEl.hidden === racing) progressEl.hidden = !racing;
    if (!progressEl.hidden) {
      for (const dot of tokens) dot.hidden = true;
      for (const p of players) {
        const token = tokens[p.id];
        token.hidden = false;
        token.style.left = (p.x / finish) * 100 + "%";
        token.style.top = (p.id % 4) * 4 + "px";
        token.title = p.name;
        token.className = p.id === me ? "own" : "";
      }
    }
    if (match?.phase !== status.phase) {
      clear();
      trailPrev.clear();
      if (status.phase !== "play" && status.phase !== "lobby") trailFx.clear();
      if (status.phase !== "play" && document.pointerLockElement) {
        try {
          document.exitPointerLock?.();
        } catch {}
      }
      if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        renderer.domElement.animate(
          [
            { opacity: 0.42, transform: "scale(1.025)" },
            { opacity: 1, transform: "scale(1)" },
          ],
          { duration: 420, easing: "ease-out" },
        );
      }
    }
    if (
      status.phase === "play" &&
      match?.phase === "play" &&
      now?.sim &&
      was?.sim
    ) {
      if (status.game === "forge" && now.sim.progress !== was.sim.progress)
        tone(now.sim.guard > 0 ? 680 : 110, 80, 0.18);
      if (status.game === "echo") {
        const a = memory(status.seed, status.elapsed),
          b = memory(status.seed, match.elapsed);
        if (a.active >= 0 && a.active !== b.active) {
          const f = [262, 330, 392, 523][a.active];
          tone(f, f, 0.32);
        }
      }
    }
    const rosterChanged = players.length !== state.length;
    lastPacket = performance.now();
    oldState =
      match?.phase === "play" &&
      status.phase === "play" &&
      match.game === status.game
        ? state
        : [];
    state = players;
    match = status;
    display(status);
    if (rosterChanged)
      $(".mode").textContent = solo
        ? "ZATOKA  /  TRENING　" + players.length + "/" + maxPlayers
        : "KOD " +
          new URL(invite).searchParams.get("room") +
          "　" +
          players.length +
          "/" + maxPlayers;
    for (const e of events) {
      burst(e, e.c);
      if (status.game !== "lava" || Math.abs((now?.x ?? 0) - e.x) < 8)
        impact(e.c);
    }
  },
);
let lastPacket = 0,
  oldState: State = [];
const scoreDisplay = $("#score"),
  aim = $("#aim"),
  cue = $("#cue");
const interpState: State = [], buffers: State = [];
const visibleById = new Array<State[number] | undefined>(maxPlayers);
function renderState(now: number) {
  if (!match || match.phase !== "play" || !isEvent(match.game)) return state;
  const f = Math.min(1, Math.max(0, (now - lastPacket) / 33.333));
  if (f === 1 || !oldState.length) return state;
  interpState.length = state.length;
  for (let i = 0; i < state.length; i++) {
    const p = state[i],
      prev = oldState[i];
    if (
      !prev ||
      prev.id !== p.id ||
      p.echoHidden || prev.echoHidden ||
      p.out ||
      Math.hypot(p.x - prev.x, p.y - prev.y, p.z - prev.z) > 2
    ) {
      interpState[i] = p;
      continue;
    }
    const df = p.face - prev.face;
    const face = prev.face + Math.atan2(Math.sin(df), Math.cos(df)) * f;
    let slot = buffers[i];
    if (!slot) {
      slot = buffers[i] = { ...p };
    } else {
      Object.assign(slot, p);
    }
    interpState[i] = slot;
    slot.x = prev.x + (p.x - prev.x) * f;
    slot.y = prev.y + (p.y - prev.y) * f;
    slot.z = prev.z + (p.z - prev.z) * f;
    slot.face = face;
  }
  return interpState;
}
function showCue(m: Match | undefined, p: State[number] | undefined) {
  const aiming =
    m?.phase === "play" &&
    ((m.game === "echo_hunt" && !!p && !p.out) || m.game === "fireflies" || m.game === "depot" ||
      m.game === "sniper" ||
      m.game === "team_paint" ||
      m.game === "duel");
  if (aim.hidden === aiming) aim.hidden = !aiming;
  let text = "",
    fill = 1;
  if (m?.phase === "play" && p) {
    const s = p.sim;
    const duel = m.special === "tournament" && m.tournament?.matches[m.tournament.current];
    if (p.spectator && duel)
      text = `⚔ TURNIEJ 1v1 (×4) · ${duel.stageLabel}: ${playerName(duel.a)} vs ${playerName(duel.b)}`;
    else if(p.spectator)text="⚔ "+state.filter(q=>!q.spectator).map(q=>q.name).join("  vs  ")+" • 100 PKT";
    else if(m.game==="supper"&&s){
      const stage=Math.max(0,s.hp);
      const time=Math.max(0,(stage+1)*45-m.elapsed);
      text=p.finishTime?"KORONA ZDOBYTA · "+s.points+" pkt":["I · A / D  •  PRZEJDŹ PRZEZ BRAMY I SKACZ","II · UTRZYMAJ SIĘ NA TURKUSIE  •  ZŁOTO +6","III · W  •  BIEGNIJ PO KORONĘ I SKACZ"][stage]+"  ·  "+Math.ceil(time)+" s";
      fill=time/45;
    }
    else if (p.out)
      text = "OBSERWUJESZ • " + state.filter((q) => !q.out).length + " W GRZE";
    else if (s && m.game === "echo_hunt") {
      const field = echoState(m.shared);
      const event = field?.sudden ? "NAGŁA ŚMIERĆ" : field?.global ? "GLOBALNE ECHO" :
        s.guard > 0 ? "WIDAĆ CIĘ" : keys.has("ShiftLeft") || keys.has("ShiftRight") ? "SKRADANIE" : "NASŁUCH";
      text = event + "  ·  " + (s.delay > 0 ? "ŁADOWANIE" : "LPM  KUSZA") +
        "  ·  " + (s.charge > 0 ? "KAMIEŃ " + Math.ceil(s.charge) + " s" : "PPM  KAMIEŃ");
      fill = 1 - s.delay / 1.25;
    }
    else if (s && m.game === "death_chairs") {
      const cycle = m.shared.tiles[0] ?? 1;
      const left = m.shared.tiles[2] ?? 0;
      text = s.fall ? "ZAPADNIA!" : s.progress > 0 ? "✓  MIEJSCE ZAJĘTE" :
        chairsStopped(m.shared) ? "STOP!   LPM  USIĄDŹ  ·  SPACJA  ODEPCHNIJ" :
        "♫  OKRĄŻENIE " + cycle + "  ·  WASD  ZMIENIAJ TEMPO I TOR";
      if (chairsStopped(m.shared) && !s.progress) fill = left / 3.05;
    }
    else if (m.game === "liars_court") text = "";
    else if (s && isFpp(m.game)) {
      if(m.game==="fireflies"){
        text=s.hp?"STRZAŁY  "+s.hp+" / 6":"PRZEŁADOWANIE";
        fill=s.hp?s.hp/6:1-s.delay/1.55;
      }else if(m.game==="ronin"){
        const v=volley(m.seed,s.progress);
        text=["◀ LEWA","◆ ŚRODEK","PRAWA ▶"][v.side+1]+"  •  SERIA "+s.charge;
        fill=Math.min(1,Math.max(0,(v.time-m.elapsed)/1.2));
      }else if(m.game==="sunflight"){
        text="OBRĘCZ "+(s.progress+1)+"  •  "+s.points+" pkt";
      }else{
        text=s.delay?"ZDERZENIE":Math.floor(-s.z)+" m  •  "+s.points+" pkt";
      }
      if(s.guard>0) text=s.origin>0?"+"+s.origin+" PKT":s.origin<0?s.origin+" PKT":"PUDŁO";
    }
    else if (m.game === "vault") {
      const c = crypt(m.elapsed, m.seed);
      fill = c.remaining;
      text = c.drop
        ? "POZOSTAŃ NA PŁYCIE"
        : "ZAWALENIE  •  " + (c.remaining * c.limit).toFixed(1) + " s";
    } else if (s && isFest(m.game)) {
      const g = m.game,
        t = m.elapsed;
      switch (g) {
        case "ink":
          text =
            "ROZPRYSK   •   " +
            (s.delay > 0 ? s.delay.toFixed(1) + " s" : "SPACJA");
          fill = Math.min(1, 1 - s.delay / 3);
          break;
        case "watch":
          text = ["BIEGNIJ  " + (s.points % 2 ? "↓" : "↑"), "UWAGA", "STÓJ"][
            patrol(m.seed, t)
          ];
          break;
        case "ski":
          text =
            "BRAMKI  " + s.points + "   •   " + "♥".repeat(Math.max(0, s.hp));
          break;
        case "lunar":
          text =
            s.delay > 0
              ? s.guard > 0
                ? "LĄDOWANIE +1"
                : "KRAKSA"
              : "↔ " +
                Math.abs(s.vx).toFixed(1) +
                " / 2   •   ↕ " +
                Math.abs(s.vy).toFixed(1) +
                " / 2.5   •   PALIWO";
          fill = Math.max(0, s.charge);
          break;
        case "bow":
        case "curl":
          text =
            g === "curl"
              ? "RZUT  " +
                Math.min(6, 1 + Math.floor(t / 8)) +
                "/6   •   " +
                (s.fall ? "ŚLIZG" : Math.max(0, 4 - (t % 8)).toFixed(1) + " s")
              : "NACIĄG   •   SPACJA";
          fill = pulsePower(s.charge);
          break;
        case "shield":
          text =
            "POSZERZENIE   •   " +
            (s.delay > 0 ? s.delay.toFixed(1) + " s" : "SPACJA");
          fill = Math.min(1, 1 - s.delay / 5);
          break;
        case "forge":
          text = "A   S   D   F     •     SERIA   ×" + s.origin;
          break;
        case "echo": {
          const a = memory(m.seed, t);
          text =
            a.part < a.until
              ? "ZAPAMIĘTAJ"
              : s.fall
                ? "BŁĄD"
                : s.origin === a.count
                  ? "DOSKONALE"
                  : "POWTÓRZ   •   A S D F";
          fill = 1 - a.part / 9;
          break;
        }
      }
    } else if (s)
      switch (m.game) {
        case "rally":
          fill = s.charge / 1.7;
          text = p.finishTime
            ? "META"
            : p.stun > 0
              ? "KRAKSA"
              : 1 +
                state.filter((q) => q.metric < p.metric).length +
                ". MIEJSCE  •  " +
                (s.delay > 0
                  ? "TURBO"
                  : Math.max(0, Math.ceil(580 + p.z)) + " m do mety");
          break;
        case "traffic":
          text = s.points % 2 ? "WRÓĆ NA DÓŁ ↓" : "DOSTARCZ NA GÓRĘ ↑";
          break;
        case "stack":
          fill = Math.max(0, 1 - s.clock / 4);
          text = "ZRZUT  •  SPACJA";
          break;
        case "deep":
          text = "KADŁUB  •  " + "◆".repeat(Math.max(0, s.hp));
          break;
        case "depot":
          text =
            "♥".repeat(Math.max(0, s.hp)) +
            "  •  " +
            (s.progress > 0
              ? "POTRÓJNY STRZAŁ!  •  " + s.points + " pkt"
              : s.guard > 0
                ? "OSŁONA  •  " + s.points + " pkt"
                : "TRAFIENIA  •  " + s.points);
          fill = s.progress > 0 ? s.progress / 6.5 : 1 - Math.max(0, s.clock / 1.65);
          break;
        case "climb":
          text = "POMOST  •  " + s.points;
          break;
        case "sumo":
          text = "OBRAŻENIA  •  " + Math.round(s.charge * 100) + "%";
          break;
        case "sniper":
        case "dodge":
        case "blade":
        case "meteor":
        case "gladiator":
          text = "ŻYCIA  •  " + "♥".repeat(Math.max(0, s.hp));
          break;
        case "hex": {
          const floor = Math.max(1, Math.min(5, Math.round((p.y - 0.68) / 4.5) + 1));
          text = `ZAPADNIA  •  PIĘTRO ${floor} / 5`;
          break;
        }
        case "crown":
          text = s.progress ? "MASZ KORONĘ! UCIEKAJ! (SPACJA SKOK)" : "ZDOBĄDŹ KORONĘ  •  LPM · SPACJA SKOK";
          break;
        case "tron":
          text = s.hp+"♥  ·  SKOK  •  " + (p.cool > 0 ? p.cool.toFixed(1) + " s" : "SPACJA");
          fill = Math.max(0, 1 - p.cool / 2.4);
          break;
        case "grapple":
          text = Math.max(0, Math.floor(-p.z)) + " / 165 m";
          fill = Math.max(0, Math.min(1, -p.z / 165));
          break;
        case "tug":
          text =
            (p.team === 1 ? "CZERWONI" : "NIEBIESCY") +
            "  •  WCISKAJ  " +
            (s.progress === 0 ? "[ A ]" : "[ D ]");
          break;
        case "ctf":
        case "soccer":
        case "koth":
        case "payload":
          text = `CZERWONI ${Math.round(m.shared.tiles[0] ?? 0)}  :  ${Math.round(m.shared.tiles[1] ?? 0)} NIEBIESCY`;
          break;
        case "team_paint":
          text = `CZERWONI ${m.shared.tiles[160] ?? 0}  :  ${m.shared.tiles[161] ?? 0} NIEBIESCY`;
          break;
        case "team_bomb":
          text = `ZNISZCZENIA  •  CZERWONI ${m.shared.tiles[32] ?? 0} : ${m.shared.tiles[33] ?? 0} NIEBIESCY`;
          break;
        case "boss_titan": {
          const maxHp = m.shared.tiles[3] || 20;
          const curHp = m.shared.tiles[2] ?? 0;
          text =
            p.team === 2
              ? `TYTAN  •  HP ${curHp}/${maxHp}`
              : `ŁOWCA  •  TYTAN HP ${curHp}/${maxHp}`;
          const b=m.shared.tiles;
          if(p.team===2)text+=" · Q "+(b[8]>0?(b[8]/60).toFixed(1)+" s":"ERUPCJA")+(s.delay>0?" · PANCERZ":"");
          else if(b[5]>0 && Math.hypot(p.x-b[6],p.z-b[7])<3.05)text="ERUPCJA · UCIEKAJ ZE STREFY!";
          fill = curHp / maxHp;
          break;
        }
        case "boss_sniper":
          text =
            p.team === 2
              ? `SNAJPER  •  TRAFIENIA ${s.points}  •  CELUJ WASD + SPACJA/LPM`
              : "UCIEKAJ DO BRAMY  •  OSŁONA CHRONI TYLKO 0,75 s!";
          break;
        case "boss_tag":
          text =
            p.team === 2
              ? `CIEŃ  •  ZARAŹ OCALAŁYCH (${m.shared.tiles[0] ?? 0})`
              : `OCALAŁY  •  LPM SPRINT OCHRONNY  •  PRZETRWAJ!`;
          break;
        case "cannon":
        case "laser":
        case "pinball":
          text = "ŻYCIA  •  " + "♥".repeat(Math.max(0, s.hp));
          break;
        case "bumper":
          text = "TURBO TARAN  •  " + (p.cool > 0 ? p.cool.toFixed(1) + " s" : "SPACJA");
          fill = Math.max(0, 1 - p.cool / 1.65);
          break;
        case "hotfloor":
          text = Math.max(0, Math.floor(-p.z)) + " / 96 m   •   " + "♥".repeat(Math.max(0, s.hp));
          fill = Math.max(0, Math.min(1, -p.z / 96));
          break;
        case "iceberg":
          text = Math.max(0, Math.floor(-p.z)) + " / 155 m   •   " + "♥".repeat(Math.max(0, s.hp));
          fill = Math.max(0, Math.min(1, -p.z / 155));
          break;
        case "duel":
          text = "REWOLWER  •  " + "♥".repeat(Math.max(0, s.hp));
          break;
        case "magnet":
          text =
            magnetPolarity(m.elapsed) === 0
              ? "FIOLET  •  PRZYCIĄGANIE DO ŚRODKA!"
              : "TURKUS  •  ODPYCHANIE DO KRAWĘDZI!";
          break;
        case "king":
          text =
            s.charge >= Math.PI * 3.55
              ? "NA TRONIE!  •  " + Math.round(s.points) + " pkt"
              : "WYSOKOŚĆ  •  " + Math.round((s.charge / (Math.PI * 3.8)) * 100) + "%";
          fill = Math.min(1, s.charge / (Math.PI * 3.8));
          break;
        case "corsairs":
          text="KADŁUB "+"♥".repeat(Math.max(0,s.hp))+" · "+s.points+" TRAFIEŃ · "+(s.clock>0?s.clock.toFixed(1)+" s":"LPM · OGNIA");
          fill=1-Math.max(0,s.clock)/.88;
          break;
        case "smuggle":
          text="ŁADUNEK "+s.progress+"/4 · "+s.points+" PKT · PORT "+Math.ceil(10-m.elapsed%10)+" s";
          fill=s.progress/4;
          break;
        case "seesaw":
          text = "UTRZYMAJ RÓWNOWAGĘ NA KŁADCE!";
          break;
        case "spotlight":
          text = "WYKRYCIE  •  " + Math.min(100, Math.round((s.charge / 1.85) * 100)) + "%   •   KLUCZE " + s.points;
          fill = Math.max(0, 1 - s.charge / 1.85);
          break;
        case "roulette":
          text = s.hp+"♥ · UCIEKAJ Z CZERWONYCH STREF!";
          break;
        case "boulder":
          text = Math.max(0, Math.floor(-p.z)) + " / 175 m";
          fill = Math.max(0, Math.min(1, -p.z / 175));
          break;
        case "fishing":
          text = "PUNKTY  •  " + s.points;
          break;
        case "pendulum":
        case "crates":
        case "balloon":
          text = "ŻYCIA  •  " + "♥".repeat(Math.max(0, s.hp)) + (s.points ? "   •   " + s.points + " pkt" : "");
          break;
        case "maze":
          text =
            "ŻYCIA  •  " +
            "♥".repeat(Math.max(0, s.hp)) +
            (s.points ? "   •   " + s.points + " pkt" : "") +
            (m.shared.tiles[3] === 1 ? "   •   MINOTAUR ODPOCZYWA!" : "");
          break;
        case "keyboard": {
          const w = keyboardWord(m.seed, p.id, s.origin);
          const done = w.slice(0, s.progress);
          const next = w[s.progress] ?? "";
          const rest = w.slice(s.progress + 1);
          text = `SŁOWO: ${done ? done + "·" : ""}[${next}]${rest}   •   ${s.points} słów   •   LPM wpisz`;
          fill = w.length ? s.progress / w.length : 0;
          break;
        }
        case "captain_says": {
          const st = m.shared.tiles[0] ?? 0;
          const phaseTxt =
            st === 1
              ? "UWAŻAJ NA BLEF!"
              : st === 2
                ? "PODNIEŚ FLAGĘ! (A = CZERWONA · D = BIAŁA)"
                : st === 3
                  ? "SPRAWDZANIE..."
                  : "CZEKAJ NA KAPITANA...";
          const myFlag = s.origin === 1 ? "🟥" : s.origin === 2 ? "⬜" : "—";
          text = `${phaseTxt}   •   TWOJA FLAGA: ${myFlag}   •   SERIA ${m.shared.tiles[3] ?? 1}`;
          fill = (m.shared.tiles[4] ?? 100) / 100;
          break;
        }
        case "blind_maze":
          text =
            m.elapsed < 0.5
              ? `ZAPAMIĘTAJ ŚCIEŻKĘ!   •   ${Math.max(0, 0.5 - m.elapsed).toFixed(1)} s`
              : p.finishTime
                ? `META! ${p.finishTime.toFixed(1)} s`
                : `NIEWIDOMY LABIRYNT  •  ${Math.max(0, Math.round(18 - p.z))} / 36 m  •  LPM Pchnięcie`;
          fill = m.elapsed < 0.5 ? (0.5 - m.elapsed) / 0.5 : Math.min(1, Math.max(0, (18 - p.z) / 36));
          break;
        case "dalgona":
          text = p.finishTime
            ? `✓ WYCIĘTO! (${p.finishTime.toFixed(1)} s)`
            : p.out
              ? "💥 CIASTKO PĘKŁO!"
              : m.elapsed < 5
                ? `WYBIERZ PUSZKĘ  •  ${Math.max(0, 5 - m.elapsed).toFixed(1)} s`
                : `DALGONA  •  ${Math.min(100, Math.round(s.progress))}%  •  ${"♥".repeat(Math.max(0, s.hp))}`;
          fill = m.elapsed < 5 ? (5 - m.elapsed) / 5 : Math.min(1, Math.max(0, s.progress / 100));
          break;
        case "glass_bridge": {
          const pair = Math.max(0, Math.min(10, Math.floor((-p.z - 1.8) / 4.8) + 1));
          const brokenCount = m.shared.tiles.slice(0, 20).filter((v) => v === 1).length;
          if (brokenCount > lastGlassBroken && m.elapsed > 0.2) sfx("glass");
          lastGlassBroken = brokenCount;
          text = p.finishTime
            ? `✓ PRZESZEDŁEŚ MOST! (${p.finishTime.toFixed(1)} s)`
            : `SZKLANY MOST  •  PARA ${pair} / 10  •  SPACJA SKOK · LPM PCHNIĘCIE`;
          fill = pair / 10;
          break;
        }
        case "train_heist":
          text = `NAPAD NA POCIĄG  •  ${"♥".repeat(Math.max(0, s.hp))}  •  ZŁOTO ${s.points}  •  ${s.charge > 0 ? "SCHYLENIE" : "SPACJA SKOK · SHIFT SCHYL"}`;
          break;
        case "sinking_ship":
          text = `TONĄCY LINIOWIEC  •  ${"♥".repeat(Math.max(0, s.hp))}  •  WSPINAJ SIĘ W GÓRĘ POKŁADU!`;
          break;
        case "sky_drop": {
          const t = m.shared.tiles;
          const wave = t[0] ?? 1, rem = (t[1] ?? 0) / 10, open = t[3] ?? 0;
          text = open
            ? "OTWARCIE SPADOCHRONÓW!"
            : `FALA ${wave}/3  •  ${s.origin === 1 ? "✓ MASZ SPADOCHRON!" : "ZŁAP LUB UKRADNIJ (LPM)!"}  •  ${rem.toFixed(1)} s  •  ${"♥".repeat(Math.max(0, s.hp))}`;
          fill = Math.min(1, Math.max(0, rem / 16));
          break;
        }
        case "derby":
          text = `DERBY  •  PANCERZ ${"◆".repeat(Math.max(0, s.hp))}  •  TRAFIENIA ${s.points}  •  SHIFT NITRO`;
          fill = Math.max(0, 1 - p.cool / 2.2);
          break;
        case "demolition":
          text = `WYBURZANIE  •  ${"♥".repeat(Math.max(0, s.hp))}  •  LPM DYNAMIT · SPACJA SKOK`;
          fill = Math.max(0, 1 - s.clock / 1.4);
          break;
        case "boss_prophunt":
          text =
            p.team === 2
              ? `ŁOWCA  •  ŁADUNKI ${"⚡".repeat(Math.max(0, s.hp))}  •  LPM UDERZ`
              : `UCIEKINIER  •  ${s.origin > 0 ? "UKRYTY JAKO PRZEDMIOT" : "POSTAĆ"}  •  SPACJA ZAMIANA`;
          fill = p.team === 2 ? s.hp / 6 : 1;
          break;
        case "bounty_hunt": {
          const tgt = state.find((q) => q.id === s.origin);
          const arrow = tgt
            ? "↑↗→↘↓↙←↖"[((Math.round((Math.atan2(tgt.x - p.x, p.z - tgt.z) * 4) / Math.PI) % 8) + 8) % 8]
            : "•";
          text = tgt
            ? `CEL: ${tgt.name} (${arrow})  •  ${s.points} pkt  •  ${"♥".repeat(Math.max(0, s.hp))}  •  LPM ATAK`
            : `ŁOWCA GŁÓW  •  ${s.points} pkt`;
          break;
        }
        case "roulette_gun":
          text = `ROSYJSKA RULETKA  •  KOMORY ${m.shared.tiles[2] ?? 6}/6  •  ${s.points} pkt`;
          break;
        case "defuse":
          text = `BOMBA: ${Math.max(0, s.charge).toFixed(1)} s  •  ${s.points} pkt`;
          fill = Math.min(1, Math.max(0, s.charge / 22));
          break;
        case "auction":
          text = `LICYTACJA ${m.shared.tiles[0] ?? 1}/5  •  ${s.points} pkt  •  ${s.origin} żetonów`;
          break;
        case "team_penalty": {
          const t = m.shared.tiles;
          const rG = t[0] ?? 0, bG = t[1] ?? 0, rK = t[2] ?? 0, bK = t[3] ?? 0;
          const sub = t[7] ?? 0, outcome = t[11] ?? 0;
          const isShooter = t[5] === p.id, isKeeper = t[6] === p.id;
          const role = isShooter
            ? "STRZELEC · WYBIERZ OKIENKO (WASD / KLIK) + LPM"
            : isKeeper
              ? "BRAMKARZ · RZUĆ SIĘ (WASD / KLIK) + LPM"
              : "KIBICUJESZ";
          const res = outcome === 1 ? "⚽ GOL!" : outcome === 2 ? "🧤 OBRONA!" : "";
          const series = Math.max(rK, bK) + (sub === 0 ? 1 : 0);
          text = `KARNE ${rG} : ${bG} (SERIA ${series}/5)  •  ${sub === 2 && res ? res : role}`;
          fill = sub === 0 ? Math.max(0, Math.min(1, (t[8] ?? 0) / 240)) : 1;
          break;
        }
        case "team_basket": {
          const b=m.shared.tiles,dist=Math.hypot((p.team===1?9.6:-9.6)-p.x,p.z);
          const blocked=dist>2.6&&state.some(q=>q.team!==p.team&&q.stun<=0&&Math.hypot(q.x-p.x,q.z-p.z)<1.5);
          const hint=b[2]===p.id?s.progress<2?"KOZŁUJ · ODEJDŹ 2 M":dist>7.5?"PODEJDŹ BLIŻEJ":blocked?"BLOK · WYMIŃ RYWALA":"LPM · RZUT ZA "+(dist>=5.3?3:2):b[6]?"WZNAWIAJĄ "+(b[6]===1?"CZERWONI":"NIEBIESCY"):"LPM · ODBIÓR";
          text=b[0]+" : "+b[1]+"  •  "+hint;
          break;
        }
        case "team_heist":
          text = `CZERWONI ${Math.round(m.shared.tiles[0] ?? 0)}  :  ${Math.round(m.shared.tiles[1] ?? 0)} NIEBIESCY`;
          break;
        case "team_bridge": {
          const goal = m.shared.tiles[2] || 12;
          text = `MOST  •  CZERWONI ${m.shared.tiles[0] ?? 0}/${goal}  :  ${m.shared.tiles[1] ?? 0}/${goal} NIEBIESCY  •  LPM KRADZIEŻ / SABOTAŻ`;
          break;
        }
        case "boss_dragon": {
          const maxHp = m.shared.tiles[3] || 24;
          const curHp = m.shared.tiles[2] ?? 0;
          text =
            p.team === 2
              ? `SMOK  •  HP ${curHp}/${maxHp}  •  LPM OGIEŃ · SPACJA KULA`
              : `RYCERZ  •  SMOK HP ${curHp}/${maxHp}  (LPM przy baliście)`;
          fill = curHp / maxHp;
          break;
        }
      }
  }
  if(m?.phase==="play" && p?.sim && !p.out && !p.spectator){
    const s=p.sim,ammo=s.ammo;
    if(ammo){
      const left=Math.max(0,2.6-Math.hypot(s.x-ammo.x,s.z-ammo.z));
      if(ammo.left===0 && !text.startsWith("ERUPCJA")){
        text="ZMIEŃ POZYCJĘ · "+left.toFixed(1)+" m DO PRZEŁADOWANIA";
        fill=1-left/2.6;
      }else if(ammo.left>0)text+=" · AMUNICJA "+ammo.left+"/"+ammo.size;
    }
    if(m.game==="boss_dragon" && p.team===1 && s.levels[1]>=2)
      text="ZMIEŃ BALISTĘ · SZUKAJ TURKUSOWEJ";
  }
  cue.classList.toggle(
    "safe",
    m?.game === "lunar" &&
      !!p?.sim &&
      Math.abs(p.sim.vx) < 2 &&
      Math.abs(p.sim.vy) < 2.5,
  );
  cue.classList.toggle("seat-stop", m?.phase === "play" && m.game === "death_chairs" && m.shared.tiles[1] === 1 && !p?.sim?.progress && !p?.out);
  cue.classList.toggle("sonar", m?.phase === "play" && m.game === "echo_hunt" && !p?.out);
  if (m?.game === "liars_court") text = "";
  if (cue.hidden === !!text) cue.hidden = !text;
  if (cue.textContent !== text) cue.textContent = text;
  if (text && cue.style.getPropertyValue("--fill") !== String(fill))
    cue.style.setProperty("--fill", String(fill));
  const showPenaltyPad =
    m?.phase === "play" &&
    m.game === "team_penalty" &&
    (m.shared.tiles[7] ?? -1) === 0 &&
    !!p &&
    !p.out &&
    (m.shared.tiles[5] === p.id || m.shared.tiles[6] === p.id);
  if (penaltyPad.hidden === showPenaltyPad) penaltyPad.hidden = !showPenaltyPad;
  if (showPenaltyPad && p?.sim) {
    const cur = p.sim.origin;
    penaltyButtons.forEach((btn, idx) =>
      btn.classList.toggle("picked", cur === idx),
    );
  }
  if (m?.phase === "play" && m.game === "liars_court" && !paused) {
    updateLiarsUi(m.shared, state, p?.spectator ? -1 : me, privateHand,
      data => socket.emit("liars", data));
  } else hideLiarsUi();
  if (m?.phase !== "play") lastGlassBroken = 0;
  if (m?.phase === "play" && m.game === "dalgona" && !paused) {
    updateDalgonaUi(
      true,
      m.elapsed,
      m.seed,
      me,
      state,
      (data) => socket.emit("dalgona", data),
      (kind) =>
        sfx(
          kind === "pop"
            ? "score"
            : kind === "break"
              ? "eliminate"
              : kind,
        ),
    );
  } else {
    hideDalgonaUi();
  }
  if (
    m?.phase === "play" &&
    (m.game === "roulette_gun" || m.game === "defuse" || m.game === "auction") &&
    !paused
  ) {
    updateTacticsUi(
      m.game,
      true,
      m.elapsed,
      m.seed,
      me,
      m.shared.tiles,
      state,
      (data) => socket.emit("tactics", data),
      (kind) => sfx(kind),
    );
  } else {
    hideTacticsUi();
  }
}
const penaltyPad = document.createElement("div");
penaltyPad.className = "penalty-pad";
penaltyPad.hidden = true;
const penaltyDefs: [number, string, string][] = [
  [0, "↖ Lewy górny", ""],
  [2, "● Środek", "p-center"],
  [1, "↗ Prawy górny", ""],
  [3, "↙ Lewy dolny", ""],
  [4, "↘ Prawy dolny", ""],
];
const penaltyButtons: HTMLButtonElement[] = [];
for (const [zone, label, cls] of penaltyDefs) {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = label;
  if (cls) b.className = cls;
  b.onclick = (e) => {
    e.stopPropagation();
    socket.emit("input", { keys: [], taps: ["KeyF"], aim: 10 + zone });
  };
  penaltyPad.append(b);
  penaltyButtons[zone] = b;
}
$("#hud").append(penaltyPad);
const point = new T.Vector3();
let lastGlassBroken = 0;
const reducedMotion=matchMedia("(prefers-reduced-motion: reduce)");
const focusPoint=new T.Vector3(),upAxis=new T.Vector3(0,1,0);
const lanes=new Map<number,number>();
function establishArena(m:Match, now:number){
  if(m.phase!=="countdown"||m.game==="echo_hunt"||reducedMotion.matches)return;
  // The actual gameplay camera determines the centre even on moving tracks.
  const sec=m.elapsed+Math.min(.22,(now-lastPacket)/1000);
  const k=1-T.MathUtils.smoothstep(sec,0,2.52);
  if(k<=0)return;
  camera.getWorldDirection(focusPoint);
  const distance=focusPoint.y<-.17?Math.min(32,Math.max(3,(camera.position.y-.5)/-focusPoint.y)):6;
  focusPoint.multiplyScalar(distance).add(camera.position);
  camera.position.sub(focusPoint).applyAxisAngle(upAxis,.59*k).multiplyScalar(1+.14*k);
  camera.position.y+=k*Math.min(distance*.24,4);
  camera.position.add(focusPoint);
  camera.lookAt(focusPoint);
  camera.updateMatrixWorld();
}
let previous = performance.now();
renderer.setAnimationLoop((now) => {
  if (document.hidden || ((!playing || paused) && now - previous < 1000 / 45))
    return;
  const dt = Math.max(0, Math.min(0.1, (now - previous) / 1000));
  previous = now;
  waves(now * 0.001);
  direct(match, state, me, now * 0.001, dt);
  stage(
    match,
    state.find((p) => p.id === match?.holder),
  );
  updateCouncil(
    match,
    match?.phase === "council" ? state.map((p) => p.id) : [],
    now * 0.001,
    dt,
  );
  harbour(match, dt, now * 0.001);
  const visibleState = renderState(now);
  visibleById.fill(undefined);
  for (const p of visibleState) visibleById[p.id] = p;
  const smoothMatch =
    match?.phase === "play" && isEvent(match.game) && !paused
      ? {
          ...match,
          elapsed: Math.max(
            0,
            match.elapsed -
              Math.max(
                0,
                Math.min(0.03333, 0.03333 - (now - lastPacket) / 1000),
              ),
          ),
        }
      : match;
  const mode = eventView(smoothMatch, (match?.special==="glove" || match?.special==="tournament")?visibleState.filter(p=>!p.spectator):visibleState, me, dt);
  if(match)establishArena(match,now);
  const local = state.find((p) => p.id === me);
  showCue(match, local);
  const score = match?.silent ? "—" : String(local?.score ?? 0);
  if (scoreDisplay.textContent !== score) scoreDisplay.textContent = score;
  if (!playing) {
    camera.position.set(-1.25, 4.6, 15);
    camera.lookAt(-1.25, 1.02, 0);
    camera.zoom = 1;
    camera.fov =
      2 *
      T.MathUtils.radToDeg(
        Math.atan(Math.max(1.95, 3.8 / camera.aspect) / 15.4),
      );
    camera.updateProjectionMatrix();
  }
  // Offset only the displayed lane of overlapping opponents, never the local runner.
  lanes.clear();
  if (match?.game === "lava") {
    const runners = state
      .slice()
      .sort((a, b) => (a.id === me ? -1 : b.id === me ? 1 : a.id - b.id));
    for (const runner of runners) {
      const neighbors = runners.filter(
        (q) => lanes.has(q.id) && Math.abs(q.x - runner.x) < 0.61,
      );
      let lane = runner.z;
      for (const delta of [0, 0.9, -0.9, 1.8, -1.8, 2.7, -2.7]) {
        const candidate = runner.z + delta;
        if (
          Math.abs(candidate) <= 3.32 &&
          neighbors.every((q) => Math.abs(lanes.get(q.id)! - candidate) > 0.76)
        ) {
          lane = candidate;
          break;
        }
      }
      lanes.set(runner.id, lane);
    }
  }
  stands.forEach(
    (s, i) => (s.visible = i < (match?.phase==="results"&&match.special==="glove"?2:state.length) && match?.phase !== "council"),
  );
  const inCouncil = match?.phase === "council" && !!match.council;
  const champions =
    match?.phase === "results" ||
    match?.phase === "awards" ||
    match?.phase === "final"
      ? ranking(match.phase === "final" || match.phase === "awards")
      : null;
  for (let i = 0; i < models.length; i++) {
    const m = models[i],
      p = visibleById[i];
    m.wear(
      match?.ceremony?.champions.includes(i) && p?.hat===1 ? 0 : p?.hat ?? (i === 0 ? gear.selectedIndex : i),
      p?.scarf ?? 0,
      p?.suit ?? 0,
      p?.pack ?? 0,
      p?.color ?? (i === 0 && !playing ? colorPick : 0),
    );
    if (p) syncPlayerColor(i, m.color);
    if (inCouncil && match?.council) {
      const seatIdx = p ? state.findIndex((q) => q.id === p.id) : -1;
      m.marker.visible = false;
      m.root.visible = seatIdx >= 0;
      if (!m.root.visible || !p) {
        m.label.hidden = true;
        continue;
      }
      const seat = seatPosition(seatIdx, state.length);
      const isPicker = p.id === match.council.pickerId;
      m.root.scale.setScalar(0.84);
      m.root.position.set(seat.x, 0.88-drop(match.council), seat.z);
      m.root.rotation.order = "YXZ";
      m.root.rotation.y = seat.face;
      m.sit(now * 0.001, isPicker && (match.council.step === "focus" || match.council.step === "pick"));
      // Show floating name tag during slalom intro or above the chosen picker
      const showTag =
        match.council.step === "intro" ||
        (isPicker && (match.council.step === "focus" || match.council.step === "pick"));
      if (showTag) {
        point.set(seat.x, 1.98, seat.z).project(camera);
        if (point.z <= 1 && Math.abs(point.x) <= 0.96 && Math.abs(point.y) <= 0.92) {
          m.label.hidden = false;
          const cls = [i === me ? "me" : "", isPicker ? "carrier" : ""]
            .filter(Boolean)
            .join(" ");
          if (m.label.className !== cls) m.label.className = cls;
          const tagTxt = isPicker ? `🕯 ${p.name}` : p.name;
          if (m.label.textContent !== tagTxt) m.label.textContent = tagTxt;
          placeLabel(m.label, point.x, point.y);
        } else {
          m.label.hidden = true;
        }
      } else {
        m.label.hidden = true;
      }
      continue;
    }
    if (champions) {
      const j = p ? champions.indexOf(p) : -1;
      m.label.hidden = true;
      m.marker.visible = false;
      m.root.visible = j >= 0 && j < 3 && !(match?.silent && match.phase==="awards");
      if (!m.root.visible) continue;
      const t = (now - podiumTime) / 1000;
      const stand = stands[j];
      const rank = champions.findIndex((q) =>
        match?.phase === "final" ? q.score === p!.score : q.gain === p!.gain,
      );
      const isAwardsSuspense = match?.phase === "awards";
      const isDramaticFinal = match?.phase === "final" && !match.challenge && (match.total ?? 1) > 1;
      const delay = isDramaticFinal
        ? rank === 0
          ? 2.2
          : rank === 1
            ? 0.95
            : 0.35
        : 0.2 * (2 - j);
      const u = isAwardsSuspense
        ? 0.35
        : Math.min(1, Math.max(0, (t - delay) / 0.8));
      stand.children.slice(2).forEach((bar, i) => {
        bar.visible = !isAwardsSuspense && i <= rank;
        bar.position.x = (i - rank / 2) * 0.21;
      });
      const targetH = isAwardsSuspense ? 0.52 : [1.65, 1.08, 0.65][rank];
      stand.scale.y = 0.02 + targetH * (1 - (1 - u) ** 3);
      m.root.scale.setScalar(0.91);
      m.root.rotation.order = "YXZ";
      m.root.rotation.y = 0.23 + 0.14 * Math.sin(t * 2 + j);
      m.animate(dt, 0, false, 0, 0, 0);
      const start = isAwardsSuspense
        ? 999
        : isDramaticFinal
          ? delay + 0.75
          : 1.3 + rank * 0.35;
      const lift =
        t > start ? m.celebrate(p!.win ?? 0, t - start) * 0.91 : 0;
      m.root.position.set(stand.position.x, stand.scale.y + 0.62 + lift, 0);
      if (t > start) {
        const kind = p!.trail || (rank === 0 ? 3 : 0);
        if (kind)
          trailFx.aura(
            50 + i,
            kind,
            stand.position.x,
            stand.scale.y + 0.05,
            0,
            dt,
            now * 0.001,
          );
      }
      m.marker.visible = false;
      continue;
    }
    if (
      mode &&
      ((mode === "echo_hunt" && (i === me || p?.echoHidden || local?.out)) || isFpp(mode) ||
       ["curl", "shield", "forge", "echo", "lunar", "bow"].includes(mode))
    ) {
      m.root.visible = m.marker.visible = false;
      m.label.hidden = true;
      continue;
    }
    if (
      mode &&
      ["deep", "rally", "stack", "tron", "bumper", "derby", "fishing", "balloon","corsairs"].includes(mode) ||
      (mode === "boss_prophunt" && !!p?.sim && p.sim.origin > 0)
    ) {
      m.root.visible = m.marker.visible = false;
      m.label.hidden = true;
      if (p && !p.out) {
        point
          .set(
            mode === "stack" ? p.sim!.origin + p.x : p.x,
            (mode === "fishing" ? 0.55 : p.y) + (mode === "stack" ? 0.9 : 1.15),
            p.z,
          )
          .project(camera);
        if (point.z <= 1 && Math.abs(point.x) <= 1 && Math.abs(point.y) <= 1) {
          m.label.hidden = false;
          const cls = i === me ? "me" : "";
          if (m.label.className !== cls) m.label.className = cls;
          const name=i===me?"TY":p.name;
          if(m.label.textContent!==name)m.label.textContent=name;
          m.label.hidden=!name;
          placeLabel(m.label, point.x, point.y);
        }
      }
      continue;
    }
    const was = m.root.visible;
    m.label.hidden = !p || p.out;
    m.marker.visible = false;
    m.root.visible = playing ? !!p && !p.out : i < 3;
    if (!m.root.visible) continue;
    if (p) {
      if ((mode === "boss_sniper" || mode === "boss_dragon") && p.team === 2) {
        m.root.visible = m.marker.visible = false;
        if (mode === "boss_dragon") {
          point.set(p.x, p.y + 1.5, p.z).project(camera);
          if (point.z <= 1 && Math.abs(point.x) <= 1 && Math.abs(point.y) <= 1) {
            m.label.hidden = false;
            m.label.className = i===me?"me":"team2";
            m.label.textContent = i===me?"TY":p.name;
            placeLabel(m.label, point.x, point.y);
          } else m.label.hidden = true;
        } else m.label.hidden = true;
        continue;
      }
      m.setTeam(i===me?3:p.team);
      if (
        mode === "ski" &&
        i !== me &&
        local &&
        !local.out &&
        Math.abs(local.x - p.x) < 0.61
      ) {
        m.root.visible = m.marker.visible = false;
        m.label.hidden = true;
        continue;
      }
      const size =
        mode === "boss_titan" && p.team === 2
          ? 1.55
          : mode === "depot" ||
              mode === "sniper" ||
              mode === "team_paint" ||
              mode === "duel"
            ? 0.62
            : match?.game === "lava"
              ? 0.71
              : 0.69;
      const seatLift = mode === "liars_court" ? .28 : 0;
      point.set(p.x, p.y + seatLift - 0.68 * (1 - size), lanes.get(i) ?? p.z);
      m.root.position.lerp(
        point,
        !was || point.distanceTo(m.root.position) > 2
          ? 1
          : 1 - Math.exp(-dt * 23),
      );
      m.root.rotation.order = "YXZ";
      const turn = p.face - m.root.rotation.y;
      m.root.rotation.y +=
        Math.atan2(Math.sin(turn), Math.cos(turn)) *
        (was ? 1 - Math.exp(-dt * 20) : 1);
      const racing = match?.game === "lava";
      m.label.hidden = false;
      const ducking =
        (mode === "blade" || mode === "laser") && (p.sim?.charge ?? 0) > 0;
      m.root.scale.set(
        size * (ducking ? 1.15 : 1),
        size *
          (ducking ? 0.52 : 1 - Math.min(0.18, Math.max(0, p.stun) * 0.35)),
        size * (ducking ? 1.15 : 1),
      );
      m.marker.scale.setScalar(i===me?1.27+.09*Math.sin(now*.006):size);
      const moveSpeed = mode && was && dt>0 ? Math.min(9,point.distanceTo(m.root.position)*23) : p.speed;
      const inAir = mode === "supper" ? !!p.sim?.clock : mode === "climb" ? !!p.sim?.fall : p.y > 0.76;
      m.animate(
        dt,
        moveSpeed,
        inAir,
        p.punch,
        p.stun,
        p.dash,
        p.tumble,
      );
      if (
        i === me &&
        !inAir &&
        p.stun <= 0 &&
        (match?.phase === "play" || match?.phase === "lobby") &&
        mode !== "tug"
      ) {
        stepSound(match.phase === "lobby" ? "lobby" : match.game, moveSpeed, now * 0.001);
      }
      if ((mode === "death_chairs" && (p.sim?.progress ?? 0) > 0) || mode === "liars_court")
        m.sit(now * 0.001, false);
      if (mode === "echo_hunt" || (mode === "death_chairs" && p.sim?.fall)) {
        m.label.hidden = true;
        m.marker.visible = false;
        continue;
      }
      if (p.trail && was && dt > 0) {
        const prev = trailPrev.get(i);
        if (prev) {
          const vx = (m.root.position.x - prev.x) / dt,
            vz = (m.root.position.z - prev.z) / dt,
            v = Math.hypot(vx, vz);
          if (v > 1.6 && v < 24)
            trailFx.run(
              i,
              p.trail,
              m.root.position.x,
              m.root.position.y - 0.6 * size,
              m.root.position.z,
              vx,
              vz,
              dt * Math.min(1.4, v / 5),
              size * 1.3,
            );
          prev.copy(m.root.position);
        } else trailPrev.set(i, m.root.position.clone());
      } else trailPrev.delete(i);
      m.marker.visible =
        (racing || m.marker.visible || p.team > 0) &&
        (i === me || p.team > 0);
      if (mode)
        m.marker.visible =
          (i === me || p.team > 0) &&
          mode !== "depot" &&
          mode !== "sniper" &&
          mode !== "team_paint" &&
          mode !== "duel" &&
          mode !== "climb";
      if (racing || mode) m.marker.position.y = mode==="supper"?p.y-.57:0.095;
      if(i===me&&!mode&&!racing)m.marker.visible=true;
      if (mode === "depot" && p.sim!.guard > 0 && Math.sin(now * 0.023) > 0.25)
        m.root.scale.multiplyScalar(0.84);
      const label = (match?.phase==="play"||match?.phase==="countdown") && i===me
        ? "TY"+(i===match.holder?" · 💣"+match.fuse:"")
        : match?.special==="mask"&&(match.phase==="play"||match.phase==="countdown")?""
        : match?.phase === "play"
          ? i === match.holder
            ? `${p.name} · 💣${match.fuse}`
            : p.name
          : p.name + (state[0]?.id === i && !solo ? " ♛" : "");
      if (m.label.textContent !== label) m.label.textContent = label;
      const cls = [
        i === me ? "me" : "",
        i === match?.holder ? "carrier" : "",
        p.team === 1 ? "team1" : p.team === 2 ? "team2" : "",
      ]
        .filter(Boolean)
        .join(" ");
      if (m.label.className !== cls) m.label.className = cls;
      // In 3rd-person over-the-shoulder shooters hide only local player's own name tag right in front of camera
      const tppSelf =
        i === me &&
        (mode === "depot" ||
          mode === "sniper" ||
          mode === "team_paint" ||
          mode === "duel");
      if (!label || tppSelf) {
        m.label.hidden = true;
        continue;
      }
      point.copy(m.root.position);

      point.y += i === match?.holder ? 1.85 : mode === "boss_titan" && p.team === 2 ? 2.4 : 1.18;
      point.project(camera);
      if (point.z > 1 || Math.abs(point.x) > 1 || Math.abs(point.y) > 1) {
        m.label.hidden = true;
      } else {
        placeLabel(m.label, point.x, point.y);
      }
    } else {
      m.root.scale.setScalar(1);
      m.root.position.set([0.48, -0.68, 1.77][i], 0.68, i ? -1.28 : 0.65);
      m.root.rotation.y =
        [-0.36, 0.38, -0.55][i] + Math.sin(now * 0.0006 + i) * 0.09;
      m.animate(dt, 0, false, 0, 0, 0);
      m.marker.visible = false;
    }
  }
  if (document.body.dataset.twist === "eclipse") {
    const focus = models[me]?.root;
    if (focus?.visible && !local?.out) point.copy(focus.position).project(camera);
    else point.set(0, 0, 0);
    const onScreen = Math.abs(point.x) <= 1 && Math.abs(point.y) <= 1 && Math.abs(point.z) <= 1;
    const x = onScreen ? Math.round((point.x + 1) * innerWidth / 2) : innerWidth / 2;
    const y = onScreen ? Math.round((1 - point.y) * innerHeight / 2) : innerHeight / 2;
    eclipse.style.transform = `translate3d(${x}px, ${y}px, 0)`;
  }
  if (!playing) {
    for (const a of sparks) a.life = 0;
    sparkMesh.count = 0;
    trailFx.clear();
  } else {
    let activeSparks = 0;
    for (const a of sparks) {
      if (a.life <= 0) continue;
      a.life -= dt;
      if (a.life <= 0) continue;
      a.p.addScaledVector(a.v, dt);
      a.v.y -= 19 * dt;
      sparkDummy.position.copy(a.p);
      sparkDummy.scale.setScalar(a.life * 0.24);
      sparkDummy.updateMatrix();
      sparkMesh.setMatrixAt(activeSparks, sparkDummy.matrix);
      sparkMesh.setColorAt(activeSparks, sparkCol.setHex(a.c));
      activeSparks++;
    }
    sparkMesh.count = activeSparks;
    if (activeSparks > 0) {
      sparkMesh.instanceMatrix.clearUpdateRanges();
      sparkMesh.instanceMatrix.addUpdateRange(0, activeSparks * 16);
      sparkMesh.instanceMatrix.needsUpdate = true;
      if (sparkMesh.instanceColor) {
        sparkMesh.instanceColor.clearUpdateRanges();
        sparkMesh.instanceColor.addUpdateRange(0, activeSparks * 3);
        sparkMesh.instanceColor.needsUpdate = true;
      }
    }
  }
  trailFx.setDensity(qualitySelect.value === "low" ? 0.45 : 1);
  trailFx.update(dt, now * 0.001, renderer.domElement.height);

  renderChampion(now*.001);
  render(now);
  if (closet && match?.phase === "lobby" && !paused)
    wardrobe(
      me,
      [
        gear.selectedIndex,
        scarf.selectedIndex,
        suit.selectedIndex,
        pack.selectedIndex,
        trail.selectedIndex,
        victory.selectedIndex,
        colorPick,
      ],
      dt,
      now * 0.001,
    );
});
