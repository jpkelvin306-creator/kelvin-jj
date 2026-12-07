import React, { useMemo, useState } from 'react';
import {
  Award,
  Bell,
  Download,
  Lock,
  Moon,
  Shield,
  Sun,
  TrendingUp,
  Upload,
} from 'lucide-react';
import { LEVELS } from '../data/ptContent';
import { AppState, LanguageVariant, ThemeMode } from '../types/app';
import {
  calculatePointsAndLevel,
  generateWeeklyEncouragement,
  getWeeklySeries,
} from '../utils/stats';
import {
  exportAppData,
  normalizeAppState,
  StoragePersistenceInfo,
} from '../utils/storage';
import {
  requestGentleNotificationPermission,
  sendGentleNotification,
} from '../utils/notifications';
import { PWAInstallButton } from './PWAInstallButton';

interface ProfileViewProps {
  state: AppState;
  persistenceInfo?: StoragePersistenceInfo;
  onRequestPersistStorage?: () => Promise<void>;
  onUpdateProfile: (patch: Partial<AppState['profile']>) => void;
  onImportState: (nextState: AppState) => void;
  onResetApp: () => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  state,
  persistenceInfo,
  onRequestPersistStorage,
  onUpdateProfile,
  onImportState,
  onResetApp,
}) => {
  const [subTab, setSubTab] = useState<'progress' | 'report' | 'settings'>('progress');
  const [chartPeriod, setChartPeriod] = useState<'weekly' | 'monthly'>('weekly');
  const [pinDraft, setPinDraft] = useState(state.profile.pinCode || '');
  const [pinMessage, setPinMessage] = useState('');
  const [notifFeedback, setNotifFeedback] = useState('');
  const [importFeedback, setImportFeedback] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  const summary = useMemo(() => calculatePointsAndLevel(state), [state]);
  const series = useMemo(
    () => getWeeklySeries(state, chartPeriod === 'weekly' ? 7 : 30),
    [state, chartPeriod]
  );

  // Weekly automatic report values (last 7 days)
  const weeklySeries = useMemo(() => getWeeklySeries(state, 7), [state]);
  const weeklyReport = useMemo(() => {
    const cleanAvg = Math.round(
      weeklySeries.reduce((acc, d) => acc + d.cleanRatio, 0) / weeklySeries.length
    );
    const bibleDays = weeklySeries.filter((d) => d.bibleDone === 100).length;
    const habitAvg = Math.round(
      weeklySeries.reduce((acc, d) => acc + d.habitRatio, 0) / weeklySeries.length
    );
    const message = generateWeeklyEncouragement(cleanAvg, bibleDays, habitAvg);
    return { cleanAvg, bibleDays, habitAvg, message };
  }, [weeklySeries]);

  const handleEnableNotifications = async () => {
    const result = await requestGentleNotificationPermission();
    if (result === 'granted') {
      onUpdateProfile({ notificationsEnabled: true });
      sendGentleNotification(
        'Renovar',
        'Lembretes gentis ativados. Caminhe um dia de cada vez.'
      );
      setNotifFeedback('Notificações gentis ativadas neste navegador.');
    } else if (result === 'unsupported') {
      onUpdateProfile({ notificationsEnabled: true });
      setNotifFeedback('Preferência guardada (o navegador atual não suporta notificações push).');
    } else {
      setNotifFeedback('Permissão recusada no navegador. Pode ativar nas definições do site.');
    }
  };

  const handleSavePin = () => {
    if (!/^\d{4}$/.test(pinDraft)) {
      setPinMessage('O PIN deve ter exatamente 4 dígitos numéricos.');
      return;
    }
    onUpdateProfile({ pinEnabled: true, pinCode: pinDraft });
    setPinMessage('Proteção por PIN ativada.');
    setTimeout(() => setPinMessage(''), 3000);
  };

  const handleDisablePin = () => {
    onUpdateProfile({ pinEnabled: false, pinCode: '' });
    setPinDraft('');
    setPinMessage('Proteção por PIN desativada.');
    setTimeout(() => setPinMessage(''), 3000);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as Partial<AppState>;
        if (parsed && parsed.profile && Array.isArray(parsed.addictions)) {
          onImportState(normalizeAppState(parsed));
          setImportFeedback('Cópia de segurança restaurada com sucesso.');
        } else {
          setImportFeedback('Ficheiro inválido. Selecione uma cópia exportada pelo Renovar.');
        }
      } catch {
        setImportFeedback('Não foi possível ler o ficheiro JSON selecionado.');
      }
      e.target.value = '';
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0F2544] dark:text-white">
            Perfil e Progresso
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {state.profile.name || 'Utilizador'} · Nível {summary.currentLevel.name} ·{' '}
            <span className="font-mono-tabular font-semibold text-[#C9963B]">
              {summary.points} pts
            </span>
          </p>
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-900 rounded-2xl w-fit max-w-full overflow-x-auto">
        {[
          { id: 'progress', label: 'Painel e Gráficos' },
          { id: 'report', label: 'Relatório Semanal' },
          { id: 'settings', label: 'Definições' },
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

      {/* SUBTAB 1: LEVEL, MEDALS & CHARTS */}
      {subTab === 'progress' && (
        <div className="space-y-5">
          {/* Level Card */}
          <div className="rounded-3xl bg-[#0F2544] text-white p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-[#D4A853]">Nível atual</p>
                <h2 className="text-2xl sm:text-3xl font-bold mt-1">
                  {summary.currentLevel.name}
                </h2>
                <p className="text-sm text-slate-300 mt-1">
                  {summary.currentLevel.description}
                </p>
              </div>
              <div className="text-left sm:text-right">
                <div className="text-3xl font-bold font-mono-tabular text-[#D4A853]">
                  {summary.points}
                </div>
                <div className="text-xs text-slate-300">pontos acumulados</div>
              </div>
            </div>

            <div className="mt-6">
              <div className="flex justify-between text-xs text-slate-300 mb-1.5 tabular-nums">
                <span>
                  {summary.nextLevel
                    ? `Próximo nível: ${summary.nextLevel.name} (${summary.nextLevel.minPoints} pts)`
                    : 'Nível máximo alcançado'}
                </span>
                <span>{summary.levelProgress}%</span>
              </div>
              <div className="w-full h-2.5 bg-white/15 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#D4A853] rounded-full transition-all duration-500"
                  style={{ width: `${summary.levelProgress}%` }}
                />
              </div>
            </div>

            <div className="mt-5 flex flex-wrap gap-4 text-xs text-slate-300">
              {LEVELS.map((lvl) => (
                <span
                  key={lvl.name}
                  className={
                    lvl.name === summary.currentLevel.name
                      ? 'text-[#D4A853] font-semibold'
                      : 'opacity-70'
                  }
                >
                  {lvl.name} ({lvl.minPoints}+)
                </span>
              ))}
            </div>
          </div>

          {/* Weekly / Monthly Charts */}
          <div className="rounded-3xl bg-white dark:bg-[#131C2E] border border-slate-200/80 dark:border-slate-800 p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <div>
                <h3 className="text-base font-bold text-[#0F2544] dark:text-white flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-[#16A34A]" />
                  Evolução de consistência
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Vícios (azul) · Bíblia (dourado) · Hábitos (verde)
                </p>
              </div>
              <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 rounded-xl">
                <button
                  type="button"
                  onClick={() => setChartPeriod('weekly')}
                  className={`min-h-[34px] px-3 rounded-lg text-xs font-medium ${
                    chartPeriod === 'weekly'
                      ? 'bg-white dark:bg-[#131C2E] text-[#0F2544] dark:text-white shadow-sm'
                      : 'text-slate-500'
                  }`}
                >
                  7 dias
                </button>
                <button
                  type="button"
                  onClick={() => setChartPeriod('monthly')}
                  className={`min-h-[34px] px-3 rounded-lg text-xs font-medium ${
                    chartPeriod === 'monthly'
                      ? 'bg-white dark:bg-[#131C2E] text-[#0F2544] dark:text-white shadow-sm'
                      : 'text-slate-500'
                  }`}
                >
                  30 dias
                </button>
              </div>
            </div>

            {chartPeriod === 'weekly' ? (
              <div className="grid grid-cols-7 gap-1.5 sm:gap-2 items-end h-44 pt-4">
                {series.map((item) => (
                  <div
                    key={item.dateKey}
                    className="flex flex-col items-center justify-end h-full gap-2 min-w-0"
                  >
                    <div className="w-full flex items-end justify-center gap-0.5 sm:gap-1 h-32">
                      <div
                        title={`Vícios: ${item.cleanRatio}%`}
                        className="w-2.5 sm:w-3 rounded-t-md bg-[#0F2544] dark:bg-sky-400 transition-all duration-300"
                        style={{ height: `${Math.max(6, item.cleanRatio)}%` }}
                      />
                      <div
                        title={`Bíblia: ${item.bibleDone}%`}
                        className="w-2.5 sm:w-3 rounded-t-md bg-[#C9963B] transition-all duration-300"
                        style={{ height: `${Math.max(6, item.bibleDone)}%` }}
                      />
                      <div
                        title={`Hábitos: ${item.habitRatio}%`}
                        className="w-2.5 sm:w-3 rounded-t-md bg-[#16A34A] transition-all duration-300"
                        style={{ height: `${Math.max(6, item.habitRatio)}%` }}
                      />
                    </div>
                    <span className="h-4 flex items-center justify-center text-[11px] font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap leading-none">
                      {item.label}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="overflow-x-auto pb-1">
                <div className="min-w-[540px] grid grid-cols-30 gap-1 items-end h-44 pt-4">
                  {series.map((item, idx) => {
                    const showLabel = idx % 5 === 0 || idx === series.length - 1;
                    return (
                      <div
                        key={item.dateKey}
                        className="flex flex-col items-center justify-end h-full gap-1.5 min-w-0"
                      >
                        <div className="w-full flex items-end justify-center gap-px h-32">
                          <div
                            title={`${item.dateKey} · Vícios: ${item.cleanRatio}%`}
                            className="w-1.5 rounded-t-sm bg-[#0F2544] dark:bg-sky-400"
                            style={{ height: `${Math.max(5, item.cleanRatio)}%` }}
                          />
                          <div
                            title={`${item.dateKey} · Bíblia: ${item.bibleDone}%`}
                            className="w-1.5 rounded-t-sm bg-[#C9963B]"
                            style={{ height: `${Math.max(5, item.bibleDone)}%` }}
                          />
                          <div
                            title={`${item.dateKey} · Hábitos: ${item.habitRatio}%`}
                            className="w-1.5 rounded-t-sm bg-[#16A34A]"
                            style={{ height: `${Math.max(5, item.habitRatio)}%` }}
                          />
                        </div>
                        <span
                          className="h-4 flex items-center justify-center text-[10px] font-mono-tabular text-slate-400 whitespace-nowrap leading-none"
                          aria-hidden={!showLabel}
                        >
                          {showLabel ? item.dateKey.slice(8) : ''}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {chartPeriod === 'monthly' && (
              <p className="mt-4 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                Média dos últimos 30 dias — Vícios:{' '}
                <strong>
                  {Math.round(
                    series.reduce((a, b) => a + b.cleanRatio, 0) / series.length
                  )}
                  %
                </strong>{' '}
                · Leitura Bíblica:{' '}
                <strong>{series.filter((d) => d.bibleDone === 100).length} de 30 dias</strong> ·
                Hábitos:{' '}
                <strong>
                  {Math.round(
                    series.reduce((a, b) => a + b.habitRatio, 0) / series.length
                  )}
                  %
                </strong>
              </p>
            )}
          </div>

          {/* Earned Medals Showcase */}
          <div className="rounded-3xl bg-white dark:bg-[#131C2E] border border-slate-200/80 dark:border-slate-800 p-6">
            <h3 className="text-base font-bold text-[#0F2544] dark:text-white flex items-center gap-2">
              <Award className="w-4 h-4 text-[#C9963B]" />
              Medalhas conquistadas
            </h3>
            {summary.unlockedAddictionMedals.length === 0 &&
            summary.unlockedBibleMedals.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
                Complete o seu primeiro dia limpo ou sequência bíblica para desbloquear medalhas.
              </p>
            ) : (
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {summary.unlockedAddictionMedals.map((m) => (
                  <div
                    key={`add-${m.days}`}
                    className="p-4 rounded-2xl bg-[#C9963B]/10 border border-[#C9963B]/30"
                  >
                    <div className="text-xs font-mono-tabular font-semibold text-[#C9963B]">
                      Superação · {m.days} dias
                    </div>
                    <div className="text-sm font-bold text-[#0F2544] dark:text-white mt-0.5">
                      {m.label}
                    </div>
                  </div>
                ))}
                {summary.unlockedBibleMedals.map((m) => (
                  <div
                    key={`bib-${m.days}`}
                    className="p-4 rounded-2xl bg-[#16A34A]/10 border border-[#16A34A]/30"
                  >
                    <div className="text-xs font-mono-tabular font-semibold text-[#16A34A]">
                      Bíblia · {m.days} dias
                    </div>
                    <div className="text-sm font-bold text-[#0F2544] dark:text-white mt-0.5">
                      {m.label}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUBTAB 2: AUTOMATIC WEEKLY REPORT */}
      {subTab === 'report' && (
        <div className="rounded-3xl bg-white dark:bg-[#131C2E] border border-slate-200/80 dark:border-slate-800 p-6 sm:p-8 space-y-6">
          <div>
            <p className="text-xs font-medium text-[#C9963B]">Resumo automático</p>
            <h2 className="text-xl font-bold text-[#0F2544] dark:text-white mt-1">
              O seu relatório dos últimos 7 dias
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-2xl bg-slate-50 dark:bg-slate-900/70 p-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Fidelidade nos vícios
              </div>
              <div className="mt-1 text-2xl font-bold font-mono-tabular text-[#0F2544] dark:text-white">
                {weeklyReport.cleanAvg}%
              </div>
            </div>
            <div className="rounded-2xl bg-slate-50 dark:bg-slate-900/70 p-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Leitura da Bíblia
              </div>
              <div className="mt-1 text-2xl font-bold font-mono-tabular text-[#C9963B]">
                {weeklyReport.bibleDays} / 7 dias
              </div>
            </div>
            <div className="rounded-2xl bg-slate-50 dark:bg-slate-900/70 p-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Hábitos concluídos
              </div>
              <div className="mt-1 text-2xl font-bold font-mono-tabular text-[#16A34A]">
                {weeklyReport.habitAvg}%
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-[#0F2544]/5 dark:bg-white/[0.04] p-5">
            <p className="text-xs font-semibold text-[#C9963B] mb-1">
              Mensagem de incentivo
            </p>
            <p className="text-sm sm:text-base text-slate-700 dark:text-slate-200 leading-relaxed">
              {weeklyReport.message}
            </p>
          </div>
        </div>
      )}

      {/* SUBTAB 3: SETTINGS & PRIVACY */}
      {subTab === 'settings' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Preferences & Theme */}
          <div className="rounded-3xl bg-white dark:bg-[#131C2E] border border-slate-200/80 dark:border-slate-800 p-6 space-y-5">
            <h3 className="text-base font-bold text-[#0F2544] dark:text-white">
              Preferências e Aparência
            </h3>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                O seu nome
              </label>
              <input
                type="text"
                value={state.profile.name}
                onChange={(e) => onUpdateProfile({ name: e.target.value })}
                className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>

            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="text-sm font-medium text-slate-800 dark:text-slate-100">
                  Tema do aplicativo
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Escolha entre modo claro calmo ou modo escuro
                </div>
              </div>
              <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 rounded-xl">
                <button
                  type="button"
                  onClick={() => onUpdateProfile({ theme: 'light' as ThemeMode })}
                  className={`min-h-[38px] px-3 rounded-lg text-xs font-medium flex items-center gap-1.5 ${
                    state.profile.theme === 'light'
                      ? 'bg-white text-[#0F2544] shadow-sm'
                      : 'text-slate-500'
                  }`}
                >
                  <Sun className="w-3.5 h-3.5" /> Claro
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateProfile({ theme: 'dark' as ThemeMode })}
                  className={`min-h-[38px] px-3 rounded-lg text-xs font-medium flex items-center gap-1.5 ${
                    state.profile.theme === 'dark'
                      ? 'bg-[#131C2E] text-white shadow-sm'
                      : 'text-slate-500'
                  }`}
                >
                  <Moon className="w-3.5 h-3.5" /> Escuro
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                Variante do Português
              </label>
              <select
                value={state.profile.language}
                onChange={(e) =>
                  onUpdateProfile({ language: e.target.value as LanguageVariant })
                }
                className="w-full h-11 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
              >
                <option value="pt-PT">Português (Portugal / Internacional)</option>
                <option value="pt-BR">Português (Brasil)</option>
              </select>
            </div>

            {/* Gentle Notifications */}
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-medium text-slate-800 dark:text-slate-100 flex items-center gap-2">
                    <Bell className="w-4 h-4 text-[#C9963B]" />
                    Notificações gentis
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Lembretes suaves para leitura bíblica e hábitos diários
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleEnableNotifications}
                    className="min-h-[40px] px-4 py-2 rounded-xl bg-[#0F2544] dark:bg-[#C9963B] text-white dark:text-[#0B111E] text-xs font-semibold whitespace-nowrap"
                  >
                    {state.profile.notificationsEnabled ? 'Testar lembrete' : 'Ativar'}
                  </button>
                  {state.profile.notificationsEnabled && (
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateProfile({ notificationsEnabled: false });
                        setNotifFeedback('Notificações gentis desativadas.');
                      }}
                      className="min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium"
                    >
                      Desativar
                    </button>
                  )}
                </div>
              </div>
              {notifFeedback && (
                <p className="text-xs text-emerald-600 dark:text-emerald-400">
                  {notifFeedback}
                </p>
              )}
            </div>
          </div>

          {/* Privacy, Trusted Contact & Data */}
          <div className="space-y-5">
            {/* Trusted Contact */}
            <div className="rounded-3xl bg-white dark:bg-[#131C2E] border border-slate-200/80 dark:border-slate-800 p-6 space-y-3">
              <h3 className="text-base font-bold text-[#0F2544] dark:text-white">
                Pessoa de confiança (Apoio SOS)
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={state.profile.trustedContactName}
                  onChange={(e) =>
                    onUpdateProfile({ trustedContactName: e.target.value })
                  }
                  placeholder="Nome (ex.: Pastor, Amigo)"
                  className="h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
                />
                <input
                  type="tel"
                  value={state.profile.trustedContactPhone}
                  onChange={(e) =>
                    onUpdateProfile({ trustedContactPhone: e.target.value })
                  }
                  placeholder="Telemóvel / WhatsApp"
                  className="h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-mono-tabular"
                />
              </div>
              <textarea
                rows={2}
                value={state.profile.trustedContactMessage}
                onChange={(e) =>
                  onUpdateProfile({ trustedContactMessage: e.target.value })
                }
                placeholder="Mensagem rápida de apoio..."
                className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>

            {/* PIN Lock */}
            <div className="rounded-3xl bg-white dark:bg-[#131C2E] border border-slate-200/80 dark:border-slate-800 p-6 space-y-3">
              <h3 className="text-base font-bold text-[#0F2544] dark:text-white flex items-center gap-2">
                <Lock className="w-4 h-4 text-[#C9963B]" />
                Privacidade por PIN
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Proteja os seus registos pessoais com um código de 4 dígitos ao abrir o app.
              </p>
              <div className="flex items-center gap-2">
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  value={pinDraft}
                  onChange={(e) => setPinDraft(e.target.value.replace(/\D/g, ''))}
                  placeholder="4 dígitos"
                  className="w-32 h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-mono-tabular tracking-widest"
                />
                <button
                  type="button"
                  onClick={handleSavePin}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0F2544] text-white text-xs font-semibold"
                >
                  Guardar PIN
                </button>
                {state.profile.pinEnabled && (
                  <button
                    type="button"
                    onClick={handleDisablePin}
                    className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium"
                  >
                    Desativar
                  </button>
                )}
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={state.profile.biometricHintEnabled}
                  onChange={(e) =>
                    onUpdateProfile({ biometricHintEnabled: e.target.checked })
                  }
                  className="w-4 h-4 accent-[#0F2544]"
                />
                Mostrar botão de desbloqueio rápido no ecrã de PIN
              </label>
              {pinMessage && (
                <p className="text-xs text-[#16A34A] font-medium">{pinMessage}</p>
              )}
            </div>

            {/* Export / Import / Reset */}
            <div className="rounded-3xl bg-white dark:bg-[#131C2E] border border-slate-200/80 dark:border-slate-800 p-6 space-y-3.5">
              <h3 className="text-base font-bold text-[#0F2544] dark:text-white flex items-center gap-2">
                <Shield className="w-4 h-4 text-[#16A34A]" />
                Dados locais, PWA e cópia de segurança
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Todos os seus dados ficam guardados localmente em IndexedDB apenas neste aparelho, sem servidores nem rastreadores.
              </p>

              <PWAInstallButton variant="card" />

              {persistenceInfo && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-slate-50 dark:bg-slate-900/70 px-3.5 py-2.5 text-xs">
                  <span className="text-slate-600 dark:text-slate-300">
                    {persistenceInfo.persisted
                      ? 'Armazenamento persistente ativo (protegido contra limpeza automática).'
                      : persistenceInfo.supported
                        ? 'Armazenamento local em IndexedDB (pode solicitar proteção extra).'
                        : 'Armazenamento local em IndexedDB ativo neste navegador.'}
                  </span>
                  {persistenceInfo.supported &&
                    !persistenceInfo.persisted &&
                    onRequestPersistStorage && (
                      <button
                        type="button"
                        onClick={() => void onRequestPersistStorage()}
                        className="min-h-[36px] px-3 py-1 rounded-lg bg-[#0F2544] dark:bg-[#C9963B] text-white dark:text-[#0B111E] font-semibold whitespace-nowrap"
                      >
                        Proteger dados
                      </button>
                    )}
                </div>
              )}

              <div className="flex flex-wrap gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => exportAppData(state)}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold flex items-center gap-2"
                >
                  <Download className="w-4 h-4" /> Exportar dados (JSON)
                </button>

                <label className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold flex items-center gap-2 cursor-pointer">
                  <Upload className="w-4 h-4" /> Importar cópia
                  <input
                    type="file"
                    accept="application/json"
                    onChange={handleImportFile}
                    className="hidden"
                  />
                </label>

                {!confirmReset ? (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="min-h-[44px] px-4 py-2 rounded-xl text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900 text-xs font-medium"
                  >
                    Reiniciar dados
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmReset(false);
                        onResetApp();
                      }}
                      className="min-h-[44px] px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold"
                    >
                      Confirmar limpeza total
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="min-h-[44px] px-3 py-2 rounded-xl text-xs"
                    >
                      Cancelar
                    </button>
                  </div>
                )}
              </div>
              {importFeedback && (
                <p className="text-xs font-medium text-[#16A34A]">{importFeedback}</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
