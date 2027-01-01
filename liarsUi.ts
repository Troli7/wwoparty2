import "./liars.css";
import type { board } from "./festival";
import { courtPhase, courtRanks } from "./liars";

type Player = { id: number; name: string; out: boolean; sim?: { hp: number } };
type Send = (data: unknown) => void;

const initials = ["A", "K", "Q", "★"];
const emblems = [
  "M24 2C21 10 5 17 5 28C5 37 15 41 22 33L17 45H31L26 33C33 41 43 37 43 28C43 17 27 10 24 2Z",
  "M5 14L16 23L24 7L32 23L43 14L38 34H10ZM10 37H38V41H10ZM21 3H27V8H21ZM2 9H8V15H2ZM40 9H46V15H40Z",
  "M24 2L33 13L27 22L37 19L44 9L38 34H10L4 9L11 19L21 22L15 13ZM10 37H38V41H10ZM19 27L24 32L29 27L24 23Z",
  "M9 34Q8 14 4 14Q13 8 20 20Q21 7 32 6Q26 14 30 20Q36 11 44 14Q38 22 38 34L31 29L24 35L17 29ZM10 37H38V41H10ZM2 8H7V13H2ZM32 2H37V7H32ZM41 8H46V13H41Z",
];

function add(parent: HTMLElement, cls: string, label = "") {
  const el = document.createElement("div");
  el.className = cls;
  el.textContent = label;
  parent.append(el);
  return el;
}

function button(parent: HTMLElement, cls: string, label: string, click: () => void) {
  const el = document.createElement("button");
  el.className = cls;
  el.type = "button";
  el.textContent = label;
  el.onclick = click;
  parent.append(el);
  return el;
}

function printCard(el: HTMLElement, value: number) {
  el.dataset.rank = String(value);
  add(el, "lc-index", initials[value]);
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 48 48");
  svg.setAttribute("aria-hidden", "true");
  const path = document.createElementNS(ns, "path");
  path.setAttribute("d", emblems[value]);
  path.setAttribute("fill-rule", "evenodd");
  svg.append(path);
  el.append(svg);
  add(el, "lc-face", courtRanks[value]);
}

class CourtUI {
  root = add(document.body, "lc-court");
  clock = add(this.root, "lc-clock");
  selected = new Set<number>();
  selectionKey = "";
  drawKey = "";
  pending = false;
  send: Send = () => {};

  constructor() {
    this.root.onkeydown = e => {
      if (e.code === "Space" || e.code === "Enter") e.stopPropagation();
    };
  }

  update(a: number[], players: Player[], id: number, hand: number[], send: Send) {
    this.send = send;
    const [actor, rank, turn, left, claimant, count, phase, penalty, winner] = a;
    const name = (player: number) => players.find(p => p.id === player)?.name || "Gracz";
    const me = players.find(p => p.id === id);
    const hp = me?.sim?.hp ?? 0;
    const last = phase === courtPhase.last;
    const verdict = phase === courtPhase.lie || phase === courtPhase.truth;
    const mine = actor === id && !me?.out && hp > 0 && !verdict && phase !== courtPhase.done;
    const key = [id, rank, ...hand].join("/");
    if (key !== this.selectionKey || verdict || last) {
      this.selected.clear();
      this.selectionKey = key;
    }
    const seconds = left.toFixed(1) + " s";
    if (this.clock.textContent !== seconds) this.clock.textContent = seconds;
    this.clock.classList.toggle("lc-urgent", left <= 2 && mine);
    this.clock.style.setProperty("--remaining", String(Math.min(1, left / (last ? 4 : 7))));
    const drawKey = JSON.stringify([key, turn, phase, hp, mine, winner, name(actor), name(claimant)]);
    if (this.drawKey === drawKey) return;
    this.drawKey = drawKey;
    this.pending = false;
    this.root.replaceChildren();
    this.root.classList.toggle("lc-mine", mine);
    const top = add(this.root, "lc-top");
    top.setAttribute("role", "status");
    const goal = add(top, "lc-goal");
    add(goal, "lc-caption", "Figura");
    add(goal, "lc-rank", courtRanks[rank]);
    const status = add(top, "lc-status");
    if (verdict) {
      add(status, "lc-title", phase === courtPhase.lie ? "Kłamstwo!" : "Mówi prawdę!");
      add(status, "lc-claim", name(penalty) + " traci życie");
      const reveal = add(top, "lc-reveal");
      for (const card of a.slice(9)) {
        const el = add(reveal, "lc-card");
        printCard(el, card);
        if (card !== 3 && card !== rank) el.classList.add("lc-false");
      }
    } else if (phase === courtPhase.done) {
      add(status, "lc-title", winner < 0 ? "Koniec czasu" : "Wygrywa " + name(winner));
      return;
    } else {
      add(status, "lc-title", mine ? (last ? "Ostatnia szansa!" : "Twój ruch") : "Ruch · " + name(actor));
      const claim = name(claimant) + "  ·  " + count + " × " + courtRanks[rank];
      add(status, "lc-claim", last ? claim + "  ·  ostatnie!" : count ? claim :
        "Zagraj 1–3 karty. Joker pasuje zawsze.");
      top.append(this.clock);
    }

    if (!me || me.out || hp <= 0 || !hand.length) return;
    const controls = add(this.root, "lc-controls");
    const health = add(controls, "lc-health");
    health.setAttribute("aria-label", "Życia " + hp + " z 3");
    add(health, "lc-caption", "Życia");
    add(health, "lc-hearts", "♥".repeat(hp) + "♡".repeat(3 - hp));
    const row = add(controls, "lc-hand");
    const actions = add(controls, "lc-actions");
    const submit = (action: string) => {
      if (this.pending || !mine) return;
      this.pending = true;
      refresh();
      this.send(action === "play" ? { action, cards: [...this.selected], turn } : { action, turn });
    };
    const primary = button(actions, "lc-play", "", () => submit(last ? "pass" : "play"));
    const check = button(actions, "lc-check", "Sprawdzam", () => submit("check"));
    const cards = hand.map((card, i) => {
      const el = button(row, "lc-card", "", () => {
        if (this.selected.has(i)) this.selected.delete(i);
        else if (this.selected.size < 3) this.selected.add(i);
        refresh();
      });
      printCard(el, card);
      const match = card === rank || card === 3;
      el.classList.toggle("lc-match", match);
      el.setAttribute("aria-label", courtRanks[card] + (match ? ", pasuje" : ", blef"));
      return el;
    });
    const refresh = () => {
      cards.forEach((card, i) => {
        const selected = this.selected.has(i);
        card.setAttribute("aria-pressed", String(selected));
        card.disabled = this.pending || last || verdict || (!selected && this.selected.size >= 3);
      });
      primary.textContent = last ? "Uznaj wygraną" : this.selected.size ? "Zagraj (" + this.selected.size + ")" : "Wybierz 1–3";
      primary.disabled = !mine || this.pending || (!last && !this.selected.size);
      check.disabled = !mine || this.pending || !count;
    };
    refresh();
  }
}

let ui: CourtUI | undefined;
export function updateLiarsUi(b: ReturnType<typeof board>, players: Player[], myId: number, hand: number[], send: Send) {
  if (!b.tiles.length) return hideLiarsUi();
  (ui ??= new CourtUI()).update(b.tiles, players, myId, hand, send);
}

export function hideLiarsUi() {
  ui?.root.remove();
  ui = undefined;
}
