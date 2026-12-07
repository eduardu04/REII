# MVP · demo de 10/12/2026

O MVP tem cerca de **30 % das funcionalidades do produto final**, numa zona-piloto.

## Requisitos técnicos da cadeira (Moodle)

- Inovador e tecnológico, com **3 funcionalidades principais** (login, registo, recuperação de password e perfil não contam).
- Integra sistemas de terceiros ou hardware, ou é colaborativo.
- Não depende de uma base de dados pré-existente; todos os números dos ecrãs vêm de dados dinâmicos.

## As 3 funcionalidades principais

1. **Análise e estimativa da zona:** dados colaborativos dos utilizadores e dados públicos do INE para estimar a venda e a renda na zona-piloto.
2. **Análise financeira e comparação:** o motor financeiro compara vender e arrendar (VAL, TIR, cash flow, payback e os restantes indicadores aplicáveis).
3. **Simulação de cenários com explicação por IA:** alterar pressupostos (por exemplo, a taxa de juro do BPstat) e receber uma explicação em linguagem simples. A IA explica, não escolhe.

O registo do imóvel e o contributo colaborativo são passos separados.

## Contas e créditos (demo de 10/12)

- **Login com Clerk** (instância de desenvolvimento), com «Os meus imóveis» e o histórico das análises de cada utilizador. Login, registo e perfil não contam como funcionalidades principais.
- A base de dados guarda só o identificador do Clerk, o saldo de créditos e o perfil, que é opcional (pode saltar-se o ecrã inicial). O nome e o email ficam no Clerk, não na nossa base (NF04).
- **Créditos** (o custo da análise e os pacotes são os da página de preços do site):
  - a estimativa de mercado é grátis;
  - a análise completa gasta 19 créditos; ver uma análise já feita, simular, a explicação e as perguntas à IA não gastam;
  - uma conta nova começa com 0 créditos.
- **Pacotes**, comprados num checkout do Stripe **em modo de teste** (sem pagamentos reais): Uma análise, 19 créditos por 19 €; Família, 64 créditos por 49 €; Investidor, 150 créditos por 109 €.
- O site também fala de bónus na primeira compra e por convite, de «Atualizar uma análise» (7 créditos) e da validade de 24 meses: nada disso está no MVP.
- Na apresentação entra-se com uma conta de teste do grupo, com a sessão já iniciada.
- Em GPTSI, o login e o Stripe de teste são os pedidos de alteração PA-08 e PA-07 (T5_1), à espera da decisão do Sponsor.

## Fora do MVP

Pagamentos reais · relatório PDF automático · Alojamento Local · painel de administração.

## Website

O website corporativo (`frontend/site`) não é o MVP nem está dentro dele. Não precisa de ser público, mas o professor tem de o ver e de chegar ao MVP a partir dele.
