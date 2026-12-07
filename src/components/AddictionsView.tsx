import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BarChart3,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coins,
  HeartHandshake,
  LifeBuoy,
  MessageSquareHeart,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import {
  ADDICTION_GOALS,
  ADDICTION_MILESTONES,
  ADDICTION_PRESETS,
  COLOR_SWATCHES,
  RELAPSE_TRIGGERS,
  TIME_OF_DAY_OPTIONS,
} from '../data/ptContent';
import { Addiction } from '../types/app';
import { getAddictionElapsed, toDateKey } from '../utils/stats';
import { AppIcon } from './AppIcon';

interface AddictionsViewProps {
  addictions: Addiction[];
  trustedContactName: string;
  trustedContactPhone: string;
  trustedContactMessage: string;
  onAddAddiction: (addiction: Addiction) => void;
  onDeleteAddiction: (id: string) => void;
  onCheckCleanToday: (id: string) => void;
  onLogRelapse: (
    id: string,
    payload: { trigger: string; timeOfDay: string; note: string }
  ) => void;
  onSaveDayNote: (id: string, dateKey: string, note: string) => void;
  onOpenSos: () => void;
}

export const AddictionsView: React.FC<AddictionsViewProps> = ({
  addictions,
  trustedContactName,
  trustedContactPhone,
  trustedContactMessage,
  onAddAddiction,
  onDeleteAddiction,
  onCheckCleanToday,
  onLogRelapse,
  onSaveDayNote,
  onOpenSos,
}) => {
  const [selectedId, setSelectedId] = useState<string>(addictions[0]?.id || '');
  const [subTab, setSubTab] = useState<'overview' | 'calendar' | 'stats' | 'medals'>('overview');
  const [nowMs, setNowMs] = useState(Date.now());
  const [showAddModal, setShowAddModal] = useState(false);
  const [showRelapseModal, setShowRelapseModal] = useState(false);
  const [relapseEncouragement, setRelapseEncouragement] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [noteSaved, setNoteSaved] = useState(false);

  // Calendar state
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(null);
  const [dayNoteDraft, setDayNoteDraft] = useState('');

  // Add addiction form
  const [newPresetId, setNewPresetId] = useState<string>('custom');
  const [newName, setNewName] = useState('');
  const [newIcon, setNewIcon] = useState('ShieldCheck');
  const [newColor, setNewColor] = useState(COLOR_SWATCHES[0]);
  const [newGoal, setNewGoal] = useState(30);
  const [newDailyCost, setNewDailyCost] = useState('');
  const [newMinutesSaved, setNewMinutesSaved] = useState('20');
  const [newReason, setNewReason] = useState('');

  // Relapse form
  const [relapseTrigger, setRelapseTrigger] = useState(RELAPSE_TRIGGERS[0]);
  const [relapseTime, setRelapseTime] = useState(TIME_OF_DAY_OPTIONS[2]);
  const [relapseNote, setRelapseNote] = useState('');

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 15000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!showAddModal && !showRelapseModal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowAddModal(false);
        setShowRelapseModal(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showAddModal, showRelapseModal]);

  useEffect(() => {
    if (!addictions.some((a) => a.id === selectedId)) {
      setSelectedId(addictions[0]?.id || '');
    }
    setConfirmDeleteId(null);
  }, [addictions, selectedId]);

  const activeAddiction = addictions.find((a) => a.id === selectedId) || addictions[0];
  const todayKey = toDateKey();

  const elapsed = activeAddiction ? getAddictionElapsed(activeAddiction, nowMs) : null;
  const checkedCleanToday = activeAddiction
    ? activeAddiction.checkIns[todayKey]?.status === 'clean'
    : false;

  // Trigger & time statistics across selected or all addictions
  const stats = useMemo(() => {
    const targetList = activeAddiction ? [activeAddiction] : addictions;
    const triggerCounts: Record<string, number> = {};
    const timeCounts: Record<string, number> = {};
    let cleanCount = 0;
    let relapseCount = 0;

    for (const a of targetList) {
      for (const entry of Object.values(a.checkIns)) {
        if (entry.status === 'clean') cleanCount += 1;
        if (entry.status === 'relapse') {
          relapseCount += 1;
          if (entry.trigger) {
            triggerCounts[entry.trigger] = (triggerCounts[entry.trigger] || 0) + 1;
          }
          if (entry.timeOfDay) {
            timeCounts[entry.timeOfDay] = (timeCounts[entry.timeOfDay] || 0) + 1;
          }
        }
      }
    }

    const sortedTriggers = Object.entries(triggerCounts).sort((a, b) => b[1] - a[1]);
    const sortedTimes = Object.entries(timeCounts).sort((a, b) => b[1] - a[1]);

    const currentDays = elapsed ? elapsed.days : 0;
    const moneySaved = activeAddiction ? currentDays * (activeAddiction.dailyCost || 0) : 0;
    const minutesSaved = activeAddiction
      ? currentDays * (activeAddiction.dailyMinutesSaved || 0)
      : 0;

    return {
      sortedTriggers,
      sortedTimes,
      cleanCount,
      relapseCount,
      moneySaved,
      hoursSaved: Math.round((minutesSaved / 60) * 10) / 10,
    };
  }, [activeAddiction, addictions, elapsed]);

  // Calendar grid generation
  const calendarDays = useMemo(() => {
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();
    const firstDayWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: (Date | null)[] = [];

    for (let i = 0; i < firstDayWeekday; i += 1) cells.push(null);
    for (let d = 1; d <= daysInMonth; d += 1) cells.push(new Date(year, month, d));
    return cells;
  }, [calendarMonth]);

  const handleSelectPreset = (presetId: string) => {
    setNewPresetId(presetId);
    const preset = ADDICTION_PRESETS.find((p) => p.id === presetId);
    if (preset) {
      setNewName(preset.name);
      setNewIcon(preset.icon);
      setNewColor(preset.color);
    } else {
      setNewName('');
      setNewIcon('ShieldCheck');
    }
  };

  const handleCreateAddiction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const preset = ADDICTION_PRESETS.find((p) => p.id === newPresetId);
    const nowIso = new Date().toISOString();

    const parsedCost = parseFloat(newDailyCost);
    const parsedMinutes = parseInt(newMinutesSaved, 10);

    const item: Addiction = {
      id: `add-${Date.now()}`,
      name: newName.trim(),
      category: preset?.category || 'Personalizado',
      icon: newIcon,
      color: newColor,
      startDate: nowIso,
      createdAt: nowIso,
      bestStreakDays: 0,
      goalDays: newGoal,
      dailyCost: Number.isFinite(parsedCost) && parsedCost >= 0 ? parsedCost : 0,
      dailyMinutesSaved: Number.isFinite(parsedMinutes) && parsedMinutes >= 0 ? parsedMinutes : 15,
      reasonsToQuit: newReason.trim()
        ? [newReason.trim(), ...(preset?.defaultReasons || [])]
        : preset?.defaultReasons || ['Viver com mais liberdade e paz'],
      checkIns: {},
    };
    onAddAddiction(item);
    setSelectedId(item.id);
    setShowAddModal(false);
    setNewName('');
    setNewReason('');
    setNewDailyCost('');
  };

  const handleConfirmRelapse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeAddiction) return;
    onLogRelapse(activeAddiction.id, {
      trigger: relapseTrigger,
      timeOfDay: relapseTime,
      note: relapseNote.trim(),
    });
    setShowRelapseModal(false);
    setRelapseNote('');
    setRelapseEncouragement(true);
  };

  const openDayEditor = (dateKey: string) => {
    if (!activeAddiction) return;
    setSelectedDateKey(dateKey);
    setDayNoteDraft(activeAddiction.checkIns[dateKey]?.note || '');
  };

  const cleanPhone = trustedContactPhone.replace(/\D/g, '');

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0F2544] dark:text-white">
            Superação de Vícios
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Um dia de cada vez, com honestidade, graça e constância.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenSos}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#C9963B] hover:bg-[#b8862f] text-[#0B111E] text-xs font-semibold flex items-center gap-2 whitespace-nowrap"
          >
            <LifeBuoy className="w-4 h-4" />
            Estou com vontade
          </button>
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0F2544] dark:bg-white text-white dark:text-[#0B111E] text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Adicionar
          </button>
        </div>
      </div>

      {/* Gentle Encouragement Banner after Relapse */}
      {relapseEncouragement && (
        <div className="rounded-3xl bg-[#0F2544] text-white p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#D4A853]">
              Recomeçar faz parte da caminhada
            </p>
            <p className="mt-1 text-sm sm:text-base text-slate-100 leading-relaxed">
              Uma queda não apaga tudo o que aprendeu até aqui. Deus conhece a sua luta e as
              suas misericórdias renovam-se agora mesmo. Levante-se com paz.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setRelapseEncouragement(false)}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-white/15 hover:bg-white/20 text-xs font-medium whitespace-nowrap self-start sm:self-center"
          >
            Continuar firme
          </button>
        </div>
      )}

      {/* Addiction Selector Pills (Interactive tabs) */}
      {addictions.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {addictions.map((a) => {
            const active = a.id === activeAddiction?.id;
            return (
              <button
                key={a.id}
                type="button"
                onClick={() => setSelectedId(a.id)}
                className={`min-h-[44px] px-4 py-2 rounded-2xl text-sm font-medium flex items-center gap-2 border transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#0F2544] text-white border-[#0F2544] dark:bg-[#1E3A5F] dark:border-[#C9963B]'
                    : 'bg-white dark:bg-[#131C2E] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-800'
                }`}
              >
                <AppIcon name={a.icon} className="w-4 h-4" />
                <span>{a.name}</span>
              </button>
            );
          })}
        </div>
      )}

      {!activeAddiction ? (
        <div className="rounded-3xl bg-white dark:bg-[#131C2E] border border-slate-200/80 dark:border-slate-800 p-10 text-center">
          <p className="text-base font-medium text-slate-700 dark:text-slate-200">
            Ainda não tem nenhum acompanhamento ativo.
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Adicione o primeiro objetivo para começar a contar os seus dias de liberdade.
          </p>
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="mt-5 min-h-[48px] px-6 py-3 rounded-2xl bg-[#0F2544] dark:bg-[#C9963B] text-white dark:text-[#0B111E] text-sm font-semibold inline-flex items-center gap-2"
          >
            <Plus className="w-4 h-4" /> Criar acompanhamento
          </button>
        </div>
      ) : (
        <>
          {/* Sub-navigation Tabs */}
          <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-900 rounded-2xl w-fit max-w-full overflow-x-auto">
            {[
              { id: 'overview', label: 'Contador' },
              { id: 'calendar', label: 'Calendário' },
              { id: 'stats', label: 'Estatísticas' },
              { id: 'medals', label: 'Medalhas' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSubTab(tab.id as typeof subTab)}
                className={`min-h-[40px] px-4 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
                  subTab === tab.id
                    ? 'bg-white dark:bg-[#131C2E] text-[#0F2544] dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* SUBTAB 1: OVERVIEW & REAL-TIME COUNTER */}
          {subTab === 'overview' && elapsed && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              <div className="lg:col-span-2 rounded-3xl bg-white dark:bg-[#131C2E] border border-slate-200/80 dark:border-slate-800 p-6 sm:p-8">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <div
                      className="w-12 h-12 rounded-2xl flex items-center justify-center text-white shrink-0"
                      style={{ backgroundColor: activeAddiction.color }}
                    >
                      <AppIcon name={activeAddiction.icon} className="w-6 h-6" />
                    </div>
                    <div>
                      <h2 className="text-xl font-bold text-[#0F2544] dark:text-white">
                        {activeAddiction.name}
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Início: {new Date(activeAddiction.startDate).toLocaleDateString('pt-PT')} · Meta:{' '}
                        {activeAddiction.goalDays} dias
                      </p>
                    </div>
                  </div>
                  {confirmDeleteId === activeAddiction.id ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteAddiction(activeAddiction.id);
                          setConfirmDeleteId(null);
                        }}
                        className="min-h-[38px] px-3 rounded-xl bg-rose-600 text-white text-xs font-semibold"
                      >
                        Confirmar
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="min-h-[38px] px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs"
                      >
                        Cancelar
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(activeAddiction.id)}
                      aria-label="Remover acompanhamento"
                      className="min-h-[44px] min-w-[44px] rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 flex items-center justify-center transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {/* Live Counter */}
                <div className="mt-7 grid grid-cols-3 gap-3 text-center">
                  <div className="rounded-2xl bg-slate-50 dark:bg-slate-900/70 p-4">
                    <div className="text-3xl sm:text-4xl font-bold font-mono-tabular text-[#0F2544] dark:text-white">
                      {elapsed.days}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">Dias</div>
                  </div>
                  <div className="rounded-2xl bg-slate-50 dark:bg-slate-900/70 p-4">
                    <div className="text-3xl sm:text-4xl font-bold font-mono-tabular text-[#0F2544] dark:text-white">
                      {String(elapsed.hours).padStart(2, '0')}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">Horas</div>
                  </div>
                  <div className="rounded-2xl bg-slate-50 dark:bg-slate-900/70 p-4">
                    <div className="text-3xl sm:text-4xl font-bold font-mono-tabular text-[#0F2544] dark:text-white">
                      {String(elapsed.minutes).padStart(2, '0')}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">Minutos</div>
                  </div>
                </div>

                {/* Goal Progress */}
                <div className="mt-6">
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-2 tabular-nums">
                    <span>
                      Progresso para meta de {activeAddiction.goalDays} dias
                    </span>
                    <span className="font-semibold text-[#16A34A]">
                      {Math.min(100, Math.round((elapsed.days / activeAddiction.goalDays) * 100))}%
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#16A34A] rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.min(
                          100,
                          Math.round((elapsed.days / activeAddiction.goalDays) * 100)
                        )}%`,
                      }}
                    />
                  </div>
                  <p className="mt-2.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    Recorde pessoal:{' '}
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {Math.max(activeAddiction.bestStreakDays, elapsed.days)} dias
                    </span>
                  </p>
                </div>

                {/* Primary Daily Actions */}
                <div className="mt-7 flex flex-col sm:flex-row gap-3">
                  <button
                    type="button"
                    onClick={() => onCheckCleanToday(activeAddiction.id)}
                    disabled={checkedCleanToday}
                    className={`flex-1 min-h-[50px] px-5 py-3 rounded-2xl text-sm font-semibold flex items-center justify-center gap-2 transition-colors ${
                      checkedCleanToday
                        ? 'bg-emerald-500/15 text-[#15803D] dark:text-emerald-300 cursor-default'
                        : 'bg-[#16A34A] hover:bg-[#15803D] text-white'
                    }`}
                  >
                    <Check className="w-4 h-4" />
                    {checkedCleanToday ? 'Firme hoje registado' : 'Mantive-me firme hoje'}
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowRelapseModal(true)}
                    className="min-h-[50px] px-5 py-3 rounded-2xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-medium flex items-center justify-center gap-2 transition-colors"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Recaí
                  </button>
                </div>
              </div>

              {/* Right Column: Reasons & Trusted Contact */}
              <div className="space-y-5">
                <div className="rounded-3xl bg-white dark:bg-[#131C2E] border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6">
                  <h3 className="text-base font-semibold text-[#0F2544] dark:text-white flex items-center gap-2">
                    <HeartHandshake className="w-4 h-4 text-[#C9963B]" />
                    Razões para continuar
                  </h3>
                  <ul className="mt-3 space-y-2">
                    {activeAddiction.reasonsToQuit.map((reason, idx) => (
                      <li
                        key={idx}
                        className="text-sm text-slate-600 dark:text-slate-300 py-1.5 border-b border-slate-100 dark:border-slate-800 last:border-0"
                      >
                        {reason}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-3xl bg-white dark:bg-[#131C2E] border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6">
                  <h3 className="text-base font-semibold text-[#0F2544] dark:text-white flex items-center gap-2">
                    <MessageSquareHeart className="w-4 h-4 text-[#16A34A]" />
                    Contacto de apoio
                  </h3>
                  <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                    {trustedContactName
                      ? `Pessoa de confiança: ${trustedContactName}`
                      : 'Adicione um contacto de confiança nas Definições para pedir ajuda com 1 toque.'}
                  </p>
                  {cleanPhone && (
                    <div className="mt-3 flex gap-2">
                      <a
                        href={`https://wa.me/${cleanPhone}?text=${encodeURIComponent(
                          trustedContactMessage
                        )}`}
                        target="_blank"
                        rel="noreferrer"
                        className="flex-1 min-h-[44px] px-3 py-2 rounded-xl bg-[#16A34A] text-white text-xs font-semibold flex items-center justify-center"
                      >
                        WhatsApp
                      </a>
                      <a
                        href={`sms:${cleanPhone}?body=${encodeURIComponent(
                          trustedContactMessage
                        )}`}
                        className="flex-1 min-h-[44px] px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs font-semibold flex items-center justify-center"
                      >
                        SMS
                      </a>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* SUBTAB 2: VISUAL CALENDAR */}
          {subTab === 'calendar' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              <div className="lg:col-span-2 rounded-3xl bg-white dark:bg-[#131C2E] border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6">
                <div className="flex items-center justify-between mb-5">
                  <h3 className="text-base font-semibold text-[#0F2544] dark:text-white capitalize flex items-center gap-2">
                    <CalendarDays className="w-4 h-4 text-[#C9963B]" />
                    {calendarMonth.toLocaleDateString('pt-PT', {
                      month: 'long',
                      year: 'numeric',
                    })}
                  </h3>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setCalendarMonth(
                          new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() - 1, 1)
                        )
                      }
                      aria-label="Mês anterior"
                      className="min-h-[40px] min-w-[40px] rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setCalendarMonth(
                          new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 1)
                        )
                      }
                      aria-label="Mês seguinte"
                      className="min-h-[40px] min-w-[40px] rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-7 gap-1.5 text-center text-xs text-slate-400 mb-2">
                  {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map((d) => (
                    <div key={d} className="py-1">
                      {d}
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-7 gap-1.5">
                  {calendarDays.map((dateObj, idx) => {
                    if (!dateObj) return <div key={`empty-${idx}`} />;
                    const key = toDateKey(dateObj);
                    const check = activeAddiction.checkIns[key];
                    const isClean = check?.status === 'clean';
                    const isRelapse = check?.status === 'relapse';
                    const isSelected = selectedDateKey === key;

                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => openDayEditor(key)}
                        className={`min-h-[44px] rounded-xl text-xs font-medium font-mono-tabular flex flex-col items-center justify-center border transition-colors ${
                          isRelapse
                            ? 'bg-rose-100 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800'
                            : isClean
                            ? 'bg-emerald-100 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                            : 'bg-slate-50 dark:bg-slate-900/60 text-slate-700 dark:text-slate-300 border-transparent hover:border-slate-300'
                        } ${isSelected ? 'ring-2 ring-[#0F2544] dark:ring-[#C9963B]' : ''}`}
                      >
                        <span>{dateObj.getDate()}</span>
                        {check?.note && <span className="w-1 h-1 rounded-full bg-current mt-0.5" />}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
                  <span>Verde: Dia limpo</span>
                  <span>·</span>
                  <span>Rosa suave: Recaída</span>
                  <span>·</span>
                  <span>Toque num dia para anotar</span>
                </div>
              </div>

              {/* Day Note Side Panel */}
              <div className="rounded-3xl bg-white dark:bg-[#131C2E] border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6">
                <h3 className="text-base font-semibold text-[#0F2544] dark:text-white">
                  Registo do dia
                </h3>
                {selectedDateKey ? (
                  <div className="mt-3 space-y-3">
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Data selecionada: <strong className="font-mono-tabular">{selectedDateKey}</strong>
                    </p>
                    {activeAddiction.checkIns[selectedDateKey]?.trigger && (
                      <p className="text-xs text-rose-600 dark:text-rose-300">
                        Gatilho: {activeAddiction.checkIns[selectedDateKey].trigger} ·{' '}
                        {activeAddiction.checkIns[selectedDateKey].timeOfDay}
                      </p>
                    )}
                    <textarea
                      rows={4}
                      value={dayNoteDraft}
                      onChange={(e) => setDayNoteDraft(e.target.value)}
                      placeholder="Escreva o que aconteceu ou o que aprendeu neste dia..."
                      className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0F2544]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        onSaveDayNote(activeAddiction.id, selectedDateKey, dayNoteDraft);
                        setNoteSaved(true);
                        setTimeout(() => setNoteSaved(false), 2500);
                      }}
                      className="w-full min-h-[44px] rounded-xl bg-[#0F2544] dark:bg-[#C9963B] text-white dark:text-[#0B111E] text-xs font-semibold"
                    >
                      Guardar anotação
                    </button>
                    {noteSaved && (
                      <p className="text-xs text-[#16A34A] font-medium">
                        Anotação guardada com sucesso.
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                    Selecione qualquer dia no calendário para consultar ou escrever uma nota pessoal.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* SUBTAB 3: STATS */}
          {subTab === 'stats' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-3xl bg-white dark:bg-[#131C2E] border border-slate-200/80 dark:border-slate-800 p-5">
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <Coins className="w-4 h-4 text-[#C9963B]" /> Dinheiro poupado
                </div>
                <div className="mt-2 text-2xl font-bold font-mono-tabular text-[#0F2544] dark:text-white">
                  {stats.moneySaved.toFixed(2)} €
                </div>
              </div>
              <div className="rounded-3xl bg-white dark:bg-[#131C2E] border border-slate-200/80 dark:border-slate-800 p-5">
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <Clock className="w-4 h-4 text-[#16A34A]" /> Tempo recuperado
                </div>
                <div className="mt-2 text-2xl font-bold font-mono-tabular text-[#0F2544] dark:text-white">
                  {stats.hoursSaved} h
                </div>
              </div>
              <div className="rounded-3xl bg-white dark:bg-[#131C2E] border border-slate-200/80 dark:border-slate-800 p-5">
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <Check className="w-4 h-4 text-[#16A34A]" /> Dias confirmados
                </div>
                <div className="mt-2 text-2xl font-bold font-mono-tabular text-[#0F2544] dark:text-white">
                  {stats.cleanCount}
                </div>
              </div>
              <div className="rounded-3xl bg-white dark:bg-[#131C2E] border border-slate-200/80 dark:border-slate-800 p-5">
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <BarChart3 className="w-4 h-4 text-rose-500" /> Recaídas registadas
                </div>
                <div className="mt-2 text-2xl font-bold font-mono-tabular text-[#0F2544] dark:text-white">
                  {stats.relapseCount}
                </div>
              </div>

              <div className="md:col-span-2 rounded-3xl bg-white dark:bg-[#131C2E] border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6">
                <h3 className="text-base font-semibold text-[#0F2544] dark:text-white">
                  Gatilhos mais comuns
                </h3>
                {stats.sortedTriggers.length === 0 ? (
                  <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
                    Ainda não há dados de gatilhos registados.
                  </p>
                ) : (
                  <div className="mt-4 space-y-3">
                    {stats.sortedTriggers.map(([trigger, count]) => {
                      const pct = Math.round((count / Math.max(1, stats.relapseCount)) * 100);
                      return (
                        <div key={trigger}>
                          <div className="flex justify-between text-xs mb-1">
                            <span className="font-medium text-slate-700 dark:text-slate-200">
                              {trigger}
                            </span>
                            <span className="font-mono-tabular text-slate-500">
                              {count}× ({pct}%)
                            </span>
                          </div>
                          <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-[#C9963B] rounded-full"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="md:col-span-2 rounded-3xl bg-white dark:bg-[#131C2E] border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6">
                <h3 className="text-base font-semibold text-[#0F2544] dark:text-white">
                  Horários de maior risco
                </h3>
                {stats.sortedTimes.length === 0 ? (
                  <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
                    Ainda não há registos de horários de risco.
                  </p>
                ) : (
                  <div className="mt-4 space-y-3">
                    {stats.sortedTimes.map(([timeLabel, count]) => {
                      const pct = Math.round((count / Math.max(1, stats.relapseCount)) * 100);
                      return (
                        <div key={timeLabel}>
                          <div className="flex justify-between text-xs mb-1">
                            <span className="font-medium text-slate-700 dark:text-slate-200">
                              {timeLabel}
                            </span>
                            <span className="font-mono-tabular text-slate-500">
                              {count}× ({pct}%)
                            </span>
                          </div>
                          <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-[#0F2544] dark:bg-sky-400 rounded-full"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* SUBTAB 4: MILESTONES & MEDALS */}
          {subTab === 'medals' && elapsed && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {ADDICTION_MILESTONES.map((milestone) => {
                const best = Math.max(activeAddiction.bestStreakDays, elapsed.days);
                const unlocked = best >= milestone.days;
                return (
                  <div
                    key={milestone.days}
                    className={`rounded-3xl border p-5 transition-colors ${
                      unlocked
                        ? 'bg-white dark:bg-[#131C2E] border-[#C9963B]/60'
                        : 'bg-slate-50/70 dark:bg-slate-900/40 border-slate-200/70 dark:border-slate-800 opacity-70'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold font-mono-tabular text-[#C9963B]">
                        {milestone.days} {milestone.days === 1 ? 'dia' : 'dias'}
                      </span>
                      <Award
                        className={`w-5 h-5 ${
                          unlocked ? 'text-[#C9963B]' : 'text-slate-400'
                        }`}
                      />
                    </div>
                    <h4 className="mt-2 text-base font-bold text-[#0F2544] dark:text-white">
                      {milestone.label}
                    </h4>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {milestone.description}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* ADD ADDICTION MODAL */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleCreateAddiction}
            className="w-full max-w-lg rounded-3xl bg-white dark:bg-[#131C2E] border border-slate-200 dark:border-slate-800 p-6 max-h-[90vh] overflow-y-auto space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#0F2544] dark:text-white">
                Novo controlo de vício
              </h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                Escolher modelo ou personalizado
              </label>
              <select
                value={newPresetId}
                onChange={(e) => handleSelectPreset(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
              >
                <option value="custom">Personalizado</option>
                {ADDICTION_PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                Nome
              </label>
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Ex.: Pornografia, Cigarro, Redes sociais..."
                className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  Meta inicial
                </label>
                <select
                  value={newGoal}
                  onChange={(e) => setNewGoal(Number(e.target.value))}
                  className="w-full h-11 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                >
                  {ADDICTION_GOALS.map((g) => (
                    <option key={g} value={g}>
                      {g} dias
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  Cor de destaque
                </label>
                <div className="flex items-center gap-1.5 h-11">
                  {COLOR_SWATCHES.slice(0, 6).map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setNewColor(c)}
                      className={`w-7 h-7 rounded-full border-2 ${
                        newColor === c ? 'border-slate-900 dark:border-white scale-110' : 'border-transparent'
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  Gasto diário opcional (€)
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  value={newDailyCost}
                  onChange={(e) => setNewDailyCost(e.target.value)}
                  placeholder="0"
                  className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white font-mono-tabular"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  Minutos/dia poupados
                </label>
                <input
                  type="number"
                  min="0"
                  value={newMinutesSaved}
                  onChange={(e) => setNewMinutesSaved(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white font-mono-tabular"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                A sua razão principal para parar
              </label>
              <input
                type="text"
                value={newReason}
                onChange={(e) => setNewReason(e.target.value)}
                placeholder="Ex.: Ter paz com Deus e estar presente para a minha família"
                className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="min-h-[44px] px-5 py-2 rounded-xl bg-[#0F2544] dark:bg-[#C9963B] text-white dark:text-[#0B111E] text-sm font-semibold"
              >
                Guardar
              </button>
            </div>
          </form>
        </div>
      )}

      {/* RELAPSE MODAL (NO JUDGMENT) */}
      {showRelapseModal && activeAddiction && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleConfirmRelapse}
            className="w-full max-w-md rounded-3xl bg-white dark:bg-[#131C2E] border border-slate-200 dark:border-slate-800 p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#0F2544] dark:text-white">
                Registar com sinceridade
              </h3>
              <button
                type="button"
                onClick={() => setShowRelapseModal(false)}
                className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Não há condenação aqui. Entender o que desencadeou este momento ajuda a fortalecer
              os próximos dias.
            </p>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                Qual foi o principal gatilho?
              </label>
              <select
                value={relapseTrigger}
                onChange={(e) => setRelapseTrigger(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
              >
                {RELAPSE_TRIGGERS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                Em que período do dia aconteceu?
              </label>
              <select
                value={relapseTime}
                onChange={(e) => setRelapseTime(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
              >
                {TIME_OF_DAY_OPTIONS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                O que aconteceu? (opcional)
              </label>
              <textarea
                rows={3}
                value={relapseNote}
                onChange={(e) => setRelapseNote(e.target.value)}
                placeholder="Ex.: Estava cansado e fiquei sozinho com o telemóvel..."
                className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowRelapseModal(false)}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="min-h-[44px] px-5 py-2 rounded-xl bg-[#0F2544] dark:bg-[#C9963B] text-white dark:text-[#0B111E] text-sm font-semibold"
              >
                Registar e recomeçar
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
