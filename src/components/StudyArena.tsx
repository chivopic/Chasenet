import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Flame,
  HelpCircle,
  Lightbulb,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Star,
  Swords,
  Trophy,
  XCircle,
} from 'lucide-react';
import { getChapterById, SUBJECT_META } from '../data';
import { getCardState, type SessionFilter } from '../store/progress';
import type { CardProgress, StudyCard, SubjectId, UserProgressData } from '../types';
import { ConceptDiagram } from './ConceptDiagram';

interface StudyArenaProps {
  allCards: StudyCard[];
  progress: UserProgressData;
  sessionFilter: SessionFilter;
  sessionVersion: number;
  onChangeDailySubject: (subj: 'all' | SubjectId) => void;
  onExitSpecialSession: () => void;
  onAnswer: (cardId: string, isCorrect: boolean) => void;
  onChop: (cardId: string) => CardProgress;
  onUndoChop: (cardId: string, prev: CardProgress) => void;
  onToggleStar: (cardId: string) => void;
  onStartNewRound: () => void;
  onGoToChapters: () => void;
  onStartMistakesBlitz: () => void;
  buildQueue: (filter: SessionFilter) => StudyCard[];
}

interface ShuffledOption {
  text: string;
  originalIndex: number;
}

function shuffleCardOptions(card: StudyCard): ShuffledOption[] {
  const arr: ShuffledOption[] = card.options.map((text, idx) => ({
    text,
    originalIndex: idx,
  }));
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

const OPTION_LABELS = ['A', 'B', 'C', 'D'] as const;

export function StudyArena({
  allCards,
  progress,
  sessionFilter,
  sessionVersion,
  onChangeDailySubject,
  onExitSpecialSession,
  onAnswer,
  onChop,
  onUndoChop,
  onToggleStar,
  onStartNewRound,
  onGoToChapters,
  onStartMistakesBlitz,
  buildQueue,
}: StudyArenaProps) {
  const [queue, setQueue] = useState<StudyCard[]>([]);
  const [initialTotal, setInitialTotal] = useState(0);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedShuffledIdx, setSelectedShuffledIdx] = useState<number | null>(null);
  const [gaveUp, setGaveUp] = useState(false);
  const [chopAnim, setChopAnim] = useState(false);

  // Round stats
  const [roundCorrectFirstTry, setRoundCorrectFirstTry] = useState(0);
  const [roundChopped, setRoundChopped] = useState(0);
  const [seenCardIds, setSeenCardIds] = useState<Set<string>>(new Set());

  // Undo chop toast
  const [undoToast, setUndoToast] = useState<{
    card: StudyCard;
    prevProgress: CardProgress;
  } | null>(null);
  const undoTimerRef = useRef<number | null>(null);

  const revealRef = useRef<HTMLDivElement | null>(null);

  // Rebuild queue ONLY when sessionFilter or sessionVersion explicitly changes
  useEffect(() => {
    const nextQueue = buildQueue(sessionFilter);
    setQueue(nextQueue);
    setInitialTotal(nextQueue.length);
    setCurrentIndex(0);
    setSelectedShuffledIdx(null);
    setGaveUp(false);
    setRoundCorrectFirstTry(0);
    setRoundChopped(0);
    setSeenCardIds(new Set());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionFilter.mode, sessionFilter.subject, sessionFilter.chapterId, sessionVersion]);

  const currentCard = queue[currentIndex] ?? null;
  const isRoundFinished = queue.length > 0 && currentIndex >= queue.length;

  const shuffledOptions = useMemo(() => {
    if (!currentCard) return [];
    return shuffleCardOptions(currentCard);
    // Re-shuffle whenever currentIndex or currentCard.id changes (so re-queued wrong cards get fresh option positions!)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentCard?.id, currentIndex]);

  const isRevealed = selectedShuffledIdx !== null || gaveUp;

  const isCurrentAnswerCorrect = useMemo(() => {
    if (!currentCard || selectedShuffledIdx === null) return false;
    return shuffledOptions[selectedShuffledIdx]?.originalIndex === currentCard.correctIndex;
  }, [currentCard, selectedShuffledIdx, shuffledOptions]);

  const handleSelectOption = useCallback(
    (shuffledIdx: number) => {
      if (!currentCard || isRevealed) return;
      const chosen = shuffledOptions[shuffledIdx];
      if (!chosen) return;
      const correct = chosen.originalIndex === currentCard.correctIndex;

      setSelectedShuffledIdx(shuffledIdx);
      onAnswer(currentCard.id, correct);

      const firstTimeInRound = !seenCardIds.has(currentCard.id);
      if (firstTimeInRound) {
        setSeenCardIds((prev) => new Set(prev).add(currentCard.id));
        if (correct) {
          setRoundCorrectFirstTry((c) => c + 1);
        }
      }

      // Baicizhan signature mechanic: if wrong, push card to the end of current round until answered right!
      if (!correct) {
        setQueue((prev) => [...prev, currentCard]);
      }

      // Smoothly scroll reveal card into view on smaller mobile screens if needed
      window.setTimeout(() => {
        revealRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 90);
    },
    [currentCard, isRevealed, onAnswer, seenCardIds, shuffledOptions]
  );

  const handleGiveUpReveal = useCallback(() => {
    if (!currentCard || isRevealed) return;
    setGaveUp(true);
    onAnswer(currentCard.id, false);
    if (!seenCardIds.has(currentCard.id)) {
      setSeenCardIds((prev) => new Set(prev).add(currentCard.id));
    }
    setQueue((prev) => [...prev, currentCard]);
    window.setTimeout(() => {
      revealRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 90);
  }, [currentCard, isRevealed, onAnswer, seenCardIds]);

  const handleNextCard = useCallback(() => {
    if (!currentCard || !isRevealed) return;
    setSelectedShuffledIdx(null);
    setGaveUp(false);
    setCurrentIndex((i) => i + 1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [currentCard, isRevealed]);

  const handleChopCurrent = useCallback(() => {
    if (!currentCard || chopAnim) return;
    const prevState = onChop(currentCard.id);
    setRoundChopped((c) => c + 1);
    setChopAnim(true);

    if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);
    setUndoToast({ card: currentCard, prevProgress: prevState });
    undoTimerRef.current = window.setTimeout(() => {
      setUndoToast(null);
    }, 4500);

    window.setTimeout(() => {
      setChopAnim(false);
      setSelectedShuffledIdx(null);
      setGaveUp(false);
      // Also remove any future re-queued duplicate of this chopped card in the current round
      setQueue((prev) =>
        prev.filter((c, idx) => idx <= currentIndex || c.id !== currentCard.id)
      );
      setCurrentIndex((i) => i + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }, 340);
  }, [chopAnim, currentCard, currentIndex, onChop]);

  const handleUndoChop = () => {
    if (!undoToast) return;
    onUndoChop(undoToast.card.id, undoToast.prevProgress);
    setRoundChopped((c) => Math.max(0, c - 1));
    setUndoToast(null);
  };

  // Desktop keyboard shortcuts: 1-4 select option, Space/Enter next card, X chop, S star
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (!currentCard || isRoundFinished) return;

      if (!isRevealed) {
        if (e.key === '1' || e.key === 'a' || e.key === 'A') handleSelectOption(0);
        else if (e.key === '2' || e.key === 'b' || e.key === 'B') handleSelectOption(1);
        else if (e.key === '3' || e.key === 'c' || e.key === 'C') handleSelectOption(2);
        else if (e.key === '4' || e.key === 'd' || e.key === 'D') handleSelectOption(3);
        else if (e.key === 'h' || e.key === 'H') handleGiveUpReveal();
      } else if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight') {
        e.preventDefault();
        handleNextCard();
      }

      if (e.key === 'x' || e.key === 'X' || e.key === 'Backspace') {
        if (!e.metaKey && !e.ctrlKey) {
          e.preventDefault();
          handleChopCurrent();
        }
      } else if (e.key === 's' || e.key === 'S') {
        onToggleStar(currentCard.id);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    currentCard,
    handleChopCurrent,
    handleGiveUpReveal,
    handleNextCard,
    handleSelectOption,
    isRevealed,
    isRoundFinished,
    onToggleStar,
  ]);

  // Overall mastery summary for top bar
  const masterySummary = useMemo(() => {
    let masteredOrChopped = 0;
    let mistakes = 0;
    for (const c of allCards) {
      const st = getCardState(progress, c.id);
      if (st.status === 'chopped' || st.status === 'mastered') masteredOrChopped++;
      if (st.inMistakeBook) mistakes++;
    }
    return { masteredOrChopped, total: allCards.length, mistakes };
  }, [allCards, progress]);

  // Empty special deck (e.g. 0 mistakes or 0 starred)
  if (queue.length === 0) {
    return (
      <div className="mx-auto max-w-xl px-4 py-10 text-center">
        <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400">
            <Sparkles className="h-7 w-7" />
          </div>
          <h2 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">
            {sessionFilter.mode === 'mistakes'
              ? '错题本目前空空如也！'
              : '当前专项列表暂无待刷考点'}
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            {sessionFilter.mode === 'mistakes'
              ? '你在闯关中答错的题目会自动收入错题本，连续攻克满 3 星或手动斩掉即可清零。'
              : '返回每日混合闯关或前往章节目录开启新的期末突击吧！'}
          </p>
          <button
            type="button"
            onClick={onExitSpecialSession}
            className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-indigo-500"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>返回主闯关模式</span>
          </button>
        </div>
      </div>
    );
  }

  // Round completed celebration screen
  if (isRoundFinished) {
    const accuracy =
      initialTotal > 0 ? Math.round((roundCorrectFirstTry / initialTotal) * 100) : 100;
    return (
      <div className="animate-card-enter mx-auto max-w-xl px-4 py-6">
        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-sky-500 text-white shadow-md">
            <Trophy className="h-8 w-8" />
          </div>
          <h2 className="mt-4 text-xl font-extrabold text-slate-900 dark:text-white">
            本组期末考点闯关完成！
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            所有答错重现题均已在本轮清剿过关 · 已连续备考 {Math.max(1, progress.streakDays)} 天
          </p>

          <div className="mt-5 grid grid-cols-3 gap-2.5">
            <div className="rounded-2xl bg-slate-50 p-3 dark:bg-slate-800/70">
              <div className="text-lg font-extrabold text-indigo-600 dark:text-indigo-400">
                {initialTotal}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">本组攻克考点</div>
            </div>
            <div className="rounded-2xl bg-slate-50 p-3 dark:bg-slate-800/70">
              <div className="text-lg font-extrabold text-emerald-600 dark:text-emerald-400">
                {accuracy}%
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">首轮一次答对</div>
            </div>
            <div className="rounded-2xl bg-slate-50 p-3 dark:bg-slate-800/70">
              <div className="text-lg font-extrabold text-rose-600 dark:text-rose-400">
                {roundChopped}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">本组直接斩掉</div>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={onStartNewRound}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition active:scale-[0.98] hover:bg-indigo-500"
            >
              <RefreshCw className="h-4 w-4" />
              <span>再来一组（继续刷题）</span>
            </button>

            {masterySummary.mistakes > 0 && sessionFilter.mode !== 'mistakes' && (
              <button
                type="button"
                onClick={onStartMistakesBlitz}
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-rose-50 px-4 py-3 text-sm font-bold text-rose-700 ring-1 ring-rose-600/20 transition hover:bg-rose-100 dark:bg-rose-500/15 dark:text-rose-300"
              >
                <Flame className="h-4 w-4" />
                <span>清剿错题本 ({masterySummary.mistakes})</span>
              </button>
            )}

            <button
              type="button"
              onClick={onGoToChapters}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-slate-100 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <span>选章节突击</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const cardState = getCardState(progress, currentCard.id);
  const subjMeta = SUBJECT_META[currentCard.subject];
  const chapterMeta = getChapterById(currentCard.chapterId);
  const progressPct = Math.min(100, Math.round(((currentIndex + 1) / queue.length) * 100));
  const requeuedCount = Math.max(0, queue.length - initialTotal);

  return (
    <div className="mx-auto max-w-2xl px-3.5 pt-2.5 pb-6 sm:px-5">
      {/* Top Mode Switcher or Special Session Banner */}
      {sessionFilter.mode === 'daily' ? (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex rounded-2xl bg-slate-200/75 p-1 dark:bg-slate-800/90">
            {(
              [
                { id: 'all', label: '混合闯关' },
                { id: 'network', label: '🌐 计网' },
                { id: 'os', label: '⚙️ 操作系统' },
              ] as const
            ).map((tab) => {
              const active = (sessionFilter.subject ?? 'all') === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onChangeDailySubject(tab.id)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                    active
                      ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-950 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 font-semibold text-amber-700 ring-1 ring-amber-500/20 dark:bg-amber-500/15 dark:text-amber-300">
              <Flame className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
              <span>已掌握 {masterySummary.masteredOrChopped}/{masterySummary.total}</span>
            </span>
          </div>
        </div>
      ) : (
        <div className="mb-3 flex items-center justify-between rounded-2xl border border-indigo-200/80 bg-indigo-50/80 px-3.5 py-2 dark:border-indigo-500/30 dark:bg-indigo-500/10">
          <div className="flex items-center gap-2 text-xs font-bold text-indigo-900 dark:text-indigo-200">
            <Sparkles className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            <span className="truncate">{sessionFilter.title ?? '专项突击模式'}</span>
          </div>
          <button
            type="button"
            onClick={onExitSpecialSession}
            className="shrink-0 rounded-xl bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 dark:bg-slate-800 dark:text-slate-200"
          >
            退出专项
          </button>
        </div>
      )}

      {/* Progress Bar + Baicizhan Controls (Star & Chop!) */}
      <div className="mb-3 flex items-center gap-3">
        <div className="flex-1">
          <div className="mb-1 flex items-center justify-between text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            <span>
              本组第 <strong className="text-slate-800 dark:text-slate-100">{currentIndex + 1}</strong> /{' '}
              {queue.length} 题
              {requeuedCount > 0 && (
                <span className="ml-1.5 text-rose-500 dark:text-rose-400">
                  (含错题重现 {requeuedCount})
                </span>
              )}
            </span>
            <span className="flex items-center gap-1" title="熟练度（满3格即掌握）">
              <span className="text-[10px]">熟练度</span>
              {[1, 2, 3].map((dot) => (
                <span
                  key={dot}
                  className={`h-2 w-2 rounded-full ${
                    cardState.proficiency >= dot
                      ? 'bg-emerald-500'
                      : 'bg-slate-300 dark:bg-slate-700'
                  }`}
                />
              ))}
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-slate-200/90 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-sky-500 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={() => onToggleStar(currentCard.id)}
          title="收藏重点 (快捷键 S)"
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition active:scale-95 ${
            cardState.starred
              ? 'border-amber-300 bg-amber-50 text-amber-500 dark:border-amber-500/40 dark:bg-amber-500/15'
              : 'border-slate-200 bg-white text-slate-400 hover:text-slate-600 dark:border-slate-800 dark:bg-slate-900'
          }`}
        >
          <Star className={`h-4 w-4 ${cardState.starred ? 'fill-amber-500' : ''}`} />
        </button>

        <button
          type="button"
          onClick={handleChopCurrent}
          title="彻底掌握，直接斩掉不再重复出现 (快捷键 X)"
          className="inline-flex h-9 shrink-0 items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 text-xs font-extrabold text-rose-600 shadow-2xs transition active:scale-95 hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300"
        >
          <Swords className="h-3.5 w-3.5" />
          <span>斩</span>
        </button>
      </div>

      {/* Main Flash-Quiz Card */}
      <div
        key={`${currentCard.id}-${currentIndex}`}
        className="animate-card-enter relative overflow-hidden rounded-3xl border border-slate-200/90 bg-white p-4 shadow-sm sm:p-5 dark:border-slate-800 dark:bg-slate-900"
      >
        {/* Chop Slash Overlay Animation */}
        {chopAnim && (
          <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-slate-950/35 backdrop-blur-[1px]">
            <div className="animate-chop flex items-center gap-2 rounded-2xl border-2 border-amber-300 bg-rose-600 px-6 py-3 text-2xl font-black tracking-widest text-white shadow-2xl">
              <Swords className="h-7 w-7 text-amber-300" />
              <span>已 斩 ！</span>
            </div>
          </div>
        )}

        {/* Card Metadata Badges */}
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ring-1 ring-inset ${subjMeta.badgeClass}`}
            >
              {subjMeta.shortName} · {chapterMeta?.shortTitle}
            </span>
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                currentCard.examFreq === '必考'
                  ? 'bg-rose-50 text-rose-700 ring-1 ring-rose-600/20 ring-inset dark:bg-rose-500/15 dark:text-rose-300'
                  : 'bg-amber-50 text-amber-700 ring-1 ring-amber-600/20 ring-inset dark:bg-amber-500/15 dark:text-amber-300'
              }`}
            >
              期末{currentCard.examFreq} · {currentCard.category}
            </span>
          </div>
          <span className="text-[11px] text-slate-400 dark:text-slate-500">
            {currentCard.textbookRef.replace(/《.*》/, ' ')}
          </span>
        </div>

        {/* Concept Title */}
        <div className="mt-2.5 mb-3">
          <h1 className="text-lg leading-snug font-extrabold text-slate-900 sm:text-xl dark:text-white">
            {currentCard.term}
          </h1>
          <p className="text-[11px] font-medium text-slate-400 dark:text-slate-500">
            {currentCard.englishTag}
          </p>
        </div>

        {/* Visual Blueprint (Masked in quiz mode, unlocked in reveal mode!) */}
        <ConceptDiagram visual={currentCard.visual} quizMasked={!isRevealed} />

        {/* Exam Challenge Question */}
        <div className="mt-4">
          <p className="text-sm leading-relaxed font-bold text-slate-800 sm:text-[15px] dark:text-slate-100">
            {currentCard.question}
          </p>
        </div>

        {/* 4 Tactile Thumb-Zone Option Buttons */}
        <div className="mt-3.5 space-y-2">
          {shuffledOptions.map((opt, idx) => {
            const isTrueAnswer = opt.originalIndex === currentCard.correctIndex;
            const isPicked = selectedShuffledIdx === idx;

            let btnStyle =
              'border-slate-200/90 bg-slate-50/70 text-slate-800 hover:border-indigo-300 hover:bg-indigo-50/40 active:scale-[0.99] dark:border-slate-800 dark:bg-slate-800/55 dark:text-slate-100 dark:hover:border-indigo-500/50';
            let badgeStyle =
              'bg-white text-slate-600 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700';

            if (isRevealed) {
              if (isTrueAnswer) {
                btnStyle =
                  'border-emerald-500 bg-emerald-50/90 text-emerald-950 ring-1 ring-emerald-500/40 dark:border-emerald-500/80 dark:bg-emerald-500/15 dark:text-emerald-100';
                badgeStyle = 'bg-emerald-600 text-white';
              } else if (isPicked && !isTrueAnswer) {
                btnStyle =
                  'border-rose-500 bg-rose-50/90 text-rose-950 ring-1 ring-rose-500/30 dark:border-rose-500/80 dark:bg-rose-500/15 dark:text-rose-100';
                badgeStyle = 'bg-rose-600 text-white';
              } else {
                btnStyle =
                  'border-slate-200/60 bg-slate-50/30 text-slate-400 opacity-65 dark:border-slate-800/60 dark:bg-slate-900/30 dark:text-slate-500';
              }
            }

            return (
              <button
                key={opt.originalIndex}
                type="button"
                disabled={isRevealed}
                onClick={() => handleSelectOption(idx)}
                className={`flex w-full items-start gap-3 rounded-2xl border p-3.5 text-left text-xs leading-relaxed font-medium transition sm:text-[13px] ${btnStyle}`}
              >
                <span
                  className={`mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-xs font-extrabold transition ${badgeStyle}`}
                >
                  {OPTION_LABELS[idx]}
                </span>
                <span className="flex-1 pt-0.5">{opt.text}</span>
                {isRevealed && isTrueAnswer && (
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                )}
                {isRevealed && isPicked && !isTrueAnswer && (
                  <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
                )}
              </button>
            );
          })}
        </div>

        {/* Quiz Footer Helper ("看解析 / 不太熟") */}
        {!isRevealed && (
          <div className="mt-3.5 flex items-center justify-between pt-1">
            <span className="hidden text-[11px] text-slate-400 sm:inline dark:text-slate-500">
              快捷键：数字 1~4 选答案 · X 直接斩 · S 收藏
            </span>
            <button
              type="button"
              onClick={handleGiveUpReveal}
              className="ml-auto inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-slate-500 hover:bg-slate-100 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
            >
              <HelpCircle className="h-3.5 w-3.5" />
              <span>没把握，看图解解析（本轮稍后重测）</span>
            </button>
          </div>
        )}

        {/* ==================== REVEAL DETAIL SECTION (百词斩揭晓详情页) ==================== */}
        {isRevealed && (
          <div ref={revealRef} className="mt-5 space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">
            {/* Result Status Banner */}
            <div
              className={`flex items-center justify-between rounded-2xl px-3.5 py-2.5 text-xs font-bold ${
                isCurrentAnswerCorrect
                  ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300'
                  : 'bg-rose-50 text-rose-800 dark:bg-rose-500/15 dark:text-rose-300'
              }`}
            >
              <span>
                {isCurrentAnswerCorrect
                  ? '🎉 回答正确！上方完整图解已解锁，熟练度 +1'
                  : gaveUp
                    ? '💡 已展开完整图解，本题已自动排入本组队尾稍后重测'
                    : '⚡ 答错了别慌！已自动收入错题本并排入本组队尾重测'}
              </span>
            </div>

            {/* 1. 一句话秒懂 */}
            <div className="rounded-2xl border border-amber-200/80 bg-amber-50/75 p-3.5 dark:border-amber-500/30 dark:bg-amber-500/10">
              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-800 dark:text-amber-300">
                <Lightbulb className="h-4 w-4 shrink-0" />
                <span>一句话秒懂（直觉助记）</span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-amber-950/90 dark:text-amber-100/90">
                {currentCard.intuition}
              </p>
            </div>

            {/* 2. 教材核心采分点 */}
            <div className="rounded-2xl border border-slate-200/90 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/45">
              <div className="flex items-center justify-between gap-2 text-xs font-bold text-slate-800 dark:text-slate-200">
                <span className="flex items-center gap-1.5">
                  <BookOpen className="h-4 w-4 shrink-0 text-indigo-500" />
                  <span>教材标准考点 & 采分结论</span>
                </span>
                <span className="text-[11px] font-normal text-slate-400">{currentCard.textbookRef}</span>
              </div>
              <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                {currentCard.keyPoints.map((pt, idx) => (
                  <li key={idx} className="flex gap-2">
                    <span className="font-bold text-indigo-500">•</span>
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* 3. 期末必考坑点 */}
            <div className="rounded-2xl border border-rose-200/80 bg-rose-50/70 p-3.5 dark:border-rose-500/30 dark:bg-rose-500/10">
              <div className="flex items-center gap-1.5 text-xs font-bold text-rose-700 dark:text-rose-300">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>期末必考坑点 / 算分警示</span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-rose-950/90 dark:text-rose-100/90">
                {currentCard.examTrap}
              </p>
            </div>

            {/* Bottom Thumb-Zone Action Buttons */}
            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={handleChopCurrent}
                className="inline-flex items-center justify-center gap-1.5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-xs font-extrabold text-rose-600 transition active:scale-95 hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300"
              >
                <Swords className="h-4 w-4" />
                <span>彻底会了·斩</span>
              </button>

              <button
                type="button"
                onClick={handleNextCard}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-5 py-3.5 text-sm font-bold text-white shadow-sm transition active:scale-[0.99] hover:bg-indigo-500"
              >
                <span>{isCurrentAnswerCorrect ? '下一题' : '记住了，继续闯关'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Floating Undo Chop Toast */}
      {undoToast && (
        <div className="fixed right-4 bottom-20 left-4 z-40 mx-auto flex max-w-md items-center justify-between gap-3 rounded-2xl bg-slate-900 px-4 py-3 text-xs text-white shadow-xl md:bottom-6 dark:bg-slate-800 dark:ring-1 dark:ring-slate-700">
          <span className="truncate">
            ⚔️ 已斩掉「<strong>{undoToast.card.term}</strong>」
          </span>
          <button
            type="button"
            onClick={handleUndoChop}
            className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-white/15 px-2.5 py-1 font-bold text-amber-300 hover:bg-white/25"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>撤销</span>
          </button>
        </div>
      )}
    </div>
  );
}
