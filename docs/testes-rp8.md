# Testes RP8 · requisitos da demo de 10/12/2026

Para o **Vicente** (RP8, relatório de testes) e o **Fredson** (Jira REII-38, 09/12) preencherem na **quarta 09/12**.

- **Fonte dos requisitos:** Confluence PIISCTE, T2_2 «Matriz de Requisitos» v1.1 (29/11/2026) e T2_3 «Âmbito Funcional e Técnico» v2.1 (28/11/2026). O texto de cada requisito está resumido; o critério manda.
- **Onde se testa:** na **versão publicada** (Vercel + Render + Supabase), salvo quando a linha diz «local» ou «CI». O NF01 e o NF02 medem-se na versão publicada (T2_2).
- **Contas:** contas de teste do grupo, **separadas da conta da demo** (para os testes não gastarem os créditos da demo), com créditos comprados antes pelo Stripe de teste (cartão `4242 4242 4242 4242`). Cada análise gasta 19 créditos; a simulação não gasta. Cada conta tem um teto de **20 pedidos à IA por dia** (explicações e perguntas juntas, dia UTC): repartir o NF02, o RF10 e os testes com utilizadores por duas ou mais contas.
- **⚠️ A freguesia da demo é Misericórdia, renda, com 4 contributos** (`docs/guiao-demo.md`). Nos testes **não se regista nenhum contributo nem «Valor praticado» em Misericórdia**: o «Valor praticado» também fica guardado como contributo. O RF01A e a passagem de 4 para 5 (RF02, RF03, NF05) testam-se noutra freguesia (ex.: Arroios, que tem 3 rendas reais), e os contributos de teste anotam-se em «Falhas encontradas» para se apagarem depois, com o ok do Edu.
- **Token para os pedidos `curl`** (NF01, NF02, NF08): no browser, com a sessão iniciada, Ferramentas de programador → Rede → um pedido a `/api/…` → «Copiar como cURL». O token dura ~60 s; copia-se de novo quando expirar.
- **Percurso RP2** (T2_3): ① Caracterização → ② Pressupostos → ③ Estimativa → ④ Resultados → ⑤ Cálculos → ⑥ Detalhes com explicação.
- **Como preencher:** «Resultado» = ✅ passou · ❌ falhou · ⚠️ passou com reservas (escrever porquê). «Evidência» = captura, tempo medido, saída de comando ou link do CI. Um ❌ leva uma nota em «Falhas encontradas», no fim.

## 1. Funcionais (RF)

