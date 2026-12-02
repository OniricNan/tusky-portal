-- =====================================================================
-- Tusky · Versión 2: portada editable, contactos actuales, su día en
-- 24 horas, tarjetas de recompensa, seguimiento después del programa,
-- retos, escalera de beneficios y bloqueo por 6 meses de inactividad.
-- Se ejecuta DESPUÉS de esquema.sql y contenido.sql. Se puede correr
-- más de una vez sin romper nada.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Columnas nuevas
-- ---------------------------------------------------------------------
alter table public.rutina add column if not exists tipo text not null default '';
alter table public.ejercicios add column if not exists duracion_min int not null default 10;

alter table public.perros add column if not exists horas_sueno numeric not null default 0;  -- 0 = usar lo sugerido por edad
alter table public.perros add column if not exists vet_actual jsonb not null default '{}'::jsonb;
alter table public.perros add column if not exists educadores jsonb not null default '[]'::jsonb;

alter table public.tutores add column if not exists horas_sesion numeric not null default 2;
alter table public.tutores add column if not exists estado text not null default 'programa';
alter table public.tutores add column if not exists fin_programa date;
alter table public.tutores add column if not exists ultima_sesion date;
alter table public.tutores add column if not exists ultimo_acceso timestamptz not null default now();
alter table public.tutores add column if not exists bloqueado boolean not null default false;

alter table public.diario add column if not exists reaccion text not null default '';

-- ---------------------------------------------------------------------
-- Lo que solo Nancy (o el propio sistema) puede cambiar
-- ---------------------------------------------------------------------
create or replace function public.proteger_tutor() returns trigger
language plpgsql set search_path = public as $$
begin
  if public.es_admin() or coalesce(current_setting('tusky.sistema', true), '') = '1' then
    return new;
  end if;
  new.codigo := old.codigo;
  new.user_id := old.user_id;
  new.horas_sesion := old.horas_sesion;
  new.estado := old.estado;
  new.fin_programa := old.fin_programa;
  new.ultima_sesion := old.ultima_sesion;
  new.ultimo_acceso := old.ultimo_acceso;
  new.bloqueado := old.bloqueado;
  return new;
end;
$$;
drop trigger if exists proteger_tutor on public.tutores;
create trigger proteger_tutor before update on public.tutores
  for each row execute function public.proteger_tutor();

create or replace function public.proteger_reaccion() returns trigger
language plpgsql set search_path = public as $$
begin
  if public.es_admin() then return new; end if;
  if tg_op = 'INSERT' then
    new.reaccion := '';
  else
    new.reaccion := old.reaccion;
  end if;
  return new;
end;
$$;
drop trigger if exists proteger_reaccion on public.diario;
create trigger proteger_reaccion before insert or update on public.diario
  for each row execute function public.proteger_reaccion();


-- El código de invitación también lo cambia el sistema (por eso marca tusky.sistema).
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
  perform set_config('tusky.sistema', '1', true);
  update public.tutores
     set user_id = auth.uid(),
         ultimo_acceso = now(),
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
grant execute on function public.reclamar_codigo(text) to authenticated;

-- Un tutor bloqueado deja de ver y escribir los datos de su perro.
create or replace function public.es_mi_tutor(t uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.tutores where id = t and user_id = auth.uid() and not bloqueado);
$$;

create or replace function public.es_mi_perro(p uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.perros pe
    join public.tutores t on t.id = pe.tutor_id
    where pe.id = p and t.user_id = auth.uid() and not t.bloqueado
  );
$$;

-- Al entrar: si pasaron 6 meses sin actividad, bloquea; si no, anota el acceso.
create or replace function public.marcar_acceso() returns boolean
language plpgsql security definer set search_path = public as $$
declare
  t public.tutores%rowtype;
begin
  select * into t from public.tutores where user_id = auth.uid();
  if not found then return false; end if;
  if t.bloqueado then return true; end if;
  perform set_config('tusky.sistema', '1', true);
  if t.ultimo_acceso < now() - interval '180 days' then
    update public.tutores set bloqueado = true where id = t.id;
    return true;
  end if;
  update public.tutores set ultimo_acceso = now() where id = t.id;
  return false;
end;
$$;
revoke all on function public.marcar_acceso() from public;
grant execute on function public.marcar_acceso() to authenticated;

