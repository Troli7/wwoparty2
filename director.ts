import * as T from "three";
import { echoState } from "./echo";
import { chairsStopped } from "./chairs";
import { camera, ambience, type Match } from "./world";
import { seatPosition, TABLE_TOP } from "./councilArt";
import type { arena } from "./arena";
type Cast = ReturnType<ReturnType<typeof arena>["snapshot"]>;
let shake = 0,
  focusX = 0,
  focusZ = 0,
  pitch = 0.76,
  yaw = 0,
  previous = "";
let audio: AudioContext | undefined;
let masterComp: DynamicsCompressorNode | undefined;
let musicBus: GainNode | undefined;
let sfxBus: GainNode | undefined;
let noiseBuffer: AudioBuffer | undefined;
let muted = localStorage.getItem("muted") === "true";
let musicLevel = Number(localStorage.getItem("musicVol") ?? "78") / 100;
let sfxLevel = Number(localStorage.getItem("sfxVol") ?? "90") / 100;
if (!Number.isFinite(musicLevel)) musicLevel = 0.78;
if (!Number.isFinite(sfxLevel)) sfxLevel = 0.9;
const sound = document.querySelector<HTMLButtonElement>("#sound")!;
const musicVolEl = document.querySelector<HTMLInputElement>("#musicVol");
const sfxVolEl = document.querySelector<HTMLInputElement>("#sfxVol");
if (musicVolEl) {
  musicVolEl.value = String(Math.round(musicLevel * 100));
  musicVolEl.oninput = () => {
    musicLevel = Number(musicVolEl.value) / 100;
    localStorage.setItem("musicVol", musicVolEl.value);
    if (musicBus && audio)
      musicBus.gain.setTargetAtTime(muted ? 0 : musicLevel, audio.currentTime, 0.03);
  };
}
if (sfxVolEl) {
  sfxVolEl.value = String(Math.round(sfxLevel * 100));
  sfxVolEl.oninput = () => {
    sfxLevel = Number(sfxVolEl.value) / 100;
    localStorage.setItem("sfxVol", sfxVolEl.value);
    if (sfxBus && audio)
      sfxBus.gain.setTargetAtTime(muted ? 0 : sfxLevel, audio.currentTime, 0.03);
    ensureAudio();
    sfx("click");
  };
}
function label() {
  sound.textContent = muted ? "×♪" : "♪";
  sound.title = muted ? "Włącz dźwięk" : "Wycisz";
}
label();
function ensureAudio() {
  if (!window.AudioContext) return;
  if (!audio) {
    audio = new AudioContext();
    masterComp = audio.createDynamicsCompressor();
    masterComp.threshold.value = -16;
    masterComp.knee.value = 18;
    masterComp.ratio.value = 5;
    masterComp.attack.value = 0.004;
    masterComp.release.value = 0.14;
    masterComp.connect(audio.destination);

    const filter = audio.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 2400;
    filter.Q.value = 0.65;
    musicBus = audio.createGain();
    musicBus.gain.value = muted ? 0 : musicLevel;
    musicBus.connect(filter);
    filter.connect(masterComp);

    sfxBus = audio.createGain();
    sfxBus.gain.value = muted ? 0 : sfxLevel;
    sfxBus.connect(masterComp);

    const len = Math.floor(audio.sampleRate * 1.5);
    noiseBuffer = audio.createBuffer(1, len, audio.sampleRate);
    const ch = noiseBuffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      ch[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.35) * 0.72));
    }
  }
  if (audio.state === "suspended") void audio.resume();
}
sound.onclick = () => {
  ensureAudio();
  muted = !muted;
  localStorage.setItem("muted", String(muted));
  if (audio && musicBus && sfxBus) {
    musicBus.gain.setTargetAtTime(muted ? 0 : musicLevel, audio.currentTime, 0.02);
    sfxBus.gain.setTargetAtTime(muted ? 0 : sfxLevel, audio.currentTime, 0.02);
  }
  label();
  if (!muted) sfx("click");
};
window.addEventListener("pointerdown", ensureAudio);
window.addEventListener("keydown", ensureAudio);
function noiseBurst(
  duration: number,
  volume: number,
  freq: number,
  q = 1.2,
  filterType: BiquadFilterType = "bandpass",
  bus: AudioNode | undefined = sfxBus,
  delay = 0,
  endFreq?: number,
) {
  if (!audio || !noiseBuffer || !bus || muted) return;
  const now = audio.currentTime + delay;
  const src = audio.createBufferSource();
  src.buffer = noiseBuffer;
  const flt = audio.createBiquadFilter();
  flt.type = filterType;
  flt.frequency.setValueAtTime(freq, now);
  if (endFreq && endFreq > 20)
    flt.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
  flt.Q.value = q;
  const gain = audio.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(volume, now + Math.min(0.012, duration * 0.25));
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  src.connect(flt);
  flt.connect(gain);
  gain.connect(bus);
  src.start(now, Math.random() * 0.8, duration + 0.04);
}
function oscVoice(
  from: number,
  to: number,
  duration: number,
  volume: number,
  type: OscillatorType = "triangle",
  delay = 0,
  attack = 0.008,
  bus: AudioNode | undefined = sfxBus,
) {
  if (!audio || !bus || muted || from <= 20 || to <= 20) return;
  const now = audio.currentTime + delay;
  const osc = audio.createOscillator(),
    gain = audio.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, now);
  if (to !== from) osc.frequency.exponentialRampToValueAtTime(to, now + duration);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(volume, now + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(bus);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}
export function tone(
  from: number,
  to: number,
  duration: number,
  volume = 0.07,
) {
  oscVoice(from, Math.max(22, to), duration, volume, "triangle");
}
export type SfxKind =
  | "click"
  | "jump"
  | "land"
  | "dash"
  | "shot"
  | "cannon"
  | "slash"
  | "parry"
  | "reload"
  | "score"
  | "coin"
  | "eliminate"
  | "countdown"
  | "go"
  | "hurt"
  | "card_hover"
  | "card_burn"
  | "gala_win"
  | "crunch"
  | "crack"
  | "tin"
  | "glass";
