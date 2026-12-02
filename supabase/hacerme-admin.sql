-- Ejecútalo UNA vez, después de crear tu cuenta en el portal.
-- Cambia el correo por el que usaste para registrarte y presiona "Run".
insert into public.admins (user_id)
select id from auth.users where email = 'TU_CORREO@ejemplo.com'
on conflict do nothing;
