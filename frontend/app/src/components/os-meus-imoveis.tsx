"use client";

import Link from "next/link";
import { useMemo } from "react";
import { AvisoInformativo } from "@/components/aviso-informativo";
import { CLASSE_BOTAO_PRIMARIO, CLASSE_BOTAO_SECUNDARIO } from "@/components/campos";
import { Termo } from "@/components/termo";
import { formatarData, formatarEuros, formatarEurosMes, formatarNumero } from "@/lib/formato";
import { rotuloEstado } from "@/lib/rotulos";
import { useSaldo } from "@/lib/saldo";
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

function Total({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <div className="rounded-xl border border-line bg-background p-5">
      <p className="text-sm text-ink-2">{rotulo}</p>
      <p className="mt-1 text-3xl font-extrabold tracking-tight">{valor}</p>
    </div>
  );
}

function CartaoImovel({ imovel, zona, analise }: { imovel: Imovel; zona: Zona | undefined; analise: Analise | undefined }) {
  const anos = analise?.pressupostos.horizonte_anos;
  return (
    <li className="rounded-xl border border-line bg-background p-5">
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)_auto] lg:items-center">
        <div>
          <h2 className="text-lg font-bold">
            {imovel.tipologia}
            {zona ? ` · ${zona.nome}` : ""}
          </h2>
          <ul className="mt-2 space-y-1 text-sm text-ink-2">
            <li>{formatarNumero(imovel.area_m2)} m²</li>
            <li>{rotuloEstado(imovel.estado)}</li>
            {analise ? <li>Última análise: {formatarData(analise.criado_em)}</li> : <li>Ainda sem análise</li>}
          </ul>
        </div>
        {analise ? (
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-sell/20 bg-sell-soft p-4">
              <p className="text-xs font-bold text-sell">Vender</p>
              <p className="mt-2 text-xs text-ink-2">
                <Termo termo="valor_liquido">Valor líquido hoje</Termo>
              </p>
              <p className="text-xl font-extrabold">{formatarEuros(analise.resultado.vender.valor_liquido)}</p>
            </div>
            <div className="rounded-xl border border-rent/20 bg-rent-soft p-4">
              <p className="text-xs font-bold text-rent">Arrendar</p>
              <p className="mt-2 text-xs text-ink-2">Renda considerada</p>
              <p className="text-xl font-extrabold">{formatarEurosMes(analise.pressupostos.renda_mensal)}</p>
              <p className="mt-1 text-xs text-ink-2">
                <Termo termo="val">VAL a {anos} anos:</Termo> <span className="font-bold text-ink">{formatarEuros(analise.resultado.arrendar.val)}</span>
              </p>
            </div>
          </div>
        ) : (
          <p className="text-sm text-ink-2">Ainda não calculou vender ou arrendar para este imóvel.</p>
        )}
        {analise ? (
          <Link href={`/analises/${analise.id}`} className={CLASSE_BOTAO_SECUNDARIO} aria-label={`Ver análise de ${imovel.tipologia}${zona ? ` · ${zona.nome}` : ""}`}>
            Ver análise →
          </Link>
        ) : (
          <Link href={`/imoveis/${imovel.id}/pressupostos`} className={CLASSE_BOTAO_PRIMARIO}>
            Continuar a análise →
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
  const { creditos } = useSaldo();
  const ultimas = useMemo(() => ultimaPorImovel(analises.dados ?? []), [analises.dados]);
  const lista = useMemo(() => [...(imoveis.dados ?? [])].sort((a, b) => b.criado_em.localeCompare(a.criado_em)), [imoveis.dados]);

  const erro = imoveis.erro ?? analises.erro;
  const aCarregar = imoveis.aCarregar || analises.aCarregar;

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Os meus imóveis</h1>
          <p className="mt-2 text-sm text-ink-2">Acompanhe, analise e compare as opções de venda ou arrendamento.</p>
        </div>
        <Link href="/analise/nova" className={CLASSE_BOTAO_PRIMARIO}>
          + Nova análise
        </Link>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <Total rotulo="Imóveis" valor={imoveis.dados ? formatarNumero(imoveis.dados.length) : "…"} />
        <Total rotulo="Análises" valor={analises.dados ? formatarNumero(analises.dados.length) : "…"} />
        <Total rotulo="Créditos" valor={creditos ? formatarNumero(creditos.saldo) : "…"} />
      </div>

      <div className="mt-8">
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
          <section className="rounded-xl border border-line bg-surface p-8 text-center">
            <h2 className="text-lg font-bold">Ainda não tem imóveis</h2>
            <p className="mt-2 text-sm text-ink-2">Comece por descrever um imóvel para ver se compensa vender ou arrendar.</p>
            <Link href="/analise/nova" className={`${CLASSE_BOTAO_PRIMARIO} mt-5`}>
              + Nova análise
            </Link>
          </section>
        ) : (
          <>
            <ul className="space-y-4">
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
