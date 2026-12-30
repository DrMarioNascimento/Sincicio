export type ActId = "celula" | "tecido" | "orgao" | "sistemas";
export type CellMode = "divisao" | "ritmo";
export type Scenario = "repouso" | "orto" | "caminhada";
export type Brush = "prog" | "quies" | "erase" | "excite" | "pace";
export type Tone = "ok" | "warn" | "bad" | "idle";

export type Hud = {
  act: ActId;
  mode: CellMode;
  goal: string;
  status: string;
  tone: Tone;
  tick: number;
  beats: number;
  speed: number;
  brush: Brush;
  divLimit: number;
  brake: boolean;
  spaceNeed: number;
  theta: number;
  tau: number;
  pacePeriod: number;
  longW: number;
  transW: number;
  nodalDelay: number;
  simp: number;
  para: number;
  vent: number;
  scenario: Scenario;
  stats: { label: string; value: string }[];
  clusters: number;
};

const HIST = 90;

export type World = {
  act: ActId;
  mode: CellMode;
  cols: number;
  rows: number;
  kind: Uint8Array;
  budget: Uint8Array;
  phase: Uint8Array;
  stim: Uint8Array;
  pace: Uint8Array;
  rowHit: Int16Array;
  seed: number;
  tick: number;
  speed: number;
  brush: Brush;
  divLimit: number;
  brake: boolean;
  spaceNeed: number;
  theta: number;
  tau: number;
  pacePeriod: number;
  paceClock: number;
  longW: number;
  transW: number;
  nodalDelay: number;
  simp: number;
  para: number;
  vent: number;
  scenario: Scenario;
  hist: number[];
  hist2: number[];
  beats: number;
  hot: number;
  inPeak: boolean;
  lastPeak: number;
  prevFrac: number;
  peakFrac: number;
  fell: boolean;
  intervals: number[];
  gateL: number;
  gateR: number;
  leftWas: boolean;
  rightWas: boolean;
  gaps: number[];
  beatOpen: boolean;
  beatStart: number;
  coverage: number;
  spread: number;
  sync: number;
  map: number;
  o2: number;
  hr: number;
};

const DIRS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

export const PALETTE = {
  medium: "#214656",
  rest: "#1a4560",
  excited: "#e8a04a",
  excitedCore: "#f3d7a2",
  refrac: "#3e5360",
  refracFresh: "#6d6254",
  prog: "#1f8a80",
  progCore: "#d5f2ec",
  quies: "#d5e2ea",
  pace: "#d4534a",
  atrial: "#102833",
  node: "#2a2416",
  ventr: "#10261f",
  ink: "#102830",
  line: "#8fb4c0",
  amber: "#e8a04a",
  teal: "#7dcec4",
};

function clamp(n: number, a: number, b: number) {
  return Math.max(a, Math.min(b, n));
}

function rnd(w: World) {
  w.seed = (Math.imul(w.seed, 1664525) + 1013904223) >>> 0;
  return w.seed / 4294967296;
}

function idx(w: World, x: number, y: number) {
  return y * w.cols + x;
}

function make(act: ActId, mode: CellMode): World {
  const sistemas = act === "sistemas";
  const cols = sistemas ? 12 : 18;
  const rows = sistemas ? 9 : 20;
  const n = cols * rows;
  return {
    act,
    mode,
    cols,
    rows,
    kind: new Uint8Array(n),
    budget: new Uint8Array(n),
    phase: new Uint8Array(n),
    stim: new Uint8Array(n),
    pace: new Uint8Array(n),
    rowHit: new Int16Array(rows).fill(-1),
    seed: 0x51c1c10,
    tick: 0,
    speed: 6,
    brush: mode === "divisao" && act === "celula" ? "prog" : "excite",
    divLimit: 5,
    brake: true,
    spaceNeed: 1,
    theta: 1,
    tau: 4,
    pacePeriod: 22,
    paceClock: 0,
    longW: act === "tecido" ? 1.8 : 1,
    transW: act === "tecido" ? 1 : 1,
    nodalDelay: 4,
    simp: 35,
    para: 25,
    vent: 45,
    scenario: "repouso",
    hist: [],
    hist2: [],
    beats: 0,
    hot: 0,
    inPeak: false,
    lastPeak: -1,
    prevFrac: 0,
    peakFrac: 0,
    fell: false,
    intervals: [],
    gateL: -1,
    gateR: -1,
    leftWas: false,
    rightWas: false,
    gaps: [],
    beatOpen: false,
    beatStart: -1,
    coverage: 0,
    spread: 0,
    sync: 0,
    map: 1,
    o2: 1,
    hr: 1,
  };
}

