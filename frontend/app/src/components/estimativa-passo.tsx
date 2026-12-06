"use client";

import Link from "next/link";
import { useParams, usePathname, useRouter } from "next/navigation";
import { useRef, useState, type ReactNode } from "react";
import { AvisoInformativo } from "@/components/aviso-informativo";
import { CLASSE_BOTAO_PRIMARIO, CLASSE_BOTAO_SECUNDARIO } from "@/components/campos";
import { Fonte } from "@/components/fonte";
import { GraficoSerie } from "@/components/grafico-serie";
import { Passos } from "@/components/passos";
import { ResumoImovel } from "@/components/resumo-imovel";
import { SemDadosDeMercado } from "@/components/sem-dados";
import { CreditosInsuficientes, ErroApi } from "@/lib/api";
import { formatarEuros, formatarEurosCentimos, formatarEurosM2, formatarEurosMes, formatarPercentagem } from "@/lib/formato";
import { usePressupostosGuardados } from "@/lib/pressupostos-guardados";
import { useSaldo } from "@/lib/saldo";
import { CUSTO_ANALISE, type Analise, type Creditos, type Estimativa, type Imovel, type Intervalo, type Pressupostos } from "@/lib/tipos";
import { useApi, useDados } from "@/lib/use-api";

export const TEXTO_DADOS_INSUFICIENTES = "Dados insuficientes: menos de 5 contributos nesta freguesia; mostramos a referência do INE";

function CartaoValor({ cor, titulo, rotulo, intervalo, medida, porM2, insuficiente, comparaveis, vazio }: {
  cor: "sell" | "rent";
  titulo: string;
  rotulo: string;
  intervalo: Intervalo | null;
  medida: (v: number) => string;
  porM2: (v: number) => string;
  insuficiente: boolean;
  comparaveis: number;
  vazio: string;
}) {
  const estilo = cor === "sell" ? "border-sell/20 bg-sell-soft text-sell" : "border-rent/20 bg-rent-soft text-rent";
  return (
    <section className={`rounded-xl border p-5 ${estilo}`}>
      <h2 className="text-sm font-bold">{titulo}</h2>
      {intervalo ? (
        <>
          <p className="mt-4 text-xs text-ink-2">{rotulo}</p>
          <p className="mt-1 text-2xl font-extrabold tracking-tight">{medida(intervalo.mediana)}</p>
          <p className="mt-2 text-sm text-ink-2">
            Entre {medida(intervalo.minimo)} e {medida(intervalo.maximo)}
          </p>
          <p className="mt-1 text-sm text-ink-2">{porM2(intervalo.eur_m2)}</p>
          <p className="mt-4 rounded-lg bg-background/70 px-3 py-2 text-xs text-ink-2">
            {insuficiente ? TEXTO_DADOS_INSUFICIENTES : `Com base em ${comparaveis} contributos da freguesia.`}
          </p>
        </>
      ) : (
        <p className="mt-4 text-sm text-ink-2">{vazio}</p>
      )}
    </section>
  );
}

function Linha({ rotulo, valor }: { rotulo: string; valor: ReactNode }) {
  return (
    <li className="flex items-baseline justify-between gap-4 border-b border-line py-2 last:border-0">
      <span className="text-sm text-ink-2">{rotulo}</span>
      <span className="text-sm font-bold text-ink">{valor}</span>
    </li>
  );
}

