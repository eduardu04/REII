/**
 * Copy das páginas Sobre nós e Contactos.
 * Factos: README.md, docs/MVP.md e docs/arquitetura.md. A equipa e os cargos foram dados pela equipa.
 */

export const aboutHero = {
  label: "Sobre nós",
  title: "Um projeto de estudantes do Iscte para quem tem de decidir o que fazer a uma casa.",
  lead: "O REII (Real Estate Investment Intelligence) é o projeto de grupo de sete estudantes do Iscte, nas unidades curriculares de CVPBT (Grupo 11) e GPTSI (Grupo 9), no ano letivo de 2026/27.",
};

export const aboutWhy = {
  title: "Porque criámos o REII.",
  lead: "Quem tem uma casa e não sabe se a deve vender ou arrendar ouve muitas opiniões: do agente imobiliário, da família, dos anúncios. Mas ninguém compara as duas opções com os mesmos números. Foi isso que quisemos fazer.",
  principles: [
    {
      title: "Independente",
      text: "Cobramos a análise, não a decisão. Não recebemos comissões de agentes nem de gestores de arrendamento: venda ou arrende, para nós é igual.",
    },
    {
      title: "Transparente",
      text: "Cada valor mostra a fonte e o período a que se refere. Quando os dados da freguesia são poucos, a análise diz-lho.",
    },
    {
      title: "Explicado",
      text: "O motor de cálculo faz as contas e a IA explica-as em linguagem simples. A IA não calcula números nem decide por si.",
    },
  ],
};

export const team = {
  title: "A equipa.",
  lead: "Sete pessoas, cada uma com uma área, a trabalhar no mesmo produto.",
  members: [
    { name: "Francisco Cabral", role: "Project Manager", area: "Coordenação e cronograma" },
    { name: "Vicente Viela", role: "Product Owner", area: "Produto e entrevistas" },
    { name: "Eduardo Carvalho", role: "Backend e IA", area: "API, motores e assistente" },
    { name: "Miguel Quinta", role: "Análise de dados e financeira", area: "Dados e motor financeiro" },
    { name: "Fredson Munguambe", role: "Frontend e experiência do utilizador", area: "Interface e testes" },
    { name: "Manuel Vidal", role: "Gestor de documentação", area: "Concorrência e relatório" },
    { name: "Mauro Fortes", role: "Marketing e comunicação", area: "Site e comunicação" },
  ],
};

export const howWeWork = {
  title: "Como trabalhamos.",
  items: [
    { name: "Jira", text: "As tarefas, os responsáveis e os prazos de cada entrega." },
    { name: "Confluence", text: "Os requisitos, as decisões e a documentação do projeto." },
    { name: "GitHub", text: "O código. Cada alteração entra por pull request e é revista antes de chegar ao ramo principal." },
  ],
};

export const status = {
  title: "Em que ponto estamos.",
  now: {
    title: "Agora: o MVP",
    items: [
      "Análise numa zona-piloto em Lisboa",
      "Estimativa de mercado com dados do INE e contributos dos utilizadores",
      "Vender hoje e arrendar lado a lado, com cenários, simulação e explicação pela IA",
      "Contas de utilizador e pacotes de créditos, com pagamentos em modo de teste",
    ],
  },
  next: {
    title: "A seguir",
    items: ["Pagamentos reais", "Relatório em PDF", "Mais zonas", "Mais tarde, o alojamento local"],
  },
};

export const aboutContact = {
  title: "Fale connosco.",
  lead: "Dúvidas sobre o REII, sobre os seus dados ou sobre o projeto: escreva-nos.",
};

export const contact = {
  title: "Contactos",
  lead: "Escreva-nos para o endereço de apoio. Diga-nos o assunto, para a mensagem chegar mais depressa a quem pode responder.",
  subjects: [
    { title: "Apoio e dúvidas", text: "Como funciona a análise, os créditos ou a sua conta." },
    { title: "Dados pessoais", text: "Pedidos de acesso, correção ou apagamento dos seus dados." },
    { title: "Projeto e parcerias", text: "O projeto académico, a equipa e propostas de colaboração." },
  ],
  links: {
    title: "Talvez já tenha a resposta",
    items: [
      { label: "Perguntas frequentes", href: "/#perguntas" },
      { label: "Preços e créditos", href: "/precos" },
      { label: "Privacidade", href: "/privacidade" },
    ],
  },
};
