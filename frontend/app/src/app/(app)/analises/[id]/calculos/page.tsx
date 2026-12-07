import { Suspense } from "react";
import { CalculosPasso } from "@/components/calculos-passo";

export default function Calculos() {
  return (
    <Suspense>
      <CalculosPasso />
    </Suspense>
  );
}
