"""Repositório sobre o Supabase (PostgREST): conversão linha ↔ modelo e consultas.

Só o backend o usa, com a chave secreta (ignora RLS). A atomicidade dos créditos
vive nas funções SQL `debitar_creditos` e `creditar_pagamento` (ver a migração).
"""

import logging
from datetime import date
from typing import Any
from uuid import UUID

from postgrest.exceptions import APIError
from pydantic import ValidationError

from app.fontes.bpstat import SERIE_BPSTAT, URL_BPSTAT
from app.repo import Repo, SaldoInsuficiente
from app.schemas import (
    CUSTO_ANALISE,
    Analise,
    ContributoIn,
    Estimativa,
    Imovel,
    ImovelIn,
    Perfil,
    Ponto,
    Pressupostos,
    Resultado,
)

log = logging.getLogger(__name__)

INDICADORES = ("venda_mediana_eur_m2", "renda_mediana_eur_m2")


def _imovel_de_linha(linha: dict[str, Any]) -> Imovel:
    return Imovel.model_validate(linha)


def _analise_de_linha(linha: dict[str, Any]) -> Analise:
    return Analise(
        id=linha["id"],
        imovel_id=linha["imovel_id"],
        pressupostos=Pressupostos.model_validate(linha["entradas"]["pressupostos"]),
        estimativa=Estimativa.model_validate(linha["entradas"]["estimativa"]),
        resultado=Resultado.model_validate(linha["resultado"]),
        explicacao=linha.get("explicacao"),
        criado_em=linha["criado_em"],
    )


def _linha_de_analise(uid: str, a: Analise) -> dict[str, Any]:
    return {
        "id": str(a.id),
        "utilizador_id": uid,
        "imovel_id": str(a.imovel_id),
        "entradas": {
            "pressupostos": a.pressupostos.model_dump(mode="json"),
            "estimativa": a.estimativa.model_dump(mode="json"),
        },
        "resultado": a.resultado.model_dump(mode="json"),
        "explicacao": a.explicacao,
        "creditos": CUSTO_ANALISE,
        "criado_em": a.criado_em.isoformat(),
    }


