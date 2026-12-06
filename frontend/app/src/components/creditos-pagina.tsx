"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { CLASSE_BOTAO_PRIMARIO, CLASSE_BOTAO_SECUNDARIO } from "@/components/campos";
import { guardarAntesDoCheckout, limparVoltar, useVoltarGuardado } from "@/lib/creditos-guardados";
import { formatarEuros, formatarNumero } from "@/lib/formato";
import { useSaldo } from "@/lib/saldo";
import { rotaSegura } from "@/lib/sessao";
import { CUSTO_ANALISE, type Creditos, type Pacote } from "@/lib/tipos";
import { useApi, useDados } from "@/lib/use-api";
import { useConfirmarPagamento } from "@/lib/use-confirmar-pagamento";

const NOTA_TESTE = "Modo de teste: não há pagamentos reais.";

/** Um `?voltar=` válido (só rotas do app, e não a página inicial por omissão), ou `null`. */
function voltarDoParametro(p: string | null): string | null {
  if (!p) return null;
  const rota = rotaSegura(p);
  return rota === "/" ? null : rota;
}

function CartaoPacote({ pacote, ocupado, aComprar, aoComprar }: { pacote: Pacote; ocupado: boolean; aComprar: boolean; aoComprar: () => void }) {
  return (
    <li className="flex flex-col rounded-xl border border-line bg-background p-5">
      <h3 className="text-base font-bold">{pacote.nome}</h3>
      <p className="mt-3 text-3xl font-extrabold tracking-tight">{formatarEuros(pacote.preco_eur)}</p>
      <p className="mt-1 text-sm text-ink-2">{formatarNumero(pacote.creditos)} créditos</p>
      <button type="button" onClick={aoComprar} disabled={ocupado} className={`${CLASSE_BOTAO_PRIMARIO} mt-5`}>
        {aComprar ? "A abrir o pagamento…" : "Comprar"}
      </button>
    </li>
  );
}

/** Créditos: saldo, os pacotes da API e o checkout de teste do Stripe. */
export function CreditosPagina() {
  const parametros = useSearchParams();
  const estado = parametros.get("estado");
  const voltarParametro = voltarDoParametro(parametros.get("voltar"));
  const voltarGuardado = useVoltarGuardado();
  // A rota vem do `?voltar=` (vindo do 402); ao regressar do Stripe, do que se guardou antes do checkout.
  const voltar = voltarParametro ?? (estado ? voltarDoParametro(voltarGuardado ?? null) : null);

  const chamar = useApi();
  const { recarregarSaldo } = useSaldo();
  const creditos = useDados<Creditos>("/api/creditos");
  const pagamento = useConfirmarPagamento(estado === "sucesso", () => {
    creditos.recarregar();
    recarregarSaldo();
  });
  const [aComprar, setAComprar] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  async function comprar(pacote: Pacote) {
    if (aComprar) return;
    setAComprar(pacote.id);
    setErro(null);
    try {
      guardarAntesDoCheckout(voltar, creditos.dados?.saldo ?? 0);
      const { url } = await chamar<{ url: string }>("/api/creditos/checkout", { metodo: "POST", corpo: { pacote_id: pacote.id } });
      // navegação completa: o Stripe é outro site
      window.location.assign(url);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível abrir o pagamento.");
      setAComprar(null);
    }
  }

  const saldo = pagamento.saldo ?? creditos.dados?.saldo ?? null;

  return (
    <div>
      <h1 className="text-3xl font-extrabold tracking-tight">Créditos</h1>
      <p className="mt-2 text-sm text-ink-2">Cada análise completa gasta {CUSTO_ANALISE} créditos. A estimativa de mercado é grátis.</p>

      {estado === "sucesso" ? (
        <div role="status" className="mt-6 rounded-xl border border-rent/20 bg-rent-soft p-5 text-sm">
          {pagamento.estado === "confirmado" ? (
            <p className="font-bold text-rent">Créditos adicionados</p>
          ) : pagamento.estado === "pendente" ? (
            <p className="text-ink">O pagamento está a ser confirmado. Atualize a página daqui a pouco para ver os créditos.</p>
          ) : (
            <p className="text-ink">A confirmar o pagamento…</p>
          )}
        </div>
      ) : null}
      {estado === "cancelado" ? (
        <div role="status" className="mt-6 rounded-xl border border-line bg-surface p-5 text-sm font-semibold text-ink">
          Pagamento cancelado. Não foi cobrado nada.
        </div>
      ) : null}
      {voltar ? (
        <p className="mt-6">
          <Link href={voltar} onClick={limparVoltar} className={CLASSE_BOTAO_SECUNDARIO}>
            ← Voltar à análise
          </Link>
        </p>
      ) : null}

      <section aria-label="Saldo" className="mt-6 rounded-xl border border-line bg-background p-5">
        <p className="text-sm text-ink-2">O seu saldo</p>
        <p className="mt-1 text-3xl font-extrabold tracking-tight">{saldo === null ? "…" : `${formatarNumero(saldo)} ${saldo === 1 ? "crédito" : "créditos"}`}</p>
      </section>

      <h2 className="mt-8 text-xl font-extrabold tracking-tight">Comprar créditos</h2>
      {erro ? (
        <p role="alert" className="mt-4 rounded-lg border border-sell/30 bg-sell-soft px-4 py-3 text-sm text-sell">
          {erro}
        </p>
      ) : null}
      {creditos.erro ? (
        <div role="alert" className="mt-4 rounded-xl border border-sell/30 bg-sell-soft p-5 text-sm">
          <p className="font-semibold text-sell">{creditos.erro.message}</p>
          <button type="button" onClick={creditos.recarregar} className="mt-2 font-semibold underline">
            Tentar de novo
          </button>
        </div>
      ) : creditos.dados ? (
        <ul className="mt-4 grid gap-4 sm:grid-cols-3">
          {creditos.dados.pacotes.map((p) => (
            <CartaoPacote key={p.id} pacote={p} ocupado={aComprar !== null} aComprar={aComprar === p.id} aoComprar={() => comprar(p)} />
          ))}
        </ul>
      ) : (
        <div aria-hidden className="mt-4 h-40 animate-pulse rounded-xl border border-line bg-surface" />
      )}
      <p className="mt-6 text-xs text-ink-3">{NOTA_TESTE}</p>
    </div>
  );
}