function clearExcitable(w: World) {
  w.phase.fill(0);
  w.stim.fill(0);
  w.pace.fill(0);
  w.rowHit.fill(-1);
  w.beats = 0;
  w.hot = 0;
  w.inPeak = false;
  w.lastPeak = -1;
  w.prevFrac = 0;
  w.peakFrac = 0;
  w.fell = false;
  w.intervals = [];
  w.gateL = -1;
  w.gateR = -1;
  w.leftWas = false;
  w.rightWas = false;
  w.gaps = [];
  w.beatOpen = false;
  w.beatStart = -1;
}

export function createWorld(act: ActId, mode: CellMode = "divisao"): World {
  const w = make(act, mode);
  if (act === "celula" && mode === "divisao") presetUma(w);
  else if (act === "celula") presetPace(w);
  else if (act === "tecido") presetFoco(w);
  else if (act === "orgao") presetConducao(w);
  else presetConducao(w);
  const warm = act === "celula" && mode === "divisao" ? 0 : 7;
  for (let i = 0; i < warm; i++) step(w);
  return w;
}

function zoneOf(w: World, x: number): 0 | 1 | 2 {
  if (w.act !== "orgao" && w.act !== "sistemas") return 0;
  const a = Math.floor(w.cols * 0.4);
  const b = Math.floor(w.cols * 0.58);
  if (x < a) return 0;
  if (x < b) return 1;
  return 2;
}

function nodeBounds(w: World) {
  return {
    a: Math.floor(w.cols * 0.4),
    b: Math.floor(w.cols * 0.58),
  };
}

function weights(w: World) {
  if (w.act === "tecido") return { longW: w.longW, transW: w.transW };
  return { longW: 1, transW: 1 };
}

function thetaAt(w: World, zone: 0 | 1 | 2) {
  if (w.act === "celula") return w.theta;
  if (w.act === "tecido") return 1;
  if (zone === 1) return 1;
  if (zone === 2) return 1;
  return 1;
}

function tauAt(w: World) {
  if (w.act === "sistemas") {
    return clamp(4 + Math.round((w.para - w.simp) / 45), 2, 7);
  }
  if (w.act === "orgao") return 4;
  if (w.act === "tecido") return 5;
  return w.tau;
}

function periodAt(w: World) {
  if (w.act === "sistemas") {
    return clamp(Math.round(20 - w.simp * 0.1 + w.para * 0.12), 14, 34);
  }
  return w.pacePeriod;
}

function neighborSum(w: World, phase: Uint8Array, x: number, y: number) {
  const { longW, transW } = weights(w);
  let s = 0;
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (dx === 0 && dy === 0) continue;
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= w.cols || ny >= w.rows) continue;
      if (phase[idx(w, nx, ny)] !== 1) continue;
      let weight = dx !== 0 && dy !== 0 ? 0.4 : 1;
      if (dx !== 0) weight *= longW;
      if (dy !== 0) weight *= transW;
      s += weight;
    }
  }
  if (w.act === "tecido" && longW >= 1.5) {
    for (const sign of [-2, 2]) {
      const nx = x + sign;
      if (nx < 0 || nx >= w.cols) continue;
      if (phase[idx(w, nx, y)] !== 1) continue;
      s += longW * 0.7;
    }
  }
  return s;
}

function stepDivision(w: World) {
  const nextK = w.kind.slice();
  const nextB = w.budget.slice();
  const order: number[] = [];
  for (let i = 0; i < w.kind.length; i++) if (w.kind[i] === 1) order.push(i);
  for (let k = order.length - 1; k > 0; k--) {
    const j = Math.floor(rnd(w) * (k + 1));
    const tmp = order[k]!;
    order[k] = order[j]!;
    order[j] = tmp;
  }
  for (const i of order) {
    if (nextK[i] !== 1 && w.kind[i] !== 1) continue;
    const x = i % w.cols;
    const y = (i / w.cols) | 0;
    const empties: number[] = [];
    for (const [dx, dy] of DIRS) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= w.cols || ny >= w.rows) continue;
      const ni = idx(w, nx, ny);
      if (w.kind[ni] === 0 && nextK[ni] === 0) empties.push(ni);
    }
    if (w.brake && empties.length < w.spaceNeed) {
      nextK[i] = 2;
      nextB[i] = 0;
      continue;
    }
    if (empties.length === 0) continue;
    if (w.brake && w.budget[i] <= 0) {
      nextK[i] = 2;
      nextB[i] = 0;
      continue;
    }
    const target = empties[Math.floor(rnd(w) * empties.length)]!;
    if (w.brake) {
      const child = w.budget[i] - 1;
      nextB[target] = Math.max(0, child);
      nextK[target] = child <= 0 ? 2 : 1;
      const left = w.budget[i] - 1;
      nextB[i] = Math.max(0, left);
      if (left <= 0) nextK[i] = 2;
    } else {
      nextK[target] = 1;
      nextB[target] = w.divLimit;
    }
  }
  w.kind.set(nextK);
  w.budget.set(nextB);
}

