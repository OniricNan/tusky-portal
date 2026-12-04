-- =====================================================================
-- Tusky · Versión 4: alimentación de cada perro.
-- Se ejecuta DESPUÉS de v3-adopcion.sql. Se puede correr más de una vez.
--
-- Nancy llena a mano la alimentación (peso actual e ideal, comidas al día,
-- croquetas con marca o dieta natural con detalle, y observaciones). El
-- tutor la ve en el Perfil de su perro, pero no la puede cambiar.
-- =====================================================================

alter table public.perros add column if not exists alimentacion jsonb not null default '{}'::jsonb;

-- Solo Nancy cambia la alimentación.
create or replace function public.proteger_alimentacion() returns trigger
language plpgsql set search_path = public as $$
begin
  if public.es_admin() then return new; end if;
  if tg_op = 'INSERT' then new.alimentacion := '{}'::jsonb; else new.alimentacion := old.alimentacion; end if;
  return new;
end;
$$;
drop trigger if exists proteger_alimentacion on public.perros;
create trigger proteger_alimentacion before insert or update on public.perros
  for each row execute function public.proteger_alimentacion();
