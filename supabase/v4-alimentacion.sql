-- =====================================================================
-- Tusky · Versión 4: alimentación de cada perro.
-- Se ejecuta DESPUÉS de v3-adopcion.sql. Se puede correr más de una vez.
--
-- Guarda peso actual e ideal, comidas al día, croquetas (marca) o natural
-- (detalle), cantidad por comida en vasos (vaso de margarina Regia de 210 g ≈ 90 g de croquetas, o el
-- peso real del vaso del tutor) y observaciones.
--
-- El tutor puede actualizar todo menos el peso ideal y las observaciones,
-- que solo cambia Nancy. La base registra quién hizo el último cambio.
-- =====================================================================

alter table public.perros add column if not exists alimentacion jsonb not null default '{}'::jsonb;

create or replace function public.proteger_alimentacion() returns trigger
language plpgsql set search_path = public as $$
declare
  admin boolean := public.es_admin();
  previo jsonb := case when tg_op = 'UPDATE' then coalesce(old.alimentacion, '{}'::jsonb) else '{}'::jsonb end;
begin
  new.alimentacion := coalesce(new.alimentacion, '{}'::jsonb);
  if new.alimentacion = previo then return new; end if;
  if not admin then
    -- El tutor no toca lo que define Nancy: se conserva lo anterior.
    new.alimentacion := (new.alimentacion - 'peso_ideal' - 'observaciones')
      || jsonb_strip_nulls(jsonb_build_object('peso_ideal', previo->'peso_ideal', 'observaciones', previo->'observaciones'));
  end if;
  new.alimentacion := new.alimentacion || jsonb_build_object(
    'editado_por', case when admin then 'nancy' else 'tutor' end,
    'actualizado', now());
  return new;
end;
$$;
drop trigger if exists proteger_alimentacion on public.perros;
create trigger proteger_alimentacion before insert or update on public.perros
  for each row execute function public.proteger_alimentacion();
