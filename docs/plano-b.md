# Plano B · demo de qui 10/12/2026 (08:20, sala C1.01)

O que fazer se a rede da sala, o Render ou a Vercel falharem durante a demo. Nada aqui leva chaves: as variáveis ficam nos `.env` do portátil, no Render e na Vercel, nunca no repositório (RP6A, NF06).

Requisitos: **T01** (publicar a 08/12; backend local como contingência, ensaiado no portátil da apresentação) e **T2_3**, «Desempenho» (aquecer o Render antes da demo).

## Os 4 níveis (do melhor para o pior)

| Nível | Quando | O que se mostra |
|---|---|---|
| 1 | Tudo bem | A versão publicada (Vercel + Render), pela rede da sala |
| 2 | A rede da sala falha | A mesma versão publicada, pelo **hotspot do telemóvel** |
| 3 | O Render ou a Vercel falham | O backend e o app **em localhost** no portátil, pelo hotspot |
| 4 | Não há internet nenhuma, ou o nível 3 falha | O **vídeo de reserva** (2 min) |

> O nível 3 continua a precisar de internet: o backend local fala com o Supabase, o Clerk, a BPstat e a API da IA. Só o vídeo funciona sem rede.

Regra para a sala: se um nível não funcionar em **30 segundos**, passa-se ao seguinte. Não se depura em frente aos professores.

## 1. Hotspot do telemóvel

- **Antes (qua 09):** ligar o portátil da apresentação ao hotspot e fazer o percurso completo uma vez. Confirmar que os dados móveis chegam (a demo gasta pouco: são páginas e pedidos à API).
- **Na sala:** hotspot já ligado no telemóvel antes de começar, com o nome e a palavra-passe guardados no portátil. Telemóvel com bateria acima de 50 % ou ligado ao carregador.
- Quem leva o telemóvel do hotspot: **(preencher)**.

## 2. Acordar o backend do Render

O plano gratuito do Render adormece o serviço ao fim de **15 minutos sem pedidos**, e o primeiro pedido depois disso demora 30–60 s. O app mostra «A acordar o servidor…» e continua sozinho, mas na demo isso são segundos perdidos.

- **08:10:** abrir `https://<render>/health` no telemóvel → tem de dar `{"status":"ok"}`.
- **1–2 min antes da demo** (a demo é o fim dos 10 min; começa depois de ~8 min de slides): abrir outra vez `https://<render>/health` no telemóvel. Só às 08:10 não chega: às 08:28 o serviço já pode ter adormecido outra vez.
- Quem faz: **(preencher)**, alguém que não está a falar nesse momento.

`<render>` é o endereço do serviço `reii-api` no Render, conhecido depois da publicação (Tarefa 16, passo 1).

## 3. Backend e app em localhost (nível 3)

Prepara-se e ensaia-se **na quarta, no portátil da apresentação**, com as mesmas variáveis da produção. Na quinta só se arranca.

### 3.1 Uma vez, na quarta

```bash
cd backend
python3.12 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/python -m pytest -q
```

`backend/.env` (copiar de `backend/.env.example` e preencher com as chaves do grupo). Em local, o app corre na porta **3010**, por isso:

```
APP_URL=http://localhost:3010
FRONTEND_ORIGIN=http://localhost:3010
```

- O `APP_URL` tem de ser a origem exata do app: o backend usa-o no CORS, na verificação do `azp` do token do Clerk e no regresso do Stripe. Com 3000 (o valor do `.env.example`) dá 401 e «A sessão não foi aceite pelo servidor».
- `STRIPE_SECRET_KEY` só `sk_test_…` (o backend recusa outra).

```bash
cd frontend/app
npm ci
```

`frontend/app/.env.local` (copiar de `frontend/app/.env.example`):

```
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=<pk_test_… da instância de desenvolvimento do Clerk>
CLERK_SECRET_KEY=<sk_test_… da mesma instância>
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/entrar
NEXT_PUBLIC_CLERK_SIGN_UP_URL=/registar
NEXT_PUBLIC_CLERK_KEYLESS_DISABLED=1
NEXT_PUBLIC_DADOS_EXEMPLO=
```

