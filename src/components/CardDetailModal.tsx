import { SUBJECT_META } from '../data';
import type { CardProgress, StudyCard } from '../types';
import { ConceptDiagram } from './ConceptDiagram';
import { IconBolt, IconCheck, IconSlash, IconStar, IconUndo, IconX } from './Icons';
import { RichText } from './RichText';

interface CardDetailModalProps {
  card: StudyCard | null;
  progress: CardProgress;
  onClose: () => void;
  onToggleStar: (cardId: string) => void;
  onChop: (cardId: string) => void;
  onUnchop: (cardId: string) => void;
}

export default function CardDetailModal({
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
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="animate-enter flex max-h-[88dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl ring-1 ring-slate-200/80 sm:rounded-3xl dark:bg-[#111726] dark:ring-white/10"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4 dark:border-white/[0.07]">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs">
              <span className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${subj.pillClass}`}>
                {subj.shortName}
              </span>
              <span className="text-[11px] text-slate-400">{card.textbookRef}</span>
              {isChopped && <span className="text-[11px] font-bold text-rose-500">已斩</span>}
            </div>
            <h3 className="mt-1.5 text-lg font-extrabold text-slate-900 dark:text-white">
              {card.term}
            </h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10"
            aria-label="关闭"
          >
            <IconX className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          <div className="rounded-2xl bg-amber-500/10 px-4 py-3 ring-1 ring-amber-500/25">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-700 dark:text-amber-300">
              <IconBolt className="h-3.5 w-3.5" />
              <span>秒记口诀</span>
            </div>
            <p className="mt-1 text-sm font-extrabold text-slate-900 dark:text-white">
              {card.mnemonic}
            </p>
          </div>

          <ConceptDiagram visual={card.visual} quizMasked={false} />

          <p className="text-[14px] leading-[1.72] text-slate-700 dark:text-slate-200">
            <RichText text={card.intuition} />
          </p>

          <ul className="space-y-1.5 rounded-2xl bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-600 dark:bg-white/[0.04] dark:text-slate-300">
            {card.keyPoints.map((pt, i) => (
              <li key={i} className="flex gap-2">
                <span className="text-indigo-500">•</span>
                <span>
                  <RichText text={pt} />
                </span>
              </li>
            ))}
          </ul>

          <div className="border-l-2 border-rose-500 pl-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            <span className="font-bold text-rose-600 dark:text-rose-400">考场防坑：</span>
            <RichText text={card.examTrap} />
          </div>

          <div className="rounded-2xl bg-emerald-500/10 p-3.5 text-xs">
            <div className="text-slate-500 dark:text-slate-400">{card.question}</div>
            <div className="mt-1.5 flex items-start gap-1.5 font-bold text-emerald-800 dark:text-emerald-200">
              <IconCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
              <span>{card.options[card.correctIndex]}</span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="pb-safe flex items-center justify-between gap-2 border-t border-slate-100 px-5 py-3 dark:border-white/[0.07]">
          <button
            type="button"
            onClick={() => onToggleStar(card.id)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
              progress.starred
                ? 'bg-amber-400/15 text-amber-600 dark:text-amber-300'
                : 'bg-slate-100 text-slate-600 dark:bg-white/[0.06] dark:text-slate-300'
            }`}
          >
            <IconStar className={`h-4 w-4 ${progress.starred ? 'fill-amber-400' : ''}`} />
            <span>{progress.starred ? '已收藏' : '收藏重点'}</span>
          </button>

          {isChopped ? (
            <button
              type="button"
              onClick={() => onUnchop(card.id)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white"
            >
              <IconUndo className="h-4 w-4" />
              <span>放回题库</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                onChop(card.id);
                onClose();
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white"
            >
              <IconSlash className="h-4 w-4" />
              <span>直接斩掉</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