| ID | Requisito | Passo de teste | Esperado (critério do T2_2) | Resultado | Quem · data | Evidência |
|---|---|---|---|---|---|---|
| RF01 | Registar freguesia, tipologia, área e estado (obrigatórios); preço ou renda opcionais | a) Em ①, preencher só os 4 obrigatórios e avançar. b) Deixar a área vazia; depois pôr área `-50`. c) Deixar a freguesia por escolher. | a) Regista e estima sem preço nem renda. b) e c) Não avança e diz qual é o campo em falta ou inválido. | | | |
| RF01A | Preço ou renda praticada, com tipo e data, usados na análise e guardados como contributo anónimo, com aviso | **Fora de Misericórdia.** a) Em ①, preencher «Valor praticado» (renda, valor realista), com data. b) Ver ②. c) Ver os contributos da freguesia (separador «Mercado comparativo»). d) Repetir sem valor. | a) Aparece o aviso de que o valor fica como contributo anónimo. b) ② usa essa renda, com «Origem: Indicado por si». c) O contributo aparece sem nome nem conta. d) ② usa a estimativa. | | | |
| RF02 | Analisar a freguesia com o INE e os contributos comparáveis | a) Em ③ e no separador «Zona e valorização», ver a fonte e a data. b) **Fora de Misericórdia**, numa freguesia com **4** contributos de renda, ver ③. c) Registar o 5.º (Contribuir) e voltar a ③. d) **CI/local:** `pytest tests/test_estimate.py -q`. | a) Fonte (INE, indicador) e data/período visíveis. b) Não usa os contributos («dados insuficientes»). c) Passa a usá-los, com o n.º de registos. | | | |
| RF03 | Estimar venda e renda, com intervalo e n.º de comparáveis | Em ③, **fora de Misericórdia**: a) freguesia com 4 contributos; b) a mesma com 5; c) uma freguesia sem dados do INE, se houver (senão, registar «não testável»). | a) «Dados insuficientes» e a referência do INE. b) Intervalo e n.º de comparáveis. c) Diz que não pode estimar (o app mostra o erro em ② com o caminho de volta). | | | |
| RF04 | VAL de cada estratégia | a) **CI/local:** `cd backend && .venv/bin/python -m pytest tests/test_referencia.py -q`. b) **Miguel:** comparar 5 casos com a folha `docs/folha-referencia-indicadores.xlsx`, feita à mão por ele. c) Em ④, ver o VAL de vender e de arrendar. | a) 6 passed (sem skips). b) Diferença **≤ 1 %** nos 5 casos. c) Os dois VAL aparecem; um não aplicável aparece identificado e justificado. | | | |
| RF05 | TIR | Igual ao RF04, para a TIR. | ≤ 1 % nos 5 casos; não aplicável identificado e justificado. | | | |
| RF06 | Cash-on-Cash | Igual ao RF04, para o CoC. Em ④, ver «vender». | ≤ 1 % nos 5 casos; em vender aparece «não aplicável» com o motivo. | | | |
| RF07 | DSCR | Igual ao RF04, para o DSCR. Em ④, ver «vender» e arrendar sem prestação. | ≤ 1 % nos 5 casos; não aplicável com o motivo («só se aplica a arrendar»). | | | |
| RF08 | Comparar venda e arrendamento de longa duração para o mesmo imóvel e pressupostos | a) Em ④, ver as duas estratégias lado a lado. b) Mudar um pressuposto na simulação. | a) As duas estratégias com os indicadores aplicáveis; os não aplicáveis assinalados. b) Recalcula. | | | |
| RF09 | Simular preço, renda e taxa de juro; BPstat a cada análise, com a última taxa e o mês | a) Na simulação, mudar o preço, depois a renda, depois a taxa. b) Em ②, ver a origem da taxa. c) **Local:** BPstat indisponível (ver NF09). d) Sem taxa guardada: só com uma BD vazia; senão, `pytest tests/test_api.py -q -k bpstat` e registar ⚠️. | a) Cada mudança recalcula. b) «BPstat, série 12904069, <mês>». c) Usa a última taxa com o mês, editável. d) Valor por omissão com o aviso «BPstat indisponível», editável em ②. | | | |
| RF10 | Explicar em português, sem calcular nem recomendar | a) Depois de «Calcular», esperar a explicação em ⑥. b) Fazer uma pergunta em «Visão detalhada». c) Ler o texto. d) **Local:** IA desligada (ver NF10). e) 15 s sem resposta: não se provoca à mão; `pytest tests/test_ia.py -q -k timeout`. | a) e b) Texto em português. c) Os números citados são os de ④; não diz «venda» nem «arrende» como recomendação; termina com o aviso de que é informativo. d) «Explicação indisponível.» e os números ficam. e) O teste passa (o cliente da IA tem limite de 15 s). | | | |
| RF11 | Mostrar fontes, datas, pressupostos e caráter informativo | Percorrer ② a ⑥ e o Relatório. | Fontes (INE, BPstat, contributos), datas/meses, pressupostos e o aviso de que não é aconselhamento nem avaliação certificada. | | | |

## 2. Não funcionais (NF)

