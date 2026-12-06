# Motor da REII

O motor é determinístico e testado. A IA só explica estes números, nunca os calcula.

## Estimativa de mercado

(Tarefa 5)

## Motor financeiro

(Tarefa 5)

## Regras fiscais (REII-34)

Implementadas em `backend/app/fiscal.py` como funções puras, sem arredondamentos (quem mostra é que arredonda). Os parâmetros de 2026 vivem uma só vez em `PARAMETROS_2026` e `backend/scripts/parametros_2026.py` grava-os na tabela `parametros_fiscais`.

### Fórmulas

| Regra | Fórmula | Caso de teste |
|---|---|---|
| IMI | `VPT × taxa`; sem VPT, não se estima | CT-01: 150 000 × 0,003 = 450 |
| Receita de renda | `renda mensal × meses arrendados` (vacância incluída nos meses) | CT-02: 900 × 11 = 9 900 |
| Base da categoria F | `max(rendas − despesas dedutíveis, 0)` | CT-03: 9 900 − 1 900 = 8 000 |
| IRS de rendas, taxa autónoma | `base × 25 %` | CT-03: 8 000 × 0,25 = 2 000 |
| IRS de rendas, englobamento | `base × taxa marginal`; sem taxa marginal, não se estima | |
| IRS sem regime escolhido | não se estima (`None`) | CT-07 |
| Imposto do selo do arrendamento | `renda mensal × 10 %` | CT-04: 900 × 0,10 = 90 |
| Mais-valia, saldo | `realização − aquisição − encargos` (pode ser negativo) | CT-05: 250 000 − 160 000 − 10 000 = 80 000 |
| Mais-valia, a englobar | `50 % × max(saldo, 0)` | CT-05: 40 000 |
| Mais-valia, imposto | `a englobar × taxa marginal`; sem taxa marginal, `None` | CT-05: `None` |
| Mais-valia sem valor ou data de aquisição | não se estima (`None`) | CT-06 |

Regra do motor: os encargos da mais-valia incluem os custos de venda (CIRS 51.º, citado na RF-06 da REII-34).

### Valores por omissão de 2026

Todos são frações (0,003 quer dizer 0,3 %).

| Parâmetro | Valor | Origem |
|---|---|---|
| `imi_taxa_lisboa` | 0,003 | Taxa mínima legal para prédios urbanos, mantida pela Câmara Municipal de Lisboa e aprovada pela Assembleia Municipal em 16/12/2025 ([informacao.lisboa.pt](https://informacao.lisboa.pt/noticias/detalhe/impostos-municipais-nao-aumentam-em-2026)). Confirmada em notícias; falta a deliberação em si no Portal das Finanças, por isso fica **a confirmar** na fonte oficial. |
| `selo_arrendamento` | 0,10 | Código do Imposto do Selo, TGIS, verba 2 |
| `irs_taxa_autonoma_rendas` | 0,25 | CIRS 72.º; REII-34, CT-03 |
| `mais_valia_englobamento` | 0,5 | CIRS 43.º (50 % do saldo entra no englobamento; não é uma taxa de 50 %) |
| `custos_venda_pct` | 0,0615 | Pressuposto da REII: comissão de 5 % + IVA de 23 % (5 % × 1,23) |

### Simplificações

Simplificações: sem coeficientes de desvalorização da moeda nem reinvestimento; sem regimes especiais (CT-07).
