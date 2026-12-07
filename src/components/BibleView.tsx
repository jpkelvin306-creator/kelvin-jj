import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Bookmark,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  HardDrive,
  HeartHandshake,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import {
  BIBLE_BOOKS,
  BIBLE_MILESTONES,
  BIBLE_PLANS,
  WEEKDAYS_SHORT,
} from '../data/ptContent';
import type { BibleBookmarkRecord } from '../db/renovarDb';
import {
  ensureOfflineBibleLoaded,
  findBookIndexByName,
  getLastReadBiblePosition,
  getOfflineBibleBooksMeta,
  getOfflineBibleStatus,
  getOfflineChapter,
  getVerseBookmarks,
  type OfflineBibleBookMeta,
  type OfflineBibleSearchHit,
  type OfflineBibleStatus,
  type OfflineChapterResult,
  saveLastReadBiblePosition,
  searchOfflineBible,
  toggleVerseBookmark,
} from '../services/bibleOfflineManager';
import { BibleEntry, BiblePlanId, BibleSettings, PrayerRequest } from '../types/app';
import { getBibleStreak, toDateKey } from '../utils/stats';

interface BibleViewProps {
  settings: BibleSettings;
  entries: BibleEntry[];
  prayers: PrayerRequest[];
  onUpdateSettings: (next: BibleSettings) => void;
  onAddEntry: (entry: BibleEntry) => void;
  onDeleteEntry: (id: string) => void;
  onAddPrayer: (prayer: PrayerRequest) => void;
  onTogglePrayerAnswered: (id: string) => void;
  onDeletePrayer: (id: string) => void;
}