| ID | Requisito | Passo de teste | Esperado (critério do T2_2) | Resultado | Quem · data | Evidência |
|---|---|---|---|---|---|---|
| NF01 | Indicadores em < 2 s | 10 pedidos `POST /api/analises/<id>/simular` à versão publicada (com o token), com o Render acordado; anotar cada tempo, a média e o pior. | Média **< 2 s**. | | | |
| NF02 | Explicação da IA em < 15 s | **10 análises diferentes**, uma explicação cada (a explicação guarda-se: o 2.º pedido à mesma análise não chama a IA). Cronometrar no app ou com `POST /api/analises/<id>/explicacao`; média e pior. Custa 190 créditos; repartir por contas (teto de 20 por dia). | Média **< 15 s**. | | | |
| NF03 | Browsers de computador mais usados | O percurso ① → ⑥ em **Chrome, Safari e Edge**, num computador. | Sem erros nos três. | | | |
| NF04 | Não guardar dados pessoais | Inspecionar no Supabase as tabelas `imoveis` (com `valor_praticado`), `contributos`, `analises`, `utilizadores` e `pagamentos`, e os formulários do app. | Sem nome, contacto, morada exata nem fotografias; a localização é só a freguesia; os contributos não têm conta associada; `utilizador_id` é o identificador opaco do Clerk. | | | |
| NF05 | Estatísticas colaborativas só com ≥ 5 contributos | Igual ao RF02 b) e c) (4 → 5 na mesma freguesia e tipo). | Com 4 → «dados insuficientes» + INE; com 5 → estatísticas. | | | |
| NF06 | Chaves só no backend | a) O comando de procura abaixo da tabela, no repositório. b) No browser, Ferramentas de programador → Rede e Fontes: procurar `sk_`, `whsec_`, `sk-ant-`, `SUPABASE`. | Nenhuma chave secreta no GitHub nem no frontend (a chave pública do Clerk, `pk_…`, é pública por desenho). | | | |
| NF07 | Tudo em HTTPS | `curl -sI http://<app>` e `curl -sI http://<render>/health`. | Redireciona para `https://` (301/308). | | | |
| NF08 | Backend valida tudo o que recebe | a) `POST /api/imoveis` com área negativa (com token). b) Ver o último CI do `main` no GitHub Actions. | a) **422**. b) O CI corre os testes do backend e passa. | | | |
| NF09 | Calcular com a BPstat indisponível | **Local**, depois de pelo menos uma análise com a BPstat a funcionar: bloquear a BPstat (no `/etc/hosts`, `127.0.0.1 bpstat.bportugal.pt`; no macOS, limpar a cache DNS: `sudo dscacheutil -flushcache; sudo killall -HUP mDNSResponder`), fazer uma análise e desfazer o bloqueio. | Calcula com a última taxa guardada e mostra o mês. | | | |
| NF10 | Números com a IA indisponível | **Local:** `ANTHROPIC_API_KEY` vazia no `backend/.env`, reiniciar o backend e fazer uma análise. | Os indicadores aparecem; a explicação diz «Explicação indisponível.», com «Tentar de novo». | | | |
| NF11 | Custos dentro do orçamento | Ver nos painéis (Render, Vercel, Supabase, Anthropic, Stripe) o custo acumulado e o limite de gasto da API da IA. | **≤ 100 € sem IVA** acumulados; limite de gasto da IA configurado. | | | |
| NF12 | Cada análise diz que é informativa | Ver ④, ⑥ e o Relatório. | Diz que não é aconselhamento financeiro, jurídico, fiscal nem avaliação certificada. | | | |

Comando do NF06 (só apanha chaves com conteúdo, não os nomes das variáveis):

```bash
git grep -nE "sk_(test|live)_[A-Za-z0-9]{10,}|whsec_[A-Za-z0-9]{10,}|sk-ant-[A-Za-z0-9_-]{10,}"
```

Esperado: nada.

## 3. Falhas e robustez (RP8: falhas, compatibilidade, segurança)

| Caso | Passo de teste | Esperado | Resultado | Quem · data | Evidência |
|---|---|---|---|---|---|
| Sem créditos | Com saldo 0, «Calcular análise (19 créditos)». | 402 → página de créditos, com o caminho de volta à análise. | | | |
| Duplo clique em «Calcular» | Clicar duas vezes seguidas. | Debita 19 créditos uma só vez. | | | |
| Backend a dormir | Deixar o Render 15 min sem pedidos e abrir o app. | «A acordar o servidor…» e a página continua sozinha; > 60 s → mensagem de erro. | | | |
| Sessão a acabar a meio | Sair noutro separador e continuar no primeiro. | Vai para `/entrar?voltar=…`, sem ecrã de erro. | | | |
| Contributo real | **Fora de Misericórdia**, registar um contributo em `/contribuir`. | Aparece em «Mercado comparativo», sem conta associada. | | | |
| 5.º contributo inválido (RF02, NF05) | Com 4 válidos, registar um 5.º com €/m² fora do intervalo (renda fora de 1–50 €/m²) ou com data de há mais de 24 meses. | Fica registado, mas não conta: ③ continua com «dados insuficientes». | | | |
| Tipos não se misturam (RF02, NF05) | Com 4 rendas válidas, registar 1 venda na mesma freguesia. | A renda continua com «dados insuficientes». | | | |

