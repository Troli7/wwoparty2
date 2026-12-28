import { paintCard } from "./cardArt";
import { maxPlayers } from "./capacity";
﻿import * as T from "three";
import { group, mesh, box, camera, batchRigid, type Match } from "./world";
import { games, rules, type Game } from "./rules";
import { isTeamGame } from "./teamGames";
import { isFpp } from "./fpp";

const clamp = (x: number) => Math.max(0, Math.min(1, x));
const gold = 0xe6a43d;
const tau = Math.PI * 2;
type Council = NonNullable<Match["council"]>;
const ray = new T.Raycaster();
const faces: T.Mesh[] = [];
export function cardAt(x: number, y: number) {
  ray.setFromCamera(
    new T.Vector2((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2),
    camera,
  );
  const hit = ray.intersectObjects(faces, false)[0];
  return hit ? faces.indexOf(hit.object as T.Mesh) : -1;
}
let hover = -1;
export function highlightCard(i: number) {
  hover = i;
}

// Each face has its own reusable canvas. The deck never retains the entire deck.
function engrave(ctx: CanvasRenderingContext2D, id: Game) {
  const n = games.indexOf(id) + 1;
  const team = isTeamGame(id),
    fpp = isFpp(id);
  const ice = /ski|ice|snow|curl|deep|pulse|lunar|echo|shield/.test(id);
  const fire = /lava|forge|cannon|duel|hotfloor|dragon|fire|meteor|bomb/.test(
    id,
  );
  const color = team
    ? "#ce556b"
    : fpp
      ? "#427fc0"
      : ice
        ? "#208ca3"
        : fire
          ? "#cf532c"
          : ["#388f83", "#9061b9", "#be7741"][n % 3];
  const grad = ctx.createLinearGradient(0, 0, 0, 630);
  grad.addColorStop(0, "#15152b");
  grad.addColorStop(0.63, color);
  grad.addColorStop(1, "#17111c");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 480, 680);
  ctx.strokeStyle = "#f2ca7e";
  for (const inset of [9, 20]) {
    ctx.lineWidth = inset === 9 ? 6 : 1.6;
    ctx.strokeRect(inset, inset, 480 - inset * 2, 680 - inset * 2);
  }
  function disk(x: number, y: number, r: number, c: string) {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, tau);
    ctx.fill();
  }
  function text(s: string, y: number, size: number, c = "#ffe2a3") {
    ctx.font = "bold " + size + "px Georgia";
    ctx.textAlign = "center";
    ctx.fillStyle = c;
    ctx.fillText(s, 240, y, 400);
  }
  for (let i = 0; i < 70; i++)
    disk(
      32 + ((i * 179 + n * 71) % 415),
      92 + ((i * 41) % 298),
      (i % 3) + 1,
      "#fff0bb",
    );
  ctx.save();
  ctx.beginPath();
  ctx.rect(21, 83, 438, 360);
  ctx.clip();
  const x = 180 + ((n * 71) % 130);
  for (let i = 0; i < 34; i++) {
    ctx.beginPath();
    ctx.moveTo(x, 267);
    ctx.lineTo(
      x + Math.cos((i * tau) / 34) * 350,
      267 + Math.sin((i * tau) / 34) * 350,
    );
    ctx.strokeStyle = "#ffe7ad38";
    ctx.stroke();
  }
  disk(x, 267, 106, "#ffcf77");
  disk(x, 267, 94, "#ffebad");
  for (let l = 0; l < 3; l++) {
    ctx.fillStyle = ["#5b4763", "#322c48", "#181b31"][l];
    ctx.beginPath();
    ctx.moveTo(0, 460);
    for (let i = 0; i <= 12; i++)
      ctx.lineTo(i * 43, 294 + l * 49 - ((i * 97 + n * 13 + l * 23) % 101));
    ctx.lineTo(500, 460);
    ctx.fill();
  }
  ctx.fillStyle = "#15152a";
  const triangle = (x: number, y: number, w: number, h: number, c: string) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(x - w, y);
    ctx.lineTo(x, y - h);
    ctx.lineTo(x + w, y);
    ctx.fill();
  };
  if (ice) {
    for (let i = 0; i < 5; i++) {
      const a = i * 102 + 29,
        h = 135 + ((n * 51 + i * 179) % 136);
      triangle(a, 398, 138, h, "#294b68");
      triangle(a, 398 - h * 0.58, 59, h * 0.42, "#e8fafa");
    }
    ctx.fillStyle = "#276585";
    ctx.fillRect(10, 373, 470, 72);
    for (let i = 0; i < 11; i++) {
      ctx.fillStyle = "#bae8ed";
      ctx.fillRect(i * 43, 378 + ((i * 19) % 45), 30, 4);
    }
  } else if (team) {
    for (const d of [-1, 1]) {
      const a = 240 + d * 99;
      ctx.fillStyle = "#24192d";
      ctx.fillRect(a - 5, 145, 10, 242);
      disk(a, 145, 10, "#fbd378");
      ctx.fillStyle = d < 0 ? "#d53947" : "#367bc2";
      ctx.fillRect(a - 57, 163, 114, 124);
      triangle(a, 287, 57, -38, ctx.fillStyle);
      ctx.fillStyle = "#ffe7ae";
      ctx.save();
      ctx.translate(a, 223);
      ctx.rotate(0.785);
      ctx.fillRect(-21, -21, 42, 42);
      ctx.restore();
    }
  } else if (fpp) {
    if (id === "ronin" || id === "fireflies") {
      ctx.fillRect(107, 165, 22, 219);
      ctx.fillRect(352, 165, 22, 219);
      ctx.fillRect(65, 150, 350, 27);
      ctx.fillRect(91, 204, 297, 15);
      for (const x of [162, 319]) {
        ctx.fillRect(x, 214, 3, 33);
        disk(x, 251, 19, "#f44930");
        disk(x, 250, 10, "#ffca5f");
      }
    } else {
      for (let j = 0; j < 3; j++) {
        ctx.strokeStyle = j ? "#ffeac7" : "#13182c";
        ctx.lineWidth = j ? 8 : 24;
        ctx.beginPath();
        ctx.arc(240, 250, 110 - j * 30, 0, tau);
        ctx.stroke();
      }
      ctx.fillRect(82, 246, 316, 8);
      ctx.fillRect(236, 120, 8, 251);
    }
  } else if (fire) {
    triangle(240, 390, 220, 185, "#301c2c");
    for (let i = 0; i < 24; i++)
      disk(240 + Math.sin(i * 31) * i * 4, 207 - i * 5, 3 + (i % 5), "#fc6c2b");
    triangle(240, 213, 31, -115, "#ff8434");
  } else if (/rally|traffic|wings|bumper|boulder|climb/.test(id)) {
    triangle(240, 452, 190, 228, "#101426");
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = "#ffdb8d";
      ctx.fillRect(238 - i, 260 + i * 26, 5 + i * 2, 11 + i);
    }
    for (let i = 0; i < 14; i++)
      for (let j = 0; j < 3; j++) {
        ctx.fillStyle = (i + j) % 2 ? "#15172b" : "#fff7dd";
        ctx.fillRect(86 + i * 22, 135 + j * 22, 22, 22);
      }
  } else
    for (let k = 0; k < 5; k++) {
      const a = 240 + (k - 2) * 46,
        y = 202 + Math.abs(k - 2) * 29;
      ctx.fillRect(a - 19, y, 38, 191);
      ctx.beginPath();
      ctx.moveTo(a - 26, y);
      ctx.lineTo(a, y - 54);
      ctx.lineTo(a + 26, y);
      ctx.fill();
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = "#ffd87f";
        ctx.fillRect(a - 4, y + 11 + i * 23, 8, 14);
      }
      ctx.fillStyle = "#15152a";
    }
  ctx.restore();
  disk(240, 416, 58, "#f9ce79");
  disk(240, 416, 53, "#241829");
  text(
    team ? "⚔" : fpp ? "◎" : ice ? "❄" : fire ? "♨" : ["♜", "✦", "♛"][n % 3],
    437,
    61,
  );
  text("W W O     /     " + String(n).padStart(2, "0"), 65, 26);
  const title = rules[id][0].replace(/^FPP · /, "").toUpperCase();
  const words = title.split(" ");
  let split = 1;
  for (let i = 2; i < words.length; i++)
    if (
      Math.abs(words.slice(0, i).join(" ").length - title.length / 2) <
      Math.abs(words.slice(0, split).join(" ").length - title.length / 2)
    )
      split = i;
  if (title.length > 14 && words.length > 1) {
    text(words.slice(0, split).join(" "), 524, 39, "#fff3d4");
    text(words.slice(split).join(" "), 570, 39, "#fff3d4");
  } else text(title, 547, 43, "#fff3d4");
  text(team ? "DRUŻYNOWA" : fpp ? "FPP" : "KAŻDY NA KAŻDEGO", 630, 23);
}
function makeCard(root: T.Group) {
  const g = group(root);
  const canvas = document.createElement("canvas");
  canvas.width = 480;
  canvas.height = 680;
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  const burn = { value: 0 }, glint = { value: -1 };
  const mat = new T.MeshBasicMaterial({ map: tex, side: T.DoubleSide });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.burn = burn;
    shader.uniforms.glint = glint;
    shader.fragmentShader =
      "uniform float burn, glint;\n" +
      shader.fragmentShader.replace(
        "#include <map_fragment>",
        `#include <map_fragment>
      diffuseColor.rgb += vec3(.23,.18,.12)*max(0.,1.-abs(vMapUv.x+.35*vMapUv.y-glint)*8.);
      float edge = vMapUv.y + .055*sin(18.*vMapUv.x) + .032*sin(43.*vMapUv.x+vMapUv.y*15.) + .018*sin(88.*vMapUv.x) + .12 - burn*1.3;
      if(edge < .0) discard;
      if(burn > 0. && edge < .085) diffuseColor.rgb = mix(vec3(1.,.09,.005),vec3(1.,.88,.18),edge/.085);`,
      );
  };
  const face = new T.Mesh(new T.PlaneGeometry(1, 1.416), mat);
  g.add(face);
  faces.push(face);
  const base = box(g, gold, 0, 0, -0.024, 1.018, 1.434, 0.04);
  const back = box(g, 0x542639, 0, 0, -0.046, 0.95, 1.36, 0.009);
  const crest = box(g, gold, 0, 0, -0.056, 0.43, 0.43, 0.012);
  crest.rotation.z = 0.785;
  const sparks = new T.InstancedMesh(
    new T.OctahedronGeometry(0.021),
    new T.MeshBasicMaterial({ color: 0xffae38 }),
    32,
  );
  g.add(sparks);
  sparks.frustumCulled = false;
  const obj = new T.Object3D();
  let prev = "", requested = "";
  return (id: Game | undefined, i: number, c: Council, t: number) => {
    g.visible = !!id;
    if (!id) return;
    if (prev !== id) {
      engrave(canvas.getContext("2d")!, id);
      tex.needsUpdate = true;
      prev = id;
      requested = "";
    }
    if(requested!==id && (c.step!=="draw" || c.timer>=2.35)){
      requested=id;
      const photo=new Image();
      photo.onload=()=>{
        if(prev!==id)return;
        paintCard(canvas.getContext("2d")!,id,photo);
        tex.needsUpdate=true;
      };
      photo.src="/deck/"+id+".jpg";
    }
    const draw = c.step === "draw",
      reveal = c.step === "reveal";
    const chosen = reveal && id === c.chosen;
    const rise = chosen ? 1 - (1 - clamp(c.timer / 0.82)) ** 3 : 0;
    const deal =
      draw || reveal ? 1 : 1 - (1 - clamp((c.timer - i * 0.115) / 0.58)) ** 3;
    const hot = c.step === "pick" && i === hover;
    glint.value=hot||chosen?(t*1.1)%2.5-.3:-1;
    const f = draw ? clamp((c.timer - 2.35) / 0.48) : 0;
    const size = Math.min(1, camera.aspect / 1.26);
    g.position.set(
      (i - 1) * 1.24 * deal * (1 - rise) * size,
      1.28 +
        0.47 * deal +
        rise * 0.29 +
        f * 0.16 +
        (hot ? 0.14 : 0) +
        0.018 * Math.sin(t * 3 + i),
      0.13 + rise * 0.19,
    );
    g.rotation.set(
      -1.57 + 0.85 * deal + 0.16 * rise,
      (1 - deal) * 2.6,
      (1 - i) * 0.067 * (1 - rise),
      "YXZ",
    );
    g.rotateY(Math.PI * (1 - deal));
    g.scale.setScalar(size * (1 + rise * 0.18 + f * 0.13 + (hot ? 0.07 : 0)));
    burn.value = reveal && !chosen ? clamp((c.timer - 0.12) / 1.13) : 0;
    base.visible = back.visible = crest.visible = burn.value === 0;
    sparks.visible = burn.value > 0 && burn.value < 1;
    if (sparks.visible) {
      for (let j = 0; j < 32; j++) {
        const a = (c.timer * 1.8 + j * 0.328) % 1;
        obj.position.set(
          0.49 * Math.sin(j * 71) + 0.06 * Math.sin(t * 9 + j),
          1.38 * (burn.value - 0.53) + a * 0.43,
          0.08 + a * 0.26,
        );
        obj.scale.setScalar(1 - a);
        obj.updateMatrix();
        sparks.setMatrixAt(j, obj.matrix);
      }
      sparks.instanceMatrix.needsUpdate = true;
    }
  };
}

