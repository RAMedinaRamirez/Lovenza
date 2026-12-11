-- Permisos explícitos sobre las tablas para los roles de la API.
-- Los proyectos nuevos de Supabase pueden no conceder estos permisos por defecto a tablas creadas por SQL;
-- la seguridad real la imponen las políticas RLS (todas las tablas tienen RLS activado).
grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update, delete on all tables in schema public to authenticated, service_role;
grant select on all tables in schema public to anon;
grant usage, select on all sequences in schema public to anon, authenticated, service_role;
