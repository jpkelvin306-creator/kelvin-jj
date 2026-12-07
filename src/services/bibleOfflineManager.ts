import {
  type BibleBookmarkRecord,
  db,
  type OfflineBibleBookRecord,
} from '../db/renovarDb';
import { requestPersistentStorage } from '../utils/storage';

interface RawBibleBook {
  abbrev: string;
  name: string;
  chapters: string[][];
}

export interface OfflineBibleBookMeta {
  index: number;
  abbrev: string;
  name: string;
  testament: 'AT' | 'NT';
  chapterCount: number;
}

export interface OfflineChapterResult {
  bookIndex: number;
  bookName: string;
  abbrev: string;
  testament: 'AT' | 'NT';
  chapterNumber: number; // 1-indexed
  totalChapters: number;
  verses: string[];
}

export interface OfflineBibleSearchHit {
  bookIndex: number;
  bookName: string;
  chapter: number;
  verse: number;
  text: string;
}

export interface OfflineBibleStatus {
  ready: boolean;
  booksCount: number;
  totalChapters: number;
  persisted: boolean;
}

const TOTAL_BOOKS = 66;
let inFlightSync: Promise<OfflineBibleStatus> | null = null;

function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export async function getOfflineBibleStatus(): Promise<OfflineBibleStatus> {
  try {
    const books = await db.bibleBooks.toArray();
    const totalChapters = books.reduce((sum, b) => sum + b.chapterCount, 0);
    const persistInfo =
      typeof navigator !== 'undefined' &&
      'storage' in navigator &&
      typeof navigator.storage.persisted === 'function'
        ? await navigator.storage.persisted().catch(() => false)
        : false;

    return {
      ready: books.length === TOTAL_BOOKS,
      booksCount: books.length,
      totalChapters,
      persisted: persistInfo,
    };
  } catch {
    return { ready: false, booksCount: 0, totalChapters: 0, persisted: false };
  }
}

/**
 * Garante que todos os 66 livros da Bíblia em português (Almeida) estão guardados
 * no IndexedDB do dispositivo para leitura e pesquisa 100% offline.
 */
export async function ensureOfflineBibleLoaded(
  forceReload = false
): Promise<OfflineBibleStatus> {
  if (!forceReload) {
    const existingCount = await db.bibleBooks.count();
    if (existingCount === TOTAL_BOOKS) {
      return getOfflineBibleStatus();
    }
  }

  if (inFlightSync && !forceReload) {
    return inFlightSync;
  }

  inFlightSync = (async () => {
    const baseUrl = import.meta.env.BASE_URL || '/';
    const normalizedBase = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
    const response = await fetch(`${normalizedBase}data/biblia-pt.json`, {
      cache: 'force-cache',
    });

    if (!response.ok) {
      throw new Error(`Falha ao carregar Bíblia local (${response.status})`);
    }

    const rawText = (await response.text()).replace(/^\uFEFF/, '');
    const parsed = JSON.parse(rawText) as RawBibleBook[];

    if (!Array.isArray(parsed) || parsed.length === 0) {
      throw new Error('Formato inválido no ficheiro da Bíblia offline.');
    }

    const records: OfflineBibleBookRecord[] = parsed.map((book, index) => ({
      index,
      abbrev: book.abbrev,
      name: book.name,
      testament: index < 39 ? 'AT' : 'NT',
      chapterCount: Array.isArray(book.chapters) ? book.chapters.length : 0,
      chapters: Array.isArray(book.chapters) ? book.chapters : [],
    }));

    await db.transaction('rw', db.bibleBooks, async () => {
      await db.bibleBooks.clear();
      await db.bibleBooks.bulkPut(records);
    });

    // Solicita armazenamento persistente para proteger a Bíblia guardada no aparelho
    await requestPersistentStorage();
    return getOfflineBibleStatus();
  })();

  try {
    return await inFlightSync;
  } finally {
    inFlightSync = null;
  }
}