export function sfx(kind: SfxKind, pitchJitter = 1) {
  if (!audio || !sfxBus || muted) return;
  const j = pitchJitter * (0.96 + Math.random() * 0.08);
  switch (kind) {
    case "click":
      oscVoice(540 * j, 760 * j, 0.075, 0.06, "triangle", 0, 0.004);
      break;
    case "jump":
      oscVoice(185 * j, 470 * j, 0.14, 0.075, "triangle", 0, 0.006);
      noiseBurst(0.08, 0.04, 1400 * j, 1.4, "highpass");
      break;
    case "land":
      oscVoice(115 * j, 46 * j, 0.09, 0.075, "sine", 0, 0.004);
      noiseBurst(0.06, 0.045, 360 * j, 1.0, "lowpass");
      break;
    case "dash":
      noiseBurst(0.17, 0.11, 1800 * j, 1.1, "bandpass", sfxBus, 0, 420);
      oscVoice(290 * j, 82 * j, 0.14, 0.07, "sawtooth", 0, 0.005);
      break;
    case "shot":
      noiseBurst(0.11, 0.15, 2200 * j, 0.9, "bandpass", sfxBus, 0, 520);
      oscVoice(340 * j, 62 * j, 0.11, 0.11, "sawtooth", 0, 0.003);
      break;
    case "cannon":
      noiseBurst(0.36, 0.22, 650 * j, 0.7, "lowpass", sfxBus, 0, 140);
      oscVoice(135 * j, 30, 0.38, 0.2, "sine", 0, 0.005);
      oscVoice(95 * j, 28, 0.28, 0.12, "triangle", 0.02, 0.005);
      break;
    case "slash":
      noiseBurst(0.14, 0.12, 3400 * j, 1.6, "bandpass", sfxBus, 0, 1200);
      oscVoice(760 * j, 220 * j, 0.12, 0.06, "sawtooth", 0, 0.004);
      break;
    case "parry":
      oscVoice(1180 * j, 1420 * j, 0.22, 0.095, "triangle", 0, 0.003);
      oscVoice(2360 * j, 1980 * j, 0.18, 0.055, "sine", 0.01, 0.003);
      noiseBurst(0.09, 0.09, 4200, 2.2, "highpass");
      break;
    case "reload":
      oscVoice(480, 620, 0.05, 0.065, "square", 0, 0.003);
      oscVoice(720, 960, 0.07, 0.075, "triangle", 0.085, 0.004);
      noiseBurst(0.05, 0.05, 2800, 1.5, "bandpass", sfxBus, 0.07);
      break;
    case "coin":
      oscVoice(880 * j, 1175 * j, 0.13, 0.075, "sine", 0, 0.004);
      oscVoice(1319 * j, 1760 * j, 0.19, 0.07, "triangle", 0.06, 0.005);
      break;
    case "score":
      oscVoice(523 * j, 659 * j, 0.16, 0.08, "triangle", 0, 0.006);
      oscVoice(784 * j, 1047 * j, 0.24, 0.085, "sine", 0.07, 0.006);
      break;
    case "hurt":
      oscVoice(195 * j, 58, 0.22, 0.14, "sawtooth", 0, 0.004);
      noiseBurst(0.16, 0.13, 720, 0.9, "lowpass");
      break;
    case "eliminate":
      oscVoice(220, 72, 0.55, 0.15, "sawtooth", 0, 0.01);
      oscVoice(147, 46, 0.62, 0.14, "triangle", 0.08, 0.01);
      noiseBurst(0.32, 0.14, 480, 0.8, "lowpass", sfxBus, 0, 120);
      break;
    case "countdown":
      oscVoice(587, 523, 0.14, 0.095, "triangle", 0, 0.004);
      oscVoice(294, 262, 0.16, 0.065, "sine", 0, 0.004);
      noiseBurst(0.04, 0.05, 1900, 2.0, "bandpass");
      break;
    case "go":
      oscVoice(523, 1046, 0.34, 0.11, "triangle", 0, 0.005);
      oscVoice(659, 1318, 0.34, 0.085, "sine", 0.02, 0.005);
      oscVoice(784, 1568, 0.38, 0.085, "triangle", 0.04, 0.005);
      noiseBurst(0.14, 0.09, 2600, 1.0, "highpass");
      break;
    case "card_hover":
      noiseBurst(0.045, 0.05, 2400 * j, 1.8, "bandpass");
      oscVoice(420 * j, 540 * j, 0.045, 0.035, "sine", 0, 0.004);
      break;
    case "card_burn":
      noiseBurst(0.65, 0.14, 950, 0.75, "bandpass", sfxBus, 0.06, 2600);
      oscVoice(440, 660, 0.32, 0.085, "triangle", 0, 0.01);
      oscVoice(660, 990, 0.44, 0.085, "sine", 0.11, 0.01);
      break;
    case "gala_win":
      [523, 659, 784, 1047].forEach((n, i) => {
        oscVoice(n, n * 1.005, 0.42, 0.075, "triangle", i * 0.075, 0.008);
        oscVoice(n * 2, n * 2, 0.32, 0.035, "sine", i * 0.075 + 0.02, 0.008);
      });
      break;
    case "crunch":
      noiseBurst(0.06, 0.085, 3200 * j, 1.8, "bandpass");
      oscVoice(880 * j, 420 * j, 0.045, 0.03, "square", 0, 0.002);
      break;
    case "crack":
      noiseBurst(0.14, 0.16, 1900 * j, 1.1, "highpass");
      oscVoice(460 * j, 110 * j, 0.14, 0.12, "sawtooth", 0, 0.003);
      break;
    case "tin":
      oscVoice(740 * j, 1120 * j, 0.11, 0.065, "triangle", 0, 0.004);
      noiseBurst(0.05, 0.05, 4100 * j, 2.2, "highpass");
      break;
    case "glass":
      noiseBurst(0.24, 0.16, 4200 * j, 0.9, "highpass");
      oscVoice(2400 * j, 980 * j, 0.15, 0.075, "triangle", 0, 0.002);
      oscVoice(3100 * j, 1450 * j, 0.18, 0.055, "sine", 0.03, 0.002);
      oscVoice(1850 * j, 720 * j, 0.2, 0.05, "triangle", 0.06, 0.002);
      break;
  }
}
export type CouncilCue =
  | "intro"
  | "focus"
  | "pick"
  | "reveal"
  | "double"
  | "triple"
  | "silence"
  | "betray"
  | "court"
  | "mask"
  | "glove"
  | "bet"
  | "collapse"
  | "thunder";
