import React, { useState } from 'react';
import { Delete, Fingerprint, Lock } from 'lucide-react';

interface PinLockScreenProps {
  expectedPin: string;
  biometricHintEnabled: boolean;
  onUnlock: () => void;
}

export const PinLockScreen: React.FC<PinLockScreenProps> = ({
  expectedPin,
  biometricHintEnabled,
  onUnlock,
}) => {
  const [entered, setEntered] = useState('');
  const [error, setError] = useState(false);

  const handleDigit = (digit: string) => {
    if (entered.length >= 4) return;
    const next = entered + digit;
    setEntered(next);
    setError(false);

    if (next.length === 4) {
      if (next === expectedPin) {
        onUnlock();
      } else {
        setError(true);
        setTimeout(() => {
          setEntered('');
        }, 450);
      }
    }
  };

  const handleBackspace = () => {
    setEntered((prev) => prev.slice(0, -1));
    setError(false);
  };

  return (
    <div className="min-h-screen bg-[#0F2544] text-white flex flex-col items-center justify-center px-6 py-10">
      <div className="w-full max-w-xs flex flex-col items-center text-center">
        <div className="w-14 h-14 rounded-2xl bg-white/10 flex items-center justify-center mb-5 text-[#D4A853]">
          <Lock className="w-7 h-7" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight">Renovar</h1>
        <p className="mt-1.5 text-sm text-slate-300">
          Introduza o seu PIN de 4 dígitos para continuar com privacidade.
        </p>

        {/* PIN indicators */}
        <div className="mt-8 flex items-center gap-4" aria-label="Código PIN">
          {[0, 1, 2, 3].map((idx) => {
            const filled = idx < entered.length;
            return (
              <div
                key={idx}
                className={`w-3.5 h-3.5 rounded-full transition-all ${
                  error
                    ? 'bg-rose-400 scale-110'
                    : filled
                    ? 'bg-[#D4A853] scale-110'
                    : 'bg-white/25'
                }`}
              />
            );
          })}
        </div>

        {error && (
          <p className="mt-3 text-xs text-rose-300 font-medium">
            PIN incorreto. Tente novamente.
          </p>
        )}

        {/* Keypad */}
        <div className="mt-8 grid grid-cols-3 gap-3.5 w-full">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
            <button
              key={digit}
              type="button"
              onClick={() => handleDigit(digit)}
              className="h-14 rounded-2xl bg-white/10 hover:bg-white/15 active:scale-95 transition text-xl font-semibold font-mono-tabular flex items-center justify-center"
            >
              {digit}
            </button>
          ))}
          {biometricHintEnabled ? (
            <button
              type="button"
              onClick={onUnlock}
              title="Desbloqueio rápido"
              className="h-14 rounded-2xl bg-white/10 hover:bg-white/15 active:scale-95 transition flex items-center justify-center text-[#D4A853]"
            >
              <Fingerprint className="w-6 h-6" />
            </button>
          ) : (
            <div />
          )}
          <button
            type="button"
            onClick={() => handleDigit('0')}
            className="h-14 rounded-2xl bg-white/10 hover:bg-white/15 active:scale-95 transition text-xl font-semibold font-mono-tabular flex items-center justify-center"
          >
            0
          </button>
          <button
            type="button"
            onClick={handleBackspace}
            aria-label="Apagar"
            className="h-14 rounded-2xl bg-white/10 hover:bg-white/15 active:scale-95 transition flex items-center justify-center text-slate-200"
          >
            <Delete className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
};
