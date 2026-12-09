"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

const CONSULTA = "(prefers-reduced-motion: reduce)";

const DURACAO_MS = 700;
const DESTAQUE_MS = 1200;

const suave = (t: number) => 1 - (1 - t) ** 3; // começa rápido e abranda no fim

/** Quem pediu menos movimento no sistema vê o valor novo logo, sem animação. */
export function useMenosMovimento(): boolean {
  return useSyncExternalStore(
    (avisar) => {
      const m = window.matchMedia(CONSULTA);
      m.addEventListener("change", avisar);
      return () => m.removeEventListener("change", avisar);
    },
    () => window.matchMedia(CONSULTA).matches,
    () => false,
  );
}

/**
 * Um número que, quando muda (ex.: na simulação), sobe ou desce suavemente até ao valor novo e fica destacado um instante:
 * verde se subiu, terracota se desceu. O leitor de ecrã lê só o valor final.
 */
export function NumeroAnimado({ valor, formatar }: { valor: number | null | undefined; formatar: (v: number | null | undefined) => string }) {
  const menosMovimento = useMenosMovimento();
  const [mostrado, setMostrado] = useState(valor);
  const [sentido, setSentido] = useState<"sobe" | "desce" | null>(null);
  const anterior = useRef(valor);
  const quadro = useRef<number | undefined>(undefined);
  const destaque = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    const de = anterior.current;
    anterior.current = valor;
    if (de === valor) return;
    cancelAnimationFrame(quadro.current ?? 0);
    clearTimeout(destaque.current);
    if (de == null || valor == null || menosMovimento) {
      setMostrado(valor);
      return;
    }
    setSentido(valor > de ? "sobe" : "desce");
    destaque.current = setTimeout(() => setSentido(null), DESTAQUE_MS);
    const inicio = performance.now();
    const passo = (agora: number) => {
      const t = Math.min(1, (agora - inicio) / DURACAO_MS);
      setMostrado(de + (valor - de) * suave(t));
      if (t < 1) quadro.current = requestAnimationFrame(passo);
    };
    quadro.current = requestAnimationFrame(passo);
  }, [valor, menosMovimento]);

  useEffect(
    () => () => {
      cancelAnimationFrame(quadro.current ?? 0);
      clearTimeout(destaque.current);
    },
    [],
  );

  const cor = sentido === "sobe" ? "text-rent" : sentido === "desce" ? "text-sell" : "";
  return (
    <span className={`transition-colors duration-500 ${cor}`}>
      <span aria-hidden>{formatar(mostrado)}</span>
      <span className="sr-only">{formatar(valor)}</span>
    </span>
  );
}
