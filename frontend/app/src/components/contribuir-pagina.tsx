"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Campo, Cartao, CLASSE_BOTAO_PRIMARIO, CLASSE_BOTAO_SECUNDARIO, CLASSE_ENTRADA, EntradaNumero } from "@/components/campos";
import { AvisoPoucosDados } from "@/components/cartao-estimativa";
import { Fonte } from "@/components/fonte";
import { Dica } from "@/components/termo";
import { formatarEurosM2, formatarNumero, formatarRendaM2, hojeISO } from "@/lib/formato";
import { lerNumero } from "@/lib/numeros";
import { LIMIAR_CONTRIBUTOS, TIPOLOGIAS } from "@/lib/rotulos";
import type { ContributoCriado, ContributoIn, EstimativaZona, Fonte as FonteDados, Origem, Tipologia, TipoContributo } from "@/lib/tipos";
import { useApi, useDados } from "@/lib/use-api";
import { inicioValidade, soErros, validarData, validarNumero, type Erros } from "@/lib/validacao";
import type { Zona } from "@/lib/zona";

interface Formulario {
  zona_id: string;
  tipo: TipoContributo;
  valor: string;
  area: string;
  tipologia: Tipologia | "";
  data_ref: string;
  origem: Origem;
  fonte_url: string;
}

const INICIAL: Formulario = { zona_id: "", tipo: "venda", valor: "", area: "", tipologia: "", data_ref: "", origem: "utilizador", fonte_url: "" };

const ORIGENS: { valor: Origem; texto: string }[] = [
  { valor: "utilizador", texto: "Indicado por mim" },
  { valor: "fonte_publica", texto: "Fonte pública" },
];

