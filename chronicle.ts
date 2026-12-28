import * as T from "three";
import { scene, renderer, mesh, type Match } from "./world";
import { fighter } from "./fighter";
import { rules, resolveColor } from "./rules";
import type { arena } from "./arena";
type Cast = ReturnType<ReturnType<typeof arena>["snapshot"]>;
type RecordEntry = {
  match: string;
  name: string;
  score: number;
  date: string;
  look: number[];
};
const storage = "wwo.challenge.champions.v1";
let records: RecordEntry[] = [];
try {
  const parsed = JSON.parse(localStorage.getItem(storage) ?? "[]");
  if (Array.isArray(parsed))
    records = parsed
      .filter((x) => x && typeof x.name === "string" && Array.isArray(x.look))
      .slice(0, 40);
} catch {}
const button = document.createElement("button"),
  panel = document.createElement("dialog");
button.id = "chronicle";
button.hidden = true;
document.querySelector("#match")!.append(button, panel);
panel.id = "chroniclePanel";
let last: Match | undefined,
  cast: Cast = [],
  champ: RecordEntry | undefined;
const add = (tag: string, parent: HTMLElement, txt = "", cls = "") => {
  const el = document.createElement(tag);
  el.className = cls;
  el.textContent = txt;
  parent.append(el);
  return el;
};
const color = (p: Cast[number]) =>
  "#" + resolveColor(p.id, p.color).toString(16).padStart(6, "0");
