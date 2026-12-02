-- =====================================================================
-- Tusky · Portal de tutores
-- Esquema de base de datos para Supabase.
-- Cómo usarlo: en Supabase abre "SQL Editor", pega todo este archivo
-- y presiona "Run". Se puede ejecutar una sola vez en un proyecto nuevo.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- Administradoras (Nancy). Se agregan a mano con el script del final.
-- ---------------------------------------------------------------------
create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

create or replace function public.es_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

-- ---------------------------------------------------------------------
-- Tutores y perros
-- ---------------------------------------------------------------------
create table if not exists public.tutores (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users(id) on delete set null,
  codigo text unique not null,
  nombre text not null default '',
  telefono text not null default '',
  correo text not null default '',
  zona text not null default '',
  direccion text not null default '',
  hogar text not null default '',
  contactos jsonb not null default '[]'::jsonb,
  creado timestamptz not null default now()
);

create table if not exists public.perros (
  id uuid primary key default gen_random_uuid(),
  tutor_id uuid not null references public.tutores(id) on delete cascade,
  nombre text not null default '',
  especie text not null default 'Perro',
  raza text not null default '',
  edad text not null default '',
  sexo text not null default '',
  esterilizado text not null default '',
  peso text not null default '',
  color text not null default '',
  origen text not null default '',
  llegada text not null default '',
  foto text not null default '',
  creado timestamptz not null default now()
);

create or replace function public.es_mi_tutor(t uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.tutores where id = t and user_id = auth.uid());
$$;

create or replace function public.es_mi_perro(p uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.perros pe
    join public.tutores t on t.id = pe.tutor_id
    where pe.id = p and t.user_id = auth.uid()
  );
$$;

-- ---------------------------------------------------------------------
-- Rutina diaria, ejercicios semanales y diario
-- ---------------------------------------------------------------------
create table if not exists public.rutina (
  id uuid primary key default gen_random_uuid(),
  perro_id uuid not null references public.perros(id) on delete cascade,
  hora time not null default '08:00',
  titulo text not null default '',
  duracion text not null default '',
  indicacion text not null default ''
);

create table if not exists public.ejercicios (
  id uuid primary key default gen_random_uuid(),
  perro_id uuid not null references public.perros(id) on delete cascade,
  titulo text not null default '',
  hora time not null default '10:00',
  dias smallint[] not null default '{}',   -- 0 = lunes ... 6 = domingo
  pasos text not null default '',
  consejo text not null default '',
  creado timestamptz not null default now()
);

create table if not exists public.diario (
  id uuid primary key default gen_random_uuid(),
  perro_id uuid not null references public.perros(id) on delete cascade,
  fecha date not null,
  item_tipo text not null check (item_tipo in ('rutina', 'ejercicio')),
  item_id uuid not null,
  hecho boolean not null default true,
  calificacion smallint check (calificacion between 1 and 3),
  nota text not null default '',
  actualizado timestamptz not null default now(),
  unique (perro_id, fecha, item_tipo, item_id)
);

