import { ImageResponse } from 'next/og';

const SIZES = new Set([180, 192, 512]);

// Iconos de la PWA generados a partir del monograma (sustituibles por el logotipo definitivo).
export async function GET(_req: Request, { params }: { params: Promise<{ size: string }> }) {
  const { size: raw } = await params;
  const size = Number(raw);
  if (!SIZES.has(size)) return new Response('Not found', { status: 404 });
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#A8244D', color: '#fff', fontSize: size * 0.58, fontWeight: 700, fontFamily: 'Georgia, serif' }}>
        L
      </div>
    ),
    { width: size, height: size },
  );
}
