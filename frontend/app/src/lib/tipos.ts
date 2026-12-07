// Espelho, escrito à mão, dos modelos de `backend/app/schemas.py`.
// Os nomes dos campos são os do JSON (snake_case). UUIDs e datas vão como string.

export type Tipologia = "T0" | "T1" | "T2" | "T3" | "T4" | "T5+";
export type Estado = "novo" | "bom" | "para_obras";
export type TipoContributo = "venda" | "renda";
export type Origem = "utilizador" | "fonte_publica";
export type RegimeIRS = "autonoma" | "englobamento" | "nao_estimar";

export const CUSTO_ANALISE = 19;

// Entradas

export interface ValorPraticado {
  tipo: TipoContributo;
  valor: number;
  data_ref: string;
}

export interface ImovelIn {
  zona_id: string;
  tipologia: Tipologia;
  area_m2: number;
  estado: Estado;
  ano_construcao?: number | null;
  vpt?: number | null;
  valor_aquisicao?: number | null;
  data_aquisicao?: string | null;
  encargos_aquisicao?: number | null;
  valor_praticado?: ValorPraticado | null;
}

export interface Imovel extends ImovelIn {
  id: string;
  criado_em: string;
}

export interface ContributoIn {
  zona_id: string;
  tipo: TipoContributo;
  valor: number;
  area_m2: number;
  tipologia: Tipologia;
  data_ref: string;
  origem?: Origem;
  fonte_url?: string | null;
}

export interface ContributoCriado {
  id: string;
  antes: EstimativaZona;
  depois: EstimativaZona;
  conta: boolean;
  motivo: string | null;
}

export interface Pressupostos {
  valor_venda: number;
  horizonte_anos: 3 | 5 | 10 | 15;
  renda_mensal: number;
  ocupacao: number;
  manutencao_anual: number;
  condominio_mensal: number;
  custos_venda_pct: number;
  taxa_desconto: number;
  valorizacao_anual: number;
  regime_irs: RegimeIRS;
  taxa_marginal_irs: number | null;
  prestacao_mensal_credito: number | null;
  origem: Record<string, string>;
}

// Saídas

export interface Fonte {
  nome: string;
  periodo: string;
  url: string;
}

export interface Ponto {
  periodo: string;
  valor: number;
}

export interface Intervalo {
  minimo: number;
  mediana: number;
  maximo: number;
  eur_m2: number;
}

export interface EstimativaZona {
  zona_id: string;
  venda_eur_m2: number | null;
  renda_eur_m2: number | null;
  comparaveis_venda: number;
  comparaveis_renda: number;
  dados_insuficientes_venda: boolean;
  dados_insuficientes_renda: boolean;
  fonte_venda: Fonte;
  fonte_renda: Fonte;
  valorizacao_anual: number | null;
  serie_venda: Ponto[];
  /** A fonte da série (sempre o INE): indicador, período e ligação. Falta nas análises gravadas antes do campo. */
  fonte_serie_venda?: Fonte | null;
}

export interface Estimativa extends EstimativaZona {
  venda: Intervalo | null;
  renda: Intervalo | null;
}

export interface MaisValia {
  saldo: number | null;
  a_englobar: number | null;
  imposto: number | null;
}

export interface DetalheFiscal {
  imi_anual: number | null;
  selo: number | null;
  irs_rendas_anual: number | null;
  mais_valia_hoje: MaisValia | null;
  mais_valia_fim: MaisValia | null;
}

export interface Estrategia {
  nome: "vender" | "arrendar";
  valor_liquido: number | null;
  val: number | null;
  tir: number | null;
  cash_on_cash: number | null;
  dscr: number | null;
  nao_aplicavel: Record<string, string>;
  fluxos: number[];
}

export interface Cenario {
  nome: "conservador" | "central" | "otimista";
  val: number | null;
  tir: number | null;
}

export interface Resultado {
  vender: Estrategia;
  arrendar: Estrategia;
  renda_equilibrio_mensal: number | null;
  cenarios: Cenario[];
  fiscal: DetalheFiscal;
  avisos: string[];
}

export interface Analise {
  id: string;
  imovel_id: string;
  pressupostos: Pressupostos;
  estimativa: Estimativa;
  resultado: Resultado;
  explicacao: string | null;
  criado_em: string;
}

export interface RespostaExplicacao {
  explicacao: string | null;
}

export interface Pacote {
  id: "uma" | "familia" | "investidor";
  nome: string;
  creditos: number;
  preco_eur: number;
}

export interface Creditos {
  saldo: number;
  pacotes: Pacote[];
}

export interface Perfil {
  situacao: string | null;
  prioridade: string | null;
}

export const PACOTES: Pacote[] = [
  { id: "uma", nome: "Uma análise", creditos: 19, preco_eur: 19 },
  { id: "familia", nome: "Família", creditos: 64, preco_eur: 49 },
  { id: "investidor", nome: "Investidor", creditos: 150, preco_eur: 109 },
];
