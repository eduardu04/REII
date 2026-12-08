"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Cartao, Campo, CLASSE_BOTAO_PRIMARIO, CLASSE_ENTRADA, EntradaNumero } from "@/components/campos";
import { Passos } from "@/components/passos";
import { Termo } from "@/components/termo";
import { hojeISO } from "@/lib/formato";
import { lerNumero } from "@/lib/numeros";
import { ESTADOS, TIPOLOGIAS } from "@/lib/rotulos";
import type { Estado, Imovel, ImovelIn, Tipologia, TipoContributo } from "@/lib/tipos";
import { useApi, useDados } from "@/lib/use-api";
import { inicioValidade, soErros, validarData, validarNumero, type Erros } from "@/lib/validacao";
import type { Zona } from "@/lib/zona";

/** RF01A: texto exato. */
export const AVISO_VALOR_PRATICADO =
  "Se indicar um valor, ele entra na sua análise e fica guardado como contributo anónimo para as estatísticas da freguesia. Não guardamos quem o indicou.";

interface Formulario {
  zona_id: string;
  tipologia: Tipologia | "";
  area: string;
  estado: Estado | "";
  ano_construcao: string;
  vpt: string;
  valor_aquisicao: string;
  data_aquisicao: string;
  encargos_aquisicao: string;
  praticado_tipo: TipoContributo;
  praticado_valor: string;
  praticado_data: string;
}

const INICIAL: Formulario = {
  zona_id: "",
  tipologia: "",
  area: "",
  estado: "",
  ano_construcao: "",
  vpt: "",
  valor_aquisicao: "",
  data_aquisicao: "",
  encargos_aquisicao: "",
  praticado_tipo: "venda",
  praticado_valor: "",
  praticado_data: "",
};

function validar(f: Formulario): Erros {
  const hoje = new Date();
  const hojeTexto = hojeISO();
  const praticadoPreenchido = f.praticado_valor.trim() !== "" || f.praticado_data !== "";
  return soErros({
    zona_id: f.zona_id ? "" : "Escolha a freguesia.",
    tipologia: f.tipologia ? "" : "Escolha a tipologia.",
    area: validarNumero(f.area, { obrigatorio: true, min: 10, max: 1000, unidade: "m²" }),
    estado: f.estado ? "" : "Escolha o estado de conservação.",
    ano_construcao: validarNumero(f.ano_construcao, { min: 1800, max: 2026, inteiro: true }),
    vpt: validarNumero(f.vpt, { min: 0, excluirMin: true }),
    valor_aquisicao: validarNumero(f.valor_aquisicao, { min: 0, excluirMin: true }),
    data_aquisicao: validarData(f.data_aquisicao, null, hojeTexto),
    encargos_aquisicao: validarNumero(f.encargos_aquisicao, { min: 0 }),
    praticado_valor: validarNumero(f.praticado_valor, { obrigatorio: praticadoPreenchido, min: 0, excluirMin: true }),
    praticado_data: validarData(f.praticado_data, inicioValidade(hoje), hojeTexto, praticadoPreenchido),
  });
}

/** Constrói o corpo de `POST /api/imoveis`; os campos opcionais vazios não vão. */
function paraImovelIn(f: Formulario): ImovelIn {
  const opcional = (t: string) => lerNumero(t);
  const corpo: ImovelIn = {
    zona_id: f.zona_id,
    tipologia: f.tipologia as Tipologia,
    area_m2: lerNumero(f.area) as number,
    estado: f.estado as Estado,
  };
  const ano = opcional(f.ano_construcao);
  const vpt = opcional(f.vpt);
  const aquisicao = opcional(f.valor_aquisicao);
  const encargos = opcional(f.encargos_aquisicao);
  if (ano !== null) corpo.ano_construcao = ano;
  if (vpt !== null) corpo.vpt = vpt;
  if (aquisicao !== null) corpo.valor_aquisicao = aquisicao;
  if (f.data_aquisicao) corpo.data_aquisicao = f.data_aquisicao;
  if (encargos !== null) corpo.encargos_aquisicao = encargos;
  const praticado = opcional(f.praticado_valor);
  if (praticado !== null && f.praticado_data) {
    corpo.valor_praticado = { tipo: f.praticado_tipo, valor: praticado, data_ref: f.praticado_data };
  }
  return corpo;
}

