# Fontes dos contributos colaborativos (casos reais)

Casos reais de habitação no concelho de Lisboa, recolhidos em fontes públicas, para registar pelo ecrã **Contribuir** com `origem = fonte_publica` e o link em `fonte_url` (contrato `ContributoIn`). A estimativa só usa os contributos quando há **5 válidos da mesma freguesia e do mesmo tipo** (RF02, NF05).

- **Recolha:** 06/12/2026.
- **Registo na plataforma:** depois da publicação (Tarefa 16), nunca antes.
- **Regras seguidas:** só fontes que permitem a reutilização; nada do conector do Idealista nem de portais que o proíbam; nenhum caso inventado. Filtro de €/m²: renda entre 1 e 50, venda entre 500 e 30 000.

## Fontes

| # | Fonte | Link | O que dizem as condições de uso | Usada? |
|---|---|---|---|---|
| F1 | Santa Casa da Misericórdia de Lisboa (SCML), «Arrendamentos» | https://scml.pt/patrimonio/arrendamentos/ | O site não publica termos de utilização nem aviso legal (o rodapé só tem Privacidade, Cookies, Glossário e Acessibilidade). A [política de privacidade](https://scml.pt/privacidade/) trata só de dados pessoais e de cookies. Ou seja, **nada proíbe a reutilização, mas também não há uma autorização expressa.** A SCML é uma instituição de direito privado e de utilidade pública, e publica estes anúncios para os divulgar. Registamos só **factos isolados** (renda, área, tipologia, freguesia), com o link; não copiamos textos nem fotografias. | **Sim** |
| F1b | SCML, «Hasta pública» (vendas de imóveis, com o valor de alienação) | https://scml.pt/patrimonio/hasta-publica/ | As mesmas condições de F1. Quase todos os lotes são prédios inteiros ou não têm resultado (só o valor base). | Sim (1 caso) |
| F2 | Câmara de Lisboa, Plataforma Habitar Lisboa (Programa Renda Acessível) | https://habitarlisboa.cm-lisboa.pt/ords/f?p=100:13 | Plataforma pública da Câmara. Cada casa tem freguesia, tipologia e área, mas **não tem renda**: no PRA a renda depende do rendimento do agregado. | Não (falta o valor) |
| F3 | Dados abertos da Câmara de Lisboa, «Habitações arrendadas no âmbito do Programa Renda Acessível» | https://dados.cm-lisboa.pt/dataset/habitacoes-arrendadas-no-ambito-do-programa-renda-acessivel-nos-anos-2020-a-2023 | Licença Creative Commons Atribuição. Só tem totais por ano, não tem casos um a um. | Não (dados agregados) |
| F4 | Notícias sobre hastas públicas e direito de preferência da Câmara (ECO, Idealista/news, DN) | ex.: https://eco.sapo.pt/2026/07/06/camara-de-lisboa-quer-vender-10-imoveis-em-hasta-publica-pelo-valor-base-de-592-milhoes/ | As notícias dão valores de **terrenos** e de **prédios inteiros** (ex.: Praça José Fontana, 1 062 m², 2,59 M€), não de casas. | Não (não são casas) |

## Casos (todos de F1, renda mensal pedida pela SCML)

Rendas (casos 1 a 13): `data_ref` = 06/12/2026, o dia em que o anúncio foi consultado e estava em vigor (as páginas foram publicadas a partir de maio de 2026). Na tipologia, «T2 (Duplex)» regista-se como `T2`. A área é a área do imóvel; quando o anúncio soma uma área exterior (ex.: «71 m² + 6 m²»), registamos só a primeira.

