# Guião da demo do MVP · qui 10/12/2026 (2–3 min, no fim dos 10 min)

A demo fecha a apresentação (RP2: até 10 min no total, demo no fim, dados dinâmicos, sem erros críticos). Mostra as 3 funcionalidades do B04 pelo percurso do T2_3: ① Caracterização → ② Pressupostos → ③ Estimativa → ④ Resultados → ⑤ Cálculos → ⑥ Detalhes com explicação.

- **Plano B:** `docs/plano-b.md`. O vídeo de reserva segue este guião.
- **Valores:** escolha do Edu (07/12): ④ abre com os valores por omissão (INE e BPstat) e depois simula-se a valorização a 1 % ao vivo, para mostrar a renda de equilíbrio.
- **Os números da secção 3 preenchem-se quando o MVP estiver no ar**, com a análise de ensaio. Nenhum número deste guião se inventa: copia-se do ecrã.

## 1. O imóvel

| Campo (①) | Valor |
|---|---|
| Freguesia | **Misericórdia** (concelho de Lisboa) |
| Tipologia | T2 |
| Área | 78 m² |
| Estado | Bom |
| Valor praticado | Vazio (a renda vem da estimativa) |

Porquê Misericórdia: é a única freguesia com **4 rendas reais** de fontes públicas (`docs/fontes-contributos.md`, casos 1 a 4). Com 4, a estimativa mostra «dados insuficientes» e a referência do INE (RF03, NF05); com o 5.º registado ao vivo, passa a usar os contributos.

## 2. O 5.º contributo (ao vivo)

- Renda real de um T1–T3 em Misericórdia, com a fonte: **(preencher antes de quinta; nunca inventado)**.
- Para contar, tem de dar **1 a 50 €/m²** de renda, ter **data dos últimos 24 meses** e área entre 10 e 1000 m². Senão fica registado mas não conta, e a estimativa não muda.
- Regista-se em **Contribuir**: freguesia Misericórdia, tipo renda, valor, área, tipologia, data.
- **No ensaio e na gravação do vídeo** (quarta) o contributo regista-se, para se ver o ③ com 5. Depois do vídeo, **apaga-se o contributo do ensaio, com o ok do Edu** (apagar dados pede-o), e confirma-se na quinta que a contagem voltou a 4.
- Se não houver um caso real: mostra-se o «dados insuficientes» + INE e explica-se o limiar de 5 em voz alta (é o comportamento pedido no RF03).

### Na quinta de manhã: contar os contributos

Os testes de quarta podem ter levado Misericórdia a 5. No SQL Editor do Supabase:

```sql
select count(*)
from contributos c
join zonas z on z.id = c.zona_id
where z.nome = 'Misericórdia'
  and z.concelho = 'Lisboa'
  and c.tipo = 'renda'
  and c.valor / c.area_m2 between 1 and 50
  and c.data_ref between current_date - interval '24 months' and current_date;
```

São os mesmos filtros que a app usa para contar um contributo como válido. Tem de dar **4**. Se der 0, confirmar o nome da freguesia (`select nome, concelho from zonas where nome ilike '%miseric%';`). Se der mais de 4, apagar os que vieram do ensaio ou dos testes **só com o ok do Edu** (apagar dados pede-o).

## 3. Valores a mostrar (preencher com o MVP no ar)

| Onde | O quê | Valor | Fonte que aparece no ecrã |
|---|---|---|---|
| ② | Valor de venda hoje | | «INE, indicador 0012234, <período>» |
| ② | Renda mensal | | «INE, indicador 0012600, <período>» (com 4 contributos) |
| ② | Taxa de desconto (juro) | | «BPstat, série 12904069, <mês>» |
| ② | Valorização anual | | «INE 0012234: crescimento médio anual em 5 anos» |
| ③ | Renda com 4 contributos | | «Dados insuficientes» + INE |
| ③ | Renda com 5 contributos (intervalo) | | «Contributos REII (n=5)» |
| ④ | VAL vender / VAL arrendar | / | Motor |
| ④ | TIR arrendar | | Motor |
| ④ | Renda de equilíbrio (valores por omissão) | Esperado: não aparece, com o motivo (**confirmar no ensaio**) | Motor |
| ④ | Renda de equilíbrio com valorização a 1 % | | Motor, simulação |
| ⑥ | Explicação da IA (tempo) | s | IA, < 15 s |

> Estes números são os do T2 de Misericórdia na app. **Não** são os do T2 de Coimbra do vídeo pitch: a diferença é conhecida (a zona-piloto passou a Lisboa a 29/11).

## 4. Guião, com tempos

Antes de começar: sessão iniciada na conta de teste do grupo, com créditos (comprados antes; `docs/plano-b.md`, secção 4); o separador do app aberto na página inicial; o backend acordado 1–2 min antes.

| Tempo | Ecrã | O que se faz | O que se diz (uma ideia por passo) |
|---|---|---|---|
| 0:00 | ① | Nova análise: Misericórdia, T2, 78 m², Bom. | «Um proprietário em Lisboa com um T2: vende ou arrenda?» |
| 0:20 | ② | Mostrar as origens de cada valor (INE, BPstat, por omissão). | «Nenhum número está escrito à mão: vêm do INE e do Banco de Portugal, e cada um diz de onde vem.» |
| 0:35 | ③ | Mostrar «dados insuficientes» com 4 contributos. | «Os contributos dos utilizadores só contam a partir de 5, para proteger a estimativa.» |
| 0:45 | Contribuir → ③ | Registar o 5.º contributo; voltar a ③. | «Com o 5.º, a estimativa passa a usar os dados colaborativos, com intervalo.» |
| 1:15 | ③ → ④ | Em ③, «Calcular análise (19 créditos)»; abre o ④ com a comparação. | «Vender e arrendar lado a lado: VAL, TIR, Cash-on-Cash e DSCR.» |
| 1:35 | ⑥ | Ler uma frase da explicação. | «A IA explica os números em português simples; não calcula nem recomenda.» |
| 1:55 | ④ | Simulação: valorização anual a **1 %** (ver «Duas vias», abaixo). | «Se o mercado valorizar só 1 % ao ano, aparece a renda a partir da qual arrendar compensa.» |
| 2:20 | ⑤ | Mostrar as fontes e o aviso no fundo. | «Tudo com fonte e data, e informativo: não é aconselhamento.» |
| 2:35 | — | Fim. | — |

### Duas vias para a simulação da valorização

- **Via 1 (a escolhida):** no painel de simulação de ④, mudar «Valorização anual» para 1 %. Não gasta créditos. **Depende de um campo novo no app** (o painel de simulação ainda não tem a valorização), que vai num PR à parte. Confirmar no ensaio de quarta que está publicado.
- **Via 2 (se o campo não chegar a tempo):** voltar a ②, mudar «Valorização anual» para 1 % (fica «Indicado por si») e calcular outra vez. Gasta mais 19 créditos e ~30 s: corta-se o passo ⑤ para caber.

## 5. Ensaio (qua 09)

- [ ] Percurso completo cronometrado, na versão publicada e no portátil da apresentação: a demo cabe em **≤ 3 min**, e a apresentação toda em **≤ 10 min**.
- [ ] Preencher a secção 3 com os números do ensaio.
- [ ] Confirmar qual das duas vias da simulação se usa.
- [ ] Gravar o vídeo de reserva (2 min) com este guião.
- [ ] Depois do vídeo, apagar o contributo do ensaio em Misericórdia (com o ok do Edu) e confirmar a contagem de 4 (secção 2).
