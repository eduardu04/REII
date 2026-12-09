"use client";

import Link from "next/link";
import { useMemo } from "react";
import { AvisoInformativo } from "@/components/aviso-informativo";
import { CLASSE_BOTAO_PRIMARIO } from "@/components/campos";
import { FotoImovel } from "@/components/foto-imovel";
import { Icone, type NomeIcone } from "@/components/icone";
import { Termo } from "@/components/termo";
import { ChipVariacao, rotuloRendas } from "@/components/projecao";
import { formatarData, formatarEuros, formatarEurosMes, formatarNumero, formatarVariacao } from "@/lib/formato";
import { ganhoNoHorizonte, rendasNoHorizonte } from "@/lib/projecao";
import { rotuloEstado } from "@/lib/rotulos";
import type { Analise, Imovel } from "@/lib/tipos";
import { useDados } from "@/lib/use-api";
import type { Zona } from "@/lib/zona";

/** A análise mais recente de cada imóvel (por `criado_em`). */
function ultimaPorImovel(analises: Analise[]): Map<string, Analise> {
  const mapa = new Map<string, Analise>();
  for (const a of analises) {
    const atual = mapa.get(a.imovel_id);
    if (!atual || a.criado_em > atual.criado_em) mapa.set(a.imovel_id, a);
  }
  return mapa;
}

function Total({ rotulo, valor, nota, icone }: { rotulo: string; valor: string; nota?: string; icone: NomeIcone }) {
  return (
    <div className="card">
      <div className="flex items-start gap-4">
        <span className="tile">
          <Icone nome={icone} />
        </span>
        <div className="kpi grow">
          <span className="kpi-label">{rotulo}</span>
          <span className="n-m">{valor}</span>
          {nota ? <span className="t-cap muted">{nota}</span> : null}
        </div>
      </div>
    </div>
  );
}

function CartaoImovel({ imovel, zona, analise }: { imovel: Imovel; zona: Zona | undefined; analise: Analise | undefined }) {
  const p = analise?.pressupostos;
  const projecao = p ? ganhoNoHorizonte(p) : null;
  return (
    <li className="prop flex-wrap items-stretch">
      <FotoImovel tamanho="m" />
      <div className="flex min-w-[220px] flex-[1_1_220px] flex-col justify-center gap-2">
        <h2 className="t-h3">
          {imovel.tipologia}
          {zona ? ` · ${zona.nome}` : ""}
        </h2>
        {zona ? (
          <span className="meta">
            <Icone nome="pin" tamanho={16} />
            {zona.nome}, {zona.concelho}
          </span>
        ) : null}
        <span className="meta">
          <Icone nome="area" tamanho={16} />
          {formatarNumero(imovel.area_m2)} m² · {rotuloEstado(imovel.estado)}
        </span>
        <span className="meta">
          <Icone nome="cal" tamanho={16} />
          {analise ? `Última análise: ${formatarData(analise.criado_em)}` : "Ainda sem análise"}
        </span>
      </div>
      {analise && p && projecao ? (
        <div className="flex flex-[2_1_460px] flex-wrap gap-4">
          <div className="scen venda min-w-[220px] flex-[1_1_220px] !gap-1 !px-5 !py-4">
            <span className="badge venda self-start">Vender</span>
            <span className="t-sm txt mt-1">
              <Termo termo="valorizacao_anual" rotulo={`Valor daqui a ${p.horizonte_anos} anos`}>
                Valor daqui a {p.horizonte_anos} anos
              </Termo>
            </span>
            <span className="n-m">{formatarEuros(projecao.fim)}</span>
            <ChipVariacao ganho={projecao.ganho} fracao={projecao.fracao} />
          </div>
          <div className="scen arrendar min-w-[220px] flex-[1_1_220px] !gap-1 !px-5 !py-4">
            <span className="badge arrendar self-start">Arrendar</span>
            <span className="t-sm txt mt-1">
              <Termo termo="renda_mensal" rotulo="Renda estimada">
                Renda estimada
              </Termo>
            </span>
            <span className="n-m">{formatarEurosMes(p.renda_mensal)}</span>
            <span className="t-sm txt">
              {rotuloRendas(p)}: <b className="num">{formatarEuros(rendasNoHorizonte(p))}</b>
            </span>
          </div>
        </div>
      ) : (
        <p className="t-sm txt flex flex-[2_1_300px] items-center">Ainda não calculou vender ou arrendar para este imóvel.</p>
      )}
      <div className="flex items-center">
        {analise ? (
          <Link href={`/analises/${analise.id}`} className="btn btn-secondary sm" aria-label={`Ver análise de ${imovel.tipologia}${zona ? ` · ${zona.nome}` : ""}`}>
            Ver análise
            <Icone nome="right" tamanho={16} />
          </Link>
        ) : (
          <Link href={`/imoveis/${imovel.id}/pressupostos`} className="btn btn-primary sm">
            Continuar a análise
            <Icone nome="right" tamanho={16} />
          </Link>
        )}
      </div>
    </li>
  );
}

