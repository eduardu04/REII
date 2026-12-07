import { Suspense } from "react";
import { RelatorioPasso } from "@/components/relatorio-passo";

export default function Pagina() {
  return (
    <Suspense>
      <RelatorioPasso />
    </Suspense>
  );
}