-- ---------------------------------------------------------------------
-- Historial clínico y conductual
-- ---------------------------------------------------------------------
create table if not exists public.historial (
  id uuid primary key default gen_random_uuid(),
  perro_id uuid not null references public.perros(id) on delete cascade,
  tipo text not null check (tipo in ('clinico', 'conductual')),
  categoria text not null default '',
  fecha date not null default current_date,
  detalle text not null default '',
  intensidad text not null default '',
  profesional text not null default '',
  autor text not null default 'tutor' check (autor in ('tutor', 'nancy')),
  foto text not null default '',
  creado timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Plan de trabajo, notas de Nancy e informe etológico
-- ---------------------------------------------------------------------
create table if not exists public.planes (
  perro_id uuid primary key references public.perros(id) on delete cascade,
  semana int not null default 1,
  sesiones int not null default 8,
  realizadas int not null default 0,
  frecuencia text not null default '',
  pago text not null default '',
  motivo text not null default '',
  objetivos jsonb not null default '[]'::jsonb,
  tarea text not null default '',
  actualizado timestamptz not null default now()
);

create table if not exists public.notas (
  id uuid primary key default gen_random_uuid(),
  perro_id uuid not null references public.perros(id) on delete cascade,
  fecha date not null default current_date,
  texto text not null,
  creado timestamptz not null default now()
);

create table if not exists public.informes (
  perro_id uuid primary key references public.perros(id) on delete cascade,
  titulo text not null default '',
  secciones jsonb not null default '[]'::jsonb,
  foto text not null default '',
  publicado boolean not null default false,
  actualizado timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Seguridad: cada tutor ve solo lo suyo; Nancy ve y edita todo.
-- ---------------------------------------------------------------------
alter table public.admins     enable row level security;
alter table public.tutores    enable row level security;
alter table public.perros     enable row level security;
alter table public.rutina     enable row level security;
alter table public.ejercicios enable row level security;
alter table public.diario     enable row level security;
alter table public.historial  enable row level security;
alter table public.planes     enable row level security;
alter table public.notas      enable row level security;
alter table public.informes   enable row level security;

create policy admins_ver on public.admins for select using (user_id = auth.uid());

create policy tutores_ver on public.tutores for select using (public.es_admin() or user_id = auth.uid());
create policy tutores_crear on public.tutores for insert with check (public.es_admin());
create policy tutores_editar on public.tutores for update
  using (public.es_admin() or user_id = auth.uid())
  with check (public.es_admin() or user_id = auth.uid());
create policy tutores_borrar on public.tutores for delete using (public.es_admin());

create policy perros_ver on public.perros for select using (public.es_admin() or public.es_mi_tutor(tutor_id));
create policy perros_crear on public.perros for insert with check (public.es_admin());
create policy perros_editar on public.perros for update
  using (public.es_admin() or public.es_mi_tutor(tutor_id))
  with check (public.es_admin() or public.es_mi_tutor(tutor_id));
create policy perros_borrar on public.perros for delete using (public.es_admin());

-- Solo Nancy escribe rutina, ejercicios, planes y notas; el tutor los lee.
create policy rutina_ver on public.rutina for select using (public.es_admin() or public.es_mi_perro(perro_id));
create policy rutina_admin on public.rutina for all using (public.es_admin()) with check (public.es_admin());
create policy ejercicios_ver on public.ejercicios for select using (public.es_admin() or public.es_mi_perro(perro_id));
create policy ejercicios_admin on public.ejercicios for all using (public.es_admin()) with check (public.es_admin());
create policy planes_ver on public.planes for select using (public.es_admin() or public.es_mi_perro(perro_id));
create policy planes_admin on public.planes for all using (public.es_admin()) with check (public.es_admin());
create policy notas_ver on public.notas for select using (public.es_admin() or public.es_mi_perro(perro_id));
create policy notas_admin on public.notas for all using (public.es_admin()) with check (public.es_admin());

-- El informe solo lo ve el tutor cuando Nancy lo publica.
create policy informes_ver on public.informes for select
  using (public.es_admin() or (publicado and public.es_mi_perro(perro_id)));
create policy informes_admin on public.informes for all using (public.es_admin()) with check (public.es_admin());

-- El diario lo llena el tutor; Nancy puede verlo y corregirlo.
create policy diario_ver on public.diario for select using (public.es_admin() or public.es_mi_perro(perro_id));
create policy diario_crear on public.diario for insert with check (public.es_admin() or public.es_mi_perro(perro_id));
create policy diario_editar on public.diario for update
  using (public.es_admin() or public.es_mi_perro(perro_id))
  with check (public.es_admin() or public.es_mi_perro(perro_id));
create policy diario_borrar on public.diario for delete using (public.es_admin() or public.es_mi_perro(perro_id));

-- Historial: el tutor agrega y edita sus entradas; las de Nancy solo las cambia ella.
create policy historial_ver on public.historial for select using (public.es_admin() or public.es_mi_perro(perro_id));
create policy historial_crear on public.historial for insert
  with check (public.es_admin() or (public.es_mi_perro(perro_id) and autor = 'tutor'));
create policy historial_editar on public.historial for update
  using (public.es_admin() or (public.es_mi_perro(perro_id) and autor = 'tutor'))
  with check (public.es_admin() or (public.es_mi_perro(perro_id) and autor = 'tutor'));
create policy historial_borrar on public.historial for delete
  using (public.es_admin() or (public.es_mi_perro(perro_id) and autor = 'tutor'));

-- ---------------------------------------------------------------------
-- Código de invitación
-- ---------------------------------------------------------------------
-- Muestra el nombre del tutor y de sus perros antes de crear la cuenta.
create or replace function public.ver_codigo(c text)
returns table (tutor text, perros text)
language sql stable security definer set search_path = public as $$
  select t.nombre,
         coalesce((select string_agg(p.nombre, ', ' order by p.creado) from public.perros p where p.tutor_id = t.id), '')
  from public.tutores t
  where upper(t.codigo) = upper(trim(c)) and t.user_id is null;
$$;

-- Une la cuenta recién creada con el perfil que preparó Nancy.
create or replace function public.reclamar_codigo(c text)
returns uuid
language plpgsql security definer set search_path = public as $$
declare
  tid uuid;
begin
  if auth.uid() is null then
    raise exception 'Primero tienes que iniciar sesión.';
  end if;
  if exists (select 1 from public.tutores where user_id = auth.uid()) then
    raise exception 'Tu cuenta ya está conectada a un perfil.';
  end if;
  update public.tutores
     set user_id = auth.uid(),
         correo = case when correo = '' then coalesce(auth.email(), '') else correo end
   where upper(codigo) = upper(trim(c)) and user_id is null
  returning id into tid;
  if tid is null then
    raise exception 'El código no es válido o ya fue usado.';
  end if;
  return tid;
end;
$$;

revoke all on function public.reclamar_codigo(text) from public;
grant execute on function public.ver_codigo(text) to anon, authenticated;
grant execute on function public.reclamar_codigo(text) to authenticated;

-- Los proyectos nuevos de Supabase no dan acceso a las tablas por defecto.
-- Se lo damos a los usuarios con sesión; las políticas RLS de arriba siguen
-- decidiendo qué filas ve cada uno.
grant usage on schema public to authenticated;
grant select, insert, update, delete on
  public.admins, public.tutores, public.perros, public.rutina, public.ejercicios,
  public.diario, public.historial, public.planes, public.notas, public.informes
  to authenticated;
grant usage, select on all sequences in schema public to authenticated;

-- ---------------------------------------------------------------------
-- Fotos (privadas). Cada archivo va en una carpeta con el id del tutor.
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('fotos', 'fotos', false)
on conflict (id) do nothing;

create policy fotos_ver on storage.objects for select to authenticated
  using (bucket_id = 'fotos' and (
    public.es_admin() or exists (
      select 1 from public.tutores t
      where t.id::text = (storage.foldername(name))[1] and t.user_id = auth.uid())));

create policy fotos_subir on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos' and (
    public.es_admin() or exists (
      select 1 from public.tutores t
      where t.id::text = (storage.foldername(name))[1] and t.user_id = auth.uid())));

create policy fotos_borrar on storage.objects for delete to authenticated
  using (bucket_id = 'fotos' and (
    public.es_admin() or exists (
      select 1 from public.tutores t
      where t.id::text = (storage.foldername(name))[1] and t.user_id = auth.uid())));
