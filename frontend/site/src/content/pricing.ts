/**
 * Copy e valores da página Preços. Modelo: pagamento por uso, com pacotes de créditos pré-pagos (sem subscrição).
 * A estimativa de mercado é grátis; a análise completa gasta 19 créditos (docs/MVP.md). Os pacotes compram-se
 * num checkout da Stripe, em modo de teste no MVP.
 *
 * TODO(equipa): os valores em euros dos pacotes ainda não estão definidos. Enquanto `pricesAnnounced` for `false`,
 * o site mostra só os créditos de cada pacote e «Preço a anunciar» (Preços, calculadora, Para quem é).
 * Quando houver decisão, preencher `price` em cada pacote e passar a flag a `true`.
 */

/** `false` esconde os valores em euros em todo o site. */
export const pricesAnnounced = false;

export const priceTbaLabel = "Preço a anunciar";

/** Créditos por operação. */
export const costs = {
  analysis: 19,
} as const;

export type PackId = "uma" | "familia" | "investidor";

export type Pack = {
  id: PackId;
  name: string;
  audience: string;
  credits: number;
  /** Em euros. Só aparece com `pricesAnnounced`. */
  price: number | null;
  /** Cabeçalho da lista (padrão dos planos: "Inclui" ou "Tudo do X, mais"). */
  includesTitle: string;
  /** O que o pacote entrega, a começar pela quantidade. */
  items: string[];
  /** Destacado no desenho (cartão branco). Não quer dizer «o mais escolhido». */
  featured?: boolean;
};

export const packs: Pack[] = [
  {
    id: "uma",
    name: "Uma análise",
    audience: "Para uma casa",
    credits: 19,
    price: null,
    includesTitle: "Inclui",
    items: [
      "1 análise completa de um imóvel",
      "Vender hoje e arrendar, lado a lado",
      "VAL, TIR, Cash-on-Cash, DSCR e renda de equilíbrio",
      "Três cenários: conservador, central e otimista",
      "Simulação dos pressupostos, sem gastar créditos",
      "Explicação e perguntas à IA sobre a análise",
    ],
  },
  {
    id: "familia",
    name: "Família",
    audience: "Para 2 ou 3 casas",
    credits: 64,
    price: null,
    featured: true,
    includesTitle: "Tudo da Uma análise, mais",
    items: ["3 análises completas", "7 créditos de sobra", "Todas as análises guardadas na mesma conta"],
  },
  {
    id: "investidor",
    name: "Investidor",
    audience: "Para quem tem vários imóveis",
    credits: 150,
    price: null,
    includesTitle: "Tudo do Família, mais",
    items: ["7 análises completas", "17 créditos de sobra"],
  },
];

export const packById = (id: PackId) => packs.find((p) => p.id === id)!;

/** Para quantas análises completas dá o pacote. */
export const analysesIn = (p: Pack) => Math.floor(p.credits / costs.analysis);

/** O preço do pacote, ou «Preço a anunciar» enquanto os valores não estiverem definidos. */
export function packPriceLabel(p: Pack, format: (n: number) => string): string {
  return pricesAnnounced && p.price !== null ? format(p.price) : priceTbaLabel;
}

export const pricingPacks = {
  title: "Pague só o que usar.",
  lead: "Sem mensalidades nem fidelização. Compra um pacote de créditos e usa-o quando precisar, numa casa ou em várias.",
  facts: ["Estimativa de mercado grátis", `Análise completa: ${costs.analysis} créditos`, "Sem subscrição", "Fatura com NIF"],
  tbaNote: "Os valores dos pacotes ainda estão a ser definidos. No MVP, os pagamentos estão em modo de teste e não há cobranças reais.",
};

export const pricingTable = {
  title: "Quanto custa cada operação.",
  lead: "Antes de confirmar uma análise, a app mostra quantos créditos vai gastar.",
  rows: [
    {
      id: "quick",
      name: "Estimativa de mercado",
      includes: "Valor do imóvel hoje e renda provável, com a fonte e a data.",
      credits: 0,
    },
    {
      id: "analysis",
      name: "Análise completa",
      includes: "Vender hoje e arrendar lado a lado: VAL, TIR, Cash-on-Cash, DSCR, renda de equilíbrio, três cenários e explicação pela IA.",
      credits: costs.analysis,
    },
    {
      id: "simulate",
      name: "Rever e simular",
      includes: "Ver uma análise já feita, mudar os pressupostos para simular e fazer perguntas à IA sobre a análise.",
      credits: 0,
    },
  ],
};

export const pricingCalculator = {
  title: "Não sabe de quantos créditos precisa?",
  lead: "Diga quantas casas quer analisar. Nós sugerimos o pacote e mostramos a conta em créditos.",
};

export const pricingValue = {
  title: "O que uma análise lhe mostra",
  before: "No exemplo do T2 na Sé Nova, arrendar 5 anos e vender no fim vale mais",
  middle: "em dinheiro de hoje do que vender já. Para fazer a mesma conta com a sua casa, a análise completa gasta",
  credits: costs.analysis,
  npv: 41_800,
  note: "Valores de demonstração do exemplo, no cenário central e sem dados fiscais (IRS e IMI não incluídos). O valor é o VAL de arrendar: a diferença face a vender hoje, descontada à taxa de juro do crédito à habitação.",
};

export const pricingFaq = {
  title: "Perguntas sobre créditos e pagamento",
  lead: "Outra dúvida? Escreva-nos para",
  items: [
    {
      q: "Há alguma coisa grátis?",
      a: "Sim. A estimativa de mercado (valor hoje e renda provável, com fonte e data) é grátis. Só a análise completa gasta créditos.",
    },
    {
      q: "Quanto custa cada pacote?",
      a: "Os valores em euros ainda estão a ser definidos. Os créditos de cada pacote já estão fixados: 19, 64 e 150.",
    },
    {
      q: "Uma conta nova já tem créditos?",
      a: "Não. Uma conta nova começa com 0 créditos. Pode fazer a estimativa de mercado na mesma e comprar um pacote quando quiser a análise completa.",
    },
    {
      q: "Como se paga?",
      a: "Num checkout da Stripe, que trata os dados do cartão: o REII não os vê nem os guarda. No MVP, a Stripe está em modo de teste e não há pagamentos reais.",
    },
    { q: "Emitem fatura com NIF?", a: "Sim. Indica o NIF no pagamento." },
    {
      q: "Posso usar os créditos nas casas da família?",
      a: "Sim. Os créditos são da sua conta e pode usá-los em qualquer imóvel, seu ou da família.",
    },
  ],
};

export const pricingCta = {
  title: "Comece pela sua casa.",
  lead: "A estimativa de mercado é grátis. Só escolhe um pacote quando quiser a análise completa.",
};
