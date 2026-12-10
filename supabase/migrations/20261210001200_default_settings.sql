-- Lovenza · Migración 1200: configuración inicial y catálogo (no son datos de demostración).

insert into public.countries (code, name_es, name_en, name_pt, phone_prefix, currency, default_locale, timezone, date_format, enabled) values
  ('CO', 'Colombia', 'Colombia', 'Colômbia', '+57', 'COP', 'es', 'America/Bogota', 'DD/MM/YYYY', true),
  ('MX', 'México', 'Mexico', 'México', '+52', 'MXN', 'es', 'America/Mexico_City', 'DD/MM/YYYY', false),
  ('US', 'Estados Unidos', 'United States', 'Estados Unidos', '+1', 'USD', 'en', 'America/New_York', 'MM/DD/YYYY', false)
on conflict (code) do nothing;

insert into public.cities (country_code, name, region, center) values
  ('CO', 'Bogotá', 'Bogotá D.C.', extensions.st_setsrid(extensions.st_makepoint(-74.0721, 4.7110), 4326)::extensions.geography),
  ('CO', 'Medellín', 'Antioquia', extensions.st_setsrid(extensions.st_makepoint(-75.5636, 6.2442), 4326)::extensions.geography),
  ('CO', 'Cali', 'Valle del Cauca', extensions.st_setsrid(extensions.st_makepoint(-76.5320, 3.4516), 4326)::extensions.geography),
  ('CO', 'Barranquilla', 'Atlántico', extensions.st_setsrid(extensions.st_makepoint(-74.7813, 10.9685), 4326)::extensions.geography),
  ('CO', 'Cartagena', 'Bolívar', extensions.st_setsrid(extensions.st_makepoint(-75.4794, 10.3910), 4326)::extensions.geography),
  ('CO', 'Bucaramanga', 'Santander', extensions.st_setsrid(extensions.st_makepoint(-73.1198, 7.1193), 4326)::extensions.geography),
  ('CO', 'Pereira', 'Risaralda', extensions.st_setsrid(extensions.st_makepoint(-75.6961, 4.8133), 4326)::extensions.geography),
  ('CO', 'Santa Marta', 'Magdalena', extensions.st_setsrid(extensions.st_makepoint(-74.1990, 11.2408), 4326)::extensions.geography)
on conflict (country_code, name) do nothing;

insert into public.interests (slug, label_es, label_en, label_pt) values
  ('travel', 'Viajes', 'Travel', 'Viagens'),
  ('music', 'Música', 'Music', 'Música'),
  ('dancing', 'Baile', 'Dancing', 'Dança'),
  ('salsa', 'Salsa', 'Salsa', 'Salsa'),
  ('food', 'Gastronomía', 'Food', 'Gastronomia'),
  ('coffee', 'Café', 'Coffee', 'Café'),
  ('fitness', 'Deporte', 'Fitness', 'Esporte'),
  ('cinema', 'Cine', 'Movies', 'Cinema'),
  ('art', 'Arte', 'Art', 'Arte'),
  ('nature', 'Naturaleza', 'Nature', 'Natureza'),
  ('beach', 'Playa', 'Beach', 'Praia'),
  ('languages', 'Idiomas', 'Languages', 'Idiomas'),
  ('nightlife', 'Vida nocturna', 'Nightlife', 'Vida noturna'),
  ('reading', 'Lectura', 'Reading', 'Leitura')
on conflict (slug) do nothing;

insert into public.app_settings (key, value, is_public, description) values
  ('brand', '{"name": "Lovenza", "tagline": "Conexiones reales cerca de ti", "logo_url": null, "support_email": null}', true,
   'Nombre y logotipo configurables (Lovenza es provisional).'),
  ('markets', '{"launch_country": "CO", "enabled_countries": ["CO"], "default_locale": "es", "locales": ["es", "en", "pt"]}', true,
   'Mercados habilitados. Lanzamiento en Colombia.'),
  ('search', '{"allowed_radii_km": [5, 10, 25, 50, 100], "default_radius_km": 10, "max_results": 50, "searches_per_hour": 60, "grid_precision": 5, "available_now_ttl_hours": 8}', true,
   'Parámetros de búsqueda. grid_precision 5 = celdas de ~5 km.'),
  ('location', '{"updates_per_hour": 30, "max_speed_kmh": 900}', false, 'Límites antirrastreo de actualización de ubicación.'),
  ('messaging', '{"messages_per_minute": 20, "requests_per_day": 20}', false, 'Límites antispam.'),
  ('credits', '{"welcome_bonus_limit": 100, "welcome_bonus_amount": 500, "referral_reward": 100, "milestones": [{"count": 5, "amount": 500}, {"count": 10, "amount": 1500}], "boost_cost_per_hour": 50}', false,
   'Reglas de créditos promocionales (sin valor monetario).'),
  ('commerce', '{"payments_enabled": false, "women_registration_price_minor": 2999, "currency": "USD", "free_first_women": 100}', true,
   'Módulo comercial DESACTIVADO hasta aprobar Apple/Google/proveedor de pagos.'),
  ('guest_browsing', '{"enabled": true}', true, 'Permite a visitantes ver el listado por ciudad (sin mapa ni distancias).')
on conflict (key) do nothing;
