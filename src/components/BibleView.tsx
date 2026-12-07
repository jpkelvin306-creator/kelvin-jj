import React, { useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Check,
  Clock,
  HeartHandshake,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import {
  BIBLE_BOOKS,
  BIBLE_MILESTONES,
  BIBLE_PLANS,
  WEEKDAYS_SHORT,
} from '../data/ptContent';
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
  const [subTab, setSubTab] = useState<'today' | 'history' | 'prayers' | 'plan'>('today');

  // Reading form state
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
          { id: 'today', label: 'Leitura e Diário' },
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
                  {BIBLE_BOOKS.map((b) => (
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

      {/* SUBTAB 2: SEARCHABLE HISTORY */}
      {subTab === 'history' && (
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
              Nenhuma leitura encontrada. Registe a sua primeira leitura no separador “Leitura e Diário”.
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
                      <h3 className="text-base font-bold text-[#0F2544] dark:text-white">
                        {entry.book} {entry.chapter}
                        {entry.verses ? `:${entry.verses}` : ''}
                      </h3>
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
