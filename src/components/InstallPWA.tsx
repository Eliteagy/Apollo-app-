import React, { useEffect, useState } from 'react';
import { Download, X } from 'lucide-react';
import './InstallPWA.css';

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: Array<string>;
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed',
    platform: string
  }>;
  prompt(): Promise<void>;
}

export const InstallPWA: React.FC = () => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const handler = (e: Event) => {
      // Prevent the mini-infobar from appearing on mobile
      e.preventDefault();
      // Stash the event so it can be triggered later.
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      // Update UI notify the user they can install the PWA
      setIsVisible(true);
    };

    window.addEventListener('beforeinstallprompt', handler);

    const triggerHandler = () => {
      if (isVisible) {
        handleInstallClick();
      } else {
        alert("O instalador automático não abriu. Isso pode ser porque:\n1. O app já está instalado.\n2. Seu navegador ainda está preparando o ambiente.\n3. O navegador não suporta instalação automática.\n\nSOLUÇÃO: Verifique o pequeno ícone de 'Instalar' (um monitor com seta) que aparece no lado direito da barra de endereços do seu Chrome/Edge.");
      }
    };
    window.addEventListener('trigger-pwa-install', triggerHandler);

    return () => {
      window.removeEventListener('beforeinstallprompt', handler);
      window.removeEventListener('trigger-pwa-install', triggerHandler);
    };
  }, [isVisible, deferredPrompt]);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;

    // Show the install prompt
    deferredPrompt.prompt();
    
    // Wait for the user to respond to the prompt
    const { outcome } = await deferredPrompt.userChoice;
    
    if (outcome === 'accepted') {
      console.log('User accepted the install prompt');
    } else {
      console.log('User dismissed the install prompt');
    }
    
    // We've used the prompt, and can't use it again, throw it away
    setDeferredPrompt(null);
    setIsVisible(false);
  };

  if (!isVisible) return null;

  return (
    <div className="pwa-install-banner">
      <div className="pwa-install-content">
        <div className="pwa-icon">
          <Download size={24} />
        </div>
        <div className="pwa-text">
          <h3>Instalar App</h3>
          <p>Instale a plataforma Elite AI para uma melhor experiência.</p>
        </div>
      </div>
      <div className="pwa-actions">
        <button className="pwa-btn-install" onClick={handleInstallClick}>
          Instalar
        </button>
        <button className="pwa-btn-close" onClick={() => setIsVisible(false)}>
          <X size={20} />
        </button>
      </div>
    </div>
  );
};
