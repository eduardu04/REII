/**
 * Configuração global do site público do REII.
 * `signInUrl` e `signUpUrl` apontam para o login e o registo da app (MVP).
 * Definir `NEXT_PUBLIC_APP_URL` (sem barra final) quando houver domínio;
 * sem a variável, ficam em "#".
 */
const appUrl = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/+$/, "");

export const siteConfig = {
  name: "REII",
  tagline: "Real Estate Investment Intelligence",
  description: "Vender ou arrendar? O REII põe os dois caminhos lado a lado, com fontes, datas e explicações simples. A decisão é sempre sua.",
  signInUrl: appUrl ? `${appUrl}/entrar` : "#",
  signUpUrl: appUrl ? `${appUrl}/registar` : "#",
  // TODO(equipa): endereço de apoio por confirmar.
  supportEmail: "ajuda@reii.pt",
  nav: [
    { label: "Como funciona", href: "/como-funciona" },
    { label: "Para quem é", href: "/para-quem" },
    { label: "Preços", href: "/precos" },
    { label: "Sobre nós", href: "/sobre" },
  ],
  /** Fontes usadas no MVP. Idealista e CASAFARI estão previstas, dependentes de licença. */
  sources: ["INE", "Banco de Portugal (BPstat)", "Contributos dos utilizadores"],
} as const;

export const ctaLabel = "Analisar o meu imóvel";
