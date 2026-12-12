import { AlertTriangle, BookOpen, CheckCircle2, Lightbulb, RotateCcw, Star, Swords, X } from 'lucide-react';
import { SUBJECT_META } from '../data';
import type { CardProgress, StudyCard } from '../types';
import { ConceptDiagram } from './ConceptDiagram';

interface CardDetailModalProps {
  card: StudyCard | null;
  progress: CardProgress;
  onClose: () => void;
  onToggleStar: (cardId: string) => void;
  onChop: (cardId: string) => void;
  onUnchop: (cardId: string) => void;
}

export function CardDetailModal({
  card,
  progress,
  onClose,
  onToggleStar,
  onChop,
  onUnchop,
}: CardDetailModalProps) {
  if (!card) return null;
  const subj = SUBJECT_META[card.subject];
  const isChopped = progress.status === 'chopped';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-white shadow-2xl sm:rounded-3xl dark:border-slate-800 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${subj.badgeClass}`}
              >
                {subj.shortName}
              </span>
              <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700 ring-1 ring-amber-600/20 ring-inset dark:bg-amber-500/15 dark:text-amber-300">
                期末{card.examFreq} · {card.category}
              </span>
              {isChopped && (
                <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-bold text-rose-600 dark:bg-rose-500/15 dark:text-rose-300">
                  ⚔️ 已斩
                </span>
              )}
            </div>
            <h3 className="mt-1.5 text-lg font-bold text-slate-900 dark:text-white">{card.term}</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {card.englishTag} · {card.textbookRef}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            aria-label="关闭详情"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable content */}
        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          <ConceptDiagram visual={card.visual} quizMasked={false} />

          <div className="rounded-2xl border border-amber-200/80 bg-amber-50/70 p-3.5 dark:border-amber-500/30 dark:bg-amber-500/10">
            <div className="flex items-center gap-1.5 text-xs font-bold text-amber-800 dark:text-amber-300">
              <Lightbulb className="h-4 w-4 shrink-0" />
              <span>一句话直觉秒懂（百词斩助记）</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-amber-950/90 dark:text-amber-100/90">
              {card.intuition}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
              <BookOpen className="h-4 w-4 shrink-0 text-indigo-500" />
              <span>教材标准考点提炼</span>
            </div>
            <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
              {card.keyPoints.map((pt, i) => (
                <li key={i} className="flex gap-2">
                  <span className="mt-0.5 font-bold text-indigo-500">•</span>
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-rose-200/80 bg-rose-50/70 p-3.5 dark:border-rose-500/30 dark:bg-rose-500/10">
            <div className="flex items-center gap-1.5 text-xs font-bold text-rose-700 dark:text-rose-300">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>期末必考坑点 / 算分防错</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-rose-950/90 dark:text-rose-100/90">
              {card.examTrap}
            </p>
          </div>

          <div className="rounded-2xl border border-emerald-200/70 bg-emerald-50/50 p-3.5 dark:border-emerald-500/25 dark:bg-emerald-500/10">
            <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              配套真题自测：{card.question}
            </div>
            <div className="mt-2 flex items-start gap-2 text-xs font-semibold text-emerald-800 dark:text-emerald-200">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span>标准答案：{card.options[card.correctIndex]}</span>
            </div>
          </div>
        </div>

        {/* Footer actions */}
        <div className="pb-safe flex items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/80 px-5 py-3 dark:border-slate-800 dark:bg-slate-900/95">
          <button
            type="button"
            onClick={() => onToggleStar(card.id)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
              progress.starred
                ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-700'
            }`}
          >
            <Star className={`h-4 w-4 ${progress.starred ? 'fill-amber-500 text-amber-500' : ''}`} />
            <span>{progress.starred ? '已标重点' : '标为重点'}</span>
          </button>

          {isChopped ? (
            <button
              type="button"
              onClick={() => onUnchop(card.id)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-500"
            >
              <RotateCcw className="h-4 w-4" />
              <span>撤销斩（放回题库）</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                onChop(card.id);
                onClose();
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-rose-500"
            >
              <Swords className="h-4 w-4" />
              <span>已烂熟，直接斩！</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
