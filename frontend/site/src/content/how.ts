/**
 * Copy da página Como funciona.
 * As regras seguem docs/motor.md e backend/app/{estimate,finance,fiscal}.py.
 * Números do exemplo T2 Coimbra: valores de demonstração.
 */

export const howHero = {
  title: "Cada número tem uma origem. Mostramos todas.",
  lead: "De onde vêm os dados, como fazemos as contas e onde estão os limites da análise.",
  anchors: [
    { label: "Os 4 passos", href: "#passos" },
    { label: "As fontes", href: "#fontes" },
    { label: "As contas", href: "#contas" },
    { label: "Os limites", href: "#limites" },
    { label: "Privacidade", href: "#privacidade" },
  ],
};

export const howSteps = {
  title: "Os 4 passos de uma análise.",
  lead: "O mesmo percurso que vai fazer na app, passo a passo.",
  items: [
    {
      title: "Caracterização",
      text: "Freguesia, tipologia, área e estado de conservação: novo, bom ou para obras.",
    },
    {
      title: "Pressupostos",
      text: "Prazo de 3, 5, 10 ou 15 anos. Os valores por omissão vêm do INE e do Banco de Portugal, cada um com a sua origem, e pode mudar qualquer um.",
    },
    {
      title: "Estimativa de mercado",
      text: "Valor hoje e renda provável, com a fonte e a data. Se a freguesia tiver poucos contributos, a app avisa e usa o INE.",
    },
    {
      title: "Resultados",
      text: "Vender hoje e arrendar lado a lado, em três cenários, com a renda de equilíbrio e a explicação da IA.",
    },
  ],
};

export const howSources = {
  title: "De onde vêm os dados.",
  lead: "Fontes públicas e contributos dos utilizadores. Cada valor diz de onde veio e a que período se refere.",
  items: [
    {
      name: "INE",
      text: "Valor mediano das vendas por m² (indicador 0012234) e das rendas por m² (indicador 0012600), por freguesia.",
    },
    {
      name: "Banco de Portugal",
      text: "BPstat, série 12904069: a taxa de juro das novas operações de crédito à habitação. É a taxa de desconto por omissão.",
    },
    {
      name: "Contributos",
      text: "Vendas e rendas reais registadas pelos utilizadores. Na freguesia, contam a partir de 5, dos últimos 24 meses.",
    },
  ],
  callout: {
    strong: "Poucos dados? Dizemos-lho.",
    text: "Com menos de 5 contributos válidos, a estimativa usa o INE e aparece como «dados insuficientes». Os anúncios da Idealista e da CASAFARI estão previstos, mas dependem de licença.",
  },
  caption: "Assim aparecem as fontes em cada análise",
};

export const howMath = {
  title: "As contas, em português simples.",
  lead: "Os indicadores de um analista, explicados. O nome técnico fica entre parênteses.",
  items: [
    {
      value: "5,6 %",
      unit: "ao ano",
      label: "Rentabilidade anual",
      tech: "(TIR)",
      text: "A taxa a que arrendar e vender no fim rende, comparada com vender hoje.",
    },
    {
      value: "41 800 €",
      label: "Ganho em dinheiro de hoje",
      tech: "(VAL)",
      text: "Quanto vale hoje arrendar e vender no fim, face a vender já, descontado à taxa de juro do crédito à habitação.",
    },
    {
      value: "1 050 €",
      unit: "/mês",
      label: "Renda de equilíbrio",
      text: "A renda com que arrendar e vender hoje empatam. Abaixo dela, vender hoje compensa mais.",
    },
    {
      value: "CoC e DSCR",
      label: "Rendimento do 1.º ano (Cash-on-Cash) e cobertura do crédito (DSCR)",
      text: "O que rende o 1.º ano face ao valor de vender hoje e, se indicar a prestação, se as rendas a cobrem.",
    },
  ],
  note: "Valores de demonstração do exemplo T2 na Sé Nova, Coimbra, sem dados fiscais. O IRS das rendas e das mais-valias entra se indicar o regime e a taxa marginal; o IMI, se indicar o VPT.",
};

export const howScenarios = {
  title: "Três cenários, não uma única previsão.",
  lead: "Ninguém sabe ao certo como o mercado vai estar daqui a 5 anos. Por isso mostramos três hipóteses, e pode ver cada uma.",
  items: [
    {
      name: "Conservador",
      text: "Valorização anual e ocupação 1 ponto abaixo do cenário central.",
      value: 355_000,
      color: "#8b938f",
    },
    {
      name: "Central",
      text: "A valorização do INE e a ocupação dos pressupostos.",
      value: 372_000,
      color: "#0f4c45",
    },
    {
      name: "Otimista",
      text: "Valorização anual e ocupação 1 ponto acima do cenário central.",
      value: 391_000,
      color: "#b4532a",
    },
  ],
  chartTitle: "Valor do imóvel daqui a 5 anos, por cenário",
  chartNote: "Valor do T2 na Sé Nova daqui a 5 anos, em cada cenário. Hoje vale 320 000 €. Valores de demonstração.",
};

