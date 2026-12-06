"""Repositório: contrato (`Repo`) e implementação em memória (`MemoryRepo`)."""

from datetime import date, datetime, timezone
from typing import Protocol
from uuid import UUID, uuid4

from app.schemas import Analise, ContributoIn, Imovel, ImovelIn, Perfil, Ponto


class SaldoInsuficiente(Exception):
    """O utilizador não tem créditos suficientes."""


class Repo(Protocol):
    # Zonas e INE
    def listar_zonas(self) -> list[dict]: ...
    def obter_zona(self, id: UUID) -> dict | None: ...
    def indicadores(self, zona_id: UUID) -> dict[str, list[Ponto]]: ...

    # Escrita de dados de referência (scripts de importação)
    def guardar_zona(self, codigo_ine: str, nome: str, concelho: str, piloto: bool) -> UUID: ...
    def guardar_indicadores(
        self, zona_id: UUID, indicador: str, pontos: list[Ponto], fonte_url: str
    ) -> None: ...
    def guardar_parametro(
        self, ano: int, parametro: str, valor: float, unidade: str, fonte_url: str
    ) -> None: ...

    # BPstat e parâmetros fiscais
    def ultima_taxa(self) -> Ponto | None: ...
    def guardar_taxa(self, p: Ponto) -> None: ...
    def parametros(self, ano: int) -> dict[str, float]: ...

    # Imóveis e contributos
    def criar_imovel(self, uid: str, dados: ImovelIn) -> Imovel: ...
    def listar_imoveis(self, uid: str) -> list[Imovel]: ...
    def obter_imovel(self, uid: str, id: UUID) -> Imovel | None: ...
    def criar_contributo(self, c: ContributoIn) -> UUID: ...
    def contributos(self, zona_id: UUID, tipo: str, desde: date) -> list[ContributoIn]: ...

    # Análises
    def criar_analise(self, uid: str, analise: Analise) -> Analise: ...
    def listar_analises(self, uid: str, imovel_id: UUID | None = None) -> list[Analise]: ...
    def obter_analise(self, uid: str, id: UUID) -> Analise | None: ...
    def guardar_explicacao(self, uid: str, id: UUID, texto: str) -> None: ...

    # Créditos e pagamentos
    def saldo(self, uid: str) -> int: ...
    def debitar(self, uid: str, n: int) -> int: ...
    def creditar_pagamento(
        self, sessao_stripe: str, uid: str, pacote_id: str, creditos: int
    ) -> bool: ...

    # Perfil
    def obter_perfil(self, uid: str) -> Perfil: ...
    def guardar_perfil(self, uid: str, perfil: Perfil) -> None: ...


