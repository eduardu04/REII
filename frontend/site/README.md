# REII — site público

Landing pages do REII (vender ou arrendar, lado a lado). Fica em `frontend/site/`, separado da app em `frontend/`. A estrutura e o copy seguem o documento
**"REII — Contexto e estrutura do site"**.

## Stack
- **Next.js 16** (App Router, Turbopack, Cache Components) + **React 19** + **TypeScript**
- **Tailwind CSS 4** com os tokens da marca em `src/app/globals.css`
- **shadcn/ui** (base-ui) em `src/components/ui`
- **Motion** (`motion/react`, carregado com `LazyMotion`) para entradas e scroll
- **lucide-react** só nos ecrãs da app desenhados em código (as páginas públicas não usam ícones)

## Começar
```bash
cd frontend/site
npm install
npm run dev     # http://localhost:3000
npm run build   # build de produção
npm run lint
```
Variável opcional: `NEXT_PUBLIC_APP_URL` — endereço da app (onboarding). Sem ela, os botões apontam para `#`.

Para rever o conteúdo sem animações (útil em capturas): abrir `http://localhost:3000/?static`.

## Estrutura
```
src/
  app/                  rotas (/, /como-funciona, /para-quem, /precos, /sobre, /contactos, /privacidade, /aviso-legal)
  components/
    ui/                 componentes shadcn (não editar à mão sem motivo)
    layout/             cabeçalho e rodapé
    brand/              logótipo
    motion/             primitivas de animação (Reveal, WordReveal, CountUp)
    shared/             peças usadas em várias páginas (formulário de morada, títulos de secção)
  features/<pagina>/
    sections/           uma secção = um ficheiro, pela ordem da página
  features/demo/        a app recriada e animada (cursor que clica e escreve); as contas seguem as regras do motor
  features/legal/       componente partilhado das páginas legais
  content/              copy e dados de demonstração (separados do layout)
  config/site.ts        nome, navegação, fontes, URL da app
  lib/                  utilitários (cn, formatação pt-PT)
```

## Regras
- **Cores:** branco e cinzento (`surface`) alternados por secção; creme (`cream`) só dentro dos ecrãs da app; verde-escuro (`rent`, `rent-deep`) é a cor da marca (botões, rodapé, abertura de Preços).
- **Cores com significado nos dados:** terracota (`sell`) = Vender, verde (`rent`) = Arrendar. Nunca ao contrário.
- **Tipografia:** Manrope em tudo (a do logótipo). Escala em `globals.css`: `type-display`, `type-h2`, `type-h3`, `type-lead`, `type-label`.
- **Logótipo:** `components/brand/logo.tsx` (vetorizado do ficheiro da marca, `public/brand/reii-logo.svg`); usa `currentColor`.
- **Fotografias:** em `src/assets/photos`, sempre com `next/image` (otimização e blur automáticos).
- **Sem ícones decorativos nem linhas retas:** só tipografia e painéis arredondados.
- **Movimento contido:** entradas com fade + 16 px; só anda a demonstração que está no ecrã; respeitar `prefers-reduced-motion` (a demo mostra cada ecrã já no fim, sem cursor).
- **Demonstração da app (`features/demo`):** a app recriada em código, desenhada a 1180 px e reduzida em proporção; abaixo de 700 px usa um desenho de 500 px sem barra lateral. Os números vêm de `features/demo/data.ts` (valores de demonstração) e de `features/demo/engine.ts` (as regras do motor, sem dados fiscais).
- **Dentro do `MotionProvider` usar `m.*`**, não `motion.*` (modo `strict`).
- **Números em pt-PT:** `formatEuro` / `formatPercent` de `src/lib/format.ts`.
- **Nada inventado:** sem testemunhos, logótipos de clientes ou estatísticas de utilizadores. Valores de exemplo levam a etiqueta "valores de demonstração".
- **Responsivo primeiro no telemóvel** (margem lateral de 16 px, sem scroll horizontal).

## Páginas
- `/` Início
- `/como-funciona` Como funciona
- `/para-quem` Para quem é
- `/precos` Preços (pagamento por uso; os valores em euros estão escondidos com `pricesAnnounced = false` em `src/content/pricing.ts`, até a equipa os definir)
- `/sobre` Sobre nós
- `/contactos` Contactos (email de apoio em `siteConfig.supportEmail`, por confirmar)
- `/privacidade` e `/aviso-legal` (texto em `src/content/legal.ts`, a rever pela equipa antes de publicar)

## Branches
Trabalho novo num branch (`feat/...`, `fix/...`) e Pull Request para `main`, como no resto do repositório.
