import React, { useEffect, useState } from 'react';
import { CheckCircle2, Download, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'card';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'compact',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  useEffect(() => {
    if (!showIOSGuide) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowIOSGuide(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showIOSGuide]);

  if (variant === 'compact') {
    if (isInstalled) return null;

    if (isInstallable) {
      return (
        <button
          type="button"
          onClick={install}
          className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-[#0F2544] dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
        >
          <Download className="w-3.5 h-3.5 text-[#C9963B]" />
          Instalar app
        </button>
      );
    }

    if (isIOS) {
      return (
        <>
          <button
            type="button"
            onClick={() => setShowIOSGuide(true)}
            className="min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-[#0F2544] dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
          >
            <Smartphone className="w-3.5 h-3.5 text-[#C9963B]" />
            Instalar
          </button>
          {showIOSGuide && <IOSInstallModal onClose={() => setShowIOSGuide(false)} />}
        </>
      );
    }

    return null;
  }

  // Card variant inside Settings
  if (isInstalled) {
    return (
      <div className="rounded-2xl bg-emerald-500/10 border border-emerald-500/20 px-3.5 py-2.5 flex items-center gap-2 text-xs font-medium text-[#15803D] dark:text-emerald-300">
        <CheckCircle2 className="w-4 h-4 shrink-0" />
        Aplicativo instalado neste dispositivo e pronto para uso offline.
      </div>
    );
  }

  return (
    <div className="rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 p-3.5 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs text-slate-600 dark:text-slate-300">
          <strong className="text-[#0F2544] dark:text-white block">
            Instalar no ecrã principal
          </strong>
          Aceda sem internet e com ícone próprio no telemóvel ou computador.
        </div>

        {isInstallable ? (
          <button
            type="button"
            onClick={install}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-[#0F2544] dark:bg-[#C9963B] text-white dark:text-[#0B111E] text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Instalar agora
          </button>
        ) : isIOS ? (
          <button
            type="button"
            onClick={() => setShowIOSGuide(true)}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-[#0F2544] dark:bg-[#C9963B] text-white dark:text-[#0B111E] text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap"
          >
            <Share className="w-3.5 h-3.5" />
            Como instalar no iPhone
          </button>
        ) : (
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            Menu do navegador → Instalar / Adicionar ao ecrã principal
          </span>
        )}
      </div>

      {showIOSGuide && <IOSInstallModal onClose={() => setShowIOSGuide(false)} />}
    </div>
  );
};

const IOSInstallModal: React.FC<{ onClose: () => void }> = ({ onClose }) => (
  <div
    className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
    role="dialog"
    aria-modal="true"
    aria-labelledby="ios-install-title"
  >
    <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-[#131C2E] border border-slate-200 dark:border-slate-800 p-6 shadow-xl">
      <div className="flex items-center justify-between gap-2">
        <h3
          id="ios-install-title"
          className="text-base font-bold text-[#0F2544] dark:text-white"
        >
          Instalar no iPhone ou iPad
        </h3>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar"
          className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
      <ol className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-300 list-decimal list-inside">
        <li>
          Abra este site no <strong>Safari</strong> e toque no botão{' '}
          <strong>Partilhar</strong> (quadrado com seta para cima).
        </li>
        <li>
          Deslize para baixo e toque em{' '}
          <strong>Adicionar ao ecrã principal</strong>.
        </li>
        <li>
          Confirme em <strong>Adicionar</strong> para usar offline como app nativa.
        </li>
      </ol>
      <button
        type="button"
        onClick={onClose}
        className="mt-5 w-full min-h-[44px] rounded-xl bg-[#0F2544] dark:bg-[#C9963B] text-white dark:text-[#0B111E] text-sm font-semibold"
      >
        Entendido
      </button>
    </div>
  </div>
);