export const BibleView: React.FC<BibleViewProps> = ({
  settings,
  entries,
  prayers,
  onUpdateSettings,
  onAddEntry,
  onDeleteEntry,
  onAddPrayer,
  onTogglePrayerAnswered,
  onDeletePrayer,
}) => {
  const [subTab, setSubTab] = useState<'reader' | 'today' | 'history' | 'prayers' | 'plan'>(
    'reader'
  );

  // Offline Bible reader state (stored in IndexedDB)
  const [bibleStatus, setBibleStatus] = useState<OfflineBibleStatus>({
    ready: false,
    booksCount: 0,
    totalChapters: 0,
    persisted: false,
  });
  const [bibleLoading, setBibleLoading] = useState(true);
  const [bibleError, setBibleError] = useState('');
  const [booksMeta, setBooksMeta] = useState<OfflineBibleBookMeta[]>([]);
  const [testamentFilter, setTestamentFilter] = useState<'ALL' | 'AT' | 'NT'>('ALL');
  const [selectedBookIdx, setSelectedBookIdx] = useState(18);
  const [selectedChapter, setSelectedChapter] = useState(23);
  const [chapterData, setChapterData] = useState<OfflineChapterResult | null>(null);
  const [selectedVerseNum, setSelectedVerseNum] = useState<number | null>(null);
  const [readerFontSize, setReaderFontSize] = useState<'sm' | 'base' | 'lg'>('base');
  const [bookmarks, setBookmarks] = useState<BibleBookmarkRecord[]>([]);
  const [quickLoggedNotice, setQuickLoggedNotice] = useState('');

  // Offline Bible search state
  const [bibleSearchOpen, setBibleSearchOpen] = useState(false);
  const [bibleSearchQuery, setBibleSearchQuery] = useState('');
  const [bibleSearchHits, setBibleSearchHits] = useState<OfflineBibleSearchHit[]>([]);
  const [bibleSearching, setBibleSearching] = useState(false);

  // Reading journal form state
  const [book, setBook] = useState('Salmos');
  const [chapter, setChapter] = useState('23');
  const [verses, setVerses] = useState('1-6');
  const [summary, setSummary] = useState('');
  const [godSpoke, setGodSpoke] = useState('');
  const [application, setApplication] = useState('');
  const [favoriteVerse, setFavoriteVerse] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);

  // History search
  const [searchQuery, setSearchQuery] = useState('');

  // Prayer form
  const [prayerTitle, setPrayerTitle] = useState('');
  const [prayerDetails, setPrayerDetails] = useState('');
  const [prayerFilter, setPrayerFilter] = useState<'all' | 'active' | 'answered'>('all');

  const todayKey = toDateKey();
  const bibleStreak = getBibleStreak(entries);
  const readToday = entries.some((e) => e.date === todayKey);
  const uniqueBooksRead = useMemo(
    () => new Set(entries.map((e) => e.book)).size,
    [entries]
  );

  const currentPlan = BIBLE_PLANS.find((p) => p.id === settings.planId) || BIBLE_PLANS[0];

  const initializeOfflineBible = async (forceReload = false) => {
    setBibleLoading(true);
    setBibleError('');
    try {
      const status = await ensureOfflineBibleLoaded(forceReload);
      setBibleStatus(status);
      const [meta, lastPos, savedVerses] = await Promise.all([
        getOfflineBibleBooksMeta(),
        getLastReadBiblePosition(),
        getVerseBookmarks(),
      ]);
      setBooksMeta(meta);
      setBookmarks(savedVerses);
      setSelectedBookIdx(lastPos.bookIndex);
      setSelectedChapter(lastPos.chapter);
    } catch {
      const fallbackStatus = await getOfflineBibleStatus();
      setBibleStatus(fallbackStatus);
      setBibleError(
        'Não foi possível descarregar a Bíblia agora. Verifique a ligação na primeira abertura e tente novamente.'
      );
    } finally {
      setBibleLoading(false);
    }
  };

  useEffect(() => {
    void initializeOfflineBible(false);
  }, []);

  // Load current chapter from IndexedDB whenever book/chapter changes
  useEffect(() => {
    if (!bibleStatus.ready) return;
    let cancelled = false;
    (async () => {
      const result = await getOfflineChapter(selectedBookIdx, selectedChapter);
      if (cancelled || !result) return;
      setChapterData(result);
      setSelectedVerseNum(null);
      if (result.chapterNumber !== selectedChapter) {
        setSelectedChapter(result.chapterNumber);
      }
      await saveLastReadBiblePosition(result.bookIndex, result.chapterNumber);
    })();
    return () => {
      cancelled = true;
    };
  }, [bibleStatus.ready, selectedBookIdx, selectedChapter]);

  // Execute offline Bible text search across all 66 books
  useEffect(() => {
    if (!bibleStatus.ready || bibleSearchQuery.trim().length < 3) {
      setBibleSearchHits([]);
      return;
    }
    let cancelled = false;
    setBibleSearching(true);
    const timer = setTimeout(async () => {
      const hits = await searchOfflineBible(bibleSearchQuery, 35);
      if (!cancelled) {
        setBibleSearchHits(hits);
        setBibleSearching(false);
      }
    }, 180);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [bibleStatus.ready, bibleSearchQuery]);

  const filteredBooksMeta = useMemo(() => {
    if (testamentFilter === 'ALL') return booksMeta;
    return booksMeta.filter((b) => b.testament === testamentFilter);
  }, [booksMeta, testamentFilter]);

  const bookmarkedIds = useMemo(
    () => new Set(bookmarks.map((b) => b.id)),
    [bookmarks]
  );

  const handleToggleBookmark = async (verseNum: number, text: string) => {
    if (!chapterData) return;
    const updated = await toggleVerseBookmark({
      bookIndex: chapterData.bookIndex,
      bookName: chapterData.bookName,
      chapter: chapterData.chapterNumber,
      verse: verseNum,
      text,
    });
    setBookmarks(updated);
  };

  const handleOpenJournalFromChapter = (verseNum?: number, verseText?: string) => {
    if (!chapterData) return;
    setBook(chapterData.bookName);
    setChapter(String(chapterData.chapterNumber));
    setVerses(verseNum ? String(verseNum) : `1-${chapterData.verses.length}`);
    if (verseText && verseNum) {
      setFavoriteVerse(
        `${verseText} (${chapterData.bookName} ${chapterData.chapterNumber}:${verseNum})`
      );
    }
    setSubTab('today');
  };

  const handleQuickCompleteChapter = () => {
    if (!chapterData) return;
    const newEntry: BibleEntry = {
      id: `bib-${Date.now()}`,
      date: todayKey,
      book: chapterData.bookName,
      chapter: String(chapterData.chapterNumber),
      verses: `1-${chapterData.verses.length}`,
      summary: '',
      godSpoke: '',
      application: '',
      favoriteVerse: '',
      createdAt: new Date().toISOString(),
    };
    onAddEntry(newEntry);
    setQuickLoggedNotice(
      `${chapterData.bookName} ${chapterData.chapterNumber} registado na sua leitura de hoje.`
    );
    setTimeout(() => setQuickLoggedNotice(''), 3500);
  };

  const handlePrevChapter = () => {
    if (!chapterData) return;
    if (chapterData.chapterNumber > 1) {
      setSelectedChapter(chapterData.chapterNumber - 1);
    } else if (chapterData.bookIndex > 0) {
      const prevBook = booksMeta[chapterData.bookIndex - 1];
      setSelectedBookIdx(chapterData.bookIndex - 1);
      setSelectedChapter(prevBook ? prevBook.chapterCount : 1);
    }
  };

  const handleNextChapter = () => {
    if (!chapterData) return;
    if (chapterData.chapterNumber < chapterData.totalChapters) {
      setSelectedChapter(chapterData.chapterNumber + 1);
    } else if (chapterData.bookIndex < booksMeta.length - 1) {
      setSelectedBookIdx(chapterData.bookIndex + 1);
      setSelectedChapter(1);
    }
  };

  const handleSaveReading = (e: React.FormEvent) => {
    e.preventDefault();
    const newEntry: BibleEntry = {
      id: `bib-${Date.now()}`,
      date: todayKey,
      book,
      chapter: chapter.trim() || '1',
      verses: verses.trim(),
      summary: summary.trim(),
      godSpoke: godSpoke.trim(),
      application: application.trim(),
      favoriteVerse: favoriteVerse.trim(),
      createdAt: new Date().toISOString(),
    };
    onAddEntry(newEntry);
    setSummary('');
    setGodSpoke('');
    setApplication('');
    setFavoriteVerse('');
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
  };

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const sorted = [...entries].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    if (!q) return sorted;
    return sorted.filter(
      (item) =>
        item.book.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.godSpoke.toLowerCase().includes(q) ||
        item.application.toLowerCase().includes(q) ||
        item.favoriteVerse.toLowerCase().includes(q)
    );
  }, [entries, searchQuery]);

  const filteredPrayers = useMemo(() => {
    if (prayerFilter === 'active') return prayers.filter((p) => !p.answered);
    if (prayerFilter === 'answered') return prayers.filter((p) => p.answered);
    return prayers;
  }, [prayers, prayerFilter]);

  const handleCreatePrayer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!prayerTitle.trim()) return;
    onAddPrayer({
      id: `pray-${Date.now()}`,
      title: prayerTitle.trim(),
      details: prayerDetails.trim(),
      createdAt: new Date().toISOString(),
      answered: false,
    });
    setPrayerTitle('');
    setPrayerDetails('');
  };

  const toggleDay = (dayIdx: number) => {
    const exists = settings.activeDays.includes(dayIdx);
    const nextDays = exists
      ? settings.activeDays.filter((d) => d !== dayIdx)
      : [...settings.activeDays, dayIdx].sort((a, b) => a - b);
    onUpdateSettings({ ...settings, activeDays: nextDays });
  };

  const bookOptionsForForm =
    booksMeta.length > 0 ? booksMeta.map((b) => b.name) : BIBLE_BOOKS;

  return (
    <div className="space-y-6">
      {/* Header & Streak Metrics */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0F2544] dark:text-white">
            Bíblia e Oração
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Plano atual: {currentPlan.title} · {settings.morningTime} e {settings.eveningTime}
          </p>
        </div>

        <div className="flex items-center gap-5 text-sm">
          <div>
            <span className="text-xs text-slate-500 dark:text-slate-400 block">Sequência</span>
            <span className="text-lg font-bold font-mono-tabular text-[#C9963B]">
              {bibleStreak} {bibleStreak === 1 ? 'dia' : 'dias'}
            </span>
          </div>
          <div className="h-8 w-px bg-slate-200 dark:bg-slate-800" />
          <div>
            <span className="text-xs text-slate-500 dark:text-slate-400 block">Leituras</span>
            <span className="text-lg font-bold font-mono-tabular text-[#0F2544] dark:text-white">
              {entries.length}
            </span>
          </div>
          <div className="h-8 w-px bg-slate-200 dark:bg-slate-800" />
          <div>
            <span className="text-xs text-slate-500 dark:text-slate-400 block">Livros</span>
            <span className="text-lg font-bold font-mono-tabular text-[#16A34A]">
              {uniqueBooksRead}
            </span>
          </div>
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-900 rounded-2xl w-fit max-w-full overflow-x-auto">
        {[
          { id: 'reader', label: 'Ler a Bíblia' },
          { id: 'today', label: 'Registo e Diário' },
          { id: 'history', label: 'Histórico' },
          { id: 'prayers', label: 'Oração' },
          { id: 'plan', label: 'Plano e Horários' },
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

      {/* SUBTAB 0: FULL OFFLINE BIBLE READER */}
      {subTab === 'reader' && (
        <div className="space-y-4">
          {/* Offline Storage Bar */}
          <div className="rounded-3xl bg-white dark:bg-[#131C2E] border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 text-[#16A34A] flex items-center justify-center shrink-0">
                <HardDrive className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-semibold text-[#0F2544] dark:text-white">
                  {bibleLoading
                    ? 'A guardar a Bíblia no dispositivo...'
                    : bibleStatus.ready
                      ? `Bíblia completa offline (${bibleStatus.booksCount} livros · ${bibleStatus.totalChapters} capítulos)`
                      : 'Bíblia offline ainda não guardada'}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {bibleError
                    ? bibleError
                    : bibleStatus.ready
                      ? 'Tradução Almeida Corrigida Fiel guardada localmente em IndexedDB.'
                      : 'Pode ler qualquer capítulo sem internet depois de guardar no dispositivo.'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setBibleSearchOpen((v) => !v)}
                disabled={!bibleStatus.ready}
                className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition-colors ${
                  bibleSearchOpen
                    ? 'bg-[#0F2544] text-white border-[#0F2544] dark:bg-[#C9963B] dark:text-[#0B111E] dark:border-[#C9963B]'
                    : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                }`}
              >
                <Search className="w-3.5 h-3.5" />
                Pesquisar na Bíblia
              </button>
              <button
                type="button"
                onClick={() => void initializeOfflineBible(true)}
                disabled={bibleLoading}
                title="Atualizar cópia offline da Bíblia no armazenamento local"
                className="min-h-[40px] px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-medium flex items-center gap-1.5"
              >
                {bibleLoading ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Download className="w-3.5 h-3.5" />
                )}
                <span className="hidden sm:inline">Sincronizar</span>
              </button>
            </div>
          </div>

          {/* Offline Full-Text Search Panel */}
          {bibleSearchOpen && bibleStatus.ready && (
            <div className="rounded-3xl bg-white dark:bg-[#131C2E] border border-slate-200/80 dark:border-slate-800 p-5 space-y-3">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={bibleSearchQuery}
                  onChange={(e) => setBibleSearchQuery(e.target.value)}
                  placeholder="Pesquise qualquer palavra ou versículo offline (mín. 3 letras, ex.: esperança, paz)..."
                  className="w-full h-11 pl-10 pr-4 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                />
              </div>

              {bibleSearching ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  A pesquisar nos 66 livros guardados localmente...
                </p>
              ) : bibleSearchQuery.trim().length >= 3 && bibleSearchHits.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Nenhum versículo encontrado para “{bibleSearchQuery.trim()}”.
                </p>
              ) : (
                bibleSearchHits.length > 0 && (
                  <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
                    {bibleSearchHits.map((hit) => (
                      <button
                        key={`${hit.bookIndex}-${hit.chapter}-${hit.verse}`}
                        type="button"
                        onClick={() => {
                          setTestamentFilter('ALL');
                          setSelectedBookIdx(hit.bookIndex);
                          setSelectedChapter(hit.chapter);
                          setSelectedVerseNum(hit.verse);
                          setBibleSearchOpen(false);
                        }}
                        className="w-full text-left p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/70 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                      >
                        <div className="text-xs font-semibold text-[#C9963B]">
                          {hit.bookName} {hit.chapter}:{hit.verse}
                        </div>
                        <p className="mt-1 font-serif-editorial text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                          {hit.text}
                        </p>
                      </button>
                    ))}
                  </div>
                )
              )}
            </div>
          )}

          {/* Reader Card */}
          {bibleLoading && !chapterData ? (
            <div className="rounded-3xl bg-white dark:bg-[#131C2E] border border-slate-200/80 dark:border-slate-800 p-10 text-center space-y-2">
              <RefreshCw className="w-6 h-6 text-[#C9963B] animate-spin mx-auto" />
              <p className="text-sm font-medium text-[#0F2544] dark:text-white">
                A preparar os 66 livros da Bíblia para leitura offline...
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Isto só acontece uma vez neste dispositivo.
              </p>
            </div>
          ) : chapterData ? (
            <div className="rounded-3xl bg-white dark:bg-[#131C2E] border border-slate-200/80 dark:border-slate-800 p-5 sm:p-8 space-y-6">
              {/* Book & Chapter Navigation Controls */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 rounded-xl">
                    {[
                      { id: 'ALL', label: 'Todos' },
                      { id: 'AT', label: 'Antigo' },
                      { id: 'NT', label: 'Novo' },
                    ].map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setTestamentFilter(t.id as 'ALL' | 'AT' | 'NT')}
                        className={`min-h-[34px] px-2.5 rounded-lg text-xs font-semibold ${
                          testamentFilter === t.id
                            ? 'bg-white dark:bg-[#131C2E] text-[#0F2544] dark:text-white shadow-xs'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>

                  <select
                    aria-label="Escolher livro da Bíblia"
                    value={chapterData.bookIndex}
                    onChange={(e) => {
                      setSelectedBookIdx(Number(e.target.value));
                      setSelectedChapter(1);
                    }}
                    className="h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-semibold text-[#0F2544] dark:text-white"
                  >
                    {filteredBooksMeta.map((b) => (
                      <option key={b.index} value={b.index}>
                        {b.name}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label="Escolher capítulo"
                    value={chapterData.chapterNumber}
                    onChange={(e) => setSelectedChapter(Number(e.target.value))}
                    className="h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-mono-tabular font-semibold text-[#0F2544] dark:text-white"
                  >
                    {Array.from({ length: chapterData.totalChapters }, (_, idx) => idx + 1).map(
                      (ch) => (
                        <option key={ch} value={ch}>
                          Cap. {ch}
                        </option>
                      )
                    )}
                  </select>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-2">
                  <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 rounded-xl">
                    {(
                      [
                        { id: 'sm', label: 'A-' },
                        { id: 'base', label: 'A' },
                        { id: 'lg', label: 'A+' },
                      ] as const
                    ).map((size) => (
                      <button
                        key={size.id}
                        type="button"
                        onClick={() => setReaderFontSize(size.id)}
                        className={`min-h-[34px] min-w-[34px] px-2 rounded-lg text-xs font-semibold ${
                          readerFontSize === size.id
                            ? 'bg-white dark:bg-[#131C2E] text-[#0F2544] dark:text-white shadow-xs'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {size.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handlePrevChapter}
                      disabled={chapterData.bookIndex === 0 && chapterData.chapterNumber === 1}
                      aria-label="Capítulo anterior"
                      className="min-h-[40px] min-w-[40px] rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200 disabled:opacity-40"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={handleNextChapter}
                      disabled={
                        chapterData.bookIndex === booksMeta.length - 1 &&
                        chapterData.chapterNumber === chapterData.totalChapters
                      }
                      aria-label="Próximo capítulo"
                      className="min-h-[40px] min-w-[40px] rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200 disabled:opacity-40"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Chapter Heading */}
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-2xl font-bold text-[#0F2544] dark:text-white">
                  {chapterData.bookName} {chapterData.chapterNumber}
                </h2>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Toque num versículo para guardar ou levar para o diário
                </span>
              </div>

              {/* Verses List */}
              <div
                className={`space-y-3 font-serif-editorial ${
                  readerFontSize === 'sm'
                    ? 'text-sm leading-relaxed'
                    : readerFontSize === 'lg'
                      ? 'text-lg leading-loose'
                      : 'text-base leading-relaxed'
                }`}
              >
                {chapterData.verses.map((verseText, idx) => {
                  const verseNum = idx + 1;
                  const bookmarkId = `${chapterData.bookIndex}-${chapterData.chapterNumber}-${verseNum}`;
                  const isBookmarked = bookmarkedIds.has(bookmarkId);
                  const isSelected = selectedVerseNum === verseNum;

                  return (
                    <div
                      key={verseNum}
                      className={`rounded-2xl px-3 py-2 transition-colors ${
                        isSelected
                          ? 'bg-[#C9963B]/15 ring-1 ring-[#C9963B]/40'
                          : isBookmarked
                            ? 'bg-amber-50/70 dark:bg-[#C9963B]/10'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-900/50'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedVerseNum(isSelected ? null : verseNum)
                        }
                        className="w-full text-left flex items-baseline gap-2.5"
                      >
                        <span className="font-mono-tabular text-xs font-semibold text-[#C9963B] shrink-0 select-none">
                          {verseNum}
                        </span>
                        <span className="text-slate-800 dark:text-slate-100 flex-1">
                          {verseText}
                        </span>
                        {isBookmarked && (
                          <Bookmark className="w-3.5 h-3.5 text-[#C9963B] fill-[#C9963B] shrink-0 self-center" />
                        )}
                      </button>

                      {isSelected && (
                        <div className="mt-2.5 pt-2 border-t border-[#C9963B]/20 flex flex-wrap gap-2 font-sans">
                          <button
                            type="button"
                            onClick={() => void handleToggleBookmark(verseNum, verseText)}
                            className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white dark:bg-[#131C2E] border border-slate-200 dark:border-slate-700 text-xs font-semibold text-[#0F2544] dark:text-white flex items-center gap-1.5"
                          >
                            <Bookmark
                              className={`w-3.5 h-3.5 ${
                                isBookmarked ? 'fill-[#C9963B] text-[#C9963B]' : 'text-[#C9963B]'
                              }`}
                            />
                            {isBookmarked ? 'Remover dos guardados' : 'Guardar versículo'}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleOpenJournalFromChapter(verseNum, verseText)
                            }
                            className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#0F2544] dark:bg-[#C9963B] text-white dark:text-[#0B111E] text-xs font-semibold flex items-center gap-1.5"
                          >
                            <BookOpen className="w-3.5 h-3.5" />
                            Usar no Diário “Li hoje”
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Chapter Footer Actions */}
              <div className="pt-5 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handlePrevChapter}
                    disabled={chapterData.bookIndex === 0 && chapterData.chapterNumber === 1}
                    className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5 disabled:opacity-40"
                  >
                    <ChevronLeft className="w-4 h-4" /> Anterior
                  </button>
                  <button
                    type="button"
                    onClick={handleNextChapter}
                    disabled={
                      chapterData.bookIndex === booksMeta.length - 1 &&
                      chapterData.chapterNumber === chapterData.totalChapters
                    }
                    className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5 disabled:opacity-40"
                  >
                    Próximo <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleOpenJournalFromChapter()}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-[#0F2544] dark:text-white"
                  >
                    Escrever no diário
                  </button>
                  <button
                    type="button"
                    onClick={handleQuickCompleteChapter}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-[#16A34A] text-white text-xs font-semibold flex items-center gap-1.5"
                  >
                    <Check className="w-4 h-4" />
                    Marcar capítulo como lido hoje
                  </button>
                </div>
              </div>

              {quickLoggedNotice && (
                <p className="text-xs font-medium text-[#16A34A]">{quickLoggedNotice}</p>
              )}
            </div>
          ) : (
            <div className="rounded-3xl bg-white dark:bg-[#131C2E] border border-slate-200/80 dark:border-slate-800 p-8 text-center space-y-3">
              <p className="text-sm text-slate-600 dark:text-slate-300">
                {bibleError || 'Toque abaixo para descarregar e guardar a Bíblia completa no dispositivo.'}
              </p>
              <button
                type="button"
                onClick={() => void initializeOfflineBible(true)}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#0F2544] dark:bg-[#C9963B] text-white dark:text-[#0B111E] text-xs font-semibold inline-flex items-center gap-2"
              >
                <Download className="w-4 h-4" />
                Descarregar Bíblia offline agora
              </button>
            </div>
          )}
        </div>
      )}

      {/* SUBTAB 1: TODAY READING & UNDERSTANDING JOURNAL */}
      {subTab === 'today' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <form
            onSubmit={handleSaveReading}
            className="lg:col-span-2 rounded-3xl bg-white dark:bg-[#131C2E] border border-slate-200/80 dark:border-slate-800 p-6 sm:p-7 space-y-5"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <BookOpen className="w-5 h-5 text-[#C9963B]" />
                <h2 className="text-lg font-bold text-[#0F2544] dark:text-white">
                  Registar “Li hoje”
                </h2>
              </div>
              {readToday && (
                <span className="text-xs font-medium text-[#16A34A] flex items-center gap-1">
                  <Check className="w-4 h-4" /> Leitura de hoje registada
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  Livro
                </label>
                <select
                  value={book}
                  onChange={(e) => setBook(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                >
                  {bookOptionsForForm.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  Capítulo
                </label>
                <input
                  type="text"
                  value={chapter}
                  onChange={(e) => setChapter(e.target.value)}
                  placeholder="Ex.: 23"
                  className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white font-mono-tabular"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  Versículos
                </label>
                <input
                  type="text"
                  value={verses}
                  onChange={(e) => setVerses(e.target.value)}
                  placeholder="Ex.: 1-6"
                  className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white font-mono-tabular"
                />
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-4">
              <h3 className="text-sm font-semibold text-[#0F2544] dark:text-white">
                Diário de entendimento
              </h3>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  O que entendeu da leitura?
                </label>
                <textarea
                  rows={2}
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="Resuma em poucas linhas a mensagem principal..."
                  className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  O que Deus falou ao seu coração?
                </label>
                <textarea
                  rows={2}
                  value={godSpoke}
                  onChange={(e) => setGodSpoke(e.target.value)}
                  placeholder="Uma verdade, consolo ou correção que tocou o seu coração..."
                  className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  Aplicação prática para hoje
                </label>
                <input
                  type="text"
                  value={application}
                  onChange={(e) => setApplication(e.target.value)}
                  placeholder="Como vai viver esta Palavra hoje?"
                  className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  Versículo favorito (opcional)
                </label>
                <input
                  type="text"
                  value={favoriteVerse}
                  onChange={(e) => setFavoriteVerse(e.target.value)}
                  placeholder="Copie ou escreva o versículo que mais o marcou..."
                  className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 pt-2">
              {savedNotice ? (
                <span className="text-xs font-medium text-[#16A34A]">
                  Leitura e reflexão guardadas com sucesso.
                </span>
              ) : (
                <span />
              )}
              <button
                type="submit"
                className="min-h-[48px] px-6 py-3 rounded-2xl bg-[#0F2544] dark:bg-[#C9963B] text-white dark:text-[#0B111E] text-sm font-semibold flex items-center gap-2 whitespace-nowrap"
              >
                <Check className="w-4 h-4" />
                {readToday ? 'Registar outra leitura' : 'Concluir leitura de hoje'}
              </button>
            </div>
          </form>

          {/* Right Column: Milestones */}
          <div className="space-y-5">
            <div className="rounded-3xl bg-white dark:bg-[#131C2E] border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6">
              <h3 className="text-base font-semibold text-[#0F2544] dark:text-white flex items-center gap-2">
                <Award className="w-4 h-4 text-[#C9963B]" />
                Marcos na Palavra
              </h3>
              <div className="mt-4 space-y-3">
                {BIBLE_MILESTONES.map((m) => {
                  const unlocked = bibleStreak >= m.days;
                  return (
                    <div
                      key={m.days}
                      className={`p-3.5 rounded-2xl border ${
                        unlocked
                          ? 'bg-[#C9963B]/10 border-[#C9963B]/40'
                          : 'bg-slate-50 dark:bg-slate-900/60 border-slate-200/70 dark:border-slate-800 opacity-70'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold text-[#0F2544] dark:text-white">
                          {m.label}
                        </span>
                        <span className="text-xs font-mono-tabular text-[#C9963B]">
                          {m.days} dias
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        {m.description}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 2: SEARCHABLE HISTORY & BOOKMARKED VERSES */}
      {subTab === 'history' && (
        <div className="space-y-6">
          {bookmarks.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-base font-bold text-[#0F2544] dark:text-white flex items-center gap-2">
                <Bookmark className="w-4 h-4 text-[#C9963B]" />
                Versículos guardados offline
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {bookmarks.map((bm) => (
                  <div
                    key={bm.id}
                    className="rounded-3xl bg-white dark:bg-[#131C2E] border border-slate-200/80 dark:border-slate-800 p-4 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedBookIdx(bm.bookIndex);
                          setSelectedChapter(bm.chapter);
                          setSelectedVerseNum(bm.verse);
                          setSubTab('reader');
                        }}
                        className="text-xs font-semibold text-[#C9963B] hover:underline"
                      >
                        {bm.bookName} {bm.chapter}:{bm.verse} · Abrir capítulo
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void toggleVerseBookmark({
                            bookIndex: bm.bookIndex,
                            bookName: bm.bookName,
                            chapter: bm.chapter,
                            verse: bm.verse,
                            text: bm.text,
                          }).then(setBookmarks)
                        }
                        aria-label="Remover versículo guardado"
                        className="min-h-[32px] min-w-[32px] rounded-lg text-slate-400 hover:text-rose-500 flex items-center justify-center"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="font-serif-editorial text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                      “{bm.text}”
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-4">
            <div className="relative max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Pesquisar livro, anotação ou versículo..."
                className="w-full h-11 pl-10 pr-4 rounded-2xl bg-white dark:bg-[#131C2E] border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-white"
              />
            </div>

            {filteredEntries.length === 0 ? (
              <div className="rounded-3xl bg-white dark:bg-[#131C2E] border border-slate-200/80 dark:border-slate-800 p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                Nenhuma leitura encontrada. Registe a sua primeira leitura no separador “Ler a Bíblia” ou “Registo e Diário”.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredEntries.map((entry) => (
                  <article
                    key={entry.id}
                    className="rounded-3xl bg-white dark:bg-[#131C2E] border border-slate-200/80 dark:border-slate-800 p-5 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <button
                          type="button"
                          onClick={async () => {
                            const idx = await findBookIndexByName(entry.book);
                            setSelectedBookIdx(idx);
                            setSelectedChapter(Math.max(1, parseInt(entry.chapter, 10) || 1));
                            setSubTab('reader');
                          }}
                          className="text-base font-bold text-[#0F2544] dark:text-white hover:underline text-left"
                        >
                          {entry.book} {entry.chapter}
                          {entry.verses ? `:${entry.verses}` : ''}
                        </button>
                        <p className="text-xs text-slate-400 font-mono-tabular">{entry.date}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteEntry(entry.id)}
                        aria-label="Apagar registo"
                        className="min-h-[36px] min-w-[36px] rounded-xl text-slate-400 hover:text-rose-500 flex items-center justify-center"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    {entry.favoriteVerse && (
                      <p className="font-serif-editorial text-sm italic text-[#C9963B]">
                        “{entry.favoriteVerse}”
                      </p>
                    )}
                    {entry.summary && (
                      <p className="text-sm text-slate-700 dark:text-slate-200">
                        <span className="font-medium">Entendimento:</span> {entry.summary}
                      </p>
                    )}
                    {entry.godSpoke && (
                      <p className="text-sm text-slate-600 dark:text-slate-300">
                        <span className="font-medium">Ao coração:</span> {entry.godSpoke}
                      </p>
                    )}
                    {entry.application && (
                      <p className="text-xs text-emerald-700 dark:text-emerald-300">
                        Aplicação: {entry.application}
                      </p>
                    )}
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUBTAB 3: PRAYER LIST */}
      {subTab === 'prayers' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <form
            onSubmit={handleCreatePrayer}
            className="rounded-3xl bg-white dark:bg-[#131C2E] border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 space-y-4 h-fit"
          >
            <h3 className="text-base font-bold text-[#0F2544] dark:text-white flex items-center gap-2">
              <HeartHandshake className="w-4 h-4 text-[#C9963B]" />
              Novo pedido de oração
            </h3>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                Pedido
              </label>
              <input
                type="text"
                required
                value={prayerTitle}
                onChange={(e) => setPrayerTitle(e.target.value)}
                placeholder="Ex.: Sabedoria no trabalho, saúde da minha mãe..."
                className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                Detalhes (opcional)
              </label>
              <textarea
                rows={3}
                value={prayerDetails}
                onChange={(e) => setPrayerDetails(e.target.value)}
                placeholder="Entregue os seus pensamentos em oração..."
                className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
              />
            </div>
            <button
              type="submit"
              className="w-full min-h-[46px] rounded-xl bg-[#0F2544] dark:bg-[#C9963B] text-white dark:text-[#0B111E] text-sm font-semibold flex items-center justify-center gap-2"
            >
              <Plus className="w-4 h-4" /> Adicionar pedido
            </button>
          </form>

          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-900 rounded-xl w-fit">
              {[
                { id: 'all', label: 'Todos' },
                { id: 'active', label: 'Em oração' },
                { id: 'answered', label: 'Respondidos' },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setPrayerFilter(f.id as typeof prayerFilter)}
                  className={`min-h-[36px] px-3.5 py-1 rounded-lg text-xs font-medium ${
                    prayerFilter === f.id
                      ? 'bg-white dark:bg-[#131C2E] text-[#0F2544] dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {filteredPrayers.length === 0 ? (
              <div className="rounded-3xl bg-white dark:bg-[#131C2E] border border-slate-200/80 dark:border-slate-800 p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                Nenhum pedido de oração nesta vista.
              </div>
            ) : (
              <div className="space-y-3">
                {filteredPrayers.map((p) => (
                  <div
                    key={p.id}
                    className={`rounded-3xl border p-5 flex items-start justify-between gap-4 ${
                      p.answered
                        ? 'bg-emerald-500/5 border-emerald-500/30'
                        : 'bg-white dark:bg-[#131C2E] border-slate-200/80 dark:border-slate-800'
                    }`}
                  >
                    <div>
                      <h4 className="text-base font-semibold text-[#0F2544] dark:text-white">
                        {p.title}
                      </h4>
                      {p.details && (
                        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                          {p.details}
                        </p>
                      )}
                      <p className="mt-2 text-xs text-slate-400">
                        Criado em {new Date(p.createdAt).toLocaleDateString('pt-PT')}
                        {p.answered && p.answeredAt
                          ? ` · Respondido em ${new Date(p.answeredAt).toLocaleDateString('pt-PT')}`
                          : ''}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onTogglePrayerAnswered(p.id)}
                        className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
                          p.answered
                            ? 'bg-emerald-500/15 text-[#15803D] dark:text-emerald-300'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-emerald-500/15 hover:text-[#15803D]'
                        }`}
                      >
                        {p.answered ? 'Respondido' : 'Marcar respondido'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeletePrayer(p.id)}
                        aria-label="Apagar pedido"
                        className="min-h-[40px] min-w-[40px] rounded-xl text-slate-400 hover:text-rose-500 flex items-center justify-center"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUBTAB 4: READING PLAN & SCHEDULE */}
      {subTab === 'plan' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="rounded-3xl bg-white dark:bg-[#131C2E] border border-slate-200/80 dark:border-slate-800 p-6 space-y-3">
            <h3 className="text-base font-bold text-[#0F2544] dark:text-white">
              Plano de leitura
            </h3>
            {BIBLE_PLANS.map((plan) => {
              const active = settings.planId === plan.id;
              return (
                <button
                  key={plan.id}
                  type="button"
                  onClick={() =>
                    onUpdateSettings({ ...settings, planId: plan.id as BiblePlanId })
                  }
                  className={`w-full p-4 rounded-2xl border text-left transition-colors ${
                    active
                      ? 'bg-[#0F2544] text-white border-[#0F2544] dark:bg-[#1E3A5F] dark:border-[#C9963B]'
                      : 'bg-slate-50 dark:bg-slate-900/60 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold">{plan.title}</span>
                    <span className={`text-xs ${active ? 'text-[#D4A853]' : 'text-slate-400'}`}>
                      {plan.durationLabel} · {plan.dailyPace}
                    </span>
                  </div>
                  <p
                    className={`mt-1 text-xs ${
                      active ? 'text-slate-200' : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {plan.subtitle}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="rounded-3xl bg-white dark:bg-[#131C2E] border border-slate-200/80 dark:border-slate-800 p-6 space-y-5 h-fit">
            <h3 className="text-base font-bold text-[#0F2544] dark:text-white flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#C9963B]" />
              Horários e dias de leitura
            </h3>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  Leitura da manhã
                </label>
                <input
                  type="time"
                  value={settings.morningTime}
                  onChange={(e) =>
                    onUpdateSettings({ ...settings, morningTime: e.target.value })
                  }
                  className="w-full h-11 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono-tabular text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  Leitura da noite
                </label>
                <input
                  type="time"
                  value={settings.eveningTime}
                  onChange={(e) =>
                    onUpdateSettings({ ...settings, eveningTime: e.target.value })
                  }
                  className="w-full h-11 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono-tabular text-sm text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-2">
                Dias da semana
              </label>
              <div className="flex flex-wrap gap-2">
                {WEEKDAYS_SHORT.map((label, idx) => {
                  const selected = settings.activeDays.includes(idx);
                  return (
                    <button
                      key={label}
                      type="button"
                      onClick={() => toggleDay(idx)}
                      className={`min-h-[40px] min-w-[44px] px-3 rounded-xl text-xs font-semibold transition-colors ${
                        selected
                          ? 'bg-[#0F2544] text-white dark:bg-[#C9963B] dark:text-[#0B111E]'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="flex items-center justify-between gap-3 pt-2 cursor-pointer">
              <span className="text-sm text-slate-700 dark:text-slate-200">
                Ativar lembretes gentis nos horários escolhidos
              </span>
              <input
                type="checkbox"
                checked={settings.reminderEnabled}
                onChange={(e) =>
                  onUpdateSettings({ ...settings, reminderEnabled: e.target.checked })
                }
                className="w-5 h-5 accent-[#0F2544]"
              />
            </label>
          </div>
        </div>
      )}
    </div>
  );
};