export async function getOfflineBibleBooksMeta(): Promise<OfflineBibleBookMeta[]> {
  const books = await db.bibleBooks.orderBy('index').toArray();
  return books.map((b) => ({
    index: b.index,
    abbrev: b.abbrev,
    name: b.name,
    testament: b.testament,
    chapterCount: b.chapterCount,
  }));
}

export async function getOfflineChapter(
  bookIndex: number,
  chapterNumber: number
): Promise<OfflineChapterResult | null> {
  const book = await db.bibleBooks.get(bookIndex);
  if (!book || book.chapters.length === 0) return null;

  const safeChapter = Math.min(Math.max(1, chapterNumber), book.chapters.length);
  const verses = book.chapters[safeChapter - 1] || [];

  return {
    bookIndex: book.index,
    bookName: book.name,
    abbrev: book.abbrev,
    testament: book.testament,
    chapterNumber: safeChapter,
    totalChapters: book.chapters.length,
    verses,
  };
}

export async function findBookIndexByName(name: string): Promise<number> {
  const target = normalizeText(name);
  const aliasMap: Record<string, string> = {
    canticos: 'cantares',
  };
  const mappedTarget = aliasMap[target] || target;

  const books = await db.bibleBooks.orderBy('index').toArray();
  const match = books.find((b) => normalizeText(b.name) === mappedTarget);
  return match ? match.index : 18; // Salmos por omissão
}

export async function searchOfflineBible(
  query: string,
  limit = 40
): Promise<OfflineBibleSearchHit[]> {
  const clean = normalizeText(query);
  if (clean.length < 3) return [];

  const books = await db.bibleBooks.orderBy('index').toArray();
  const hits: OfflineBibleSearchHit[] = [];

  for (const book of books) {
    for (let chIdx = 0; chIdx < book.chapters.length; chIdx += 1) {
      const verses = book.chapters[chIdx];
      for (let vIdx = 0; vIdx < verses.length; vIdx += 1) {
        const text = verses[vIdx];
        if (normalizeText(text).includes(clean)) {
          hits.push({
            bookIndex: book.index,
            bookName: book.name,
            chapter: chIdx + 1,
            verse: vIdx + 1,
            text,
          });
          if (hits.length >= limit) {
            return hits;
          }
        }
      }
    }
  }

  return hits;
}

export async function getLastReadBiblePosition(): Promise<{
  bookIndex: number;
  chapter: number;
}> {
  try {
    const row = await db.meta.get('bibleLastRead');
    if (
      row &&
      row.value &&
      typeof (row.value as { bookIndex?: number }).bookIndex === 'number'
    ) {
      const val = row.value as { bookIndex: number; chapter: number };
      return {
        bookIndex: Math.min(Math.max(0, val.bookIndex), TOTAL_BOOKS - 1),
        chapter: Math.max(1, val.chapter || 1),
      };
    }
  } catch {
    // fallback below
  }
  return { bookIndex: 18, chapter: 23 }; // Salmos 23 por omissão
}

export async function saveLastReadBiblePosition(
  bookIndex: number,
  chapter: number
): Promise<void> {
  try {
    await db.meta.put({
      key: 'bibleLastRead',
      value: { bookIndex, chapter },
    });
  } catch {
    // Ignore cleanly
  }
}

export async function getVerseBookmarks(): Promise<BibleBookmarkRecord[]> {
  try {
    const list = await db.bibleBookmarks.toArray();
    return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch {
    return [];
  }
}

export async function toggleVerseBookmark(payload: {
  bookIndex: number;
  bookName: string;
  chapter: number;
  verse: number;
  text: string;
}): Promise<BibleBookmarkRecord[]> {
  const id = `${payload.bookIndex}-${payload.chapter}-${payload.verse}`;
  const existing = await db.bibleBookmarks.get(id);
  if (existing) {
    await db.bibleBookmarks.delete(id);
  } else {
    await db.bibleBookmarks.put({
      id,
      bookIndex: payload.bookIndex,
      bookName: payload.bookName,
      chapter: payload.chapter,
      verse: payload.verse,
      text: payload.text,
      createdAt: new Date().toISOString(),
    });
  }
  return getVerseBookmarks();
}
