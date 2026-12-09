import type { PackId } from "@/content/pricing";
import herdei from "@/assets/photos/situacao-herdei.jpg";
import vazio from "@/assets/photos/situacao-imovel-vazio.jpg";
import investidor from "@/assets/photos/situacao-investidor.jpg";
import segundaCasa from "@/assets/photos/situacao-segunda-casa.jpg";

/**
 * Copy da página Para quem é: as quatro situações do Início, cada uma com as perguntas que a pessoa faz,
 * o que o REII lhe mostra e o que continua a precisar de um profissional.
 */

export const audienceHero = {
  title: "Quatro situações em que esta decisão costuma aparecer.",
  lead: "O REII serve a quem tem um imóvel e precisa de decidir entre vender e arrendar. Encontre a sua situação e veja o que a análise lhe mostra.",
};

export type Situation = {
  id: string;
  label: string;
  title: string;
  lead: string;
  image: typeof herdei;
  alt: string;
  questions: string[];
  shows: { title: string; text: string }[];
  limit: string;
  packId: PackId;
};

export const situations: Situation[] = [
  {
    id: "herdei",
    label: "Herdei uma casa",
    title: "Herdou uma casa e a família tem de decidir.",
    lead: "Cada pessoa tem uma opinião. Uma análise com números e fontes ajuda a pôr toda a gente a olhar para a mesma coisa.",
    image: herdei,
    alt: "Sala de jantar de família com caixas por arrumar e chaves em cima da mesa",
    questions: ["Vendemos e dividimos, ou arrendamos?", "Quanto vale a casa hoje?", "Quanto renderia por mês?"],
    shows: [
      { title: "Os dois caminhos lado a lado", text: "Quanto recebe se vender hoje e quanto vale arrendar e vender mais tarde, no mesmo ecrã." },
      { title: "Uma página para mostrar à família", text: "A análise toda numa página, para ler ou imprimir. O relatório em PDF vem a seguir." },
      { title: "A renda de equilíbrio", text: "A renda abaixo da qual vender hoje compensa mais do que arrendar." },
    ],
    limit: "Partilhas, escrituras e impostos da herança continuam a precisar de um advogado ou de um solicitador.",
    packId: "familia",
  },
  {
    id: "segunda-casa",
    label: "Segunda habitação",
    title: "Tem uma segunda casa que usa pouco.",
    lead: "Manter uma casa tem custos todos os anos. Perceba o que ganha e o que perde em cada caminho.",
    image: segundaCasa,
    alt: "Casa de férias caiada, com portadas azuis fechadas e um limoeiro",
    questions: ["Compensa mantê-la?", "Quanto renderia se a arrendasse?", "E se a vender agora?"],
    shows: [
      { title: "Renda provável na zona", text: "Pelos contributos da freguesia ou, com poucos dados, pelo INE, sempre com a fonte e o período." },
      { title: "Custos que contam", text: "Manutenção, condomínio e meses sem inquilino entram nas contas. O IMI e o IRS também, se nos der os dados." },
      { title: "Três cenários", text: "Conservador, central e otimista: valorização e ocupação 1 ponto abaixo ou acima." },
    ],
    limit: "O arrendamento de curta duração (alojamento local) tem regras próprias e não entra nesta análise. Está previsto para mais tarde.",
    packId: "uma",
  },
  {
    id: "imovel-vazio",
    label: "Imóvel vazio",
    title: "Tem um imóvel parado.",
    lead: "Uma casa vazia também custa dinheiro: IMI, condomínio e manutenção. Veja quanto está a deixar de ganhar.",
    image: vazio,
    alt: "Apartamento vazio com chaves e cartas por abrir no parapeito",
    questions: ["Quanto vale como está?", "Quanto renderia arrendado?", "Vale a pena esperar para vender?"],
    shows: [
      { title: "Valor hoje e daqui a 5 anos", text: "Pela evolução dos preços da freguesia no INE nos últimos 5 anos." },
      { title: "Rendimento em dinheiro de hoje", text: "O ganho de arrendar já descontado, explicado em português simples." },
      { title: "O estado da casa conta", text: "Novo, bom ou para obras: o valor ajusta-se em +5 %, 0 % ou −15 %." },
    ],
    limit: "Se a casa precisa de obras grandes, a análise não as orça: conte com um empreiteiro para isso.",
    packId: "uma",
  },
  {
    id: "investidor",
    label: "Sou investidor",
    title: "Tem vários imóveis e quer compará-los.",
    lead: "Os mesmos critérios em todos os imóveis, para ver por onde começar e onde está o dinheiro parado.",
    image: investidor,
    alt: "Três prédios vizinhos com fachadas diferentes numa rua inclinada",
    questions: ["Qual rende mais?", "Qual devo vender primeiro?", "Como evolui cada zona?"],
    shows: [
      { title: "Todos os imóveis num ecrã", text: "Em «Os meus imóveis», cada um com o valor, a renda e a última análise." },
      { title: "Indicadores de analista", text: "VAL, TIR, Cash-on-Cash, DSCR e renda de equilíbrio, com o nome técnico explicado." },
      { title: "Os dados de cada freguesia", text: "Os contributos e a referência do INE que serviram de base a cada estimativa." },
    ],
    limit: "O REII não faz planeamento fiscal nem gere carteiras: para isso, fale com o seu contabilista ou gestor.",
    packId: "investidor",
  },
];

export const audienceNotFor = {
  title: "Quando o REII não é a resposta.",
  lead: "Preferimos dizer já do que deixá-lo descobrir depois de pagar.",
  items: [
    {
      title: "Precisa de uma avaliação certificada",
      text: "Para um crédito à habitação, uma partilha em tribunal ou uma escritura, é preciso um perito avaliador.",
    },
    { title: "Quer que alguém decida por si", text: "O REII mostra os dois caminhos e explica os números. A decisão é sempre sua." },
    { title: "A sua casa fica fora da zona-piloto", text: "Para já, o MVP funciona numa zona-piloto em Lisboa. A estimativa de mercado, que é grátis, mostra logo se há dados." },
  ],
};

export const audienceCta = {
  title: "Encontrou a sua situação? Veja os números da sua casa.",
  lead: "Comece pela morada. Os mesmos 4 passos, seja qual for o seu caso.",
};
