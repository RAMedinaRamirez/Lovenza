// Pruebas de extremo a extremo contra la app real y un Supabase local con datos demo.
// Requisitos: `supabase start` (o `supabase db reset`) y la web en BASE_URL (por defecto http://localhost:3000).
// Ejecutar: node --test --test-concurrency=1 apps/web/e2e/
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const BASE = process.env.BASE_URL ?? 'http://localhost:3000';
const PASSWORD = 'LovenzaDemo2026';
const BOGOTA = { latitude: 4.668, longitude: -74.053 };
const SHOTS = process.env.SCREENSHOT_DIR;

let browser;
before(async () => { browser = await chromium.launch(); });
after(async () => { await browser?.close(); });

async function newPage({ geo = true, mobile = false } = {}) {
  const ctx = await browser.newContext({
    baseURL: BASE,
    locale: 'es-CO',
    viewport: mobile ? { width: 390, height: 844 } : { width: 1280, height: 860 },
    ...(geo ? { geolocation: BOGOTA, permissions: ['geolocation'] } : {}),
  });
  const page = await ctx.newPage();
  page.on('dialog', (d) => d.accept());
  return page;
}

async function login(page, who) {
  await page.goto('/ingresar');
  await page.getByLabel('Correo electrónico').fill(`demo.${who}@demo.lovenza.invalid`);
  await page.getByLabel('Contraseña').fill(PASSWORD);
  await page.getByRole('button', { name: 'Ingresar' }).click();
  await page.waitForURL(/\/app\//);
}

async function shot(page, name) {
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: false });
}

test('página principal, manifest e iconos de la PWA', async () => {
  const page = await newPage({ geo: false, mobile: true });
  await page.goto('/');
  await assert.doesNotReject(page.getByRole('heading', { level: 1, name: 'Conexiones reales, cerca de ti' }).waitFor());
  await shot(page, '01-inicio-movil');
  const manifest = await (await page.request.get('/manifest.webmanifest')).json();
  assert.equal(manifest.display, 'standalone');
  assert.equal((await page.request.get('/icons/512')).headers()['content-type'], 'image/png');
  await page.context().close();
});

test('el registro rechaza a menores de edad y exige los términos', async () => {
  const page = await newPage({ geo: false });
  await page.goto('/registro/hombre');
  await page.getByLabel('Nombre visible').fill('Test');
  await page.getByLabel('Fecha de nacimiento').fill('2015-01-01');
  await page.getByLabel('Correo electrónico').fill('menor@test.invalid');
  await page.getByLabel('Contraseña').fill('secreto12345');
  await page.getByRole('button', { name: 'Crear cuenta' }).click();
  await page.getByText('Debes ser mayor de 18 años').first().waitFor();
  await page.getByText('Debes aceptar los términos').waitFor();
  await page.context().close();
});

test('/app exige sesión', async () => {
  const page = await newPage({ geo: false });
  await page.goto('/app/explorar');
  assert.match(page.url(), /\/ingresar\?next=%2Fapp%2Fexplorar/);
  await page.context().close();
});

