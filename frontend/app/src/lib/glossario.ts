// Glossário: o que cada termo técnico quer dizer, em palavras simples, para o «i» ao lado do termo (<Termo>).
// As explicações seguem as fórmulas do motor (docs/motor.md, backend/app/finance.py e fiscal.py).
// Regras: no máximo 2 frases curtas, sem jargão, a dizer para que serve na decisão vender ou arrendar. Sem números inventados.
import { LIMIAR_CONTRIBUTOS } from "./rotulos";

export interface EntradaGlossario {
  /** O termo como aparece no ecrã (vai para o «O que é …?» do botão). */
  nome: string;
  /** A explicação. */
  texto: string;
}

export const GLOSSARIO = {
  // --- Indicadores (Resultados, Cálculos, Os meus imóveis) -------------------------------------------------
  valor_liquido: {
    nome: "Valor líquido hoje",
    texto:
      "O dinheiro que lhe fica se vender hoje: o preço de venda menos os custos de venda e o imposto sobre a mais-valia (quando se consegue estimar). É o ponto de partida com que se compara arrendar.",
  },
  val: {
    nome: "VAL",
    texto:
      "Quanto arrendar lhe rende a mais (ou a menos) do que vender hoje, com tudo em dinheiro de hoje: as rendas dos próximos anos e a venda no fim, menos o que deixa de receber hoje. Se for positivo, arrendar compensa mais; se for negativo, compensa vender.",
  },
  tir: {
    nome: "TIR",
    texto:
      "A rentabilidade por ano que arrendar lhe dá, contando com o dinheiro que deixa de receber por não vender hoje. Se for maior do que a taxa de desconto, arrendar compensa mais do que vender.",
  },
  cash_on_cash: {
    nome: "Cash-on-Cash",
    texto:
      "O que as rendas lhe deixam no primeiro ano, já sem despesas e impostos, em percentagem do valor líquido que receberia se vendesse hoje. Mostra quanto rende por ano o dinheiro que fica «preso» na casa.",
  },
  dscr: {
    nome: "DSCR",
    texto:
      "Quantas vezes as rendas de um ano, já sem despesas, pagam as prestações do crédito à habitação desse ano. Acima de 1, as rendas chegam para a prestação; abaixo de 1, tem de pôr dinheiro do seu bolso.",
  },
  nao_aplicavel: {
    nome: "Não aplicável",
    texto: "Este indicador não faz sentido nesta opção ou com os dados que indicou, por isso não se calcula.",
  },
  cenarios: {
    nome: "Cenários",
    texto:
      "As contas de arrendar refeitas com hipóteses mais pessimistas (conservador) e mais otimistas: só mudam a valorização anual e a taxa de ocupação. Mostram quanto o resultado depende dessas hipóteses.",
  },
  renda_equilibrio: {
    nome: "Renda de equilíbrio",
    texto:
      "A renda mensal com que arrendar e vender ficam empatados (o VAL fica a zero). Abaixo dela compensa vender; acima, compensa arrendar.",
  },
  fluxos_caixa: {
    nome: "Fluxos de caixa",
    texto:
      "O dinheiro que entra (positivo) ou sai (negativo) em cada ano, em cada opção. É com estes valores que se calculam o VAL e a TIR.",
  },

  // --- Pressupostos ---------------------------------------------------------------------------------------
  valor_venda: {
    nome: "Valor de venda hoje",
    texto: "O preço por que conseguiria vender a casa hoje. À partida é o valor estimado a partir dos preços da freguesia; pode mudá-lo.",
  },
  renda_mensal: {
    nome: "Renda mensal",
    texto: "A renda que cobraria ao inquilino por mês. À partida é a renda estimada a partir das rendas da freguesia; pode mudá-la.",
  },
  ocupacao: {
    nome: "Taxa de ocupação",
    texto: "A parte do ano em que a casa está arrendada e a pagar renda; o resto são meses vazios entre inquilinos. Só as rendas desses meses entram nas contas.",
  },
  manutencao_anual: {
    nome: "Manutenção anual",
    texto: "O que conta gastar por ano em obras e reparações para manter a casa em condições. Sai das rendas em cada ano.",
  },
  condominio_mensal: {
    nome: "Condomínio mensal",
    texto: "A quota do condomínio que paga por mês enquanto a casa for sua. Sai das rendas em cada ano.",
  },
  custos_venda: {
    nome: "Custos de venda",
    texto: "O que paga para vender a casa, como a comissão da imobiliária e o IVA. Desconta-se ao vender hoje e à venda no fim do arrendamento.",
  },
  taxa_desconto: {
    nome: "Taxa de desconto",
    texto:
      "O juro que usamos para passar dinheiro futuro para dinheiro de hoje, porque um euro daqui a uns anos vale menos do que um euro hoje. À partida é o juro do crédito à habitação (Banco de Portugal): quanto mais alto, menos valem hoje as rendas futuras.",
  },
  valorizacao_anual: {
    nome: "Valorização anual",
    texto: "Quanto se espera que o preço da casa suba (ou desça) em cada ano. Serve para estimar por quanto a venderia no fim do arrendamento.",
  },
  horizonte: {
    nome: "Horizonte",
    texto: "Durante quantos anos arrendaria a casa antes de a vender. As contas de arrendar terminam com essa venda.",
  },
  prestacao_credito: {
    nome: "Prestação do crédito",
    texto: "O que paga por mês ao banco pelo crédito à habitação, se o tiver. Só serve para calcular o DSCR: não entra nas outras contas.",
  },
  origem: {
    nome: "Origem",
    texto: "De onde vem cada valor: de uma fonte pública, dos preços registados na freguesia, de um valor por omissão do REII ou indicado por si.",
  },

  // --- Impostos -------------------------------------------------------------------------------------------
  irs_rendas: {
    nome: "IRS sobre as rendas",
    texto:
      "O imposto sobre o que as rendas lhe deixam depois das despesas. Na taxa autónoma paga uma taxa fixa; no englobamento as rendas somam-se ao seu rendimento e pagam à sua taxa marginal.",
  },
  taxa_marginal: {
    nome: "Taxa marginal de IRS",
    texto: "A taxa de IRS do escalão mais alto em que cai o seu rendimento. Usa-se para estimar o IRS das rendas no englobamento e o imposto sobre a mais-valia.",
  },
  imi: {
    nome: "IMI",
    texto: "O imposto que paga todos os anos à Câmara por ser dono da casa, calculado a partir do VPT. Entra nas despesas de cada ano de arrendamento.",
  },
  vpt: {
    nome: "VPT",
    texto: "O valor da casa para as Finanças, que vem na caderneta predial (não é o preço de mercado). Serve para calcular o IMI.",
  },
  imposto_selo: {
    nome: "Imposto do Selo",
    texto: "Um imposto pago uma só vez ao fazer o contrato de arrendamento, calculado sobre uma renda mensal. Nas contas entra só no primeiro ano.",
  },
  mais_valia: {
    nome: "Mais-valia",
    texto:
      "O ganho de vender a casa por mais do que lhe custou, já sem os custos de compra e de venda. Metade desse ganho soma-se ao seu rendimento e paga IRS à sua taxa marginal.",
  },
  mais_valia_saldo: {
    nome: "Saldo",
    texto: "O preço de venda menos o que pagou pela casa e os custos de compra e de venda. Se for negativo, não há imposto a pagar.",
  },
  mais_valia_englobar: {
    nome: "A englobar",
    texto: "A parte do ganho que se soma ao seu rendimento para o IRS: metade do saldo, quando é positivo.",
  },

  // --- Mercado e zona -------------------------------------------------------------------------------------
  estimativa: {
    nome: "Valor estimado",
    texto:
      "O valor típico da freguesia por m², ajustado à área e ao estado da sua casa. O «entre … e …» mostra a margem à volta desse valor.",
  },
  eur_m2: {
    nome: "€/m²",
    texto: "O preço a dividir pela área, em metros quadrados. Serve para comparar casas de tamanhos diferentes.",
  },
  serie_ine: {
    nome: "Série do INE",
    texto: "Os preços de venda por m² na freguesia, publicados pelo Instituto Nacional de Estatística período a período. Mostra como os preços têm evoluído.",
  },
  valorizacao_zona: {
    nome: "Valorização anual média",
    texto:
      "Quanto subiu, em média por ano, o preço de venda por m² na freguesia nos últimos 5 anos, segundo o INE. É a valorização anual que usamos à partida nas contas.",
  },
  contributos: {
    nome: "Contributos",
    texto: `Preços de venda e de renda registados na freguesia por utilizadores e fontes públicas, sem dizer quem. Com ${LIMIAR_CONTRIBUTOS} ou mais válidos do mesmo tipo, a estimativa usa-os; com menos, usa a referência do INE.`,
  },
} as const satisfies Record<string, EntradaGlossario>;

export type ChaveTermo = keyof typeof GLOSSARIO;