class SupabaseRepo(Repo):
    def __init__(self, cliente: Any) -> None:
        self._c = cliente

    # Zonas e INE
    def listar_zonas(self) -> list[dict]:
        res = (
            self._c.table("zonas")
            .select("id,nome,concelho,codigo_ine,piloto")
            .order("nome")
            .execute()
        )
        return [{**z, "id": UUID(z["id"])} for z in res.data]

    def obter_zona(self, id: UUID) -> dict | None:
        res = (
            self._c.table("zonas")
            .select("id,nome,concelho,codigo_ine,piloto")
            .eq("id", str(id))
            .execute()
        )
        if not res.data:
            return None
        return {**res.data[0], "id": UUID(res.data[0]["id"])}

    def indicadores(self, zona_id: UUID) -> dict[str, list[Ponto]]:
        res = (
            self._c.table("indicadores_ine")
            .select("indicador,periodo,valor")
            .eq("zona_id", str(zona_id))
            .order("periodo")
            .execute()
        )
        saida: dict[str, list[Ponto]] = {i: [] for i in INDICADORES}
        for linha in res.data:
            saida.setdefault(linha["indicador"], []).append(
                Ponto(periodo=linha["periodo"], valor=float(linha["valor"]))
            )
        return saida

    # Escrita de dados de referência
    def guardar_zona(self, codigo_ine: str, nome: str, concelho: str, piloto: bool) -> UUID:
        res = (
            self._c.table("zonas")
            .upsert(
                {"codigo_ine": codigo_ine, "nome": nome, "concelho": concelho, "piloto": piloto},
                on_conflict="codigo_ine",
            )
            .execute()
        )
        return UUID(res.data[0]["id"])

    def guardar_indicadores(
        self, zona_id: UUID, indicador: str, pontos: list[Ponto], fonte_url: str
    ) -> None:
        if not pontos:
            return
        linhas = [
            {
                "zona_id": str(zona_id),
                "indicador": indicador,
                "periodo": p.periodo,
                "valor": p.valor,
                "fonte_url": fonte_url,
            }
            for p in pontos
        ]
        self._c.table("indicadores_ine").upsert(
            linhas, on_conflict="zona_id,indicador,periodo"
        ).execute()

    def guardar_parametro(
        self, ano: int, parametro: str, valor: float, unidade: str, fonte_url: str
    ) -> None:
        self._c.table("parametros_fiscais").upsert(
            {
                "ano": ano,
                "parametro": parametro,
                "valor": valor,
                "unidade": unidade,
                "fonte_url": fonte_url,
            },
            on_conflict="parametro,ano",
        ).execute()

    # BPstat e parâmetros fiscais
    def ultima_taxa(self) -> Ponto | None:
        res = (
            self._c.table("series_bpstat")
            .select("periodo,valor")
            .eq("serie", SERIE_BPSTAT)
            .order("periodo", desc=True)
            .limit(1)
            .execute()
        )
        if not res.data:
            return None
        return Ponto(periodo=res.data[0]["periodo"], valor=float(res.data[0]["valor"]))

    def guardar_taxa(self, p: Ponto) -> None:
        self._c.table("series_bpstat").upsert(
            {
                "serie": SERIE_BPSTAT,
                "periodo": p.periodo,
                "valor": p.valor,
                "unidade": "%",
                "fonte_url": URL_BPSTAT,
            },
            on_conflict="serie,periodo",
        ).execute()

    def parametros(self, ano: int) -> dict[str, float]:
        res = (
            self._c.table("parametros_fiscais")
            .select("parametro,valor")
            .eq("ano", ano)
            .execute()
        )
        return {linha["parametro"]: float(linha["valor"]) for linha in res.data}

    # Imóveis e contributos
    def criar_imovel(self, uid: str, dados: ImovelIn) -> Imovel:
        linha = {**dados.model_dump(mode="json"), "utilizador_id": uid}
        res = self._c.table("imoveis").insert(linha).execute()
        return _imovel_de_linha(res.data[0])

    def listar_imoveis(self, uid: str) -> list[Imovel]:
        res = (
            self._c.table("imoveis")
            .select("*")
            .eq("utilizador_id", uid)
            .order("criado_em")
            .execute()
        )
        return [_imovel_de_linha(linha) for linha in res.data]

    def obter_imovel(self, uid: str, id: UUID) -> Imovel | None:
        res = (
            self._c.table("imoveis")
            .select("*")
            .eq("utilizador_id", uid)
            .eq("id", str(id))
            .execute()
        )
        return _imovel_de_linha(res.data[0]) if res.data else None

    def criar_contributo(self, c: ContributoIn) -> UUID:
        res = self._c.table("contributos").insert(c.model_dump(mode="json")).execute()
        return UUID(res.data[0]["id"])

    def contributos(self, zona_id: UUID, tipo: str, desde: date) -> list[ContributoIn]:
        res = (
            self._c.table("contributos")
            .select("id,zona_id,tipo,valor,area_m2,tipologia,data_ref,origem,fonte_url")
            .eq("zona_id", str(zona_id))
            .eq("tipo", tipo)
            .gte("data_ref", desde.isoformat())
            .execute()
        )
        validos = []
        for linha in res.data:
            try:
                validos.append(ContributoIn.model_validate(linha))
            except ValidationError:  # uma linha estragada não pode deitar abaixo a estimativa (500)
                log.warning("Contributo %s ignorado: não cumpre o contrato", linha.get("id"))
        return validos

    # Análises
    def criar_analise(self, uid: str, analise: Analise) -> Analise:
        res = self._c.table("analises").insert(_linha_de_analise(uid, analise)).execute()
        return _analise_de_linha(res.data[0])

    def listar_analises(self, uid: str, imovel_id: UUID | None = None) -> list[Analise]:
        consulta = self._c.table("analises").select("*").eq("utilizador_id", uid)
        if imovel_id is not None:
            consulta = consulta.eq("imovel_id", str(imovel_id))
        res = consulta.order("criado_em").execute()
        return [_analise_de_linha(linha) for linha in res.data]

    def obter_analise(self, uid: str, id: UUID) -> Analise | None:
        res = (
            self._c.table("analises")
            .select("*")
            .eq("utilizador_id", uid)
            .eq("id", str(id))
            .execute()
        )
        return _analise_de_linha(res.data[0]) if res.data else None

    def guardar_explicacao(self, uid: str, id: UUID, texto: str) -> None:
        (
            self._c.table("analises")
            .update({"explicacao": texto})
            .eq("utilizador_id", uid)
            .eq("id", str(id))
            .execute()
        )

    # Créditos e pagamentos
    def _garantir_utilizador(self, uid: str) -> None:
        # on conflict do nothing: nunca repõe o saldo de um utilizador existente
        self._c.table("utilizadores").upsert(
            {"id": uid}, on_conflict="id", ignore_duplicates=True
        ).execute()

    def saldo(self, uid: str) -> int:
        self._garantir_utilizador(uid)
        res = self._c.table("utilizadores").select("saldo").eq("id", uid).execute()
        return int(res.data[0]["saldo"])

    def debitar(self, uid: str, n: int) -> int:
        try:
            res = self._c.rpc("debitar_creditos", {"p_uid": uid, "p_n": n}).execute()
        except APIError as erro:
            if "saldo_insuficiente" in (erro.message or ""):
                raise SaldoInsuficiente(uid) from erro
            raise
        return int(res.data)

    def creditar_pagamento(
        self, sessao_stripe: str, uid: str, pacote_id: str, creditos: int
    ) -> bool:
        res = self._c.rpc(
            "creditar_pagamento",
            {
                "p_sessao": sessao_stripe,
                "p_uid": uid,
                "p_pacote": pacote_id,
                "p_creditos": creditos,
            },
        ).execute()
        return bool(res.data)

    # Perfil
    def obter_perfil(self, uid: str) -> Perfil:
        res = (
            self._c.table("utilizadores").select("situacao,prioridade").eq("id", uid).execute()
        )
        return Perfil.model_validate(res.data[0]) if res.data else Perfil()

    def guardar_perfil(self, uid: str, perfil: Perfil) -> None:
        # upsert só com estas colunas: o saldo existente não é tocado
        self._c.table("utilizadores").upsert(
            {"id": uid, "situacao": perfil.situacao, "prioridade": perfil.prioridade},
            on_conflict="id",
        ).execute()
