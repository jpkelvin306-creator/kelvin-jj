import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Plus, ShieldCheck } from 'lucide-react';
import {
  ADDICTION_PRESETS,
  BIBLE_PLANS,
  COLOR_SWATCHES,
  HABIT_PRESETS,
} from '../data/ptContent';
import { Addiction, BiblePlanId, Habit } from '../types/app';
import { AppIcon } from './AppIcon';

interface OnboardingFlowProps {
  onComplete: (payload: {
    name: string;
    addictions: Addiction[];
    planId: BiblePlanId;
    morningTime: string;
    eveningTime: string;
    habits: Habit[];
  }) => void;
}

export const OnboardingFlow: React.FC<OnboardingFlowProps> = ({ onComplete }) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [name, setName] = useState('');
  const [selectedPresetIds, setSelectedPresetIds] = useState<string[]>(['pornografia']);
  const [customAddictionName, setCustomAddictionName] = useState('');
  const [customAddictions, setCustomAddictions] = useState<string[]>([]);

  const [planId, setPlanId] = useState<BiblePlanId>('psalms_proverbs');
  const [morningTime, setMorningTime] = useState('06:30');
  const [eveningTime, setEveningTime] = useState('21:00');

  const [selectedHabitNames, setSelectedHabitNames] = useState<string[]>([
    'Orar',
    'Beber 2L de água',
    'Ficar longe do celular (1h)',
  ]);

  const togglePresetAddiction = (id: string) => {
    setSelectedPresetIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleAddCustomAddiction = () => {
    const trimmed = customAddictionName.trim();
    if (!trimmed) return;
    if (!customAddictions.includes(trimmed)) {
      setCustomAddictions((prev) => [...prev, trimmed]);
    }
    setCustomAddictionName('');
  };

  const toggleHabit = (habitName: string) => {
    setSelectedHabitNames((prev) =>
      prev.includes(habitName) ? prev.filter((h) => h !== habitName) : [...prev, habitName]
    );
  };

  const handleFinish = () => {
    const nowIso = new Date().toISOString();

    const presetAddictions: Addiction[] = ADDICTION_PRESETS.filter((p) =>
      selectedPresetIds.includes(p.id)
    ).map((preset) => ({
      id: `add-${preset.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: preset.name,
      category: preset.category,
      icon: preset.icon,
      color: preset.color,
      startDate: nowIso,
      createdAt: nowIso,
      bestStreakDays: 0,
      goalDays: 30,
      dailyCost: 0,
      dailyMinutesSaved: 20,
      reasonsToQuit: [...preset.defaultReasons],
      checkIns: {},
    }));

    const extraAddictions: Addiction[] = customAddictions.map((label, idx) => ({
      id: `add-custom-${Date.now()}-${idx}`,
      name: label,
      category: 'Personalizado',
      icon: 'ShieldCheck',
      color: COLOR_SWATCHES[idx % COLOR_SWATCHES.length],
      startDate: nowIso,
      createdAt: nowIso,
      bestStreakDays: 0,
      goalDays: 30,
      dailyCost: 0,
      dailyMinutesSaved: 15,
      reasonsToQuit: ['Viver com mais liberdade, clareza e paz interior'],
      checkIns: {},
    }));

    const initialHabits: Habit[] = HABIT_PRESETS.filter((h) =>
      selectedHabitNames.includes(h.name)
    ).map((h, idx) => ({
      id: `hab-${Date.now()}-${idx}`,
      name: h.name,
      icon: h.icon,
      color: h.color,
      frequency: 'daily',
      specificDays: [0, 1, 2, 3, 4, 5, 6],
      weeklyTarget: 7,
      scheduledTime: h.scheduledTime,
      reminderEnabled: true,
      isFocusHabit: Boolean(h.isFocusHabit),
      focusMinutes: h.focusMinutes || 60,
      completions: {},
      createdAt: nowIso,
    }));

    onComplete({
      name: name.trim() || 'Amigo',
      addictions: [...presetAddictions, ...extraAddictions],
      planId,
      morningTime,
      eveningTime,
      habits: initialHabits,
    });
  };

  return (
    <div className="min-h-screen bg-[#F7F8FA] dark:bg-[#0B111E] flex flex-col justify-between px-4 py-8 sm:px-6">
      <div className="w-full max-w-2xl mx-auto">
        {/* Top Progress Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#0F2544] text-[#D4A853] flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <span className="text-lg font-bold tracking-tight text-[#0F2544] dark:text-white">
              Renovar
            </span>
          </div>
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
            Passo {step} de 3
          </span>
        </div>

        <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden mb-8">
          <div
            className="h-full bg-[#0F2544] dark:bg-[#C9963B] transition-all duration-300 rounded-full"
            style={{ width: `${(step / 3) * 100}%` }}
          />
        </div>

        {/* Step 1: Name & Addictions */}
        {step === 1 && (
          <div className="bg-white dark:bg-[#131C2E] rounded-3xl border border-slate-200/80 dark:border-slate-800 p-6 sm:p-8 shadow-sm">
            <p className="text-xs font-medium text-[#C9963B] mb-2">
              Bem-vindo à sua jornada
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#0F2544] dark:text-white leading-tight">
              Um recomeço tranquilo, um dia de cada vez.
            </h1>
            <p className="mt-2 text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              Tudo fica guardado de forma privada no seu dispositivo. Como gostaria de ser chamado?
            </p>

            <div className="mt-6">
              <label
                htmlFor="onboarding-name"
                className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-2"
              >
                O seu primeiro nome
              </label>
              <input
                id="onboarding-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex.: João, Maria, Lucas..."
                className="w-full h-12 px-4 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0F2544] dark:focus:ring-[#C9963B]"
              />
            </div>

            <div className="mt-7">
              <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100 mb-1">
                O que deseja vencer ou controlar?
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
                Pode selecionar vários ou adicionar o seu depois.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {ADDICTION_PRESETS.map((preset) => {
                  const selected = selectedPresetIds.includes(preset.id);
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => togglePresetAddiction(preset.id)}
                      className={`min-h-[48px] flex items-center justify-between px-4 py-3 rounded-2xl border text-left transition-colors ${
                        selected
                          ? 'bg-[#0F2544] text-white border-[#0F2544] dark:bg-[#1E3A5F] dark:border-[#C9963B]'
                          : 'bg-slate-50 dark:bg-slate-900/70 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-800 hover:border-slate-300'
                      }`}
                    >
                      <span className="flex items-center gap-3 text-sm font-medium">
                        <AppIcon name={preset.icon} className="w-4 h-4 shrink-0" />
                        <span>{preset.name}</span>
                      </span>
                      {selected && <Check className="w-4 h-4 text-[#D4A853] shrink-0" />}
                    </button>
                  );
                })}
              </div>

              {/* Custom Addiction Input */}
              <div className="mt-4 flex gap-2">
                <input
                  type="text"
                  value={customAddictionName}
                  onChange={(e) => setCustomAddictionName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddCustomAddiction();
                    }
                  }}
                  placeholder="Outro vício ou hábito a vencer..."
                  className="flex-1 h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0F2544]"
                />
                <button
                  type="button"
                  onClick={handleAddCustomAddiction}
                  className="min-h-[44px] px-4 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-sm font-medium hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  Adicionar
                </button>
              </div>

              {customAddictions.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {customAddictions.map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() =>
                        setCustomAddictions((prev) => prev.filter((x) => x !== item))
                      }
                      className="min-h-[36px] px-3 py-1.5 rounded-xl bg-[#0F2544] text-white text-xs font-medium flex items-center gap-2"
                    >
                      <span>{item}</span>
                      <span aria-hidden="true">×</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Step 2: Bible Schedule & Plan */}
        {step === 2 && (
          <div className="bg-white dark:bg-[#131C2E] rounded-3xl border border-slate-200/80 dark:border-slate-800 p-6 sm:p-8 shadow-sm">
            <p className="text-xs font-medium text-[#C9963B] mb-2">
              Alimento espiritual diário
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#0F2544] dark:text-white leading-tight">
              Defina o seu ritmo de leitura da Bíblia
            </h1>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              Escolha um plano e os horários em que prefere parar para ler e orar.
            </p>

            <div className="mt-6 space-y-3">
              {BIBLE_PLANS.map((plan) => {
                const active = planId === plan.id;
                return (
                  <button
                    key={plan.id}
                    type="button"
                    onClick={() => setPlanId(plan.id)}
                    className={`w-full p-4 rounded-2xl border text-left transition-colors ${
                      active
                        ? 'bg-[#0F2544] text-white border-[#0F2544] dark:bg-[#1E3A5F] dark:border-[#C9963B]'
                        : 'bg-slate-50 dark:bg-slate-900/70 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-sm sm:text-base">{plan.title}</span>
                      <span
                        className={`text-xs font-medium ${
                          active ? 'text-[#D4A853]' : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {plan.durationLabel} · {plan.dailyPace}
                      </span>
                    </div>
                    <p
                      className={`mt-1 text-xs sm:text-sm ${
                        active ? 'text-slate-200' : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {plan.subtitle}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="morning-time"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5"
                >
                  Horário da manhã
                </label>
                <input
                  id="morning-time"
                  type="time"
                  value={morningTime}
                  onChange={(e) => setMorningTime(e.target.value)}
                  className="w-full h-12 px-4 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-mono-tabular"
                />
              </div>
              <div>
                <label
                  htmlFor="evening-time"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5"
                >
                  Horário da noite
                </label>
                <input
                  id="evening-time"
                  type="time"
                  value={eveningTime}
                  onChange={(e) => setEveningTime(e.target.value)}
                  className="w-full h-12 px-4 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-mono-tabular"
                />
              </div>
            </div>
          </div>
        )}

        {/* Step 3: Initial Habits */}
        {step === 3 && (
          <div className="bg-white dark:bg-[#131C2E] rounded-3xl border border-slate-200/80 dark:border-slate-800 p-6 sm:p-8 shadow-sm">
            <p className="text-xs font-medium text-[#16A34A] mb-2">
              Substituir por vida saudável
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#0F2544] dark:text-white leading-tight">
              Escolha os seus hábitos iniciais
            </h1>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              Comece leve: 2 a 4 hábitos diários são ideais para ganhar confiança e ritmo.
            </p>

            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {HABIT_PRESETS.map((habit) => {
                const selected = selectedHabitNames.includes(habit.name);
                return (
                  <button
                    key={habit.name}
                    type="button"
                    onClick={() => toggleHabit(habit.name)}
                    className={`min-h-[48px] flex items-center justify-between px-4 py-3 rounded-2xl border text-left transition-colors ${
                      selected
                        ? 'bg-[#16A34A]/10 text-[#15803D] dark:text-emerald-300 border-[#16A34A]'
                        : 'bg-slate-50 dark:bg-slate-900/70 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <span className="flex items-center gap-3 text-sm font-medium">
                      <AppIcon name={habit.icon} className="w-4 h-4 shrink-0" />
                      <span>{habit.name}</span>
                    </span>
                    {selected && <Check className="w-4 h-4 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Step Controls */}
        <div className="mt-6 flex items-center justify-between gap-4">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep((prev) => (prev === 3 ? 2 : 1))}
              className="min-h-[48px] px-5 py-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131C2E] text-slate-700 dark:text-slate-200 text-sm font-medium flex items-center gap-2 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4" />
              Voltar
            </button>
          ) : (
            <div />
          )}

          {step < 3 ? (
            <button
              type="button"
              onClick={() => setStep((prev) => (prev === 1 ? 2 : 3))}
              className="min-h-[48px] px-6 py-3 rounded-2xl bg-[#0F2544] dark:bg-[#C9963B] text-white dark:text-[#0B111E] text-sm font-semibold flex items-center gap-2 hover:opacity-95 whitespace-nowrap shadow-sm"
            >
              Continuar
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleFinish}
              className="min-h-[48px] px-6 py-3 rounded-2xl bg-[#16A34A] text-white text-sm font-semibold flex items-center gap-2 hover:bg-[#15803D] whitespace-nowrap shadow-sm"
            >
              Começar minha jornada
              <Check className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
