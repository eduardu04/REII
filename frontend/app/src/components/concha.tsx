"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useState, type ReactNode } from "react";
import { Icone, type NomeIcone } from "@/components/icone";
import { AAcordarGlobal } from "@/lib/acordar";
import { PerfilProvider, useEntradaNoOnboarding } from "@/lib/perfil";
import { SaldoProvider, useSaldo } from "@/lib/saldo";
import { MODO_EXEMPLO } from "@/lib/sessao";
import { TopoProvider, useTopo } from "@/lib/topo";

const ITENS: { href: string; texto: string; icone: NomeIcone; exato?: boolean; separar?: boolean }[] = [
  { href: "/", texto: "Os meus imóveis", icone: "home", exato: true },
  { href: "/analise/nova", texto: "Nova análise", icone: "plus" },
  { href: "/analises", texto: "Análises", icone: "chart" },
  { href: "/relatorios", texto: "Relatórios", icone: "file" },
  { href: "/contribuir", texto: "Contribuir", icone: "arrowup" },
  { href: "/creditos", texto: "Créditos", icone: "coins", separar: true },
  { href: "/conta", texto: "Conta", icone: "sliders" },
];

function textoSaldo(n: number) {
  return `${n} ${n === 1 ? "crédito" : "créditos"}`;
}

function Navegacao({ aoNavegar }: { aoNavegar?: () => void }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Principal" className="nav">
      {ITENS.map((item) => {
        const ativo = item.exato ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={aoNavegar}
            aria-current={ativo ? "page" : undefined}
            className={`${ativo ? "is-on" : ""} ${item.separar ? "mt-4 !rounded-t-none border-t border-line-2 pt-4 !h-[52px]" : ""}`}
          >
            <Icone nome={item.icone} />
            <span className="flex-1">{item.texto}</span>
          </Link>
        );
      })}
    </nav>
  );
}

function Logotipo() {
  return (
    <Link href="/" className="flex items-center gap-3" aria-label="REII · Os meus imóveis">
      <Image src="/brand/reii-logo.svg" alt="" width={72} height={23} className="h-6 w-auto" priority />
      <span className="hidden text-xs font-medium leading-tight text-muted md:block">
        Real Estate
        <br />
        Investment
        <br />
        Intelligence
      </span>
    </Link>
  );
}

interface Migalha {
  texto: string;
  href?: string;
}

const SUBPAGINAS_ANALISE: Record<string, string> = {
  detalhes: "Detalhes",
  calculos: "Cálculos financeiros",
  zona: "Zona e valorização",
  mercado: "Mercado comparativo",
  relatorio: "Relatório",
};

/** As migalhas da barra superior, a partir do caminho; `imovel` é o título do imóvel quando a página já o carregou. */
function migalhasDe(pathname: string, imovel: string | null): Migalha[] {
  const raiz: Migalha = { texto: "Os meus imóveis", href: "/" };
  const partes = pathname.split("/").filter(Boolean);
  if (partes.length === 0) return [{ texto: "Os meus imóveis" }];
  if (pathname === "/analise/nova") return [raiz, { texto: "Nova análise" }];
  if (partes[0] === "imoveis" && partes.length === 3) {
    const passo = partes[2] === "estimativa" ? "Estimativa de mercado" : "Pressupostos";
    return [raiz, { texto: imovel ?? "Nova análise" }, { texto: passo }];
  }
  if (partes[0] === "analises" && partes.length >= 2) {
    const sub = partes[2];
    const nome = imovel ?? "Análise";
    if (!sub) return [raiz, { texto: nome }, { texto: "Resultados" }];
    return [raiz, { texto: nome, href: `/analises/${partes[1]}` }, { texto: SUBPAGINAS_ANALISE[sub] ?? "Detalhes" }];
  }
  const nomes: Record<string, string> = { analises: "Análises", relatorios: "Relatórios", contribuir: "Contribuir", creditos: "Créditos", conta: "Conta", onboarding: "Começar" };
  return [raiz, { texto: nomes[partes[0]] ?? "REII" }];
}