## 4. Testes com 5 utilizadores (B03 · mede o B02 e o S01)

Ação do T5_1 §3: a validação B03 ficou em 11 respostas em vez de 15, por isso fazem-se testes com **5 utilizadores a 09/12/2026**.

### Metas

- **B02:** cada participante compara vender e arrendar **em até 10 min**, contados do início do ① até à comparação em ④.
- **S01:** **pelo menos 4 em 5** respondem «sim» a «Percebeu a explicação dos resultados?».

### Antes da sessão

- Conta de teste do grupo (não a da demo), com a sessão iniciada e créditos comprados antes pelo Stripe de teste (pelo menos 19 × 5 = 95 créditos: o pacote «Investidor» dá 150).
- Cronómetro (telemóvel) e esta folha.
- Participantes sem formação financeira, de preferência proprietários ou futuros proprietários. **Não se regista o nome**: só P1 a P5 e o perfil (ex.: «estudante, 21 anos, não tem casa»). Pede-se autorização oral para anotar as respostas.
- **Acordar o Render** (`https://<render>/health`) 1–2 min antes de cada participante: um arranque a frio (30–60 s) estragaria o tempo do B02.
- Cada participante usa um imóvel seu ou imaginado em Lisboa (freguesia, tipologia, área, estado). Não usar a freguesia da demo, para não mexer nos contributos dela (`docs/guiao-demo.md`); e não preencher «Valor praticado» com valores inventados.

### Guião (o mesmo para todos)

1. **Instrução, lida em voz alta:** «Imagine que tem uma casa em Lisboa e está a pensar se a vende ou se a arrenda. Use este site para comparar as duas opções. Vou estar calado; pense em voz alta.»
2. **Começa o cronómetro** quando o participante toca no primeiro campo do ①.
3. O observador **não ajuda**. Se o participante ficar parado mais de 1 min, pode perguntar «o que está a procurar?»; anota a ajuda em «Erros e ajudas».
4. **Para o cronómetro** quando a comparação de vender e arrendar aparece em ④.
5. O participante lê a explicação em ⑥ (sem limite de tempo; isto já não conta para o B02).
6. **Questionário** (oral, o observador anota):
   1. **Percebeu a explicação dos resultados?** (sim / em parte / não) — obrigatória.
   2. Em poucas palavras, qual das duas opções lhe parece melhor e porquê? (verifica se percebeu, não se concorda)
   3. O que foi mais difícil?
   4. Usaria isto para uma decisão sua? (sim / talvez / não)

### Registo por participante

| Part. | Perfil (sem nome) | Tempo ① → ④ (mm:ss) | B02 ≤ 10 min? | «Percebeu a explicação?» | Erros e ajudas vistos | Mais difícil | Usaria? | Observador |
|---|---|---|---|---|---|---|---|---|
| P1 | | | | | | | | |
| P2 | | | | | | | | |
| P3 | | | | | | | | |
| P4 | | | | | | | | |
| P5 | | | | | | | | |

### Síntese da validação (para o relatório RP8 e o T5_1 §3)

| Medida | Meta | Resultado | Cumprida? |
|---|---|---|---|
| B02: participantes que compararam em ≤ 10 min | 5 em 5 | _ em 5 (média _ min, pior _ min) | |
| S01: «sim» a «Percebeu a explicação dos resultados?» | ≥ 4 em 5 | _ em 5 («em parte»: _; «não»: _) | |

- **Problemas encontrados** (por ordem de frequência), com o ecrã e quantos participantes os tiveram:
- **O que muda no produto** (só depois da demo; não se mexe no código a 09/12 sem o ok do grupo):
- **Desvios:** se uma meta falhar, regista-se como desvio no T5_1 §3, com a ação.

## 5. Falhas encontradas

| N.º | Requisito | O que aconteceu | Gravidade (crítica para a demo / não crítica) | Quem trata | Estado |
|---|---|---|---|---|---|
| | | | | | |
