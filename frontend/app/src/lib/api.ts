// Cliente da API do REII. Usa-se no navegador, através de `useApi()` / `useDados()` (lib/use-api.ts).

/** URL do backend, sem barra final. Vazio (como no `.env.example` copiado) conta como não definido. */
export const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000").replace(/\/+$/, "");

/** Espera entre tentativas e tempo máximo de espera por um servidor a dormir (Render grátis: ~50 s). */
export const INTERVALO_TENTATIVAS_MS = 5_000;
export const LIMITE_ESPERA_MS = 60_000;
const TEMPO_MAXIMO_PEDIDO_MS = 65_000;
/** Uma tentativa sem resposta ao fim disto mostra «A acordar o servidor…» (o Render a acordar não falha: fica pendurado). */
export const ESPERA_ANTES_DO_AVISO_MS = 5_000;

export const MSG_SEM_REDE = "Não foi possível contactar o servidor. Tente de novo.";
export const MSG_SERVIDOR_NAO_RESPONDE = "O servidor não responde. Tente de novo daqui a pouco.";

/** Erro de uma resposta da API (ou de rede, com `status` 0): a mensagem já vem legível, em português. */
export class ErroApi extends Error {
  readonly status: number;
  constructor(status: number, mensagem: string) {
    super(mensagem);
    this.name = "ErroApi";
    this.status = status;
  }
}

/** 402: o saldo não chega para a análise. As páginas levam o utilizador a `/creditos`. */
export class CreditosInsuficientes extends Error {
  constructor(mensagem = "Não tem créditos suficientes.") {
    super(mensagem);
    this.name = "CreditosInsuficientes";
  }
}

export interface OpcoesApi {
  metodo?: "GET" | "POST" | "PUT";
  corpo?: unknown;
  /** Token do Clerk (ou `null` sem sessão / sem Clerk). */
  token: string | null;
  /** Tentar de novo sozinho em erro de rede, 502 ou 503 sem resposta do FastAPI. Por omissão: sim em GET e PUT, não em POST. */
  repetir?: boolean;
  /** Chamado com `true` enquanto espera por um servidor a dormir e com `false` no fim (um `false` por cada `true`). */
  aoAcordar?: (aAcordar: boolean) => void;
}

const dormir = (ms: number) => new Promise<void>((resolver) => setTimeout(resolver, ms));

/** As explicações e respostas da IA podem demorar ~15 s e têm o seu próprio «a preparar»: não ligam o aviso pela demora. */
const avisaPorDemora = (caminho: string) => !/\/(explicacao|perguntas)$/.test(caminho.split("?")[0]);

/** Junta o `detail` da API numa frase: texto simples, ou as `msg` do 422 com o campo à frente. */
function mensagemDoErro(detail: unknown, status: number): string {
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    const partes = detail.map((d: { loc?: unknown[]; msg?: string }) => {
      const campo = (d.loc ?? []).filter((p) => p !== "body" && typeof p === "string").pop();
      return campo ? `${campo}: ${d.msg ?? "valor inválido"}` : (d.msg ?? "valor inválido");
    });
    if (partes.length) return partes.join(" · ");
  }
  return `Erro ${status} do servidor.`;
}

async function lerErro(res: Response): Promise<string> {
  try {
    const json = (await res.json()) as { detail?: unknown };
    return mensagemDoErro(json.detail, res.status);
  } catch {
    return `Erro ${res.status} do servidor.`;
  }
}

/**
 * 502/503 com JSON `{"detail": …}` vem do próprio FastAPI: o servidor está acordado e o erro é outro (ex.: autenticação
 * ou pagamentos por configurar). Esse não se repete. Um 502/503 em HTML ou vazio vem de um intermediário: servidor a acordar.
 */
async function vemDoServidor(res: Response): Promise<boolean> {
  if (!(res.headers.get("content-type") ?? "").includes("json")) return false;
  try {
    const json: unknown = await res.clone().json();
    return typeof json === "object" && json !== null && "detail" in json;
  } catch {
    return false;
  }
}

/** Em `next dev`, ao desistir, diz onde se tentou chegar (ajuda a ver um CORS ou um URL errado). */
function registarDesistencia(caminho: string, motivo: string): void {
  if (process.env.NODE_ENV === "development") console.error(`[api] ${motivo}: ${API_URL}${caminho}`);
}

