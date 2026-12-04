-- =====================================================================
-- Tusky · Versión 3: perros en adopción.
-- Se ejecuta DESPUÉS de v2-seguimiento.sql. Se puede correr más de una vez.
--
-- Un perro en adopción es un perro normal del portal (de un refugio u
-- hogar temporal creado como "tutor"), con la ficha de adopción activa.
-- La página pública solo ve lo que devuelve adopcion_lista(): foto pública,
-- datos básicos, perfil etológico publicado, adoptante sugerido y cuánto
-- se está trabajando con él. Nunca el diario, el historial ni el tutor.
-- =====================================================================

alter table public.perros add column if not exists adopcion jsonb not null default '{}'::jsonb;

-- Solo Nancy cambia la ficha de adopción.
create or replace function public.proteger_adopcion() returns trigger
language plpgsql set search_path = public as $$
begin
  if public.es_admin() then return new; end if;
  if tg_op = 'INSERT' then new.adopcion := '{}'::jsonb; else new.adopcion := old.adopcion; end if;
  return new;
end;
$$;
drop trigger if exists proteger_adopcion on public.perros;
create trigger proteger_adopcion before insert or update on public.perros
  for each row execute function public.proteger_adopcion();

create or replace function public.adopcion_lista() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(x order by x->>'nombre'), '[]'::jsonb) from (
    select jsonb_build_object(
      'id', p.id, 'nombre', p.nombre, 'raza', p.raza, 'edad', p.edad, 'sexo', p.sexo,
      'esterilizado', p.esterilizado, 'peso', p.peso,
      'adopcion', p.adopcion - 'notas',
      'informe', case when i.publicado then jsonb_build_object('titulo', i.titulo, 'secciones', i.secciones) end,
      'ultima', (select max(d.fecha) from public.diario d where d.perro_id = p.id and d.hecho),
      'dias14', (select count(distinct d.fecha) from public.diario d where d.perro_id = p.id and d.hecho and d.fecha >= current_date - 13),
      'sesiones', coalesce(pl.realizadas, 0), 'sesiones_total', coalesce(pl.sesiones, 0)
    ) as x
    from public.perros p
    left join public.informes i on i.perro_id = p.id
    left join public.planes pl on pl.perro_id = p.id
    where coalesce((p.adopcion->>'activo')::boolean, false)
      and coalesce(p.adopcion->>'estado', 'disponible') in ('disponible', 'en_proceso')
  ) s;
$$;
revoke all on function public.adopcion_lista() from public;
grant execute on function public.adopcion_lista() to anon, authenticated;
