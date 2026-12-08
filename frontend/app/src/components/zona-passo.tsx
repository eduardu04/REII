"use client";

import Link from "next/link";
import { AvisoInformativo } from "./aviso-informativo";
import { CLASSE_BOTAO_SECUNDARIO } from "./campos";
import { ComAnalise } from "./com-analise";
import { Fonte } from "./fonte";
import { GraficoSerie } from "./grafico-serie";
import { Termo } from "./termo";
import { ResumoImovel } from "./resumo-imovel";
import { SeparadoresDetalhes } from "./separadores-detalhes";
import { formatarData, formatarEurosM2, formatarPercentagem, formatarRendaM2 } from "@/lib/formato";
import type { Imovel } from "@/lib/tipos";
import { useDados } from "@/lib/use-api";
import { fonteDaSerie, type ZonaComEstimativa } from "@/lib/zona";

function Indicador({ titulo, children }: { titulo: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-line bg-background p-5">
      <h2 className="text-sm font-bold text-ink-2">{titulo}</h2>
      {children}
    </section>
  );
}

function DadosDaZona({ imovel }: { imovel: Imovel }) {
  const zona = useDados<ZonaComEstimativa>(`/api/zonas/${imovel.zona_id}`);
  if (zona.erro) {
    return (
      <p role="alert" className="rounded-lg border border-sell/30 bg-sell-soft px-4 py-3 text-sm text-sell">
        {zona.erro.message}{" "}
        <button type="button" onClick={zona.recarregar} className="font-semibold underline">
          Tentar de novo
        </button>
      </p>
    );
  }
  if (!zona.dados) return <div aria-hidden className="h-64 animate-pulse rounded-xl border border-line bg-surface" />;
  const { zona: freguesia, estimativa: est } = zona.dados;
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-bold">{freguesia.nome}</h2>
        <p className="text-sm text-ink-2">{freguesia.concelho}</p>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        <Indicador titulo={<Termo termo="eur_m2" rotulo="Preço de venda na freguesia">Preço de venda na freguesia</Termo>}>
          <p className="mt-3 text-2xl font-extrabold tracking-tight">{est.venda_eur_m2 === null ? "Sem dados" : formatarEurosM2(est.venda_eur_m2)}</p>
          <Fonte fonte={est.fonte_venda} className="mt-3" />
        </Indicador>
        <Indicador titulo={<Termo termo="eur_m2" rotulo="Renda na freguesia">Renda na freguesia</Termo>}>
          <p className="mt-3 text-2xl font-extrabold tracking-tight">{est.renda_eur_m2 === null ? "Sem dados" : formatarRendaM2(est.renda_eur_m2)}</p>
          <Fonte fonte={est.fonte_renda} className="mt-3" />
        </Indicador>
        <Indicador titulo={<Termo termo="valorizacao_zona">Valorização anual média</Termo>}>
          <p className="mt-3 text-2xl font-extrabold tracking-tight">{est.valorizacao_anual === null ? "Sem dados" : formatarPercentagem(est.valorizacao_anual)}</p>
          <p className="mt-3 text-xs text-ink-3">Calculada a partir da série de preços de venda do INE, em baixo.</p>
        </Indicador>
      </div>

      <section className="rounded-xl border border-line bg-background p-5">
        <h2 className="text-base font-bold">Evolução do preço de venda na freguesia</h2>
        {est.serie_venda.length > 0 ? (
          <>
            <p className="mb-3 mt-1 text-xs text-ink-3">
              <Termo termo="serie_ine">Euros por metro quadrado, por período (série do INE).</Termo>
            </p>
            <GraficoSerie pontos={est.serie_venda} descricao="Gráfico da evolução do preço de venda por metro quadrado na freguesia" />
            <Fonte fonte={fonteDaSerie(est)} className="mt-3" />
          </>
        ) : (
          <p className="mt-2 text-sm text-ink-2">Sem série de preços disponível para esta freguesia.</p>
        )}
      </section>
    </div>
  );
}

/** Detalhes · Zona e valorização: a freguesia do imóvel (INE e contributos) e a série de preços. Sem serviços nem projetos da Câmara: não têm fonte. */
export function ZonaPasso() {
  return (
    <ComAnalise>
      {(analise, imovel, erroImovel) => (
        <div>
          <p className="text-xs font-semibold text-ink-3">Detalhes da análise</p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight">Zona e valorização</h1>
          <p className="mb-6 mt-2 text-sm text-ink-2">Os preços da freguesia e como têm evoluído. Analisado em {formatarData(analise.criado_em)}.</p>
          {erroImovel ?? <ResumoImovel imovel={imovel} />}
          <SeparadoresDetalhes analiseId={analise.id} atual="zona" />
          <div className="space-y-6">
            {imovel ? <DadosDaZona imovel={imovel} /> : erroImovel ? null : <div aria-hidden className="h-64 animate-pulse rounded-xl border border-line bg-surface" />}
            <AvisoInformativo />
            <Link href={`/analises/${analise.id}/detalhes`} className={CLASSE_BOTAO_SECUNDARIO}>
              ← Visão detalhada
            </Link>
          </div>
        </div>
      )}
    </ComAnalise>
  );
}