/** Passo ①: caracterização do imóvel. Cria o imóvel (`POST /api/imoveis`, sem repetição automática) e segue para ②. */
export function CaracterizacaoPasso() {
  const router = useRouter();
  const chamar = useApi();
  const zonas = useDados<Zona[]>("/api/zonas");
  const [f, setF] = useState<Formulario>(INICIAL);
  const [erros, setErros] = useState<Erros>({});
  const [erroApi, setErroApi] = useState<string | null>(null);
  const [aEnviar, setAEnviar] = useState(false);

  const mudar = <K extends keyof Formulario>(campo: K, valor: Formulario[K]) => {
    setF((antes) => ({ ...antes, [campo]: valor }));
    setErros((antes) => (antes[campo] ? { ...antes, [campo]: "" } : antes));
  };

  const pilotos = (zonas.dados ?? []).filter((z) => z.piloto);
  const zona = pilotos.find((z) => z.id === f.zona_id);
  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (aEnviar) return;
    const encontrados = validar(f);
    setErros(encontrados);
    if (Object.keys(encontrados).length) {
      document.getElementById("formulario-erros")?.focus();
      return;
    }
    setAEnviar(true);
    setErroApi(null);
    try {
      const imovel = await chamar<Imovel>("/api/imoveis", { metodo: "POST", corpo: paraImovelIn(f) });
      router.push(`/imoveis/${imovel.id}/pressupostos`);
    } catch (e) {
      setErroApi(e instanceof Error ? e.message : "Não foi possível guardar o imóvel.");
      setAEnviar(false);
    }
  }

  const nErros = Object.values(erros).filter(Boolean).length;

  return (
    <div>
      <Passos atual={1} />
      <p className="text-xs font-semibold text-ink-3">Passo 1 de 4</p>
      <h1 className="mt-1 text-3xl font-extrabold tracking-tight">Caracterização do imóvel</h1>
      <p className="mt-2 text-sm text-ink-2">Indique os dados principais. Só precisa dos quatro campos obrigatórios; o resto melhora as contas de impostos e a comparação.</p>

      <form onSubmit={enviar} noValidate className="mt-8 grid gap-6 lg:grid-cols-[1fr_18rem]">
        <div className="space-y-6">
          <Cartao titulo="Dados principais">
            <div className="grid gap-5 sm:grid-cols-2">
              <Campo id="zona_id" etiqueta="Freguesia" obrigatorio erro={erros.zona_id} className="sm:col-span-2">
                <select
                  id="zona_id"
                  value={f.zona_id}
                  onChange={(e) => mudar("zona_id", e.target.value)}
                  disabled={zonas.aCarregar || zonas.erro !== null}
                  aria-invalid={erros.zona_id ? true : undefined}
                  className={CLASSE_ENTRADA}
                >
                  <option value="">{zonas.aCarregar ? "A carregar as freguesias…" : "Escolha a freguesia"}</option>
                  {pilotos.map((z) => (
                    <option key={z.id} value={z.id}>
                      {z.nome}
                    </option>
                  ))}
                </select>
                {zonas.erro ? (
                  <p role="alert" className="mt-1.5 text-xs font-semibold text-sell">
                    Não foi possível carregar as freguesias.{" "}
                    <button type="button" onClick={zonas.recarregar} className="underline">
                      Tentar de novo
                    </button>
                  </p>
                ) : null}
              </Campo>
              <Campo id="tipologia" etiqueta="Tipologia" obrigatorio erro={erros.tipologia}>
                <select id="tipologia" value={f.tipologia} onChange={(e) => mudar("tipologia", e.target.value as Tipologia | "")} aria-invalid={erros.tipologia ? true : undefined} className={CLASSE_ENTRADA}>
                  <option value="">Escolha</option>
                  {TIPOLOGIAS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </Campo>
              <Campo id="area" etiqueta="Área útil" obrigatorio erro={erros.area} ajuda="Entre 10 e 1000 m².">
                <EntradaNumero id="area" valor={f.area} aoMudar={(v) => mudar("area", v)} sufixo="m²" erro={erros.area} />
              </Campo>
              <Campo id="estado" etiqueta="Estado de conservação" obrigatorio erro={erros.estado} className="sm:col-span-2">
                <select id="estado" value={f.estado} onChange={(e) => mudar("estado", e.target.value as Estado | "")} aria-invalid={erros.estado ? true : undefined} className={CLASSE_ENTRADA}>
                  <option value="">Escolha</option>
                  {ESTADOS.map((x) => (
                    <option key={x.valor} value={x.valor}>
                      {x.texto}
                    </option>
                  ))}
                </select>
              </Campo>
            </div>
          </Cartao>

          <Cartao
            titulo={
              <>
                Para incluir <Termo termo="imi">IMI</Termo> e <Termo termo="mais_valia">mais-valias</Termo>
              </>
            }
            descricao="Opcional. Sem estes dados, o IMI e as mais-valias ficam de fora das contas, e a análise diz-lho.">
            <div className="grid gap-5 sm:grid-cols-2">
              <Campo id="ano_construcao" etiqueta="Ano de construção" erro={erros.ano_construcao}>
                <EntradaNumero id="ano_construcao" valor={f.ano_construcao} aoMudar={(v) => mudar("ano_construcao", v)} erro={erros.ano_construcao} />
              </Campo>
              <Campo id="vpt" etiqueta="Valor patrimonial tributário (VPT)" termo="vpt" erro={erros.vpt} ajuda="Está na caderneta predial.">
                <EntradaNumero id="vpt" valor={f.vpt} aoMudar={(v) => mudar("vpt", v)} sufixo="€" erro={erros.vpt} />
              </Campo>
              <Campo id="valor_aquisicao" etiqueta="Valor de aquisição" erro={erros.valor_aquisicao}>
                <EntradaNumero id="valor_aquisicao" valor={f.valor_aquisicao} aoMudar={(v) => mudar("valor_aquisicao", v)} sufixo="€" erro={erros.valor_aquisicao} />
              </Campo>
              <Campo id="data_aquisicao" etiqueta="Data de aquisição" erro={erros.data_aquisicao}>
                <input id="data_aquisicao" type="date" value={f.data_aquisicao} onChange={(e) => mudar("data_aquisicao", e.target.value)} aria-invalid={erros.data_aquisicao ? true : undefined} className={CLASSE_ENTRADA} />
              </Campo>
              <Campo id="encargos_aquisicao" etiqueta="Encargos de aquisição" erro={erros.encargos_aquisicao} ajuda="Escritura, registo e outros custos da compra." className="sm:col-span-2">
                <EntradaNumero id="encargos_aquisicao" valor={f.encargos_aquisicao} aoMudar={(v) => mudar("encargos_aquisicao", v)} sufixo="€" erro={erros.encargos_aquisicao} />
              </Campo>
            </div>
          </Cartao>

          <Cartao titulo="Valor praticado" descricao="Opcional. Indique o preço a que venderia, ou a renda que pratica, se já os tiver definidos.">
            <div className="grid gap-5 sm:grid-cols-2">
              <Campo id="praticado_tipo" etiqueta="Tipo" className="sm:col-span-2">
                <select id="praticado_tipo" value={f.praticado_tipo} onChange={(e) => mudar("praticado_tipo", e.target.value as TipoContributo)} className={CLASSE_ENTRADA}>
                  <option value="venda">Venda (preço total)</option>
                  <option value="renda">Renda (renda mensal)</option>
                </select>
              </Campo>
              <Campo id="praticado_valor" etiqueta={f.praticado_tipo === "venda" ? "Preço total" : "Renda mensal"} erro={erros.praticado_valor}>
                <EntradaNumero id="praticado_valor" valor={f.praticado_valor} aoMudar={(v) => mudar("praticado_valor", v)} sufixo={f.praticado_tipo === "venda" ? "€" : "€/mês"} erro={erros.praticado_valor} />
              </Campo>
              <Campo id="praticado_data" etiqueta="Data do valor" erro={erros.praticado_data} ajuda="Dos últimos 24 meses, até hoje.">
                <input id="praticado_data" type="date" value={f.praticado_data} onChange={(e) => mudar("praticado_data", e.target.value)} aria-invalid={erros.praticado_data ? true : undefined} className={CLASSE_ENTRADA} />
              </Campo>
            </div>
            <p className="mt-5 rounded-lg bg-surface px-4 py-3 text-xs leading-relaxed text-ink-2">{AVISO_VALOR_PRATICADO}</p>
          </Cartao>

          <div id="formulario-erros" tabIndex={-1} className="focus:outline-none">
            {nErros > 0 ? (
              <p role="alert" className="mb-3 text-sm font-semibold text-sell">
                Corrija os campos assinalados para continuar.
              </p>
            ) : null}
            {erroApi ? (
              <p role="alert" className="mb-3 rounded-lg border border-sell/30 bg-sell-soft px-4 py-3 text-sm text-sell">
                {erroApi}
              </p>
            ) : null}
            <button type="submit" disabled={aEnviar} className={CLASSE_BOTAO_PRIMARIO}>
              {aEnviar ? "A guardar…" : "Continuar para os pressupostos →"}
            </button>
          </div>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-8 lg:self-start">
          <section className="rounded-xl border border-line bg-background p-5">
            <h2 className="text-base font-bold">Resumo do imóvel</h2>
            <p className="mt-3 text-sm font-semibold text-ink">
              {[f.tipologia, zona?.nome].filter(Boolean).join(" · ") || "Ainda sem dados"}
            </p>
            <ul className="mt-2 space-y-1 text-sm text-ink-2">
              {lerNumero(f.area) !== null && !Number.isNaN(lerNumero(f.area)) ? <li>{f.area.trim()} m²</li> : null}
              {f.estado ? <li>{ESTADOS.find((x) => x.valor === f.estado)?.texto}</li> : null}
            </ul>
          </section>
          {zona ? (
            <section className="rounded-xl border border-rent/20 bg-rent-soft p-5">
              <h2 className="text-sm font-bold text-rent">Dentro da zona-piloto: concelho de {zona.concelho}</h2>
            </section>
          ) : null}
        </aside>
      </form>
    </div>
  );
}
