import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  HeartHandshake,
  LifeBuoy,
  ShieldCheck,
} from 'lucide-react';
import { DAILY_INSPIRATIONS } from '../data/ptContent';
import { AppState, TabId } from '../types/app';
import {
  getAddictionElapsed,
  getBibleStreak,
  getGreeting,
  getTodaySummary,
} from '../utils/stats';
import { AppIcon } from './AppIcon';

interface HomeViewProps {
  state: AppState;
  onNavigate: (tab: TabId) => void;
  onOpenSos: () => void;
  onToggleHabitToday: (habitId: string) => void;
  onCheckCleanToday: (addictionId: string) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  state,
  onNavigate,
  onOpenSos,
  onToggleHabitToday,
  onCheckCleanToday,
}) => {
  const [nowMs, setNowMs] = useState(Date.now());

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);

  const now = new Date();
  const localDayNumber = Math.floor(
    new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime() / (1000 * 60 * 60 * 24)
  );
  const dayIndex = Math.abs(localDayNumber) % DAILY_INSPIRATIONS.length;
  const inspiration = DAILY_INSPIRATIONS[dayIndex];
  const summary = getTodaySummary(state);
  const bibleStreak = getBibleStreak(state.bibleEntries);

  return (
    <div className="space-y-6">
      {/* Greeting & Daily Verse */}
      <section className="rounded-3xl bg-[#0F2544] text-white p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-[#D4A853]">
              {new Date().toLocaleDateString('pt-PT', {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
              })}
            </p>
            <h1 className="mt-1.5 text-2xl sm:text-3xl font-bold tracking-tight">
              {getGreeting(state.profile.name)}
            </h1>
            <p className="mt-3 font-serif-editorial text-base sm:text-lg text-slate-100 leading-relaxed">
              “{inspiration.verse}”
            </p>
            <p className="mt-1.5 text-xs text-[#D4A853]">
              {inspiration.reference} · {inspiration.message}
            </p>
          </div>

          {/* Primary SOS Quick Action */}
          <div className="shrink-0 flex flex-col items-stretch sm:items-end gap-2">
            <button
              type="button"
              onClick={onOpenSos}
              className="min-h-[52px] px-6 py-3.5 rounded-2xl bg-[#C9963B] hover:bg-[#b8862f] text-[#0B111E] font-semibold text-sm flex items-center justify-center gap-2.5 transition-colors shadow-sm whitespace-nowrap"
            >
              <LifeBuoy className="w-5 h-5" />
              Estou com vontade de recair
            </button>
            <span className="text-xs text-slate-300 text-center sm:text-right">
              Respiração guiada, Palavra e apoio imediato
            </span>
          </div>
        </div>
      </section>

      {/* Overall Day Progress */}
      <section className="rounded-3xl bg-white dark:bg-[#131C2E] border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base sm:text-lg font-semibold text-[#0F2544] dark:text-white">
              Progresso geral de hoje
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
              {summary.doneTasks} de {summary.totalTasks} passos concluídos hoje
            </p>
          </div>
          <span className="text-2xl font-bold font-mono-tabular text-[#16A34A]">
            {summary.progressPercent}%
          </span>
        </div>

        <div className="mt-4 w-full h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
          <div
            className="h-full bg-[#16A34A] rounded-full transition-all duration-500"
            style={{ width: `${summary.progressPercent}%` }}
          />
        </div>
      </section>

      {/* Today's 3 Pillars Summary Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Column 1: Addictions Clean Days */}
        <section className="rounded-3xl bg-white dark:bg-[#131C2E] border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#0F2544]/10 dark:bg-white/10 text-[#0F2544] dark:text-[#D4A853] flex items-center justify-center">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-[#0F2544] dark:text-white">
                    Dias limpos
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {state.addictions.length}{' '}
                    {state.addictions.length === 1 ? 'controlo ativo' : 'controlos ativos'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('addictions')}
                className="min-h-[40px] px-2.5 text-xs font-medium text-[#0F2544] dark:text-[#D4A853] hover:underline flex items-center gap-1 whitespace-nowrap"
              >
                Ver tudo <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {state.addictions.length === 0 ? (
              <div className="py-6 text-center">
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Nenhum vício registado ainda.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('addictions')}
                  className="mt-3 min-h-[44px] px-4 py-2 rounded-xl bg-[#0F2544] dark:bg-[#C9963B] text-white dark:text-[#0B111E] text-xs font-semibold"
                >
                  Adicionar controlo
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {state.addictions.map((addiction) => {
                  const elapsed = getAddictionElapsed(addiction, nowMs);
                  const checkedToday =
                    addiction.checkIns[summary.todayKey]?.status === 'clean';
                  return (
                    <div
                      key={addiction.id}
                      className="flex items-center justify-between gap-3 py-2.5 border-b border-slate-100 dark:border-slate-800 last:border-0"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className="w-9 h-9 rounded-xl flex items-center justify-center text-white shrink-0"
                          style={{ backgroundColor: addiction.color }}
                        >
                          <AppIcon name={addiction.icon} className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-slate-900 dark:text-white truncate">
                            {addiction.name}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                            {elapsed.days}d {elapsed.hours}h {elapsed.minutes}m limpo
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onCheckCleanToday(addiction.id)}
                        disabled={checkedToday}
                        className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                          checkedToday
                            ? 'bg-emerald-500/15 text-[#15803D] dark:text-emerald-300 cursor-default'
                            : 'bg-slate-100 dark:bg-slate-800 hover:bg-emerald-500/15 hover:text-[#15803D] text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        {checkedToday ? 'Firme hoje' : 'Confirmar'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* Column 2: Bible Reading Today */}
        <section className="rounded-3xl bg-white dark:bg-[#131C2E] border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#C9963B]/15 text-[#C9963B] flex items-center justify-center">
                  <BookOpen className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-[#0F2544] dark:text-white">
                    Leitura da Bíblia
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    Sequência atual: {bibleStreak} {bibleStreak === 1 ? 'dia' : 'dias'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('bible')}
                className="min-h-[40px] px-2.5 text-xs font-medium text-[#0F2544] dark:text-[#D4A853] hover:underline flex items-center gap-1 whitespace-nowrap"
              >
                Abrir <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="py-3">
              {summary.bibleReadToday ? (
                <div className="rounded-2xl bg-emerald-500/10 border border-emerald-500/20 p-4">
                  <div className="flex items-center gap-2 text-[#15803D] dark:text-emerald-300 font-semibold text-sm">
                    <CheckCircle2 className="w-4 h-4" />
                    Leitura de hoje concluída
                  </div>
                  <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300">
                    Excelente! A Palavra guardada no coração fortalece todo o seu dia.
                  </p>
                </div>
              ) : (
                <div className="rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 p-4">
                  <div className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                    Leitura de hoje pendente
                  </div>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Horários definidos: {state.bibleSettings.morningTime} e{' '}
                    {state.bibleSettings.eveningTime}
                  </p>
                  <button
                    type="button"
                    onClick={() => onNavigate('bible')}
                    className="mt-4 w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#0F2544] dark:bg-[#C9963B] text-white dark:text-[#0B111E] text-xs font-semibold hover:opacity-95 transition-opacity"
                  >
                    Registar “Li hoje”
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Pedidos de oração ativos</span>
            <span className="font-semibold font-mono-tabular text-slate-800 dark:text-slate-200">
              {state.prayers.filter((p) => !p.answered).length}
            </span>
          </div>
        </section>

        {/* Column 3: Today's Habits */}
        <section className="rounded-3xl bg-white dark:bg-[#131C2E] border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#16A34A]/15 text-[#16A34A] flex items-center justify-center">
                  <HeartHandshake className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-[#0F2544] dark:text-white">
                    Hábitos de hoje
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {summary.completedHabits.length} de {summary.scheduledHabits.length} concluídos
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('habits')}
                className="min-h-[40px] px-2.5 text-xs font-medium text-[#0F2544] dark:text-[#D4A853] hover:underline flex items-center gap-1 whitespace-nowrap"
              >
                Ver todos <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {summary.scheduledHabits.length === 0 ? (
              <div className="py-6 text-center">
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Sem hábitos agendados para hoje.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('habits')}
                  className="mt-3 min-h-[44px] px-4 py-2 rounded-xl bg-[#16A34A] text-white text-xs font-medium"
                >
                  Criar hábito
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                {summary.scheduledHabits.slice(0, 5).map((habit) => {
                  const done = Boolean(habit.completions[summary.todayKey]);
                  return (
                    <button
                      key={habit.id}
                      type="button"
                      onClick={() => onToggleHabitToday(habit.id)}
                      className={`w-full min-h-[48px] px-3.5 py-2.5 rounded-2xl border flex items-center justify-between gap-3 text-left transition-colors ${
                        done
                          ? 'bg-emerald-500/10 border-emerald-500/30 text-[#15803D] dark:text-emerald-300'
                          : 'bg-slate-50 dark:bg-slate-900/60 border-slate-200/80 dark:border-slate-800 text-slate-800 dark:text-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <span className="flex items-center gap-3 min-w-0">
                        <AppIcon name={habit.icon} className="w-4 h-4 shrink-0" />
                        <span className={`text-sm font-medium truncate ${done ? 'line-through opacity-80' : ''}`}>
                          {habit.name}
                        </span>
                      </span>
                      <span
                        className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${
                          done
                            ? 'bg-[#16A34A] text-white'
                            : 'border border-slate-300 dark:border-slate-600'
                        }`}
                      >
                        {done && <Check className="w-3.5 h-3.5" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
