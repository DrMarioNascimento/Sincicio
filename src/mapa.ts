// Zoom contínuo e arraste da grade, como num mapa.
// Dois dedos: aproximar, afastar e mover. Um dedo: pintar (ou mover, com a mão ligada).
// Roda do mouse: aproximar e afastar no ponto do cursor.
import { useEffect, useRef, useState, type PointerEvent, type RefObject } from "react";

type Ponto = { x: number; y: number };
type Casa = { x: number; y: number };
type Limite = "min" | "meio" | "max";

type Opcoes = {
  stageRef: RefObject<HTMLDivElement | null>;
  canvasRef: RefObject<HTMLCanvasElement | null>;
  dims: () => { cols: number; rows: number } | null;
  /** primeiro = começo de um traço */
  onPaint: (casa: Casa, primeiro: boolean) => void;
  onView: () => void;
};

const MARGEM = 8;
const CASA_MAX = 56;

export function useMapa({ stageRef, canvasRef, dims, onPaint, onView }: Opcoes) {
  const zoom = useRef(1);
  const pan = useRef<Ponto>({ x: 0, y: 0 });
  const posto = useRef({ cell: 12, x: 0, y: 0, cols: 0, rows: 0, zmax: 4 });
  const dedos = useRef(new Map<number, Ponto>());
  const gesto = useRef<{ modo: "nada" | "pintar" | "mover" | "pinca" | "fim"; toque: Casa | null; dist: number; meio: Ponto; ult: Ponto }>({
    modo: "nada",
    toque: null,
    dist: 0,
    meio: { x: 0, y: 0 },
    ult: { x: 0, y: 0 },
  });
  const moverRef = useRef(false);
  const [mover, setMover] = useState(false);
  const [limite, setLimite] = useState<Limite>("min");
  const limRef = useRef<Limite>("min");

  const avisa = () => {
    const z = zoom.current;
    const l: Limite = z <= 1.001 ? "min" : z >= posto.current.zmax - 0.001 ? "max" : "meio";
    if (l !== limRef.current) {
      limRef.current = l;
      setLimite(l);
    }
  };

  const casaDe = (z: number, cols: number, rows: number, aw: number, ah: number) => {
    const fit = Math.max(4, Math.min(aw / cols, ah / rows));
    if (z <= 1.001) return Math.max(4, Math.floor(fit));
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    return Math.max(4, Math.round(fit * z * dpr) / dpr);
  };

  /** Calcula o tamanho da casa e a posição da grade. Chamar a cada quadro. */
  const place = () => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    const d = dims();
    if (!stage || !canvas || !d) return null;
    const sw = stage.clientWidth;
    const sh = stage.clientHeight;
    if (sw < 8 || sh < 8) return null;
    const p = posto.current;
    if (p.cols !== d.cols || p.rows !== d.rows) {
      zoom.current = 1;
      pan.current = { x: 0, y: 0 };
      p.cols = d.cols;
      p.rows = d.rows;
    }
    const aw = sw - MARGEM * 2;
    const ah = sh - MARGEM * 2;
    const fit = Math.max(4, Math.min(aw / d.cols, ah / d.rows));
    p.zmax = Math.max(2, CASA_MAX / fit);
    if (zoom.current > p.zmax) zoom.current = p.zmax;
    const cell = casaDe(zoom.current, d.cols, d.rows, aw, ah);
    const W = cell * d.cols;
    const H = cell * d.rows;
    const prende = (v: number, tam: number, area: number) => (tam <= area - MARGEM * 2 ? (area - tam) / 2 : Math.min(MARGEM, Math.max(area - tam - MARGEM, v)));
    const x = Math.round(prende(pan.current.x, W, sw));
    const y = Math.round(prende(pan.current.y, H, sh));
    pan.current = { x, y };
    p.cell = cell;
    p.x = x;
    p.y = y;
    canvas.style.transform = `translate(${x}px, ${y}px)`;
    avisa();
    return { cell, width: W, height: H };
  };

  /** Multiplica o zoom mantendo fixo o ponto (ax, ay) da área. */
  const zoomEm = (fator: number, ax: number, ay: number) => {
    const stage = stageRef.current;
    const d = dims();
    if (!stage || !d) return;
    const p = posto.current;
    const antes = p.cell;
    const z = Math.min(p.zmax, Math.max(1, zoom.current * fator));
    if (z === zoom.current) return;
    zoom.current = z;
    const depois = casaDe(z, d.cols, d.rows, stage.clientWidth - MARGEM * 2, stage.clientHeight - MARGEM * 2);
    const k = depois / antes;
    pan.current = { x: ax - (ax - p.x) * k, y: ay - (ay - p.y) * k };
    onView();
  };

  const zoomBotao = (fator: number) => {
    const stage = stageRef.current;
    if (!stage) return;
    zoomEm(fator, stage.clientWidth / 2, stage.clientHeight / 2);
  };

  const verTudo = () => {
    zoom.current = 1;
    pan.current = { x: 0, y: 0 };
    onView();
  };

  const local = (e: { clientX: number; clientY: number }): Ponto => {
    const r = stageRef.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const casaEm = (pt: Ponto): Casa | null => {
    const p = posto.current;
    const x = Math.floor((pt.x - p.x) / p.cell);
    const y = Math.floor((pt.y - p.y) / p.cell);
    if (x < 0 || y < 0 || x >= p.cols || y >= p.rows) return null;
    return { x, y };
  };

  const doisDedos = () => {
    const [a, b] = [...dedos.current.values()];
    return { dist: Math.hypot(a!.x - b!.x, a!.y - b!.y), meio: { x: (a!.x + b!.x) / 2, y: (a!.y + b!.y) / 2 } };
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("button")) return;
    const pt = local(e);
    e.currentTarget.setPointerCapture(e.pointerId);
    dedos.current.set(e.pointerId, pt);
    const g = gesto.current;
    if (dedos.current.size === 2) {
      const dd = doisDedos();
      g.modo = "pinca";
      g.toque = null;
      g.dist = dd.dist;
      g.meio = dd.meio;
      return;
    }
    if (dedos.current.size > 2) return;
    g.ult = pt;
    if (moverRef.current || (e.pointerType === "mouse" && e.button !== 0)) {
      g.modo = "mover";
      return;
    }
    g.modo = "pintar";
    const casa = casaEm(pt);
    if (e.pointerType === "touch") {
      // espera um instante: pode ser o primeiro dedo de uma pinça
      g.toque = casa;
    } else {
      g.toque = null;
      if (casa) onPaint(casa, true);
    }
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!dedos.current.has(e.pointerId)) return;
    const pt = local(e);
    dedos.current.set(e.pointerId, pt);
    const g = gesto.current;
    if (g.modo === "pinca" && dedos.current.size >= 2) {
      const dd = doisDedos();
      pan.current = { x: posto.current.x + (dd.meio.x - g.meio.x), y: posto.current.y + (dd.meio.y - g.meio.y) };
      posto.current.x = pan.current.x;
      posto.current.y = pan.current.y;
      if (g.dist > 0 && dd.dist > 0) zoomEm(dd.dist / g.dist, dd.meio.x, dd.meio.y);
      g.dist = dd.dist;
      g.meio = dd.meio;
      onView();
      return;
    }
    if (g.modo === "mover") {
      pan.current = { x: posto.current.x + (pt.x - g.ult.x), y: posto.current.y + (pt.y - g.ult.y) };
      g.ult = pt;
      onView();
      return;
    }
    if (g.modo === "pintar") {
      let primeiro = false;
      if (g.toque) {
        if (Math.hypot(pt.x - g.ult.x, pt.y - g.ult.y) < 4) return;
        onPaint(g.toque, true);
        g.toque = null;
        primeiro = false;
      }
      const casa = casaEm(pt);
      if (casa) onPaint(casa, primeiro);
    }
  };

  const solta = (e: PointerEvent<HTMLDivElement>) => {
    if (!dedos.current.has(e.pointerId)) return;
    const g = gesto.current;
    if (g.modo === "pintar" && g.toque && e.type === "pointerup") onPaint(g.toque, true);
    g.toque = null;
    dedos.current.delete(e.pointerId);
    if (dedos.current.size === 0) g.modo = "nada";
    else if (g.modo === "pinca") g.modo = "fim"; // o dedo que sobrou não pinta
  };

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const roda = (e: WheelEvent) => {
      e.preventDefault();
      const pt = local(e);
      zoomEm(Math.exp(-e.deltaY * 0.0016), pt.x, pt.y);
    };
    stage.addEventListener("wheel", roda, { passive: false });
    return () => stage.removeEventListener("wheel", roda);
  }, []);

  return {
    place,
    limite,
    mover,
    alternaMover: () => {
      moverRef.current = !moverRef.current;
      setMover(moverRef.current);
    },
    aproxima: () => zoomBotao(1.5),
    afasta: () => zoomBotao(1 / 1.5),
    verTudo,
    eventos: { onPointerDown, onPointerMove, onPointerUp: solta, onPointerCancel: solta },
  };
}