function stepExcitable(w: World) {
  const prev = w.phase;
  const next = new Uint8Array(prev.length);
  const tau = tauAt(w);
  const period = periodAt(w);
  const paceFire = w.paceClock % period === 0;
  let excited = 0;
  let atrialExc = 0;
  let atrialN = 0;
  let ventExc = 0;
  let ventN = 0;
  const { a: nodeA, b: nodeB } = nodeBounds(w);
  const sensed = w.act === "tecido" || w.act === "orgao" || w.act === "sistemas";
  let sawL = false;
  let sawR = false;
  let paceJust = false;
  let leftEdge = false;

  for (let y = 0; y < w.rows; y++) {
    for (let x = 0; x < w.cols; x++) {
      const i = idx(w, x, y);
      const zone = zoneOf(w, x);
      if (zone === 0) atrialN++;
      if (zone === 2) ventN++;
      const p = prev[i]!;
      if (p === 1) {
        next[i] = tau + 1;
        w.stim[i] = 0;
      } else if (p > 1) {
        const n = p - 1;
        next[i] = n <= 1 ? 0 : n;
        w.stim[i] = 0;
      } else if (w.pace[i] === 1 && paceFire) {
        next[i] = 1;
        w.stim[i] = 0;
        paceJust = true;
      } else {
        const sum = neighborSum(w, prev, x, y);
        const th = thetaAt(w, zone);
        const nodal = (w.act === "orgao" || w.act === "sistemas") && x === nodeA;
        if (nodal) {
          const delay = w.act === "sistemas" ? 4 : w.nodalDelay;
          let s = w.stim[i]!;
          if (s > 1) s -= 1;
          else if (s === 1) {
            next[i] = 1;
            s = 0;
          } else if (sum >= th) {
            if (delay <= 1) next[i] = 1;
            else s = delay;
          }
          w.stim[i] = s;
        } else if (sum >= th) {
          next[i] = 1;
        }
      }
      if (next[i] === 1) {
        excited++;
        if (zone === 0) atrialExc++;
        if (zone === 2) ventExc++;
        if (sensed && x <= 1) leftEdge = true;
        if (sensed && x >= w.cols - 2 && w.rowHit[y] < 0) {
          w.rowHit[y] = w.tick;
        }
        if ((w.act === "orgao" || w.act === "sistemas") && x === nodeA - 1) sawL = true;
        if ((w.act === "orgao" || w.act === "sistemas") && x === nodeB) sawR = true;
      }
    }
  }
  w.phase.set(next);
  w.paceClock += 1;

  const frac = excited / w.phase.length;
  if (frac > 0.2) w.hot += 1;
  else w.hot = 0;

  if (frac > w.prevFrac) w.peakFrac = Math.max(w.peakFrac, frac);
  else if (w.peakFrac > 0.04 && w.tick - w.lastPeak >= 10) {
    if (w.lastPeak >= 0) {
      w.intervals.push(w.tick - w.lastPeak);
      if (w.intervals.length > 6) w.intervals.shift();
    }
    w.lastPeak = w.tick;
    w.beats += 1;
    w.peakFrac = 0;
  }
  w.prevFrac = frac;

  if (w.act === "orgao" || w.act === "sistemas") {
    const vf = ventN ? ventExc / ventN : 0;
    if (sawL && !w.leftWas) w.gateL = w.tick;
    if (sawR && !w.rightWas && w.gateL >= 0) {
      const gap = w.tick - w.gateL;
      if (gap > 0) {
        w.gaps.push(gap);
        if (w.gaps.length > 5) w.gaps.shift();
      }
      w.gateL = -1;
    }
    w.leftWas = sawL;
    w.rightWas = sawR;
    if (w.act === "orgao") {
      w.hist2.push(vf);
      if (w.hist2.length > HIST) w.hist2.shift();
    }
  }

  if (leftEdge && !w.beatOpen) {
    w.rowHit.fill(-1);
    w.beatOpen = true;
    w.beatStart = w.tick;
  }
  if (w.beatOpen && excited === 0 && w.tick > w.beatStart + 3) {
    closeBeat(w);
    w.rowHit.fill(-1);
  }

  if (w.act === "sistemas") {
    const m = macro(w);
    w.map = m.map;
    w.o2 = m.o2;
    w.hr = m.hr;
    w.hist.push(m.map);
    w.hist2.push(m.o2);
  } else {
    w.hist.push(frac);
  }
  if (w.hist.length > HIST) w.hist.shift();
  if (w.hist2.length > HIST) w.hist2.shift();
}

