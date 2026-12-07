# Motor da REII

O motor é determinístico e testado. A IA só explica estes números, nunca os calcula.

## Estimativa de mercado

Implementada em `backend/app/estimate.py`, sem arredondamentos (RF02, RF03, NF05).

### €/m² da freguesia (`estimar_zona`)

- **Fontes:** INE `0012234` (venda: valor mediano das vendas, €/m², trimestral, categoria «Total») e INE `0012600` (renda: valor mediano das rendas, €/m² por mês, anual); e os contributos (RF01A).
- **€/m² de um contributo** = `valor / área` (renda: a renda mensal; venda: o preço total).
- **Contributo válido** (`contributo_valido`):
  - o €/m² está no intervalo do tipo, limites incluídos: renda de 1 a 50 €/m², venda de 500 a 30 000 €/m²;
  - a data de referência está entre hoje − 24 meses (o mesmo dia dois anos antes; 29/02 passa a 28/02) e hoje, ambos incluídos.
- Na freguesia só contam os contributos válidos dessa freguesia e desse tipo.
- **€/m² de cada tipo** (venda e renda, cada um por si):

| Contributos válidos | €/m² da freguesia | `dados_insuficientes_*` | `comparaveis_*` | Fonte (`nome`, `periodo`, `url`) |
|---|---|---|---|---|
| 5 ou mais | mediana dos €/m² dos contributos válidos | não | n.º de válidos | «Contributos REII (n=<n>)», «últimos 24 meses», sem link |
| menos de 5, com série do INE | último valor da série do INE (ordenada pelo período) | sim | n.º de válidos | «INE, indicador 0012234» ou «INE, indicador 0012600», o período desse valor, `https://www.ine.pt/xurl/indx/<código>/PT` |
| menos de 5, sem série do INE | sem valor (`None`) | sim | n.º de válidos | «Sem dados», vazio, vazio |

- **Valorização anual** (só na série de venda do INE): o último ponto e o ponto de **5 anos antes, procurado pelo rótulo do período** (2026T2 → 2021T2), não pela posição na série. `valorização = (último / esse) ^ (1/5) − 1`. Se esse ponto não existir, ou algum dos dois valores for ≤ 0, não há valorização (`None`).
- `serie_venda` é a série de venda do INE, ordenada pelo período.

### Valor do imóvel (`estimar_imovel`)

- **Fator de estado:** novo 1,05; bom 1,00; para obras 0,85.
- `eur_m2 = €/m² da freguesia × fator` e `mediana = €/m² da freguesia × fator × área` (venda em euros; renda em euros por mês).
- **Intervalo (mínimo e máximo)**, por um de dois métodos:
  1. **Com contributos** (5 ou mais válidos desse tipo): o 1.º e o 3.º quartis dos €/m² dos contributos válidos, × fator × área. Quartis pelo método «inclusive» (Python `statistics.quantiles(valores, n=4, method="inclusive")`, igual ao `QUARTILE.INC` do Excel).
  2. **Só com o INE:** `mínimo = mediana × 0,9` e `máximo = mediana × 1,1`.
- Sem €/m² da freguesia, não há estimativa desse tipo (`None`) e a análise não se faz.

## Motor financeiro

Implementado em `backend/app/finance.py` (`pressupostos_por_omissao` e `analisar`), com as regras fiscais da secção seguinte (`backend/app/fiscal.py`). Sem arredondamentos: quem mostra é que arredonda. Todas as taxas são frações (0,0298 quer dizer 2,98 %). As taxas fiscais vêm do dicionário `parametros` (as chaves de `PARAMETROS_2026`): `imi_taxa_lisboa`, `selo_arrendamento`, `irs_taxa_autonoma_rendas` e `mais_valia_englobamento`.

### Pressupostos por omissão (`pressupostos_por_omissao`)

Todos se podem mudar; cada um mostra a sua origem (RF11). Sem estimativa de venda ou de renda, não há pressupostos (erro; a API responde 409).