-- ---------------------------------------------------------------------
-- Tarjetas de recompensa
-- ---------------------------------------------------------------------
create table if not exists public.tarjetas (
  id uuid primary key default gen_random_uuid(),
  tipo text not null default 'lectura' check (tipo in ('lectura', 'raza', 'seguir', 'dato')),
  titulo text not null default '',
  texto text not null default '',
  consejo text not null default '',
  raza text not null default '',
  enlace text not null default '',
  activa boolean not null default true,
  orden int not null default 0,
  creado timestamptz not null default now()
);

create table if not exists public.tarjetas_ganadas (
  id uuid primary key default gen_random_uuid(),
  perro_id uuid not null references public.perros(id) on delete cascade,
  tarjeta_id uuid not null references public.tarjetas(id) on delete cascade,
  semana date not null,
  sorpresa boolean not null default false,
  creado timestamptz not null default now(),
  unique (perro_id, tarjeta_id)
);

-- ---------------------------------------------------------------------
-- Retos (después del programa)
-- ---------------------------------------------------------------------
create table if not exists public.retos (
  id uuid primary key default gen_random_uuid(),
  titulo text not null default '',
  descripcion text not null default '',
  frecuencia text not null default 'semanal' check (frecuencia in ('semanal', 'mensual')),
  activo boolean not null default true,
  orden int not null default 0,
  creado timestamptz not null default now()
);

create table if not exists public.retos_hechos (
  id uuid primary key default gen_random_uuid(),
  perro_id uuid not null references public.perros(id) on delete cascade,
  reto_id uuid not null references public.retos(id) on delete cascade,
  periodo date not null,
  nota text not null default '',
  creado timestamptz not null default now(),
  unique (perro_id, reto_id, periodo)
);

alter table public.tarjetas enable row level security;
alter table public.tarjetas_ganadas enable row level security;
alter table public.retos enable row level security;
alter table public.retos_hechos enable row level security;

drop policy if exists tarjetas_ver on public.tarjetas;
drop policy if exists tarjetas_admin on public.tarjetas;
create policy tarjetas_ver on public.tarjetas for select to authenticated using (activa or public.es_admin());
create policy tarjetas_admin on public.tarjetas for all to authenticated using (public.es_admin()) with check (public.es_admin());

drop policy if exists ganadas_ver on public.tarjetas_ganadas;
drop policy if exists ganadas_crear on public.tarjetas_ganadas;
drop policy if exists ganadas_admin on public.tarjetas_ganadas;
create policy ganadas_ver on public.tarjetas_ganadas for select to authenticated using (public.es_admin() or public.es_mi_perro(perro_id));
create policy ganadas_crear on public.tarjetas_ganadas for insert to authenticated with check (public.es_admin() or public.es_mi_perro(perro_id));
create policy ganadas_admin on public.tarjetas_ganadas for delete to authenticated using (public.es_admin());

drop policy if exists retos_ver on public.retos;
drop policy if exists retos_admin on public.retos;
create policy retos_ver on public.retos for select to authenticated using (activo or public.es_admin());
create policy retos_admin on public.retos for all to authenticated using (public.es_admin()) with check (public.es_admin());

drop policy if exists hechos_ver on public.retos_hechos;
drop policy if exists hechos_crear on public.retos_hechos;
drop policy if exists hechos_borrar on public.retos_hechos;
create policy hechos_ver on public.retos_hechos for select to authenticated using (public.es_admin() or public.es_mi_perro(perro_id));
create policy hechos_crear on public.retos_hechos for insert to authenticated with check (public.es_admin() or public.es_mi_perro(perro_id));
create policy hechos_borrar on public.retos_hechos for delete to authenticated using (public.es_admin() or public.es_mi_perro(perro_id));

grant select, insert, update, delete on
  public.tarjetas, public.tarjetas_ganadas, public.retos, public.retos_hechos
  to authenticated;

-- ---------------------------------------------------------------------
-- Contenido inicial (solo si no existe; Nancy lo edita en su panel)
-- ---------------------------------------------------------------------
update public.contenido set valor = jsonb_build_object(
  'horas', 2,
  'frase', 'La semana tiene 168 horas. Con nosotros pasa 2.',
  'puntos', jsonb_build_array(
    'Aprendas a leer a tu perro y anotes lo que ves.',
    'Cumplas la rutina todos los días, no solo el día de la sesión.',
    'Sigas las indicaciones y nos cuentes cuando algo no funcione.'))
where clave = 'como' and not (valor ? 'horas');

