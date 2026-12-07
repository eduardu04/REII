# REII · Real Estate Investment Intelligence

Plataforma web que ajuda a decidir o que fazer com um imóvel: **vender** ou **arrendar** (longa duração), com os indicadores financeiros, as fontes e os pressupostos à vista. Decisões informadas e independentes, sem comissões de imobiliárias.

É para proprietários particulares (sobretudo herdeiros e donos de segunda habitação) e para profissionais que gerem vários imóveis (pequenos investidores, gestoras de arrendamento, contabilistas, advogados de heranças).

Projeto de grupo de **CVPBT (Grupo 11)** e **GPTSI (Grupo 9)**, Iscte, 2026/27.

## Arquitetura

```
website (Next.js, Vercel) ──▶ MVP (Next.js, Vercel) ──HTTPS──▶ API REST (FastAPI, Render) ──▶ PostgreSQL (Supabase)
                                                                   │
                                                                   ├─ motores de estimativa e financeiro (Python: calculam todos os valores)
                                                                   ├─ agentes Recolha, Mercado e Explicação (API da Anthropic; não calculam valores)
                                                                   ├─ INE e BPstat (APIs públicas)
                                                                   └─ Stripe em modo de teste (pacotes de créditos)
```

Detalhe em [`docs/arquitetura.md`](docs/arquitetura.md).

## Estrutura

| Pasta | O quê |
|---|---|
| `frontend/site/` | Website corporativo em Next.js: Início, Como funciona, Para quem é, Preços (ver `frontend/site/README.md`) |
| `frontend/app/` | MVP (Next.js) |
| `backend/` | API FastAPI + motores de estimativa e financeiro |
| `supabase/` | Migrações da base de dados |
| `docs/` | Arquitetura e MVP |

## Correr localmente

```bash
# backend
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload       # http://localhost:8000/docs

# MVP
cd frontend/app
npm install
cp .env.example .env.local
npm run dev -- -p 3010               # http://localhost:3010 (= APP_URL do backend)

# site público (os botões «Entrar» e «Analisar» levam ao MVP em NEXT_PUBLIC_APP_URL)
cd frontend/site
npm install
cp .env.example .env.local           # NEXT_PUBLIC_APP_URL=http://localhost:3010
npm run dev -- -p 3001               # http://localhost:3001
```

## Regras do repositório

- `main` é sempre o que está entregável. Trabalho novo num branch (`feat/...`, `fix/...`) e Pull Request.
- Nunca fazer commit de chaves (`.env` está no `.gitignore`).
- O uso de IA é permitido, mas tem de ser revisto pelo grupo e registado no anexo de prompts do relatório.

## Equipa

Eduardo Carvalho (Backend e IA) · Miguel Quinta (Análise de Dados e Financeira) · Fredson Munguambe (Frontend e Experiência do Utilizador) · Vicente Viela (Product Owner) · Manuel Vidal (Gestor de documentação) · Francisco Cabral (Project Manager) · Mauro Fortes (Marketing e Comunicação)
