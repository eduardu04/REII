import type { Metadata } from "next";
import { Manrope } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import { AcordarProvider } from "@/lib/acordar";
import { aspetoClerk, localizacaoClerk } from "@/lib/clerk-aspeto";
import { CLERK_ATIVO } from "@/lib/sessao";
import "./globals.css";

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "REII · Vender ou arrendar",
  description: "MVP do REII: compara vender e arrendar o seu imóvel, com os números e os pressupostos à vista.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  const conteudo = <AcordarProvider>{children}</AcordarProvider>;
  return (
    <html lang="pt-PT" className={`${manrope.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        {/* Sem chave do Clerk, o ClerkProvider nem se monta (é isso que impede o «keyless mode»). */}
        {CLERK_ATIVO ? (
          <ClerkProvider localization={localizacaoClerk} appearance={aspetoClerk} signInUrl="/entrar" signUpUrl="/registar">
            {conteudo}
          </ClerkProvider>
        ) : (
          conteudo
        )}
      </body>
    </html>
  );
}
