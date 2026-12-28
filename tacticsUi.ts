export type TacticsSend = (data: {
  action: string;
  targetId?: number;
  amount?: number;
}) => void;

export type TacticsPlayerView = {
  id: number;
  name: string;
  color?: number;
  out: boolean;
  sim?: { origin: number; progress: number; points: number; hp: number; charge: number; levels: number[] };
};

type Sound = (kind: "click" | "shot" | "score" | "eliminate" | "coin") => void;
const chests = [
  "💰 Złota Skrzynia (+40 pkt)", "👑 Skarb Króla (+60 pkt)",
  "🪙 Kradzież Żetonów (+25 żet.)", "💀 Przeklęta Pułapka (-20 pkt)",
  "🔑 Złoty Klucz (+50 pkt)",
];
const wires = ["Czerwony", "Niebieski", "Złoty", "Zielony"];

function wireOrder(seed: number, id: number, stage: number) {
  // Walk the 24 permutations with a coprime stride so consecutive stages differ.
  let hash = seed ^ Math.imul(id + 1, 0x9e3779b1);
  hash = Math.imul(hash ^ (hash >>> 16), 0x45d9f3b);
  let index = (((hash ^ (hash >>> 16)) >>> 0) % 24 + stage * 7) % 24;
  const pool = [0, 1, 2, 3];
  return [4, 3, 2].map(n => {
    const color = pool.splice(index % n, 1)[0];
    index = Math.floor(index / n);
    return color;
  });
}

function add(parent: HTMLElement, cls: string, label = "") {
  const el = document.createElement("div");
  el.className = cls;
  el.textContent = label;
  parent.append(el);
  return el;
}

function button(parent: HTMLElement, label: string, click: () => void, cls = "") {
  const el = document.createElement("button");
  el.type = "button";
  el.className = cls;
  el.textContent = label;
  el.onclick = click;
  parent.append(el);
  return el;
}

function setText(el: HTMLElement, value: string) {
  if (el.textContent !== value) el.textContent = value;
}

class Overlay {
  root = add(document.body, "tactics");
  elapsed = 0;
  key = "";
  turn = "";
  pending = false;
  step = 0;
  bid = 0;
  target?: number;
  clock?: HTMLElement;
  fuses = new Map<number, HTMLElement>();
  flash = add(this.root, "tc-feedback");

  constructor(readonly game: string, readonly seed: number, readonly id: number,
    public send: TacticsSend, public sound?: Sound) {
    this.flash.setAttribute("role", "status");
    this.root.dataset.game = game;
  }

  update(t: number[], players: TacticsPlayerView[]) {
    const me = players.find(p => p.id === this.id);
    const rivals = players.filter(p => !p.out && p.id !== this.id);
    const sim = me?.sim;
    const bomb = this.game === "defuse";
    const gun = this.game === "roulette_gun";
    const turn = bomb ? String(sim?.origin) : t[0] + "/" + t[1];
    if (this.turn !== turn) {
      this.turn = turn;
      this.pending = false;
      this.step = this.bid = 0;
    }
    const key = JSON.stringify([
      players.map(p => [p.id, p.name, p.out]),
      bomb ? sim?.origin : gun ? t.slice(0, 6) :
        [t[0], t[1], t[2], t[4], t[5], sim?.origin, sim?.points, sim?.levels[1]],
    ]);
    if (key !== this.key) {
      const firstFire = gun && t[1] === 1 && t[4] && this.lastOutcome !== t[4];
      this.lastOutcome = t[1] === 1 ? t[4] : 0;
      this.key = key;
      this.root.replaceChildren(this.flash);
      this.clock = undefined;
      this.fuses.clear();
      const name = (id: number) => players.find(p => p.id === id)?.name;
      if (gun) {
        this.roulette(t, name, !!me && !me.out, rivals);
        if (firstFire) this.sound?.(t[4] === 2 ? "shot" : "click");
      } else if (bomb) {
        this.defuse(players, rivals, me);
      } else {
        this.auction(t, name(t[4]), me);
      }
    }
    if (this.clock) {
      const seconds = Math.max(0, bomb ? sim?.charge ?? 0 : (t[gun ? 6 : 3] ?? 0) / 60);
      setText(this.clock, (bomb ? "💣 " : "") + seconds.toFixed(1) + " s");
      this.clock.classList.toggle("tc-danger", seconds < 5);
    }
    if (bomb) for (const p of players) {
      const fuse = this.fuses.get(p.id)!;
      setText(fuse, p.out ? "💥" : p.sim ? Math.max(0, p.sim.charge).toFixed(1) + " s" : "—");
      fuse.classList.toggle("tc-danger", !p.out && (p.sim?.charge ?? Infinity) < 5);
    }
  }

