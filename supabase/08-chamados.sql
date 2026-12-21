-- 08 · Chamados de suporte (formulário no sistema). Rodar uma vez no SQL Editor do Supabase.

create table if not exists chamado (
  id uuid primary key default gen_random_uuid(),
  entidade_id uuid not null references entidade(id),
  numero serial,
  criado_por uuid not null references usuario(id),
  assunto text not null,
  categoria text not null default 'duvida' check (categoria in ('duvida','erro','solicitacao')),
  prioridade text not null default 'normal' check (prioridade in ('normal','urgente')),
  descricao text not null,
  status text not null default 'aberto' check (status in ('aberto','em_andamento','resolvido')),
  resposta text,
  respondido_em timestamptz,
  criado_em timestamptz not null default now()
);

alter table chamado enable row level security;

-- cada usuário vê os próprios chamados; o administrador vê todos da entidade
create policy chamado_sel on chamado for select
  using (entidade_id = minha_entidade() and (criado_por = auth.uid() or meu_perfil() = 'admin'));
create policy chamado_ins on chamado for insert
  with check (entidade_id = minha_entidade() and criado_por = auth.uid());
create policy chamado_upd on chamado for update
  using (entidade_id = minha_entidade() and meu_perfil() = 'admin')
  with check (entidade_id = minha_entidade() and meu_perfil() = 'admin');