function closeBeat(w: World) {
  let hits = 0;
  let min = 9999;
  let max = -1;
  for (let y = 0; y < w.rows; y++) {
    const t = w.rowHit[y]!;
    if (t >= 0) {
      hits++;
      if (t < min) min = t;
      if (t > max) max = t;
    }
  }
  w.coverage = hits / w.rows;
  w.spread = hits > 1 ? max - min : hits === 1 ? 0 : 99;
  const shape = w.spread <= 3 ? 1 : w.spread <= 7 ? 0.72 : 0.4;
  w.sync = w.coverage * shape;
  w.beatOpen = false;
}

function macro(w: World) {
  const period = periodAt(w);
  const vr = w.scenario === "orto" ? 0.62 : w.scenario === "caminhada" ? 1.08 : 1;
  const demand = w.scenario === "orto" ? 0.5 : w.scenario === "caminhada" ? 1.05 : 0.4;
  const tprGain = w.scenario === "caminhada" ? 0.15 : 1;
  const tpr = 1.15 + tprGain * (w.simp * 0.009 - w.para * 0.004);
  const hr = 18 / period;
  const sync = w.sync > 0.15 ? w.sync : 0.72;
  const sv = 1.15 * sync * vr;
  const co = hr * sv;
  const map = co * tpr;
  const ventFactor = 0.35 + 0.65 * (w.vent / 100);
  const o2 = (co * ventFactor * 1.35) / demand;
  return { map, o2, hr };
}

function pushDivisionHist(w: World) {
  let occ = 0;
  for (let i = 0; i < w.kind.length; i++) if (w.kind[i] !== 0) occ++;
  w.hist.push(occ / w.kind.length);
  if (w.hist.length > HIST) w.hist.shift();
}

export function step(w: World) {
  if (w.act === "celula" && w.mode === "divisao") {
    stepDivision(w);
    w.tick += 1;
    pushDivisionHist(w);
    return;
  }
  stepExcitable(w);
  w.tick += 1;
}

function stampProg(w: World, x: number, y: number) {
  if (x < 0 || y < 0 || x >= w.cols || y >= w.rows) return;
  const i = idx(w, x, y);
  w.kind[i] = 1;
  w.budget[i] = w.divLimit;
}

function presetUma(w: World) {
  w.kind.fill(0);
  w.budget.fill(0);
  w.brake = true;
  const cx = (w.cols / 2) | 0;
  const cy = (w.rows / 2) | 0;
  stampProg(w, cx, cy);
}

function presetGrupo(w: World) {
  w.kind.fill(0);
  w.budget.fill(0);
  w.brake = true;
  const cx = (w.cols / 2) | 0;
  const cy = (w.rows / 2) | 0;
  for (let y = cy - 1; y <= cy + 1; y++) {
    for (let x = cx - 1; x <= cx + 1; x++) stampProg(w, x, y);
  }
}

function presetPace(w: World) {
  clearExcitable(w);
  const cx = 2;
  const cy = (w.rows / 2) | 0;
  w.pace[idx(w, cx, cy)] = 1;
  w.phase[idx(w, cx, cy)] = 1;
}

function presetPulso(w: World) {
  clearExcitable(w);
  const cx = (w.cols / 2) | 0;
  const cy = (w.rows / 2) | 0;
  w.phase[idx(w, cx, cy)] = 1;
}

function presetDois(w: World) {
  clearExcitable(w);
  const cy = (w.rows / 2) | 0;
  w.pace[idx(w, 2, cy - 4)] = 1;
  w.pace[idx(w, 2, cy + 4)] = 1;
  w.phase[idx(w, 2, cy - 4)] = 1;
  w.phase[idx(w, 2, cy + 4)] = 1;
}

function presetFrente(w: World) {
  clearExcitable(w);
  for (let y = 2; y < w.rows - 2; y++) w.phase[idx(w, 1, y)] = 1;
}

function presetFoco(w: World) {
  clearExcitable(w);
  const cy = (w.rows / 2) | 0;
  for (let y = cy - 1; y <= cy + 1; y++) {
    w.pace[idx(w, 1, y)] = 1;
    w.phase[idx(w, 1, y)] = 1;
  }
}

function presetConducao(w: World) {
  clearExcitable(w);
  const cy = (w.rows / 2) | 0;
  for (let y = cy - 1; y <= cy + 1; y++) {
    if (y < 0 || y >= w.rows) continue;
    w.pace[idx(w, 1, y)] = 1;
    w.phase[idx(w, 1, y)] = 1;
  }
}