test('flujo completo: explorar → solicitud → aceptar → chat → desactivar disponibilidad', async () => {
  const andres = await newPage();
  const searches = [];
  andres.on('response', async (r) => { if (r.url().includes('/rpc/search_nearby_profiles')) searches.push(await r.json().catch(() => null)); });
  await login(andres, 'andres');
  assert.match(andres.url(), /\/app\/explorar/);
  await andres.getByText(/personas? cerca de ti/).waitFor();
  // Los marcadores del mapa se dibujan aunque el proveedor de teselas no responda.
  await andres.getByRole('button', { name: 'Ver Valentina' }).waitFor();
  await andres.getByRole('button', { name: 'Ver Valentina' }).click();
  await andres.getByRole('link', { name: 'Ver perfil' }).waitFor();
  await shot(andres, '02-explorar-mapa');
  await andres.getByRole('button', { name: 'Listado' }).click();
  await andres.getByRole('link', { name: /Valentina, \d+/ }).waitFor();
  await shot(andres, '03-explorar-listado');

  // La respuesta de búsqueda nunca trae coordenadas exactas ni datos privados.
  const rows = searches.flat().filter(Boolean);
  assert.ok(rows.length > 0);
  for (const r of rows) {
    assert.deepEqual(Object.keys(r).filter((k) => /position|birth|phone|email|exact/.test(k)), []);
    assert.equal(r.distance_km % 5, 0);
  }

  await andres.getByRole('link', { name: /Valentina, \d+/ }).click();
  await andres.getByRole('heading', { name: /Valentina, \d+/ }).waitFor();
  await andres.getByLabel('Mensaje con tu solicitud (opcional)').fill('Hola Valentina, ¿un café?');
  await andres.getByRole('button', { name: 'Enviar solicitud' }).click();
  await andres.getByText('Solicitud enviada.', { exact: false }).waitFor();
  await shot(andres, '04-perfil-solicitud');

  const valentina = await newPage();
  await login(valentina, 'valentina');
  assert.match(valentina.url(), /\/app\/panel/);
  await valentina.getByRole('link', { name: /Solicitudes/ }).first().click();
  await valentina.getByText('“Hola Valentina, ¿un café?”').waitFor();
  await shot(valentina, '05-solicitudes');
  await valentina.getByRole('button', { name: 'Aceptar' }).click();
  await valentina.waitForURL(/\/app\/chats\/[0-9a-f-]{36}/);
  const chatUrl = valentina.url();
  await valentina.getByLabel('Mensaje', { exact: true }).fill('¡Hola Andrés! Claro que sí.');
  await valentina.getByRole('button', { name: 'Enviar', exact: true }).click();
  await valentina.getByText('¡Hola Andrés! Claro que sí.').waitFor();

  await andres.goto(chatUrl.replace(BASE, ''));
  await andres.getByText('¡Hola Andrés! Claro que sí.').waitFor();
  await andres.getByLabel('Mensaje', { exact: true }).fill('Perfecto, nos escribimos.');
  await andres.getByRole('button', { name: 'Enviar', exact: true }).click();
  // Valentina lo recibe en vivo (Realtime) o por el sondeo de respaldo.
  await valentina.getByText('Perfecto, nos escribimos.').waitFor({ timeout: 15000 });
  await shot(valentina, '06-chat');

  await valentina.goto('/app/panel');
  await shot(valentina, '07-panel-disponibilidad');
  await valentina.getByRole('button', { name: 'Desactivar disponibilidad' }).click();
  await valentina.getByText('Listo, cambios guardados.').waitFor();

  await andres.goto('/app/explorar');
  await andres.getByRole('button', { name: 'Listado' }).click();
  await andres.getByText(/personas? cerca de ti/).waitFor();
  await andres.waitForTimeout(500);
  assert.equal(await andres.getByRole('link', { name: /Valentina, \d+/ }).count(), 0, 'Valentina ya no debe aparecer');

  await andres.context().close();
  await valentina.context().close();
});

test('administración: aprobar perfil, ajustar créditos y auditoría; usuarios normales no entran', async () => {
  const admin = await newPage({ geo: false });
  await login(admin, 'admin');
  await admin.getByRole('link', { name: 'Administración' }).click();
  await admin.waitForURL(/\/admin$/);
  await admin.getByText('perfiles por revisar').waitFor();
  await shot(admin, '08-admin-resumen');

  await admin.goto('/admin/perfiles');
  await admin.getByText('Laura, 2').waitFor();
  await shot(admin, '09-admin-perfiles');
  await admin.getByRole('button', { name: 'Aprobar perfil' }).click();
  await admin.getByText('No hay perfiles en este estado.').waitFor();
  await admin.goto('/admin/perfiles?estado=approved&q=Laura');
  await admin.getByText('Laura, 2').waitFor();

  await admin.goto('/admin/creditos?q=Valentina');
  await admin.getByLabel('Motivo').fill('Prueba de ajuste');
  await admin.getByRole('button', { name: 'Aplicar' }).click();
  await admin.getByText('Ajuste aplicado.').waitFor();
  await shot(admin, '10-admin-creditos');

  await admin.goto('/admin/auditoria');
  await admin.getByText('credits.adjust').waitFor();
  for (const path of ['/admin/fotos', '/admin/reportes', '/admin/configuracion']) {
    const res = await admin.goto(path);
    assert.equal(res.status(), 200, path);
  }
  await admin.getByText('commerce').first().waitFor();
  await admin.context().close();

  const andres = await newPage();
  await login(andres, 'andres');
  await andres.goto('/admin');
  await andres.waitForURL(/\/app/);
  assert.ok(!andres.url().includes('/admin'));
  await andres.context().close();
});
