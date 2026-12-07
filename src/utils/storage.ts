import { readAllFromDb, writeAllToDb } from '../db/renovarDb';
import { AppState, LanguageVariant, ThemeMode } from '../types/app';

const LEGACY_STORAGE_KEY = 'renovar_app_state_v1';
const LIGHT_PREFS_KEY = 'renovar_prefs_v1';

export interface LightPreferences {
  theme: ThemeMode;
  language: LanguageVariant;
}

export interface StoragePersistenceInfo {
  supported: boolean;
  persisted: boolean;
}

export function getDefaultState(): AppState {
  const prefs = loadLightPreferences();
  return {
    profile: {
      name: '',
      onboardingCompleted: false,
      theme: prefs?.theme ?? 'light',
      language: prefs?.language ?? 'pt-PT',
      notificationsEnabled: false,
      pinEnabled: false,
      pinCode: '',
      biometricHintEnabled: false,
      trustedContactName: '',
      trustedContactPhone: '',
      trustedContactMessage:
        'Olá, estou a passar por um momento difícil agora e precisava de conversar um pouco.',
      bonusPoints: 0,
    },
    addictions: [],
    bibleSettings: {
      planId: 'psalms_proverbs',
      morningTime: '06:30',
      eveningTime: '21:00',
      activeDays: [0, 1, 2, 3, 4, 5, 6],
      reminderEnabled: true,
    },
    bibleEntries: [],
    prayers: [],
    habits: [],
    dailyMoods: {},
  };
}

export function normalizeAppState(parsed: Partial<AppState>): AppState {
  const defaults = getDefaultState();
  return {
    profile: { ...defaults.profile, ...(parsed.profile || {}) },
    addictions: Array.isArray(parsed.addictions) ? parsed.addictions : [],
    bibleSettings: { ...defaults.bibleSettings, ...(parsed.bibleSettings || {}) },
    bibleEntries: Array.isArray(parsed.bibleEntries) ? parsed.bibleEntries : [],
    prayers: Array.isArray(parsed.prayers) ? parsed.prayers : [],
    habits: Array.isArray(parsed.habits) ? parsed.habits : [],
    dailyMoods:
      parsed.dailyMoods && typeof parsed.dailyMoods === 'object' ? parsed.dailyMoods : {},
  };
}

export function loadLightPreferences(): LightPreferences | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(LIGHT_PREFS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LightPreferences>;
    return {
      theme: parsed.theme === 'dark' ? 'dark' : 'light',
      language: parsed.language === 'pt-BR' ? 'pt-BR' : 'pt-PT',
    };
  } catch {
    return null;
  }
}

export function saveLightPreferences(prefs: LightPreferences): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(LIGHT_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota issues cleanly
  }
}

export async function requestPersistentStorage(): Promise<StoragePersistenceInfo> {
  if (
    typeof navigator === 'undefined' ||
    !('storage' in navigator) ||
    typeof navigator.storage.persisted !== 'function'
  ) {
    return { supported: false, persisted: false };
  }

  try {
    const already = await navigator.storage.persisted();
    if (already) {
      return { supported: true, persisted: true };
    }
    if (typeof navigator.storage.persist === 'function') {
      const granted = await navigator.storage.persist();
      return { supported: true, persisted: granted };
    }
    return { supported: true, persisted: false };
  } catch {
    return { supported: false, persisted: false };
  }
}

export async function loadAppState(): Promise<AppState> {
  try {
    const fromDb = await readAllFromDb();
    if (fromDb) {
      const normalized = normalizeAppState(fromDb);
      saveLightPreferences({
        theme: normalized.profile.theme,
        language: normalized.profile.language,
      });
      return normalized;
    }

    // One-time seamless migration from legacy localStorage state
    if (typeof window !== 'undefined') {
      const legacyRaw = localStorage.getItem(LEGACY_STORAGE_KEY);
      if (legacyRaw) {
        const parsed = JSON.parse(legacyRaw) as Partial<AppState>;
        const migrated = normalizeAppState(parsed);
        await writeAllToDb(migrated);
        saveLightPreferences({
          theme: migrated.profile.theme,
          language: migrated.profile.language,
        });
        localStorage.removeItem(LEGACY_STORAGE_KEY);
        return migrated;
      }
    }

    return getDefaultState();
  } catch {
    // Fallback to legacy storage if IndexedDB is blocked in private mode
    try {
      if (typeof window !== 'undefined') {
        const raw = localStorage.getItem(LEGACY_STORAGE_KEY);
        if (raw) {
          return normalizeAppState(JSON.parse(raw) as Partial<AppState>);
        }
      }
    } catch {
      // Ignore parse failures
    }
    return getDefaultState();
  }
}

export async function saveAppState(state: AppState): Promise<void> {
  saveLightPreferences({
    theme: state.profile.theme,
    language: state.profile.language,
  });

  try {
    await writeAllToDb(state);
  } catch {
    // Fallback only if IndexedDB fails in restricted environments
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem(LEGACY_STORAGE_KEY, JSON.stringify(state));
      }
    } catch {
      // Ignore storage quota issues cleanly
    }
  }
}

export function exportAppData(state: AppState): void {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const now = new Date();
  const dateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
  a.href = url;
  a.download = `renovar-copia-seguranca-${dateStr}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
