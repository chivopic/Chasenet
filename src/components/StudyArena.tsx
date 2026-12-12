import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getChapterById, SUBJECT_META } from '../data';
import { getCardState, type SessionFilter } from '../store/progress';
import type { CardProgress, StudyCard, SubjectId, UserProgressData } from '../types';
import { playFeedbackSound } from '../utils/feedback';
import { ConceptDiagram } from './ConceptDiagram';
import { RichText } from './RichText';
import {
  IconArrowLeft,
  IconArrowRight,
  IconBolt,
  IconCheck,
  IconSlash,
  IconStar,
  IconUndo,
  IconX,
} from './Icons';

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

function shuffleOptions(card: StudyCard): ShuffledOption[] {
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

const LABELS = ['A', 'B', 'C', 'D'] as const;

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
  const [showMorePoints, setShowMorePoints] = useState(false);

  const [roundCorrectFirstTry, setRoundCorrectFirstTry] = useState(0);
  const [roundChopped, setRoundChopped] = useState(0);
  const [seenCardIds, setSeenCardIds] = useState<Set<string>>(new Set());

  const [undoToast, setUndoToast] = useState<{
    card: StudyCard;
    prevProgress: CardProgress;
  } | null>(null);
  const undoTimerRef = useRef<number | null>(null);

  // Touch swipe-left gesture for effortless one-handed "Next"
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const soundOn = progress.soundEnabled !== false;

  useEffect(() => {
    const nextQueue = buildQueue(sessionFilter);
    setQueue(nextQueue);
    setInitialTotal(nextQueue.length);
    setCurrentIndex(0);
    setSelectedShuffledIdx(null);
    setGaveUp(false);
    setShowMorePoints(false);
    setRoundCorrectFirstTry(0);
    setRoundChopped(0);
    setSeenCardIds(new Set());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionFilter.mode, sessionFilter.subject, sessionFilter.chapterId, sessionVersion]);

  const currentCard = queue[currentIndex] ?? null;
  const isRoundFinished = queue.length > 0 && currentIndex >= queue.length;

  const shuffledOptions = useMemo(() => {
    if (!currentCard) return [];
    return shuffleOptions(currentCard);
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

      playFeedbackSound(correct ? 'correct' : 'wrong', soundOn);
      setSelectedShuffledIdx(shuffledIdx);
      onAnswer(currentCard.id, correct);

      if (!seenCardIds.has(currentCard.id)) {
        setSeenCardIds((prev) => new Set(prev).add(currentCard.id));
        if (correct) setRoundCorrectFirstTry((c) => c + 1);
      }

      if (!correct) {
        setQueue((prev) => [...prev, currentCard]);
      }
    },
    [currentCard, isRevealed, onAnswer, seenCardIds, shuffledOptions, soundOn]
  );

  const handleGiveUpReveal = useCallback(() => {
    if (!currentCard || isRevealed) return;
    playFeedbackSound('wrong', soundOn);
    setGaveUp(true);
    onAnswer(currentCard.id, false);
    if (!seenCardIds.has(currentCard.id)) {
      setSeenCardIds((prev) => new Set(prev).add(currentCard.id));
    }
    setQueue((prev) => [...prev, currentCard]);
  }, [currentCard, isRevealed, onAnswer, seenCardIds, soundOn]);

  const handleNextCard = useCallback(() => {
    if (!currentCard || !isRevealed) return;
    setSelectedShuffledIdx(null);
    setGaveUp(false);
    setShowMorePoints(false);
    setCurrentIndex((i) => i + 1);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [currentCard, isRevealed]);

  const handleChopCurrent = useCallback(() => {
    if (!currentCard || chopAnim) return;
    playFeedbackSound('chop', soundOn);
    const prevState = onChop(currentCard.id);
    setRoundChopped((c) => c + 1);
    setChopAnim(true);

    if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);
    setUndoToast({ card: currentCard, prevProgress: prevState });
    undoTimerRef.current = window.setTimeout(() => setUndoToast(null), 4000);

    window.setTimeout(() => {
      setChopAnim(false);
      setSelectedShuffledIdx(null);
      setGaveUp(false);
      setShowMorePoints(false);
      setQueue((prev) => prev.filter((c, idx) => idx <= currentIndex || c.id !== currentCard.id));
      setCurrentIndex((i) => i + 1);
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }, 260);
  }, [chopAnim, currentCard, currentIndex, onChop, soundOn]);

  const handleUndoChop = () => {
    if (!undoToast) return;
    onUndoChop(undoToast.card.id, undoToast.prevProgress);
    setRoundChopped((c) => Math.max(0, c - 1));
    setUndoToast(null);
  };

  // Keyboard shortcuts on desktop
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
      } else if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight') {
        e.preventDefault();
        handleNextCard();
      }

      if (e.key === 'x' || e.key === 'X') {
        e.preventDefault();
        handleChopCurrent();
      } else if (e.key === 's' || e.key === 'S') {
        onToggleStar(currentCard.id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    currentCard,
    handleChopCurrent,
    handleNextCard,
    handleSelectOption,
    isRevealed,
    isRoundFinished,
    onToggleStar,
  ]);

  const mistakeTotal = useMemo(() => {
    let mistakes = 0;
    for (const c of allCards) {
      if (getCardState(progress, c.id).inMistakeBook) mistakes++;
    }
    return mistakes;
  }, [allCards, progress]);

  if (queue.length === 0) {
    return (
      <div className="mx-auto max-w-md px-5 py-16 text-center">
        <div className="rounded-3xl bg-white p-8 shadow-2xs ring-1 ring-slate-200/70 dark:bg-[#111726] dark:ring-white/[0.07]">
          <p className="text-base font-bold text-slate-900 dark:text-white">
            {sessionFilter.mode === 'mistakes' ? '错题本已全部清空' : '当前列表没有待刷考点'}
          </p>
          <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            回到混合闯关或挑选一个重点章节继续冲刺吧。
          </p>
          <button
            type="button"
            onClick={onExitSpecialSession}
            className="mt-6 inline-flex items-center gap-1.5 rounded-2xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white transition active:scale-95 hover:bg-indigo-500"
          >
            <IconArrowLeft className="h-4 w-4" />
            <span>返回闯关</span>
          </button>
        </div>
      </div>
    );
  }

  if (isRoundFinished) {
    const accuracy =
      initialTotal > 0 ? Math.round((roundCorrectFirstTry / initialTotal) * 100) : 100;
    return (
      <div className="animate-enter mx-auto max-w-md px-4 py-10">
        <div className="rounded-3xl bg-white p-7 text-center shadow-xs ring-1 ring-slate-200/70 dark:bg-[#111726] dark:ring-white/[0.07]">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
            <IconCheck className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            本组通关
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            错题已全部在本轮清零 · 连续打卡 {Math.max(1, progress.streakDays)} 天
          </p>

          <div className="mt-6 grid grid-cols-3 gap-2.5">
            <div className="rounded-2xl bg-slate-50 py-3 dark:bg-white/[0.04]">
              <div className="text-lg font-extrabold text-slate-900 dark:text-white">
                {initialTotal}
              </div>
              <div className="text-[11px] text-slate-400">攻克考点</div>
            </div>
            <div className="rounded-2xl bg-slate-50 py-3 dark:bg-white/[0.04]">
              <div className="text-lg font-extrabold text-emerald-600 dark:text-emerald-400">
                {accuracy}%
              </div>
              <div className="text-[11px] text-slate-400">首答正确</div>
            </div>
            <div className="rounded-2xl bg-slate-50 py-3 dark:bg-white/[0.04]">
              <div className="text-lg font-extrabold text-rose-500">{roundChopped}</div>
              <div className="text-[11px] text-slate-400">直接斩掉</div>
            </div>
          </div>

          <div className="mt-6 space-y-2.5">
            <button
              type="button"
              onClick={onStartNewRound}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 py-3.5 text-sm font-bold text-white shadow-xs transition active:scale-[0.98] hover:bg-indigo-500"
            >
              <span>再来一组</span>
              <IconArrowRight className="h-4 w-4" />
            </button>

            <div className="flex gap-2">
              {mistakeTotal > 0 && sessionFilter.mode !== 'mistakes' && (
                <button
                  type="button"
                  onClick={onStartMistakesBlitz}
                  className="flex-1 rounded-2xl bg-rose-500/10 py-3 text-xs font-bold text-rose-600 transition hover:bg-rose-500/15 dark:text-rose-300"
                >
                  清剿错题 ({mistakeTotal})
                </button>
              )}
              <button
                type="button"
                onClick={onGoToChapters}
                className="flex-1 rounded-2xl bg-slate-100 py-3 text-xs font-bold text-slate-700 transition hover:bg-slate-200 dark:bg-white/[0.06] dark:text-slate-200"
              >
                选章节突击
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const cardState = getCardState(progress, currentCard.id);
  const subjMeta = SUBJECT_META[currentCard.subject];
  const chapterMeta = getChapterById(currentCard.chapterId);
  const progressPct = Math.min(100, Math.round(((currentIndex + 1) / queue.length) * 100));

  return (
    <div
      className={`mx-auto max-w-xl px-4 pt-3 ${isRevealed ? 'pb-36 md:pb-24' : 'pb-6'}`}
      onTouchStart={(e) => {
        const t = e.touches[0];
        if (t) touchStartRef.current = { x: t.clientX, y: t.clientY };
      }}
      onTouchEnd={(e) => {
        if (!isRevealed || !touchStartRef.current) return;
        const t = e.changedTouches[0];
        if (!t) return;
        const dx = t.clientX - touchStartRef.current.x;
        const dy = Math.abs(t.clientY - touchStartRef.current.y);
        touchStartRef.current = null;
        // Left swipe advances effortlessly to next card!
        if (dx < -64 && dy < 48) {
          handleNextCard();
        }
      }}
    >
      {/* Minimalist Top Control Row */}
      <div className="mb-2.5 flex items-center justify-between gap-2">
        {sessionFilter.mode === 'daily' ? (
          <div className="inline-flex rounded-xl bg-slate-200/70 p-0.5 dark:bg-white/[0.06]">
            {(
              [
                { id: 'all', label: '混合' },
                { id: 'network', label: '计网' },
                { id: 'os', label: 'OS' },
              ] as const
            ).map((tab) => {
              const active = (sessionFilter.subject ?? 'all') === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onChangeDailySubject(tab.id)}
                  className={`rounded-[10px] px-3 py-1 text-xs font-bold transition ${
                    active
                      ? 'bg-white text-slate-900 shadow-2xs dark:bg-white/15 dark:text-white'
                      : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        ) : (
          <button
            type="button"
            onClick={onExitSpecialSession}
            className="inline-flex items-center gap-1 rounded-xl bg-slate-200/70 px-3 py-1.5 text-xs font-bold text-slate-700 dark:bg-white/[0.08] dark:text-slate-200"
          >
            <IconArrowLeft className="h-3.5 w-3.5" />
            <span className="max-w-[180px] truncate">{sessionFilter.title ?? '返回'}</span>
          </button>
        )}

        <div className="flex items-center gap-2">
          {/* Progress counter + 3 subtle proficiency dots */}
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-400">
            <span className="font-mono">
              <strong className="text-slate-700 dark:text-slate-200">{currentIndex + 1}</strong>/
              {queue.length}
            </span>
            <span className="flex gap-1" title="熟练度">
              {[1, 2, 3].map((dot) => (
                <span
                  key={dot}
                  className={`h-1.5 w-1.5 rounded-full ${
                    cardState.proficiency >= dot
                      ? 'bg-emerald-500'
                      : 'bg-slate-300 dark:bg-white/15'
                  }`}
                />
              ))}
            </span>
          </div>

          <button
            type="button"
            onClick={() => onToggleStar(currentCard.id)}
            aria-label="收藏重点"
            className={`flex h-8 w-8 items-center justify-center rounded-xl transition active:scale-90 ${
              cardState.starred
                ? 'bg-amber-400/15 text-amber-500'
                : 'text-slate-400 hover:bg-slate-200/60 dark:hover:bg-white/[0.06]'
            }`}
          >
            <IconStar className={`h-4 w-4 ${cardState.starred ? 'fill-amber-400' : ''}`} />
          </button>

          <button
            type="button"
            onClick={handleChopCurrent}
            title="太熟了，直接斩掉 (快捷键 X)"
            className="inline-flex h-8 items-center gap-1 rounded-xl bg-rose-500/10 px-2.5 text-xs font-bold text-rose-600 transition active:scale-95 hover:bg-rose-500/15 dark:bg-rose-500/15 dark:text-rose-300"
          >
            <IconSlash className="h-3.5 w-3.5" />
            <span>斩</span>
          </button>
        </div>
      </div>

      {/* Hairline Progress Bar */}
      <div className="mb-3.5 h-1 overflow-hidden rounded-full bg-slate-200/80 dark:bg-white/[0.07]">
        <div
          className="h-full rounded-full bg-indigo-500 transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Clean Main Card */}
      <div
        key={`${currentCard.id}-${currentIndex}`}
        className="animate-enter relative overflow-hidden rounded-3xl bg-white p-4 shadow-2xs ring-1 ring-slate-200/75 sm:p-6 dark:bg-[#111726] dark:ring-white/[0.07]"
      >
        {chopAnim && (
          <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-white/60 backdrop-blur-[2px] dark:bg-black/50">
            <div className="animate-chop rounded-2xl bg-rose-600 px-6 py-2.5 text-xl font-black tracking-widest text-white shadow-xl">
              已 斩
            </div>
          </div>
        )}

        {/* Quiet Single-Line Metadata */}
        <div className="flex items-center justify-between text-xs text-slate-400 dark:text-slate-500">
          <div className="flex items-center gap-2">
            <span className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${subjMeta.pillClass}`}>
              {subjMeta.shortName} · {chapterMeta?.shortTitle}
            </span>
            {currentCard.examFreq === '必考' && (
              <span className="text-[11px] font-bold text-rose-500 dark:text-rose-400">
                期末必考
              </span>
            )}
          </div>
          <span className="text-[11px]">{currentCard.textbookRef}</span>
        </div>

        {/* Crisp Concept Title */}
        <h1 className="mt-2.5 mb-3.5 text-[19px] leading-snug font-extrabold tracking-tight text-slate-900 sm:text-[21px] dark:text-white">
          {currentCard.term}
        </h1>

        {/* Visual Blueprint */}
        <ConceptDiagram visual={currentCard.visual} quizMasked={!isRevealed} />

        {/* Question */}
        <p className="mt-4 text-[15px] leading-relaxed font-bold text-slate-800 dark:text-slate-100">
          {currentCard.question}
        </p>

        {/* Options: Full 4 choices in Quiz mode; Auto-compacted in Reveal mode so explanation rises right into view! */}
        {!isRevealed ? (
          <div className="mt-3.5 space-y-2">
            {shuffledOptions.map((opt, idx) => (
              <button
                key={opt.originalIndex}
                type="button"
                onClick={() => handleSelectOption(idx)}
                className="group flex w-full items-center gap-3 rounded-2xl bg-slate-50/90 px-3.5 py-3 text-left text-[13.5px] leading-snug font-medium text-slate-800 ring-1 ring-slate-200/80 transition active:scale-[0.985] hover:bg-indigo-50/50 hover:ring-indigo-300 dark:bg-white/[0.04] dark:text-slate-100 dark:ring-white/[0.08] dark:hover:bg-indigo-500/10 dark:hover:ring-indigo-400/40"
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white text-xs font-bold text-slate-500 shadow-2xs ring-1 ring-slate-200/80 group-hover:text-indigo-600 dark:bg-white/10 dark:text-slate-300 dark:ring-white/10">
                  {LABELS[idx]}
                </span>
                <span className="flex-1">{opt.text}</span>
              </button>
            ))}

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={handleGiveUpReveal}
                className="rounded-xl px-2.5 py-1 text-xs font-medium text-slate-400 transition hover:text-slate-600 dark:hover:text-slate-300"
              >
                不确定，直接看秒懂解析
              </button>
            </div>
          </div>
        ) : (
          /* ==================== COMPACT ANSWER + BRAIN-STICKY REVEAL ==================== */
          <div className="animate-enter mt-3.5 space-y-3.5">
            {/* Compact Chosen vs True Answer */}
            <div className="space-y-1.5">
              {shuffledOptions.map((opt, idx) => {
                const isTrue = opt.originalIndex === currentCard.correctIndex;
                const isPicked = selectedShuffledIdx === idx;
                // Hide unchosen distractors to eliminate visual noise & scrolling!
                if (!isTrue && !isPicked) return null;

                return (
                  <div
                    key={opt.originalIndex}
                    className={`flex items-center gap-2.5 rounded-2xl px-3.5 py-2.5 text-[13px] leading-snug font-semibold ${
                      isTrue
                        ? 'bg-emerald-500/12 text-emerald-900 ring-1 ring-emerald-500/30 dark:text-emerald-200'
                        : 'bg-rose-500/12 text-rose-900 ring-1 ring-rose-500/30 dark:text-rose-200'
                    }`}
                  >
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-white ${
                        isTrue ? 'bg-emerald-500' : 'bg-rose-500'
                      }`}
                    >
                      {isTrue ? <IconCheck className="h-3.5 w-3.5" /> : <IconX className="h-3.5 w-3.5" />}
                    </span>
                    <span className="flex-1">{opt.text}</span>
                  </div>
                );
              })}
            </div>

            {/* 1. Brain-Sticky Mnemonic Pill (一眼入脑顺口溜) */}
            <div className="rounded-2xl bg-amber-500/10 px-4 py-3 ring-1 ring-amber-500/25 dark:bg-amber-400/10">
              <div className="flex items-center gap-1.5 text-[11px] font-bold tracking-wide text-amber-700 dark:text-amber-300">
                <IconBolt className="h-3.5 w-3.5" />
                <span>秒记口诀</span>
              </div>
              <p className="mt-1 text-sm leading-relaxed font-extrabold text-slate-900 dark:text-white">
                {currentCard.mnemonic}
              </p>
            </div>

            {/* 2. Easy Conversational Intuition (轻松大白话) */}
            <div className="px-0.5">
              <p className="text-[14px] leading-[1.72] text-slate-700 dark:text-slate-200">
                <RichText text={currentCard.intuition} />
              </p>
            </div>

            {/* 3. One-liner Exam Trap (考场避坑) */}
            <div className="border-l-2 border-rose-500 pl-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              <span className="font-bold text-rose-600 dark:text-rose-400">考场防坑：</span>
              <RichText text={currentCard.examTrap} />
            </div>

            {/* 4. Progressive Disclosure: Expandable Textbook Grading Bullets (少即是多！) */}
            <div>
              <button
                type="button"
                onClick={() => setShowMorePoints((s) => !s)}
                className="text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
              >
                {showMorePoints
                  ? '收起教材采分细节'
                  : `查看 ${currentCard.keyPoints.length} 条卷面标准采分点`}
              </button>

              {showMorePoints && (
                <ul className="mt-2 space-y-1.5 rounded-2xl bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-600 dark:bg-white/[0.04] dark:text-slate-300">
                  {currentCard.keyPoints.map((pt, i) => (
                    <li key={i} className="flex gap-2">
                      <span className="text-indigo-500">•</span>
                      <span>
                        <RichText text={pt} />
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Pinned Thumb-Zone Action Bar on Reveal (Zero scrolling needed to tap Next!) */}
      {isRevealed && (
        <div className="fixed right-0 bottom-[58px] left-0 z-20 border-t border-slate-200/70 bg-white/92 px-4 py-2.5 backdrop-blur-md md:bottom-0 dark:border-white/[0.07] dark:bg-[#090D16]/92">
          <div className="mx-auto flex max-w-xl items-center gap-2.5">
            <button
              type="button"
              onClick={handleChopCurrent}
              className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-rose-500/10 px-4 py-3 text-xs font-bold text-rose-600 transition active:scale-95 hover:bg-rose-500/15 dark:bg-rose-500/15 dark:text-rose-300"
            >
              <IconSlash className="h-4 w-4" />
              <span>太熟·斩</span>
            </button>

            <button
              type="button"
              onClick={handleNextCard}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-indigo-600 py-3 text-sm font-bold text-white shadow-xs transition active:scale-[0.985] hover:bg-indigo-500"
            >
              <span>{isCurrentAnswerCorrect ? '下一题' : '记住了，继续'}</span>
              <IconArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Undo Chop Toast */}
      {undoToast && (
        <div className="fixed right-4 bottom-32 left-4 z-40 mx-auto flex max-w-sm items-center justify-between gap-3 rounded-2xl bg-slate-900 px-4 py-2.5 text-xs text-white shadow-xl md:bottom-18 dark:bg-slate-800">
          <span className="truncate">已斩「{undoToast.card.term}」</span>
          <button
            type="button"
            onClick={handleUndoChop}
            className="inline-flex shrink-0 items-center gap-1 font-bold text-amber-300"
          >
            <IconUndo className="h-3.5 w-3.5" />
            <span>撤销</span>
          </button>
        </div>
      )}
    </div>
  );
}
