import { useDeferredValue, useMemo, useState } from 'react';
import { CARDS_BY_CHAPTER, CHAPTERS, SUBJECT_META } from '../data';
import { getCardState } from '../store/progress';
import type { StudyCard, SubjectId, UserProgressData } from '../types';
import { IconChevronDown, IconSearch, IconStar } from './Icons';

interface ChaptersViewProps {
  allCards: StudyCard[];
  progress: UserProgressData;
  onStartChapterBlitz: (chapterId: string, title: string) => void;
  onInspectCard: (card: StudyCard) => void;
}

export default function ChaptersView({
  allCards,
  progress,
  onStartChapterBlitz,
  onInspectCard,
}: ChaptersViewProps) {
  const [subjectTab, setSubjectTab] = useState<'all' | SubjectId>('all');
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const q = deferredQuery.trim().toLowerCase();

  const searchResults = useMemo(() => {
    if (!q) return [];
    return allCards.filter((c) => {
      if (subjectTab !== 'all' && c.subject !== subjectTab) return false;
      return (
        c.term.toLowerCase().includes(q) ||
        c.mnemonic.toLowerCase().includes(q) ||
        c.englishTag.toLowerCase().includes(q) ||
        c.intuition.toLowerCase().includes(q)
      );
    });
  }, [allCards, q, subjectTab]);

  const chapters = useMemo(
    () => CHAPTERS.filter((ch) => subjectTab === 'all' || ch.subject === subjectTab),
    [subjectTab]
  );

  return (
    <div className="mx-auto max-w-xl px-4 py-4">
      {/* Clean Filter & Search */}
      <div className="mb-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
            章节突击 & 词典
          </h2>

          <div className="inline-flex rounded-xl bg-slate-200/70 p-0.5 dark:bg-white/[0.06]">
            {(
              [
                { id: 'all', label: '全部' },
                { id: 'network', label: '计网' },
                { id: 'os', label: 'OS' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubjectTab(t.id)}
                className={`rounded-[10px] px-3 py-1 text-xs font-bold transition ${
                  subjectTab === t.id
                    ? 'bg-white text-slate-900 shadow-2xs dark:bg-white/15 dark:text-white'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="relative">
          <IconSearch className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜考点或口诀：如 三次握手、分片、PV、银行家、页表、DMA..."
            className="w-full rounded-2xl bg-white py-2.5 pr-4 pl-10 text-xs text-slate-800 ring-1 ring-slate-200/80 placeholder:text-slate-400 focus:ring-2 focus:ring-indigo-500 focus:outline-none dark:bg-[#111726] dark:text-slate-100 dark:ring-white/[0.08]"
          />
        </div>
      </div>

      {q ? (
        <div className="space-y-2">
          <div className="px-1 text-xs text-slate-400">找到 {searchResults.length} 个考点</div>
          {searchResults.map((card) => {
            const st = getCardState(progress, card.id);
            const subj = SUBJECT_META[card.subject];
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => onInspectCard(card)}
                className="flex w-full items-center justify-between gap-3 rounded-2xl bg-white p-3.5 text-left ring-1 ring-slate-200/75 transition active:scale-[0.99] hover:ring-indigo-300 dark:bg-[#111726] dark:ring-white/[0.07]"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${subj.pillClass}`}>
                      {subj.shortName}
                    </span>
                    <span className="truncate text-sm font-bold text-slate-900 dark:text-white">
                      {card.term}
                    </span>
                  </div>
                  <p className="mt-1 truncate text-xs text-slate-500 dark:text-slate-400">
                    {card.mnemonic}
                  </p>
                </div>
                <TinyStatus status={st.status} starred={st.starred} />
              </button>
            );
          })}
        </div>
      ) : (
        <div className="space-y-2.5">
          {chapters.map((ch) => {
            const chCards = CARDS_BY_CHAPTER.get(ch.id) ?? [];
            const subj = SUBJECT_META[ch.subject];
            const isOpen = expandedId === ch.id;

            let done = 0;
            for (const c of chCards) {
              const s = getCardState(progress, c.id).status;
              if (s === 'chopped' || s === 'mastered') done++;
            }
            const pct = chCards.length > 0 ? Math.round((done / chCards.length) * 100) : 0;

            return (
              <div
                key={ch.id}
                className="cv-auto overflow-hidden rounded-3xl bg-white ring-1 ring-slate-200/75 dark:bg-[#111726] dark:ring-white/[0.07]"
              >
                <div className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 text-[11px] text-slate-400">
                        <span className={`rounded-md px-2 py-0.5 font-bold ${subj.pillClass}`}>
                          {subj.shortName}
                        </span>
                        <span>
                          已攻克 {done}/{chCards.length}
                        </span>
                      </div>
                      <h3 className="mt-1.5 text-[15px] font-extrabold text-slate-900 dark:text-white">
                        {ch.title}
                      </h3>
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                        {ch.summary}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onStartChapterBlitz(ch.id, `${subj.shortName} · ${ch.shortTitle}`)}
                      className="shrink-0 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white transition active:scale-95 hover:bg-indigo-500"
                    >
                      刷本章
                    </button>
                  </div>

                  <div className="mt-3 flex items-center gap-3">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-white/[0.07]">
                      <div
                        className={`h-full rounded-full bg-gradient-to-r ${subj.accentBg}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => setExpandedId(isOpen ? null : ch.id)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                    >
                      <span>{isOpen ? '收起' : `${chCards.length} 考点`}</span>
                      <IconChevronDown
                        className={`h-3.5 w-3.5 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                      />
                    </button>
                  </div>
                </div>

                {isOpen && (
                  <div className="divide-y divide-slate-100 border-t border-slate-100 dark:divide-white/[0.06] dark:border-white/[0.06]">
                    {chCards.map((card, idx) => {
                      const st = getCardState(progress, card.id);
                      return (
                        <button
                          key={card.id}
                          type="button"
                          onClick={() => onInspectCard(card)}
                          className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left transition hover:bg-slate-50 dark:hover:bg-white/[0.03]"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-[11px] text-slate-400">
                                {String(idx + 1).padStart(2, '0')}
                              </span>
                              <span className="truncate text-xs font-bold text-slate-800 sm:text-sm dark:text-slate-100">
                                {card.term}
                              </span>
                            </div>
                            <p className="mt-0.5 truncate pl-6 text-[11px] text-slate-400">
                              {card.mnemonic}
                            </p>
                          </div>
                          <TinyStatus status={st.status} starred={st.starred} />
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function TinyStatus({
  status,
  starred,
}: {
  status: 'new' | 'learning' | 'mastered' | 'chopped';
  starred: boolean;
}) {
  return (
    <div className="flex shrink-0 items-center gap-1.5 text-[11px] font-bold">
      {starred && <IconStar className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />}
      {status === 'chopped' ? (
        <span className="text-rose-500">已斩</span>
      ) : status === 'mastered' ? (
        <span className="text-emerald-600 dark:text-emerald-400">已熟</span>
      ) : status === 'learning' ? (
        <span className="text-amber-500">在学</span>
      ) : null}
    </div>
  );
}
