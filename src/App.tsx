/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  CheckSquare,
  Home,
  LifeBuoy,
  Moon,
  ShieldCheck,
  Sun,
  User,
} from 'lucide-react';
import { AddictionsView } from './components/AddictionsView';
import { BibleView } from './components/BibleView';
import { HabitsView } from './components/HabitsView';
import { HomeView } from './components/HomeView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { OnboardingFlow } from './components/OnboardingFlow';
import { PinLockScreen } from './components/PinLockScreen';
import { ProfileView } from './components/ProfileView';
import { PWAInstallButton } from './components/PWAInstallButton';
import { SosModal } from './components/SosModal';
import { ADDICTION_MILESTONES, BIBLE_MILESTONES } from './data/ptContent';
import { ensureOfflineBibleLoaded } from './services/bibleOfflineManager';
import { AppState, BibleEntry, Habit, PrayerRequest, TabId } from './types/app';
import { launchConfetti } from './utils/confetti';
import { sendGentleNotification } from './utils/notifications';
import { getAddictionElapsed, getBibleStreak, toDateKey } from './utils/stats';
import {
  getDefaultState,
  loadAppState,
  requestPersistentStorage,
  saveAppState,
  StoragePersistenceInfo,
} from './utils/storage';

const NAV_ITEMS: { id: TabId; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'Início', icon: Home },
  { id: 'addictions', label: 'Vícios', icon: ShieldCheck },
  { id: 'bible', label: 'Bíblia', icon: BookOpen },
  { id: 'habits', label: 'Hábitos', icon: CheckSquare },
  { id: 'profile', label: 'Progresso', icon: User },
];