| Pressuposto | Valor por omissão | Origem |
|---|---|---|
| `valor_venda` | mediana da estimativa de venda do imóvel | a fonte da estimativa: «<nome>, <período>» |
| `renda_mensal` | mediana da estimativa de renda do imóvel | a fonte da estimativa: «<nome>, <período>» |
| `manutencao_anual` | 9 € × área | «9 €/m² por ano (F30: 800 € para 88 m²)» |
| `taxa_desconto` | taxa da BPstat (série 12904069, em %) / 100, limitada a [0; 0,2]; sem ela, 0,05 | «BPstat, série 12904069, <AAAA-MM>» ou «Valor por omissão: 5 % (BPstat indisponível)» |
| `valorizacao_anual` | a valorização anual do INE, limitada a [−0,1; 0,2]; sem ela, 0 | «INE 0012234: crescimento médio anual em 5 anos» (com «(limitado ao máximo de 20 %)» ou «(limitado ao mínimo de −10 %)» quando se limita) ou «0 % (série do INE incompleta)» |
| `custos_venda_pct` | 0,0615 (`custos_venda_pct` dos parâmetros) | «Comissão de 5 % + IVA de 23 %» |
| `ocupacao` | 0,94 | «Valor por omissão do REII» |
| `horizonte_anos` | 5 (pode ser 3, 5, 10 ou 15) | «Valor por omissão do REII» |
| `condominio_mensal` | 0 | «Valor por omissão do REII» |
| `regime_irs` | `nao_estimar` | |
| `taxa_marginal_irs`, `prestacao_mensal_credito` | sem valor | |

### Notação

`V` = valor de venda; `R` = renda mensal; `o` = ocupação; `M` = manutenção anual; `C` = condomínio mensal; `c` = custos de venda (`custos_venda_pct`); `g` = valorização anual; `N` = horizonte em anos; `d` = taxa de desconto; `IMI = VPT × imi_taxa_lisboa` (0 sem VPT); `S = R × selo_arrendamento` (o Imposto do Selo do contrato).

### Vender hoje

- Custos de venda = `V × c`.
- Mais-valia de hoje (RF-06, CIRS 51.º): realização `V`; encargos = encargos de aquisição (0 se não indicados) + `V × c`; `saldo = V − valor de aquisição − encargos`; `a englobar = mais_valia_englobamento × max(saldo, 0)`; `imposto = a englobar × taxa marginal`. Sem valor ou data de aquisição, ou sem taxa marginal, o imposto não se estima e conta 0.
- **`valor_liquido = V × (1 − c) − imposto da mais-valia de hoje`**.
- `fluxos = [valor_liquido]`.
- VAL, TIR, Cash-on-Cash e DSCR não se aplicam (`None`), com o motivo em `nao_aplicavel`: «É o ponto de comparação: o valor que recebe hoje» (VAL e TIR); «Ao vender não há rendimento anual: só se aplica a arrendar» (Cash-on-Cash); «Ao vender não há rendas para cobrir a prestação: só se aplica a arrendar» (DSCR).

### Arrendar N anos e vender no fim

Fluxos `F0 … FN`, um por ano, em euros:

- **Ano 0:** `F0 = −valor_liquido de vender` (o que se deixa de receber hoje; sinal negativo).
- **Anos t = 1 … N:**
  - `receita = R × 12 × o` (vacância incluída nos meses, RF-02);
  - `despesas = M + 12 × C + IMI + S no ano 1` (o Selo só entra no ano 1; nos anos 2 a N, `despesas = M + 12 × C + IMI`). São as despesas dedutíveis (RF-04) e são também as que saem do fluxo: o IMI conta uma vez só (CT-08);
  - `base F = max(receita − despesas, 0)`;
  - `IRS = base F × irs_taxa_autonoma_rendas` (regime `autonoma`), `base F × taxa marginal` (regime `englobamento` com taxa marginal); nos outros casos não se estima e conta 0 (CT-07);
  - `Ft = receita − despesas − IRS`.
- **No ano N soma-se a venda no fim:**
  - `valor no fim = V × (1 + g) ^ N`;
  - mais-valia no fim: como a de hoje, com realização = valor no fim e encargos = encargos de aquisição + valor no fim × `c`;
  - `venda no fim = valor no fim × (1 − c) − imposto da mais-valia no fim` (0 se não se estimar);
  - `FN = receita − despesas − IRS + venda no fim`.
- `valor_liquido` de arrendar não se aplica (`None`; «Ao arrendar não recebe um valor hoje: compare pelo VAL»).

### Indicadores do arrendamento