export function updateChronicle(m?: Match, players: Cast = []) {
  const final = !!m?.history?.length;
  button.hidden = !m || (!final && m.phase !== "lobby");
  if (button.hidden) {
    if (panel.open) panel.close();
    last = undefined;
    return;
  }
  button.textContent = final ? "✦ Historia i statystyki" : "♛ Sala mistrzów";
  if (final && m?.matchId && !records.some((r) => r.match === m.matchId)) {
    const top = Math.max(...players.map((p) => p.score));
    const winners = players
      .filter((p) => p.score === top)
      .map((p) => ({
        match: m.matchId!,
        name: p.name,
        score: p.score,
        date: new Date().toLocaleDateString("pl-PL"),
        look: [p.hat, p.scarf, p.suit, p.pack],
      }));
    records = [...winners, ...records].slice(0, 40);
    try {
      localStorage.setItem(storage, JSON.stringify(records));
    } catch {}
  }
  last = m;
  cast = players;
}
export function archiveOpen() {
  return panel.open;
}
button.onclick = () => {
  openTab(last?.history ? "history" : "hall");
  panel.showModal();
};
panel.onclose = () => {
  champ = undefined;
};
function openTab(tab: string) {
  panel.replaceChildren();
  champ = undefined;
  const bar = add("div", panel, "", "archiveBar");
  for (const [id, title] of [
    ["history", "Historia klasyfikacji"],
    ["stats", "Rywalizacja"],
    ["hall", "Sala mistrzów"],
  ]) {
    if (!last?.history && id !== "hall") continue;
    const b = add("button", bar, title, id === tab ? "active" : "");
    b.onclick = () => openTab(id);
  }
  add("button", bar, "Zamknij ×", "dismiss").onclick = () => panel.close();
  const main = add("div", panel, "", "archiveBody");
  if (tab === "hall") {
    add("h2", main, "Sala mistrzów");
    add("p", main, "Zwycięzcy Wyzwania zapisani w tej przeglądarce");
    if (!records.length) {
      add("div", main, "♛", "emptyThrone");
      add("p", main, "Pierwszy posąg pojawi się po zakończeniu Wyzwania.");
      return;
    }
    const gallery = add("div", main, "", "trophies");
    const slot = add("div", gallery, "", "statue");
    const list = add("div", gallery, "", "honours");
    records.forEach((r, i) => {
      const b = add("button", list);
      add("strong", b, r.name);
      add("span", b, r.score + " pkt · " + r.date);
      b.onclick = () => {
        champ = r;
        for (const item of list.children)
          item.classList.toggle("active", item === b);
        slot.replaceChildren();
        add("canvas", slot);
        add("strong", slot, r.name);
      };
      if (!i) b.click();
    });
    return;
  }
  const rows = last!.history!;
  if (tab === "stats") {
    add("h2", main, "Bilans rywalizacji");
    add(
      "p",
      main,
      "Wybierz gracza, aby porównać jego wyniki z rywalami. Widzowie nie uczestniczą w bilansie pojedynku.",
    );
    const pick = add("select", main) as HTMLSelectElement;
    for (const p of cast) pick.add(new Option(p.name, String(p.id)));
    const body = add("div", main);
    pick.onchange = () => {
      body.replaceChildren();
      const id = Number(pick.value);
      let wins = 0,
        hits = 0,
        tries = 0,
        loot = 0,
        duels = 0;
      const totals = cast
        .filter((p) => p.id !== id)
        .map((p) => ({ p, w: 0, l: 0, d: 0 }));
      for (const r of rows) {
        const s = r.scores.find((q) => q.id === id);
        if (!s || s.spectator) continue;
        if (s.gain > 0 && s.gain === Math.max(...r.scores.map((q) => q.gain)))
          wins++;
        if (r.special === "bet" && s.target != null) {
          tries++;
          if (s.bet) hits++;
        }
        if (r.special === "glove") duels += s.gain;
        loot += s.delta;
        for (const rec of totals) {
          const other = r.scores.find((q) => q.id === rec.p.id);
          if (!other || other.spectator) continue;
          if (other.gain === s.gain) rec.d++;
          else if (other.gain < s.gain) rec.w++;
          else rec.l++;
        }
      }
      const metrics = add("div", body, "", "metrics");
      for (const [name, value] of [
        ["Wygrane", wins],
        ["Trafione typy", hits + " / " + tries],
        ["Bilans zdrad", loot + " pkt"],
        ["Pojedynek", duels + " pkt"],
      ]) {
        const tile = add("div", metrics);
        add("strong", tile, String(value));
        add("small", tile, String(name));
      }
      const grid = add("div", body, "", "rivals");
      for (const label of ["Rywal", "Wygrane", "Remisy", "Przegrane"])
        add("b", grid, label);
      for (const { p, w, l, d } of totals) {
        add("span", grid, p.name).style.borderLeft = "4px solid " + color(p);
        for (const v of [w, d, l]) add("span", grid, String(v));
      }
    };
    pick.dispatchEvent(new Event("change"));
    return;
  }
  add("h2", main, "Droga do korony");
  add(
    "p",
    main,
    "Miejsce po każdej grze. Przesuń suwak, aby odtworzyć klasyfikację. Ostatni krok uwzględnia galę.",
  );
  const frames = [
    ...rows.map((r) => r.scores.map((s) => ({ id: s.id, score: s.score }))),
    cast.map((p) => ({ id: p.id, score: p.score })),
  ];
  const rank = (i: number, id: number) => {
    const list = frames[i],
      s = list.find((q) => q.id === id);
    return s ? 1 + list.filter((q) => q.score > s.score).length : 0;
  };
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 840 245");
  main.append(svg);
  const X = (i: number) => 36 + (790 * i) / (frames.length - 1);
  const Y = (n: number) =>
    16 + (205 * (n - 1)) / Math.max(1, frames[0].length - 1);
  let selected = -1;
  const slider = add("input", main) as HTMLInputElement;
  slider.type = "range";
  slider.min = "0";
  slider.max = String(rows.length);
  slider.value = slider.max;
  slider.setAttribute("aria-label", "Etap klasyfikacji");
  const title = add("strong", main),
    legend = add("div", main, "", "legend");
  function draw() {
    const i = Number(slider.value);
    title.textContent =
      i === rows.length
        ? "Gala · wynik końcowy"
        : "Runda " + (i + 1) + " · " + rules[rows[i].game][0];
    let lines = "";
    for (let j = 1; j <= frames[0].length; j++)
      lines +=
        '<path d="M36 ' +
        Y(j) +
        'H826" stroke="#ffffff20"/><text x="8" y="' +
        (Y(j) + 5) +
        '" fill="#efd5a8">' +
        j +
        "</text>";
    for (const p of cast) {
      const path = frames
        .slice(0, i + 1)
        .map((_, k) => X(k) + "," + Y(rank(k, p.id)))
        .join(" ");
      lines +=
        '<g opacity="' +
        (selected < 0 || selected === p.id ? 1 : 0.18) +
        '" stroke="' +
        color(p) +
        '"><polyline fill="none" stroke-width="4" points="' +
        path +
        '"/><circle fill="#fff" stroke-width="3" cx="' +
        X(i) +
        '" cy="' +
        Y(rank(i, p.id)) +
        '" r="5"/></g>';
    }
    svg.innerHTML = lines;
    legend.replaceChildren();
    for (const p of [...cast].sort((a, b) => rank(i, a.id) - rank(i, b.id))) {
      const b = add(
        "button",
        legend,
        rank(i, p.id) +
          ". " +
          p.name +
          " · " +
          frames[i].find((q) => q.id === p.id)!.score,
        selected === p.id ? "active" : "",
      );
      b.style.borderLeft = "5px solid " + color(p);
      b.onclick = () => {
        selected = selected === p.id ? -1 : p.id;
        draw();
      };
    }
  }
  slider.oninput = draw;
  draw();
}