  private lastOutcome = 0;

  private submit(panel: HTMLElement, data: Parameters<TacticsSend>[0]) {
    if (this.pending) return;
    this.pending = true;
    panel.querySelectorAll("button,input").forEach(el => el.setAttribute("disabled", ""));
    this.send(data);
  }

  private roulette(t: number[], name: (id: number) => string | undefined,
    alive: boolean, rivals: TacticsPlayerView[]) {
    const [active, phase, chambers, bullets, outcome, target] = t;
    const bar = add(this.root, "tc-card tc-top tc-row");
    add(bar, "", "🔫 Komory: " + chambers + " / 6 · Naboje: " + bullets);
    add(bar, "tc-gold", active === this.id ? "Twój ruch!" : "Ruch: " + (name(active) ?? "—"));
    this.clock = add(bar, "tc-time");
    if (phase === 1 && outcome) {
      const bang = outcome === 2;
      const result = add(this.root, "tc-card tc-center tc-result " + (bang ? "tc-red" : ""));
      add(result, "", bang ? "💥 BANG! Wyeliminowany!" : "CLICK! Pusta komora!");
      add(result, "tc-label", name(target) ?? "");
    } else if (phase === 0 && active === this.id && alive && !this.pending) {
      const panel = add(this.root, "tc-card tc-bottom");
      button(panel, "🔫 Strzel w siebie (+2 pkt przy pustej, dodatkowy ruch)",
        () => this.submit(panel, { action: "shoot_self" }), "tc-primary");
      const row = add(panel, "tc-row");
      for (const p of rivals) button(row, "🎯 Strzel w " + p.name,
        () => this.submit(panel, { action: "shoot_rival", targetId: p.id }));
    }
  }

  private defuse(players: TacticsPlayerView[], rivals: TacticsPlayerView[], me?: TacticsPlayerView) {
    const list = add(this.root, "tc-card tc-list");
    add(list, "tc-label", "Gorąca linia");
    for (const p of players) {
      const row = add(list, "tc-fuse");
      add(row, p.id === this.id ? "tc-gold" : "", p.name);
      this.fuses.set(p.id, add(row, "tc-time"));
    }
    if (!me?.sim || me.out) return;
    const panel = add(this.root, "tc-card tc-bottom tc-bench");
    const stage = me.sim.origin;
    const head = add(panel, "tc-row");
    add(head, "tc-label", "Etap " + (stage + 1));
    this.clock = add(head, "tc-time tc-digital");
    const order = wireOrder(this.seed, this.id, stage);
    const strip = add(panel, "tc-row tc-order");
    const leds = order.map((color, i) => {
      if (i) add(strip, "", "→");
      return add(strip, "tc-wire-" + color);
    });
    const refresh = () => leds.forEach((led, i) => {
      led.textContent = (i < this.step ? "✓ " : "● ") + wires[order[i]];
      led.classList.toggle("tc-next", i === this.step);
    });
    refresh();
    const row = add(panel, "tc-wires");
    wires.forEach((label, color) => {
      button(row, label, () => {
        if (this.pending) return;
        if (order[this.step] !== color) {
          this.step = 0;
          this.submit(panel, { action: "defuse_fail" });
          this.sound?.("eliminate");
          this.notify("Błędny przewód!", true);
        } else {
          this.step++;
          this.sound?.("click");
          if (this.step === 3) {
            this.submit(panel, { action: "defuse_stage", targetId: this.target });
            this.sound?.("score");
            this.notify("+7s · Sabotaż -2s!", false);
          }
        }
        refresh();
      }, "tc-wire-" + color).disabled = this.pending;
    });
    if (!rivals.some(p => p.id === this.target)) this.target = rivals[0]?.id;
    if (!rivals.length) return;
    const pills = add(panel, "tc-row tc-pills");
    add(pills, "tc-label", "Sabotaż −2 s");
    for (const p of rivals) {
      const pill = button(pills, p.name, () => {
        this.target = p.id;
        pills.querySelector('[aria-pressed="true"]')?.setAttribute("aria-pressed", "false");
        pill.setAttribute("aria-pressed", "true");
      });
      pill.setAttribute("aria-pressed", String(this.target === p.id));
      pill.disabled = this.pending;
    }
  }

