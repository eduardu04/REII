import { howSteps } from "@/content/how";
import { Steps } from "@/features/home/sections/steps";

/** 2 · Os 4 passos: a mesma demonstração animada do Início, com os textos desta página. */
export function HowSteps() {
  return <Steps data={howSteps} background="bg-white" id="passos" />;
}