/** A barra superior (como no «Main» do artefacto): seta de voltar, migalhas com o imóvel e o saldo de créditos. */
function BarraSuperior({ aberto, aoAlternarMenu }: { aberto: boolean; aoAlternarMenu: () => void }) {
  const pathname = usePathname();
  const { imovel } = useTopo();
  const { creditos } = useSaldo();
  const migalhas = migalhasDe(pathname, imovel);
  const voltar = migalhas.length > 1 ? (migalhas[migalhas.length - 2].href ?? "/") : null;
  const ultima = migalhas.length - 1;
  return (
    <header className="top print:hidden">
      {voltar ? (
        <Link href={voltar} className="icon-btn" aria-label="Voltar">
          <Icone nome="left" />
        </Link>
      ) : null}
      <nav aria-label="Onde está" className="crumbs grow">
        {migalhas.map((m, i) => (
          <span key={`${m.texto}-${i}`} className={`items-center gap-2 ${i === ultima ? "flex min-w-0" : "hidden md:flex"}`}>
            {i > 0 ? <Icone nome="chev" tamanho={16} className="hidden md:block" /> : null}
            {i === ultima ? (
              <b className="truncate text-base md:text-sm" aria-current="page">
                {m.texto}
              </b>
            ) : m.href ? (
              <Link href={m.href}>{m.texto}</Link>
            ) : (
              <span>{m.texto}</span>
            )}
          </span>
        ))}
      </nav>
      <Link
        href="/creditos"
        aria-label={creditos ? `Saldo: ${textoSaldo(creditos.saldo)}. Ver créditos` : "Ver créditos"}
        className="inline-flex shrink-0 items-center gap-2 rounded-full border border-line bg-background px-3 py-1.5 text-sm font-semibold text-ink hover:border-primary-500"
      >
        <Icone nome="coins" tamanho={16} className="text-rent" />
        <span className="num">{creditos ? textoSaldo(creditos.saldo) : "…"}</span>
      </Link>
      <button
        type="button"
        aria-expanded={aberto}
        aria-controls="menu-principal"
        aria-label={aberto ? "Fechar o menu" : "Abrir o menu"}
        onClick={aoAlternarMenu}
        className="icon-btn boxed md:hidden"
      >
        <Icone nome={aberto ? "x" : "menu"} />
      </button>
    </header>
  );
}

/** A concha do app: barra lateral (em ecrãs pequenos, um menu), barra superior, faixa de exemplo e aviso «a acordar». */
export function Concha({ children }: { children: ReactNode }) {
  return (
    <SaldoProvider>
      <PerfilProvider>
        <TopoProvider>
          {/* usePathname() é dinâmico nas rotas com [id]: sem Suspense o build não pré-renderiza (o fallback mostra a página, para ela não ficar de fora da casca estática) */}
          <Suspense fallback={<main className="mx-auto w-full max-w-6xl px-4 py-8 md:px-8">{children}</main>}>
            <ConchaVisivel>{children}</ConchaVisivel>
          </Suspense>
        </TopoProvider>
      </PerfilProvider>
    </SaldoProvider>
  );
}

const FAIXA_EXEMPLO = (
  <div role="status" className="bg-sell-soft px-4 py-2 text-center text-xs font-semibold text-sell">
    Dados de exemplo (só em desenvolvimento)
  </div>
);

function ConchaVisivel({ children }: { children: ReactNode }) {
  const [aberto, setAberto] = useState(false);
  const pathname = usePathname();
  useEntradaNoOnboarding(pathname);
  // O onboarding ocupa o ecrã todo, sem barra lateral (como no PDF).
  if (pathname === "/onboarding") {
    return (
      <div className="flex min-h-screen flex-col">
        {MODO_EXEMPLO ? FAIXA_EXEMPLO : null}
        <AAcordarGlobal />
        <div className="flex-1">{children}</div>
      </div>
    );
  }
  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <aside
        id="menu-principal"
        className={`${aberto ? "fixed inset-0 z-40 block overflow-y-auto" : "hidden"} print:hidden bg-background px-4 py-4 md:sticky md:inset-auto md:top-0 md:z-auto md:block md:h-screen md:w-62 md:shrink-0 md:overflow-visible md:border-r md:border-line-2 md:py-6`}
      >
        <div className="mb-6 flex items-center justify-between px-2">
          <Logotipo />
          <button type="button" aria-label="Fechar o menu" onClick={() => setAberto(false)} className="icon-btn boxed md:hidden">
            <Icone nome="x" />
          </button>
        </div>
        <Navegacao aoNavegar={() => setAberto(false)} />
      </aside>
      <div className="flex min-w-0 flex-1 flex-col bg-page print:bg-white">
        <div className="print:hidden">{MODO_EXEMPLO ? FAIXA_EXEMPLO : null}</div>
        <BarraSuperior aberto={aberto} aoAlternarMenu={() => setAberto((a) => !a)} />
        <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-6 md:px-8 md:py-8 print:max-w-none print:p-0">
          <div className="print:hidden">
            <AAcordarGlobal />
          </div>
          {children}
        </main>
      </div>
    </div>
  );
}
