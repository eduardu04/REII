// Cliente da API do REII. Usa-se no navegador, através de `useApi()` / `useDados()` (lib/use-api.ts).

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

/** Espera entre tentativas e tempo máximo de espera por um servidor a dormir (Render grátis: ~50 s). */
export const INTERVALO_TENTATIVAS_MS = 5_000;
export const LIMITE_ESPERA_MS = 60_000;
const TEMPO_MAXIMO_PEDIDO_MS = 65_000;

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
  /** Tentar de novo sozinho em erro de rede, 502 ou 503. Por omissão: sim em GET e PUT, não em POST. */
  repetir?: boolean;
  /** Chamado com `true` enquanto espera por um servidor a dormir e com `false` no fim. */
  aoAcordar?: (aAcordar: boolean) => void;
}

const dormir = (ms: number) => new Promise<void>((resolver) => setTimeout(resolver, ms));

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

  const inicio = Date.now();
  let acordar = false;
  try {
    for (;;) {
      let res: Response | null = null;
      try {
        res = await fetch(`${API_URL}${caminho}`, { ...pedido, signal: AbortSignal.timeout(TEMPO_MAXIMO_PEDIDO_MS) });
      } catch {
        res = null; // sem rede, servidor desligado ou pedido demasiado longo
      }
      const transitorio = res === null || res.status === 502 || res.status === 503;

      if (!transitorio || !repetir) {
        if (res === null) throw new ErroApi(0, MSG_SEM_REDE);
        return await tratar<T>(res);
      }
      if (Date.now() - inicio + INTERVALO_TENTATIVAS_MS > LIMITE_ESPERA_MS) {
        throw new ErroApi(res?.status ?? 0, MSG_SERVIDOR_NAO_RESPONDE);
      }
      if (!acordar) {
        acordar = true;
        opcoes.aoAcordar?.(true);
      }
      await dormir(INTERVALO_TENTATIVAS_MS);
    }
  } finally {
    if (acordar) opcoes.aoAcordar?.(false);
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