/** Faz um pedido à API e devolve o JSON. 401 → `/entrar?voltar=…`; 402 → `CreditosInsuficientes`; resto → `ErroApi`. */
export async function api<T>(caminho: string, opcoes: OpcoesApi): Promise<T> {
  const metodo = opcoes.metodo ?? "GET";

  // Dados de exemplo: só em `next dev`. A condição fica escrita aqui para o build de produção deixar de fora o módulo.
  if (process.env.NODE_ENV === "development" && process.env.NEXT_PUBLIC_DADOS_EXEMPLO === "1") {
    const exemplo = await import("./exemplo");
    return exemplo.responderExemplo(caminho, metodo, opcoes.corpo, new URLSearchParams(window.location.search)) as T;
  }

  const repetir = opcoes.repetir ?? metodo !== "POST";
  const headers: Record<string, string> = {};
  if (opcoes.token) headers.Authorization = `Bearer ${opcoes.token}`;
  if (opcoes.corpo !== undefined) headers["Content-Type"] = "application/json";
  const pedido: RequestInit = {
    method: metodo,
    headers,
    body: opcoes.corpo === undefined ? undefined : JSON.stringify(opcoes.corpo),
  };

  // O aviso liga-se no máximo uma vez por pedido e desliga-se sempre (resposta, erro, 401 ou desistência).
  let aAcordar = false;
  const ligarAviso = () => {
    if (aAcordar) return;
    aAcordar = true;
    opcoes.aoAcordar?.(true);
  };
  const desligarAviso = () => {
    if (!aAcordar) return;
    aAcordar = false;
    opcoes.aoAcordar?.(false);
  };

  const inicio = Date.now();
  try {
    for (;;) {
      let res: Response | null = null;
      const temporizador = avisaPorDemora(caminho) ? setTimeout(ligarAviso, ESPERA_ANTES_DO_AVISO_MS) : undefined;
      try {
        res = await fetch(`${API_URL}${caminho}`, { ...pedido, signal: AbortSignal.timeout(TEMPO_MAXIMO_PEDIDO_MS) });
      } catch {
        res = null; // sem rede, CORS, servidor desligado ou pedido demasiado longo
      } finally {
        clearTimeout(temporizador);
      }
      const transitorio = res === null || ((res.status === 502 || res.status === 503) && !(await vemDoServidor(res)));

      if (!transitorio || !repetir) {
        desligarAviso(); // antes de tratar: o 401 deixa a promessa por resolver
        if (res === null) {
          registarDesistencia(caminho, "Sem resposta");
          throw new ErroApi(0, MSG_SEM_REDE);
        }
        return await tratar<T>(res);
      }
      if (Date.now() - inicio + INTERVALO_TENTATIVAS_MS > LIMITE_ESPERA_MS) {
        registarDesistencia(caminho, `Sem resposta ao fim de ${LIMITE_ESPERA_MS / 1000} s`);
        throw new ErroApi(res?.status ?? 0, MSG_SERVIDOR_NAO_RESPONDE);
      }
      ligarAviso();
      await dormir(INTERVALO_TENTATIVAS_MS);
    }
  } finally {
    desligarAviso();
  }
}

const CHAVE_401 = "reii:redirecionamentos-401";
const JANELA_401_MS = 30_000;
const MAX_401_SEGUIDOS = 3;
export const MSG_SESSAO_NAO_ACEITE = "A sessão não foi aceite pelo servidor. Saia e entre de novo; se repetir, avise a equipa.";

/** Regista um redireccionamento por 401 e diz se já vão demasiados nos últimos 30 s (protege de um ciclo /entrar ↔ app). */
function excedeuRedireccionamentos(): boolean {
  try {
    const agora = Date.now();
    const antes = JSON.parse(sessionStorage.getItem(CHAVE_401) ?? "[]") as number[];
    const recentes = antes.filter((t) => agora - t < JANELA_401_MS);
    if (recentes.length + 1 >= MAX_401_SEGUIDOS) return true;
    sessionStorage.setItem(CHAVE_401, JSON.stringify([...recentes, agora]));
  } catch {
    // sem sessionStorage: segue sem proteção
  }
  return false;
}

async function tratar<T>(res: Response): Promise<T> {
  if (res.status === 401) {
    if (typeof window === "undefined") throw new ErroApi(401, "Sessão terminada.");
    // já em /entrar, ou a 3.ª vez em 30 s: não voltar a redirecionar
    if (window.location.pathname.startsWith("/entrar") || excedeuRedireccionamentos()) {
      throw new ErroApi(401, MSG_SESSAO_NAO_ACEITE);
    }
    const rota = window.location.pathname + window.location.search;
    // navegação completa de propósito: deita fora o estado do cliente e leva a página nova ao servidor
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign(`/entrar?voltar=${encodeURIComponent(rota)}`);
    return new Promise<T>(() => {}); // a página vai ser substituída: a promessa não resolve
  }
  if (res.status === 402) throw new CreditosInsuficientes(await lerErro(res));
  if (!res.ok) throw new ErroApi(res.status, await lerErro(res));
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}
