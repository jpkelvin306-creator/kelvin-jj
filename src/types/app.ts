export type TabId = 'home' | 'addictions' | 'bible' | 'habits' | 'profile';

export type ThemeMode = 'light' | 'dark';
export type LanguageVariant = 'pt-PT' | 'pt-BR';

export interface AddictionCheckIn {
  status: 'clean' | 'relapse';
  note?: string;
  trigger?: string;
  timeOfDay?: string;
  timestamp: string;
}

export interface Addiction {
  id: string;
  name: string;
  category: string;
  icon: string;
  color: string;
  startDate: string; // ISO string marking current clean streak start
  createdAt: string; // ISO string when addiction tracking began
  bestStreakDays: number;
  goalDays: number; // 7, 30, 90, 180, 365
  dailyCost: number; // Optional money saved per day
  dailyMinutesSaved: number; // Optional minutes saved per day
  reasonsToQuit: string[];
  checkIns: Record<string, AddictionCheckIn>; // YYYY-MM-DD -> check-in
}

export type BiblePlanId = 'one_year' | 'nt_90' | 'psalms_proverbs' | 'free';

export interface BibleSettings {
  planId: BiblePlanId;
  morningTime: string; // HH:mm
  eveningTime: string; // HH:mm
  activeDays: number[]; // 0 (Dom) .. 6 (Sáb)
  reminderEnabled: boolean;
}

export interface BibleEntry {
  id: string;
  date: string; // YYYY-MM-DD
  book: string;
  chapter: string;
  verses: string;
  summary: string;
  godSpoke: string;
  application: string;
  favoriteVerse: string;
  createdAt: string;
}

export interface PrayerRequest {
  id: string;
  title: string;
  details: string;
  createdAt: string;
  answered: boolean;
  answeredAt?: string;
}

export type HabitFrequency = 'daily' | 'specific_days' | 'weekly_target';

export interface Habit {
  id: string;
  name: string;
  icon: string;
  color: string;
  frequency: HabitFrequency;
  specificDays: number[]; // 0..6
  weeklyTarget: number; // 1..7
  scheduledTime: string;
  reminderEnabled: boolean;
  isFocusHabit: boolean;
  focusMinutes: number;
  completions: Record<string, boolean>; // YYYY-MM-DD -> true
  createdAt: string;
}

export interface DailyMood {
  date: string; // YYYY-MM-DD
  rating: 1 | 2 | 3 | 4 | 5;
  note: string;
}

export interface UserProfile {
  name: string;
  onboardingCompleted: boolean;
  theme: ThemeMode;
  language: LanguageVariant;
  notificationsEnabled: boolean;
  pinEnabled: boolean;
  pinCode: string;
  biometricHintEnabled: boolean;
  trustedContactName: string;
  trustedContactPhone: string;
  trustedContactMessage: string;
  bonusPoints: number;
}

export interface AppState {
  profile: UserProfile;
  addictions: Addiction[];
  bibleSettings: BibleSettings;
  bibleEntries: BibleEntry[];
  prayers: PrayerRequest[];
  habits: Habit[];
  dailyMoods: Record<string, DailyMood>;
}
