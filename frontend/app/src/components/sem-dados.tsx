import Link from "next/link";
import { CLASSE_BOTAO_SECUNDARIO } from "@/components/campos";

/** O 409 «Sem dados de mercado para esta freguesia»: o caminho de volta ao passo ① (outra freguesia, ou um valor praticado). */
export function SemDadosDeMercado({ mensagem }: { mensagem: string }) {
  return (
    <section role="alert" className="rounded-xl border border-sell/30 bg-sell-soft p-5">
      <h2 className="text-base font-bold text-sell">{mensagem}</h2>
      <p className="mt-2 text-sm text-ink-2">
        Pode escolher outra freguesia, ou indicar um valor praticado (de venda ou de renda) no bloco opcional «Valor praticado» da caracterização.
      </p>
      <Link href="/analise/nova" className={`${CLASSE_BOTAO_SECUNDARIO} mt-4`}>
        ← Voltar à caracterização
      </Link>
    </section>
  );
}
