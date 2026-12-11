import { DraftNotice, ProsePage } from '@/components/prose-page';
import { getBrand } from '@/lib/settings';

export const metadata = { title: 'Términos y condiciones' };

export default async function Terms() {
  const brand = await getBrand();
  return (
    <ProsePage title="Términos y condiciones">
      <DraftNotice />
      <p>Al usar {brand.name} aceptas estas condiciones.</p>
      <h2>Requisitos</h2>
      <ul>
        <li>Debes ser mayor de 18 años. Verificamos la edad de las usuarias mediante un proveedor especializado.</li>
        <li>La información de tu perfil debe ser verdadera y las fotos deben ser tuyas.</li>
      </ul>
      <h2>Conducta</h2>
      <ul>
        <li>Prohibido el acoso, las amenazas, el spam, las cuentas automatizadas y la suplantación.</li>
        <li>Prohibido ofrecer o solicitar pagos entre usuarios por encuentros. La plataforma no cobra ni intermedia encuentros personales.</li>
        <li>Podemos suspender cuentas que incumplan estas normas.</li>
      </ul>
      <h2>Créditos promocionales</h2>
      <p>Los créditos no tienen valor monetario, no son retirables, no son transferibles y no se pueden convertir en dinero.</p>
      <h2>Pagos</h2>
      <p>El registro de pago para mujeres no está activo. Antes de activarlo se publicarán aquí sus condiciones.</p>
    </ProsePage>
  );
}
