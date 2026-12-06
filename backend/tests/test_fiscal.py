from datetime import date

import pytest

from app.fiscal import (
    PARAMETROS_2026,
    base_categoria_f,
    imi,
    imposto_selo_arrendamento,
    irs_categoria_f,
    mais_valia,
    receita_renda,
)
from scripts.parametros_2026 import importar


def test_ct01_imi():
    assert imi(150000, 0.003) == pytest.approx(450, abs=0.005)


def test_imi_sem_vpt_e_none():
    assert imi(None, 0.003) is None


def test_ct02_vacancia():
    assert receita_renda(900, 11) == pytest.approx(9900, abs=0.005)


def test_ct03_categoria_f():
    assert base_categoria_f(9900, 1900) == pytest.approx(8000, abs=0.005)
    assert irs_categoria_f(8000, "autonoma", 0.25, None) == pytest.approx(2000, abs=0.005)


def test_base_categoria_f_nunca_negativa():
    assert base_categoria_f(1000, 3000) == 0


def test_ct04_selo():
    assert imposto_selo_arrendamento(900) == pytest.approx(90, abs=0.005)


def test_ct05_mais_valia():
    r = mais_valia(250000, 160000, date(2010, 1, 1), 10000, None)
    assert r is not None
    assert r.saldo == pytest.approx(80000, abs=0.005)
    assert r.a_englobar == pytest.approx(40000, abs=0.005)
    assert r.imposto is None


def test_mais_valia_com_taxa_marginal():
    r = mais_valia(250000, 160000, date(2010, 1, 1), 10000, 0.35)
    assert r is not None
    assert r.imposto == pytest.approx(14000, abs=0.005)


def test_ct06_sem_aquisicao():
    assert mais_valia(250000, None, None, 0, 0.35) is None
    assert mais_valia(250000, 160000, None, 0, 0.35) is None
    assert mais_valia(250000, None, date(2010, 1, 1), 0, 0.35) is None


def test_mais_valia_negativa_nao_tributa():
    r = mais_valia(100000, 160000, date(2010, 1, 1), 5000, 0.35)
    assert r is not None
    assert r.saldo == pytest.approx(-65000, abs=0.005)
    assert r.a_englobar == 0
    assert r.imposto == 0


def test_ct07_sem_regime_nao_aplica_taxa():
    assert irs_categoria_f(8000, "nao_estimar", 0.25, None) is None


def test_englobamento_sem_taxa_marginal_e_none():
    assert irs_categoria_f(8000, "englobamento", 0.25, None) is None


def test_englobamento_com_taxa_marginal():
    assert irs_categoria_f(8000, "englobamento", 0.25, 0.35) == pytest.approx(2800, abs=0.005)


def test_parametros_2026_grava_os_5(repo):
    importar(repo)
    gravados = repo.parametros(2026)
    assert gravados == {
        "imi_taxa_lisboa": 0.003,
        "selo_arrendamento": 0.10,
        "irs_taxa_autonoma_rendas": 0.25,
        "mais_valia_englobamento": 0.5,
        "custos_venda_pct": 0.0615,
    }
    assert set(PARAMETROS_2026) == set(gravados)
    assert all(p.unidade == "fração" and p.fonte_url.startswith("http") for p in PARAMETROS_2026.values())
