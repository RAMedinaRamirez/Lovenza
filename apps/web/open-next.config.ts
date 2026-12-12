import { defineCloudflareConfig } from '@opennextjs/cloudflare';

// Configuración mínima: sin caché incremental persistente (el demo renderiza en cada petición).
export default defineCloudflareConfig();