/** «Os meus imóveis»: totais (só contagens e saldo) e um cartão por imóvel com a última análise. */
export function OsMeusImoveis() {
  const imoveis = useDados<Imovel[]>("/api/imoveis");
  const analises = useDados<Analise[]>("/api/analises");
  const zonas = useDados<Zona[]>("/api/zonas");
  const ultimas = useMemo(() => ultimaPorImovel(analises.dados ?? []), [analises.dados]);
  const lista = useMemo(() => [...(imoveis.dados ?? [])].sort((a, b) => b.criado_em.localeCompare(a.criado_em)), [imoveis.dados]);

  const analisadas = [...ultimas.values()];
  const potencial = analisadas.reduce((soma, a) => soma + ganhoNoHorizonte(a.pressupostos).ganho, 0);
  const horizontes = new Set(analisadas.map((a) => a.pressupostos.horizonte_anos));
  const horizonte = horizontes.size === 1 ? ` (${[...horizontes][0]} anos)` : " (no horizonte de cada análise)";

  const erro = imoveis.erro ?? analises.erro;
  const aCarregar = imoveis.aCarregar || analises.aCarregar;

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="t-h1">Os meus imóveis</h1>
          <p className="txt mt-2">Acompanhe, analise e compare as opções de venda ou arrendamento.</p>
        </div>
        <Link href="/analise/nova" className={CLASSE_BOTAO_PRIMARIO}>
          <Icone nome="plus" />
          Nova análise
        </Link>
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-3">
        <Total icone="home" rotulo="Imóveis analisados" valor={analises.dados ? formatarNumero(ultimas.size) : "…"} nota={imoveis.dados ? `De ${formatarNumero(imoveis.dados.length)} imóveis registados` : undefined} />
        <Total
          icone="up"
          rotulo={`Potencial de valorização${horizonte}`}
          valor={analises.dados ? (analisadas.length ? formatarVariacao(potencial, null) : "—") : "…"}
          nota={analisadas.length ? `Soma ${analisadas.length === 1 ? "do imóvel analisado" : `dos ${analisadas.length} imóveis analisados`}, cenário central` : undefined}
        />
        <Total icone="layers" rotulo="Análises guardadas" valor={analises.dados ? formatarNumero(analises.dados.length) : "…"} />
      </div>

      <div className="mt-6">
        {erro ? (
          <div role="alert" className="rounded-xl border border-sell/30 bg-sell-soft p-5 text-sm">
            <p className="font-semibold text-sell">{erro.message}</p>
            <button
              type="button"
              onClick={() => {
                imoveis.recarregar();
                analises.recarregar();
              }}
              className="mt-2 font-semibold underline"
            >
              Tentar de novo
            </button>
          </div>
        ) : aCarregar ? (
          <div aria-hidden className="h-32 animate-pulse rounded-xl border border-line bg-surface" />
        ) : lista.length === 0 ? (
          <section className="card text-center">
            <h2 className="t-h3">Ainda não tem imóveis</h2>
            <p className="mt-2 text-sm text-ink-2">Comece por descrever um imóvel para ver se compensa vender ou arrendar.</p>
            <Link href="/analise/nova" className={`${CLASSE_BOTAO_PRIMARIO} mt-5`}>
              <Icone nome="plus" />
              Nova análise
            </Link>
          </section>
        ) : (
          <>
            <ul className="m-0 flex list-none flex-col gap-4 p-0">
              {lista.map((i) => (
                <CartaoImovel key={i.id} imovel={i} zona={zonas.dados?.find((z) => z.id === i.zona_id)} analise={ultimas.get(i.id)} />
              ))}
            </ul>
            {ultimas.size > 0 ? <AvisoInformativo className="mt-6" /> : null}
          </>
        )}
      </div>
    </div>
  );
}