function presetRandomDiv(w: World) {
  w.kind.fill(0);
  w.budget.fill(0);
  for (let i = 0; i < w.kind.length; i++) {
    if (rnd(w) < 0.08) {
      w.kind[i] = 1;
      w.budget[i] = w.divLimit;
    }
  }
}

function presetRandomExc(w: World) {
  clearExcitable(w);
  for (let i = 0; i < w.phase.length; i++) {
    if (rnd(w) < 0.06) w.phase[i] = 1;
    else if (rnd(w) < 0.05) w.phase[i] = w.tau;
  }
}

export function applyPreset(w: World, id: string) {
  w.tick = 0;
  w.hist = [];
  w.hist2 = [];
  w.paceClock = 0;
  if (id === "uma") presetUma(w);
  else if (id === "grupo") presetGrupo(w);
  else if (id === "sem-freio") {
    presetGrupo(w);
    w.brake = false;
  } else if (id === "aleatorio" && w.act === "celula" && w.mode === "divisao") presetRandomDiv(w);
  else if (id === "limpar" && w.act === "celula" && w.mode === "divisao") {
    w.kind.fill(0);
    w.budget.fill(0);
  } else if (id === "repouso" || id === "limpar") clearExcitable(w);
  else if (id === "pulso") presetPulso(w);
  else if (id === "pace") presetPace(w);
  else if (id === "dois") presetDois(w);
  else if (id === "frente") presetFrente(w);
  else if (id === "foco") presetFoco(w);
  else if (id === "conducao") {
    w.nodalDelay = 4;
    presetConducao(w);
  } else if (id === "curto") {
    w.nodalDelay = 1;
    presetConducao(w);
  } else if (id === "longo") {
    w.nodalDelay = 8;
    presetConducao(w);
  } else if (id === "aleatorio") presetRandomExc(w);
  else if (id === "basal") {
    w.simp = 35;
    w.para = 25;
    w.vent = 45;
    w.scenario = "repouso";
    clearExcitable(w);
    presetConducao(w);
  }
}

export function paint(w: World, x: number, y: number) {
  if (x < 0 || y < 0 || x >= w.cols || y >= w.rows) return;
  const i = idx(w, x, y);
  if (w.act === "celula" && w.mode === "divisao") {
    if (w.brush === "erase") {
      w.kind[i] = 0;
      w.budget[i] = 0;
    } else if (w.brush === "quies") {
      w.kind[i] = 2;
      w.budget[i] = 0;
    } else {
      w.kind[i] = 1;
      w.budget[i] = w.divLimit;
    }
    return;
  }
  if (w.brush === "pace") {
    w.pace[i] = w.pace[i] ? 0 : 1;
    return;
  }
  if (w.brush === "erase") {
    w.phase[i] = 0;
    w.stim[i] = 0;
    w.pace[i] = 0;
    return;
  }
  w.phase[i] = 1;
  w.stim[i] = 0;
}

export type Preset = { id: string; label: string };

export function presetsFor(w: World): Preset[] {
  if (w.act === "celula" && w.mode === "divisao") {
    return [
      { id: "uma", label: "Uma célula" },
      { id: "grupo", label: "Cluster" },
      { id: "aleatorio", label: "Aleatório" },
      { id: "sem-freio", label: "Sem freio" },
      { id: "limpar", label: "Limpar" },
    ];
  }
  if (w.act === "celula") {
    return [
      { id: "pulso", label: "Pulso" },
      { id: "pace", label: "Marca-passo" },
      { id: "dois", label: "Dois focos" },
      { id: "frente", label: "Frente" },
      { id: "aleatorio", label: "Aleatório" },
      { id: "limpar", label: "Limpar" },
    ];
  }
  if (w.act === "tecido") {
    return [
      { id: "foco", label: "Foco" },
      { id: "frente", label: "Frente" },
      { id: "dois", label: "Dois focos" },
      { id: "aleatorio", label: "Aleatório" },
      { id: "limpar", label: "Limpar" },
    ];
  }
  if (w.act === "orgao") {
    return [
      { id: "conducao", label: "Condução" },
      { id: "curto", label: "Retardo curto" },
      { id: "longo", label: "Retardo longo" },
      { id: "limpar", label: "Limpar" },
    ];
  }
  return [{ id: "basal", label: "Basal" }];
}

function divisionCensus(w: World) {
  let prog = 0;
  let quies = 0;
  for (let i = 0; i < w.kind.length; i++) {
    if (w.kind[i] === 1) prog++;
    else if (w.kind[i] === 2) quies++;
  }
  return { prog, quies, occ: prog + quies, n: w.kind.length };
}