/** Uma ligação http(s) completa (a API só aceita estas em `fonte_url`). */
function ligacaoValida(texto: string): boolean {
  try {
    const u = new URL(texto);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

function validar(f: Formulario): Erros {
  return soErros({
    zona_id: f.zona_id ? "" : "Escolha a freguesia.",
    valor: validarNumero(f.valor, { obrigatorio: true, min: 0, excluirMin: true }),
    area: validarNumero(f.area, { obrigatorio: true, min: 10, max: 1000, unidade: "m²" }),
    tipologia: f.tipologia ? "" : "Escolha a tipologia.",
    data_ref: validarData(f.data_ref, inicioValidade(new Date()), hojeISO(), true),
    fonte_url: f.origem === "fonte_publica" ? (f.fonte_url.trim() === "" ? "Indique a ligação da fonte." : ligacaoValida(f.fonte_url.trim()) ? "" : "Indique uma ligação completa (https://…).") : "",
  });
}

function paraContributoIn(f: Formulario): ContributoIn {
  return {
    zona_id: f.zona_id,
    tipo: f.tipo,
    valor: lerNumero(f.valor) as number,
    area_m2: lerNumero(f.area) as number,
    tipologia: f.tipologia as Tipologia,
    data_ref: f.data_ref,
    origem: f.origem,
    ...(f.origem === "fonte_publica" ? { fonte_url: f.fonte_url.trim() } : {}),
  };
}

function Linha({ rotulo, eurM2, comparaveis, insuficiente, fonte, renda }: { rotulo: string; eurM2: number | null; comparaveis: number; insuficiente: boolean; fonte: FonteDados; renda?: boolean }) {
  return (
    <div className="border-b border-line py-3 last:border-0">
      <p className="text-xs text-ink-2">{rotulo}</p>
      <p className="text-lg font-extrabold">{renda ? formatarRendaM2(eurM2) : formatarEurosM2(eurM2)}</p>
      <p className="text-xs text-ink-2">{formatarNumero(comparaveis)} comparáveis</p>
      {insuficiente ? <AvisoPoucosDados className="mt-1" /> : null}
      <Fonte fonte={fonte} className="mt-1" />
    </div>
  );
}

function ColunaEstimativa({ titulo, estimativa }: { titulo: string; estimativa: EstimativaZona }) {
  return (
    <section aria-label={titulo} className="card">
      <h3 className="text-sm font-bold">{titulo}</h3>
      <Linha rotulo="Venda" eurM2={estimativa.venda_eur_m2} comparaveis={estimativa.comparaveis_venda} insuficiente={estimativa.dados_insuficientes_venda} fonte={estimativa.fonte_venda} />
      <Linha rotulo="Renda" renda eurM2={estimativa.renda_eur_m2} comparaveis={estimativa.comparaveis_renda} insuficiente={estimativa.dados_insuficientes_renda} fonte={estimativa.fonte_renda} />
    </section>
  );
}

function Resultado({ resultado, nomeZona, aoRegistarOutro }: { resultado: ContributoCriado; nomeZona: string; aoRegistarOutro: () => void }) {
  return (
    <div>
      <div role="status" className={`rounded-xl border p-5 ${resultado.conta ? "border-rent/20 bg-rent-soft" : "border-sell/30 bg-sell-soft"}`}>
        <h2 className={`text-base font-bold ${resultado.conta ? "text-rent" : "text-sell"}`}>
          {resultado.conta ? "Contributo registado" : "Contributo registado, mas não conta"}
        </h2>
        {resultado.conta ? (
          <p className="mt-1 text-sm text-ink-2">Já entra na estimativa de {nomeZona}, se houver contributos suficientes. Veja a diferença.</p>
        ) : (
          <p className="mt-1 text-sm text-ink">{resultado.motivo}</p>
        )}
      </div>
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <ColunaEstimativa titulo={`Antes · ${nomeZona}`} estimativa={resultado.antes} />
        <ColunaEstimativa titulo={`Depois · ${nomeZona}`} estimativa={resultado.depois} />
      </div>
      <button type="button" onClick={aoRegistarOutro} className={`${CLASSE_BOTAO_SECUNDARIO} mt-6`}>
        Registar outro contributo
      </button>
    </div>
  );
}

/** Contribuir: regista um preço (`POST /api/contributos`, sem repetição automática) e mostra a freguesia antes e depois. */
export function ContribuirPagina() {
  const chamar = useApi();
  const zonas = useDados<Zona[]>("/api/zonas");
  const [f, setF] = useState<Formulario>(INICIAL);
  const [erros, setErros] = useState<Erros>({});
  const [erroApi, setErroApi] = useState<string | null>(null);
  const [aEnviar, setAEnviar] = useState(false);
  const [resultado, setResultado] = useState<{ criado: ContributoCriado; nomeZona: string } | null>(null);

  const mudar = <K extends keyof Formulario>(campo: K, valor: Formulario[K]) => {
    setF((antes) => ({ ...antes, [campo]: valor }));
    setErros((antes) => (antes[campo] ? { ...antes, [campo]: "" } : antes));
  };
  const pilotos = (zonas.dados ?? []).filter((z) => z.piloto);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (aEnviar) return;
    const encontrados = validar(f);
    setErros(encontrados);
    if (Object.keys(encontrados).length) return;
    setAEnviar(true);
    setErroApi(null);
    try {
      const criado = await chamar<ContributoCriado>("/api/contributos", { metodo: "POST", corpo: paraContributoIn(f) });
      setResultado({ criado, nomeZona: pilotos.find((z) => z.id === f.zona_id)?.nome ?? "a freguesia" });
    } catch (e) {
      setErroApi(e instanceof Error ? e.message : "Não foi possível registar o contributo.");
    } finally {
      setAEnviar(false);
    }
  }

  return (
    <div>
      <div className="flex items-center gap-2">
        <h1 className="text-3xl font-extrabold tracking-tight">Contribuir</h1>
        <Dica
          nome="Como entram os contributos"
          rotulo="Como entram os contributos"
          texto={`Os contributos são anónimos: não guardamos quem os registou. Só entram na estimativa de uma freguesia quando há ${LIMIAR_CONTRIBUTOS} contributos válidos do mesmo tipo (venda ou renda) nessa freguesia; antes disso usamos a referência do INE.`}
        />
      </div>
      <p className="mt-2 text-sm text-ink-2">Registe um preço de venda ou de renda que conheça, de forma anónima. Ajuda a melhorar as estimativas da freguesia.</p>

      <div className="mt-8">
        {resultado ? (
          <Resultado
            resultado={resultado.criado}
            nomeZona={resultado.nomeZona}
            aoRegistarOutro={() => {
              setResultado(null);
              setF((antes) => ({ ...INICIAL, zona_id: antes.zona_id }));
            }}
          />
        ) : (
          <form onSubmit={enviar} noValidate className="max-w-2xl space-y-6">
            <Cartao titulo="O contributo">
              <div className="grid gap-5 sm:grid-cols-2">
                <Campo id="zona_id" etiqueta="Freguesia" obrigatorio erro={erros.zona_id} className="sm:col-span-2">
                  <select id="zona_id" value={f.zona_id} onChange={(e) => mudar("zona_id", e.target.value)} disabled={zonas.aCarregar || zonas.erro !== null} aria-invalid={erros.zona_id ? true : undefined} className={CLASSE_ENTRADA}>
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
                <Campo id="tipo" etiqueta="Tipo" obrigatorio>
                  <select id="tipo" value={f.tipo} onChange={(e) => mudar("tipo", e.target.value as TipoContributo)} className={CLASSE_ENTRADA}>
                    <option value="venda">Venda (preço total)</option>
                    <option value="renda">Renda (renda mensal)</option>
                  </select>
                </Campo>
                <Campo id="valor" etiqueta={f.tipo === "venda" ? "Preço total" : "Renda mensal"} obrigatorio erro={erros.valor}>
                  <EntradaNumero id="valor" valor={f.valor} aoMudar={(v) => mudar("valor", v)} sufixo={f.tipo === "venda" ? "€" : "€/mês"} erro={erros.valor} />
                </Campo>
                <Campo id="area" etiqueta="Área útil" obrigatorio erro={erros.area} ajuda="Entre 10 e 1000 m².">
                  <EntradaNumero id="area" valor={f.area} aoMudar={(v) => mudar("area", v)} sufixo="m²" erro={erros.area} />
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
                <Campo id="data_ref" etiqueta="Data do valor" obrigatorio erro={erros.data_ref} ajuda="Dos últimos 24 meses, até hoje." className="sm:col-span-2">
                  <input id="data_ref" type="date" value={f.data_ref} onChange={(e) => mudar("data_ref", e.target.value)} aria-invalid={erros.data_ref ? true : undefined} className={CLASSE_ENTRADA} />
                </Campo>
                <Campo id="origem" etiqueta="Origem" obrigatorio className={f.origem === "fonte_publica" ? "" : "sm:col-span-2"}>
                  <select id="origem" value={f.origem} onChange={(e) => mudar("origem", e.target.value as Origem)} className={CLASSE_ENTRADA}>
                    {ORIGENS.map((o) => (
                      <option key={o.valor} value={o.valor}>
                        {o.texto}
                      </option>
                    ))}
                  </select>
                </Campo>
                {f.origem === "fonte_publica" ? (
                  <Campo id="fonte_url" etiqueta="Ligação da fonte" obrigatorio erro={erros.fonte_url}>
                    <input id="fonte_url" type="url" inputMode="url" autoComplete="off" placeholder="https://…" value={f.fonte_url} onChange={(e) => mudar("fonte_url", e.target.value)} aria-invalid={erros.fonte_url ? true : undefined} className={CLASSE_ENTRADA} />
                  </Campo>
                ) : null}
              </div>
            </Cartao>
            {erroApi ? (
              <p role="alert" className="rounded-lg border border-sell/30 bg-sell-soft px-4 py-3 text-sm text-sell">
                {erroApi}
              </p>
            ) : null}
            <div className="flex flex-wrap items-center gap-3">
              <button type="submit" disabled={aEnviar} className={CLASSE_BOTAO_PRIMARIO}>
                {aEnviar ? "A registar…" : "Registar contributo"}
              </button>
              {/* Contribuir é opcional: quem não quer, volta ao início sem preencher nada. */}
              <Link href="/" className={CLASSE_BOTAO_SECUNDARIO}>
                Agora não
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
