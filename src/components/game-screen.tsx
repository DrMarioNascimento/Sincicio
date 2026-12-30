import { useEffect, useRef, useState } from "react";
import { Dices, Minus, Pause, Play, Plus, SkipForward, Trash2 } from "lucide-react";
import {
  applyPreset,
  createWorld,
  drawGrid,
  drawSpark,
  paint,
  presetsFor,
  readHud,
  step,
  type ActId,
  type Brush,
  type CellMode,
  type Hud,
  type Scenario,
  type World,
} from "@/game/engine";

const ACTS: { id: ActId; label: string }[] = [
  { id: "celula", label: "Célula" },
  { id: "tecido", label: "Tecido" },
  { id: "orgao", label: "Órgão" },
  { id: "sistemas", label: "Sistemas" },
];

const SCENARIOS: { id: Scenario; label: string }[] = [
  { id: "repouso", label: "Repouso" },
  { id: "orto", label: "Ortostatismo" },
  { id: "caminhada", label: "Caminhada" },
];

function toneClass(tone: Hud["tone"]) {
  if (tone === "ok") return "bg-teal text-ink";
  if (tone === "bad") return "bg-coral text-paper";
  if (tone === "warn") return "bg-amber text-ink";
  return "bg-panel text-paper";
}

export function GameScreen() {
  const worldRef = useRef<World | null>(null);
  if (!worldRef.current) worldRef.current = createWorld("celula", "divisao");
  const playingRef = useRef(false);
  const zoomRef = useRef(1);
  const viewRef = useRef({ cell: 12 });
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sparkRef = useRef<HTMLCanvasElement>(null);
  const strokeRef = useRef(new Set<number>());

  const [hud, setHud] = useState<Hud>(() => readHud(worldRef.current!));
  const [playing, setPlaying] = useState(false);
  const [zoom, setZoom] = useState(1);

  const publish = () => {
    const w = worldRef.current;
    if (w) setHud(readHud(w));
  };

  const layout = () => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    const spark = sparkRef.current;
    const w = worldRef.current;
    if (!stage || !canvas || !w) return;
    const availW = stage.clientWidth;
    if (availW < 8) return;
    const fitW = Math.floor(availW / w.cols);
    const cell = Math.max(8, fitW * zoomRef.current);
    viewRef.current.cell = cell;
    const cssW = cell * w.cols;
    const cssH = cell * w.rows;
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    canvas.style.width = `${cssW}px`;
    canvas.style.height = `${cssH}px`;
    const bmpW = Math.floor(cssW * dpr);
    const bmpH = Math.floor(cssH * dpr);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    if (canvas.width !== bmpW || canvas.height !== bmpH) {
      canvas.width = bmpW;
      canvas.height = bmpH;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;
    drawGrid(ctx, w, cell);
    if (spark) {
      const sw = stage.clientWidth;
      const sh = 36;
      spark.style.width = `${sw}px`;
      spark.style.height = `${sh}px`;
      const sbw = Math.floor(sw * dpr);
      const sbh = Math.floor(sh * dpr);
      if (spark.width !== sbw || spark.height !== sbh) {
        spark.width = sbw;
        spark.height = sbh;
      }
      const sctx = spark.getContext("2d");
      if (sctx) {
        sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        drawSpark(sctx, w, sw, sh);
      }
    }
  };

  useEffect(() => {
    const stage = stageRef.current;
    const obs = new ResizeObserver(() => layout());
    if (stage) obs.observe(stage);
    layout();
    let raf = 0;
    let last = performance.now();
    let acc = 0;
    let hudAcc = 0;
    const loop = (now: number) => {
      const dt = Math.min(100, now - last);
      last = now;
      const w = worldRef.current;
      if (w && playingRef.current) {
        acc += dt;
        const stepMs = 1000 / w.speed;
        let guard = 0;
        while (acc >= stepMs && guard < 4) {
          step(w);
          acc -= stepMs;
          guard += 1;
        }
      }
      layout();
      hudAcc += dt;
      if (hudAcc > 180 && w) {
        hudAcc = 0;
        setHud(readHud(w));
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      obs.disconnect();
    };
  }, []);

  const replace = (next: World) => {
    next.speed = worldRef.current?.speed ?? next.speed;
    worldRef.current = next;
    publish();
    layout();
  };

  const openAct = (act: ActId, mode: CellMode = act === "celula" ? "divisao" : "ritmo") => {
    playingRef.current = false;
    setPlaying(false);
    replace(createWorld(act, mode));
  };

  const setMode = (mode: CellMode) => {
    playingRef.current = false;
    setPlaying(false);
    replace(createWorld("celula", mode));
  };

  const togglePlay = () => {
    playingRef.current = !playingRef.current;
    setPlaying(playingRef.current);
  };

  const oneStep = () => {
    const w = worldRef.current;
    if (!w) return;
    playingRef.current = false;
    setPlaying(false);
    step(w);
    publish();
    layout();
  };

  const onPreset = (id: string) => {
    const w = worldRef.current;
    if (!w) return;
    applyPreset(w, id);
    publish();
    layout();
  };

  const setBrush = (brush: Brush) => {
    const w = worldRef.current;
    if (!w) return;
    w.brush = brush;
    publish();
  };

  const cellFromEvent = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const w = worldRef.current;
    if (!canvas || !w) return null;
    const rect = canvas.getBoundingClientRect();
    const cell = viewRef.current.cell;
    const x = Math.floor((e.clientX - rect.left) / cell);
    const y = Math.floor((e.clientY - rect.top) / cell);
    if (x < 0 || y < 0 || x >= w.cols || y >= w.rows) return null;
    return { x, y };
  };

  const paintAt = (x: number, y: number) => {
    const w = worldRef.current;
    if (!w) return;
    const key = y * w.cols + x;
    if (strokeRef.current.has(key)) return;
    strokeRef.current.add(key);
    paint(w, x, y);
  };

  const changeZoom = (dir: number) => {
    const next = Math.min(3, Math.max(1, zoomRef.current + dir));
    zoomRef.current = next;
    setZoom(next);
    layout();
  };

  const division = hud.act === "celula" && hud.mode === "divisao";

  return (
    <main className="flex h-dvh justify-center overflow-hidden bg-ink text-paper">
      <div className="flex h-full w-full max-w-[440px] min-h-0 flex-col bg-ink">
        <header className="shrink-0 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-2">
          <div className="flex items-baseline justify-between gap-3">
            <h1 className="font-display text-2xl leading-none tracking-tight">Sincício</h1>
            <p className="text-xs text-muted">ciclo {hud.tick}</p>
          </div>
          <p className="mt-1 text-sm leading-snug text-muted">{hud.goal}</p>
        </header>

        <nav className="flex shrink-0 gap-2 overflow-x-auto px-4 pb-2" aria-label="Atos">
          {ACTS.map((act) => (
            <button
              key={act.id}
              type="button"
              aria-pressed={hud.act === act.id}
              onClick={() => openAct(act.id)}
              className={
                "h-11 shrink-0 rounded-full px-4 text-sm font-medium " +
                (hud.act === act.id ? "bg-paper text-ink" : "bg-panel text-paper")
              }
            >
              {act.label}
            </button>
          ))}
        </nav>

        {hud.act === "celula" && (
          <div className="flex shrink-0 gap-2 px-4 pb-2">
            <button
              type="button"
              aria-pressed={hud.mode === "divisao"}
              onClick={() => setMode("divisao")}
              className={
                "h-11 flex-1 rounded-full text-sm font-medium " +
                (hud.mode === "divisao" ? "bg-teal text-ink" : "bg-ink-2 text-paper")
              }
            >
              Divisão
            </button>
            <button
              type="button"
              aria-pressed={hud.mode === "ritmo"}
              onClick={() => setMode("ritmo")}
              className={
                "h-11 flex-1 rounded-full text-sm font-medium " +
                (hud.mode === "ritmo" ? "bg-amber text-ink" : "bg-ink-2 text-paper")
              }
            >
              Ritmo
            </button>
          </div>
        )}

        <p className="shrink-0 px-4 pb-1 text-center text-xs text-muted">
          grade · {hud.clusters === 1 ? "1 cluster" : `${hud.clusters} clusters`}
        </p>

        <div ref={stageRef} className="flex min-h-0 flex-1 items-center justify-center overflow-auto px-3">
          <canvas
            ref={canvasRef}
            className="touch-none"
            role="application"
            aria-label="grade. Arraste para pintar."
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              strokeRef.current.clear();
              const hit = cellFromEvent(e);
              if (!hit) return;
              paintAt(hit.x, hit.y);
              publish();
              layout();
            }}
            onPointerMove={(e) => {
              if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
              const hit = cellFromEvent(e);
              if (!hit) return;
              paintAt(hit.x, hit.y);
              layout();
            }}
          />
        </div>

        <div className="shrink-0 px-4 pt-2">
          <canvas ref={sparkRef} className="block w-full rounded-lg" aria-hidden="true" />
        </div>

        <section className="max-h-[38dvh] shrink-0 overflow-y-auto px-4 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <div className="mb-2 flex items-center justify-between gap-3">
            <p className={`rounded-full px-3 py-1.5 text-sm font-medium ${toneClass(hud.tone)}`}>{hud.status}</p>
            <dl className="flex gap-3 text-right text-xs text-muted">
              {hud.stats.map((s) => (
                <div key={s.label}>
                  <dt>{s.label}</dt>
                  <dd className="text-sm text-paper">{s.value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="mb-2 flex items-center gap-2">
            <button
              type="button"
              onClick={togglePlay}
              aria-label={playing ? "Pausar" : "Reproduzir"}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-amber text-ink"
            >
              {playing ? <Pause size={20} /> : <Play size={20} />}
            </button>
            <button
              type="button"
              onClick={oneStep}
              aria-label="Avançar um ciclo"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-panel text-paper"
            >
              <SkipForward size={20} />
            </button>
            <label className="flex min-w-0 flex-1 flex-col text-xs text-muted">
              Velocidade {hud.speed}
              <input
                type="range"
                min={1}
                max={12}
                value={hud.speed}
                onChange={(e) => {
                  const w = worldRef.current;
                  if (!w) return;
                  w.speed = Number(e.target.value);
                  publish();
                }}
              />
            </label>
            <button
              type="button"
              onClick={() => changeZoom(-1)}
              disabled={zoom <= 1}
              aria-label="Reduzir zoom"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-panel text-paper disabled:opacity-40"
            >
              <Minus size={18} />
            </button>
            <button
              type="button"
              onClick={() => changeZoom(1)}
              disabled={zoom >= 3}
              aria-label="Aumentar zoom"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-panel text-paper disabled:opacity-40"
            >
              <Plus size={18} />
            </button>
          </div>

          <div className="mb-2 flex flex-col">
            {division && (
              <>
                <Slider
                  label="Limite de divisões"
                  min={2}
                  max={8}
                  step={1}
                  value={hud.divLimit}
                  disabled={!hud.brake}
                  onChange={(v) => {
                    const w = worldRef.current;
                    if (!w) return;
                    w.divLimit = v;
                    publish();
                  }}
                />
                <Slider
                  label="Espaço livre para dividir"
                  min={1}
                  max={3}
                  step={1}
                  value={hud.spaceNeed}
                  disabled={!hud.brake}
                  onChange={(v) => {
                    const w = worldRef.current;
                    if (!w) return;
                    w.spaceNeed = v;
                    publish();
                  }}
                />
                <button
                  type="button"
                  aria-pressed={hud.brake}
                  onClick={() => {
                    const w = worldRef.current;
                    if (!w) return;
                    w.brake = !w.brake;
                    publish();
                  }}
                  className={
                    "mt-1 h-11 rounded-full text-sm font-medium " +
                    (hud.brake ? "bg-teal text-ink" : "bg-coral text-paper")
                  }
                >
                  {hud.brake ? "Freio ligado" : "Freio solto"}
                </button>
              </>
            )}
            {hud.act === "celula" && hud.mode === "ritmo" && (
              <>
                <Slider
                  label="Limiar de disparo"
                  min={1}
                  max={4}
                  step={1}
                  value={hud.theta}
                  onChange={(v) => {
                    const w = worldRef.current;
                    if (!w) return;
                    w.theta = v;
                    publish();
                  }}
                />
                <Slider
                  label="Período refratário"
                  min={2}
                  max={8}
                  step={1}
                  value={hud.tau}
                  onChange={(v) => {
                    const w = worldRef.current;
                    if (!w) return;
                    w.tau = v;
                    publish();
                  }}
                />
                <Slider
                  label="Período do marca-passo"
                  min={8}
                  max={28}
                  step={1}
                  value={hud.pacePeriod}
                  onChange={(v) => {
                    const w = worldRef.current;
                    if (!w) return;
                    w.pacePeriod = v;
                    publish();
                  }}
                />
              </>
            )}
            {hud.act === "tecido" && (
              <>
                <Slider
                  label="Acoplamento longitudinal"
                  min={0.4}
                  max={3}
                  step={0.2}
                  value={hud.longW}
                  onChange={(v) => {
                    const w = worldRef.current;
                    if (!w) return;
                    w.longW = Math.round(v * 10) / 10;
                    publish();
                  }}
                />
                <Slider
                  label="Acoplamento transversal"
                  min={0.2}
                  max={2}
                  step={0.2}
                  value={hud.transW}
                  onChange={(v) => {
                    const w = worldRef.current;
                    if (!w) return;
                    w.transW = Math.round(v * 10) / 10;
                    publish();
                  }}
                />
              </>
            )}
            {hud.act === "orgao" && (
              <Slider
                label="Retardo do nodo"
                min={1}
                max={8}
                step={1}
                value={hud.nodalDelay}
                onChange={(v) => {
                  const w = worldRef.current;
                  if (!w) return;
                  w.nodalDelay = v;
                  publish();
                }}
              />
            )}
            {hud.act === "sistemas" && (
              <>
                <div className="mb-1 flex gap-2">
                  {SCENARIOS.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      aria-pressed={hud.scenario === s.id}
                      onClick={() => {
                        const w = worldRef.current;
                        if (!w) return;
                        w.scenario = s.id;
                        publish();
                      }}
                      className={
                        "h-11 flex-1 rounded-full px-1 text-xs font-medium " +
                        (hud.scenario === s.id ? "bg-paper text-ink" : "bg-panel text-paper")
                      }
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
                <Slider
                  label="Simpático"
                  min={0}
                  max={100}
                  step={1}
                  value={hud.simp}
                  onChange={(v) => {
                    const w = worldRef.current;
                    if (!w) return;
                    w.simp = v;
                    publish();
                  }}
                />
                <Slider
                  label="Parassimpático"
                  min={0}
                  max={100}
                  step={1}
                  value={hud.para}
                  onChange={(v) => {
                    const w = worldRef.current;
                    if (!w) return;
                    w.para = v;
                    publish();
                  }}
                />
                <Slider
                  label="Ventilação"
                  min={0}
                  max={100}
                  step={1}
                  value={hud.vent}
                  onChange={(v) => {
                    const w = worldRef.current;
                    if (!w) return;
                    w.vent = v;
                    publish();
                  }}
                />
              </>
            )}
          </div>

          <div className="mb-2 flex gap-2 overflow-x-auto" aria-label="Pincéis">
            {division ? (
              <>
                <BrushButton active={hud.brush === "prog"} onClick={() => setBrush("prog")} label="Progenitora" swatch="bg-teal" />
                <BrushButton active={hud.brush === "quies"} onClick={() => setBrush("quies")} label="Parada" swatch="bg-quies" />
                <BrushButton active={hud.brush === "erase"} onClick={() => setBrush("erase")} label="Apagar" swatch="bg-ink-2" />
              </>
            ) : (
              <>
                <BrushButton active={hud.brush === "excite"} onClick={() => setBrush("excite")} label="Estímulo" swatch="bg-amber" />
                {hud.act !== "sistemas" && (
                  <BrushButton active={hud.brush === "pace"} onClick={() => setBrush("pace")} label="Marca-passo" swatch="bg-coral" />
                )}
                <BrushButton active={hud.brush === "erase"} onClick={() => setBrush("erase")} label="Apagar" swatch="bg-rest" />
              </>
            )}
          </div>

          <div className="flex gap-2 overflow-x-auto pb-1" aria-label="Padrões">
            {presetsFor(worldRef.current!).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onPreset(p.id)}
                className="h-11 shrink-0 rounded-full bg-ink-2 px-3 text-sm text-paper"
              >
                {p.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => onPreset("aleatorio")}
              aria-label="Padrão aleatório"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-ink-2 text-paper"
            >
              <Dices size={18} />
            </button>
            <button
              type="button"
              onClick={() => onPreset(hud.act === "sistemas" ? "basal" : "limpar")}
              aria-label="Limpar grade"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-ink-2 text-paper"
            >
              <Trash2 size={18} />
            </button>
          </div>

          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
            {division ? (
              <>
                <Legend swatch="bg-teal" label="Progenitora" />
                <Legend swatch="bg-quies" label="Parada" />
              </>
            ) : (
              <>
                <Legend swatch="bg-rest" label="Repouso" />
                <Legend swatch="bg-amber" label="Excitada" />
                <Legend swatch="bg-line" label="Refratária" />
              </>
            )}
          </ul>
        </section>
      </div>
    </main>
  );
}

function Slider({
  label,
  min,
  max,
  step,
  value,
  disabled,
  onChange,
}: {
  label: string;
  min: number;
  max: number;
  step: number;
  value: number;
  disabled?: boolean;
  onChange: (v: number) => void;
}) {
  const shown = Number.isInteger(step) ? String(value) : value.toFixed(1);
  return (
    <label className={"flex flex-col text-xs text-muted " + (disabled ? "opacity-40" : "")}>
      <span className="flex justify-between">
        <span>{label}</span>
        <span className="text-paper">{shown}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  );
}

function BrushButton({
  active,
  onClick,
  label,
  swatch,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  swatch: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={
        "flex h-11 shrink-0 items-center gap-2 rounded-full px-3 text-sm " +
        (active ? "bg-paper text-ink" : "bg-ink-2 text-paper")
      }
    >
      <span className={`h-3 w-3 rounded-full ${swatch}`} />
      {label}
    </button>
  );
}

function Legend({ swatch, label }: { swatch: string; label: string }) {
  return (
    <li className="flex items-center gap-1.5">
      <span className={`h-2.5 w-2.5 rounded-sm ${swatch}`} />
      {label}
    </li>
  );
}
