import { Suspense } from "react";
import { CreditosPagina } from "@/components/creditos-pagina";

export default function Creditos() {
  return (
    <Suspense>
      <CreditosPagina />
    </Suspense>
  );
}
