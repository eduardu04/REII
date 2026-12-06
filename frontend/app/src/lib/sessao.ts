// Constantes do build que decidem o modo do app. Lidas uma vez, ao nível do módulo (nunca dentro de componentes).

/** Com a chave pública do Clerk definida, o login está ativo. Sem ela, o Clerk nunca é chamado (não há «keyless mode»). */
export const CLERK_ATIVO = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY);

/** Só em `next dev` com NEXT_PUBLIC_DADOS_EXEMPLO=1: o `api()` responde com os dados de `src/lib/exemplo/`. */
export const MODO_EXEMPLO = process.env.NODE_ENV === "development" && process.env.NEXT_PUBLIC_DADOS_EXEMPLO === "1";

/** Caminho seguro para voltar depois de entrar: só rotas do próprio app. */
export function rotaSegura(voltar: string | null | undefined): string {
  if (!voltar || !voltar.startsWith("/") || voltar.startsWith("//") || voltar.startsWith("/\\")) return "/";
  return voltar;
}
