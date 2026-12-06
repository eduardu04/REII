"use client";

import { useParams, useRouter } from "next/navigation";
import { useMemo } from "react";
import { Passos } from "@/components/passos";
import { PressupostosForm } from "@/components/pressupostos-form";
import { ResumoImovel } from "@/components/resumo-imovel";
import { SemDadosDeMercado } from "@/components/sem-dados";
import { ErroApi } from "@/lib/api";
import { guardarPressupostos, lerPressupostosGuardados } from "@/lib/pressupostos-guardados";
import type { Imovel, Pressupostos } from "@/lib/tipos";
import { useDados } from "@/lib/use-api";

/** Passo ②: pressupostos. Guarda-os em `sessionStorage` (D6) e segue para ③. */
export function PressupostosPasso() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const imovel = useDados<Imovel>(`/api/imoveis/${id}`);
  const pressupostos = useDados<Pressupostos>(`/api/imoveis/${id}/pressupostos`);
  // os já editados (ao voltar de ③) ganham aos da API
  const guardados = useMemo(() => (typeof window === "undefined" ? null : lerPressupostosGuardados(id)), [id]);
  const inicial = pressupostos.dados ? (guardados ?? pressupostos.dados) : null;
  const erro = pressupostos.erro ?? imovel.erro;

  return (
    <div>
      <Passos atual={2} />
      <p className="text-xs font-semibold text-ink-3">Passo 2 de 4</p>
      <h1 className="mt-1 text-3xl font-extrabold tracking-tight">Pressupostos</h1>
      <p className="mb-6 mt-2 text-sm text-ink-2">Confirme o cenário da análise. Cada valor mostra de onde vem.</p>
      <ResumoImovel imovel={imovel.dados} />
      {erro instanceof ErroApi && erro.status === 409 ? (
        <SemDadosDeMercado mensagem={erro.message} />
      ) : erro ? (
        <p role="alert" className="rounded-lg border border-sell/30 bg-sell-soft px-4 py-3 text-sm text-sell">
          {erro.message}{" "}
          <button type="button" onClick={() => { imovel.recarregar(); pressupostos.recarregar(); }} className="font-semibold underline">
            Tentar de novo
          </button>
        </p>
      ) : inicial ? (
        <PressupostosForm
          inicial={inicial}
          textoBotao="Continuar para a estimativa de mercado →"
          aoGuardar={(p) => {
            guardarPressupostos(id, p);
            router.push(`/imoveis/${id}/estimativa`);
          }}
        />
      ) : (
        <div aria-hidden className="h-64 animate-pulse rounded-xl border border-line bg-surface" />
      )}
    </div>
  );
}
