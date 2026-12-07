import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Clock,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Star,
  Timer,
  Trash2,
  X,
} from 'lucide-react';
import { COLOR_SWATCHES, HABIT_PRESETS, WEEKDAYS_SHORT } from '../data/ptContent';
import { DailyMood, Habit, HabitFrequency } from '../types/app';
import {
  addDays,
  getHabitCompletionRate,
  getHabitStreak,
  isHabitScheduledForDate,
  toDateKey,
} from '../utils/stats';
import { AppIcon } from './AppIcon';

interface HabitsViewProps {
  habits: Habit[];
  dailyMoods: Record<string, DailyMood>;
  onAddHabit: (habit: Habit) => void;
  onDeleteHabit: (id: string) => void;
  onToggleHabitDate: (habitId: string, dateKey: string) => void;
  onSaveDailyMood: (mood: DailyMood) => void;
}

const MOOD_LABELS: Record<1 | 2 | 3 | 4 | 5, string> = {
  1: 'Difícil',
  2: 'Cansado',
  3: 'Equilibrado',
  4: 'Motivado',
  5: 'Grato e firme',
};

export const HabitsView: React.FC<HabitsViewProps> = ({
  habits,
  dailyMoods,
  onAddHabit,
  onDeleteHabit,
  onToggleHabitDate,
  onSaveDailyMood,
}) => {
  const [subTab, setSubTab] = useState<'today' | 'grid' | 'focus' | 'mood'>('today');
  const [showAddModal, setShowAddModal] = useState(false);

  // Add habit form
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('Sunrise');
  const [color, setColor] = useState(COLOR_SWATCHES[3]);
  const [frequency, setFrequency] = useState<HabitFrequency>('daily');
  const [specificDays, setSpecificDays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [weeklyTarget, setWeeklyTarget] = useState(5);
  const [scheduledTime, setScheduledTime] = useState('08:00');
  const [reminderEnabled, setReminderEnabled] = useState(true);
  const [isFocusHabit, setIsFocusHabit] = useState(false);
  const [focusMinutes, setFocusMinutes] = useState(60);

  // Focus Timer state
  const focusHabits = habits.filter((h) => h.isFocusHabit);
  const [selectedFocusHabitId, setSelectedFocusHabitId] = useState(
    focusHabits[0]?.id || ''
  );
  const [timerDurationMins, setTimerDurationMins] = useState(
    focusHabits[0]?.focusMinutes || 60
  );
  const [secondsRemaining, setSecondsRemaining] = useState(
    (focusHabits[0]?.focusMinutes || 60) * 60
  );
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerCompleted, setTimerCompleted] = useState(false);
  const [habitFormError, setHabitFormError] = useState('');

  const today = new Date();
  const todayKey = toDateKey(today);

  // Mood form state
  const existingMood = dailyMoods[todayKey];
  const [moodRating, setMoodRating] = useState<1 | 2 | 3 | 4 | 5>(
    existingMood?.rating || 4
  );
  const [moodNote, setMoodNote] = useState(existingMood?.note || '');
  const [moodSaved, setMoodSaved] = useState(false);

  useEffect(() => {
    setMoodRating(existingMood?.rating || 4);
    setMoodNote(existingMood?.note || '');
  }, [todayKey, existingMood?.rating, existingMood?.note]);

  useEffect(() => {
    if (!selectedFocusHabitId && focusHabits.length > 0) {
      setSelectedFocusHabitId(focusHabits[0].id);
    }
  }, [focusHabits, selectedFocusHabitId]);

  useEffect(() => {
    if (!showAddModal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowAddModal(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showAddModal]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = setInterval(() => {
      setSecondsRemaining((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [timerRunning]);

  useEffect(() => {
    if (!timerRunning || secondsRemaining > 0) return;
    setTimerRunning(false);
    setTimerCompleted(true);
    if (selectedFocusHabitId) {
      const target = habits.find((h) => h.id === selectedFocusHabitId);
      if (target && !target.completions[todayKey]) {
        onToggleHabitDate(selectedFocusHabitId, todayKey);
      }
    }
  }, [secondsRemaining, timerRunning, selectedFocusHabitId, habits, todayKey, onToggleHabitDate]);

  const weekDates = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => addDays(today, -(6 - i)));
  }, [todayKey]);

  const handleSelectPreset = (presetIndex: number) => {
    const preset = HABIT_PRESETS[presetIndex];
    if (!preset) return;
    setName(preset.name);
    setIcon(preset.icon);
    setColor(preset.color);
    setScheduledTime(preset.scheduledTime);
    setIsFocusHabit(Boolean(preset.isFocusHabit));
    setFocusMinutes(preset.focusMinutes || 60);
  };

  const handleCreateHabit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setHabitFormError('Escreva o nome do hábito.');
      return;
    }
    if (frequency === 'specific_days' && specificDays.length === 0) {
      setHabitFormError('Escolha pelo menos um dia da semana.');
      return;
    }
    setHabitFormError('');
    const newHabit: Habit = {
      id: `hab-${Date.now()}`,
      name: name.trim(),
      icon,
      color,
      frequency,
      specificDays,
      weeklyTarget: Math.min(7, Math.max(1, weeklyTarget || 1)),
      scheduledTime,
      reminderEnabled,
      isFocusHabit,
      focusMinutes: Math.min(180, Math.max(5, focusMinutes || 30)),
      completions: {},
      createdAt: new Date().toISOString(),
    };
    onAddHabit(newHabit);
    setShowAddModal(false);
    setName('');
  };

  const toggleSpecificDay = (dayIdx: number) => {
    setSpecificDays((prev) =>
      prev.includes(dayIdx)
        ? prev.filter((d) => d !== dayIdx)
        : [...prev, dayIdx].sort((a, b) => a - b)
    );
  };

  const formatTimer = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const handleSetFocusMinutes = (mins: number) => {
    setTimerRunning(false);
    setTimerCompleted(false);
    setTimerDurationMins(mins);
    setSecondsRemaining(mins * 60);
  };

  const handleSaveMood = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveDailyMood({
      date: todayKey,
      rating: moodRating,
      note: moodNote.trim(),
    });
    setMoodSaved(true);
    setTimeout(() => setMoodSaved(false), 2500);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0F2544] dark:text-white">
            Hábitos Saudáveis
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Pequenas rotinas diárias que renovam o corpo, a mente e a disciplina.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0F2544] dark:bg-[#C9963B] text-white dark:text-[#0B111E] text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          Novo hábito
        </button>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-900 rounded-2xl w-fit max-w-full overflow-x-auto">
        {[
          { id: 'today', label: 'Hoje' },
          { id: 'grid', label: 'Grelha Semanal' },
          { id: 'focus', label: 'Modo Foco' },
          { id: 'mood', label: 'Avaliação do Dia' },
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

      {/* SUBTAB 1: TODAY CHECKLIST */}
      {subTab === 'today' && (
        <>
          {habits.length === 0 ? (
            <div className="rounded-3xl bg-white dark:bg-[#131C2E] border border-slate-200/80 dark:border-slate-800 p-8 text-center">
              <p className="text-base font-medium text-slate-700 dark:text-slate-200">
                Ainda não criou nenhum hábito.
              </p>
              <button
                type="button"
                onClick={() => setShowAddModal(true)}
                className="mt-4 min-h-[46px] px-5 py-2.5 rounded-2xl bg-[#16A34A] text-white text-sm font-semibold"
              >
                Escolher hábitos iniciais
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {habits.map((habit) => {
                const doneToday = Boolean(habit.completions[todayKey]);
                const streak = getHabitStreak(habit);
                const weekRate = getHabitCompletionRate(habit, 7);
                const monthRate = getHabitCompletionRate(habit, 30);

                return (
                  <div
                    key={habit.id}
                    className={`rounded-3xl border p-5 transition-colors flex flex-col justify-between gap-4 ${
                      doneToday
                        ? 'bg-emerald-500/[0.06] border-emerald-500/40'
                        : 'bg-white dark:bg-[#131C2E] border-slate-200/80 dark:border-slate-800'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div
                          className="w-11 h-11 rounded-2xl flex items-center justify-center text-white shrink-0"
                          style={{ backgroundColor: habit.color }}
                        >
                          <AppIcon name={habit.icon} className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-base font-bold text-[#0F2544] dark:text-white truncate">
                            {habit.name}
                          </h3>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {habit.scheduledTime} · Sequência:{' '}
                            <strong className="font-mono-tabular text-[#16A34A]">
                              {streak}d
                            </strong>
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onDeleteHabit(habit.id)}
                        aria-label="Apagar hábito"
                        className="min-h-[40px] min-w-[40px] rounded-xl text-slate-400 hover:text-rose-500 flex items-center justify-center shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                      <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        Semana: <strong>{weekRate}%</strong> · Mês: <strong>{monthRate}%</strong>
                      </div>

                      <div className="flex items-center gap-2">
                        {habit.isFocusHabit && (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedFocusHabitId(habit.id);
                              handleSetFocusMinutes(habit.focusMinutes || 60);
                              setSubTab('focus');
                            }}
                            className="min-h-[40px] px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-medium flex items-center gap-1.5"
                          >
                            <Timer className="w-3.5 h-3.5" /> Foco
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => onToggleHabitDate(habit.id, todayKey)}
                          className={`min-h-[42px] px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                            doneToday
                              ? 'bg-[#16A34A] text-white'
                              : 'bg-[#0F2544] dark:bg-white text-white dark:text-[#0B111E]'
                          }`}
                        >
                          <Check className="w-4 h-4" />
                          {doneToday ? 'Concluído' : 'Marcar feito'}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* SUBTAB 2: WEEKLY GRID VIEW */}
      {subTab === 'grid' && (
        <div className="rounded-3xl bg-white dark:bg-[#131C2E] border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 overflow-x-auto">
          <h2 className="text-base font-bold text-[#0F2544] dark:text-white mb-4">
            Desempenho dos últimos 7 dias
          </h2>

          {habits.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Crie pelo menos um hábito para visualizar a grelha semanal.
            </p>
          ) : (
            <table className="w-full min-w-[520px] text-left border-collapse">
              <thead>
                <tr className="text-xs text-slate-400 border-b border-slate-100 dark:border-slate-800">
                  <th className="py-2 pr-4 font-medium">Hábito</th>
                  {weekDates.map((d) => (
                    <th key={toDateKey(d)} className="py-2 text-center font-medium">
                      <div>{WEEKDAYS_SHORT[d.getDay()]}</div>
                      <div className="font-mono-tabular text-[11px]">{d.getDate()}</div>
                    </th>
                  ))}
                  <th className="py-2 pl-4 text-right font-medium">Taxa</th>
                </tr>
              </thead>
              <tbody>
                {habits.map((habit) => {
                  const rate = getHabitCompletionRate(habit, 7);
                  return (
                    <tr
                      key={habit.id}
                      className="border-b border-slate-100 dark:border-slate-800/80 last:border-0"
                    >
                      <td className="py-3 pr-4 text-sm font-medium text-slate-800 dark:text-slate-200">
                        {habit.name}
                      </td>
                      {weekDates.map((d) => {
                        const key = toDateKey(d);
                        const done = Boolean(habit.completions[key]);
                        const scheduled = isHabitScheduledForDate(habit, d);

                        return (
                          <td key={key} className="py-2 text-center">
                            <button
                              type="button"
                              onClick={() => onToggleHabitDate(habit.id, key)}
                              aria-label={`${habit.name} em ${key}`}
                              className={`w-9 h-9 mx-auto rounded-xl flex items-center justify-center transition-colors ${
                                done
                                  ? 'bg-[#16A34A] text-white'
                                  : scheduled
                                  ? 'bg-slate-100 dark:bg-slate-800 text-slate-400 hover:bg-slate-200'
                                  : 'bg-slate-50 dark:bg-slate-900 text-slate-300 opacity-50'
                              }`}
                            >
                              {done ? <Check className="w-4 h-4" /> : '·'}
                            </button>
                          </td>
                        );
                      })}
                      <td className="py-3 pl-4 text-right text-xs font-semibold font-mono-tabular text-[#16A34A]">
                        {rate}%
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* SUBTAB 3: FOCUS TIMER ("Ficar longe do celular") */}
      {subTab === 'focus' && (
        <div className="rounded-3xl bg-white dark:bg-[#131C2E] border border-slate-200/80 dark:border-slate-800 p-6 sm:p-8 flex flex-col items-center text-center max-w-2xl mx-auto">
          <div className="w-12 h-12 rounded-2xl bg-[#0F2544]/10 dark:bg-white/10 text-[#0F2544] dark:text-[#D4A853] flex items-center justify-center mb-3">
            <Timer className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold text-[#0F2544] dark:text-white">
            Temporizador de Foco — Longe do Celular
          </h2>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400 max-w-md">
            Deixe o ecrã pousado enquanto ora, lê, estuda ou descansa a mente das notificações.
          </p>

          {focusHabits.length > 0 && (
            <div className="mt-4 w-full max-w-xs">
              <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                Hábito associado
              </label>
              <select
                value={selectedFocusHabitId}
                onChange={(e) => {
                  const id = e.target.value;
                  setSelectedFocusHabitId(id);
                  const found = focusHabits.find((h) => h.id === id);
                  if (found) handleSetFocusMinutes(found.focusMinutes || 60);
                }}
                className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
              >
                {focusHabits.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {[15, 30, 45, 60].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => handleSetFocusMinutes(m)}
                className={`min-h-[40px] px-4 py-1.5 rounded-xl text-xs font-semibold font-mono-tabular transition-colors ${
                  timerDurationMins === m
                    ? 'bg-[#0F2544] text-white dark:bg-[#C9963B] dark:text-[#0B111E]'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                }`}
              >
                {m} min
              </button>
            ))}
          </div>

          <div className="my-8 text-5xl sm:text-6xl font-bold font-mono-tabular tracking-tight text-[#0F2544] dark:text-white">
            {formatTimer(secondsRemaining)}
          </div>

          {timerCompleted && (
            <p className="mb-4 text-sm font-semibold text-[#16A34A]">
              Parabéns! Tempo de foco concluído com sucesso.
            </p>
          )}

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setTimerRunning((r) => !r)}
              className="min-h-[48px] px-6 py-3 rounded-2xl bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-semibold flex items-center gap-2"
            >
              {timerRunning ? (
                <>
                  <Pause className="w-4 h-4" /> Pausar
                </>
              ) : (
                <>
                  <Play className="w-4 h-4" /> Iniciar foco
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => handleSetFocusMinutes(timerDurationMins)}
              className="min-h-[48px] px-5 py-3 rounded-2xl border border-slate-200 dark:border-slate-700 text-sm font-medium flex items-center gap-2"
            >
              <RotateCcw className="w-4 h-4" /> Reiniciar
            </button>
          </div>
        </div>
      )}

      {/* SUBTAB 4: DAILY EVALUATION (1-5 STARS + NOTE) */}
      {subTab === 'mood' && (
        <form
          onSubmit={handleSaveMood}
          className="rounded-3xl bg-white dark:bg-[#131C2E] border border-slate-200/80 dark:border-slate-800 p-6 sm:p-8 max-w-2xl mx-auto space-y-5"
        >
          <div>
            <h2 className="text-lg font-bold text-[#0F2544] dark:text-white">
              Como avalia o seu dia hoje?
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Registe como se sentiu e agradeça por cada pequeno avanço.
            </p>
          </div>

          <div className="space-y-3">
            <div className="grid grid-cols-5 gap-2">
              {([1, 2, 3, 4, 5] as const).map((star) => {
                const active = moodRating >= star;
                return (
                  <button
                    key={star}
                    type="button"
                    aria-label={`${star} estrelas: ${MOOD_LABELS[star]}`}
                    onClick={() => setMoodRating(star)}
                    className={`min-h-[52px] p-2 rounded-2xl border flex flex-col items-center justify-center gap-1 transition-colors ${
                      moodRating === star
                        ? 'bg-[#C9963B]/15 border-[#C9963B] text-[#0F2544] dark:text-white'
                        : 'bg-slate-50 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 text-slate-500'
                    }`}
                  >
                    <Star
                      className={`w-5 h-5 ${
                        active ? 'fill-[#C9963B] text-[#C9963B]' : 'text-slate-400'
                      }`}
                    />
                    <span className="text-xs font-mono-tabular font-semibold">{star}</span>
                  </button>
                );
              })}
            </div>
            <p className="text-xs font-medium text-center text-[#0F2544] dark:text-[#D4A853]">
              Estado selecionado: {MOOD_LABELS[moodRating]}
            </p>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
              Nota do dia (opcional)
            </label>
            <textarea
              rows={3}
              value={moodNote}
              onChange={(e) => setMoodNote(e.target.value)}
              placeholder="Pelo que é grato hoje? O que pode melhorar amanhã?"
              className="w-full p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
            />
          </div>

          <div className="flex items-center justify-between gap-4">
            {moodSaved ? (
              <span className="text-xs font-medium text-[#16A34A]">
                Avaliação diária guardada.
              </span>
            ) : (
              <span />
            )}
            <button
              type="submit"
              className="min-h-[46px] px-6 py-2.5 rounded-2xl bg-[#0F2544] dark:bg-[#C9963B] text-white dark:text-[#0B111E] text-sm font-semibold"
            >
              Guardar avaliação
            </button>
          </div>
        </form>
      )}

      {/* ADD HABIT MODAL */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleCreateHabit}
            className="w-full max-w-lg rounded-3xl bg-white dark:bg-[#131C2E] border border-slate-200 dark:border-slate-800 p-6 max-h-[90vh] overflow-y-auto space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#0F2544] dark:text-white">
                Criar novo hábito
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
                Sugestões prontas
              </label>
              <div className="flex flex-wrap gap-1.5">
                {HABIT_PRESETS.map((preset, idx) => (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() => handleSelectPreset(idx)}
                    className="min-h-[34px] px-3 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-xs font-medium text-slate-700 dark:text-slate-200"
                  >
                    {preset.name}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                Nome do hábito
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex.: Beber 2L de água"
                className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  Frequência
                </label>
                <select
                  value={frequency}
                  onChange={(e) => setFrequency(e.target.value as HabitFrequency)}
                  className="w-full h-11 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                >
                  <option value="daily">Todos os dias</option>
                  <option value="specific_days">Dias específicos</option>
                  <option value="weekly_target">X vezes por semana</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" /> Horário
                </label>
                <input
                  type="time"
                  value={scheduledTime}
                  onChange={(e) => setScheduledTime(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono-tabular text-sm text-slate-900 dark:text-white"
                />
              </div>
            </div>

            {frequency === 'specific_days' && (
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  Escolha os dias
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {WEEKDAYS_SHORT.map((d, idx) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => toggleSpecificDay(idx)}
                      className={`min-h-[36px] px-3 rounded-xl text-xs font-semibold ${
                        specificDays.includes(idx)
                          ? 'bg-[#0F2544] text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {frequency === 'weekly_target' && (
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  Meta semanal (vezes por semana)
                </label>
                <input
                  type="number"
                  min={1}
                  max={7}
                  value={weeklyTarget}
                  onChange={(e) => setWeeklyTarget(Number(e.target.value))}
                  className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono-tabular text-sm"
                />
              </div>
            )}

            <label className="flex items-center justify-between gap-3 pt-1 cursor-pointer">
              <span className="text-sm text-slate-700 dark:text-slate-200">
                Incluir temporizador de foco (ex.: longe do celular)
              </span>
              <input
                type="checkbox"
                checked={isFocusHabit}
                onChange={(e) => setIsFocusHabit(e.target.checked)}
                className="w-5 h-5 accent-[#0F2544]"
              />
            </label>

            {isFocusHabit && (
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  Duração padrão de foco (minutos)
                </label>
                <input
                  type="number"
                  min={5}
                  max={180}
                  value={focusMinutes}
                  onChange={(e) => setFocusMinutes(Number(e.target.value))}
                  className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono-tabular text-sm"
                />
              </div>
            )}

            <label className="flex items-center justify-between gap-3 pt-1 cursor-pointer">
              <span className="text-sm text-slate-700 dark:text-slate-200">
                Ativar lembrete gentil
              </span>
              <input
                type="checkbox"
                checked={reminderEnabled}
                onChange={(e) => setReminderEnabled(e.target.checked)}
                className="w-5 h-5 accent-[#0F2544]"
              />
            </label>

            {habitFormError && (
              <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                {habitFormError}
              </p>
            )}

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
                className="min-h-[44px] px-5 py-2 rounded-xl bg-[#16A34A] text-white text-sm font-semibold"
              >
                Criar hábito
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
