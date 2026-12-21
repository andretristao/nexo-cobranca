-- 07 · Recusar solicitação de acesso pendente (apaga o login de quem ainda não foi liberado)
-- Rodar uma vez no SQL Editor do Supabase.

create or replace function recusar_solicitacao(p_id uuid)
returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  if meu_perfil() is distinct from 'admin' then
    raise exception 'Apenas o administrador pode recusar solicitações.';
  end if;
  -- só apaga quem ainda NÃO foi liberado (não tem linha em usuario)
  if exists (select 1 from usuario x where x.id = p_id) then
    raise exception 'Este usuário já foi liberado. Desative-o na lista abaixo.';
  end if;
  delete from auth.users where id = p_id
    and coalesce(raw_user_meta_data->>'app', 'nexo-cobranca') = 'nexo-cobranca';
end $$;

revoke all on function recusar_solicitacao(uuid) from public, anon;
grant execute on function recusar_solicitacao(uuid) to authenticated;