function rhythmTone(w: World): { status: string; tone: Tone } {
  if (w.tick < 8) return { status: "Observando", tone: "idle" };
  if (w.hot > 8) return { status: "Atividade contínua", tone: "bad" };
  const silentFor = w.tick - w.lastPeak;
  if (w.beats === 0 && w.tick > 24) return { status: "Silêncio", tone: "warn" };
  if (w.beats > 0 && silentFor > periodAt(w) * 2 + 8 && w.hot === 0) {
    const excitedNow = w.phase.some((p) => p === 1);
    if (!excitedNow) return { status: "Onda extinta", tone: "warn" };
  }
  if (w.intervals.length >= 3) {
    const xs = w.intervals.slice(-3);
    const mean = xs.reduce((a, b) => a + b, 0) / xs.length;
    const spread = Math.max(...xs) - Math.min(...xs);
    if (spread <= 3 && mean >= 8) return { status: "Ritmo estável", tone: "ok" };
    if (spread > 6) return { status: "Ritmo irregular", tone: "warn" };
  }
  if (w.beats > 0) return { status: "Propagando", tone: "idle" };
  return { status: "Em repouso", tone: "idle" };
}

export function readHud(w: World): Hud {
  const base: Hud = {
    act: w.act,
    mode: w.mode,
    goal: "",
    status: "Em repouso",
    tone: "idle",
    tick: w.tick,
    beats: w.beats,
    speed: w.speed,
    brush: w.brush,
    divLimit: w.divLimit,
    brake: w.brake,
    spaceNeed: w.spaceNeed,
    theta: w.theta,
    tau: w.tau,
    pacePeriod: w.pacePeriod,
    longW: w.longW,
    transW: w.transW,
    nodalDelay: w.nodalDelay,
    simp: w.simp,
    para: w.para,
    vent: w.vent,
    scenario: w.scenario,
    stats: [],
    clusters: countClusters(w),
  };

  if (w.act === "celula" && w.mode === "divisao") {
    const c = divisionCensus(w);
    let status = "Crescendo";
    let tone: Tone = "idle";
    if (c.occ === 0) {
      status = "Placa vazia";
      tone = "idle";
    } else if (!w.brake && c.occ > c.n * 0.85) {
      status = "Sem freio — a placa encheu";
      tone = "bad";
    } else if (!w.brake) {
      status = "Sem freio";
      tone = "warn";
    } else if (c.prog === 0 && c.quies >= 8) {
      status = "População estável";
      tone = "ok";
    } else if (c.prog === 0) {
      status = "Parou cedo demais";
      tone = "warn";
    }
    return {
      ...base,
      goal: w.brake
        ? "A linhagem divide enquanto há espaço e para no limite."
        : "Sem o freio, a cultura não sabe a hora de parar.",
      status,
      tone,
      stats: [
        { label: "Células", value: String(c.occ) },
        { label: "Dividindo", value: String(c.prog) },
        { label: "Paradas", value: String(c.quies) },
      ],
    };
  }

  if (w.act === "tecido") {
    const tone: Tone = w.coverage >= 0.7 ? "ok" : w.coverage > 0.15 ? "idle" : "warn";
    const status =
      w.coverage > 0 && w.coverage < 0.45
        ? "Faixa muda"
        : w.beats < 1 && w.coverage === 0
          ? "Aguardando a frente"
          : w.coverage >= 0.7 && w.spread <= 4
            ? "Frente plana"
            : w.coverage >= 0.7
              ? "Frente atravessou"
              : "Aguardando a frente";
    return {
      ...base,
      goal: "Transversal baixo deixa uma faixa muda. A frente cheia chega junta.",
      status,
      tone,
      stats: [
        { label: "Cobertura", value: `${Math.round(w.coverage * 100)}%` },
        { label: "Dispersão", value: w.spread >= 99 ? "—" : `${w.spread}` },
      ],
    };
  }

  if (w.act === "orgao") {
    const last = w.gaps.length ? w.gaps[w.gaps.length - 1]! : -1;
    const recent = w.gaps.slice(-3);
    const good = recent.length >= 2 && recent.every((g) => g >= 6 && g <= 10);
    const blocked = w.beats >= 2 && w.gaps.length === 0 && w.tick > 30;
    const status = blocked
      ? "Bloqueio — o ventrículo não dispara"
      : good
        ? "Átrio antes do ventrículo"
        : last < 0
          ? "Aguardando o ciclo"
          : last < 6
            ? "Retardo curto demais"
            : last > 10
              ? "Retardo longo"
              : "Conduzindo";
    return {
      ...base,
      goal: "O nodo segura o impulso para o ventrículo entrar depois do átrio.",
      status,
      tone: good ? "ok" : blocked ? "bad" : "idle",
      stats: [
        { label: "Intervalo", value: last < 0 ? "—" : `${last} ciclos` },
        { label: "Batimentos", value: String(w.beats) },
      ],
    };
  }

  if (w.act === "sistemas") {
    const m = macro(w);
    const pressure = m.map < 0.8 ? "baixa" : m.map > 1.55 ? "alta" : "na faixa";
    const oxygen = m.o2 < 1 ? "baixo" : "na faixa";
    const ok = pressure === "na faixa" && oxygen === "na faixa";
    const status = ok
      ? "Homeostase"
      : [pressure !== "na faixa" ? `Pressão ${pressure}` : "", oxygen === "baixo" ? "Oxigênio baixo" : ""]
          .filter(Boolean)
          .join(" · ");
    return {
      ...base,
      goal:
        w.scenario === "orto"
          ? "Ao levantar, a pressão cai. O simpático precisa compensar."
          : w.scenario === "caminhada"
            ? "A caminhada pede mais oxigênio: frequência e ventilação."
            : "No repouso, pressão e oxigênio ficam na faixa sem excesso.",
      status,
      tone: ok ? "ok" : "warn",
      stats: [
        { label: "Pressão", value: pressure },
        { label: "Oxigênio", value: oxygen },
        { label: "Frequência", value: m.hr.toFixed(2) },
      ],
    };
  }

  const r = rhythmTone(w);
  return {
    ...base,
    goal: "Um vizinho excitado pode disparar a célula. O refratário impede que a onda volte.",
    status: r.status,
    tone: r.tone,
    stats: [
      { label: "Batimentos", value: String(w.beats) },
      { label: "Limiar", value: String(w.theta) },
      { label: "Refratário", value: String(w.tau) },
    ],
  };
}

