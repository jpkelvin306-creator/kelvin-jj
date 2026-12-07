import Dexie, { type Table } from 'dexie';
import type {
  Addiction,
  AppState,
  BibleEntry,
  BibleSettings,
  DailyMood,
  Habit,
  PrayerRequest,
  UserProfile,
} from '../types/app';

interface MetaRecord {
  key: 'profile' | 'bibleSettings' | 'bibleLastRead';
  value: UserProfile | BibleSettings | { bookIndex: number; chapter: number };
}

export interface OfflineBibleBookRecord {
  index: number; // 0..65
  abbrev: string;
  name: string;
  testament: 'AT' | 'NT';
  chapterCount: number;
  chapters: string[][];
}

export interface BibleBookmarkRecord {
  id: string; // `${bookIndex}-${chapter}-${verse}`
  bookIndex: number;
  bookName: string;
  chapter: number;
  verse: number;
  text: string;
  createdAt: string;
}

class RenovarDatabase extends Dexie {
  meta!: Table<MetaRecord, string>;
  addictions!: Table<Addiction, string>;
  bibleEntries!: Table<BibleEntry, string>;
  prayers!: Table<PrayerRequest, string>;
  habits!: Table<Habit, string>;
  dailyMoods!: Table<DailyMood, string>;
  bibleBooks!: Table<OfflineBibleBookRecord, number>;
  bibleBookmarks!: Table<BibleBookmarkRecord, string>;

  constructor() {
    super('RenovarLocalDB');

    this.version(1).stores({
      meta: 'key',
      addictions: 'id, createdAt',
      bibleEntries: 'id, date, createdAt',
      prayers: 'id, answered, createdAt',
      habits: 'id, createdAt',
      dailyMoods: 'date',
    });

    // Version 2: Adds full offline Bible books + saved favorite verses in IndexedDB
    this.version(2).stores({
      meta: 'key',
      addictions: 'id, createdAt',
      bibleEntries: 'id, date, createdAt',
      prayers: 'id, answered, createdAt',
      habits: 'id, createdAt',
      dailyMoods: 'date',
      bibleBooks: 'index, abbrev, name, testament',
      bibleBookmarks: 'id, bookIndex, createdAt',
    });
  }
}

export const db = new RenovarDatabase();

export async function readAllFromDb(): Promise<Partial<AppState> | null> {
  const [profileRow, bibleSettingsRow, addictions, bibleEntries, prayers, habits, moodRows] =
    await Promise.all([
      db.meta.get('profile'),
      db.meta.get('bibleSettings'),
      db.addictions.toArray(),
      db.bibleEntries.toArray(),
      db.prayers.toArray(),
      db.habits.toArray(),
      db.dailyMoods.toArray(),
    ]);

  const hasAnyData =
    Boolean(profileRow) ||
    Boolean(bibleSettingsRow) ||
    addictions.length > 0 ||
    bibleEntries.length > 0 ||
    prayers.length > 0 ||
    habits.length > 0 ||
    moodRows.length > 0;

  if (!hasAnyData) {
    return null;
  }

  const dailyMoods: Record<string, DailyMood> = {};
  for (const m of moodRows) {
    dailyMoods[m.date] = m;
  }

  bibleEntries.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  prayers.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  addictions.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  habits.sort((a, b) => a.createdAt.localeCompare(b.createdAt));

  return {
    profile: profileRow?.value as UserProfile | undefined,
    bibleSettings: bibleSettingsRow?.value as BibleSettings | undefined,
    addictions,
    bibleEntries,
    prayers,
    habits,
    dailyMoods,
  };
}

export async function writeAllToDb(state: AppState): Promise<void> {
  await db.transaction(
    'rw',
    [db.meta, db.addictions, db.bibleEntries, db.prayers, db.habits, db.dailyMoods],
    async () => {
      await db.meta.bulkPut([
        { key: 'profile', value: state.profile },
        { key: 'bibleSettings', value: state.bibleSettings },
      ]);

      await db.addictions.clear();
      if (state.addictions.length > 0) {
        await db.addictions.bulkPut(state.addictions);
      }

      await db.bibleEntries.clear();
      if (state.bibleEntries.length > 0) {
        await db.bibleEntries.bulkPut(state.bibleEntries);
      }

      await db.prayers.clear();
      if (state.prayers.length > 0) {
        await db.prayers.bulkPut(state.prayers);
      }

      await db.habits.clear();
      if (state.habits.length > 0) {
        await db.habits.bulkPut(state.habits);
      }

      await db.dailyMoods.clear();
      const moods = Object.values(state.dailyMoods);
      if (moods.length > 0) {
        await db.dailyMoods.bulkPut(moods);
      }
    }
  );
}
