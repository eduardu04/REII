"use client";

import { useInView, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

import { DemoApp, estadoInicial, scripts, type DemoState, type SceneId } from "./scenes";

/** Largura do desenho em ecrãs largos (com barra lateral) e em ecrãs estreitos (só a área principal). */
const WIDE_W = 1180;
const COMPACT_W = 500;
const COMPACT_BELOW = 700;

type Props = {
  /** As cenas, pela ordem em que o cursor as percorre (em ciclo). */
  scenes: SceneId[];
  /** Cena a mostrar (controlada por fora, por exemplo pelos separadores da secção). */
  active?: number;
  onActiveChange?: (index: number) => void;
  /** Pausa pedida por fora (botão «Pausar»). */
  paused?: boolean;
  /** Altura do desenho em ecrãs largos e estreitos, em px do desenho. */
  height?: { wide: number; compact: number };
  className?: string;
};

type Cursor = { x: number; y: number; visible: boolean; click: number };

/**
 * A app do REII recriada no site, com um cursor que se mexe, clica e escreve, e os números a mudar
 * como na app (calculados com as regras do motor, ver ./engine). Não é uma imagem nem um vídeo.
 *
 * - Desenha-se a uma largura fixa e reduz-se em proporção ao espaço disponível.
 * - Só anda quando está visível no ecrã; pára com «Pausar» ou com movimento reduzido
 *   (aí mostra cada cena já no fim, sem cursor).
 */
export function LiveDemo({ scenes, active, onActiveChange, paused = false, height = { wide: 760, compact: 860 }, className }: Props) {
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const inView = useInView(outer, { margin: "-10% 0px -10% 0px" });

  const [width, setWidth] = useState(0);
  const [internal, setInternal] = useState(0);
  const index = active ?? internal;
  const scene = scenes[index % scenes.length];
  const [cursor, setCursor] = useState<Cursor>({ x: 0, y: 0, visible: false, click: 0 });
  /** Volta completa ao guião da cena (com uma só cena, é o que a faz recomeçar). */
  const [round, setRound] = useState(0);

  /*
   * O estado de cada volta. Quando a cena (ou a volta) muda, o estado guardado deixa de corresponder
   * e a demo recomeça do início, sem um efeito a repor o estado.
   */
  const turn = `${scene}|${round}|${reduce ? 1 : 0}`;
  const start: DemoState = { ...estadoInicial, ...(reduce ? scripts[scene].final : {}) };
  const [stored, setStored] = useState<{ turn: string; s: DemoState }>({ turn, s: start });
  const state = stored.turn === turn ? stored.s : start;

  const compact = width > 0 && width < COMPACT_BELOW;
  const designW = compact ? COMPACT_W : WIDE_W;
  const designH = compact ? height.compact : height.wide;
  const scale = width ? width / designW : 0;

  const running = inView && !paused && !reduce && width > 0;
  const runningRef = useRef(running);
  useEffect(() => {
    runningRef.current = running;
  }, [running]);

  useEffect(() => {
    const o = outer.current;
    if (!o) return;
    const ro = new ResizeObserver(() => setWidth(o.clientWidth));
    ro.observe(o);
    return () => ro.disconnect();
  }, []);

  const goTo = useCallback(
    (i: number) => {
      const next = ((i % scenes.length) + scenes.length) % scenes.length;
      if (active === undefined) setInternal(next);
      onActiveChange?.(next);
    },
    [active, onActiveChange, scenes.length],
  );

  // Cada cena começa do topo.
  useEffect(() => {
    scroller.current?.scrollTo({ top: 0 });
  }, [scene, reduce, round]);

  // O guião da cena: um passo de cada vez, só enquanto está a correr.
  useEffect(() => {
    if (reduce || width === 0) return;
    let alive = true;
    const myTurn = turn;
    const update = (fn: (s: DemoState) => DemoState) =>
      setStored((prev) => ({ turn: myTurn, s: fn(prev.turn === myTurn ? prev.s : start) }));

    /** Espera `ms` de tempo «a correr» (fora do ecrã ou em pausa, o relógio pára). */
    const sleep = (ms: number) =>
      new Promise<void>((resolve) => {
        let left = ms;
        const tick = () => {
          if (!alive) return;
          if (runningRef.current) left -= 50;
          if (left <= 0) resolve();
          else setTimeout(tick, 50);
        };
        setTimeout(tick, 50);
      });

    const pointAt = (target: string) => {
      const i = inner.current;
      const el = i?.querySelector<HTMLElement>(`[data-demo="${target}"]`);
      if (!i || !el || !scale) return false;
      // Se o alvo estiver fora da área visível da app, desliza o conteúdo até ele.
      const sc = scroller.current;
      if (sc) {
        const er = el.getBoundingClientRect();
        const sr = sc.getBoundingClientRect();
        const top = (er.top - sr.top) / scale;
        const bottom = (er.bottom - sr.top) / scale;
        const visible = sr.height / scale;
        if (bottom > visible - 24 || top < 0) {
          sc.scrollTo({ top: Math.max(0, sc.scrollTop + top - visible / 3), behavior: "smooth" });
        }
      }
      return true;
    };

    const place = (target: string) => {
      const i = inner.current;
      const el = i?.querySelector<HTMLElement>(`[data-demo="${target}"]`);
      if (!i || !el || !scale) return;
      const ir = i.getBoundingClientRect();
      const er = el.getBoundingClientRect();
      const x = (er.left - ir.left + Math.min(er.width * 0.5, 90)) / scale;
      const y = (er.top - ir.top + er.height * 0.55) / scale;
      setCursor((c) => ({ ...c, x, y, visible: true }));
    };

    (async () => {
      await sleep(700);
      for (const step of scripts[scene].steps) {
        if (!alive) return;
        if (step.target) {
          if (pointAt(step.target)) await sleep(350);
          place(step.target);
          await sleep(750);
        }
        if (step.click && step.target) {
          const t = step.target;
          setCursor((c) => ({ ...c, click: c.click + 1 }));
          update((s) => ({ ...s, premido: t }));
          await sleep(180);
          update((s) => ({ ...s, premido: null }));
        }
        if (step.set) update((s) => ({ ...s, ...step.set }));
        if (step.type) {
          const { key, text, by = "char" } = step.type;
          const parts = by === "word" ? text.split(/(?<= )/) : [...text];
          let acc = "";
          for (const part of parts) {
            if (!alive) return;
            acc += part;
            const value = acc;
            update((s) => ({ ...s, [key]: value }));
            await sleep(by === "word" ? 55 : 130);
          }
        }
        await sleep(step.wait ?? 450);
      }
      if (!alive) return;
      setCursor((c) => ({ ...c, visible: false }));
      await sleep(900);
      if (!alive) return;
      setRound((n) => n + 1);
      goTo(index + 1);
    })();

    return () => {
      alive = false;
    };
    // `index` e `goTo` mudam com a cena; recomeça o guião quando a cena ou a escala mudam.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene, reduce, scale, round]);

  return (
    <div
      ref={outer}
      className={cn("relative w-full overflow-hidden bg-white", className)}
      style={{ height: scale ? designH * scale : undefined, aspectRatio: scale ? undefined : `${WIDE_W} / ${height.wide}` }}
    >
      {scale > 0 && (
        <div ref={inner} aria-hidden className="absolute top-0 left-0 origin-top-left select-none" style={{ width: designW, height: designH, transform: `scale(${scale})` }}>
          <DemoApp scene={scene} s={state} compact={compact} scrollRef={scroller} />
          {!reduce && <DemoCursor cursor={cursor} />}
        </div>
      )}
    </div>
  );
}

function DemoCursor({ cursor }: { cursor: Cursor }) {
  return (
    <div
      className="pointer-events-none absolute top-0 left-0 z-30 transition-[transform,opacity] duration-[750ms] ease-[cubic-bezier(0.65,0,0.35,1)]"
      style={{ transform: `translate(${cursor.x}px, ${cursor.y}px)`, opacity: cursor.visible ? 1 : 0 }}
    >
      <span key={cursor.click} className={cn("absolute -top-5 -left-5 block size-10 rounded-full bg-rent/30", cursor.click > 0 && "animate-[demo-click_0.55s_ease-out_forwards]")} style={{ opacity: 0 }} />
      <svg width="26" height="26" viewBox="0 0 24 24" className="drop-shadow-[0_3px_6px_rgb(0_0_0/0.35)]">
        <path d="M5 3l14 7.5-6.2 1.6L10 18.5z" fill="#0b0b0b" stroke="#fff" strokeWidth="1.6" strokeLinejoin="round" />
      </svg>
    </div>
  );
}