export function councilProps(root: T.Group) {
  const cards = [makeCard(root), makeCard(root), makeCard(root)];
  const candles = group(root);
  const flames = new T.InstancedMesh(
    new T.ConeGeometry(0.066, 0.24, 7),
    new T.MeshBasicMaterial({ color: 0xffb03c }),
    25,
  );
  const cores = new T.InstancedMesh(
    new T.OctahedronGeometry(0.051),
    new T.MeshBasicMaterial({ color: 0xfff8bd }),
    25,
  );
  const halo = new T.InstancedMesh(
    new T.SphereGeometry(0.142, 8, 6),
    new T.MeshBasicMaterial({
      color: 0xff9a27,
      transparent: true,
      opacity: 0.17,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
    25,
  );
  const bodies = new T.InstancedMesh(
    new T.CylinderGeometry(0.113, 0.13, 0.34, 12),
    new T.MeshStandardMaterial({ color: 0xf9dfbb }),
    25,
  );
  const brass = new T.InstancedMesh(
    new T.CylinderGeometry(0.194, 0.148, 0.073, 12),
    new T.MeshStandardMaterial({ color: gold }),
    25,
  );
  const wick = new T.InstancedMesh(
    new T.CylinderGeometry(0.014, 0.014, 0.08, 6),
    new T.MeshBasicMaterial({ color: 0x271720 }),
    25,
  );
  for (const o of [flames, cores, halo, bodies, brass, wick]) {
    o.frustumCulled = false;
    candles.add(o);
  }
  const obj = new T.Object3D();
  const crowns = Array.from({ length: maxPlayers }, () => {
    const crown = group(root);
    mesh(crown, new T.CylinderGeometry(0.35, 0.29, 0.15, 12, 1, true), gold);
    for (let j = 0; j < 8; j++) {
      const a = (j * tau) / 8;
      mesh(
        crown,
        new T.ConeGeometry(0.127, j % 2 ? 0.24 : 0.37, 4),
        0xffd260,
        0.31 * Math.sin(a),
        0.16,
        0.31 * Math.cos(a),
      );
      mesh(
        crown,
        new T.OctahedronGeometry(0.057),
        0xc12835,
        0.345 * Math.sin(a),
        0,
        0.345 * Math.cos(a),
      );
    }
    const combined = batchRigid(crown)!;
    combined.material.emissive.setHex(0x814600);
    return crown;
  });
  const book = group(root, 0, 1.155, 0);
  const pages = [0, 1].map((i) => {
    const g = group(book);
    box(g, 0x682837, 0.46, 0, 0, 0.94, 0.062, 1.25);
    const side = i ? -1 : 1;
    box(g, 0xf6d598, 0.46, side * 0.066, 0, 0.89, 0.075, 1.18);
    for (const z of [-0.51, 0.51])
      box(g, 0xb67d36, 0.46, side * 0.107, z, 0.74, 0.006, 0.02);
    if (i) {
      mesh(
        g,
        new T.CylinderGeometry(0.28, 0.28, 0.014, 24),
        0xad7730,
        0.46,
        -0.11,
        0,
      );
      mesh(
        g,
        new T.CylinderGeometry(0.25, 0.25, 0.016, 24),
        0x782437,
        0.46,
        -0.119,
        0,
      );
      for (const x of [0.37, 0.55])
        for (const d of [-1, 1])
          box(g, gold, x, -0.13, 0, 0.026, 0.008, 0.215).rotation.y = d * 0.54;
      for (const z of [-0.38, 0.38])
        box(g, 0x9d713e, 0.46, -0.108, z, 0.11, 0.008, 0.11).rotation.y = 0.785;
    } else
      for (let j = 0; j < 10; j++)
        box(
          g,
          0x7d4827,
          0.45,
          0.106,
          -0.38 + j * 0.085,
          j % 3 ? 0.64 : 0.43,
          0.006,
          0.014,
        );
    batchRigid(g);
    return g;
  });
  return (m: Match, ids: number[], t: number) => {
    const c = m.council!,
      f = m.ceremony;
    const first =
      (c.step === "focus" && !c.announcement) ||
      c.step === "glove" ||
      c.step === "milestone";
    const progress = first ? clamp((c.timer - 0.28) / 0.56) : 1;
    const draw = c.step === "draw";
    if (c.step !== "pick") hover = -1;
    cards.forEach((card, i) => {
      const u = c.timer / 2.35;
      const idx = Math.floor(u * u * 4 + c.timer * (11 - u * 6));
      card(
        draw
          ? i === 1
            ? u >= 1
              ? c.chosen || c.options[0]
              : c.options[idx % c.options.length]
            : undefined
          : c.step === "pick" || c.step === "reveal"
            ? c.options[i]
            : undefined,
        i,
        c,
        t,
      );
    });
    const count = f && f.kind !== "dark" ? ids.length : 25;
    for (const o of [flames, cores, halo, bodies, brass, wick]) o.count = count;
    for (let i = 0; i < count; i++) {
      const a = (tau * i) / count + (count === 25 ? 0 : Math.PI * 0.12 + 0.246);
      const x = Math.sin(a) * 2.64,
        z = Math.cos(a) * 2.64;
      let lit = i < m.round - 1 ? 0 : i === m.round - 1 ? 1 - progress : 1;
      if (f) {
        lit =
          f.kind === "dark"
            ? i === 24
              ? 1 - clamp((c.timer - 0.15) * 2.4)
              : 0
            : f.kind === "crown"
              ? Number(f.champions.includes(ids[i]))
              : f.remaining.includes(ids[i])
                ? 1
                : ids[i] === c.pickerId
                  ? 1 - clamp((c.timer - 0.76) * 3)
                  : 0;
      }
      if (c.step === "collapse") lit *= 1 - clamp(c.timer * 1.45);
      const flicker =
        1 + 0.09 * Math.sin(t * 17 + i * 32) + 0.06 * Math.cos(t * 23 + i);
      obj.position.set(x, 1.133, z);
      obj.scale.setScalar(1);
      obj.updateMatrix();
      brass.setMatrixAt(i, obj.matrix);
      obj.position.y = 1.33;
      obj.updateMatrix();
      bodies.setMatrixAt(i, obj.matrix);
      obj.position.y = 1.515;
      obj.updateMatrix();
      wick.setMatrixAt(i, obj.matrix);
      obj.position.set(x + 0.009 * Math.sin(t * 8 + i), 1.55 + 0.089 * lit, z);
      obj.scale.set(lit, lit * flicker, lit);
      obj.updateMatrix();
      flames.setMatrixAt(i, obj.matrix);
      halo.setMatrixAt(i, obj.matrix);
      obj.position.y -= 0.055;
      obj.scale.y *= 1.6;
      obj.updateMatrix();
      cores.setMatrixAt(i, obj.matrix);
    }
    for (const o of [flames, cores, halo, bodies, brass, wick])
      o.instanceMatrix.needsUpdate = true;
    book.visible = !!f;
    pages[0].rotation.z = 0.085;
    pages[1].rotation.z =
      f?.kind === "dark"
        ? Math.PI * (0.03 + 0.94 * clamp((c.timer - 1.28) / 1.43))
        : Math.PI - 0.085;
    crowns.forEach((crown, i) => {
      crown.visible = !!f?.champions.includes(ids[i]);
      if (!crown.visible) return;
      const a = (i * tau) / ids.length + Math.PI * 0.12;
      crown.position.set(
        Math.sin(a) * 4.12,
        2.1 + 0.63 * (1 - clamp(c.timer / 0.9)) ** 2 + 0.045 * Math.sin(t * 3),
        Math.cos(a) * 4.12,
      );
      crown.rotation.y = t * 1.45;
    });
  };
}
