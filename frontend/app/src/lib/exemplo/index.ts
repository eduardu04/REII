// DADOS_DE_EXEMPLO_NAO_PUBLICAR
// Faz de API: responde aos mesmos caminhos do backend com os dados de `dados.ts`, sem rede e sem token.
// O que se grava (imóveis, análises, saldo, perfil) fica em memória até se recarregar a página.

import { CreditosInsuficientes, ErroApi, MSG_SEM_REDE } from "../api";
import { CUSTO_ANALISE, type Analise, type ContributoCriado, type ContributoIn, type Imovel, type ImovelIn, type Perfil, type Pressupostos } from "../tipos";
import * as d from "./dados";

type Corpo = Record<string, unknown> | undefined;

const imoveis: Imovel[] = [structuredClone(d.IMOVEL_A), structuredClone(d.IMOVEL_B), structuredClone(d.IMOVEL_C)];
const analises: Analise[] = [structuredClone(d.ANALISE_A), structuredClone(d.ANALISE_B)];
let saldo = d.CREDITOS.saldo;
let perfil: Perfil = { ...d.PERFIL };
let contador = 100;
const novoId = () => `00000000-0000-4000-8000-${String(900000 + contador++).padStart(12, "0")}`;

const pausa = () => new Promise((resolver) => setTimeout(resolver, 150));
const naoEncontrado = () => new ErroApi(404, "Não encontrado");

function zonaOu404(id: string) {
  const zona = d.ZONAS.find((z) => z.id === id);
  if (!zona) throw new ErroApi(404, "Freguesia não encontrada");
  return zona;
}
const imovelOu404 = (id: string) => imoveis.find((i) => i.id === id) ?? (() => { throw new ErroApi(404, "Imóvel não encontrado"); })();
const analiseOu404 = (id: string) => analises.find((a) => a.id === id) ?? (() => { throw new ErroApi(404, "Análise não encontrada"); })();

/** O mesmo que `exigir_dados_de_mercado` do backend: sem dados da freguesia, 409. */
function exigirDados(imovel: Imovel) {
  const est = d.estimativaDoImovel(imovel);
  if (est.venda_eur_m2 === null && est.renda_eur_m2 === null) {
    throw new ErroApi(409, "Sem dados de mercado para esta freguesia");
  }
}

/** Contributo válido para as estatísticas: €/m² dentro dos intervalos do backend. */
function validar(c: ContributoIn): string | null {
  const eur = c.valor / c.area_m2;
  const [min, max] = c.tipo === "renda" ? [1, 50] : [500, 30000];
  if (eur >= min && eur <= max) return null;
  const unidade = c.tipo === "renda" ? "€/m² por mês" : "€/m²";
  return `Fica registado, mas não conta para a estimativa: o valor (${eur.toFixed(2)} ${unidade}) está fora do intervalo de ${c.tipo} aceite, entre ${min} e ${max} ${unidade}.`;
}

