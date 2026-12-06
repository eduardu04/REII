"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { CLASSE_BOTAO_PRIMARIO } from "@/components/campos";
import { usePerfil } from "@/lib/perfil";
import type { Perfil } from "@/lib/tipos";
import { useApi } from "@/lib/use-api";

interface Opcao {
  texto: string;
  detalhe?: string;
}

const SITUACOES: Opcao[] = [{ texto: "Herdei uma casa" }, { texto: "Segunda habitação" }, { texto: "Imóvel vazio" }, { texto: "Sou investidor" }];

const PRIORIDADES: Opcao[] = [
  { texto: "Dinheiro agora", detalhe: "Receber um valor de uma vez" },
  { texto: "Rendimento mensal", detalhe: "Ter uma renda regular" },
  { texto: "Ainda não sei", detalhe: "Ver as duas opções primeiro" },
];

function Selo({ ativo }: { ativo: boolean }) {
  return (
    <span aria-hidden className={`flex size-5 shrink-0 items-center justify-center rounded-full border ${ativo ? "border-rent bg-rent text-white" : "border-line"}`}>
      {ativo ? (
        <svg viewBox="0 0 12 12" className="size-3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M2.5 6.5l2.5 2.5 4.5-5" />
        </svg>
      ) : null}
    </span>
  );
}

function Pergunta({ id, titulo, ajuda, opcoes, valor, aoEscolher, colunas }: { id: string; titulo: string; ajuda?: string; opcoes: Opcao[]; valor: string | null; aoEscolher: (v: string) => void; colunas: string }) {
  return (
    <fieldset>
      <legend id={`${id}-titulo`} className="text-2xl font-extrabold tracking-tight">
        {titulo}
      </legend>
      {ajuda ? <p className="mt-2 text-xs text-ink-2">{ajuda}</p> : null}
      <div role="radiogroup" aria-labelledby={`${id}-titulo`} className={`mt-4 grid gap-3 ${colunas}`}>
        {opcoes.map((o) => {
          const ativo = valor === o.texto;
          return (
            <button
              key={o.texto}
              type="button"
              role="radio"
              aria-checked={ativo}
              onClick={() => aoEscolher(o.texto)}
              className={`flex items-start justify-between gap-3 rounded-xl border bg-background p-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rent ${
                ativo ? "border-rent bg-rent-soft" : "border-line hover:border-ink-3"
              }`}
            >
              <span>
                <span className="block text-sm font-bold text-ink">{o.texto}</span>
                {o.detalhe ? <span className="mt-1.5 block text-xs text-ink-2">{o.detalhe}</span> : null}
              </span>
              <Selo ativo={ativo} />
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

function Lateral(): ReactNode {
  return (
    <aside className="flex flex-col gap-6 bg-rent px-6 py-8 text-white md:min-h-screen md:w-[26rem] md:shrink-0 md:justify-between md:px-10 md:py-12">
      <Image src="/brand/reii-logo.svg" alt="REII" width={96} height={31} priority className="h-8 w-auto brightness-0 invert" />
      <div className="hidden md:block">
        <h2 className="text-3xl font-extrabold leading-tight tracking-tight">Decisões imobiliárias com dados.</h2>
        <p className="mt-4 text-sm text-white/80">Analise, compare e perceba se compensa vender ou arrendar o seu imóvel.</p>
        <ul className="mt-6 space-y-2 text-sm text-white/90">
          {["Estimativas com fonte e data", "Venda e arrendamento lado a lado", "A decisão é sempre sua"].map((t) => (
            <li key={t} className="flex items-center gap-2">
              <Selo ativo />
              {t}
            </li>
          ))}
        </ul>
      </div>
      <span aria-hidden className="hidden md:block" />
    </aside>
  );
}

/** Onboarding: as duas perguntas, guardadas em `PUT /api/perfil`, e depois a primeira análise. */
export function Onboarding() {
  const router = useRouter();
  const chamar = useApi();
  const { perfil, aoGuardar, dispensar } = usePerfil();
  const [escolhaSituacao, setSituacao] = useState<string | null>(null);
  const [escolhaPrioridade, setPrioridade] = useState<string | null>(null);
  const [aEnviar, setAEnviar] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  // O que já estava guardado serve de ponto de partida (ao voltar de «Conta»).
  const situacao = escolhaSituacao ?? perfil?.situacao ?? null;
  const prioridade = escolhaPrioridade ?? perfil?.prioridade ?? null;

  async function continuar() {
    if (aEnviar || (situacao === null && prioridade === null)) return;
    setAEnviar(true);
    setErro(null);
    try {
      const guardado = await chamar<Perfil>("/api/perfil", { metodo: "PUT", corpo: { situacao, prioridade } satisfies Perfil });
      aoGuardar(guardado);
      router.push("/analise/nova");
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível guardar as respostas.");
      setAEnviar(false);
    }
  }

  return (
    <div className="flex min-h-full flex-col md:min-h-screen md:flex-row">
      <Lateral />
      <div className="flex flex-1 flex-col justify-center bg-surface px-5 py-10 md:px-14">
        <div className="mx-auto w-full max-w-3xl space-y-10">
          <p className="text-right text-xs font-semibold text-ink-3">A seguir: o seu imóvel</p>
          <Pergunta id="situacao" titulo="Qual é a sua situação?" opcoes={SITUACOES} valor={situacao} aoEscolher={setSituacao} colunas="sm:grid-cols-2" />
          <Pergunta
            id="prioridade"
            titulo="O que mais pesa na sua decisão?"
            ajuda="Não há resposta certa. Usamos isto só para mostrar primeiro a informação que mais lhe interessa."
            opcoes={PRIORIDADES}
            valor={prioridade}
            aoEscolher={setPrioridade}
            colunas="sm:grid-cols-3"
          />
          {erro ? (
            <p role="alert" className="rounded-lg border border-sell/30 bg-sell-soft px-4 py-3 text-sm text-sell">
              {erro}
            </p>
          ) : null}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <Link href="/analise/nova" onClick={dispensar} className="text-sm font-semibold text-rent underline-offset-4 hover:underline">
              Saltar por agora
            </Link>
            <button type="button" onClick={continuar} disabled={aEnviar || (situacao === null && prioridade === null)} className={CLASSE_BOTAO_PRIMARIO}>
              {aEnviar ? "A guardar…" : "Continuar →"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