update public.contenido set valor = jsonb_build_object(
  'nombre', 'Nancy Cárdenas',
  'titulo', 'Etóloga · B.Sc. Domestic Animal Ethology and Welfare, University College Dublin',
  'foto', '',
  'resumen', 'Me especializo en la conducta y la emocionalidad del perro desde una perspectiva neurobiológica. Mi propósito es que entiendas qué ocurre en su sistema nervioso cuando siente miedo, frustración o seguridad, y cómo eso se refleja en lo que hace, para construir juntos una convivencia amena en la que se respeten tus límites y los suyos.

Me formé en el University College Dublin, en Irlanda, y complementé mi formación con cursos de especialización, entre ellos un diplomado en genética de las razas. Ahí profundicé en cómo miles de años de selección artificial influyen en el comportamiento de tu perro, incluso si es mestizo, para ayudarte a crear un ambiente que atienda sus predisposiciones genéticas antes de que se vuelvan un problema.

Crecí en este rubro desde muy joven, entre voluntariados, albergues y casas temporales, y tomé mi primer curso de formación a los 16 años. Desde mi graduación acumulo más de 5 años de experiencia profesional. Los casos de miedos y fobias son los que más disfruto trabajar, porque me permiten acompañar muy de cerca el progreso de cada perro, y también son en los que más he podido ayudar. Nunca dudo en consultar a especialistas: me parece muy enriquecedor trabajar junto a veterinarios, educadores y otros profesionales, porque cada uno aporta una mirada distinta, y muchas veces eso es clave para entender el panorama completo.')
where clave = 'nancy' and coalesce(valor->>'resumen', '') = '';

insert into public.contenido (clave, valor) values
('escalera', '{"falla":"baja","niveles":[
  {"meses":1,"texto":"Precio de programa"},
  {"meses":2,"texto":"25% menos"},
  {"meses":4,"texto":"50% menos"},
  {"meses":6,"texto":"Gratis","sin_fallas":true}
]}'::jsonb)
on conflict (clave) do nothing;

insert into public.tarjetas (tipo, titulo, texto, consejo, raza, orden)
select * from (values
  ('lectura', 'Mover la cola no siempre es alegría',
   'Una cola alta y rígida que se mueve rápido puede indicar tensión o alerta, no felicidad. Antes de acercarte a un perro, mira el cuerpo completo: boca, orejas, mirada y postura.',
   'Esta semana, observa su cola cuando llegan visitas.', '', 1),
  ('lectura', 'Bostezos que no son de sueño',
   'Bostezar fuera de contexto, lamerse la nariz o girar la cabeza pueden ser señales de que tu perro se siente incómodo y está intentando calmarse.',
   'Anota en el diario cuándo bosteza sin estar cansado.', '', 2),
  ('raza', 'Pastor alemán: una mente que pide trabajo',
   'Fue seleccionado para pastorear y vigilar, así que suele necesitar retos mentales todos los días, no solo paseo. Los juegos de olfato y los ejercicios cortos lo ayudan a canalizar esa energía.',
   'Prueba esconder su comida para que la busque con el olfato.', 'Pastor alemán', 3),
  ('dato', 'El olfato también cansa',
   'Diez minutos de olfatear con calma pueden cansar a tu perro tanto como un paseo largo. Dejarlo oler en el paseo no es perder el tiempo: es parte de su bienestar.',
   'En el próximo paseo, deja que huela sin apurarlo.', '', 4)
) as v(tipo, titulo, texto, consejo, raza, orden)
where not exists (select 1 from public.tarjetas);

insert into public.retos (titulo, descripcion, frecuencia, orden)
select * from (values
  ('Visitar un parque nuevo', 'Elige un parque al que nunca hayan ido y dale tiempo para explorarlo a su ritmo.', 'semanal', 1),
  ('Compartir espacio con otro perro al menos 30 minutos, en calma', 'Busca un perro tranquilo que ya conozcas. Mantengan distancia al principio y celebra la calma.', 'semanal', 2),
  ('Ir a un café y practicar el protocolo de calma', 'Elige un lugar tranquilo y una hora con poca gente. Lleva su manta y algo para masticar.', 'mensual', 3),
  ('Ir de excursión con tu perro', 'Un paseo largo en la naturaleza, con agua, pausas y mucho olfateo.', 'mensual', 4)
) as v(titulo, descripcion, frecuencia, orden)
where not exists (select 1 from public.retos);