function mix(a: string, b: string, t: number) {
  const pa = [1, 3, 5].map((o) => parseInt(a.slice(o, o + 2), 16));
  const pb = [1, 3, 5].map((o) => parseInt(b.slice(o, o + 2), 16));
  const c = pa.map((v, i) => Math.round(v + (pb[i]! - v) * t));
  return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
}

function shift(hex: string, amount: number) {
  const n = parseInt(hex.slice(1), 16);
  const ch = (c: number) => Math.max(0, Math.min(255, c + amount));
  const r = ch((n >> 16) & 255);
  const g = ch((n >> 8) & 255);
  const b = ch(n & 255);
  return `rgb(${r}, ${g}, ${b})`;
}

const BEVEL = {
  rest: [shift(PALETTE.rest, 46), shift(PALETTE.rest, -30)],
  empty: [shift(PALETTE.medium, 40), shift(PALETTE.medium, -26)],
  excited: [shift(PALETTE.excited, 52), shift(PALETTE.excited, -40)],
  prog: [shift(PALETTE.prog, 48), shift(PALETTE.prog, -34)],
} as const;

function cellMark(w: World, i: number): 0 | 1 | 2 {
  if (w.act === "celula" && w.mode === "divisao") {
    const k = w.kind[i] ?? 0;
    if (k === 1) return 1;
    if (k === 0) return 0;
    return 2;
  }
  const p = w.phase[i] ?? 0;
  if (p > 1) return 2;
  if (p === 1 || w.pace[i]) return 1;
  return 0;
}

function countClusters(w: World) {
  const n = w.cols * w.rows;
  const seen = new Uint8Array(n);
  let count = 0;
  const stack: number[] = [];
  for (let i = 0; i < n; i++) {
    const mark = cellMark(w, i);
    if (mark === 0 || seen[i]) continue;
    count++;
    stack.push(i);
    seen[i] = 1;
    while (stack.length) {
      const cur = stack.pop()!;
      const x = cur % w.cols;
      const y = (cur / w.cols) | 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= w.cols || ny >= w.rows) continue;
          const ni = ny * w.cols + nx;
          if (seen[ni] || cellMark(w, ni) !== mark) continue;
          seen[ni] = 1;
          stack.push(ni);
        }
      }
    }
  }
  return count;
}

