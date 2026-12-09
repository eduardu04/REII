"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { CLASSE_BOTAO_PRIMARIO } from "@/components/campos";
import { Icone, type NomeIcone } from "@/components/icone";
import { usePerfil } from "@/lib/perfil";
import type { Perfil } from "@/lib/tipos";
import { useApi } from "@/lib/use-api";

interface Opcao {
  texto: string;
  detalhe?: string;
  icone: NomeIcone;
}

const SITUACOES: Opcao[] = [
  { texto: "Herdei uma casa", icone: "home" },
  { texto: "Segunda habitação", icone: "building" },
  { texto: "Imóvel vazio", icone: "key" },
  { texto: "Sou investidor", icone: "chart" },
];

const PRIORIDADES: Opcao[] = [
  { texto: "Dinheiro agora", detalhe: "Receber um valor de uma vez", icone: "coins" },
  { texto: "Rendimento mensal", detalhe: "Ter uma renda regular", icone: "cal" },
  { texto: "Ainda não sei", detalhe: "Ver as duas opções primeiro", icone: "compass" },
];

function Pergunta({ id, titulo, ajuda, opcoes, valor, aoEscolher, colunas, vertical = false }: { id: string; titulo: string; ajuda?: string; opcoes: Opcao[]; valor: string | null; aoEscolher: (v: string) => void; colunas: string; vertical?: boolean }) {
  return (
    <fieldset className="flex flex-col gap-4 border-0 p-0">
      <legend id={`${id}-titulo`} className="t-h1 mb-2 p-0">
        {titulo}
      </legend>
      {ajuda ? <p className="t-sm muted -mt-1">{ajuda}</p> : null}
      <div role="radiogroup" aria-labelledby={`${id}-titulo`} className={`grid gap-4 ${colunas}`}>
        {opcoes.map((o) => {
          const ativo = valor === o.texto;
          const tile = (
            <span className="tile">
              <Icone nome={o.icone} tamanho={24} />
            </span>
          );
          const tick = (
            <span aria-hidden className="tick">
              {ativo ? <Icone nome="check" tamanho={16} /> : null}
            </span>
          );
          return (
            <button
              key={o.texto}
              type="button"
              role="radio"
              aria-checked={ativo}
              onClick={() => aoEscolher(o.texto)}
              className={`choice ${ativo ? "is-on" : ""} ${vertical ? "min-h-32 flex-col !items-start" : ""}`}
            >
              {vertical ? (
                <span className="flex w-full items-center justify-between">
                  {tile}
                  {tick}
                </span>
              ) : (
                tile
              )}
              <span className="flex flex-col gap-1">
                <span>{o.texto}</span>
                {o.detalhe ? <span className="t-sm muted font-normal">{o.detalhe}</span> : null}
              </span>
              {vertical ? null : tick}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

const VISTOS = ["Estimativas com fonte e data", "Venda e arrendamento lado a lado", "A decisão é sempre sua"];

/** O painel verde com a fachada, como no 01 do artefacto. */
function Lateral(): ReactNode {
  return (
    <section aria-label="Apresentação" className="relative isolate flex min-h-52 shrink-0 overflow-hidden bg-rent text-white md:min-h-screen md:w-5/12 lg:w-1/3">
      <Image src="/imagens/fachada-onboarding.jpg" alt="Fachada de um prédio antigo com azulejo e varandas" fill priority sizes="(max-width: 768px) 100vw, 50vw" className="-z-20 object-cover object-bottom" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-b from-[rgba(10,56,51,0.55)] via-[rgba(10,56,51,0.15)] to-transparent" />
      <div className="relative flex flex-col gap-6 px-6 py-8 md:px-14 md:py-12">
        <Image src="/imagens/logo-branco.png" alt="REII" width={96} height={32} priority className="h-8 w-auto self-start" />
        <div className="hidden flex-col gap-6 md:flex">
          <h2 className="t-display mt-16 max-w-sm">Decisões imobiliárias com dados.</h2>
          <p className="max-w-sm text-base text-[#d6e6e2]">Analise, compare e perceba se compensa vender ou arrendar o seu imóvel.</p>
          <ul className="t-sm m-0 mt-2 flex list-none flex-col gap-3 p-0 text-[#e9f2ef]">
            {VISTOS.map((t) => (
              <li key={t} className="flex items-center gap-2">
                <Icone nome="checkc" tamanho={16} />
                {t}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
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
    <div className="flex min-h-full flex-col bg-page md:min-h-screen md:flex-row">
      <Lateral />
      <main className="flex min-w-0 flex-1 justify-center bg-page">
        <div className="flex w-full max-w-[840px] flex-col gap-8 px-5 py-10 md:px-12 md:py-16">
          <div className="flex flex-col gap-2">
            <div className="t-sm flex flex-wrap items-center justify-between gap-x-4">
              <span className="font-semibold">Passo 1 de 2</span>
              <span className="muted">A seguir: o seu imóvel</span>
            </div>
            <div className="progress" role="progressbar" aria-valuenow={1} aria-valuemin={0} aria-valuemax={2} aria-label="Progresso do onboarding">
              <span style={{ width: "50%" }} />
            </div>
          </div>
          <Pergunta id="situacao" titulo="Qual é a sua situação?" opcoes={SITUACOES} valor={situacao} aoEscolher={setSituacao} colunas="sm:grid-cols-2" />
          <Pergunta
            id="prioridade"
            titulo="O que mais pesa na sua decisão?"
            ajuda="Não há resposta certa. As suas respostas ficam guardadas na sua conta e pode mudá-las em Conta."
            opcoes={PRIORIDADES}
            valor={prioridade}
            aoEscolher={setPrioridade}
            colunas="sm:grid-cols-3"
            vertical
          />
          {erro ? (
            <p role="alert" className="rounded-lg border border-sell/30 bg-sell-soft px-4 py-3 text-sm text-sell">
              {erro}
            </p>
          ) : null}
          <div className="actions mt-2">
            <Link href="/analise/nova" onClick={dispensar} className="btn btn-text">
              Saltar por agora
            </Link>
            <button type="button" onClick={continuar} disabled={aEnviar || (situacao === null && prioridade === null)} className={CLASSE_BOTAO_PRIMARIO}>
              {aEnviar ? "A guardar…" : "Continuar"}
              {aEnviar ? null : <Icone nome="right" />}
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
