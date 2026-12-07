import { Addiction, AppState, Habit } from '../types/app';
import { ADDICTION_MILESTONES, BIBLE_MILESTONES, LEVELS } from '../data/ptContent';

export function toDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDays(date: Date, delta: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + delta);
  return next;
}

export function getGreeting(name: string): string {
  const hour = new Date().getHours();
  const prefix =
    hour < 12 ? 'Bom dia' : hour < 19 ? 'Boa tarde' : 'Boa noite';
  return name.trim() ? `${prefix}, ${name.trim()}` : prefix;
}

export function getAddictionElapsed(addiction: Addiction, nowMs: number = Date.now()) {
  const startMs = new Date(addiction.startDate).getTime();
  const diffMs = Math.max(0, nowMs - startMs);
  const totalMinutes = Math.floor(diffMs / 60000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;
  return { days, hours, minutes, totalMinutes };
}

export function isHabitScheduledForDate(habit: Habit, date: Date): boolean {
  if (habit.frequency === 'daily' || habit.frequency === 'weekly_target') return true;
  return habit.specificDays.includes(date.getDay());
}

export function getHabitStreak(habit: Habit): number {
  let streak = 0;
  const today = new Date();
  const todayKey = toDateKey(today);
  // Start from today if completed, otherwise check yesterday backwards
  let offset = habit.completions[todayKey] ? 0 : 1;

  for (let i = 0; i < 365; i += 1) {
    const d = addDays(today, -(i + offset));
    const key = toDateKey(d);
    if (!isHabitScheduledForDate(habit, d)) {
      continue;
    }
    if (habit.completions[key]) {
      streak += 1;
    } else {
      break;
    }
  }
  return streak;
}

export function getHabitCompletionRate(habit: Habit, daysWindow: number): number {
  const today = new Date();
  let scheduled = 0;
  let completed = 0;
  for (let i = 0; i < daysWindow; i += 1) {
    const d = addDays(today, -i);
    const key = toDateKey(d);
    if (habit.completions[key]) {
      completed += 1;
    }
    if (isHabitScheduledForDate(habit, d)) {
      scheduled += 1;
    }
  }
  if (habit.frequency === 'weekly_target') {
    const target = Math.max(1, Math.round((daysWindow / 7) * habit.weeklyTarget));
    return Math.min(100, Math.round((completed / target) * 100));
  }
  if (scheduled === 0) return 0;
  return Math.round((completed / scheduled) * 100);
}

export function getBibleStreak(entries: AppState['bibleEntries']): number {
  const uniqueDates = new Set(entries.map((e) => e.date));
  const today = new Date();
  const todayKey = toDateKey(today);
  let offset = uniqueDates.has(todayKey) ? 0 : 1;
  let streak = 0;
  for (let i = 0; i < 3650; i += 1) {
    const key = toDateKey(addDays(today, -(i + offset)));
    if (uniqueDates.has(key)) {
      streak += 1;
    } else {
      break;
    }
  }
  return streak;
}

export function getTodaySummary(state: AppState) {
  const today = new Date();
  const todayKey = toDateKey(today);

  const scheduledHabits = state.habits.filter((h) => isHabitScheduledForDate(h, today));
  const completedHabits = scheduledHabits.filter((h) => Boolean(h.completions[todayKey]));

  const bibleReadToday = state.bibleEntries.some((e) => e.date === todayKey);

  const addictionsCheckedCleanToday = state.addictions.filter(
    (a) => a.checkIns[todayKey]?.status === 'clean'
  ).length;

  const totalTasks =
    scheduledHabits.length +
    1 + // Bible reading
    state.addictions.length;

  const doneTasks =
    completedHabits.length +
    (bibleReadToday ? 1 : 0) +
    addictionsCheckedCleanToday;

  const progressPercent = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;

  return {
    todayKey,
    scheduledHabits,
    completedHabits,
    bibleReadToday,
    addictionsCheckedCleanToday,
    totalTasks,
    doneTasks,
    progressPercent,
  };
}

export function calculatePointsAndLevel(state: AppState) {
  let cleanCheckIns = 0;
  for (const a of state.addictions) {
    cleanCheckIns += Object.values(a.checkIns).filter((c) => c.status === 'clean').length;
    cleanCheckIns += Math.max(0, getAddictionElapsed(a).days);
  }

  let habitCompletions = 0;
  for (const h of state.habits) {
    habitCompletions += Object.values(h.completions).filter(Boolean).length;
  }

  const bibleCount = state.bibleEntries.length;
  const answeredPrayers = state.prayers.filter((p) => p.answered).length;

  const points =
    cleanCheckIns * 15 +
    habitCompletions * 10 +
    bibleCount * 20 +
    answeredPrayers * 15 +
    state.profile.bonusPoints;

  let currentLevel = LEVELS[0];
  let nextLevel = LEVELS[1] || null;
  for (let i = 0; i < LEVELS.length; i += 1) {
    if (points >= LEVELS[i].minPoints) {
      currentLevel = LEVELS[i];
      nextLevel = LEVELS[i + 1] || null;
    }
  }

  const levelProgress = nextLevel
    ? Math.min(
        100,
        Math.round(
          ((points - currentLevel.minPoints) / (nextLevel.minPoints - currentLevel.minPoints)) *
            100
        )
      )
    : 100;

  // Compute earned medals
  const maxAddictionDays = state.addictions.reduce((max, a) => {
    const currentDays = getAddictionElapsed(a).days;
    return Math.max(max, currentDays, a.bestStreakDays);
  }, 0);

  const unlockedAddictionMedals = ADDICTION_MILESTONES.filter(
    (m) => maxAddictionDays >= m.days
  );

  const bibleStreak = getBibleStreak(state.bibleEntries);
  const unlockedBibleMedals = BIBLE_MILESTONES.filter((m) => bibleStreak >= m.days);

  return {
    points,
    currentLevel,
    nextLevel,
    levelProgress,
    maxAddictionDays,
    bibleStreak,
    unlockedAddictionMedals,
    unlockedBibleMedals,
  };
}

export function getWeeklySeries(state: AppState, daysCount: number = 7) {
  const today = new Date();
  const series: {
    dateKey: string;
    label: string;
    cleanRatio: number;
    bibleDone: number;
    habitRatio: number;
  }[] = [];

  const shortWeekdays = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

  for (let i = daysCount - 1; i >= 0; i -= 1) {
    const d = addDays(today, -i);
    const key = toDateKey(d);
    const label = shortWeekdays[d.getDay()];

    const addictionsCount = state.addictions.length;
    const cleanCount = state.addictions.filter((a) => {
      const check = a.checkIns[key];
      if (check) return check.status === 'clean';
      const localStartKey = toDateKey(new Date(a.startDate));
      return localStartKey <= key;
    }).length;

    const scheduledHabits = state.habits.filter((h) => isHabitScheduledForDate(h, d));
    const doneHabits = scheduledHabits.filter((h) => Boolean(h.completions[key])).length;

    const bibleDone = state.bibleEntries.some((e) => e.date === key) ? 100 : 0;

    series.push({
      dateKey: key,
      label,
      cleanRatio: addictionsCount > 0 ? Math.round((cleanCount / addictionsCount) * 100) : 0,
      bibleDone,
      habitRatio:
        scheduledHabits.length > 0 ? Math.round((doneHabits / scheduledHabits.length) * 100) : 0,
    });
  }

  return series;
}

export function generateWeeklyEncouragement(
  cleanAvg: number,
  bibleDays: number,
  habitAvg: number
): string {
  if (cleanAvg >= 85 && bibleDays >= 5 && habitAvg >= 75) {
    return 'Que semana extraordinária! A sua fidelidade nas pequenas escolhas diárias está a construir uma base sólida para o futuro.';
  }
  if (bibleDays >= 3 || habitAvg >= 50) {
    return 'Está a progredir com consistência. Mesmo nos dias mais corridos, continuar presente já é uma grande vitória.';
  }
  return 'Cada recomeço tem valor. Escolha apenas um pequeno passo para amanhã e avance com paz no coração.';
}
