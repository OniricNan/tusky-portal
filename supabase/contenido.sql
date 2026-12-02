-- Contenido público de la portada (Cómo trabajamos, Sobre Nancy, Equipo y aliados).
-- Lo lee cualquiera; solo Nancy lo edita desde su panel.

create table if not exists public.contenido (
  clave text primary key,
  valor jsonb not null default '{}'::jsonb,
  actualizado timestamptz not null default now()
);
alter table public.contenido enable row level security;

drop policy if exists contenido_ver on public.contenido;
drop policy if exists contenido_crear on public.contenido;
drop policy if exists contenido_editar on public.contenido;
drop policy if exists contenido_borrar on public.contenido;
create policy contenido_ver on public.contenido for select to anon, authenticated using (true);
create policy contenido_crear on public.contenido for insert to authenticated with check (public.es_admin());
create policy contenido_editar on public.contenido for update to authenticated using (public.es_admin()) with check (public.es_admin());
create policy contenido_borrar on public.contenido for delete to authenticated using (public.es_admin());

grant select on public.contenido to anon, authenticated;
grant insert, update, delete on public.contenido to authenticated;

-- Fotos públicas (Nancy y aliados). Las de los perros de clientes siguen en "fotos", privadas.
insert into storage.buckets (id, name, public) values ('publico', 'publico', true)
on conflict (id) do update set public = true;

drop policy if exists publico_subir on storage.objects;
drop policy if exists publico_cambiar on storage.objects;
drop policy if exists publico_borrar on storage.objects;
create policy publico_subir on storage.objects for insert to authenticated
  with check (bucket_id = 'publico' and public.es_admin());
create policy publico_cambiar on storage.objects for update to authenticated
  using (bucket_id = 'publico' and public.es_admin());
create policy publico_borrar on storage.objects for delete to authenticated
  using (bucket_id = 'publico' and public.es_admin());

-- Textos iniciales (Nancy los reemplaza desde "Página" en su panel).
insert into public.contenido (clave, valor) values
('como', '{"pasos":[
  {"titulo":"Primera conversación","texto":"Hablamos de tu perro, su historia y lo que te preocupa."},
  {"titulo":"Evaluación etológica","texto":"Observo a tu perro para entender qué lo motiva y qué lo inquieta."},
  {"titulo":"Plan a medida","texto":"Armamos una rutina y ejercicios pensados para él y para tu casa."},
  {"titulo":"Acompañamiento","texto":"Registras sus avances en este portal y ajustamos el plan juntos."}
]}'::jsonb),
('nancy', '{"nombre":"Nancy Cárdenas","titulo":"Etología aplicada y educación para tutores","resumen":"","foto":""}'::jsonb),
('equipo', '{"personas":[]}'::jsonb)
on conflict (clave) do nothing;
