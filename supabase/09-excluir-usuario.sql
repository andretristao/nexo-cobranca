-- 09 · Excluir usuário (só administrador). Rodar uma vez no SQL Editor do Supabase.
-- Não exclui a si mesmo nem o último administrador. Se o usuário já tem registros no sistema
-- (ex.: remessas, retornos, chamados), a exclusão é recusada: use "Ativo" para desativar.

create or replace function excluir_usuario(p_id uuid)
returns void
language plpgsql security definer set search_path = public, auth as $$
declare v_ent uuid; v_perfil text;
begin
  if meu_perfil() is distinct from 'admin' then
    raise exception 'Apenas o administrador pode excluir usuários.';
  end if;
  if p_id = auth.uid() then
    raise exception 'Você não pode excluir o próprio usuário.';
  end if;
  select entidade_id, perfil into v_ent, v_perfil from usuario where id = p_id;
  if v_ent is null or v_ent <> minha_entidade() then
    raise exception 'Usuário não encontrado.';
  end if;
  if v_perfil = 'admin' and (select count(*) from usuario where entidade_id = v_ent and perfil = 'admin' and ativo) <= 1 then
    raise exception 'Não é possível excluir o último administrador.';
  end if;
  begin
    delete from auth.users where id = p_id;  -- remove também a linha de usuario (on delete cascade)
  exception when foreign_key_violation then
    raise exception 'Este usuário já tem registros no sistema. Desmarque "Ativo" em vez de excluir.';
  end;
end $$;

revoke all on function excluir_usuario(uuid) from public, anon;
grant execute on function excluir_usuario(uuid) to authenticated;