  private notify(message: string, error: boolean) {
    this.flash.textContent = message;
    this.flash.classList.toggle("tc-red", error);
    this.flash.getAnimations().forEach(a => a.cancel());
    this.flash.animate([{ opacity: 1 }, { opacity: 1, offset: .65 }, { opacity: 0 }], 1150);
  }

  private auction(t: number[], winner?: string, me?: TacticsPlayerView) {
    const [round, phase, kind, , , price] = t;
    const panel = add(this.root, "tc-card tc-center tc-auction");
    const head = add(panel, "tc-row");
    add(head, "tc-label", "Licytacja Cieni · Runda " + round + " / 5");
    this.clock = add(head, "tc-time");
    add(panel, "tc-chest" + (kind === 3 ? " tc-red" : ""), chests[kind]);
    const sim = me?.sim;
    const chips = Math.max(0, Math.floor(sim?.origin ?? 0));
    if (sim) add(panel, "tc-gold", "🪙 " + chips + " żet.   ·   " + sim.points + " pkt");
    if (phase === 1) {
      add(panel, "tc-verdict", winner ? "Wygrywa " + winner + " · " + price + " żet." :
        "REMIS — skrzynia przepada!");
      return;
    }
    if (!sim || me?.out || phase !== 0) return;
    if (sim.levels[1] || this.pending) {
      add(panel, "tc-verdict", "✓ Oferta zatwierdzona");
      return;
    }
    const row = add(panel, "tc-row tc-bids");
    const slider = document.createElement("input");
    slider.type = "range";
    slider.min = "0";
    slider.max = String(chips);
    slider.setAttribute("aria-label", "Oferta w żetonach");
    panel.append(slider);
    const amount = add(panel, "tc-gold");
    const choose = (value: number) => {
      this.bid = Math.min(chips, Math.max(0, value));
      slider.value = String(this.bid);
      setText(amount, "Twoja oferta: " + this.bid + " żet.");
    };
    for (const n of [0, 10, 25, 50]) button(row, String(n), () => choose(n)).disabled = n > chips;
    button(row, "ALL IN", () => choose(chips));
    slider.oninput = () => choose(slider.valueAsNumber);
    choose(this.bid);
    const confirm = button(panel, "Zatwierdź ofertę", () => {
      confirm.textContent = "✓ Oferta zatwierdzona";
      this.submit(panel, { action: "bid", amount: this.bid });
      this.sound?.("coin");
    }, "tc-primary");
  }
}

let overlay: Overlay | undefined;

export function updateTacticsUi(
  game: string,
  active: boolean,
  elapsed: number,
  seed: number,
  meId: number,
  tiles: number[],
  players: TacticsPlayerView[],
  onSend: TacticsSend,
  onSound?: (kind: "click" | "shot" | "score" | "eliminate" | "coin") => void,
): void {
  if (!active || !["roulette_gun", "defuse", "auction"].includes(game)) return hideTacticsUi();
  if (overlay && (overlay.game !== game || overlay.seed !== seed || overlay.id !== meId ||
    elapsed < overlay.elapsed - 1)) hideTacticsUi();
  overlay ??= new Overlay(game, seed, meId, onSend, onSound);
  overlay.elapsed = elapsed;
  overlay.send = onSend;
  overlay.sound = onSound;
  overlay.update(tiles, players);
}

export function hideTacticsUi(): void {
  overlay?.root.remove();
  overlay = undefined;
}