export default function App() {
  const [state, setState] = useState<AppState>(() => getDefaultState());
  const [isHydrating, setIsHydrating] = useState(true);
  const [persistenceInfo, setPersistenceInfo] = useState<StoragePersistenceInfo>({
    supported: false,
    persisted: false,
  });
  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [sosOpen, setSosOpen] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const firedRemindersRef = useRef<Set<string>>(new Set());

  // Load state from IndexedDB (with automatic legacy migration) and request persistent storage
  useEffect(() => {
    let active = true;
    (async () => {
      const [loadedState, persistStatus] = await Promise.all([
        loadAppState(),
        requestPersistentStorage(),
      ]);
      if (!active) return;
      setState(loadedState);
      setUnlocked(!loadedState.profile.pinEnabled);
      setPersistenceInfo(persistStatus);
      setIsHydrating(false);
      // Pre-load full 66-book Portuguese Bible into IndexedDB in background
      void ensureOfflineBibleLoaded().catch(() => {});
    })();
    return () => {
      active = false;
    };
  }, []);

  // Persist locally to IndexedDB on every change after initial hydration
  useEffect(() => {
    if (isHydrating) return;
    void saveAppState(state);
  }, [state, isHydrating]);

  // Sync Tailwind dark mode class on <html> and browser theme-color
  useEffect(() => {
    const isDark = state.profile.theme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', isDark ? '#0B111E' : '#0F2544');
    }
  }, [state.profile.theme]);

  // Gentle scheduled notification check (every 15s with minute deduplication)
  useEffect(() => {
    if (!state.profile.notificationsEnabled) return;
    const checkReminders = () => {
      const now = new Date();
      const dateStr = toDateKey(now);
      const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(
        now.getMinutes()
      ).padStart(2, '0')}`;
      const day = now.getDay();

      if (
        state.bibleSettings.reminderEnabled &&
        state.bibleSettings.activeDays.includes(day) &&
        (hhmm === state.bibleSettings.morningTime ||
          hhmm === state.bibleSettings.eveningTime)
      ) {
        const key = `bible-${dateStr}-${hhmm}`;
        if (!firedRemindersRef.current.has(key)) {
          firedRemindersRef.current.add(key);
          sendGentleNotification(
            'Momento com a Palavra',
            'Reserve alguns minutos de paz para a sua leitura bíblica de hoje.'
          );
        }
      }

      for (const h of state.habits) {
        if (h.reminderEnabled && h.scheduledTime === hhmm) {
          const key = `habit-${h.id}-${dateStr}-${hhmm}`;
          if (!firedRemindersRef.current.has(key)) {
            firedRemindersRef.current.add(key);
            sendGentleNotification('Lembrete gentil · Renovar', `Hora do seu hábito: ${h.name}`);
          }
        }
      }
    };

    checkReminders();
    const intervalId = setInterval(checkReminders, 15000);
    return () => clearInterval(intervalId);
  }, [state.profile.notificationsEnabled, state.bibleSettings, state.habits]);

  if (isHydrating) {
    return (
      <div className="min-h-screen bg-[#F7F8FA] dark:bg-[#0B111E] flex flex-col items-center justify-center p-6 text-center">
        <div className="text-2xl font-bold tracking-tight text-[#0F2544] dark:text-white">
          Renovar
        </div>
        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
          A carregar os seus dados locais...
        </p>
      </div>
    );
  }

  if (state.profile.pinEnabled && !unlocked) {
    return (
      <PinLockScreen
        expectedPin={state.profile.pinCode}
        biometricHintEnabled={state.profile.biometricHintEnabled}
        onUnlock={() => setUnlocked(true)}
      />
    );
  }

  if (!state.profile.onboardingCompleted) {
    return (
      <OnboardingFlow
        onComplete={({ name, addictions, planId, morningTime, eveningTime, habits }) => {
          setState((prev) => ({
            ...prev,
            profile: {
              ...prev.profile,
              name,
              onboardingCompleted: true,
            },
            addictions,
            bibleSettings: {
              ...prev.bibleSettings,
              planId,
              morningTime,
              eveningTime,
            },
            habits,
          }));
          launchConfetti();
        }}
      />
    );
  }

  const todayKey = toDateKey();

  const handleCheckCleanToday = (addictionId: string) => {
    const currentDayKey = toDateKey();
    setState((prev) => {
      let celebrated = false;
      const nextAddictions = prev.addictions.map((a) => {
        if (a.id !== addictionId) return a;
        if (a.checkIns[currentDayKey]?.status === 'clean') return a;

        const elapsedDays = getAddictionElapsed(a).days;
        const nextBest = Math.max(a.bestStreakDays, elapsedDays);
        if (
          ADDICTION_MILESTONES.some((m) => m.days === elapsedDays) ||
          elapsedDays === a.goalDays ||
          elapsedDays === 0
        ) {
          celebrated = true;
        }

        return {
          ...a,
          bestStreakDays: nextBest,
          checkIns: {
            ...a.checkIns,
            [currentDayKey]: {
              ...(a.checkIns[currentDayKey] || {}),
              status: 'clean' as const,
              timestamp: new Date().toISOString(),
            },
          },
        };
      });

      if (celebrated) launchConfetti();
      return { ...prev, addictions: nextAddictions };
    });
  };

  const handleLogRelapse = (
    addictionId: string,
    payload: { trigger: string; timeOfDay: string; note: string }
  ) => {
    const nowIso = new Date().toISOString();
    const currentDayKey = toDateKey();
    setState((prev) => ({
      ...prev,
      addictions: prev.addictions.map((a) => {
        if (a.id !== addictionId) return a;
        const currentDays = getAddictionElapsed(a).days;
        return {
          ...a,
          bestStreakDays: Math.max(a.bestStreakDays, currentDays),
          startDate: nowIso,
          checkIns: {
            ...a.checkIns,
            [currentDayKey]: {
              status: 'relapse',
              trigger: payload.trigger,
              timeOfDay: payload.timeOfDay,
              note: payload.note,
              timestamp: nowIso,
            },
          },
        };
      }),
    }));
  };

  const handleSaveDayNote = (addictionId: string, dateKey: string, note: string) => {
    setState((prev) => ({
      ...prev,
      addictions: prev.addictions.map((a) => {
        if (a.id !== addictionId) return a;
        const existing = a.checkIns[dateKey];
        return {
          ...a,
          checkIns: {
            ...a.checkIns,
            [dateKey]: {
              status: existing?.status || 'clean',
              trigger: existing?.trigger,
              timeOfDay: existing?.timeOfDay,
              note,
              timestamp: existing?.timestamp || new Date().toISOString(),
            },
          },
        };
      }),
    }));
  };

  const handleAddReason = (addictionId: string, reason: string) => {
    setState((prev) => ({
      ...prev,
      addictions: prev.addictions.map((a) =>
        a.id === addictionId
          ? { ...a, reasonsToQuit: [reason, ...a.reasonsToQuit] }
          : a
      ),
    }));
  };

  const handleAddBibleEntry = (entry: BibleEntry) => {
    setState((prev) => {
      const nextEntries = [entry, ...prev.bibleEntries];
      const streak = getBibleStreak(nextEntries);
      if (BIBLE_MILESTONES.some((m) => m.days === streak) || nextEntries.length === 1) {
        launchConfetti();
      }
      return { ...prev, bibleEntries: nextEntries };
    });
  };

  const handleToggleHabitDate = (habitId: string, dateKey: string) => {
    setState((prev) => {
      const nextHabits = prev.habits.map((h) => {
        if (h.id !== habitId) return h;
        const nextDone = !h.completions[dateKey];
        return {
          ...h,
          completions: {
            ...h.completions,
            [dateKey]: nextDone,
          },
        };
      });
      return { ...prev, habits: nextHabits };
    });
  };

  return (
    <div className="min-h-screen bg-[#F7F8FA] dark:bg-[#0B111E] text-[#111827] dark:text-[#F1F5F9] flex flex-col">
      {/* Desktop Top Bar (3-zone contract) */}
      <header className="hidden lg:flex sticky top-0 z-30 bg-white/90 dark:bg-[#131C2E]/90 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800">
        <div className="w-full max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className="text-xl font-bold tracking-tight text-[#0F2544] dark:text-white whitespace-nowrap shrink-0"
          >
            Renovar
          </button>

          <nav className="flex items-center gap-6 text-sm font-medium" aria-label="Navegação principal">
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'border-[#C9963B] text-[#0F2544] dark:text-white font-semibold'
                      : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-[#0F2544] dark:hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton variant="compact" />
            <button
              type="button"
              onClick={() => setSosOpen(true)}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-[#0F2544] dark:bg-[#C9963B] text-white dark:text-[#0B111E] text-xs font-semibold flex items-center gap-2 whitespace-nowrap shrink-0 hover:opacity-95"
            >
              <LifeBuoy className="w-4 h-4" />
              Apoio SOS
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Top Header (compact, stays within 15% sticky budget) */}
      <header className="lg:hidden sticky top-0 z-30 h-12 bg-white/90 dark:bg-[#131C2E]/90 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 px-4 flex items-center justify-between">
        <span className="text-lg font-bold tracking-tight text-[#0F2544] dark:text-white">
          Renovar
        </span>
        <div className="flex items-center gap-1.5">
          <PWAInstallButton variant="compact" />
          <button
            type="button"
            onClick={() =>
              setState((prev) => ({
                ...prev,
                profile: {
                  ...prev.profile,
                  theme: prev.profile.theme === 'light' ? 'dark' : 'light',
                },
              }))
            }
            aria-label="Alternar tema"
            className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-slate-600 dark:text-slate-300"
          >
            {state.profile.theme === 'light' ? (
              <Moon className="w-4 h-4" />
            ) : (
              <Sun className="w-4 h-4" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setSosOpen(true)}
            className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#C9963B] text-[#0B111E] text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap"
          >
            <LifeBuoy className="w-3.5 h-3.5" />
            SOS
          </button>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-5 pb-24 lg:pb-12">
        {activeTab === 'home' && (
          <HomeView
            state={state}
            onNavigate={setActiveTab}
            onOpenSos={() => setSosOpen(true)}
            onToggleHabitToday={(habitId) => handleToggleHabitDate(habitId, todayKey)}
            onCheckCleanToday={handleCheckCleanToday}
          />
        )}

        {activeTab === 'addictions' && (
          <AddictionsView
            addictions={state.addictions}
            trustedContactName={state.profile.trustedContactName}
            trustedContactPhone={state.profile.trustedContactPhone}
            trustedContactMessage={state.profile.trustedContactMessage}
            onAddAddiction={(item) =>
              setState((prev) => ({ ...prev, addictions: [...prev.addictions, item] }))
            }
            onDeleteAddiction={(id) =>
              setState((prev) => ({
                ...prev,
                addictions: prev.addictions.filter((a) => a.id !== id),
              }))
            }
            onCheckCleanToday={handleCheckCleanToday}
            onLogRelapse={handleLogRelapse}
            onSaveDayNote={handleSaveDayNote}
            onOpenSos={() => setSosOpen(true)}
          />
        )}

        {activeTab === 'bible' && (
          <BibleView
            settings={state.bibleSettings}
            entries={state.bibleEntries}
            prayers={state.prayers}
            onUpdateSettings={(next) =>
              setState((prev) => ({ ...prev, bibleSettings: next }))
            }
            onAddEntry={handleAddBibleEntry}
            onDeleteEntry={(id) =>
              setState((prev) => ({
                ...prev,
                bibleEntries: prev.bibleEntries.filter((e) => e.id !== id),
              }))
            }
            onAddPrayer={(prayer: PrayerRequest) =>
              setState((prev) => ({ ...prev, prayers: [prayer, ...prev.prayers] }))
            }
            onTogglePrayerAnswered={(id) =>
              setState((prev) => ({
                ...prev,
                prayers: prev.prayers.map((p) =>
                  p.id === id
                    ? {
                        ...p,
                        answered: !p.answered,
                        answeredAt: !p.answered ? new Date().toISOString() : undefined,
                      }
                    : p
                ),
              }))
            }
            onDeletePrayer={(id) =>
              setState((prev) => ({
                ...prev,
                prayers: prev.prayers.filter((p) => p.id !== id),
              }))
            }
          />
        )}

        {activeTab === 'habits' && (
          <HabitsView
            habits={state.habits}
            dailyMoods={state.dailyMoods}
            onAddHabit={(habit: Habit) =>
              setState((prev) => ({ ...prev, habits: [...prev.habits, habit] }))
            }
            onDeleteHabit={(id) =>
              setState((prev) => ({
                ...prev,
                habits: prev.habits.filter((h) => h.id !== id),
              }))
            }
            onToggleHabitDate={handleToggleHabitDate}
            onSaveDailyMood={(mood) =>
              setState((prev) => ({
                ...prev,
                dailyMoods: { ...prev.dailyMoods, [mood.date]: mood },
              }))
            }
          />
        )}

        {activeTab === 'profile' && (
          <ProfileView
            state={state}
            persistenceInfo={persistenceInfo}
            onRequestPersistStorage={async () => {
              const info = await requestPersistentStorage();
              setPersistenceInfo(info);
            }}
            onUpdateProfile={(patch) =>
              setState((prev) => ({
                ...prev,
                profile: { ...prev.profile, ...patch },
              }))
            }
            onImportState={(nextState) => setState(nextState)}
            onResetApp={() => {
              setState(getDefaultState());
              setUnlocked(true);
              setActiveTab('home');
            }}
          />
        )}
      </main>

      {/* Mobile Bottom 5-Tab Navigation Bar */}
      <nav
        aria-label="Barra inferior"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#131C2E]/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 pb-safe"
      >
        <div className="grid grid-cols-5 h-16 items-center">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`min-h-[48px] flex flex-col items-center justify-center gap-1 transition-colors ${
                  active
                    ? 'text-[#0F2544] dark:text-[#D4A853]'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-medium tracking-tight leading-none">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Offline mode subtle banner */}
      <OfflineIndicator />

      {/* Full-Screen Calm SOS Modal */}
      <SosModal
        isOpen={sosOpen}
        onClose={() => setSosOpen(false)}
        addictions={state.addictions}
        trustedContactName={state.profile.trustedContactName}
        trustedContactPhone={state.profile.trustedContactPhone}
        trustedContactMessage={state.profile.trustedContactMessage}
        onAddReason={handleAddReason}
      />
    </div>
  );
}
