"""Contrato da API do MVP: entradas, saídas e constantes partilhadas."""

from datetime import date, datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, Field, HttpUrl, field_validator, model_validator

Tipologia = Literal["T0", "T1", "T2", "T3", "T4", "T5+"]
Estado = Literal["novo", "bom", "para_obras"]
TipoContributo = Literal["venda", "renda"]
Origem = Literal["utilizador", "fonte_publica"]
RegimeIRS = Literal["autonoma", "englobamento", "nao_estimar"]

CUSTO_ANALISE = 19
MAX_ORIGEM_CHAVES = 20
MAX_ORIGEM_VALOR = 200


# --- Entradas ---------------------------------------------------------------


def _validar_data_ref(data_ref: date) -> None:
    """Regra das datas de mercado (R42): nem no futuro nem com mais de 24 meses."""
    if data_ref > date.today():
        raise ValueError("data_ref não pode estar no futuro")
    from app.estimate import (
        inicio_validade,  # import local: estimate importa este módulo
    )

    if data_ref < inicio_validade(date.today()):
        raise ValueError("data_ref não pode ter mais de 24 meses")


class ValorPraticado(BaseModel):
    """RF01A: o preço ou a renda que o proprietário pratica de facto (também vira contributo anónimo).

    É o que está guardado: não revalida a data, que com o tempo passa dos 24 meses.
    """

    tipo: TipoContributo  # venda: preço total; renda: renda mensal
    valor: float = Field(gt=0)
    data_ref: date


class ValorPraticadoIn(ValorPraticado):
    """O que o utilizador envia: a data segue a regra do contributo (R42)."""

    @model_validator(mode="after")
    def _validar(self) -> "ValorPraticadoIn":
        _validar_data_ref(self.data_ref)
        return self


class ImovelIn(BaseModel):
    zona_id: UUID
    tipologia: Tipologia
    area_m2: float = Field(ge=10, le=1000)
    estado: Estado
    ano_construcao: int | None = Field(default=None, ge=1800, le=2026)
    vpt: float | None = Field(default=None, gt=0)
    valor_aquisicao: float | None = Field(default=None, gt=0)
    data_aquisicao: date | None = None
    encargos_aquisicao: float | None = Field(default=None, ge=0)
    valor_praticado: ValorPraticadoIn | None = None

    @model_validator(mode="after")
    def _data_aquisicao_nao_futura(self) -> "ImovelIn":
        if self.data_aquisicao is not None and self.data_aquisicao > date.today():
            raise ValueError("data_aquisicao não pode estar no futuro")
        return self


class Imovel(ImovelIn):
    id: UUID
    criado_em: datetime
    valor_praticado: ValorPraticado | None = None  # já guardado: sem revalidar a data


class ContributoIn(BaseModel):
    zona_id: UUID
    tipo: TipoContributo
    valor: float = Field(gt=0)  # renda: mensal; venda: preço total
    area_m2: float = Field(ge=10, le=1000)
    tipologia: Tipologia
    data_ref: date
    origem: Origem = "utilizador"
    fonte_url: HttpUrl | None = None

    @model_validator(mode="after")
    def _validar(self) -> "ContributoIn":
        _validar_data_ref(self.data_ref)
        if self.origem == "fonte_publica" and self.fonte_url is None:
            raise ValueError("fonte_url é obrigatório quando a origem é fonte_publica")
        return self