function drawBevel(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  s: number,
  light: string,
  dark: string,
  raised: boolean,
) {
  const b = s >= 16 ? 2 : 1;
  const top = raised ? light : dark;
  const bottom = raised ? dark : light;
  ctx.fillStyle = top;
  ctx.fillRect(px, py, s, b);
  ctx.fillRect(px, py + b, b, s - 2 * b);
  ctx.fillStyle = bottom;
  ctx.fillRect(px, py + s - b, s, b);
  ctx.fillRect(px + s - b, py + b, b, s - 2 * b);
  if (!raised) return;
  ctx.fillStyle = light;
  ctx.globalAlpha = 0.45;
  ctx.fillRect(px + b, py + b, s - 2 * b, 1);
  ctx.fillRect(px + b, py + b, 1, Math.max(1, s - 2 * b));
  ctx.globalAlpha = 1;
}

export function drawGrid(ctx: CanvasRenderingContext2D, w: World, cell: number) {
  const width = w.cols * cell;
  const height = w.rows * cell;
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(0, 0, width, height);

  if (w.act === "orgao" || w.act === "sistemas") {
    const { a, b } = nodeBounds(w);
    ctx.fillStyle = PALETTE.atrial;
    ctx.fillRect(0, 0, a * cell, height);
    ctx.fillStyle = PALETTE.node;
    ctx.fillRect(a * cell, 0, (b - a) * cell, height);
    ctx.fillStyle = PALETTE.ventr;
    ctx.fillRect(b * cell, 0, (w.cols - b) * cell, height);
  }

  const gap = cell >= 10 ? 1 : 0;
  const division = w.act === "celula" && w.mode === "divisao";

  for (let y = 0; y < w.rows; y++) {
    for (let x = 0; x < w.cols; x++) {
      const i = idx(w, x, y);
      const px = x * cell + gap;
      const py = y * cell + gap;
      const s = cell - gap * 2;
      if (division) {
        const k = w.kind[i];
        if (k === 0) {
          ctx.fillStyle = PALETTE.medium;
          ctx.fillRect(px, py, s, s);
          drawBevel(ctx, px, py, s, BEVEL.empty[0], BEVEL.empty[1], false);
          continue;
        }
        ctx.fillStyle = k === 1 ? PALETTE.prog : PALETTE.quies;
        ctx.fillRect(px, py, s, s);
        if (k === 1) drawBevel(ctx, px, py, s, BEVEL.prog[0], BEVEL.prog[1], true);
        if (k === 1 && s > 7) {
          ctx.fillStyle = PALETTE.progCore;
          const m = Math.max(2, (s / 4) | 0);
          ctx.fillRect(px + ((s - m) / 2) | 0, py + ((s - m) / 2) | 0, m, m);
        }
        continue;
      }
      const p = w.phase[i]!;
      const raised = p === 1 || (p === 0 && w.pace[i] === 1);
      if (p === 1) ctx.fillStyle = PALETTE.excited;
      else if (p > 1) ctx.fillStyle = mix(PALETTE.refracFresh, PALETTE.refrac, clamp((p - 2) / 6, 0, 1));
      else ctx.fillStyle = PALETTE.rest;
      ctx.fillRect(px, py, s, s);
      if (p === 1) {
        drawBevel(ctx, px, py, s, BEVEL.excited[0], BEVEL.excited[1], true);
      } else if (raised) {
        drawBevel(ctx, px, py, s, BEVEL.rest[0], BEVEL.rest[1], true);
      } else {
        drawBevel(ctx, px, py, s, BEVEL.rest[0], BEVEL.rest[1], false);
      }
      if (p === 1 && s > 7) {
        ctx.fillStyle = PALETTE.excitedCore;
        const m = Math.max(2, (s / 3) | 0);
        ctx.fillRect(px + ((s - m) / 2) | 0, py + ((s - m) / 2) | 0, m, m);
      }
      if (w.pace[i] && s > 6) {
        ctx.strokeStyle = PALETTE.pace;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(px + 1.5, py + 1.5, s - 3, s - 3);
      }
    }
  }
}

export function drawSpark(ctx: CanvasRenderingContext2D, w: World, width: number, height: number) {
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "#0e2430";
  ctx.fillRect(0, 0, width, height);
  const drawLine = (data: number[], color: string, scale: number) => {
    if (data.length < 2) return;
    ctx.beginPath();
    const n = data.length;
    for (let i = 0; i < n; i++) {
      const x = (i / (HIST - 1)) * width;
      const y = height - 3 - clamp(data[i]! / scale, 0, 1) * (height - 8);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  };
  if (w.act === "sistemas") {
    drawLine(w.hist, PALETTE.amber, 2);
    drawLine(w.hist2, PALETTE.teal, 2);
  } else if (w.act === "orgao") {
    drawLine(w.hist, PALETTE.amber, 1);
    drawLine(w.hist2, PALETTE.teal, 1);
  } else {
    drawLine(w.hist, w.act === "celula" && w.mode === "divisao" ? PALETTE.teal : PALETTE.amber, 1);
  }
}
