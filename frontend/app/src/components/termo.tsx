"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { GLOSSARIO, type ChaveTermo } from "@/lib/glossario";

/** Só um «i» aberto de cada vez: ao abrir um, os outros fecham. */
const EVENTO_ABERTO = "reii:termo-aberto";

const MARGEM = 8; // px entre a explicação e a borda do ecrã
const LARGURA_MAX = 288; // 18rem
const DISTANCIA = 6; // px entre o «i» e a explicação

type Posicao = { top: number; left: number; largura: number; acima: boolean };

/**
 * O «i» ao lado de um termo técnico: mostra a explicação do glossário (`src/lib/glossario.ts`).
 * Abre ao passar o rato, ao focar com o teclado e ao tocar (no telemóvel não há rato).
 * Fecha com Esc, com um toque ou clique fora e ao sair do termo (rato ou foco).
 * A explicação usa `position: fixed` e fica sempre dentro do ecrã (também nas tabelas com deslocação horizontal).
 * Com `children`, mostra o termo seguido do «i». `rotulo`: o termo como está escrito ao lado, para o «O que é …?» do botão
 * (por omissão, o nome do glossário).
 */
export function Termo({ termo, rotulo, children }: { termo: ChaveTermo; rotulo?: string; children?: ReactNode }) {
  const { nome, texto } = GLOSSARIO[termo];
  return (
    <Dica nome={nome} texto={texto} rotulo={rotulo}>
      {children}
    </Dica>
  );
}

/**
 * O mesmo «i» do `Termo`, com um texto que não vem do glossário (ex.: o motivo de um indicador não se aplicar).
 * `aviso`: em vez do «i», um triângulo de aviso (ex.: dados insuficientes), com o texto completo ao abrir.
 */
