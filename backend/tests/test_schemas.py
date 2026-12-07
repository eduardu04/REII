from datetime import date, timedelta
from uuid import uuid4

import pytest
from pydantic import ValidationError

from app.repo import SaldoInsuficiente
from app.schemas import CUSTO_ANALISE, PACOTES, ContributoIn, ImovelIn, Pressupostos


def _imovel(area: float) -> ImovelIn:
    return ImovelIn(zona_id=uuid4(), tipologia="T2", area_m2=area, estado="bom")


def _contributo(**extra) -> dict:
    base = {
        "zona_id": uuid4(), "tipo": "renda", "valor": 900, "area_m2": 80,
        "tipologia": "T2", "data_ref": date.today(),
    }
    return base | extra


def test_area_fora_do_intervalo_falha():
    for area in (9, 1001):
        with pytest.raises(ValidationError):
            _imovel(area)
    for area in (10, 1000):
        assert _imovel(area).area_m2 == area


def test_contributo_fonte_publica_exige_url():
    with pytest.raises(ValidationError):
        ContributoIn(**_contributo(origem="fonte_publica"))
    ok = ContributoIn(**_contributo(origem="fonte_publica", fonte_url="https://exemplo.pt/x"))
    assert ok.fonte_url is not None


def test_contributo_data_futura_falha():
    with pytest.raises(ValidationError):
        ContributoIn(**_contributo(data_ref=date.today() + timedelta(days=1)))


def test_pressupostos_por_omissao():
    p = Pressupostos(valor_venda=300000, renda_mensal=1000, manutencao_anual=500,
                     taxa_desconto=0.04, valorizacao_anual=0.02)
    assert p.horizonte_anos == 5
    assert p.ocupacao == 0.94
    assert p.regime_irs == "nao_estimar"


def test_pacotes_iguais_ao_site():
    assert [(p.id, p.creditos, p.preco_eur) for p in PACOTES] == [
        ("uma", 19, 19), ("familia", 64, 49), ("investidor", 150, 109),
    ]
    assert CUSTO_ANALISE == 19


def test_memoryrepo_debitar_sem_saldo_lanca(repo):
    with pytest.raises(SaldoInsuficiente):
        repo.debitar("user_1", 19)


def test_memoryrepo_pagamento_duas_vezes_credita_uma(repo):
    assert repo.creditar_pagamento("cs_1", "user_1", "uma", 19) is True
    assert repo.creditar_pagamento("cs_1", "user_1", "uma", 19) is False
    assert repo.saldo("user_1") == 19


def test_pressupostos_origem_limitada():
    base = {
        "valor_venda": 300000, "renda_mensal": 1200, "manutencao_anual": 500, "taxa_desconto": 0.04, "valorizacao_anual": 0.02
    }
    Pressupostos(**base, origem={f"c{i}": "x" * 200 for i in range(20)})
    with pytest.raises(ValidationError, match="20"):
        Pressupostos(**base, origem={f"c{i}": "x" for i in range(21)})
    with pytest.raises(ValidationError, match="200"):
        Pressupostos(**base, origem={"c": "x" * 201})


def test_pressupostos_tetos_de_valor():
    base = {"manutencao_anual": 500, "taxa_desconto": 0.04, "valorizacao_anual": 0.02}
    Pressupostos(valor_venda=100_000_000, renda_mensal=1_000_000, **base)
    with pytest.raises(ValidationError):
        Pressupostos(valor_venda=100_000_001, renda_mensal=1200, **base)
    with pytest.raises(ValidationError):
        Pressupostos(valor_venda=300000, renda_mensal=1_000_001, **base)