class MemoryRepo(Repo):
    """Repositório em memória. Existe só para os testes."""

    def __init__(
        self,
        zonas: list[dict] | None = None,
        indicadores: dict[UUID, dict[str, list[Ponto]]] | None = None,
        parametros: dict[int, dict[str, float]] | None = None,
    ) -> None:
        self._zonas = list(zonas or [])
        self._indicadores = {z: {k: list(v) for k, v in i.items()} for z, i in (indicadores or {}).items()}
        self._parametros = {ano: dict(p) for ano, p in (parametros or {}).items()}
        self._taxa: Ponto | None = None
        self._imoveis: dict[str, list[Imovel]] = {}
        self._contributos: list[tuple[ContributoIn, UUID]] = []
        self._analises: dict[str, list[Analise]] = {}
        self._saldos: dict[str, int] = {}
        self._sessoes_creditadas: set[str] = set()
        self._perfis: dict[str, Perfil] = {}

    # Zonas e INE
    def listar_zonas(self) -> list[dict]:
        return list(self._zonas)

    def obter_zona(self, id: UUID) -> dict | None:
        return next((z for z in self._zonas if z["id"] == id), None)

    def indicadores(self, zona_id: UUID) -> dict[str, list[Ponto]]:
        guardados = self._indicadores.get(zona_id, {})
        resultado: dict[str, list[Ponto]] = {"venda_mediana_eur_m2": [], "renda_mediana_eur_m2": []}
        for indicador, pontos in guardados.items():
            resultado[indicador] = sorted(pontos, key=lambda p: p.periodo)
        return resultado

    # Escrita de dados de referência
    def guardar_zona(self, codigo_ine: str, nome: str, concelho: str, piloto: bool) -> UUID:
        existente = next((z for z in self._zonas if z.get("codigo_ine") == codigo_ine), None)
        if existente is not None:
            existente.update(nome=nome, concelho=concelho, piloto=piloto)
            return existente["id"]
        nova = {
            "id": uuid4(),
            "nome": nome,
            "concelho": concelho,
            "codigo_ine": codigo_ine,
            "piloto": piloto,
        }
        self._zonas.append(nova)
        return nova["id"]

    def guardar_indicadores(
        self, zona_id: UUID, indicador: str, pontos: list[Ponto], fonte_url: str
    ) -> None:
        por_periodo = {p.periodo: p for p in self._indicadores.setdefault(zona_id, {}).get(indicador, [])}
        por_periodo.update({p.periodo: p for p in pontos})
        self._indicadores[zona_id][indicador] = list(por_periodo.values())

    def guardar_parametro(
        self, ano: int, parametro: str, valor: float, unidade: str, fonte_url: str
    ) -> None:
        self._parametros.setdefault(ano, {})[parametro] = float(valor)

    # BPstat e parâmetros fiscais
    def ultima_taxa(self) -> Ponto | None:
        return self._taxa

    def guardar_taxa(self, p: Ponto) -> None:
        self._taxa = p

    def parametros(self, ano: int) -> dict[str, float]:
        return dict(self._parametros.get(ano, {}))

    # Imóveis e contributos
    def criar_imovel(self, uid: str, dados: ImovelIn) -> Imovel:
        imovel = Imovel(**dados.model_dump(), id=uuid4(), criado_em=datetime.now(timezone.utc))
        self._imoveis.setdefault(uid, []).append(imovel)
        return imovel

    def listar_imoveis(self, uid: str) -> list[Imovel]:
        return list(self._imoveis.get(uid, []))

    def obter_imovel(self, uid: str, id: UUID) -> Imovel | None:
        return next((i for i in self._imoveis.get(uid, []) if i.id == id), None)

    def criar_contributo(self, c: ContributoIn) -> UUID:
        novo_id = uuid4()
        self._contributos.append((c, novo_id))
        return novo_id

    def contributos(self, zona_id: UUID, tipo: str, desde: date) -> list[ContributoIn]:
        return [
            c
            for c, _ in self._contributos
            if c.zona_id == zona_id and c.tipo == tipo and c.data_ref >= desde
        ]

    # Análises
    def criar_analise(self, uid: str, analise: Analise) -> Analise:
        self._analises.setdefault(uid, []).append(analise)
        return analise

    def listar_analises(self, uid: str, imovel_id: UUID | None = None) -> list[Analise]:
        return [
            a for a in self._analises.get(uid, []) if imovel_id is None or a.imovel_id == imovel_id
        ]

    def obter_analise(self, uid: str, id: UUID) -> Analise | None:
        return next((a for a in self._analises.get(uid, []) if a.id == id), None)

    def guardar_explicacao(self, uid: str, id: UUID, texto: str) -> None:
        analises = self._analises.get(uid, [])
        for i, a in enumerate(analises):
            if a.id == id:
                analises[i] = a.model_copy(update={"explicacao": texto})

    # Créditos e pagamentos
    def saldo(self, uid: str) -> int:
        return self._saldos.get(uid, 0)

    def debitar(self, uid: str, n: int) -> int:
        if self.saldo(uid) < n:
            raise SaldoInsuficiente(uid)
        self._saldos[uid] = self.saldo(uid) - n
        return self._saldos[uid]

    def creditar_pagamento(
        self, sessao_stripe: str, uid: str, pacote_id: str, creditos: int
    ) -> bool:
        if sessao_stripe in self._sessoes_creditadas:
            return False
        self._sessoes_creditadas.add(sessao_stripe)
        self._saldos[uid] = self.saldo(uid) + creditos
        return True

    # Perfil
    def obter_perfil(self, uid: str) -> Perfil:
        return self._perfis.get(uid, Perfil())

    def guardar_perfil(self, uid: str, perfil: Perfil) -> None:
        self._perfis[uid] = perfil
