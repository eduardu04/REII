from uuid import UUID

from app.repo import MemoryRepo
from app.schemas import Ponto


def test_guardar_zona_devolve_o_mesmo_id_para_o_mesmo_codigo():
    repo = MemoryRepo()
    id1 = repo.guardar_zona("1A0110601", "Alvalade", "Lisboa", True)
    id2 = repo.guardar_zona("1A0110601", "Alvalade (novo nome)", "Lisboa", False)
    assert isinstance(id1, UUID)
    assert id1 == id2
    zonas = repo.listar_zonas()
    assert len(zonas) == 1
    assert zonas[0] == {
        "id": id1,
        "nome": "Alvalade (novo nome)",
        "concelho": "Lisboa",
        "codigo_ine": "1A0110601",
        "piloto": False,
    }


def test_guardar_zona_codigos_diferentes_dao_ids_diferentes():
    repo = MemoryRepo()
    a = repo.guardar_zona("1A0110601", "A", "Lisboa", True)
    b = repo.guardar_zona("1A0110602", "B", "Lisboa", True)
    assert a != b
    assert repo.obter_zona(b)["nome"] == "B"


def test_guardar_indicadores_faz_upsert_e_devolve_ordenado_por_periodo():
    repo = MemoryRepo()
    zid = repo.guardar_zona("1A0110601", "A", "Lisboa", True)
    repo.guardar_indicadores(
        zid,
        "venda_mediana_eur_m2",
        [Ponto(periodo="2025T2", valor=5000), Ponto(periodo="2025T1", valor=4900)],
        "https://exemplo.pt/ine",
    )
    repo.guardar_indicadores(
        zid, "venda_mediana_eur_m2", [Ponto(periodo="2025T2", valor=5100)], "https://exemplo.pt/ine"
    )
    ind = repo.indicadores(zid)
    assert ind["venda_mediana_eur_m2"] == [
        Ponto(periodo="2025T1", valor=4900),
        Ponto(periodo="2025T2", valor=5100),
    ]
    assert ind["renda_mediana_eur_m2"] == []


def test_guardar_parametro_faz_upsert_por_parametro_e_ano():
    repo = MemoryRepo()
    repo.guardar_parametro(2026, "imi_taxa", 0.3, "%", "https://exemplo.pt/imi")
    repo.guardar_parametro(2026, "imi_taxa", 0.35, "%", "https://exemplo.pt/imi")
    repo.guardar_parametro(2026, "selo", 0.8, "%", "https://exemplo.pt/selo")
    repo.guardar_parametro(2025, "imi_taxa", 0.3, "%", "https://exemplo.pt/imi")
    assert repo.parametros(2026) == {"imi_taxa": 0.35, "selo": 0.8}
    assert repo.parametros(2025) == {"imi_taxa": 0.3}