function gallery() {
  const room = new T.Scene(),
    lens = new T.PerspectiveCamera(33, 1, 0.1, 18);
  room.background = new T.Color(0x171421);
  const statue = fighter(0);
  scene.remove(statue.marker);
  room.add(statue.root);
  const metal = new T.MeshStandardMaterial({
    color: 0xf9b441,
    metalness: 0.45,
    roughness: 0.31,
    flatShading: true,
  });
  const key = new T.DirectionalLight(0xffedc4, 3.8);
  key.position.set(3, 5, 4);
  const rim = new T.DirectionalLight(0xff932d, 4);
  rim.position.set(-2, 3, -3);
  room.add(key, rim, new T.HemisphereLight(0xfff0cc, 0x964826, 1.3));
  for (const [y, r, c] of [
    [-0.77, 0.83, 0x332b37],
    [-0.65, 0.78, 0xc49951],
    [-0.98, 0.96, 0xab7133],
  ])
    mesh(room, new T.CylinderGeometry(r, r, 0.13, 12), c, 0, y, 0);
  const arc = mesh(
    room,
    new T.TorusGeometry(1.37, 0.021, 6, 64),
    0xffbd4f,
    0,
    0.4,
    -0.74,
  );
  arc.material.emissive.setHex(0xad5522);
  lens.position.set(0, 0.82, 5.25);
  lens.lookAt(0, 0.31, 0);
  let prev: RecordEntry | undefined;
  return (t: number, record: RecordEntry, canvas: HTMLCanvasElement) => {
    if (record !== prev) {
      prev = record;
      const [hat, scarf, suit, pack] = record.look;
      statue.wear(hat, scarf, suit, pack, 0);
      statue.root.traverse((o) => {
        if (o instanceof T.Mesh) o.material = metal;
      });
    }
    statue.root.rotation.y = t * 0.49;
    const size = Math.min(340, innerHeight * 0.44, innerWidth * 0.35);
    const ratio = renderer.getPixelRatio(),
      px = Math.floor(size * ratio);
    if (canvas.width !== px) canvas.width = canvas.height = px;
    renderer.setScissorTest(true);
    renderer.setScissor(0, 0, size, size);
    renderer.setViewport(0, 0, size, size);
    renderer.render(room, lens);
    canvas
      .getContext("2d")!
      .drawImage(
        renderer.domElement,
        0,
        renderer.domElement.height - px,
        px,
        px,
        0,
        0,
        px,
        px,
      );
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, innerWidth, innerHeight);
  };
}
let paint: ReturnType<typeof gallery> | undefined,
  lastPaint = 0;
export function renderChampion(t: number) {
  if (!champ || !panel.open || t - lastPaint < 0.04) return;
  const canvas = panel.querySelector("canvas");
  if (canvas) {
    lastPaint = t;
    (paint ??= gallery())(t, champ, canvas);
  }
}