export const howTurning = {
  title: "Três cenários e o ponto em que a resposta muda.",
  lead: "Três hipóteses para o mercado e a renda de equilíbrio: abaixo dela, vender hoje compensa mais do que arrendar.",
  context: "No exemplo do T2 na Sé Nova, com os pressupostos do cenário central:",
  min: 800,
  max: 1400,
  turning: 1050,
  rent: 1200,
  notes: [
    {
      strong: "Margem de 150 € por mês.",
      text: "A renda pode descer cerca de 12 % antes de a resposta mudar.",
    },
    {
      strong: "Se não tiver a certeza da renda,",
      text: "é este o número a confirmar primeiro, por exemplo junto de uma agência da zona.",
    },
  ],
};

export const howAssistant = {
  title: "O que o assistente faz, e o que não faz.",
  lead: "Usa inteligência artificial para explicar a análise. Os números vêm sempre do motor de cálculo; a IA não os calcula.",
  does: [
    "Explica cada número e de onde veio",
    "Traduz termos como VAL e TIR",
    "Responde a perguntas sobre a sua análise",
    "Diz o que ficou de fora e porquê",
  ],
  doesNot: [
    "Não calcula nem altera números",
    "Não decide nem recomenda por si",
    "Não substitui um avaliador ou um contabilista",
    "Não garante resultados",
  ],
  caption: "O assistente, ao lado de cada análise",
};

export const howConfidence = {
  title: "Quando os dados são poucos, dizemos.",
  lead: "A estimativa da freguesia segue sempre as mesmas três regras.",
  factors: [
    {
      title: "Contam os contributos válidos",
      text: "Da mesma freguesia e do mesmo tipo (venda ou renda), dos últimos 24 meses e com um €/m² plausível.",
    },
    {
      title: "A partir de 5, usamos os contributos",
      text: "O valor é a mediana dos €/m² e o intervalo vai do 1.º ao 3.º quartil, × área × fator do estado.",
    },
    {
      title: "Com menos de 5, usamos o INE",
      text: "O valor é a mediana do INE, o intervalo é de ±10 % e a estimativa aparece como «dados insuficientes».",
    },
  ],
  levelsTitle: "Base da estimativa",
  levels: [
    { label: "5 ou mais contributos", filled: 5 },
    { label: "INE, com aviso de poucos dados", filled: 2 },
    { label: "Sem dados: não há estimativa", filled: 0 },
  ],
  levelsNote: "Com poucos dados, a análise mostra o aviso e diz de onde veio o valor.",
  excluded: {
    title: "O que fica fora da análise",
    lead: "Algumas coisas não entram nas contas, ou só entram se nos der os dados. Se pesam no seu caso, fale com um especialista.",
    items: [
      {
        title: "Impostos sem dados",
        text: "O IRS das rendas e das mais-valias entra se indicar o regime e a taxa marginal; o IMI, se indicar o VPT. Sem isso, a análise avisa que ficaram de fora.",
      },
      {
        title: "Obras grandes",
        text: "Contamos a manutenção anual (9 €/m² por omissão), mas não remodelações.",
      },
      {
        title: "Alojamento local",
        text: "A análise é para arrendamento de longa duração. O alojamento local está previsto para mais tarde.",
      },
      {
        title: "Zonas fora do piloto",
        text: "Para já, o MVP funciona numa zona-piloto em Lisboa.",
      },
    ],
  },
};

export const howPrivacy = {
  title: "Os dados do seu imóvel são seus.",
  lead: "Pedimos só o que é preciso para a análise, e dizemos para que serve.",
  items: [
    {
      title: "O que guardamos",
      text: "Os dados do imóvel que introduz, as análises que faz e os contributos que regista, ligados à sua conta.",
    },
    {
      title: "Para quê",
      text: "Para poder rever as suas análises e simular outros pressupostos quando quiser.",
    },
    {
      title: "O que nunca fazemos",
      text: "Não vendemos nem passamos os seus dados a agentes ou imobiliárias. A IA recebe os números da análise, nunca o seu nome nem o seu email.",
    },
  ],
};

export const howCta = {
  title: "Agora que sabe como funciona, veja com a sua casa.",
  lead: "Os mesmos 4 passos, com os dados do seu imóvel.",
};