- `NEXT_PUBLIC_DADOS_EXEMPLO` fica **vazio**. As variáveis `NEXT_PUBLIC_…` entram no build: muda-se uma, refaz-se o build.
- Usar uma **instância de desenvolvimento** do Clerk (chaves `pk_test_…`): uma instância de produção só aceita o seu domínio. Se a produção usa outra instância, o backend local precisa do `CLERK_JWKS_URL` e do `CLERK_ISSUER` dessa instância de desenvolvimento, e a conta da demo tem de existir nela. **Ensaiar o login em `localhost:3010` na quarta.**

### 3.2 Para arrancar (quarta, no ensaio, e quinta, se for preciso)

Terminal A, backend:

```bash
cd backend
.venv/bin/uvicorn app.main:app --port 8000
```

Terminal B, app:

```bash
cd frontend/app
npm run build && npm start -- -p 3010
```

- **Nunca `next dev`** (`npm run dev`) na demo: com `NEXT_PUBLIC_DADOS_EXEMPLO=1` esquecido, mostraria números de exemplo, e a cadeira exige dados dinâmicos.
- O build demora ~1 min: na quinta, faz-se o build antes de entrar na sala e deixa-se só o `npm start` por correr (ou já a correr).

Verificar, noutro terminal:

```bash
curl -s localhost:8000/health
curl -s -o /dev/null -w "%{http_code}\n" localhost:8000/api/imoveis
```

Esperado: `{"status":"ok"}` e `401` (um `503` quer dizer que faltam as variáveis `CLERK_*`). Depois, no browser, `http://localhost:3010` → entrar com a conta da demo → o saldo de créditos aparece na barra lateral.

Opcional, o site em local (para mostrar o «Entrar» do site a abrir o app):

```bash
cd frontend/site
npm ci
NEXT_PUBLIC_APP_URL=http://localhost:3010 npm run build && npm start
```

O site fica em `http://localhost:3000`.

## 4. Créditos comprados antes

Com o backend em localhost, **o webhook do Stripe não chega** ao portátil: um pagamento feito na demo não somaria os créditos.

- A conta de teste da demo compra os créditos **antes** (na quarta), na versão publicada, com o cartão de teste do Stripe (`4242 4242 4242 4242`, data futura, CVC 123). O saldo fica na base de dados, que é a mesma nos níveis 1, 2 e 3.
- Comprar o pacote **«Investidor» (150 créditos, 7 análises)**: cada análise gasta 19, e a conta da demo precisa do ensaio, da gravação do vídeo, da demo e de reserva (mais uma, se a simulação da valorização for pela via 2). A simulação de cenários não gasta créditos.
- A conta da demo **não se usa nos testes RP8** nem nos testes com utilizadores (têm as suas contas; `docs/testes-rp8.md`).
- No nível 3, **não se mostra a compra** de créditos. Se for mesmo preciso, só com o Stripe CLI ligado no portátil (`stripe listen --forward-to localhost:8000/api/stripe/webhook` e o `whsec_…` desse comando em `STRIPE_WEBHOOK_SECRET`), ensaiado antes.
- A sessão da conta da demo fica **iniciada** no portátil, na versão publicada e em `localhost:3010` (são origens diferentes, cada uma tem a sua sessão).

## 5. Vídeo de reserva (nível 4)

- Gravado na **quarta 09/12**, depois do ensaio: o percurso da demo completo, com dados reais, **2 minutos**.
- Guião: o mesmo de `docs/guiao-demo.md`.
- Onde fica:
  - na **pen** da apresentação, junto aos slides;
  - no **ambiente de trabalho** do portátil da apresentação, a abrir sem internet;
  - cópia na pasta partilhada do grupo.
- O vídeo não vai para este repositório (é público e os vídeos ficam fora do git).
- Quem grava: **(preencher)**.

## 6. Lista da quinta de manhã

- [ ] Portátil carregado, hotspot testado.
- [ ] 08:10: `https://<render>/health` dá `{"status":"ok"}`.
- [ ] Sessão da conta da demo iniciada na versão publicada, com créditos.
- [ ] Contributos da freguesia da demo contados (ver `docs/guiao-demo.md`): os testes de quarta podem já os ter levado a 5.
- [ ] Build local feito (nível 3) e vídeo no ambiente de trabalho (nível 4).
- [ ] 1–2 min antes da demo: `/health` outra vez, no telemóvel.
