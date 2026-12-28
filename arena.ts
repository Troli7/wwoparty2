import { separate, roofBounds, streetBounds, titanBounds } from "./combat";
import { reactor, RoundSpace, rings, boxes } from "./space";
import { placementPoints } from "./capacity";
import {
  challengeRounds,
  decreeRounds,
  schedule,
  duelGames,
  steal,
  duelReward,
  drawDecrees,
  allTwists,
  twistInfo,
  buildBracket,
  advanceBracket,
  tournamentPlacements,
  type HistoryRow,
  type Slot,
  type DecreeId,
  type TwistId,
  type TournamentState,
} from "./challenge";
import { isFpp } from "./fpp";
import { lobbyRadius, springs, tokenAt } from "./rules";
import { initBoard, board } from "./festival";
import { roofCover,isChaos, initChaosBoard } from "./chaosGames";
import { paintWalls,isTeamGame, isCoreTeamGame, initTeamBoard, assignTeams } from "./teamGames";
import { duelCover,isGrand, initGrandBoard } from "./grandGames";
import { isParty, initPartyBoard } from "./partyGames";
import { isPartyTeam, initPartyTeamBoard } from "./partyTeamGames";
import { isAction, initActionBoard } from "./actionGames";
import { isTactics, initTacticsBoard, handleTacticsAction } from "./tacticsGames";
import { barriers, getCrates } from "./events";
import { pilot, simulate, type Shot } from "./simulation";
import { isEvent } from "./events";
import {
  fuseTime,
  scale,
  field,
  pillars,
  beachDecks,
  light,
  ripple,
  crypt,
  safe,
} from "./rules";
import { games, sawAngle, cog, sawX } from "./rules";
import {
  gates,
  finish,
  track,
  raceSpeed,
  seconds,
  type Phase,
  type Game,
} from "./rules";
import Rapier from "@dimforge/rapier3d-compat";
export const init = Rapier.init();
const R = lobbyRadius;
export function arena() {
  const space = new RoundSpace();
  const world = new Rapier.World({ x: 0, y: -24, z: 0 });
  const base = world.createCollider(
    Rapier.ColliderDesc.cylinder(0.7, R).setTranslation(0, -0.7, 0),
  );

  const rampAngle = Math.atan2(1.86, 2.4);
  const obstacles = [
    ...pillars.map(([x, z]) =>
      world.createCollider(
        Rapier.ColliderDesc.cylinder(0.85, 0.84)
          .setTranslation(x, 0.85, z)
          .setEnabled(false),
      ),
    ),
    ...beachDecks.flatMap(({ x, z, rampDir }) => {
      const a = -rampDir * rampAngle;
      return [
        world.createCollider(
          Rapier.ColliderDesc.cuboid(1.4, 0.14, 1.3)
            .setTranslation(x, 1.72, z)
            .setEnabled(false),
        ),
        world.createCollider(
          Rapier.ColliderDesc.cuboid(1.52, 0.12, 0.85)
            .setTranslation(x + rampDir * 2.6, 0.85, z)
            .setRotation({ x: 0, y: 0, z: Math.sin(a / 2), w: Math.cos(a / 2) })
            .setEnabled(false),
        ),
      ];
    }),
  ];
  const ball = world.createRigidBody(
    Rapier.RigidBodyDesc.dynamic()
      .setTranslation(0, 0.6, 0)
      .setLinearDamping(0.67)
      .setCcdEnabled(true),
  );
  world.createCollider(
    Rapier.ColliderDesc.ball(0.5)
      .setRestitution(0.56)
      .setDensity(0.29)
      .setFriction(0.3),
    ball,
  );
  let shooter = -1,
    token = 0;
  function serve() {
    ball.setTranslation({ x: 0, y: 0.6, z: 0 }, true);
    ball.setLinvel({ x: 0, y: 0, z: 0 }, true);
    ball.setAngvel({ x: 0, y: 0, z: 0 }, true);
    shooter = -1;
  }
  let revision = 0;
  let time = 0,
    paused = false;
  const spawn = [
    [0, 2.7],
    [-3, 0],
    [0, -3],
    [3, 0],
    [-2.5, 2.5],
    [2.5, 2.5],
    [-2.5, -2.5],
    [2.5, -2.5],
    [-4.6, 1.4],
    [4.6, -1.4],
  ];
  function add(id: number, name: string, bot = false, hat = bot ? id : 0) {
    const [x, z] = spawn[id];
    const body = world.createRigidBody(
      Rapier.RigidBodyDesc.dynamic()
        .setTranslation(x, 0.69, z)
        .lockRotations()
        .setCcdEnabled(true),
    );
    world.createCollider(
      Rapier.ColliderDesc.capsule(0.23, 0.45).setFriction(0),
      body,
    );
    return {
      name,
      team: 0,
      aim: 0,
      pitch: 0,
      stats: { earlyDeaths: 0, fastestDeath: 999, wins: 0, nearWins: 0, actions: 0 },
      suit: bot ? id % 7 : 0,
      pack: bot ? id % 8 : 0,
      bonus: 0,
      goals: 0,
      sim: pilot("traffic", 0, 1),
      hat,
      scarf: bot ? id % 6 : 0,
      color: 0,
      trail: bot ? (id % 6) + 1 : 0,
      win: bot ? id % 7 : 0,
      ready: bot,
      shield: 0,
      bot,
      score: 0,
      betBonus: 0,
      delta:0,
      atGate: false,
      portal: 0,
      metric: 0,
      finishTime: 0,
      runX: 0,
      runZ: 0,
      jump: 0,
      boost: 0,
      hurdle: 0,
      out: false,
      gain: 0,
      keys: new Set<string>(),
      taps: new Set<string>(),
      body,
      id,
      face: id ? Math.atan2(-x, -z) : 0,
      stun: 0,
      dash: 0,
      cool: 0,
      hit: 0,
      tumble: 0,
      last: -1,
      until: 0,
    };
  }

  type Player = ReturnType<typeof add>;
  const players: Player[] = [];
  function remove(p: Player) {
    const idx = players.indexOf(p);
    if (idx >= 0) players.splice(idx, 1);
    if(challenge && phase==="council" && council && players.length>=2){
      const next=council.roundNext;
      if(special(next)==="glove" && (actor===p.id||target===p.id)){
        if(actor===p.id)actor=players[Math.floor(Math.random()*players.length)].id;
        target=-1;council.pickerId=actor;council.pickerName=players.find(q=>q.id===actor)!.name;
        council.chosen="";council.options=[];enterCouncil("glove",12);
      }else if(special(next)==="betray" && p.id===target){
        target=-1;council.duration=Math.max(council.duration,council.timer+5);
      }
    }
    bets.delete(p.id);
    if (council?.step==="bet" || council?.step==="vote") {
      for (const [id,target] of bets) if(target===p.id) {
        bets.delete(id);
        council.duration=Math.max(council.duration,council.timer+5);
      }
    }
    if (council?.step==="finale" && players.length>=2 &&
        (council.pickerId===p.id || players.filter(q=>!announced.includes(q.id)).length<2)) {
      // Reframe the remaining finalists when a seat disappears during the ceremony.
      announced=announced.filter(id=>players.some(q=>q.id===id));
      const remaining=players.filter(q=>!announced.includes(q.id));
      if(remaining.length<2) announced=players.slice().sort((a,b)=>b.score-a.score).slice(2).map(q=>q.id);
      finaleStage="place";
      advanceFinale();
    }
    world.removeRigidBody(p.body);
    if (holder === p.id) holder = -1;
    if (shooter === p.id) shooter = -1;
    for (const q of players) if (q.last === p.id) q.last = -1;
  }
  const effects: { x: number; y: number; z: number; c: number }[] = [];
  function burst({ x, y, z }: Rapier.Vector, c: number) {
    effects.push({ x, y, z, c });
  }
  function reset(p: Player) {
    const [x, z] = spawn[p.id];
    p.body.setTranslation({ x, y: 0.68, z }, true);
    p.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    Object.assign(p, {
      stun: 0,
      dash: 0,
      cool: 0,
      hit: 0,
      tumble: 0,
      last: -1,
      face: p.id ? Math.atan2(-x, -z) : 0,
    });
  }

  function strike(p: Player, q: Player, force: number) {
    const a = p.body.translation(),
      b = q.body.translation();
    const angle = Math.atan2(b.x - a.x, b.z - a.z);
    const v=q.body.linvel();
    // Keep some lateral momentum, but cap the effect of consecutive impacts.
    const impact=Math.min(13,force+Math.max(0,-v.x*Math.sin(angle)-v.z*Math.cos(angle))*.16);
    q.body.setLinvel({
      x:Math.sin(angle)*impact+v.x*.14,
      y:Math.min(6.6,3.15+.19*impact+Math.max(0,v.y)*.18),
      z:Math.cos(angle)*impact+v.z*.14
    },true);
    q.tumble=Math.sin(angle-q.face)||.01;
    q.stun = Math.min(.49,.22+force*.019);
    q.dash = 0;
    q.last = p.id;
    q.until = time + 2;
    burst(b, 0xffc900);
  }

  let phase: Phase = "lobby",
    game: Game = "beach",
    round = 0,
    left = 0,
    radius = R,
    holder = -1,
    fuse = 0,
    lock = 0;
  let challenge = false;
  let usedGames: Game[] = [];
  type CouncilStep = "intro" | "draw" | "milestone" | "focus" | "pick" | "reveal" | "bet" | "finale" | "betray" | "glove" | "vote" | "decree" | "bracket";
  let council: {
    step: CouncilStep;
    timer: number;
    duration: number;
    pickerId: number;
    pickerName: string;
    options: Game[];
    chosen: Game | "";
    multiplier: number;
    announcement: "" | "double" | "quad" | "silence";
    roundNext: number;
  } | null = null;
  let plan=new Map<number,Slot>(),history:HistoryRow[]=[];
  let actor=-1,target=-1;
  let matchId="";
  // Rank delta tracking (overall rank before current round)
  const prevRank = new Map<number, number>();
  // Decree state
  let decreeOptions: [DecreeId, DecreeId] | [] = [];
  let activeDecree: DecreeId | "" = "";
  const decreeVotes = new Map<number, 0 | 1>();
  let pactPair: [number, number] | null = null;
  let leaderBeforeRound = -1;
  // Mid-round random twist state
  let plannedTwist: { id: TwistId; triggerAt: number } | null = null;
  let activeTwist: { id: TwistId; phase: "warn" | "active"; left: number } | null = null;
  let turboCounter = 0;
  // Round 25 1v1 Tournament Bracket state
  let tournament: TournamentState | null = null;

  function special(n=round){return challenge?plan.get(n)?.kind:undefined}
  function fighting(p:Player){
    if(special()==="tournament" && tournament && !tournament.done){
      const m = tournament.matches[tournament.current];
      return !!m && (p.id === m.a || p.id === m.b);
    }
    return special()!=="glove"||p.id===actor||p.id===target;
  }
  function voteDecree(id: number, choice: number, version: number) {
    if (
      phase !== "council" ||
      council?.step !== "decree" ||
      version !== revision ||
      (choice !== 0 && choice !== 1) ||
      decreeVotes.has(id) ||
      !players.some((p) => p.id === id)
    )
      return;
    decreeVotes.set(id, choice);
  }
  function capturePrevRanks() {
    prevRank.clear();
    for (const p of players) {
      prevRank.set(p.id, 1 + players.filter((q) => q.score > p.score).length);
    }
    const top = [...players].sort((a, b) => b.score - a.score)[0];
    leaderBeforeRound = top ? top.id : -1;
  }
  function chooseTarget(id:number,other:number,version:number){
    if(phase!=="council"||!council||revision!==version||id!==actor||other===id||target!==-1||
      !players.some(p=>p.id===id)||!players.some(p=>p.id===other))return;
    if(council.step==="betray"){
      target=other;council.duration=Math.min(council.duration,council.timer+1.1);
    }else if(council.step==="glove"){
      target=other;
      const defender=players.find(p=>p.id===other)!;
      council.pickerId=target;council.pickerName=defender.name;
      council.options=shuffle(duelGames.filter(g=>!usedGames.includes(g))).slice(0,3);
      enterCouncil("pick",defender.bot?3:20);
    }
  }
  const bets = new Map<number, number>();
  const betReward = 50;
  let announced: number[] = [];
  function placeBet(id:number,target:number,version:number) {
    if (phase !== "council" || (council?.step !== "bet" && council?.step !== "vote") || (council.step==="vote" && id===target) || version !== revision ||
        bets.has(id) || !players.some(p=>p.id===id) || !players.some(p=>p.id===target)) return;
    bets.set(id,target);
  }
  let finaleStage: "dark" | "duel" | "crown" | "place" = "dark";
  function beginFinale(){
    finaleStage="dark";
    announced = [];
    enterCouncil("finale", 3.2);
  }
  function ceremony(){
    if (council?.step !== "finale") return;
    const remaining = players.filter(p=>!announced.includes(p.id));
    const kind=finaleStage;
    const best = Math.max(...players.map(p=>p.score));
    const champions = kind==="crown" ? players.filter(p=>p.score===best).map(p=>p.id) : [];
    const subject = players.find(p=>p.id===council?.pickerId);
    return {kind, remaining:remaining.map(p=>p.id), champions,
      rank:subject ? 1+players.filter(p=>p.score>subject.score).length : 0,
      points:subject?.score ?? (kind==="crown" ? best : 0)};
  }
  function advanceFinale(){
    if (!council) return;
    const rest = players.filter(p=>!announced.includes(p.id)).sort((a,b)=>a.score-b.score);
    if(finaleStage==="crown"){
      council=null;phase="final";revision++;return;
    }
    const last=rest[0];
    if(finaleStage==="duel"){
      finaleStage="crown";
      enterCouncil("finale",4.4);
    }else if(rest.length<=2 || last.score===rest[rest.length-1].score){
      finaleStage="duel";council.pickerId=-1;
      enterCouncil("finale",4.8);
    }else{
      finaleStage="place";
      announced.push(last.id);
      council.pickerId=last.id;
      council.pickerName=last.name;
      enterCouncil("finale",2.45);
    }
  }
  function currentMultiplier(nextRound = round) {
    if(special(nextRound)==="glove")return 1;
    if (challenge) return nextRound >= total ? 4 : nextRound > 10 ? 2 : 1;
    return nextRound === total && total > 1 ? 2 : 1;
  }
  function drawUnused(count: number): Game[] {
    const reserve=duelGames.filter(g=>!usedGames.includes(g));
    const needDuel=[...plan].some(([n,s])=>n>round&&s.kind==="glove");
    // Team & 1vAll games are now allowed during betray! Only mask & court restrict them.
    const pool=games.filter(g=>!usedGames.includes(g)&&
      !(["mask","court"].includes(special(round+1)??"")&&isTeamGame(g))&&
      !(special(round+1)==="mask"&&["depot","sniper","fireflies","ronin","sunflight","driftshaft","duel","climb","fishing","lava","corsairs","balloon","deep","rally","stack","tron","bumper","curl","shield","forge","echo","lunar","bow","beach"].includes(g))&&
      !(needDuel&&reserve.length<=3&&reserve.includes(g)));
    if (count !== 3 || pool.length <= 3) return shuffle([...pool]).slice(0, count);
    // Category-balanced 3-card draw so all game types (team/1vAll, FPP, chaos/grand, classic/party) appear regularly!
    const buckets: Game[][] = [
      shuffle(pool.filter((g) => isTeamGame(g))),
      shuffle(pool.filter((g) => isFpp(g))),
      shuffle(pool.filter((g) => isChaos(g) || isGrand(g))),
      shuffle(pool.filter((g) => !isTeamGame(g) && !isFpp(g) && !isChaos(g) && !isGrand(g))),
    ].filter((b) => b.length > 0);
    shuffle(buckets);
    const chosen: Game[] = [];
    for (const b of buckets) {
      if (chosen.length >= count) break;
      chosen.push(b.pop()!);
    }
    if (chosen.length < count) {
      const rest = shuffle(pool.filter((g) => !chosen.includes(g)));
      while (chosen.length < count && rest.length) chosen.push(rest.pop()!);
    }
    return chosen;
  }
  function enterCouncil(step: CouncilStep, duration: number) {
    phase = "council";
    revision++;
    ball.setEnabled(false);
    obstacles.forEach((o) => o.setEnabled(false));
    for (const p of players) {
      p.ready = p.bot;
      p.keys.clear();
      p.taps.clear();
      p.aim = p.pitch = 0;
    }
    if (!council) {
      council = {
        step,
        timer: 0,
        duration,
        pickerId: -1,
        pickerName: "",
        options: [],
        chosen: "",
        multiplier: currentMultiplier(round + 1),
        announcement: "",
        roundNext: Math.min(total,round + 1),
      };
    } else {
      council.step = step;
      council.timer = 0;
      council.duration = duration;
    }
  }
  function pickGame(playerId: number, chosenGame: Game) {
    if (
      !challenge ||
      phase !== "council" ||
      !council ||
      council.step !== "pick"
    )
      return;
    if (council.pickerId !== playerId) return;
    if (!council.options.includes(chosenGame)) return;
    council.chosen = chosenGame;
    enterCouncil("reveal", 2.2);
  }
  let queue: Game[] = [];
  function shuffle<T>(values: T[]) {
    for (let i = values.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [values[i], values[j]] = [values[j], values[i]];
    }
    return values;
  }
  const live = () => players.filter((p) => !p.out);
  let total = 3,
    serial = 0,
    wave = 0;
  let shots: { x: number; z: number; eta: number; gun: number }[] = [],
    coins: number[] = [];
  let bullets: Shot[] = [],
    seed = 0;
  let shared = board(),
    layout = barriers(0),
    coverMap = getCrates(0);
  let firstOutThisRound = false;
  let awards: {
    icon: string;
    title: string;
    subtitle: string;
    winnerId: number;
    winnerName: string;
    bonus: number;
  }[] = [];
  function computeAwards() {
    if (!players.length) return [];
    const list: typeof awards = [];
    // 1. Najszybszy Zgon / Pechowiec Gali (+100 pkt)
    const fastVictim = [...players].sort(
      (a, b) =>
        b.stats.earlyDeaths - a.stats.earlyDeaths ||
        a.stats.fastestDeath - b.stats.fastestDeath ||
        a.score - b.score,
    )[0];
    list.push({
      icon: "💀",
      title: "Najszybszy Zgon",
      subtitle:
        fastVictim.stats.earlyDeaths > 0
          ? `Pierwsza eliminacja ×${fastVictim.stats.earlyDeaths} (rekord: ${fastVictim.stats.fastestDeath.toFixed(1)} s)`
          : "Najbardziej pechowy wieczór — czas na wielki powrót!",
      winnerId: fastVictim.id,
      winnerName: fastVictim.name,
      bonus: 100,
    });
    // 2. Wulkan Energii (+100 pkt)
    const energetic = [...players].sort(
      (a, b) => b.stats.actions - a.stats.actions || a.id - b.id,
    )[0];
    list.push({
      icon: "⚡",
      title: "Wulkan Energii",
      subtitle: `Największa aktywność na arenach (${energetic.stats.actions} akcji)`,
      winnerId: energetic.id,
      winnerName: energetic.name,
      bonus: 100,
    });
    // 3. O Włos od Złota / Dominator Areny (+100 pkt)
    const runnerUp = [...players].sort(
      (a, b) => b.stats.nearWins - a.stats.nearWins || b.stats.wins - a.stats.wins,
    )[0];
    if (runnerUp.stats.nearWins > 0) {
      list.push({
        icon: "🥈",
        title: "O Włos od Złota",
        subtitle: `Najwięcej 2. miejsc w rundach (×${runnerUp.stats.nearWins})`,
        winnerId: runnerUp.id,
        winnerName: runnerUp.name,
        bonus: 100,
      });
    } else {
      const champ = [...players].sort(
        (a, b) => b.stats.wins - a.stats.wins || b.score - a.score,
      )[0];
      list.push({
        icon: "👑",
        title: "Dominator Areny",
        subtitle: `Najwięcej zwycięstw rundowych (×${champ.stats.wins})`,
        winnerId: champ.id,
        winnerName: champ.name,
        bonus: 100,
      });
    }
    return list;
  }
  function prepare() {
    bullets = [];
    firstOutThisRound = false;
    seed = Math.floor(Math.random() * 65536);
    revision++;
    shots = [];
    wave = 0;
    for (const p of players) p.shield = 0;
    const inTournament = challenge && tournament && !tournament.done;
    if (!inTournament || round < challengeRounds) {
      capturePrevRanks();
      round++;
    }
    game = queue.shift()!;
    // Schedule random mid-round twist (~32% of normal Challenge rounds, not glove/tournament)
    plannedTwist = null;
    activeTwist = null;
    turboCounter = 0;
    if (
      challenge &&
      !inTournament &&
      special() !== "glove" &&
      Math.random() < 0.32
    ) {
      const candidates =
        special() === "mask"
          ? allTwists.filter((x) => x !== "eclipse")
          : allTwists;
      const tid = candidates[Math.floor(Math.random() * candidates.length)];
      const dur = seconds[game] || 48;
      plannedTwist = {
        id: tid,
        triggerAt: Math.max(8, Math.round(dur * (0.28 + Math.random() * 0.18))),
      };
    }
    const active=players.filter(fighting);
    serial = game === "mill" ? Math.max(2, Math.ceil(active.length / 3)) : 0;
    coins = Array.from({length: serial}, (_,i) => i);
    for (const p of players) {
      p.team = 0;
      p.aim = p.pitch = 0;
      p.keys.clear();
      p.taps.clear();
    }
    if (isTeamGame(game)) assignTeams(game, active);
    shared = isChaos(game)
      ? initChaosBoard(seed, game)
      : isCoreTeamGame(game)
        ? initTeamBoard(seed, game)
        : isGrand(game)
          ? initGrandBoard(seed, game)
          : isParty(game)
            ? initPartyBoard(seed, game)
            : isPartyTeam(game)
              ? initPartyTeamBoard(seed, game)
              : isAction(game)
                ? initActionBoard(seed, game)
                : isTactics(game)
                  ? initTacticsBoard(seed, game)
                  : initBoard(seed, game, active.length);
    layout = barriers(seed);
    coverMap = getCrates(seed);
    ball.setEnabled(false);
    phase = "intro";
    left = 0;
    space.reset(game, active.length);
    shared.space = space.factor;
    radius = field * shared.space;
    obstacles.forEach((o) => o.setEnabled(game === "beach"));
    holder = -1;
    fuse = 0;
    base.setRadius(game === "pulse" ? 18 : game === "vault" || game === "mill" ? 14 : radius);
    base.setEnabled(game !== "lava");
    for (const p of players) {
      Object.assign(p, {
        ready: p.bot,
        atGate: false,
        portal: 0,
        metric: 0,
        finishTime: 0,
        runX: 0,
        runZ: (active.indexOf(p) / Math.max(1, active.length - 1) - 0.5) * 6,
        jump: 0,
        boost: 0,
        hurdle: 0,
      });
      p.out = false;
      p.gain = p.betBonus = p.delta = 0;
      if(!fighting(p)){p.out=true;p.ready=true;}
      p.body.setEnabled(true);
      reset(p);
      const angle = (players.indexOf(p) * 2 * Math.PI) / players.length;
      p.body.setTranslation(
        {
          x: 5.7 * shared.space * Math.sin(angle + 0.4),
          y: 0.68,
          z: 5.7 * shared.space * Math.cos(angle + 0.4),
        },
        true,
      );
      p.face = angle + 0.4 + Math.PI;
      if (isEvent(game)) {
        const side = p.team ? active.filter(q => q.team === p.team) : active;
        p.sim = pilot(game, Math.max(0, side.indexOf(p)), active.length, p.team, side.length);
        p.face = p.sim.angle;
        p.body.setEnabled(false);
      }
      if (game === "lava") {
        p.face = Math.PI / 2;
        p.body.setEnabled(false);
      }
    }
  }
  function lobby() {
    obstacles.forEach((o) => o.setEnabled(false));
    bullets = [];
    ball.setEnabled(true);
    serve();
    token = 0;
    phase = "lobby";
    challenge = false;
    bets.clear(); announced=[];plan.clear();history=[];actor=target=-1;
    prevRank.clear();
    decreeOptions = [];
    activeDecree = "";
    decreeVotes.clear();
    pactPair = null;
    leaderBeforeRound = -1;
    plannedTwist = null;
    activeTwist = null;
    turboCounter = 0;
    tournament = null;
    usedGames = [];
    council = null;
    awards = [];
    shared = board();
    game = "beach";
    round = 0;
    holder = -1;
    radius = R;
    space.reset("lava", 0);
    paused = false;
    base.setRadius(R);
    base.setEnabled(true);

    for (const p of players) {
      p.out = false;
      p.team = 0;
      p.aim = p.pitch = 0;
      p.stats = { earlyDeaths: 0, fastestDeath: 999, wins: 0, nearWins: 0, actions: 0 };
      p.keys.clear();
      p.taps.clear();
      p.goals = p.bonus = 0;
      p.delta = p.betBonus = p.score = p.gain = 0;
      p.body.setEnabled(true);
      p.ready = p.bot;
      p.portal = 0;
      reset(p);
    }
  }
  function start(pick?: string | { rounds?: number; games?: string[] }) {
    if (players.length < 2 || !(phase === "lobby" || phase === "final")) return;
    lobby();
    if (pick === "challenge") {
      challenge = true;
      total = challengeRounds;
      matchId=Date.now().toString(36)+"-"+Math.random().toString(36).slice(2);
      plan=schedule(players.map(p=>p.id));
      usedGames = [];
      queue = [];
      const firstChoices = drawUnused(12);
      const introDur = Math.min(8.6, Math.max(4.8, 2.3 + players.length * 0.62));
      council = {
        step: "intro",
        timer: 0,
        duration: introDur,
        pickerId: -1,
        pickerName: "",
        options: firstChoices,
        chosen: firstChoices[0],
        multiplier: 1,
        announcement: "",
        roundNext: 1,
      };
      enterCouncil("intro", introDur);
      return;
    }
    if (pick && typeof pick === "object") {
      const selected = Array.isArray(pick.games)
        ? pick.games.filter((g): g is Game => games.includes(g as Game))
        : [];
      const pool = selected.length ? selected : [...games];
      const count = Math.max(
        1,
        Math.min(games.length, Number(pick.rounds) || (selected.length || 3)),
      );
      queue = [];
      while (queue.length < count) {
        queue.push(...shuffle([...pool]));
      }
      queue = queue.slice(0, count);
    } else {
      queue = games.includes(pick as Game)
        ? [pick as Game]
        : shuffle([...games]).slice(0, pick === "full" ? games.length : 3);
    }
    total = queue.length;
    prepare();
  }
  function award(p: Player, place: number) {
    if (place === 1) p.stats.wins++;
    if (place === 2) p.stats.nearWins++;
    p.gain =
      placementPoints[place - 1] * currentMultiplier();
    p.score += p.gain;
  }
  function eliminate(p: Player, place = live().length) {
    if (!firstOutThisRound && phase === "play") {
      firstOutThisRound = true;
      p.stats.earlyDeaths++;
      p.stats.fastestDeath = Math.min(
        p.stats.fastestDeath,
        Math.max(0.1, seconds[game] - left),
      );
    }
    if (!isTeamGame(game)) award(p, place);
    p.out = true;
    p.body.setEnabled(false);
    if (holder === p.id) holder = -1;
  }
  function run(p: Player) {
    if (p.finishTime) return;
    const next = track[p.hurdle];
    let strafe =
      Number(p.keys.has("KeyS") || p.keys.has("ArrowDown")) -
      Number(p.keys.has("KeyW") || p.keys.has("ArrowUp"));
    let jump = p.taps.has("Space");
    if (p.bot && next) {
      const target =
        next.kind === "boost"
          ? next.lane
          : next.kind === "crate"
            ? next.lane >= 0
              ? -2.4
              : 2.4
            : p.runZ;
      strafe =
        Math.abs(target - p.runZ) > 0.12 ? Math.sign(target - p.runZ) : 0;
      jump =
        next.kind === "bar" &&
        next.x - p.runX < 1.85 &&
        (p.hurdle + p.id * 2) % 7 !== 0;
    }
    p.stun -= dt;
    p.boost -= dt;
    p.jump = Math.max(0, p.jump - dt);
    if (p.stun > 0) return;
    if (jump && !p.jump) p.jump = 0.68;
    p.runZ = Math.max(-3, Math.min(3, p.runZ + strafe * dt * 6));
    p.runX = Math.min(
      finish,
      p.runX + dt * (p.boost > 0 ? 11.2 : raceSpeed) * (p.bot ? 0.995 : 1),
    );
    if (next && p.runX >= next.x) {
      p.hurdle++;
      const near =
        Math.abs(next.lane - p.runZ) < 1.17 ||
        (next.second !== null && Math.abs(next.second - p.runZ) < 1.17);
      const spot = { x: p.runX, y: 0.85, z: p.runZ };
      if (next.kind === "boost" && near && !p.jump) {
        p.boost = 1.35;
        burst(spot, 0x33ffee);
      }
      if (
        (next.kind === "crate" && near) ||
        (next.kind === "bar" && jumpHeight(p) < 1.04)
      ) {
        p.stun = 0.85;
        p.boost = p.jump = 0;
        burst(spot, 0xff8844);
      }
    }
    if (p.runX >= finish) p.finishTime = seconds.lava - left;
    p.metric = p.finishTime || seconds.lava + (finish - p.runX);
  }
  function jumpHeight(p: Player) {
    return 1.64 * Math.sin((Math.PI * p.jump) / 0.68);
  }
  function hazards() {
    const t = seconds[game] - left;
    if (game === "castle") {
      wave -= dt;
      if (wave <= 0) {
        wave = Math.max(0.55, 1.15 - t * 0.012);
        const batch = shuffle([...players.filter((p) => !p.out)]);
        for (let j = 0; j < Math.max(3, Math.min(7, batch.length + 2)); j++) {
          const a = Math.random() * Math.PI * 2,
            r = Math.random() * (radius - 0.96);
          const at = batch[j]?.body.translation();
          shots.push({
            x: at
              ? at.x + (j % 2 ? batch[j].body.linvel().x * 0.55 : 0)
              : r * Math.sin(a),
            z: at
              ? at.z + (j % 2 ? batch[j].body.linvel().z * 0.55 : 0)
              : r * Math.cos(a),
            eta: 1.2,
            gun: (j + Math.floor(t)) % 6,
          });
        }
      }
      const lost: Player[] = [];
      for (const s of shots) {
        s.eta -= dt;
        if (s.eta <= 0) {
          burst({ ...s, y: 0.25 }, 0xff4400);
          for (const p of players) {
            if (p.out) continue;
            const a = p.body.translation();
            if (p.shield <= 0 && Math.hypot(a.x - s.x, a.z - s.z) < 1.52) {
              p.metric++;
              p.shield = 1.05;
              p.stun = 0.26;
              if (p.metric >= 3) lost.push(p);
            }
          }
        }
      }
      shots = shots.filter((s) => s.eta > 0);
      const aliveCount = players.filter((p) => !p.out).length;
      for (const p of lost) eliminate(p, aliveCount - lost.length + 1);
    } else {
      const angle = sawAngle(t);
      for (const p of players) {
        const { x, y, z } = p.body.translation();
        if (
          Math.hypot(x - sawX(t), z) < 8.7 &&
          Math.abs((x - sawX(t)) * Math.sin(angle) - z * Math.cos(angle)) <
            0.54 &&
          y < 1.38 &&
          p.shield <= 0
        ) {
          p.shield = 1;
          p.stun = 0.25;
          p.metric = Math.min(0, p.metric + 1);
          burst({ x, y, z }, 0xff8844);
        }
        if (p.shield > 0) continue;
        for (let i = 0; i < coins.length; i++) {
          const c = cog(coins[i]);
          if (Math.hypot(x - c.x, z - c.z) < 0.81) {
            burst({ x, y, z }, 0xffdc42);
            p.metric--;
            coins[i] = serial++;
          }
        }
      }
    }
  }
  function advance() {
    if (phase === "lobby") return true;
    if (players.length < 2) {
      lobby();
      return false;
    }
    if (phase === "final") return false;
    if (phase === "council") {
      if (!council) {
        lobby();
        return false;
      }
      // If the designated picker disconnected mid-council, reassign cleanly
      if (
        council.step !== "finale" && council.pickerId >= 0 &&
        !players.some((p) => p.id === council!.pickerId)
      ) {
        const fallback = players[Math.floor(Math.random() * players.length)];
        council.pickerId = fallback.id;
        council.pickerName = fallback.name;
        if (council.step === "pick" && fallback.bot) {
          council.duration = Math.min(council.duration, council.timer + 1.8);
        }
      }
      if(council.step==="glove"||council.step==="betray"){
        const who=players.find(p=>p.id===actor);
        if(!who)council.duration=0;
        else if(target===-1 && ((who.bot&&council.timer>2.25)||council.timer+dt>=council.duration)){
          const options=players.filter(p=>p!==who);
          const glove=council.step==="glove";
          chooseTarget(actor,options[Math.floor(Math.random()*options.length)].id,revision);
          if(glove)return false;
        }
      }
      if(council.step==="bet" || council.step==="vote"){
        for(const p of players) if(p.bot && !bets.has(p.id) && council.timer>.7+p.id*.19)
          {
            const pool=council.step==="vote"?players.filter(q=>q!==p):players;
            placeBet(p.id,pool[Math.floor(Math.random()*pool.length)].id,revision);
          }
        if(bets.size===players.length) council.duration=Math.min(council.duration,council.timer+1.25);
      }
      if (council.step === "decree") {
        for (const p of players)
          if (p.bot && !decreeVotes.has(p.id) && council.timer > 0.65 + p.id * 0.16) {
            voteDecree(p.id, Math.random() < 0.5 ? 0 : 1, revision);
          }
        if (decreeVotes.size === players.length)
          council.duration = Math.min(council.duration, council.timer + 1.1);
      }
      council.timer += dt;
      if (council.timer >= council.duration) {
        const launchRound = () => {
          const picked = (council!.chosen || council!.options[0] || games[0]) as Game;
          usedGames.push(picked);
          queue = [picked];
          council = null;
          prepare();
        };
        const maybeDecreeOrLaunch = () => {
          if (
            decreeRounds.includes(council!.roundNext) &&
            council!.roundNext < challengeRounds &&
            special(council!.roundNext) !== "glove"
          ) {
            decreeOptions = drawDecrees(council!.roundNext, seed + council!.roundNext * 13);
            decreeVotes.clear();
            activeDecree = "";
            pactPair = null;
            enterCouncil("decree", 7);
          } else {
            activeDecree = "";
            pactPair = null;
            launchRound();
          }
        };
        if (council.step === "finale") advanceFinale();
        else if (council.step === "intro") {
          enterCouncil("draw", 3.9);
        } else if (council.step === "draw") {
          activeDecree = "";
          pactPair = null;
          launchRound();
        } else if (council.step === "milestone") {
          if (council.roundNext === challengeRounds) {
            const seeded = shuffle([...players])
              .sort((a, b) => b.score - a.score)
              .map((p) => p.id);
            tournament = buildBracket(seeded, usedGames);
            activeDecree = "";
            pactPair = null;
            enterCouncil("bracket", 3.4);
          } else enterCouncil("focus", 2.7);
        } else if (council.step === "bracket") {
          const cur = tournament?.matches[tournament.current];
          if (!cur) {
            council = null;
            phase = "awards";
            revision++;
          } else {
            queue = [cur.game];
            council = null;
            prepare();
          }
        } else if (council.step === "focus") {
          const picker = players.find((p) => p.id === council!.pickerId);
          council.options = drawUnused(3);
          council.chosen = "";
          enterCouncil("pick", picker?.bot ? 2.4 : 20);
        } else if (council.step === "pick") {
          const auto =
            council.options[Math.floor(Math.random() * council.options.length)] ||
            drawUnused(1)[0];
          council.chosen = auto;
          enterCouncil("reveal", 2.2);
        } else if (council.step === "reveal" && special(council.roundNext) === "betray") {
          enterCouncil("betray", 12);
        } else if (council.step === "reveal" && special(council.roundNext) === "bet") {
          bets.clear();
          enterCouncil("bet", 13);
        } else if (council.step === "reveal" && special(council.roundNext) === "court") {
          bets.clear();
          enterCouncil("vote", 13);
        } else if (council.step === "decree") {
          let v0 = 0, v1 = 0;
          for (const v of decreeVotes.values()) if (v === 0) v0++; else v1++;
          const winIdx = v0 === v1 ? (Math.random() < 0.5 ? 0 : 1) : v0 > v1 ? 0 : 1;
          activeDecree = decreeOptions[winIdx] || "";
          if (activeDecree === "pact" && players.length >= 2) {
            const pair = shuffle([...players]).slice(0, 2);
            pactPair = [pair[0].id, pair[1].id];
          } else {
            pactPair = null;
          }
          launchRound();
        } else if (
          council.step === "reveal" ||
          council.step === "vote" ||
          council.step === "bet" ||
          council.step === "betray"
        ) {
          if (council.step === "vote") {
            const counts = players.map((p) => ({
              id: p.id,
              n: [...bets.values()].filter((id) => id === p.id).length,
            }));
            const high = Math.max(...counts.map((v) => v.n));
            target = shuffle(counts.filter((v) => v.n === high))[0].id;
          }
          if (council.step !== "bet") bets.clear();
          maybeDecreeOrLaunch();
        }
      }
      return false;
    }
    if (phase === "results" || phase === "intro" || phase === "awards") {
      if (!players.every((p) => p.ready)) return false;
      if (phase === "results") {
        if (challenge) {
          if (round >= total) {
            awards = computeAwards();
            phase = "awards";
            revision++;
            for (const p of players) p.ready = p.bot;
          } else {
            // Find last place(s) in the game that just ended (lowest gain); tie -> random!
            const ranked=players.filter(fighting);
            const minGain = Math.min(...ranked.map((p) => p.gain));
            const lastPlace = ranked.filter((p) => p.gain === minGain);
            const picker =
              lastPlace[Math.floor(Math.random() * lastPlace.length)] ||
              players[0];
            const nextR = round + 1;
            const next=plan.get(nextR);
            actor=next?.actor??-1;target=-1;
            if(next?.kind==="glove"&&!players.some(p=>p.id===actor))actor=players[Math.floor(Math.random()*players.length)].id;
            if(next?.kind==="betray"&&!players.some(p=>p.id===actor))plan.delete(nextR);
            bets.clear();
            const mult = currentMultiplier(nextR);
            const announcement: "" | "double" | "quad" | "silence" =
              round === 10 ? "double" : nextR === 21 ? "silence" : nextR === total ? "quad" : "";
            council = {
              step: announcement ? "milestone" : "focus",
              timer: 0,
              duration: announcement ? 4.3 : 2.7,
              pickerId: picker.id,
              pickerName: picker.name,
              options: [],
              chosen: "",
              multiplier: mult,
              announcement,
              roundNext: nextR,
            };
            if(next?.kind==="glove"){
              council.pickerId=actor;council.pickerName=players.find(p=>p.id===actor)!.name;
              enterCouncil("glove",12);
            }else enterCouncil(
              announcement ? "milestone" : "focus",
              announcement ? 4.3 : 2.7,
            );
          }
        } else if (queue.length) prepare();
        else if (total > 1) {
          awards = computeAwards();
          phase = "awards";
          revision++;
          for (const p of players) p.ready = p.bot;
        } else phase = "final";
      } else if (phase === "awards") {
        for (const a of awards) {
          const w = players.find((p) => p.id === a.winnerId);
          if (w) w.score += a.bonus;
        }
        if(challenge) beginFinale();
        else {phase = "final"; revision++;}
      } else {
        phase = "countdown";
        left = 3;
      }
      return false;
    }
    left = Math.max(0, left - dt);
    if (phase === "countdown") {
      if (!left) {
        phase = "play";
        left = seconds[game];
      }
      return false;
    }
    const alive = live();
    const isTeam = isTeamGame(game);
    const t1Alive = isTeam ? alive.filter((p) => p.team === 1).length : 0;
    const t2Alive = isTeam ? alive.filter((p) => p.team === 2).length : 0;
    const roundOver = isTeam
      ? !left || t1Alive === 0 || t2Alive === 0
      : (game === "glass_bridge" ? alive.length === 0 : alive.length <= 1) ||
        !left ||
        ((game === "lava" ||
          game === "rally" ||
          game === "grapple" ||
          game === "hotfloor" ||
          game === "iceberg" ||
          game === "boulder" ||
          game === "blind_maze" ||
          game === "dalgona" ||
          game === "glass_bridge") &&
          alive.every((p) => p.finishTime));
    if (roundOver) {
      activeTwist = null;
      plannedTwist = null;
      // Round 25 1v1 Tournament Bracket match completion!
      if (challenge && special() === "tournament" && tournament && !tournament.done) {
        const cur = tournament.matches[tournament.current];
        const pa = players.find((p) => p.id === cur.a);
        const pb = players.find((p) => p.id === cur.b);
        let winnerId = cur.a;
        if (pa && pb) {
          if (pa.out && !pb.out) winnerId = pb.id;
          else if (pb.out && !pa.out) winnerId = pa.id;
          else if (pa.metric < pb.metric) winnerId = pa.id;
          else if (pb.metric < pa.metric) winnerId = pb.id;
          else {
            winnerId =
              tournament.seeds.indexOf(pa.id) <= tournament.seeds.indexOf(pb.id)
                ? pa.id
                : pb.id;
          }
        } else if (pb && !pa) {
          winnerId = pb.id;
        }
        // Revert any premature elimination awards from this individual 1v1 match
        for (const p of players) {
          if (p.gain) {
            p.score -= p.gain;
            p.gain = 0;
          }
        }
        const finished = advanceBracket(tournament, winnerId);
        if (!finished) {
          council = {
            step: "bracket",
            timer: 0,
            duration: 3.4,
            pickerId: winnerId,
            pickerName: players.find((p) => p.id === winnerId)?.name || "",
            options: [],
            chosen: tournament.matches[tournament.current].game,
            multiplier: 4,
            announcement: "",
            roundNext: challengeRounds,
          };
          enterCouncil("bracket", 3.4);
          left = 0;
          holder = -1;
          return false;
        }
        // Tournament complete! Award ×4 points based on final bracket placement!
        const placements = tournamentPlacements(tournament);
        for (const p of players) {
          const place = placements.get(p.id) ?? players.length;
          award(p, place);
        }
        history.push({
          game,
          special: "tournament",
          scores: players.map((p) => ({
            spectator: false,
            id: p.id,
            name: p.name,
            score: p.score,
            gain: p.gain,
            delta: p.delta,
            bet: 0,
          })),
        });
        phase = "results";
        revision++;
        for (const p of players) {
          p.ready = p.bot;
          p.keys.clear();
          p.taps.clear();
          p.aim = p.pitch = 0;
        }
        left = 0;
        holder = -1;
        return false;
      }

      if (isTeam) {
        if (game === "boss_tag") {
          if (t1Alive > 0) {
            // Survivors win!
            for (const p of players) award(p, p.team === 1 ? 1 : 4);
          } else {
            // Shadow infected everyone! Original shadow gets 1st, others ranked by survival time
            for (const p of players) {
              if (p.sim.levels[0] === 2) award(p, 1);
              else {
                const better = players.filter(
                  (q) => q.sim.levels[0] !== 2 && q.sim.points > p.sim.points,
                ).length;
                award(p, 2 + better);
              }
            }
          }
        } else if (game === "boss_sniper") {
          for (const p of players)
            award(p, 1 + players.filter((q) => q.metric < p.metric).length);
        } else {
          let winTeam = 0;
          if (t1Alive > 0 && t2Alive === 0) winTeam = 1;
          else if (t2Alive > 0 && t1Alive === 0) winTeam = 2;
          else {
            const t1 = players.filter((p) => p.team === 1);
            const t2 = players.filter((p) => p.team === 2);
            const m1 = t1.length ? Math.min(...t1.map((p) => p.metric)) : 1e9;
            const m2 = t2.length ? Math.min(...t2.map((p) => p.metric)) : 1e9;
            if (m1 < m2) winTeam = 1;
            else if (m2 < m1) winTeam = 2;
          }
          for (const p of players) {
            award(p, winTeam === 0 ? 2 : p.team === winTeam ? 1 : 4);
          }
        }
      } else {
        for (const p of alive)
          award(
            p,
            game === "ice"
              ? 1
              : 1 + alive.filter((q) => q.metric < p.metric).length,
          );
      }
      if (game === "dalgona") {
        // Bonus +30 pkt for finishing the hardest shape (Parasol, origin === 3)!
        for (const p of players) {
          if (p.finishTime > 0 && p.sim.origin === 3) {
            p.delta += 30;
            p.score += 30;
          }
        }
      }
      if(special()==="court"){
        const accused=players.find(p=>p.id===target);
        if(accused && accused.gain<Math.max(...players.map(p=>p.gain))){
          accused.delta=-Math.min(25,accused.gain);
          accused.score+=accused.delta;
        }
      }
      if(special()==="glove")duelReward(players.filter(fighting));
      if(special()==="betray")steal(players,actor,target);
      if (special()==="bet") {
        const best=Math.max(...players.map(p=>p.gain));
        for(const p of players){
          const pick=players.find(q=>q.id===bets.get(p.id));
          p.betBonus=pick && pick.gain===best ? betReward : 0;
          p.score+=p.betBonus;
        }
      }
      // Apply active Decree post-round effects
      if (activeDecree) {
        const activeList = players.filter(fighting);
        if (activeDecree === "bounty") {
          const leader = players.find((p) => p.id === leaderBeforeRound);
          const leaderGain = leader ? leader.gain : -1;
          for (const p of activeList) {
            if (p.id !== leaderBeforeRound && p.gain > leaderGain) {
              p.delta += 60;
              p.score += 60;
            }
          }
        } else if (activeDecree === "pact" && pactPair) {
          const a = players.find((p) => p.id === pactPair![0]);
          const b = players.find((p) => p.id === pactPair![1]);
          if (a && b) {
            const avg = Math.round((a.gain + b.gain) / 2);
            const da = avg - a.gain,
              db = avg - b.gain;
            a.delta += da;
            a.score += da;
            b.delta += db;
            b.score += db;
          }
        } else if (activeDecree === "vabanque" && activeList.length >= 2) {
          const ordered = [...activeList].sort((a, b) => b.gain - a.gain);
          const cut = Math.ceil(ordered.length / 2);
          ordered.forEach((p, idx) => {
            if (idx < 2) {
              const bonus = Math.round(p.gain * 0.5);
              p.delta += bonus;
              p.score += bonus;
            } else if (idx >= cut) {
              p.delta -= p.gain;
              p.score -= p.gain;
            }
          });
        } else if (activeDecree === "jackpot" && activeList.length) {
          const top = Math.max(...activeList.map((p) => p.gain));
          for (const p of activeList) {
            if (p.gain === top) {
              p.delta += 80;
              p.score += 80;
            }
          }
        }
      }
      if(challenge)history.push({game,special:special(),decree:activeDecree||undefined,scores:players.map(p=>({
        spectator:!fighting(p),
        id:p.id,name:p.name,score:p.score,gain:p.gain,delta:p.delta,bet:p.betBonus,target:bets.get(p.id)??(actor===p.id?target:undefined)
      }))});
      phase = "results";
      revision++;
      for (const p of players) {
        p.ready = p.bot;
        p.keys.clear();
        p.taps.clear();
        p.aim = p.pitch = 0;
      }
      left = 0;
      holder = -1;
      return false;
    }
    space.advance(game, alive.length, dt);
    shared.space = space.factor;
    // Update mid-round random twist lifecycle
    if (plannedTwist && !activeTwist) {
      const elapsedNow = seconds[game] - left;
      if (elapsedNow >= plannedTwist.triggerAt) {
        activeTwist = { id: plannedTwist.id, phase: "warn", left: 2.0 };
        plannedTwist = null;
      }
    } else if (activeTwist) {
      activeTwist.left -= dt;
      if (activeTwist.left <= 0) {
        if (activeTwist.phase === "warn") {
          activeTwist = {
            id: activeTwist.id,
            phase: "active",
            left: twistInfo[activeTwist.id].duration,
          };
        } else {
          activeTwist = null;
        }
      }
    }
    if (isEvent(game)) {
      for (const p of alive) if (p.taps.size) p.stats.actions += p.taps.size;
      const lost = simulate(
        game,
        alive,
        bullets,
        seconds[game] - left,
        seed,
        shared,
        layout,
        coverMap,
        burst,
      );
      switch(game){
        case "sniper": separate(alive,roofBounds,roofCover);break;
        case "duel": separate(alive,streetBounds,duelCover);break;
        case "depot": separate(alive,[14.4,11.4],coverMap,1.35);break;
        case "team_paint": separate(alive,[10.2,6.3],paintWalls);break;
        case "boss_titan": separate(alive,titanBounds,[],0,true);break;
        case "boss_dragon": separate(alive.filter(p=>p.team===1),[9.2,6.4]);
          for(const p of alive)if(p.team===1)p.sim.z=Math.max(-2.2,p.sim.z);
          break;
        case "team_basket": separate(alive,[9.8,6.4]);break;
        case "smuggle": separate(alive,[9.6,6.9]);break;
      }
      // Only open arenas use a movable inner boundary. Never push through cover.
      const ring = rings[game], box = boxes[game];
      if (ring || box) for (const {sim: s} of alive) {
        if (ring && game !== "magnet") {
          const r = Math.hypot(s.x, s.z), limit = ring * shared.space;
          if (r > limit) { s.x *= limit / r; s.z *= limit / r; }
        }
        if (box) {
          const x = box[0] * shared.space, z = box[1] * shared.space;
          s.x = Math.min(x, Math.max(-x, s.x));
          s.z = Math.min(z, Math.max(-z, s.z));
        }
      }
      for (const p of lost) eliminate(p, alive.length - lost.length + 1);
      return false;
    }
    const nextRadius = field * (game === "ice"
      ? Math.min(shared.space, space.initial * (0.075 + 0.925 * (left / seconds.ice) ** 1.37))
      : shared.space);
    if (radius !== nextRadius) {
      radius = nextRadius;
      if (game !== "vault" && game!=="pulse") base.setRadius(radius);
    }
    if (game === "ice") return true;
    if (game === "lava") {
      alive.forEach(run);
      return false;
    } else if (game === "castle" || game === "mill") {
      hazards();
    } else if (game === "pulse" || game === "beacon" || game === "vault") {
      const t = seconds[game] - left,
        l = light(t, shared.space),
        w = ripple(t),
        c = crypt(t, seed);
      const lost: Player[] = [];
      for (const p of alive) {
        const { x, y, z } = p.body.translation();
        if (game === "beacon") {
          p.metric = Math.max(
            0,
            p.metric + dt * (Math.hypot(x - l.x, z - l.z) > l.r ? 1 : -0.42),
          );
          if (p.metric >= 8) lost.push(p);
        } else if (game === "pulse") {
          if (
            w.r >= 0 &&
            Math.abs(Math.hypot(x - w.x, z - w.z) - w.r) < 0.32 &&
            y < 1.28 &&
            p.shield <= 0
          ) {
            p.shield = 0.8;
            p.stun = 0.16;
            burst({ x, y, z }, 0xff8844);
            if (++p.metric >= 3) lost.push(p);
          }
        } else if (c.drop && !safe(x / shared.space, z / shared.space, c) && p.shield<=0) {
          if(++p.metric>=3)lost.push(p);
          else {
            p.shield=.65;
            burst({x,y,z},0xff7632);
            p.body.setTranslation({x:(c.x+Math.sin(p.id*2.4)*1.25)*shared.space,y:.72,z:(c.z+Math.cos(p.id*2.4)*1.25)*shared.space},true);
            p.body.setLinvel({x:0,y:0,z:0},true);
          }
        }
      }
      for (const p of lost) {
        burst(p.body.translation(), 0xff4400);
        eliminate(p, alive.length - lost.length + 1);
      }
    } else {
      let carrier = alive.find((p) => p.id === holder);
      if (!carrier) {
        carrier = shuffle(alive)[0];
        holder = carrier.id;
        fuse = fuseTime(alive.length);
        lock = 0.65;
      }

      fuse -= dt;
      lock -= dt;
      const a = carrier.body.translation();
      if (fuse <= 0) {
        burst(a, 0xff4400);
        eliminate(carrier);
      } else if (lock <= 0)
        for (const p of alive) {
          if (p === carrier) continue;
          const b = p.body.translation();
          if (Math.hypot(a.x - b.x, a.z - b.z, a.y - b.y) < 1.17) {
            holder = p.id;
            lock = 0.85;
            burst(b, 0xff7722);
            break;
          }
        }
    }
    return true;
  }
  function silent(){
    return challenge && phase!=="final" && (round>=21 || (council?.roundNext??0)>=21);
  }
  function status() {
    return {
      phase,
      challenge,
      silent:silent(),
      matchId:challenge?matchId:undefined,
      history:phase==="final"&&challenge?history:undefined,
      special:special(council?.roundNext??round),
      actor:challenge?actor:-1,
      target:special(council?.roundNext??round)==="court"||special(council?.roundNext??round)==="glove"||phase==="results"?target:-1,
      targetLocked:council?.step==="betray"&&target>=0,
      ceremony:ceremony(),
      betReward,
      bets: challenge && (council?.step==="bet" || council?.step==="vote" || phase==="results") ? Object.fromEntries(bets) as Record<number,number> : undefined,
      decree: challenge && activeDecree ? activeDecree : undefined,
      decreeOptions: challenge && council?.step === "decree" ? decreeOptions : undefined,
      decreeVotes: challenge && council?.step === "decree" ? (Object.fromEntries(decreeVotes) as Record<number, 0 | 1>) : undefined,
      pactPair: challenge && activeDecree === "pact" ? pactPair : undefined,
      twist: activeTwist ? { id: activeTwist.id, phase: activeTwist.phase, left: Math.max(0, Math.round(activeTwist.left * 10) / 10) } : undefined,
      tournament: challenge && tournament ? {
        seeds: tournament.seeds,
        current: tournament.current,
        done: tournament.done,
        matches: tournament.matches.map((m) => ({ ...m })),
      } : undefined,
      multiplier: currentMultiplier(),
      council: phase === "council" && council ? { ...council } : undefined,
      hub: phase === "lobby" ? { ball: ball.translation(), token } : undefined,
      bullets,
      shared,
      awards,
      seed,
      revision,
      total,
      shots,
      coins,
      round,
      game,
      left: Math.ceil(left),
      radius,
      shrinking: space.factor > space.target,
      holder,
      fuse: Math.max(0, Math.ceil(fuse)),
      elapsed:
        phase === "countdown"
          ? 3 - left
          : phase === "play"
            ? seconds[game] - left
            : 0,
    };
  }
  const dt = 1 / 60;
  function swapHorizontal(s: Set<string>) {
    const a = s.has("KeyA"), d = s.has("KeyD"), l = s.has("ArrowLeft"), r = s.has("ArrowRight");
    s.delete("KeyA"); s.delete("KeyD"); s.delete("ArrowLeft"); s.delete("ArrowRight");
    if (a) s.add("KeyD"); if (d) s.add("KeyA");
    if (l) s.add("ArrowRight"); if (r) s.add("ArrowLeft");
  }
  function stepFrame() {
    time += dt;
    if (!advance()) {
      for (const p of players) p.taps.clear();
      return;
    }
    for (const p of players) {
      if (p.out) continue;
      const { keys, taps } = p;
      if (phase === "play" && taps.size) p.stats.actions += taps.size;
      const axis = (a: string, b: string) => Number(keys.has(a) || keys.has(b));

      const { body, id } = p,
        pos = body.translation(),
        v = body.linvel();
      if (pos.y < -1.35) {
        burst({ ...pos, y: -0.88 }, 0x91a7a5);
        if (phase === "play" && game === "ice") {
          eliminate(p);
          continue;
        }
        if (p.last >= 0 && time < p.until) {
          const winner = players.find((q) => q.id === p.last);
          if (winner) winner.score++;
        }
        reset(p);
        continue;
      }
      p.shield -= dt;
      p.cool -= dt;
      p.hit -= dt;
      p.dash -= dt;
      p.stun -= dt;
      if (p.stun > 0 || pos.y < 0.45) continue;
      const grounded =
        pos.y > 0.63 &&
        (game === "beach" ? pos.y < 3.0 : pos.y < 0.72) &&
        Math.abs(v.y) < 1.15 &&
        (game === "mill" || game==="pulse" ||
          game === "vault" ||
          Math.hypot(pos.x, pos.z) <= radius);
      let x = axis("KeyD", "ArrowRight") - axis("KeyA", "ArrowLeft");
      let z = axis("KeyS", "ArrowDown") - axis("KeyW", "ArrowUp");
      let punch = taps.has("KeyF"),
        speed = 5.6;
      if (p.bot) {
        let target = { x: 0, z: 0 }, nearest = Infinity;
        for (const q of players) {
          if (q === p || q.out) continue;
          const a = q.body.translation();
          if (a.y <= 0) continue;
          const distance = (a.x - pos.x) ** 2 + (a.z - pos.z) ** 2;
          if (distance < nearest) {
            nearest = distance;
            target = a;
          }
        }
        x = target.x - pos.x;
        z = target.z - pos.z;
        punch = Math.hypot(x, z) < 1.55 && Math.random() < 0.05;
        speed = time < 1.6 ? 0 : 3.65 + 0.5 * Math.sin(time * 2 + id);
        if (game === "beach" && holder >= 0 && holder !== id) {
          const carrier = players.find((q) => q.id === holder);
          if (carrier) {
            const a = carrier.body.translation();
            x = pos.x - a.x;
            z = pos.z - a.z;
          }
        }
        if (Math.hypot(pos.x, pos.z) > radius * 0.77) {
          x = -pos.x;
          z = -pos.z;
          speed = 4;
        }
      }
      if (game === "beach" && phase === "play") {
        p.portal = Math.max(0, p.portal - dt);
        const gate = gates.findIndex(
          (g) => Math.hypot(pos.x - g.x * scale * shared.space, pos.z - g.z * scale * shared.space) < 0.72,
        );
        if (gate < 0) p.atGate = false;
        if (gate >= 0 && !p.atGate && !p.portal) {
          p.atGate = true;
          const gateOut = gates[1 - gate];
          const exit = { x: gateOut.x * scale * shared.space, z: gateOut.z * scale * shared.space };
          burst(pos, 0x33ffee);
          p.body.setTranslation({ ...exit, y: 0.68 }, true);
          p.portal = 1.6;
          burst({ ...exit, y: 0.68 }, 0x33ffee);
          continue;
        }
        punch = false;
        speed = (p.bot ? 5.1 : 5.35) + (holder === id ? 1.15 : 0);
        if (p.bot && holder !== id && Math.hypot(pos.x, pos.z) > 6.65) {
          x = -pos.z - pos.x * 0.46;
          z = pos.x - pos.z * 0.46;
        }
      }
      if (game === "castle" || game === "mill") {
        punch = false;
        if (p.bot) {
          speed = 4.75;
          if (game === "mill") {
            const d = (a: { x: number; z: number }) =>
              Math.hypot(a.x - pos.x, a.z - pos.z);
            const c = coins.map(cog).sort((a, b) => d(a) - d(b))[0];
            x = c.x - pos.x;
            z = c.z - pos.z;
            const angle = sawAngle(seconds.mill - left + 0.29);
            if (
              Math.abs(
                (pos.x - sawX(seconds.mill - left + 0.29)) * Math.sin(angle) -
                  pos.z * Math.cos(angle),
              ) < 0.55 &&
              Math.random() < 0.14
            )
              taps.add("Space");
          } else {
            x = Math.sin(time * 1.34 + id) * 4 - pos.x;
            z = Math.cos(time * 1.34 + id) * 4 - pos.z;
          }
        }
      }
      if (phase === "play" && p.bot) {
        const t = seconds[game] - left;
        if (game === "beacon" || game === "vault") {
          const c = crypt(t, seed),
            l = light(t + 0.18, shared.space);
          x =
            (game === "vault"
              ? c.x * shared.space + 0.85 * Math.sin(id * 4)
              : l.x + Math.sin(id + t)) - pos.x;
          z =
            (game === "vault"
              ? c.z * shared.space + 0.85 * Math.cos(id * 4)
              : l.z + Math.cos(id + t)) - pos.z;
          speed = 4.8 + 0.35 * Math.cos(id);
          if (Math.hypot(x, z) < 0.18) x = z = 0;
        }
        if (game === "pulse") {
          const w = ripple(t + 0.25);
          x = Math.sin(t + id);
          z = Math.cos(t + id);
          speed = 2;
          if (
            Math.abs(Math.hypot(pos.x - w.x, pos.z - w.z) - w.r) < 0.48 &&
            (Math.floor(t / 2.06) + id * 3) % 6 !== 0
          )
            taps.add("Space");
        }
        if (game === "beach") {
          for (const [ox, oz] of pillars) {
            const dx = pos.x - ox,
              dz = pos.z - oz;
            if (Math.hypot(dx, dz) < 2 && x * dx + z * dz < 0) {
              x = -dz;
              z = dx;
              break;
            }
          }
        }
      }
      if (x || z) {
        const targetFace = Math.atan2(x, z);
        if (p.dash <= 0) p.face = targetFace;
        else {
          const d = Math.atan2(
            Math.sin(targetFace - p.face),
            Math.cos(targetFace - p.face),
          );
          p.face += d * 0.14;
        }
      }
      if (
        game !== "mill" &&
        game !== "pulse" &&
        !p.bot &&
        (taps.has("ShiftLeft") || taps.has("ShiftRight")) &&
        p.cool <= 0
      ) {
        p.dash = 0.21;
        p.cool = game === "beach" ? 1.45 : 0.95;
      }
      const dash = p.dash > 0,
        attack = punch && p.hit <= 0;
      if (phase === "lobby") {
        const b = ball.translation(),
          near = Math.hypot(pos.x - b.x, pos.z - b.z, pos.y - b.y);
        if (near < 1.12) shooter = id;
        if (near < 2.1 && attack) {
          shooter = id;
          ball.setLinvel(
            { x: Math.sin(p.face) * 17, y: 4.7, z: Math.cos(p.face) * 17 },
            true,
          );
          burst(b, 0x33ffee);
        }
        const c = tokenAt(token);
        if (
          !p.bot &&
          Math.hypot(pos.x - c.x, pos.z - c.z) < 0.88 &&
          pos.y < 1.9
        ) {
          p.bonus++;
          token++;
          burst(pos, 0x33ffee);
        }
        if (
          grounded &&
          p.portal <= 0 &&
          springs.some(([x, z]) => Math.hypot(x - pos.x, z - pos.z) < 0.98)
        ) {
          p.portal = 1.35;
          body.setLinvel({ x: -pos.x * 0.99, y: 13.6, z: -pos.z * 0.99 }, true);
          burst(pos, 0x33ffee);
          continue;
        }
        p.portal -= dt;
      }
      if (attack) p.hit = p.bot ? 1.45 : 0.39;
      if (
        attack &&
        (phase === "lobby" ||
          game === "ice" ||
          game === "castle" ||
          game === "mill" ||
          game === "beacon" ||
          game === "vault" ||
          game === "pulse")
      )
        for (const q of players) {
          if (q.out || q === p || q.stun > 0) continue;
          const b = q.body.translation(),
            dx = b.x - pos.x,
            dz = b.z - pos.z;
          if (
            Math.abs(b.y - pos.y) < 1.3 &&
            Math.hypot(dx, dz) < 1.92 &&
            dx * Math.sin(p.face) + dz * Math.cos(p.face) > -0.12
          ) {
            const soft = phase !== "lobby" && game !== "ice";
            strike(
              p,
              q,
              soft ? 7.5 : p.bot ? 8.5 : 11.5,
            );
          }
        }
      const accel = dash
        ? 0.55
        : grounded
          ? game === "ice"
            ? 0.032
            : 0.36
          : 0.09;
      const dashSpd = 7.6 + (p.dash / 0.21) * 5.2;
      const goal = dash ? dashSpd : x || z ? speed : 0;
      body.setLinvel(
        {
          x: v.x + (Math.sin(p.face) * goal - v.x) * accel,
          z: v.z + (Math.cos(p.face) * goal - v.z) * accel,
          y:
            (game === "mill" ||
              game === "pulse" ||
              game === "beach" ||
              ((phase === "lobby" || game === "ice") && !p.bot)) &&
            grounded &&
            taps.has("Space")
              ? 9
              : v.y,
        },
        true,
      );
    }

    for (const p of players) p.taps.clear();
    world.step();
    if (phase === "lobby") {
      const b = ball.translation();
      if (
        Math.abs(b.x) > 9.35 &&
        Math.abs(b.z) < 2.06 &&
        b.y < 2.55 &&
        b.y >= 0
      ) {
        const p = players.find((p) => p.id === shooter);
        if (p) {
          p.goals++;
          p.score += 3;
        }
        burst(b, 0xffc900);
        serve();
      } else if (b.y < -0.8 || Math.hypot(b.x, b.z) > R + 0.3) serve();
    }
    if (
      ["beach", "castle", "mill", "pulse", "vault", "beacon"].includes(game) &&
      phase === "play"
    )
      for (const p of players) {
        const a = p.body.translation(),
          r = Math.hypot(a.x, a.z);
        if (game === "mill") {
          if (Math.abs(a.x) > 10.46 || Math.abs(a.z) > 7.05)
            p.body.setTranslation(
              {
                x: Math.max(-10.46, Math.min(10.46, a.x)),
                z: Math.max(-7.05, Math.min(7.05, a.z)),
                y: a.y,
              },
              true,
            );
          continue;
        }
        if (game === "vault" || game==="pulse") {
          const width = (game==="pulse"?reactor[0]:8.45) * shared.space;
          const depth = (game==="pulse"?reactor[1]:6.25) * shared.space;
          if (Math.abs(a.x) > width || Math.abs(a.z) > depth)
            p.body.setTranslation(
              {
                x: Math.max(-width, Math.min(width, a.x)),
                z: Math.max(-depth, Math.min(depth, a.z)),
                y: a.y,
              },
              true,
            );
          continue;
        }
        if (!p.out && r > radius - 0.55)
          p.body.setTranslation(
            {
              x: (a.x * (radius - 0.55)) / r,
              z: (a.z * (radius - 0.55)) / r,
              y: a.y,
            },
            true,
          );
      }
  }
  function tick() {
    if (paused) return;
    const mirror = phase === "play" && activeTwist?.id === "mirror" && activeTwist.phase === "active";
    if (mirror) {
      for (const p of players) {
        if (p.bot) continue;
        swapHorizontal(p.keys);
        swapHorizontal(p.taps);
      }
    }
    try {
      stepFrame();
      if (phase === "play" && activeTwist?.id === "turbo" && activeTwist.phase === "active") {
        turboCounter = (turboCounter + 1) % 5;
        if (turboCounter === 0) stepFrame();
      }
    } finally {
      if (mirror) {
        for (const p of players) {
          if (!p.bot) swapHorizontal(p.keys);
        }
      }
    }
  }
  const r2 = (n: number) => Math.round(n * 100) / 100;
  function snapshot() {
    const custom = isEvent(game);
    const mask=special()==="mask" && (phase==="play"||phase==="countdown");
    return players.map((p) => {
      const v = custom ? null : p.body.linvel();
      const pos = custom
        ? { x: r2(p.sim.x), y: r2(p.sim.y), z: r2(p.sim.z) }
        : game === "lava"
          ? { x: r2(p.runX), y: r2(0.68 + jumpHeight(p)), z: r2(p.runZ) }
          : (() => {
              const t = p.body.translation();
              return { x: r2(t.x), y: r2(t.y), z: r2(t.z) };
            })();
      return {
        id: p.id,
        name: mask?"":p.name,
        team: p.team,
        hat: mask?3:p.hat,
        suit: mask?2:p.suit,
        pack: mask?0:p.pack,
        goals: p.goals,
        bonus: p.bonus,
        scarf: mask?1:p.scarf,
        color: mask?2:p.color,
        trail: mask?0:p.trail,
        win: p.win,
        ready: p.ready,
        bot: p.bot,
        score: silent() ? 0 : p.score,
        overallRank: silent() ? 0 : 1 + players.filter((q) => q.score > p.score).length,
        rankDelta: silent() || round <= 1
          ? 0
          : (prevRank.get(p.id) ?? 1 + players.filter((q) => q.score > p.score).length) -
            (1 + players.filter((q) => q.score > p.score).length),
        betBonus:p.betBonus,delta:p.delta, spectator:phase!=="council"&&!fighting(p),
        out: p.out,
        gain: p.gain,
        sim: custom
          ? {
              ...p.sim,
              x: r2(p.sim.x),
              y: r2(p.sim.y),
              z: r2(p.sim.z),
              vx: r2(p.sim.vx),
              vy: r2(p.sim.vy),
              angle: r2(p.sim.angle),
              charge: r2(p.sim.charge),
              delay: r2(p.sim.delay),
              guard: r2(p.sim.guard),
              clock: r2(p.sim.clock),
            }
          : undefined,
        ...pos,
        metric: r2(p.metric),
        finishTime: r2(p.finishTime),
        boost: r2(p.boost),
        cool: r2(p.cool),
        speed: r2(custom
          ? p.keys.size || p.bot
            ? 4
            : 0
          : game === "lava"
            ? phase !== "play" || p.stun > 0 || p.finishTime
              ? 0
              : p.boost > 0
                ? 8
                : 5
            : Math.hypot(v!.x, v!.z)),
        face: r2(p.face),
        stun: r2(p.stun),
        tumble: p.stun > 0 ? r2(p.tumble) : 0,
        dash: r2(p.dash),
        punch: r2(Math.max(0, 1 - ((p.bot ? 1.45 : 0.39) - p.hit) * 5)),
      };
    });
  }
  return {
    players,
    start,
    pickGame,
    placeBet,
    voteDecree,
    chooseTarget,
    lobby,
    status,
    add,
    remove,
    tick,
    snapshot,
    effects,
    world,
    pause: (v: boolean) => (paused = v),
    restart() {
      lobby();
      time = 0;
      paused = false;
      for (const p of players) {
        reset(p);
        p.score = 0;
      }
    },
    dalgonaUpdate(
      id: number,
      data: {
        shape?: number;
        progress?: number;
        cracks?: number;
        done?: boolean;
        broken?: boolean;
      },
    ) {
      if (phase !== "play" || game !== "dalgona") return;
      const p = players.find((q) => q.id === id);
      if (!p || p.out || p.bot) return;
      const s = p.sim;
      if (
        typeof data.shape === "number" &&
        Number.isInteger(data.shape) &&
        data.shape >= 0 &&
        data.shape <= 3 &&
        s.origin < 0
      ) {
        s.origin = data.shape;
      }
      if (typeof data.progress === "number" && Number.isFinite(data.progress)) {
        s.progress = Math.max(s.progress, Math.min(101, Math.round(data.progress)));
      }
      if (typeof data.cracks === "number" && Number.isInteger(data.cracks)) {
        const clampedCracks = Math.max(0, Math.min(3, data.cracks));
        s.hp = Math.min(s.hp, Math.max(0, 3 - clampedCracks));
      }
      if (data.broken) {
        s.hp = 0;
        if (s.clock <= 0) {
          s.clock = 1.2;
          burst({ x: s.x, y: 1.2, z: s.z }, 0xff4422);
        }
      }
      if (data.done && s.hp > 0 && !p.finishTime) {
        s.progress = 101;
        p.finishTime = Math.max(0.1, seconds[game] - left);
        burst({ x: s.x, y: 1.4, z: s.z }, 0xffdc42);
      }
    },
    tacticsAction(
      id: number,
      data: { action: string; targetId?: number; amount?: number },
    ) {
      if (phase !== "play" || !isTactics(game)) return;
      handleTacticsAction(game, live(), shared, id, data, burst);
    },
    skipToFinal() {
      if (!challenge || players.length < 2 || phase === "lobby" || phase === "final" || round >= challengeRounds)
        return;
      round = challengeRounds - 1;
      bets.clear();
      decreeVotes.clear();
      activeDecree = "";
      pactPair = null;
      plannedTwist = null;
      activeTwist = null;
      tournament = null;
      actor = target = -1;
      left = 0;
      holder = -1;
      if (players.every((p) => p.score === 0)) {
        players.forEach((p, idx) => {
          p.score = (players.length - idx) * 60;
        });
      }
      council = {
        step: "milestone",
        timer: 0,
        duration: 2.4,
        pickerId: -1,
        pickerName: "",
        options: [],
        chosen: "",
        multiplier: 4,
        announcement: "quad",
        roundNext: challengeRounds,
      };
      enterCouncil("milestone", 2.4);
    },
  };
}
