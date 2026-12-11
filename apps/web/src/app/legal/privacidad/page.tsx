import { DraftNotice, ProsePage } from '@/components/prose-page';
import { getBrand } from '@/lib/settings';

export const metadata = { title: 'Política de privacidad' };

export default async function Privacy() {
  const brand = await getBrand();
  return (
    <ProsePage title="Política de privacidad">
      <DraftNotice />
      <p>{brand.name} trata tus datos personales para prestarte el servicio de conexiones sociales entre personas adultas. Esta política explica qué datos usamos, para qué y cuáles son tus derechos.</p>
      <h2>Datos que tratamos</h2>
      <ul>
        <li>Datos de cuenta: nombre visible, correo, teléfono, fecha de nacimiento, país y ciudad.</li>
        <li>Datos de perfil: fotografías, descripción, intereses, idiomas y disponibilidad.</li>
        <li>Ubicación: tu posición GPS se guarda de forma privada y nunca se muestra. Solo publicamos una zona aproximada de unos 5 km cuando activas tu disponibilidad.</li>
        <li>Verificación: el resultado de la verificación de identidad y edad que realiza un proveedor especializado. No guardamos copias de documentos.</li>
        <li>Mensajes, solicitudes, bloqueos y denuncias, para operar el chat y proteger a la comunidad.</li>
      </ul>
      <h2>Ubicación exacta</h2>
      <p>Solo se comparte con otra persona si tú lo autorizas expresamente, durante el tiempo que elijas (máximo 24 horas) y puedes revocarlo en cualquier momento.</p>
      <h2>Tus derechos</h2>
      <p>Puedes conocer, actualizar, rectificar y suprimir tus datos, y revocar tu autorización, desde Ajustes o escribiendo a soporte. Puedes solicitar la eliminación de tu cuenta en cualquier momento.</p>
      <h2>Seguridad</h2>
      <p>Aplicamos cifrado en tránsito, control de acceso por fila en la base de datos, URLs firmadas para fotografías privadas y registro de auditoría de las acciones administrativas.</p>
    </ProsePage>
  );
}