| # | Freguesia | Tipo | Valor (€/mês) | Área (m²) | Tipologia | €/m² | Válido? | Link | Nota |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Misericórdia | renda | 1 570 | 88 | T1 | 17,84 | Sim | https://scml.pt/patrimonio/arrendamentos/rua-de-sao-boaventura-56/ | Rua de São Boaventura, 56, 1.º Esq. Duplex (área bruta). Habitacional. |
| 2 | Misericórdia | renda | 1 115 | 71 | T1 | 15,70 | Sim | https://scml.pt/patrimonio/arrendamentos/rua-diario-de-noticias-13-2/ | Rua Diário de Notícias, 13, 2.º. Arrendamento Jovem. |
| 3 | Misericórdia | renda | 999 | 52 | T1 | 19,21 | Sim | https://scml.pt/patrimonio/arrendamentos/travessa-da-boa-hora-42/ | Travessa da Boa-Hora, 42, 3.º. Arrendamento Jovem. |
| 4 | Misericórdia | renda | 1 485 | 78 | T2 | 19,04 | Sim | https://scml.pt/patrimonio/arrendamentos/travessa-da-boa-hora-42-2/ | Travessa da Boa-Hora, 42, 2.º Esq. Duplex. Arrendamento Jovem. |
| 5 | Arroios | renda | 2 165 | 93 | T2 | 23,28 | Sim | https://scml.pt/patrimonio/arrendamentos/rua-padre-luis-aparicio-12-3/ | Rua Padre Luís Aparício, 12, 3.º C. Habitacional. |
| 6 | Arroios | renda | 2 020 | 93 | T2 | 21,72 | Sim | https://scml.pt/patrimonio/arrendamentos/rua-padre-luis-aparicio-12/ | Rua Padre Luís Aparício, 12, 6.º C. Habitacional. |
| 7 | Arroios | renda | 1 575 | 73 | T1 | 21,58 | Sim | https://scml.pt/patrimonio/arrendamentos/rua-padre-luis-aparicio-12-2/ | Rua Padre Luís Aparício, 12, 3.º A. Habitacional. |
| 8 | Santa Maria Maior | renda | 1 600 | 51 | T1 | 31,37 | Sim | https://scml.pt/patrimonio/arrendamentos/rua-dos-douradores-100/ | Rua dos Douradores, 100, 4.º Frt. Habitacional. |
| 9 | Santa Maria Maior | renda | 1 665 | 59 | T1 | 28,22 | Sim | https://scml.pt/patrimonio/arrendamentos/rua-dos-douradores-100-2/ | Rua dos Douradores, 100, 4.º Esq. Habitacional. |
| 10 | São Vicente | renda | 810 | 43 | T1 | 18,84 | Sim | https://scml.pt/patrimonio/arrendamentos/tv-das-flores-18-20-2/ | Tv. das Flores, 18–20, 1.º. Habitacional. |
| 11 | Campo de Ourique | renda | 2 240 | 124 | T2 | 18,06 | Sim | https://scml.pt/patrimonio/arrendamentos/rua-silva-carvalho-26/ | Rua Silva Carvalho, 26, 1.º. Duplex. Habitacional. |
| 12 | Alvalade | renda | 2 100 | 144 | T3 | 14,58 | Sim | https://scml.pt/patrimonio/arrendamentos/av-estados-unidos-da-america-116-2/ | Av. Estados Unidos da América, 116, 4.º Esq. Habitacional. |
| 13 | Santo António | renda | 2 045 | 135 | T2 | 15,15 | Sim | https://scml.pt/patrimonio/arrendamentos/rua-de-sao-jose-214/ | Rua de São José, 214, 3.º Dto. Habitacional. |

Ficaram de fora:
- a Rua Sousa Martins, 24, porque não tem área («sob consulta») e a renda é «a partir de»;
- os escritórios (Rua do Carmo e Rua Terreiro do Trigo), porque não são habitação.

Venda (F1b, preço total de alienação na hasta pública da SCML):

| # | Freguesia | Tipo | Valor (€) | Área (m²) | Tipologia | €/m² | Válido? | Link | Nota |
|---|---|---|---|---|---|---|---|---|---|
| 14 | São Vicente | venda | 103 000 | 31 | T1 | 3 322,58 | Sim | https://scml.pt/patrimonio/hasta-publica/beco-da-veronica-2/ | Beco da Verónica, 2. Moradia térrea **para obras de reabilitação**; área bruta de construção. Hasta n.º 2/2025 (visitas em outubro de 2025); `data_ref` = 2025-10-31, o fim do mês da hasta, porque a página não dá o dia da venda. |

É a única **venda** de casa com preço, área e freguesia que encontrámos numa fonte sem proibição de uso. Por estar para obras, vale menos do que uma casa pronta.

## Ressalvas
1. **São rendas pedidas, não contratos.** São valores reais, anunciados pelo senhorio, mas não são o valor final de um contrato (o INE usa contratos).
2. **Três dos quatro casos de Misericórdia são do Arrendamento Jovem da SCML**, que a SCML apresenta como uma forma de os jovens terem rendas mais favoráveis (o regulamento fixa um desconto na renda). Não sabemos se a renda anunciada já tem o desconto ou se o desconto é aplicado depois. Os valores (15,70 a 19,21 €/m²) estão perto do caso habitacional da mesma freguesia (17,84 €/m²), mas podem puxar a estimativa um pouco para baixo.
3. **Os anúncios podem sair do site** antes da publicação (08/12/2026). Os valores ficam registados aqui, com a data da consulta.

## Resultado

- **Freguesia e tipo com mais casos: Misericórdia · renda, com 4 casos válidos (n.º 1 a 4). A meta dos 4 casos foi atingida.**
- Segunda opção: Arroios · renda, com 3 casos, todos habitacionais (n.º 5 a 7). Não chega à meta.
- **O 5.º caso não sai das fontes públicas:** não há um 5.º anúncio de Misericórdia. Na demo, o 5.º é o contributo registado ao vivo (`origem = utilizador`), que faz a estimativa passar de «dados insuficientes» a usar os contributos.