| Indicador | Fórmula | No Excel |
|---|---|---|
| VAL (RF04) | `Σ Ft / (1 + d) ^ t`, t = 0 … N | `= F0 + NPV(d; F1:FN)` (o `NPV` do Excel desconta logo o 1.º valor) |
| TIR (RF05) | a taxa com VAL = 0, por bissecção entre −99 % e 100 % (termina quando \|VAL\| < 1e-7; ao fim de 200 iterações devolve o ponto médio). Se o VAL não mudar de sinal nesse intervalo, não há TIR (`None`, motivo «Sem TIR: o VAL não muda de sinal entre −99 % e 100 %») | `= IRR(F0:FN)` |
| Cash-on-Cash (RF06) | `F1 / valor_liquido de vender` (o F1 já desconta o Selo) | `= F1 / valor líquido` |
| DSCR (RF07) | `(R × 12 × o − M − 12 × C − IMI) / (prestação mensal × 12)`: um ano típico, sem Selo nem IRS. Sem prestação (ou com 0), não se aplica: «Sem crédito à habitação indicado» | a mesma aritmética |

### Detalhe fiscal

- `imi_anual` = IMI (sem VPT, `None`); `selo` = `S`;
- `irs_rendas_anual` = o IRS de um ano típico (sem Selo), ou `None` quando não se estima;
- `mais_valia_hoje` e `mais_valia_fim`: saldo, a englobar e imposto (`None` sem valor ou data de aquisição).

### Renda de equilíbrio

A renda mensal com VAL = 0, com tudo o resto igual: o Selo e o IRS acompanham a renda; o `F0` não muda. Procura-se por bissecção entre 0 e `5 × R` até \|VAL\| < 1 €. Se um dos extremos (0 ou `5 × R`) já estiver dentro dessa tolerância, devolve-se logo; ao fim de 200 iterações devolve-se o ponto médio. Se o VAL tiver o mesmo sinal nos dois extremos, não há solução no intervalo: `None`, e o motivo vai para os avisos e para `nao_aplicavel["renda_equilibrio"]` do arrendamento. Como o VAL cresce com a renda, o motivo diz para que lado falhou:

- VAL > 0 já com renda 0: «Sem renda de equilíbrio: arrendar tem VAL positivo mesmo com 0 €/mês de renda»;
- VAL < 0 mesmo com `5 × R`: «Sem renda de equilíbrio: nem com <5 × R> €/mês o VAL de arrendar chega a 0» (o valor em euros, sem casas decimais, com espaço nos milhares; ex.: 6 551,6 → «6 552»).

### Cenários

| Cenário | Valorização | Ocupação |
|---|---|---|
| conservador | `g − 0,01` | `o − 0,01` |
| central | `g` | `o` |
| otimista | `g + 0,01` | `o + 0,01` |

A ocupação fica limitada a [0,5; 1] e a valorização a [−0,1; 0,2]. Em cada cenário calculam-se o VAL e a TIR do arrendamento (com o mesmo `F0`); o central é o resultado principal.

### Avisos

Só os que se aplicam, por esta ordem:

- sem VPT: «IMI não incluído: indique o VPT»;
- sem valor ou sem data de aquisição: «Mais-valias sem estimativa de IRS: indique o valor e a data de compra»; com os dois mas sem taxa marginal: «Mais-valias sem estimativa de IRS: indique a sua taxa marginal de IRS» (RF-08);
- IRS das rendas não estimado: «IRS sobre rendas não estimado: escolha o regime»; com o regime `englobamento` mas sem taxa marginal: «IRS sobre rendas não estimado: indique a sua taxa marginal de IRS»;
- renda de equilíbrio sem solução: «Sem renda de equilíbrio: arrendar tem VAL positivo mesmo com 0 €/mês de renda» ou «Sem renda de equilíbrio: nem com <5 × R> €/mês o VAL de arrendar chega a 0».

### Simplificações do motor financeiro

- A renda não é indexada: é igual em todos os anos.
- A prestação do crédito só entra no DSCR: não entra nos fluxos, e o capital em dívida não se desconta à venda.
- A taxa de desconto é a taxa de juro do crédito à habitação (BPstat), nominal; não há inflação à parte.
- O IRS das rendas e o da mais-valia contam no próprio ano em que se calculam (não há acerto na declaração do ano seguinte).
- O IRS de cada ano calcula-se à parte: a base nunca é negativa e o excesso de despesas de um ano não passa para o seguinte.
- A estimativa de mercado não entra nas contas da análise: os valores vêm dos pressupostos, que o utilizador pode mudar (RF09).

A folha `docs/folha-referencia-indicadores.xlsx` reproduz estas regras só com fórmulas do Excel (5 casos) e serve de referência independente: o motor tem de ficar a menos de 1 % do VAL, da TIR, do Cash-on-Cash e do DSCR dela (`backend/tests/test_referencia.py`).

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
