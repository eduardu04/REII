-- REII · migração do MVP para a demo de 10/12
-- Incremental, em cima de 20261125000000_esquema_inicial.sql.
-- NF04: a BD não guarda nome, email nem morada. O utilizador é o `sub` do Clerk (texto).
-- Escrita: só o backend FastAPI (chave secreta, ignora RLS).

-- ---------------------------------------------------------------------------
-- Utilizadores e pagamentos (créditos)
-- ---------------------------------------------------------------------------

-- Um utilizador por `sub` do Clerk. Só guarda o saldo de créditos e o perfil (opcional).
create table public.utilizadores (
  id          text primary key,                       -- `sub` do Clerk
  saldo       int not null default 0 check (saldo >= 0),
  situacao    text,                                   -- perfil: situação do proprietário
  prioridade  text,                                   -- perfil: o que mais pesa na decisão
  criado_em   timestamptz not null default now()
);

-- Um pagamento por sessão do Stripe (a chave primária garante que cada sessão credita uma só vez).
create table public.pagamentos (
  sessao_stripe text primary key,
  utilizador_id text not null references public.utilizadores(id),
  pacote        text not null,                      -- 'uma' | 'familia' | 'investidor'
  creditos      int not null,
  criado_em     timestamptz not null default now()
);

-- RLS ligado e sem políticas: só o backend (chave secreta) lê e escreve.
alter table public.utilizadores enable row level security;
alter table public.pagamentos   enable row level security;

-- ---------------------------------------------------------------------------
-- Imóveis: o dono passa a ser o utilizador; saem os dados de morada (NF04)
-- ---------------------------------------------------------------------------

alter table public.imoveis rename column sessao_id to utilizador_id;
alter index if exists public.imoveis_sessao_id_idx rename to imoveis_utilizador_id_idx;

alter table public.imoveis
  drop column morada_aprox,
  drop column lat,
  drop column lng;

-- Dados fiscais opcionais (mais-valias): todos podem ficar a null.
alter table public.imoveis
  add column vpt                numeric,   -- valor patrimonial tributário (€)
  add column valor_aquisicao    numeric,   -- valor de compra (€)
  add column data_aquisicao     date,
  add column encargos_aquisicao numeric;   -- despesas da compra (€)

-- RF01A: preço ou renda que o proprietário pratica ({tipo, valor, data_ref}); opcional.
alter table public.imoveis
  add column if not exists valor_praticado jsonb;

alter table public.imoveis
  add constraint imoveis_estado_check check (estado in ('novo', 'bom', 'para_obras'));

-- ---------------------------------------------------------------------------
-- Contributos: anónimos (sem sessão nem utilizador) e com origem
-- ---------------------------------------------------------------------------

alter table public.contributos drop column sessao_id;

alter table public.contributos
  add column origem    text not null default 'utilizador'
    check (origem in ('utilizador', 'fonte_publica')),
  add column fonte_url text;

-- Um contributo de fonte pública tem sempre de apontar para a fonte.
alter table public.contributos
  add constraint contributos_fonte_check check (origem = 'utilizador' or fonte_url is not null);

-- ---------------------------------------------------------------------------
-- Análises: o dono passa a ser o utilizador
-- ---------------------------------------------------------------------------

alter table public.analises rename column sessao_id to utilizador_id;
alter index if exists public.analises_sessao_id_idx rename to analises_utilizador_id_idx;

-- Em `analises.entradas` guarda-se {"pressupostos": …, "estimativa": …}.

-- ---------------------------------------------------------------------------
-- INE: nomes dos indicadores
-- ---------------------------------------------------------------------------

comment on column public.indicadores_ine.indicador is
  'venda_mediana_eur_m2 | renda_mediana_eur_m2';

-- ---------------------------------------------------------------------------
-- Funções atómicas de créditos (o PostgREST não faz `saldo = saldo + n` atómico)
-- ---------------------------------------------------------------------------

-- Debita p_n créditos e devolve o novo saldo. Sem saldo suficiente (ou sem utilizador),
-- levanta a exceção `saldo_insuficiente`. O teste do saldo e o débito são um só `update`,
-- por isso dois pedidos em simultâneo nunca deixam o saldo negativo.
create function public.debitar_creditos(p_uid text, p_n int)
returns int
language plpgsql
set search_path = public
as $$
declare
  v_saldo int;
begin
  if p_n is null or p_n <= 0 then
    raise exception 'creditos_invalidos';
  end if;

  update public.utilizadores
     set saldo = saldo - p_n
   where id = p_uid
     and saldo >= p_n
  returning saldo into v_saldo;

  if not found then
    raise exception 'saldo_insuficiente';
  end if;

  return v_saldo;
end;
$$;

-- Regista um pagamento do Stripe e soma os créditos, tudo na mesma transação.
-- Devolve true se creditou, false se a sessão já tinha sido creditada
-- (o Stripe pode reenviar o webhook).
create function public.creditar_pagamento(
  p_sessao text, p_uid text, p_pacote text, p_creditos int
)
returns boolean
language plpgsql
set search_path = public
as $$
declare
  v_inseridos int;
begin
  if p_creditos is null or p_creditos <= 0 then
    raise exception 'creditos_invalidos';
  end if;

  insert into public.utilizadores (id) values (p_uid)
  on conflict (id) do nothing;

  insert into public.pagamentos (sessao_stripe, utilizador_id, pacote, creditos)
  values (p_sessao, p_uid, p_pacote, p_creditos)
  on conflict (sessao_stripe) do nothing;

  get diagnostics v_inseridos = row_count;

  if v_inseridos = 0 then
    return false;
  end if;

  update public.utilizadores
     set saldo = saldo + p_creditos
   where id = p_uid;

  return true;
end;
$$;

-- Só o backend (service_role) as pode chamar.
revoke execute on function public.debitar_creditos(text, int) from public, anon, authenticated;
revoke execute on function public.creditar_pagamento(text, text, text, int) from public, anon, authenticated;
grant execute on function public.debitar_creditos(text, int) to service_role;
grant execute on function public.creditar_pagamento(text, text, text, int) to service_role;
