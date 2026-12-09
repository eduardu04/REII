/**
 * Copy das páginas legais: Privacidade e Aviso legal.
 * Só com factos de docs/arquitetura.md, docs/MVP.md, backend/app/ia.py e da migração da base de dados.
 *
 * TODO(equipa): estas páginas têm de ser revistas pela equipa (e, se possível, por alguém com formação
 * jurídica) antes de o site ser publicado. Falta também confirmar o endereço de contacto (siteConfig.supportEmail).
 */

export type LegalSection = { title: string; paragraphs?: string[]; items?: string[] };

export type LegalPageContent = {
  title: string;
  lead: string;
  updated: string;
  sections: LegalSection[];
};

export const privacy: LegalPageContent = {
  title: "Privacidade",
  lead: "Que dados guardamos, para que servem, quem os trata connosco e que direitos tem.",
  updated: "9 de dezembro de 2026",
  sections: [
    {
      title: "Que dados guardamos",
      items: [
        "Conta: o nome e o email ficam no Clerk, o serviço de autenticação. Na nossa base de dados guardamos só o identificador que o Clerk nos dá, o saldo de créditos e, se responder, o perfil (a sua situação e o que mais pesa na decisão). O perfil é opcional.",
        "Imóveis e análises: os dados que introduz sobre cada imóvel (freguesia, tipologia, área, estado e os dados fiscais que quiser indicar) e as análises que faz.",
        "Contributos: os valores de venda ou de renda que registar, com a área e a data.",
        "Pagamentos: o identificador da sessão de pagamento da Stripe e o pacote comprado, para carregar os créditos uma só vez.",
      ],
    },
    {
      title: "Para que servem",
      items: [
        "Para fazer as análises e as poder rever e simular mais tarde, na sua conta.",
        "Para gerir o saldo de créditos e os pagamentos.",
        "Os contributos entram, sem o seu nome, na estimativa da freguesia, e só contam quando há pelo menos 5.",
        "Não vendemos os seus dados nem os passamos a agentes ou imobiliárias.",
      ],
    },
    {
      title: "Quem trata os dados connosco",
      items: [
        "Clerk: autenticação (nome, email e sessão).",
        "Supabase: a base de dados, na região da União Europeia.",
        "Vercel: aloja o site e a app.",
        "Render: aloja a API, que faz as contas e fala com a base de dados.",
        "Anthropic: a IA que escreve as explicações. Recebe os números da análise (resultados, pressupostos e estimativa) e, quando faz uma pergunta, o texto da pergunta. Nunca recebe o seu nome, o seu email nem os identificadores da sua conta, do imóvel ou da análise.",
        "Stripe: o checkout dos pagamentos. Os dados do cartão são tratados pela Stripe; o REII não os vê nem os guarda. No MVP, a Stripe está em modo de teste.",
      ],
    },
    {
      title: "Segurança",
      items: [
        "Todas as ligações são feitas por HTTPS.",
        "A base de dados tem segurança ao nível das linhas (RLS) em todas as tabelas. O acesso público só lê dados de referência: zonas, INE, BPstat e parâmetros fiscais.",
        "Imóveis, contributos e análises só são lidos e escritos pela API, com uma chave secreta que não está no código.",
      ],
    },
    {
      title: "Os seus direitos",
      paragraphs: [
        "Nos termos do Regulamento Geral sobre a Proteção de Dados (RGPD), pode pedir o acesso aos seus dados, a correção, o apagamento, a limitação do tratamento e a portabilidade, e opor-se ao tratamento. Para isso, escreva-nos para o endereço da página Contactos, com o assunto «Dados pessoais».",
        "Se entender que os seus dados não foram bem tratados, pode apresentar reclamação à Comissão Nacional de Proteção de Dados (CNPD), em cnpd.pt.",
      ],
    },
  ],
};

export const legalNotice: LegalPageContent = {
  title: "Aviso legal",
  lead: "O que o REII é, o que não é e as regras de utilização.",
  updated: "9 de dezembro de 2026",
  sections: [
    {
      title: "Natureza informativa",
      paragraphs: [
        "O REII é um projeto académico de estudantes do Iscte. As análises são informativas: não são uma avaliação imobiliária certificada nem aconselhamento financeiro, jurídico ou fiscal. A decisão de vender ou arrendar é sempre sua.",
        "Para um crédito à habitação, uma partilha ou uma escritura, continua a precisar de uma avaliação feita por um perito avaliador.",
      ],
    },
    {
      title: "Limites da análise",
      items: [
        "Os valores são estimativas, calculadas com dados públicos e com contributos dos utilizadores. Com menos de 5 contributos na freguesia, a estimativa usa a referência do INE e é assinalada como «dados insuficientes».",
        "Os resultados dependem dos pressupostos, que pode mudar. O motor usa simplificações: por exemplo, a renda é igual em todos os anos e a prestação do crédito só entra no DSCR.",
        "O IRS e o IMI só entram nas contas se indicar os dados necessários (regime, taxa marginal e VPT).",
        "No MVP, a análise só funciona numa zona-piloto em Lisboa.",
        "A explicação escrita pela IA descreve os números do motor e pode conter imprecisões de linguagem. Os números de referência são sempre os do motor.",
      ],
    },
    {
      title: "Créditos e pagamentos",
      items: [
        "A estimativa de mercado é grátis. A análise completa gasta 19 créditos.",
        "Os créditos compram-se em pacotes pré-pagos, sem subscrição, num checkout da Stripe.",
        "No MVP, os pagamentos estão em modo de teste: não há cobranças reais. Os valores dos pacotes em euros ainda não estão definidos.",
      ],
    },
    {
      title: "Fontes de terceiros",
      paragraphs: [
        "Os dados de mercado vêm do Instituto Nacional de Estatística (INE) e a taxa de juro do crédito à habitação vem do Banco de Portugal (BPstat). Cada valor indica a fonte e o período. Estas entidades não estão associadas ao REII nem são responsáveis pelas análises.",
      ],
    },
    {
      title: "Propriedade",
      paragraphs: [
        "O nome REII, o logótipo, os textos e o código do site e da app pertencem à equipa do projeto. As marcas de terceiros referidas pertencem aos respetivos titulares.",
      ],
    },
  ],
};
