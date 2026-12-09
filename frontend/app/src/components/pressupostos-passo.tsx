"use client";

import { useParams, useRouter } from "next/navigation";
import { Passos } from "@/components/passos";
import { PressupostosForm } from "@/components/pressupostos-form";
import { ResumoImovel } from "@/components/resumo-imovel";
import { SemDadosDeMercado } from "@/components/sem-dados";
import { ErroApi } from "@/lib/api";
import { guardarPressupostos, usePressupostosGuardados } from "@/lib/pressupostos-guardados";
import type { Imovel, Pressupostos } from "@/lib/tipos";
import { useDados } from "@/lib/use-api";

/** Passo ②: pressupostos. Guarda-os em `sessionStorage` (D6) e segue para ③. */
export function PressupostosPasso() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const imovel = useDados<Imovel>(`/api/imoveis/${id}`);
  const pressupostos = useDados<Pressupostos>(`/api/imoveis/${id}/pressupostos`);
  // os já editados (ao voltar de ③) ganham aos da API
  const guardados = usePressupostosGuardados(id); // undefined até ler o sessionStorage (depois de montar)
  const inicial = pressupostos.dados && guardados !== undefined ? (guardados ?? pressupostos.dados) : null;
  const erro = pressupostos.erro ?? imovel.erro;

  return (
    <div>
      <Passos atual={2} />
      <div className="mb-6 flex flex-col gap-2">
        <span className="badge outline self-start">Passo 2 de 4</span>
        <h1 className="t-h1">Pressupostos</h1>
        <p className="txt max-w-3xl">Confirme o cenário da análise. Cada valor mostra de onde vem.</p>
      </div>
      <div className="mb-6">
        <ResumoImovel imovel={imovel.dados} />
      </div>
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
          textoBotao="Continuar para a estimativa de mercado"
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
