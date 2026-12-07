import { Suspense } from "react";
import { ResultadosPasso } from "@/components/resultados-passo";

export default function Resultados() {
  return (
    <Suspense>
      <ResultadosPasso />
    </Suspense>
  );
}