class Pressupostos(BaseModel):
    valor_venda: float = Field(gt=0, le=100_000_000)
    horizonte_anos: Literal[3, 5, 10, 15] = 5
    renda_mensal: float = Field(gt=0, le=1_000_000)
    ocupacao: float = Field(default=0.94, ge=0.5, le=1)
    manutencao_anual: float = Field(ge=0)
    condominio_mensal: float = Field(default=0, ge=0)
    custos_venda_pct: float = Field(default=0.0615, ge=0, le=0.15)
    taxa_desconto: float = Field(ge=0, le=0.2)
    valorizacao_anual: float = Field(ge=-0.1, le=0.2)
    regime_irs: RegimeIRS = "nao_estimar"
    taxa_marginal_irs: float | None = Field(default=None, ge=0, le=0.53)
    prestacao_mensal_credito: float | None = Field(default=None, ge=0)
    origem: dict[str, str] = Field(default_factory=dict)

    @field_validator("origem")
    @classmethod
    def _origem_limitada(cls, origem: dict[str, str]) -> dict[str, str]:
        """R47: a origem vai para a IA; sem limite, seria uma porta aberta ao gasto."""
        if len(origem) > MAX_ORIGEM_CHAVES:
            raise ValueError(f"origem não pode ter mais de {MAX_ORIGEM_CHAVES} entradas")
        if any(len(v) > MAX_ORIGEM_VALOR for v in origem.values()):
            raise ValueError(f"cada valor de origem não pode ter mais de {MAX_ORIGEM_VALOR} caracteres")
        return origem


# --- Saídas -----------------------------------------------------------------


class Fonte(BaseModel):
    nome: str
    periodo: str
    url: str


class Ponto(BaseModel):
    periodo: str
    valor: float


class Intervalo(BaseModel):
    minimo: float
    mediana: float
    maximo: float
    eur_m2: float


class EstimativaZona(BaseModel):
    zona_id: UUID
    venda_eur_m2: float | None
    renda_eur_m2: float | None
    comparaveis_venda: int
    comparaveis_renda: int
    dados_insuficientes_venda: bool
    dados_insuficientes_renda: bool
    fonte_venda: Fonte
    fonte_renda: Fonte
    valorizacao_anual: float | None
    serie_venda: list[Ponto]
    # A série é sempre do INE, mesmo quando `fonte_venda` são os contributos; `None` sem série.
    # Por omissão `None`: as análises gravadas antes deste campo continuam a ler-se.
    fonte_serie_venda: Fonte | None = None


class Estimativa(EstimativaZona):
    venda: Intervalo | None
    renda: Intervalo | None


class MaisValia(BaseModel):
    saldo: float | None
    a_englobar: float | None
    imposto: float | None


class DetalheFiscal(BaseModel):
    imi_anual: float | None
    selo: float | None
    irs_rendas_anual: float | None
    mais_valia_hoje: MaisValia | None
    mais_valia_fim: MaisValia | None


class Estrategia(BaseModel):
    nome: Literal["vender", "arrendar"]
    valor_liquido: float | None
    val: float | None
    tir: float | None
    cash_on_cash: float | None
    dscr: float | None
    nao_aplicavel: dict[str, str] = Field(default_factory=dict)
    fluxos: list[float]


class Cenario(BaseModel):
    nome: Literal["conservador", "central", "otimista"]
    val: float | None
    tir: float | None


class Resultado(BaseModel):
    vender: Estrategia
    arrendar: Estrategia
    renda_equilibrio_mensal: float | None
    cenarios: list[Cenario]
    fiscal: DetalheFiscal
    avisos: list[str]


class Analise(BaseModel):
    id: UUID
    imovel_id: UUID
    pressupostos: Pressupostos
    estimativa: Estimativa
    resultado: Resultado
    explicacao: str | None
    criado_em: datetime


class Pacote(BaseModel):
    id: Literal["uma", "familia", "investidor"]
    nome: str
    creditos: int
    preco_eur: int


class Creditos(BaseModel):
    saldo: int
    pacotes: list[Pacote]


class Perfil(BaseModel):
    situacao: str | None = Field(default=None, max_length=200)
    prioridade: str | None = Field(default=None, max_length=200)


PACOTES: list[Pacote] = [
    Pacote(id="uma", nome="Uma análise", creditos=19, preco_eur=19),
    Pacote(id="familia", nome="Família", creditos=64, preco_eur=49),
    Pacote(id="investidor", nome="Investidor", creditos=150, preco_eur=109),
]
