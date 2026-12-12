import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Play, Search, Sparkles, Star, Swords } from 'lucide-react';
import { CHAPTERS, SUBJECT_META } from '../data';
import { getCardState } from '../store/progress';
import type { StudyCard, SubjectId, UserProgressData } from '../types';

interface ChaptersViewProps {
  allCards: StudyCard[];
  progress: UserProgressData;
  onStartChapterBlitz: (chapterId: string, title: string) => void;
  onInspectCard: (card: StudyCard) => void;
}

export function ChaptersView({
  allCards,
  progress,
  onStartChapterBlitz,
  onInspectCard,
}: ChaptersViewProps) {
  const [subjectTab, setSubjectTab] = useState<'all' | SubjectId>('all');
  const [query, setQuery] = useState('');
  const [expandedChapterId, setExpandedChapterId] = useState<string | null>('cn-ch4');

  const trimmedQuery = query.trim().toLowerCase();

  const searchResults = useMemo(() => {
    if (!trimmedQuery) return [];
    return allCards.filter((c) => {
      if (subjectTab !== 'all' && c.subject !== subjectTab) return false;
      return (
        c.term.toLowerCase().includes(trimmedQuery) ||
        c.englishTag.toLowerCase().includes(trimmedQuery) ||
        c.question.toLowerCase().includes(trimmedQuery) ||
        c.intuition.toLowerCase().includes(trimmedQuery) ||
        c.examTrap.toLowerCase().includes(trimmedQuery)
      );
    });
  }, [allCards, subjectTab, trimmedQuery]);

  const visibleChapters = useMemo(() => {
    return CHAPTERS.filter((ch) => subjectTab === 'all' || ch.subject === subjectTab);
  }, [subjectTab]);

  return (
    <div className="mx-auto max-w-3xl px-3.5 py-3.5 sm:px-5">
      {/* Header & Search */}
      <div className="mb-4 rounded-3xl border border-slate-200/90 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-extrabold text-slate-900 sm:text-lg dark:text-white">
              教材章节图谱 & 专项突击
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              对标谢希仁《计网(第8版)》与汤小丹《OS(第4版)》期末重点章节
            </p>
          </div>

          <div className="inline-flex rounded-2xl bg-slate-100 p-1 dark:bg-slate-800">
            {(
              [
                { id: 'all', label: '全部 10 章' },
                { id: 'network', label: '🌐 计网' },
                { id: 'os', label: '⚙️ OS' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubjectTab(t.id)}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                  subjectTab === t.id
                    ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-950 dark:text-white'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Instant Search */}
        <div className="relative mt-3">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜考点词典：如 TCP、三次握手、PV、银行家、页表、inode、DMA..."
            className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-2.5 pr-4 pl-10 text-xs text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-100 dark:focus:bg-slate-900"
          />
        </div>
      </div>

      {/* Search Results Mode */}
      {trimmedQuery ? (
        <div className="space-y-2.5">
          <div className="px-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
            搜索「{query}」共匹配到 {searchResults.length} 个期末考点（点击直接查看完整图解）
          </div>
          {searchResults.length === 0 ? (
            <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900">
              未搜到对应关键词，试试搜缩写如 <code className="font-mono">ARP</code>、
              <code className="font-mono">LRU</code>、<code className="font-mono">死锁</code>
            </div>
          ) : (
            searchResults.map((card) => {
              const st = getCardState(progress, card.id);
              const subj = SUBJECT_META[card.subject];
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => onInspectCard(card)}
                  className="flex w-full items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 text-left transition hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-500/50"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ring-1 ring-inset ${subj.badgeClass}`}
                      >
                        {subj.shortName}
                      </span>
                      <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                        期末{card.examFreq}
                      </span>
                    </div>
                    <div className="mt-1 truncate text-sm font-bold text-slate-900 dark:text-white">
                      {card.term}
                    </div>
                    <div className="mt-0.5 line-clamp-1 text-xs text-slate-500 dark:text-slate-400">
                      💡 {card.intuition}
                    </div>
                  </div>
                  <StatusPill status={st.status} starred={st.starred} />
                </button>
              );
            })
          )}
        </div>
      ) : (
        /* Chapter Accordion Cards */
        <div className="space-y-3">
          {visibleChapters.map((ch) => {
            const chCards = allCards.filter((c) => c.chapterId === ch.id);
            const subj = SUBJECT_META[ch.subject];
            const isExpanded = expandedChapterId === ch.id;

            let chopped = 0;
            let mastered = 0;
            let learning = 0;
            for (const c of chCards) {
              const st = getCardState(progress, c.id).status;
              if (st === 'chopped') chopped++;
              else if (st === 'mastered') mastered++;
              else if (st === 'learning') learning++;
            }
            const doneCount = chopped + mastered;
            const pct = chCards.length > 0 ? Math.round((doneCount / chCards.length) * 100) : 0;

            return (
              <div
                key={ch.id}
                className="overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-2xs dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ring-1 ring-inset ${subj.badgeClass}`}
                        >
                          {subj.name}
                        </span>
                        <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
                          {ch.examWeight}
                        </span>
                      </div>
                      <h3 className="mt-1.5 text-sm font-extrabold text-slate-900 sm:text-base dark:text-white">
                        {ch.title}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                        {ch.summary}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onStartChapterBlitz(ch.id, `${subj.shortName} · ${ch.shortTitle}`)}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-2xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white shadow-2xs transition active:scale-95 hover:bg-indigo-500"
                    >
                      <Play className="h-3.5 w-3.5 fill-white" />
                      <span>本章突击</span>
                    </button>
                  </div>

                  {/* Chapter Progress Bar */}
                  <div className="mt-3">
                    <div className="mb-1 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                      <span>
                        已攻克 <strong className="text-slate-800 dark:text-slate-200">{doneCount}</strong> /{' '}
                        {chCards.length} 考点
                        {chopped > 0 && `（已斩 ${chopped}）`}
                        {learning > 0 && ` · 学习中 ${learning}`}
                      </span>
                      <span className="font-bold text-indigo-600 dark:text-indigo-400">{pct}%</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className={`h-full rounded-full bg-gradient-to-r ${subj.accentBg} transition-all`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setExpandedChapterId(isExpanded ? null : ch.id)}
                    className="mt-3 flex w-full items-center justify-center gap-1 rounded-xl bg-slate-50 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:bg-slate-800/60 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    <span>
                      {isExpanded ? '收起本章考点卡片' : `展开查看本章 ${chCards.length} 张考点图解`}
                    </span>
                    {isExpanded ? (
                      <ChevronUp className="h-4 w-4" />
                    ) : (
                      <ChevronDown className="h-4 w-4" />
                    )}
                  </button>
                </div>

                {isExpanded && (
                  <div className="divide-y divide-slate-100 border-t border-slate-100 bg-slate-50/50 dark:divide-slate-800/80 dark:border-slate-800 dark:bg-slate-950/30">
                    {chCards.map((card, idx) => {
                      const st = getCardState(progress, card.id);
                      return (
                        <button
                          key={card.id}
                          type="button"
                          onClick={() => onInspectCard(card)}
                          className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-white dark:hover:bg-slate-900/80"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-xs font-bold text-slate-400">
                                {String(idx + 1).padStart(2, '0')}
                              </span>
                              <span className="truncate text-xs font-bold text-slate-800 sm:text-sm dark:text-slate-100">
                                {card.term}
                              </span>
                              {card.examFreq === '必考' && (
                                <span className="shrink-0 rounded-md bg-rose-50 px-1.5 py-0.5 text-[10px] font-bold text-rose-600 dark:bg-rose-500/15 dark:text-rose-300">
                                  必考
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 truncate pl-6 text-[11px] text-slate-500 dark:text-slate-400">
                              {card.category} · {card.englishTag}
                            </p>
                          </div>
                          <StatusPill status={st.status} starred={st.starred} />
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

function StatusPill({
  status,
  starred,
}: {
  status: 'new' | 'learning' | 'mastered' | 'chopped';
  starred: boolean;
}) {
  return (
    <div className="flex shrink-0 items-center gap-1.5">
      {starred && <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />}
      {status === 'chopped' ? (
        <span className="inline-flex items-center gap-0.5 rounded-lg bg-rose-50 px-2 py-0.5 text-[11px] font-bold text-rose-600 dark:bg-rose-500/15 dark:text-rose-300">
          <Swords className="h-3 w-3" />
          <span>已斩</span>
        </span>
      ) : status === 'mastered' ? (
        <span className="inline-flex items-center gap-0.5 rounded-lg bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
          <Sparkles className="h-3 w-3" />
          <span>已掌握</span>
        </span>
      ) : status === 'learning' ? (
        <span className="rounded-lg bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
          学习中
        </span>
      ) : (
        <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400">
          待学
        </span>
      )}
    </div>
  );
}