/** Passo ③: estimativa de mercado (grátis) e o botão «Calcular análise». */
export function EstimativaPasso() {
  const { id } = useParams<{ id: string }>();
  const pathname = usePathname();
  const router = useRouter();
  const chamar = useApi();
  const { recarregarSaldo } = useSaldo();
  const imovel = useDados<Imovel>(`/api/imoveis/${id}`);
  const estimativa = useDados<Estimativa>(`/api/imoveis/${id}/estimativa`);
  const guardados = usePressupostosGuardados(id); // undefined até ler o sessionStorage (depois de montar)
  const daApi = useDados<Pressupostos>(guardados === null ? `/api/imoveis/${id}/pressupostos` : null);
  const pressupostos = guardados ?? daApi.dados;

  const [aCalcular, setACalcular] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const emCurso = useRef(false); // trava o duplo clique antes de o estado chegar a atualizar

  async function calcular() {
    if (emCurso.current) return;
    emCurso.current = true;
    setACalcular(true);
    setErro(null);
    let antes: { saldo: number; ids: Set<string> } | null = null;
    try {
      const p = pressupostos ?? (await chamar<Pressupostos>(`/api/imoveis/${id}/pressupostos`));
      // o que havia antes do POST, para o reconhecer se a resposta se perder (m6)
      const [creditos, existentes] = await Promise.all([chamar<Creditos>("/api/creditos"), chamar<Analise[]>(`/api/analises?imovel_id=${id}`)]);
      antes = { saldo: creditos.saldo, ids: new Set(existentes.map((a) => a.id)) };
      const nova = await chamar<Analise>("/api/analises", { metodo: "POST", corpo: { imovel_id: id, pressupostos: p } });
      recarregarSaldo(); // a barra lateral persiste: o débito de 19 créditos tem de aparecer
      router.push(`/analises/${nova.id}`);
    } catch (e) {
      if (e instanceof CreditosInsuficientes) {
        router.push(`/creditos?voltar=${encodeURIComponent(pathname)}`);
        return;
      }
      const anterior = antes;
      if (e instanceof ErroApi && (e.status === 0 || e.status >= 500) && anterior) {
        // o débito pode já ter acontecido: ver se a análise apareceu antes de pedir para clicar outra vez
        try {
          const [creditos, agora] = await Promise.all([chamar<Creditos>("/api/creditos"), chamar<Analise[]>(`/api/analises?imovel_id=${id}`)]);
          const nova = agora.find((a) => !anterior.ids.has(a.id));
          if (nova) {
            recarregarSaldo();
            router.push(`/analises/${nova.id}`);
            return;
          }
          if (creditos.saldo === anterior.saldo) {
            setErro(`${e.message} Verificámos: não foi criada nenhuma análise e não gastou créditos.`);
          } else {
            setErro(`${e.message} O seu saldo mudou: confirme em «Análises» antes de calcular de novo.`);
          }
        } catch {
          setErro(`${e.message} Antes de tentar de novo, confirme em «Análises» se a análise foi criada.`);
        }
      } else {
        setErro(e instanceof Error ? e.message : "Não foi possível calcular a análise.");
      }
      emCurso.current = false;
      setACalcular(false);
    }
  }

  const est = estimativa.dados;
  const erroPagina = estimativa.erro ?? imovel.erro ?? daApi.erro;
  const semDados = daApi.erro instanceof ErroApi && daApi.erro.status === 409;

  return (
    <div>
      <Passos atual={3} hrefs={[undefined, `/imoveis/${id}/pressupostos`]} />
      <p className="text-xs font-semibold text-ink-3">Passo 3 de 4</p>
      <h1 className="mt-1 text-2xl font-extrabold tracking-tight">Estimativa de mercado</h1>
      <p className="mb-6 mt-2 text-sm text-ink-2">Com base nos dados da freguesia, esta é a estimativa para o seu imóvel. Ver a estimativa não gasta créditos.</p>
      <ResumoImovel imovel={imovel.dados} />

      {semDados ? (
        <SemDadosDeMercado mensagem={(daApi.erro as ErroApi).message} />
      ) : erroPagina ? (
        <p role="alert" className="rounded-lg border border-sell/30 bg-sell-soft px-4 py-3 text-sm text-sell">
          {erroPagina.message}{" "}
          <button type="button" onClick={() => { estimativa.recarregar(); imovel.recarregar(); daApi.recarregar(); }} className="font-semibold underline">
            Tentar de novo
          </button>
        </p>
      ) : !est ? (
        <div aria-hidden className="h-64 animate-pulse rounded-xl border border-line bg-surface" />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1fr_18rem]">
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <CartaoValor
                cor="sell"
                titulo="Venda"
                rotulo="Valor estimado hoje"
                intervalo={est.venda}
                medida={formatarEuros}
                porM2={formatarEurosM2}
                insuficiente={est.dados_insuficientes_venda}
                comparaveis={est.comparaveis_venda}
                vazio="Sem estimativa de venda para esta freguesia."
              />
              <CartaoValor
                cor="rent"
                titulo="Arrendamento"
                rotulo="Renda mensal estimada"
                intervalo={est.renda}
                medida={formatarEurosMes}
                porM2={(v) => `${formatarEurosCentimos(v)}/m² por mês`}
                insuficiente={est.dados_insuficientes_renda}
                comparaveis={est.comparaveis_renda}
                vazio="Sem estimativa de renda para esta freguesia."
              />
            </div>

            {est.serie_venda.length > 0 ? (
              <section className="rounded-xl border border-line bg-background p-5">
                <h2 className="text-base font-bold">Evolução do preço de venda na freguesia</h2>
                <p className="mb-3 mt-1 text-xs text-ink-3">Euros por metro quadrado, por período.</p>
                <GraficoSerie pontos={est.serie_venda} descricao="Gráfico da evolução do preço de venda por metro quadrado na freguesia" />
                <Fonte fonte={est.fonte_venda} className="mt-3" />
              </section>
            ) : null}

            <AvisoInformativo />

            {erro ? (
              <p role="alert" className="rounded-lg border border-sell/30 bg-sell-soft px-4 py-3 text-sm text-sell">
                {erro}
              </p>
            ) : null}
            <div className="flex flex-wrap items-center gap-3">
              <Link href={`/imoveis/${id}/pressupostos`} className={CLASSE_BOTAO_SECUNDARIO}>
                ← Anterior
              </Link>
              <button type="button" onClick={calcular} disabled={aCalcular || !pressupostos} className={CLASSE_BOTAO_PRIMARIO}>
                {aCalcular ? "A calcular…" : `Calcular análise (${CUSTO_ANALISE} créditos)`}
              </button>
            </div>
          </div>

          <aside className="space-y-4 lg:self-start">
            <section className="rounded-xl border border-line bg-background p-5">
              <h2 className="text-base font-bold">Pressupostos utilizados</h2>
              {pressupostos ? (
                <ul className="mt-2">
                  <Linha rotulo="Horizonte" valor={`${pressupostos.horizonte_anos} anos`} />
                  <Linha rotulo="Valorização anual" valor={formatarPercentagem(pressupostos.valorizacao_anual)} />
                  <Linha rotulo="Taxa de ocupação" valor={formatarPercentagem(pressupostos.ocupacao)} />
                  <Linha rotulo="Manutenção anual" valor={formatarEuros(pressupostos.manutencao_anual)} />
                  <Linha rotulo="Taxa de desconto" valor={formatarPercentagem(pressupostos.taxa_desconto)} />
                </ul>
              ) : (
                <p className="mt-2 text-sm text-ink-2">A carregar…</p>
              )}
              <Link href={`/imoveis/${id}/pressupostos`} className="mt-3 inline-block text-sm font-semibold text-rent underline-offset-2 hover:underline">
                Rever pressupostos →
              </Link>
            </section>
            <section className="rounded-xl border border-line bg-background p-5">
              <h2 className="text-base font-bold">Fontes e referências</h2>
              <div className="mt-3 space-y-3">
                <Fonte fonte={est.fonte_venda} />
                <Fonte fonte={est.fonte_renda} />
                <p className="text-xs text-ink-3">
                  Contributos da freguesia: {est.comparaveis_venda} de venda e {est.comparaveis_renda} de renda.
                </p>
              </div>
            </section>
          </aside>
        </div>
      )}
    </div>
  );
}
