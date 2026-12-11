import { ProsePage } from '@/components/prose-page';
import { getBrand } from '@/lib/settings';

export const metadata = { title: 'Contacto y soporte' };

export default async function Contact() {
  const brand = await getBrand();
  return (
    <ProsePage title="Contacto y soporte">
      <p>¿Necesitas ayuda, quieres reportar una situación de riesgo o ejercer tus derechos sobre tus datos?</p>
      {brand.support_email ? (
        <p>Escríbenos a <a className="font-semibold text-brand-600" href={`mailto:${brand.support_email}`}>{brand.support_email}</a>.</p>
      ) : (
        <p className="muted">El correo de soporte se configura en administración (app_settings.brand.support_email).</p>
      )}
      <p>Si estás en peligro inmediato, llama a la Línea 123 en Colombia.</p>
    </ProsePage>
  );
}
