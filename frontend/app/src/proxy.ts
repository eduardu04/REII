import { NextResponse, type NextRequest } from "next/server";
import { clerkMiddleware } from "@clerk/nextjs/server";
import { CLERK_ATIVO } from "@/lib/sessao";

const ePublica = (caminho: string) => /^\/(entrar|registar)(\/|$)/.test(caminho);

// Com Clerk: tudo exige sessão, menos /entrar e /registar. Sem chave: deixa passar tudo e o Clerk nunca é chamado.
export default CLERK_ATIVO
  ? clerkMiddleware(async (auth, req: NextRequest) => {
      if (ePublica(req.nextUrl.pathname)) return;
      const { userId } = await auth();
      if (!userId) {
        const entrar = new URL("/entrar", req.url);
        entrar.searchParams.set("voltar", req.nextUrl.pathname + req.nextUrl.search);
        return NextResponse.redirect(entrar);
      }
    })
  : () => NextResponse.next();

export const config = {
  matcher: [
    // tudo menos os ficheiros internos do Next e os estáticos (imagens, fontes, etc.)
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