export function councilCue(kind: CouncilCue) {
  if (!audio || !sfxBus || muted) return;
  switch (kind) {
    case "intro":
      oscVoice(110, 147, 0.9, 0.095, "sawtooth", 0, 0.14);
      oscVoice(165, 220, 0.85, 0.065, "triangle", 0.08, 0.14);
      noiseBurst(0.45, 0.06, 1200, 1.2, "bandpass", sfxBus, 0.05, 2400);
      break;
    case "focus":
      oscVoice(220, 330, 0.36, 0.08, "triangle", 0, 0.015);
      oscVoice(330, 440, 0.32, 0.05, "sine", 0.12, 0.015);
      break;
    case "pick":
      noiseBurst(0.08, 0.06, 1800, 1.4, "bandpass");
      oscVoice(330, 495, 0.28, 0.075, "triangle", 0.02, 0.01);
      break;
    case "reveal":
      sfx("card_burn");
      break;
    case "double":
    case "triple":
      [196, 293, 392, ...(kind === "triple" ? [587] : [])].forEach((n, i) => {
        oscVoice(n, n * 1.5, 0.52, 0.09, "triangle", i * 0.14, 0.015);
        oscVoice(n * 0.5, n * 0.5, 0.58, 0.065, "sawtooth", i * 0.14, 0.02);
      });
      noiseBurst(0.42, 0.09, 750, 0.8, "lowpass", sfxBus, 0.1, 220);
      break;
    case "silence":
      oscVoice(146, 138, 1.65, 0.12, "sine", 0, 0.02);
      oscVoice(293, 277, 1.35, 0.065, "triangle", 0.02, 0.02);
      noiseBurst(0.95, 0.07, 420, 0.9, "lowpass", sfxBus, 0.05, 110);
      break;
    case "betray":
      // Sinister dagger sting + minor-second tension
      noiseBurst(0.16, 0.11, 3800, 2.0, "bandpass", sfxBus, 0, 1400);
      oscVoice(311, 294, 0.65, 0.095, "sawtooth", 0.03, 0.01);
      oscVoice(155, 147, 0.72, 0.11, "triangle", 0.05, 0.015);
      break;
    case "court":
      // Double wooden gavel bang + dark verdict chord
      for (const d of [0, 0.24]) {
        oscVoice(165, 62, 0.14, 0.16, "triangle", d, 0.004);
        noiseBurst(0.09, 0.15, 920, 1.5, "bandpass", sfxBus, d, 320);
      }
      oscVoice(147, 147, 0.8, 0.07, "sine", 0.34, 0.03);
      oscVoice(175, 175, 0.8, 0.055, "triangle", 0.36, 0.03);
      break;
    case "mask":
      // Eerie phantom chime arpeggio
      [622, 587, 466, 740].forEach((n, i) =>
        oscVoice(n, n * 0.985, 0.42, 0.06, "sine", i * 0.11, 0.02),
      );
      break;
    case "glove":
      // Metallic gauntlet challenge + bold fifth
      noiseBurst(0.11, 0.12, 2400, 1.6, "bandpass");
      oscVoice(220, 220, 0.36, 0.095, "sawtooth", 0.05, 0.01);
      oscVoice(330, 330, 0.52, 0.1, "triangle", 0.16, 0.01);
      break;
    case "bet":
      [1047, 1319, 1568].forEach((n, i) =>
        oscVoice(n, n * 1.02, 0.16, 0.065, "sine", i * 0.07, 0.004),
      );
      break;
    case "collapse":
      oscVoice(96, 26, 2.2, 0.18, "sawtooth", 0, 0.04);
      oscVoice(64, 24, 2.4, 0.16, "sine", 0.05, 0.04);
      noiseBurst(1.9, 0.18, 420, 0.7, "lowpass", sfxBus, 0.05, 110);
      break;
    case "thunder":
      noiseBurst(1.35, 0.1, 280, 0.65, "lowpass", sfxBus, 0, 85);
      oscVoice(72, 32, 1.1, 0.075, "sine", 0.06, 0.05);
      break;
  }
}
const iceSurface = new Set(["ice", "ski", "curl", "iceberg", "fishing"]);
const woodSurface = new Set([
  "lobby",
  "mill",
  "grapple",
  "climb",
  "team_basket",
  "team_bridge",
  "smuggle",
  "duel",
  "seesaw",
  "captain_says",
  "boss_prophunt",
]);
const metalSurface = new Set([
  "lava",
  "pulse",
  "blade",
  "laser",
  "magnet",
  "pinball",
  "depot",
  "team_bomb",
  "sniper",
  "keyboard",
  "train_heist",
  "demolition",
]);
const sandSurface = new Set([
  "beach",
  "gladiator",
  "soccer",
  "ctf",
  "team_penalty",
  "derby",
]);
let lastStepAt = 0;
export function stepSound(game: string, speed: number, now: number) {
  if (!audio || !sfxBus || muted || speed < 1.8) return;
  const interval = Math.max(0.19, 0.36 - Math.min(8, speed) * 0.02);
  if (now - lastStepAt < interval) return;
  lastStepAt = now;
  const j = 0.9 + Math.random() * 0.2;
  if (iceSurface.has(game)) {
    noiseBurst(0.055, 0.036, 3600 * j, 1.8, "highpass");
    oscVoice(520 * j, 340 * j, 0.035, 0.018, "sine", 0, 0.004);
  } else if (woodSurface.has(game)) {
    oscVoice(195 * j, 95 * j, 0.055, 0.038, "triangle", 0, 0.003);
    noiseBurst(0.04, 0.026, 680 * j, 1.5, "bandpass");
  } else if (metalSurface.has(game)) {
    oscVoice(310 * j, 180 * j, 0.05, 0.028, "square", 0, 0.003);
    noiseBurst(0.045, 0.032, 2400 * j, 2.2, "bandpass");
  } else if (sandSurface.has(game)) {
    noiseBurst(0.07, 0.034, 1150 * j, 0.9, "bandpass");
  } else {
    oscVoice(140 * j, 72 * j, 0.045, 0.032, "sine", 0, 0.003);
    noiseBurst(0.04, 0.028, 1450 * j, 1.3, "bandpass");
  }
}
export function impact(color: number) {
  if (color === 0x33ffee || color === 0x57ffcd) {
    sfx("score");
    return;
  }
  if (color === 0xffdc42 || color === 0xffd24f || color === 0xffce29 || color === 0xffd43b) {
    sfx("coin");
    return;
  }
  if (color === 0xffc900 || color === 0xffb633 || color === 0xffdd66) {
    shake = Math.max(shake, 0.11);
    oscVoice(230, 74, 0.15, 0.12, "triangle", 0, 0.004);
    noiseBurst(0.09, 0.11, 1300, 1.1, "bandpass");
    return;
  }
  if (color === 0x91a7a5 || color === 0x39dfef) {
    // Water / splash
    noiseBurst(0.28, 0.13, 1200, 0.75, "bandpass", sfxBus, 0, 380);
    oscVoice(170, 52, 0.18, 0.08, "sine", 0, 0.006);
    return;
  }
  const heavy = color === 0xff4400 || color === 0xff2244 || color === 0xff3311 || color === 0xff4924;
  shake = Math.max(shake, heavy ? 0.24 : 0.11);
  if (heavy) {
    noiseBurst(0.32, 0.18, 560, 0.75, "lowpass", sfxBus, 0, 130);
    oscVoice(130, 29, 0.44, 0.18, "sine", 0, 0.004);
    oscVoice(185, 42, 0.22, 0.1, "sawtooth", 0, 0.004);
  } else {
    noiseBurst(0.14, 0.11, 980, 1.0, "bandpass", sfxBus, 0, 320);
    oscVoice(185, 44, 0.22, 0.13, "triangle", 0, 0.004);
  }
}
export function direct(
  m: Match | undefined,
  cast: Cast,
  me: number,
  t: number,
  dt: number,
) {
  if (!m) {
    previous = "";
    ambience(0, t);
    return;
  }
  if (
    m.phase === "awards" ||
    m.phase === "final" ||
    m.phase === "council" ||
    (m.phase === "play" && m.game !== "forge" && m.game !== "echo")
  )
    music(m, t);
  else lastBeat = "";
  if (m.phase === "council" && m.council) {
    previous = "";
    const c = m.council;
    const count = Math.max(2, cast.length);
    const u = Math.min(1, Math.max(0, c.timer / Math.max(0.1, c.duration)));
    const smooth = (x: number) => x * x * (3 - 2 * x);
    let px = 0,
      py = 3.2,
      pz = 5.4,
      lx = 0,
      ly = TABLE_TOP + 0.55,
      lz = 0,
      fov = 42,
      roll = 0;

    if (c.step === "intro") {
      // Dramatic opening -> fast slalom sweeping straight across every seated player's face -> zoom to table
      if (u < 0.13) {
        const k = smooth(u / 0.13);
        const s0 = seatPosition(0, count);
        const startA = s0.angle + Math.PI - 0.55;
        const r = T.MathUtils.lerp(5.8, 2.05, k);
        px = Math.sin(startA) * r;
        pz = Math.cos(startA) * r;
        py = T.MathUtils.lerp(4.2, 2.08, k);
        lx = T.MathUtils.lerp(0, s0.x, k);
        lz = T.MathUtils.lerp(0, s0.z, k);
        ly = T.MathUtils.lerp(1.4, 1.56, k);
        fov = T.MathUtils.lerp(46, 39, k);
      } else if (u < 0.86) {
        const su = (u - 0.13) / 0.73;
        const posF = su * count;
        const idx = Math.min(count - 1, Math.floor(posF));
        const nextIdx = (idx + 1) % count;
        const frac = smooth(Math.min(1, Math.max(0, (posF - idx - 0.58) / 0.42)));
        const sa = seatPosition(idx, count);
        const sb = seatPosition(nextIdx, count);
        // Smooth target from player idx -> player idx+1 so EVERY player gets a clear close-up!
        lx = T.MathUtils.lerp(sa.x, sb.x, frac);
        lz = T.MathUtils.lerp(sa.z, sb.z, frac);
        ly = 1.56;
        const targetAngle = Math.atan2(lx, lz);
        // Slalom camera weaves side-to-side & in-and-out around the candle while zooming past each seat
        const wave = Math.sin(posF * Math.PI);
        const sideOffset = Math.sin(posF * Math.PI) * 0.46;
        const camA = targetAngle + Math.PI + sideOffset;
        const camR = 1.78 + Math.abs(wave) * 0.55;
        px = Math.sin(camA) * camR;
        pz = Math.cos(camA) * camR;
        py = 2.05 + Math.cos(posF * Math.PI * 2) * 0.24;
        fov = 38;
        roll = wave * 0.055;
      } else {
        const k = smooth((u - 0.86) / 0.14);
        const sLast = seatPosition(0, count);
        const endA = sLast.angle + Math.PI;
        px = T.MathUtils.lerp(Math.sin(endA) * 1.9, Math.sin(0.45) * 2.95, k);
        pz = T.MathUtils.lerp(Math.cos(endA) * 1.9, Math.cos(0.45) * 2.95, k);
        py = T.MathUtils.lerp(2.15, 2.85, k);
        lx = T.MathUtils.lerp(sLast.x, 0, k);
        lz = T.MathUtils.lerp(sLast.z, 0, k);
        ly = T.MathUtils.lerp(1.56, TABLE_TOP + 0.4, k);
        fov = T.MathUtils.lerp(38, 40, k);
      }
    } else if(m.ceremony){
      const f=m.ceremony;
      const id=f.kind==="duel"?f.remaining[Math.floor(c.timer/1.2)%f.remaining.length]:f.kind==="crown"?f.champions[0]:c.pickerId;
      const seat=seatPosition(Math.max(0,cast.findIndex(p=>p.id===id)),count);
      if(f.kind==="dark" || f.champions.length>1){
        py=8.6-u*4.4;pz=1.6;ly=1.2;fov=54-u*12;
        if(f.champions.length>1){py=9;pz=4;fov=65;}
      }else{
        const a=seat.angle+.18*Math.sin(c.timer*1.35);
        const r=f.kind==="crown"?1.5-u*1.8:1.04+u*.44;
        px=Math.sin(a)*r;pz=Math.cos(a)*r;py=2.02;
        lx=seat.x;lz=seat.z;ly=f.kind==="crown"?1.72:1.48;
        fov=f.kind==="duel"?38:43;
      }
    } else if (c.step === "draw" || c.step==="pick" || c.step==="reveal") {
      const close=c.step==="pick"?0:smooth(Math.min(1,c.timer/1.6));
      py=4.64-close*.28;pz=3.72-close*.25;ly=1.49+close*.37;
      fov=43-close*2;
    } else if(c.step==="bracket" || c.step==="decree"){
      px=Math.sin(u*1.8)*5.2;pz=5.4*Math.cos(u*1.8);py=5.2;
      ly=1.1-9*Math.max(0,u-.4)**2;fov=62+u*12;roll=.08*Math.sin(u*43)*u;
    } else if(c.step==="vote"||c.step==="bet"||c.step==="betray"||c.step==="glove"){
      const a=.24+c.timer*.083;
      px=5.5*Math.sin(a);pz=5.5*Math.cos(a);py=6.7;ly=.7;fov=59;
    } else if(c.step==="milestone" && c.roundNext===25){
      // Frame the eclipse above the table and keep the announcement clear.
      px=1.5-3*smooth(u);pz=5.75-1.6*smooth(u);
      py=2.35;ly=2.05;fov=62-7*smooth(u);
    } else if (c.step === "milestone") {
      // Slow dramatic push toward the blazing candle for 2x / 3x announcement
      const k = smooth(u);
      const a = t * 0.25;
      const r = T.MathUtils.lerp(4.4, 2.35, k);
      px = Math.sin(a) * r;
      pz = Math.cos(a) * r;
      py = T.MathUtils.lerp(2.9, 1.98, k);
      lx = 0;
      ly = TABLE_TOP + 0.65;
      lz = 0;
      fov = T.MathUtils.lerp(44, 34, k);
    } else if (c.step === "focus") {
      // Return to table overview, then swoop past the candle onto the last-place player (offset cleanly off candle!)
      const pIdx = Math.max(
        0,
        cast.findIndex((p) => p.id === c.pickerId),
      );
      const seat = seatPosition(pIdx, count);
      const oppA = seat.angle + Math.PI;
      const startA = oppA - 0.95;
      const k = smooth(Math.min(1, Math.max(0, (u - 0.14) / 0.72)));
      const a = T.MathUtils.lerp(startA, oppA + 0.44, k);
      const r = T.MathUtils.lerp(4.9, 1.85, k);
      px = Math.sin(a) * r;
      pz = Math.cos(a) * r;
      py = T.MathUtils.lerp(7.7, 2.24, k);
      lx = T.MathUtils.lerp(0, seat.x * 0.92, k);
      lz = T.MathUtils.lerp(0, seat.z * 0.92, k);
      ly = T.MathUtils.lerp(TABLE_TOP + 0.3, 1.62, k);
      fov = T.MathUtils.lerp(53, 35, k);
    }

    camera.fov = fov;
    camera.zoom = 1;
    camera.position.set(px, py, pz);
    camera.lookAt(lx, ly, lz);
    if (roll) camera.rotateZ(roll);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    ambience(0, t);
    return;
  }
  if (m.phase === "results" || m.phase === "awards" || m.phase === "final") {
    previous = "";
    const d = Math.max(9.7, 15.7 / camera.aspect);
    camera.fov = 39;
    const swoop = m.phase === "awards" ? Math.sin(t * 0.45) * 2.2 : 0;
    camera.position.set(swoop, 1.4 + d * 0.31, d);
    camera.lookAt(0, 1.4, 0);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    ambience(0, t);
    return;
  }
  const local = cast.find((p) => p.id === me);

  const race = m.game === "lava",
    ice = m.game === "ice";
  const intro =
    m.phase === "intro" ? 1 : m.phase === "countdown" ? 1 - m.elapsed / 3 : 0;
  const key = m.round + "/" + m.game;
  const cut = key !== previous;
  previous = key;
  const smooth = cut ? 1 : 1 - Math.exp(-dt * 5);
  // Fit the field, including its near edge, with space below for the score strip.
  const extent =
    m.phase === "lobby"
      ? 2.05
      : race
        ? 1
        : ice
          ? Math.max(0.83, 0.56 + (0.84 * m.radius) / 8.96)
          : 1.4 * Math.max(0.9, m.shared.space);
  const x = race ? Math.min(200, (local?.x ?? 0) + 4.8 + intro * 6) : 0;
  const z =
    m.game === "mill" || m.game === "vault" || m.game === "pulse"
      ? 0.68
      : race
        ? 1.05
        : 1.55 * extent;
  focusX += (x - focusX) * (race && !cut ? 1 - Math.exp(-dt * 12) : smooth);
  focusZ += (z - focusZ) * smooth;
  pitch +=
    ((m.game === "mill" || m.game === "vault" || m.game === "pulse"
      ? 1.31
      : race
        ? 0.78
        : ice
          ? 0.93
          : 1.01) -
      intro * 0.23 -
      pitch) *
    smooth;
  yaw += ((race ? -0.105 : 0) + intro * (race ? -0.43 : 0.78) - yaw) * smooth;
  const distance = (race ? 17.8 : 17.2) * extent;
  const halfHeight =
    (m.game === "mill" || m.game === "vault" || m.game === "pulse"
      ? 8.5
      : race
        ? 7.55
        : 7.85) *
    extent *
    (1 + intro * 0.12);
  const halfWidth = (race ? 11.8 : m.game==="pulse"?9.35:8.6) * extent;
  camera.zoom = 1;
  camera.fov =
    2 *
    T.MathUtils.radToDeg(
      Math.atan(Math.max(halfHeight, halfWidth / camera.aspect) / distance),
    );
  shake *= Math.exp(-dt * 15);
  const cx = focusX + Math.cos(t * 92) * shake * 0.4,
    cz = focusZ + Math.sin(t * 74) * shake * 0.4;
  camera.position.set(
    cx + distance * Math.cos(pitch) * Math.sin(yaw),
    distance * Math.sin(pitch),
    cz + distance * Math.cos(pitch) * Math.cos(yaw),
  );
  camera.lookAt(cx, race ? 0.45 : 0.1, cz);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  ambience(focusX, t);
}

