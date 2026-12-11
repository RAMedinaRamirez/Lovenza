'use client';
import { useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }

/** Botón "Instalar aplicación" (Android/Chrome). En iPhone muestra la instrucción de Safari. */
export function InstallPrompt() {
  const [evt, setEvt] = useState<BeforeInstallPromptEvent | null>(null);
  const [ios, setIos] = useState(false);
  const [hidden, setHidden] = useState(true);

  useEffect(() => {
    const standalone = window.matchMedia('(display-mode: standalone)').matches;
    if (standalone || localStorage.getItem('lz_install_dismissed')) return;
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent));
    setHidden(false);
    const onPrompt = (e: Event) => { e.preventDefault(); setEvt(e as BeforeInstallPromptEvent); };
    window.addEventListener('beforeinstallprompt', onPrompt);
    return () => window.removeEventListener('beforeinstallprompt', onPrompt);
  }, []);

  if (hidden || (!evt && !ios)) return null;
  const dismiss = () => { localStorage.setItem('lz_install_dismissed', '1'); setHidden(true); };
  return (
    <div className="card flex items-center justify-between gap-3 p-4">
      <p className="text-sm">{ios ? 'Instala la app: toca Compartir y luego "Agregar a inicio".' : 'Instala la app en tu teléfono para abrirla más rápido.'}</p>
      <div className="flex gap-2">
        {evt && <button type="button" className="btn-primary" onClick={async () => { await evt.prompt(); dismiss(); }}>Instalar</button>}
        <button type="button" className="btn-ghost" onClick={dismiss}>Ahora no</button>
      </div>
    </div>
  );
}