/** Responde a um pedido à API a partir dos dados de exemplo. `params` são os da página (ex.: `?exemplo_ia=falha`). */
export async function responderExemplo(caminho: string, metodo: string, corpo: unknown, params: URLSearchParams): Promise<unknown> {
  await pausa();
  const [rota, query = ""] = caminho.split("?");
  const partes = rota.replace(/^\/api\//, "").split("/");
  const [recurso, id, sub, extra] = partes;
  const b = corpo as Corpo;

  if (recurso === "zonas") {
    if (!id) return d.ZONAS;
    zonaOu404(id);
    if (sub === "contributos") return d.contributosDaZona(id);
    return { zona: d.ZONAS.find((z) => z.id === id), estimativa: d.estimativaDaZona(id) };
  }

  if (recurso === "imoveis") {
    if (!id) {
      if (metodo === "POST") {
        const dados = b as unknown as ImovelIn;
        zonaOu404(dados.zona_id);
        const imovel: Imovel = { ...dados, id: novoId(), criado_em: new Date().toISOString() };
        imoveis.push(imovel);
        return imovel;
      }
      return imoveis;
    }
    const imovel = imovelOu404(id);
    // ?exemplo_imovel=falha: o GET do imóvel falha (para ver o aviso com «Tentar de novo» nas páginas da análise)
    if (!sub && params.get("exemplo_imovel") === "falha") throw new ErroApi(0, MSG_SEM_REDE);
    if (sub === "estimativa") return d.estimativaDoImovel(imovel);
    if (sub === "pressupostos") {
      exigirDados(imovel);
      return d.pressupostosDoImovel(imovel);
    }
    return imovel;
  }

  if (recurso === "analises") {
    if (!id) {
      if (metodo === "POST") {
        const pedido = b as unknown as { imovel_id: string; pressupostos: Pressupostos };
        const imovel = imovelOu404(pedido.imovel_id);
        exigirDados(imovel);
        const efetivo = params.get("exemplo_saldo") === "0" ? 0 : saldo;
        if (efetivo < CUSTO_ANALISE) throw new CreditosInsuficientes("Créditos insuficientes");
        saldo -= CUSTO_ANALISE;
        const modelo = imovel.id === d.IMOVEL_B.id ? d.ANALISE_B : d.ANALISE_A;
        const nova: Analise = { ...structuredClone(modelo), id: novoId(), imovel_id: imovel.id, pressupostos: pedido.pressupostos, estimativa: d.estimativaDoImovel(imovel), explicacao: null, criado_em: new Date().toISOString() };
        analises.unshift(nova);
        return nova;
      }
      const filtro = new URLSearchParams(query).get("imovel_id");
      return analises.filter((a) => !filtro || a.imovel_id === filtro);
    }
    const analise = analiseOu404(id);
    if (sub === "simular") return analise.resultado; // o exemplo devolve o resultado guardado
    if (sub === "explicacao") {
      if (analise.explicacao !== null) return { explicacao: analise.explicacao };
      if (params.get("exemplo_ia") === "falha") return { explicacao: null };
      analise.explicacao = d.EXPLICACAO;
      return { explicacao: d.EXPLICACAO };
    }
    if (sub === "perguntas") return { resposta: params.get("exemplo_ia") === "falha" ? null : d.RESPOSTA };
    return analise;
  }

  if (recurso === "contributos") {
    const c = b as unknown as ContributoIn;
    zonaOu404(c.zona_id);
    const antes = d.estimativaDaZona(c.zona_id);
    const motivo = validar(c);
    const conta = motivo === null;
    const campo = c.tipo === "venda" ? "comparaveis_venda" : "comparaveis_renda";
    const flag = c.tipo === "venda" ? "dados_insuficientes_venda" : "dados_insuficientes_renda";
    const fonte = c.tipo === "venda" ? "fonte_venda" : "fonte_renda";
    const n = antes[campo] + 1;
    const depois = conta ? { ...antes, [campo]: n, [flag]: n < 5, [fonte]: d.fonteDe(c.tipo, n) } : antes;
    const criado: ContributoCriado = { id: novoId(), antes, depois, conta, motivo };
    return criado;
  }

  if (recurso === "creditos") {
    if (id === "checkout") {
      // ?exemplo_checkout=503 (não configurado) | 502 (indisponível) | cancelado; senão, sucesso com o crédito a chegar 4 s depois (o webhook)
      const modo = params.get("exemplo_checkout");
      if (modo === "503") throw new ErroApi(503, "Pagamentos não configurados");
      if (modo === "502") throw new ErroApi(502, "Pagamentos indisponíveis");
      if (modo === "cancelado") return { url: "/creditos?estado=cancelado" };
      const pacote = d.CREDITOS.pacotes.find((p) => p.id === (b as { pacote_id?: string }).pacote_id);
      if (pacote) setTimeout(() => (saldo += pacote.creditos), 4000);
      return { url: "/creditos?estado=sucesso" };
    }
    return { ...d.CREDITOS, saldo: params.get("exemplo_saldo") === "0" ? 0 : saldo };
  }

  if (recurso === "perfil") {
    if (metodo === "PUT") perfil = { ...(b as unknown as Perfil) };
    // ?exemplo_perfil=vazio: perfil por preencher (para ver o redirecionamento para o onboarding)
    if (metodo === "GET" && params.get("exemplo_perfil") === "vazio") return { situacao: null, prioridade: null } satisfies Perfil;
    return perfil;
  }

  void extra;
  throw naoEncontrado();
}
