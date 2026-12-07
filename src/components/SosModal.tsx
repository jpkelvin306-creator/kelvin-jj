import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  MessageSquareHeart,
  Pause,
  Play,
  Plus,
  RefreshCw,
  X,
} from 'lucide-react';
import {
  SOS_ACTIVITIES,
  SOS_STRENGTH_QUOTES,
  SOS_VERSES,
} from '../data/ptContent';
import { Addiction } from '../types/app';
import { AppIcon } from './AppIcon';

interface SosModalProps {
  isOpen: boolean;
  onClose: () => void;
  addictions: Addiction[];
  trustedContactName: string;
  trustedContactPhone: string;
  trustedContactMessage: string;
  onAddReason: (addictionId: string, reason: string) => void;
}

type BreathPhase = 'Inspirar' | 'Segurar' | 'Expirar';

export const SosModal: React.FC<SosModalProps> = ({
  isOpen,
  onClose,
  addictions,
  trustedContactName,
  trustedContactPhone,
  trustedContactMessage,
  onAddReason,
}) => {
  const [breathingActive, setBreathingActive] = useState(true);
  const [cycleTick, setCycleTick] = useState(0); // 0..13 (0-3 Inspirar 4s, 4-7 Segurar 4s, 8-13 Expirar 6s)
  const [verseIdx, setVerseIdx] = useState(0);
  const [quoteIdx, setQuoteIdx] = useState(0);
  const [completedActivities, setCompletedActivities] = useState<string[]>([]);
  const [newReason, setNewReason] = useState('');
  const [copiedMessage, setCopiedMessage] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setCycleTick(0);
    setBreathingActive(true);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen || !breathingActive) return;
    const timer = setInterval(() => {
      setCycleTick((prev) => (prev + 1) % 14);
    }, 1000);
    return () => clearInterval(timer);
  }, [isOpen, breathingActive]);

  const phase: BreathPhase =
    cycleTick < 4 ? 'Inspirar' : cycleTick < 8 ? 'Segurar' : 'Expirar';
  const secondsLeft =
    cycleTick < 4 ? 4 - cycleTick : cycleTick < 8 ? 8 - cycleTick : 14 - cycleTick;

  if (!isOpen) return null;

  const currentVerse = SOS_VERSES[verseIdx % SOS_VERSES.length];
  const currentQuote = SOS_STRENGTH_QUOTES[quoteIdx % SOS_STRENGTH_QUOTES.length];

  const allReasons = addictions.flatMap((a) =>
    a.reasonsToQuit.map((reason) => ({
      addictionId: a.id,
      addictionName: a.name,
      reason,
    }))
  );

  const toggleActivity = (id: string) => {
    setCompletedActivities((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSaveReason = () => {
    const trimmed = newReason.trim();
    if (!trimmed || addictions.length === 0) return;
    onAddReason(addictions[0].id, trimmed);
    setNewReason('');
  };

  const handleCopySupportMessage = async () => {
    try {
      await navigator.clipboard.writeText(trustedContactMessage);
      setCopiedMessage(true);
      setTimeout(() => setCopiedMessage(false), 2500);
    } catch {
      setCopiedMessage(true);
    }
  };

  const cleanPhone = trustedContactPhone.replace(/\D/g, '');
  const smsHref = cleanPhone
    ? `sms:${cleanPhone}?body=${encodeURIComponent(trustedContactMessage)}`
    : undefined;
  const whatsappHref = cleanPhone
    ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(trustedContactMessage)}`
    : undefined;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0B182E] text-white overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Modo de Apoio SOS"
    >
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 pb-16">
        {/* Header */}
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#D4A853]">
              Respire fundo · Este momento vai passar
            </p>
            <h2 className="text-xl sm:text-2xl font-bold mt-0.5">
              Refúgio de Calma
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar SOS"
            className="min-h-[44px] min-w-[44px] rounded-2xl bg-white/10 hover:bg-white/15 flex items-center justify-center transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Guided Breathing Card */}
        <div className="mt-6 rounded-3xl bg-white/[0.06] border border-white/10 p-6 sm:p-8 flex flex-col items-center text-center">
          <div className="relative flex items-center justify-center w-44 h-44">
            <div
              className={`absolute inset-0 rounded-full bg-[#C9963B]/20 transition-transform duration-1000 ease-in-out ${
                phase === 'Inspirar'
                  ? 'scale-100'
                  : phase === 'Segurar'
                  ? 'scale-105'
                  : 'scale-75'
              }`}
            />
            <div
              className={`relative w-32 h-32 rounded-full bg-[#16345E] border-2 border-[#D4A853]/70 flex flex-col items-center justify-center transition-transform duration-1000 ease-in-out ${
                phase === 'Inspirar'
                  ? 'scale-105'
                  : phase === 'Segurar'
                  ? 'scale-110'
                  : 'scale-90'
              }`}
            >
              <span className="text-sm font-semibold text-[#D4A853]">{phase}</span>
              <span className="text-2xl font-bold font-mono-tabular mt-0.5">
                {secondsLeft}s
              </span>
            </div>
          </div>

          <p className="mt-4 text-sm text-slate-300 max-w-md">
            Inspire por 4 segundos, segure por 4 segundos e expire devagar por 6 segundos.
          </p>

          <button
            type="button"
            onClick={() => setBreathingActive((prev) => !prev)}
            className="mt-4 min-h-[44px] px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-medium flex items-center gap-2 transition-colors"
          >
            {breathingActive ? (
              <>
                <Pause className="w-4 h-4" /> Pausar respiração
              </>
            ) : (
              <>
                <Play className="w-4 h-4" /> Retomar respiração
              </>
            )}
          </button>
        </div>

        {/* Verse & Strength Quote */}
        <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-3xl bg-white/[0.06] border border-white/10 p-5 flex flex-col justify-between">
            <div>
              <p className="text-xs font-medium text-[#D4A853]">Palavra de força</p>
              <p className="mt-2 font-serif-editorial text-base sm:text-lg leading-relaxed text-white">
                “{currentVerse.verse}”
              </p>
              <p className="mt-2 text-xs text-slate-300">{currentVerse.reference}</p>
            </div>
            <button
              type="button"
              onClick={() => setVerseIdx((i) => i + 1)}
              className="mt-4 self-start min-h-[40px] px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-medium flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Outro versículo
            </button>
          </div>

          <div className="rounded-3xl bg-white/[0.06] border border-white/10 p-5 flex flex-col justify-between">
            <div>
              <p className="text-xs font-medium text-emerald-300">Lembrete para agora</p>
              <p className="mt-2 text-sm sm:text-base leading-relaxed text-slate-100">
                {currentQuote}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setQuoteIdx((i) => i + 1)}
              className="mt-4 self-start min-h-[40px] px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-medium flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Outra frase
            </button>
          </div>
        </div>

        {/* Personal Reasons to Quit */}
        <div className="mt-5 rounded-3xl bg-white/[0.06] border border-white/10 p-5">
          <h3 className="text-base font-semibold">As suas razões para continuar</h3>
          {allReasons.length > 0 ? (
            <ul className="mt-3 space-y-2">
              {allReasons.map((item, idx) => (
                <li
                  key={`${item.addictionId}-${idx}`}
                  className="flex items-start gap-2.5 text-sm text-slate-200 bg-white/[0.04] rounded-xl px-3.5 py-2.5"
                >
                  <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>
                    {item.reason}{' '}
                    <span className="text-xs text-slate-400">· {item.addictionName}</span>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-slate-400">
              Ainda não adicionou razões pessoais. Escreva uma abaixo para se lembrar nos momentos difíceis.
            </p>
          )}

          {addictions.length > 0 && (
            <div className="mt-3 flex gap-2">
              <input
                type="text"
                value={newReason}
                onChange={(e) => setNewReason(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleSaveReason();
                  }
                }}
                placeholder="Adicionar uma razão pessoal..."
                className="flex-1 h-11 px-3.5 rounded-xl bg-white/10 border border-white/15 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#D4A853]"
              />
              <button
                type="button"
                onClick={handleSaveReason}
                className="min-h-[44px] px-4 rounded-xl bg-[#D4A853] text-[#0B182E] text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap"
              >
                <Plus className="w-4 h-4" /> Guardar
              </button>
            </div>
          )}
        </div>

        {/* Alternative Activities */}
        <div className="mt-5 rounded-3xl bg-white/[0.06] border border-white/10 p-5">
          <h3 className="text-base font-semibold">Escolha uma ação imediata</h3>
          <p className="text-xs text-slate-300 mt-0.5">
            Mudar o foco do corpo ajuda a mente a recuperar o controlo.
          </p>
          <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {SOS_ACTIVITIES.map((act) => {
              const done = completedActivities.includes(act.id);
              return (
                <button
                  key={act.id}
                  type="button"
                  onClick={() => toggleActivity(act.id)}
                  className={`min-h-[56px] p-3.5 rounded-2xl border text-left flex items-start gap-3 transition-colors ${
                    done
                      ? 'bg-emerald-500/20 border-emerald-400 text-white'
                      : 'bg-white/[0.04] border-white/10 text-slate-200 hover:bg-white/[0.08]'
                  }`}
                >
                  <AppIcon name={act.icon} className="w-5 h-5 text-[#D4A853] shrink-0 mt-0.5" />
                  <div>
                    <div className="text-sm font-medium">{act.title}</div>
                    <div className="text-xs text-slate-300 mt-0.5">{act.description}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Trusted Contact Quick Support */}
        <div className="mt-5 rounded-3xl bg-white/[0.06] border border-white/10 p-5">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <h3 className="text-base font-semibold flex items-center gap-2">
                <MessageSquareHeart className="w-4 h-4 text-[#D4A853]" />
                Contacto de apoio
              </h3>
              <p className="text-xs text-slate-300 mt-1">
                {trustedContactName
                  ? `Pessoa de confiança: ${trustedContactName}`
                  : 'Pode configurar uma pessoa de confiança em Perfil e Definições.'}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {whatsappHref && (
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noreferrer"
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold flex items-center gap-2"
                >
                  Enviar WhatsApp
                </a>
              )}
              {smsHref && (
                <a
                  href={smsHref}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-white/15 hover:bg-white/20 text-xs font-semibold flex items-center gap-2"
                >
                  Enviar SMS
                </a>
              )}
              <button
                type="button"
                onClick={handleCopySupportMessage}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-medium flex items-center gap-2"
              >
                <Copy className="w-3.5 h-3.5" />
                {copiedMessage ? 'Mensagem copiada' : 'Copiar mensagem'}
              </button>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-6 w-full min-h-[52px] rounded-2xl bg-[#16A34A] hover:bg-[#15803D] text-white font-semibold text-sm transition-colors"
        >
          Sinto-me mais calmo · Voltar ao Renovar
        </button>
      </div>
    </div>
  );
};
