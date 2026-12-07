import { Suspense } from "react";
import { ZonaPasso } from "@/components/zona-passo";

export default function Pagina() {
  return (
    <Suspense>
      <ZonaPasso />
    </Suspense>
  );
}