export function Dica({ nome, texto, rotulo, aviso = false, etiqueta, children }: { nome: string; texto: string; rotulo?: string; aviso?: boolean; /** O nome do botão para leitores de ecrã, quando «O que é …?» não serve. */ etiqueta?: string; children?: ReactNode }) {
  const idDica = useId();
  const botao = useRef<HTMLButtonElement>(null);
  const caixa = useRef<HTMLSpanElement>(null);
  const [aberto, setAberto] = useState(false);
  const [fixado, setFixado] = useState(false); // aberto por clique ou toque: não fecha ao sair com o rato
  const [pos, setPos] = useState<Posicao | null>(null);
  const fechadoPorCima = useRef(false); // fechado (clique ou Esc) com o rato por cima: só volta a abrir depois de sair
  const saida = useRef<ReturnType<typeof setTimeout> | undefined>(undefined); // dá tempo ao rato de passar do «i» para a explicação

  const fechar = useCallback(() => {
    clearTimeout(saida.current);
    setAberto(false);
    setFixado(false);
    setPos(null);
  }, []);

  const abrir = useCallback(
    (fixar: boolean) => {
      setAberto(true);
      if (fixar) setFixado(true);
      window.dispatchEvent(new CustomEvent(EVENTO_ABERTO, { detail: idDica }));
    },
    [idDica],
  );

  const posicionar = useCallback(() => {
    const b = botao.current;
    if (!b) return;
    const r = b.getBoundingClientRect();
    const vw = document.documentElement.clientWidth;
    const vh = window.innerHeight;
    const largura = Math.min(LARGURA_MAX, vw - 2 * MARGEM);
    const centro = r.left + r.width / 2;
    const left = Math.min(Math.max(centro - largura / 2, MARGEM), vw - largura - MARGEM);
    const altura = caixa.current?.offsetHeight ?? 0;
    const acima = r.bottom + DISTANCIA + altura > vh - MARGEM && r.top - DISTANCIA - altura >= MARGEM;
    setPos({ left, largura, acima, top: acima ? r.top - DISTANCIA - altura : r.bottom + DISTANCIA });
  }, []);

  // Ao abrir, a caixa desenha-se escondida; aqui, antes de pintar, já tem altura e calcula-se onde fica.
  useLayoutEffect(() => {
    if (aberto) posicionar();
  }, [aberto, posicionar]);

  useEffect(() => {
    if (!aberto) return;
    const outroAbriu = (e: Event) => {
      if ((e as CustomEvent<string>).detail !== idDica) fechar();
    };
    const teclas = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (botao.current?.matches(":hover")) fechadoPorCima.current = true;
      fechar();
    };
    const toqueFora = (e: PointerEvent) => {
      const alvo = e.target as Node;
      if (!botao.current?.contains(alvo) && !caixa.current?.contains(alvo)) fechar();
    };
    window.addEventListener(EVENTO_ABERTO, outroAbriu);
    document.addEventListener("keydown", teclas);
    document.addEventListener("pointerdown", toqueFora);
    window.addEventListener("scroll", posicionar, true);
    window.addEventListener("resize", posicionar);
    return () => {
      window.removeEventListener(EVENTO_ABERTO, outroAbriu);
      document.removeEventListener("keydown", teclas);
      document.removeEventListener("pointerdown", toqueFora);
      window.removeEventListener("scroll", posicionar, true);
      window.removeEventListener("resize", posicionar);
    };
  }, [aberto, fechar, idDica, posicionar]);

  useEffect(() => () => clearTimeout(saida.current), []);

  const info = (
    <span
      className="relative inline-flex align-middle print:hidden"
      // O rato pode ir do «i» para a explicação (que está dentro deste span) sem a fechar.
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse") clearTimeout(saida.current);
      }}
      onPointerLeave={(e) => {
        if (e.pointerType !== "mouse") return;
        fechadoPorCima.current = false;
        clearTimeout(saida.current);
        saida.current = setTimeout(() => {
          if (!fixado && document.activeElement !== botao.current) fechar();
        }, 150);
      }}
    >
      <button
        ref={botao}
        type="button"
        aria-label={etiqueta ?? (aviso ? `Aviso: ${rotulo ?? nome}` : `O que é ${rotulo ?? nome}?`)}
        aria-expanded={aberto}
        aria-describedby={aberto ? idDica : undefined}
        onClick={() => {
          // 1.º clique ou toque: abre e fica aberto; outro: fecha. Se já estava aberto pelo rato ou pelo foco, só o fixa.
          if (!aberto) abrir(true);
          else if (!fixado) setFixado(true);
          else {
            if (botao.current?.matches(":hover")) fechadoPorCima.current = true;
            fechar();
          }
        }}
        onPointerEnter={(e) => {
          if (e.pointerType === "mouse" && !aberto && !fechadoPorCima.current) abrir(false);
        }}
        onPointerMove={(e) => {
          // se o rato já estava por cima antes de a página ficar pronta, abre ao mexer
          if (e.pointerType === "mouse" && !aberto && !fechadoPorCima.current) abrir(false);
        }}
        onFocus={() => {
          if (!aberto) abrir(false);
        }}
        onBlur={fechar}
        className={
          aviso
            ? "relative inline-flex h-4 w-4 shrink-0 items-center justify-center text-sell transition-colors after:absolute after:-inset-2 after:content-[''] hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sell/40 rounded"
            : "relative inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-ink-3/60 bg-background text-[10px] font-bold not-italic leading-none text-ink-2 transition-colors after:absolute after:-inset-2 after:content-[''] hover:border-rent hover:text-rent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rent/40 aria-expanded:border-rent aria-expanded:bg-rent aria-expanded:text-white"
        }
      >
        {aviso ? (
          <svg aria-hidden viewBox="0 0 24 24" width={16} height={16} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" />
            <path d="M12 9v4M12 17h.01" />
          </svg>
        ) : (
          <span aria-hidden>i</span>
        )}
      </button>
      {aberto ? (
        <span
          ref={caixa}
          id={idDica}
          role="tooltip"
          style={{ position: "fixed", top: pos?.top ?? 0, left: pos?.left ?? 0, width: pos?.largura ?? LARGURA_MAX, visibility: pos ? "visible" : "hidden" }}
          className="z-50 block whitespace-normal rounded-lg bg-ink px-3 py-2.5 text-left text-xs font-normal normal-case leading-relaxed tracking-normal text-white shadow-lg"
        >
          <span className="mb-0.5 block font-bold">{nome}</span>
          {texto}
        </span>
      ) : null}
    </span>
  );

  if (children === undefined) return info;
  // A última palavra e o «i» ficam juntos (whitespace-nowrap): o «i» nunca fica sozinho no início de uma linha.
  if (typeof children === "string") {
    const corte = children.lastIndexOf(" ");
    return (
      <span>
        {children.slice(0, corte + 1)}
        <span className="whitespace-nowrap">
          {children.slice(corte + 1)}
          {"\u00a0"}
          {info}
        </span>
      </span>
    );
  }
  return (
    <span>
      {children}
      {"\u00a0"}
      {info}
    </span>
  );
}