function voice(
  freq: number,
  duration: number,
  volume: number,
  type: OscillatorType = "triangle",
  attack = 0.015,
  slide?: number,
) {
  if (!audio || !musicBus || muted || !Number.isFinite(freq) || freq <= 20)
    return;
  const osc = audio.createOscillator(),
    gain = audio.createGain(),
    now = audio.currentTime;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (slide) osc.frequency.exponentialRampToValueAtTime(slide, now + duration);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(volume, now + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(danceBus ?? musicBus);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

type Style =
  | "epic"
  | "cyber"
  | "rush"
  | "western"
  | "party"
  | "tension"
  | "abyss"
  | "craft";

const styleOf: Record<string, Style> = {
  // Epic dark-fantasy battle
  boss_titan: "epic",
  boss_dragon: "epic",
  gladiator: "epic",
  castle: "epic",
  sumo: "epic",
  cannon: "epic",
  king: "epic",
  maze: "epic",
  // Sleek synthwave / sci-fi
  tron: "cyber",
  laser: "cyber",
  magnet: "cyber",
  sniper: "cyber",
  pinball: "cyber",
  keyboard: "cyber",
  // High-speed chase / race
  lava: "rush",
  rally: "rush",
  ski: "rush",
  grapple: "rush",
  hotfloor: "rush",
  iceberg: "rush",
  boulder: "rush",
  train_heist: "rush",
  sky_drop: "rush",
  derby: "rush",
  // Twilight western / heist groove
  duel: "western",
  team_heist: "western",
  traffic: "western",
  depot: "western",
  // Playful Mario/Pummel Party bounce
  soccer: "party",
  team_basket: "party",
  team_penalty: "party",
  captain_says: "party",
  ctf: "party",
  dodge: "party",
  bumper: "party",
  balloon: "party",
  crown: "party",
  ink: "party",
  team_paint: "party",
  tug: "party",
  koth: "party",
  payload: "party",
  // Stealth / survival thriller
  vault: "tension",
  meteor: "tension",
  blade: "tension",
  boss_tag: "tension",
  boss_sniper: "tension",
  spotlight: "tension",
  roulette: "tension",
  blind_maze: "tension",
  dalgona: "tension",
  glass_bridge: "tension",
  sinking_ship: "tension",
  demolition: "tension",
  boss_prophunt: "tension",
  bounty_hunt: "tension",
  liars_court: "tension",
  roulette_gun: "tension",
  defuse: "tension",
  auction: "tension",
  watch: "tension",
  beach: "tension",
  team_bomb: "tension",
  // Atmospheric floating / icy / deep
  deep: "abyss",
  lunar: "abyss",
  pulse: "abyss",
  beacon: "abyss",
  ice: "abyss",
  hex: "abyss",
  seesaw: "abyss",
  fishing: "abyss",
  climb: "abyss",
  // Clockwork / precision craft
  mill: "craft",
  stack: "craft",
  crates: "craft",
  pendulum: "craft",
  team_bridge: "craft",
  bow: "craft",
  curl: "craft",
  shield: "craft",
};

const themes: Record<
  Style,
  {
    tempo: number;
    root: number;
    chords: number[];
    melody: number[];
    arp: number[];
    bassWave: OscillatorType;
    leadWave: OscillatorType;
  }
> = {
  epic: {
    tempo: 4.0,
    root: 45, // A2
    chords: [0, -4, -2, -5],
    melody: [12, -1, 15, 19, 17, -1, 15, 14, 12, -1, 19, 22, 19, -1, 17, 15],
    arp: [0, 7, 12, 15],
    bassWave: "sawtooth",
    leadWave: "triangle",
  },
  cyber: {
    tempo: 4.5,
    root: 48, // C3
    chords: [0, -4, -2, -5],
    melody: [12, 15, 19, 15, 22, 19, 15, 12, 14, 17, 19, 17, 24, 19, 17, 14],
    arp: [0, 12, 7, 15],
    bassWave: "sawtooth",
    leadWave: "sine",
  },
  rush: {
    tempo: 5.0,
    root: 50, // D3
    chords: [0, 3, 5, 7],
    melody: [12, -1, 14, 17, 19, 17, 14, -1, 21, -1, 19, 17, 14, 17, 19, -1],
    arp: [0, 7, 12, 17],
    bassWave: "triangle",
    leadWave: "triangle",
  },
  western: {
    tempo: 3.8,
    root: 45, // A2
    chords: [0, 0, 5, 4],
    melody: [12, -1, 15, 12, 18, 17, 15, -1, 12, -1, 19, 17, 15, 14, 12, -1],
    arp: [0, 7, 10, 15],
    bassWave: "triangle",
    leadWave: "sawtooth",
  },
  party: {
    tempo: 4.6,
    root: 53, // F3
    chords: [0, 5, 7, 4],
    melody: [12, 16, 19, -1, 21, 19, 16, 14, 12, 14, 16, 19, 24, -1, 19, -1],
    arp: [0, 4, 7, 12],
    bassWave: "triangle",
    leadWave: "sine",
  },
  tension: {
    tempo: 4.1,
    root: 43, // G2
    chords: [0, 1, 0, -2],
    melody: [12, -1, -1, 15, 13, -1, 12, -1, 19, -1, 18, -1, 15, -1, 13, -1],
    arp: [0, 6, 7, 12],
    bassWave: "sine",
    leadWave: "triangle",
  },
  abyss: {
    tempo: 3.4,
    root: 48, // C3
    chords: [0, -3, -5, -2],
    melody: [19, -1, 15, -1, 22, -1, 19, 15, 17, -1, 14, -1, 24, -1, 19, -1],
    arp: [0, 7, 14, 15],
    bassWave: "sine",
    leadWave: "sine",
  },
  craft: {
    tempo: 4.2,
    root: 47, // B2
    chords: [0, 5, 3, 7],
    melody: [12, 15, 19, 15, 14, 17, 21, 17, 15, 19, 22, 19, 17, 15, 14, -1],
    arp: [0, 7, 12, 14],
    bassWave: "triangle",
    leadWave: "triangle",
  },
};

// The gramophone needs an instant cut even while a note is ringing.
let danceBus: GainNode | undefined;
let lastWave = 0;
export function partySounds(m: Match, prev: Match | undefined, player?: Cast[number]) {
  const running = m.phase === "play";
  const same = prev?.phase === "play" && prev.game === m.game && prev.revision === m.revision;
  if (!same) lastWave = 0;
  if (!running || m.game !== "death_chairs" || chairsStopped(m.shared)) {
    if (danceBus && audio) {
      danceBus.gain.setTargetAtTime(0, audio.currentTime, .003);
      const old = danceBus;
      setTimeout(() => old.disconnect(), 80);
      danceBus = undefined;
    }
  }
  if (!running || !audio || !sfxBus || muted) return;
  const a = m.shared.tiles;
  const old = same ? prev.shared.tiles : [];
  if (m.game === "death_chairs" && old[1] !== a[1]) {
    if (a[1] === 1) {
      noiseBurst(.1, .14, 3400, .8, "bandpass", sfxBus, 0, 170);
      oscVoice(815, 170, .11, .063, "sawtooth");
    } else if (a[1] === 2) {
      oscVoice(146, 34, .6, .11);
      noiseBurst(.34, .2, 710, .8, "lowpass", sfxBus, .05, 127);
    }
  }
  if (m.game === "liars_court") {
    if ((a[6] === 2 || a[6] === 3) && a[6] !== old[6]) {
      for (const delay of [.32, .41]) {
        oscVoice(220, 48, .19, delay === .32 ? .21 : .08, "triangle", delay);
        noiseBurst(.12, .13, 1180, 1, "bandpass", sfxBus, delay, 340);
      }
    } else if (a[2] !== old[2] && a[5] > 0) {
      noiseBurst(.16, .08, 2300, .82, "bandpass", sfxBus, 0, 6200);
    }
  }
  if (m.game !== "echo_hunt" || !player?.sim || player.out) return;
  const field = echoState(m.shared);
  if (!field) return;
  const previous = same ? echoState(prev.shared) : undefined;
  if (field.global && !previous?.global) oscVoice(195, 1150, .67, .058, "sine");
  if (field.sudden && !previous?.sudden) oscVoice(95, 475, .48, .095, "triangle");
  const yaw = player.sim.angle;
  for (const wave of field.waves) {
    if (wave.id <= lastWave) continue;
    lastWave = wave.id;
    if (field.t - wave.t > .3) continue;
    const dx = wave.x - player.x, dz = wave.z - player.z;
    const dist = Math.max(.25, Math.hypot(dx, dz));
    const pan = audio.createStereoPanner();
    pan.pan.value = Math.max(-1, Math.min(1, (dx * Math.cos(yaw) + dz * Math.sin(yaw)) / dist));
    pan.connect(sfxBus);
    const v = wave.owner === player.id ? .065 : .19 / (1 + dist * .155);
    const shot = wave.kind === "shot", jump = wave.kind === "jump";
    noiseBurst(shot ? .21 : .105, v, shot ? 4400 : 810, .75, "bandpass", pan, 0, shot ? 460 : 180);
    oscVoice(shot ? 760 : jump ? 150 : 220, shot ? 125 : 64, .16, v * .86, "triangle", 0, .003, pan);
    noiseBurst(.19, v * .36, 1180, 1.5, "bandpass", pan, .116, 500);
  }
}

let lastBeat = "";
function music(m: Match, t: number) {
  if (m.phase === "council") {
    if(m.ceremony){
      const f=m.ceremony, c=m.council!;
      const beat=Math.floor(c.timer*(f.kind==="duel"?2.05:1.32));
      const key=m.revision+"/"+beat;
      if(key!==lastBeat){
        lastBeat=key;
        if(f.kind==="crown"){if(!beat)tone(360,1080,.85,.14)}
        else {tone(83,31,.18,.18);setTimeout(()=>tone(69,32,.14,.12),145)}
      }
      return;
    }
    // Dark, atmospheric candlelit chamber underscore (quiet, suspenseful D minor)
    const mult = m.council?.multiplier || 1;
    const step = Math.floor(t * (mult >= 3 ? 3.2 : mult === 2 ? 2.7 : 2.2));
    const key = "council/" + step;
    if (lastBeat === key) return;
    lastBeat = key;
    const bar = Math.floor(step / 8) % 4;
    const root = [38, 36, 34, 33][bar]; // D2 -> C2 -> Bb1 -> A1 dark descent
    if (step % 8 === 0) {
      voice(hz(root), 2.8, 0.024, "sine", 0.14);
      voice(hz(root + 12), 2.4, 0.015, "triangle", 0.16);
      voice(hz(root + 15), 2.2, 0.011, "sine", 0.2);
    }
    const bell = [12, -1, 15, 19, -1, 17, 15, -1][step % 8];
    if (bell >= 0) {
      voice(hz(root + bell + 12), 0.72, 0.01, "sine", 0.03);
    }
    if (step % 4 === 0) {
      voice(76 + mult * 8, 0.22, 0.02, "sine", 0.008, 38);
    }
    if ((m.council?.roundNext ?? 1) >= 6 && step % 32 === 18) {
      councilCue("thunder");
    }
    return;
  }
  if (m.phase === "awards") {
    // Classy quiet suspense underscore for the Awards Gala
    const step = Math.floor(t * 3.2);
    const key = "awards/" + step;
    if (lastBeat === key) return;
    lastBeat = key;
    const bar = Math.floor(step / 8) % 4;
    const root = [48, 50, 52, 55][bar]; // gentle rising suspense C - D - E - G
    if (step % 8 === 0) {
      voice(hz(root), 1.9, 0.022, "sine", 0.08);
      voice(hz(root + 7), 1.8, 0.013, "sine", 0.12);
      voice(hz(root + 14), 1.6, 0.01, "triangle", 0.14);
    }
    // Gentle sparkling harp arpeggio
    const arp = [12, 14, 19, 24, 19, 14, 16, 19][step % 8];
    voice(hz(root + arp), 0.45, 0.011, "sine", 0.02);
    // Soft heartbeat timpani pulse
    if (step % 4 === 0) voice(96, 0.18, 0.024, "sine", 0.005, 42);
    return;
  }

  if (m.phase === "final") {
    // Warm, triumphant, quiet Grand Finale Podium celebration loop!
    const step = Math.floor(t * 3.8);
    const key = "final/" + step;
    if (lastBeat === key) return;
    lastBeat = key;
    const bar = Math.floor(step / 8) % 4;
    const root = [48, 55, 57, 53][bar]; // C - G - Am - F uplifting anthem
    const third = bar === 2 ? 3 : 4;
    if (step % 8 === 0) {
      // Warm chord pad
      voice(hz(root), 1.7, 0.024, "triangle", 0.06);
      voice(hz(root + third + 12), 1.6, 0.014, "sine", 0.08);
      voice(hz(root + 7 + 12), 1.6, 0.013, "sine", 0.08);
    }
    const fanfare = [12, -1, 16, 19, 24, -1, 21, 19, 19, -1, 16, 14, 16, -1, 12, -1][
      step % 16
    ];
    if (fanfare >= 0) {
      voice(hz(root + fanfare), 0.42, 0.017, "triangle", 0.015);
    }
    if (step % 4 === 0) voice(110, 0.16, 0.022, "sine", 0.005, 46);
    if (step % 4 === 2) voice(320, 0.08, 0.008, "triangle", 0.005, 190);
    return;
  }

  if (m.phase !== "play") {
    lastBeat = "";
    return;
  }

  if (m.game === "echo_hunt") return; // Listen for steps and decoys.
  if (m.game === "death_chairs") {
    if (chairsStopped(m.shared) || !audio || !musicBus) return;
    if (!danceBus) {
      danceBus = audio.createGain();
      danceBus.connect(musicBus);
    }
    const cycle = m.shared.tiles[0] ?? 1;
    const beat = Math.floor(Math.max(0, m.elapsed - (m.shared.tiles[3] ?? 0)) * (4.25 + .16 * cycle));
    const key = "waltz/" + cycle + "/" + beat;
    if (lastBeat === key) return;
    lastBeat = key;
    const root = [50, 46, 53, 45][Math.floor(beat / 6) % 4];
    const third = root === 50 ? 3 : 4;
    if (beat % 6 === 0) {
      voice(hz(root - 12), .42, .067, "triangle");
      voice(hz(root), .28, .035);
    } else if (beat % 2 === 0) {
      voice(hz(root + third), .16, .036);
      voice(hz(root + 7), .16, .03);
    }
    const pitch = [12, 19, 12 + third, 7, 14, 12 + third][beat % 6];
    voice(hz(root + pitch), .27, .046, "triangle", .006);
    voice(hz(root + pitch + 12), .12, .011, "sine", .003);
    return;
  }
  const style = m.game==="supper" ? (m.elapsed<45?"rush":m.elapsed<90?"tension":"epic") : styleOf[m.game] ?? "party";
  const theme = themes[style];
  const urgent = m.left > 0 && m.left <= 10 ? 1.12 : 1;
  const step = Math.floor(m.elapsed * theme.tempo * urgent);
  const key = m.round + "/" + step;
  if (lastBeat === key) return;
  lastBeat = key;

  const chordShift = theme.chords[Math.floor(step / 8) % theme.chords.length];
  const root = theme.root + chordShift;

  // Quiet warm bassline on beats
  if (step % 4 === 0) {
    voice(hz(root), 0.52, 0.024, theme.bassWave, 0.015);
  } else if (step % 4 === 2 && (style === "cyber" || style === "rush" || style === "party")) {
    voice(hz(root + 12), 0.24, 0.014, theme.bassWave, 0.01);
  }

  // Subtle melodic motif
  const note = theme.melody[step % theme.melody.length];
  if (note >= 0) {
    voice(hz(root + note), 0.28, 0.015, theme.leadWave, 0.012);
  }

  // Soft background arpeggio shimmer on offbeats
  if (step % 2 === 1) {
    const a = theme.arp[Math.floor(step / 2) % theme.arp.length];
    voice(hz(root + 12 + a), 0.22, 0.0085, "sine", 0.015);
  }

  // Layered percussion pulse with soft noise hi-hat & snare brush
  if (step % 4 === 0) voice(112, 0.13, 0.024, "sine", 0.004, 38);
  if (step % 4 === 2 && style !== "abyss") {
    voice(235, 0.07, 0.011, "triangle", 0.004, 110);
    noiseBurst(0.055, 0.016, 1900, 1.2, "bandpass", musicBus);
  }
  if (step % 2 === 1 && (style === "rush" || style === "cyber" || style === "party" || urgent > 1)) {
    noiseBurst(0.028, 0.01, 5600, 1.8, "highpass", musicBus);
  }
}
