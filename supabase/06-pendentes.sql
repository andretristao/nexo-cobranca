-- 06 · Solicitações de acesso pendentes (quem criou login e ainda não foi liberado)
-- Rodar uma vez no SQL Editor do Supabase.

create or replace function solicitacoes_pendentes()
returns table (id uuid, email text, criado_em timestamptz, email_confirmado boolean)
language plpgsql security definer set search_path = public, auth as $$
begin
  if meu_perfil() is distinct from 'admin' then return; end if;
  return query
    select u.id, u.email::text, u.created_at, (u.email_confirmed_at is not null)
      from auth.users u
     where not exists (select 1 from usuario x where x.id = u.id)
       and coalesce(u.raw_user_meta_data->>'app', 'nexo-cobranca') = 'nexo-cobranca'
     order by u.created_at desc;
end $$;

revoke all on function solicitacoes_pendentes() from public, anon;
grant execute on function solicitacoes_pendentes() to authenticated;
