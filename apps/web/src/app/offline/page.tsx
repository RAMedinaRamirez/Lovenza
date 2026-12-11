export const metadata = { title: 'Sin conexión' };

export default function Offline() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
      <h1 className="font-display text-3xl">Sin conexión</h1>
      <p className="muted">Revisa tu internet. Por tu privacidad no guardamos perfiles ni mensajes en el dispositivo.</p>
      <a href="/app" className="btn-primary">Reintentar</a>
    </main>
  );
}
