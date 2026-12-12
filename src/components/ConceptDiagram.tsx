import { memo } from 'react';
import type { ConceptVisual, StructureField } from '../types';
import { IconArrowBoth, IconArrowDown, IconArrowLeft, IconArrowRight } from './Icons';

interface ConceptDiagramProps {
  visual: ConceptVisual;
  quizMasked: boolean;
}

const TONE_DOT: Record<NonNullable<StructureField['tone']>, string> = {
  indigo: 'bg-indigo-500',
  sky: 'bg-sky-500',
  emerald: 'bg-emerald-500',
  amber: 'bg-amber-500',
  rose: 'bg-rose-500',
  slate: 'bg-slate-400',
};

function MysteryPill({ text = '答题后解锁关键结论' }: { text?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-500/10 px-2.5 py-1 text-xs font-semibold text-indigo-600 dark:bg-indigo-400/15 dark:text-indigo-300">
      <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-indigo-500/20 text-[10px] font-bold">
        ?
      </span>
      <span>{text}</span>
    </span>
  );
}

export const ConceptDiagram = memo(function ConceptDiagram({
  visual,
  quizMasked,
}: ConceptDiagramProps) {
  // 1. Sequence / Protocol Interaction
  if (visual.kind === 'sequence') {
    return (
      <div className="rounded-2xl bg-slate-100/80 p-3.5 dark:bg-white/[0.04]">
        <div className="mb-2.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
          {visual.caption}
        </div>

        <div className="mb-2 grid grid-cols-2 gap-2 text-center text-xs font-bold">
          <div className="truncate rounded-xl bg-white px-2.5 py-1.5 text-slate-800 shadow-2xs dark:bg-white/[0.07] dark:text-slate-100">
            {visual.leftActor}
          </div>
          <div className="truncate rounded-xl bg-white px-2.5 py-1.5 text-slate-800 shadow-2xs dark:bg-white/[0.07] dark:text-slate-100">
            {visual.rightActor}
          </div>
        </div>

        <div className="space-y-1.5">
          {visual.steps.map((step, idx) => {
            const masked = quizMasked && step.hideInQuiz;
            const unlockedHighlight = !quizMasked && (step.highlight || step.hideInQuiz);
            return (
              <div
                key={idx}
                className={`rounded-xl px-3 py-2 text-xs transition-colors ${
                  unlockedHighlight
                    ? 'bg-emerald-500/12 ring-1 ring-emerald-500/30 dark:bg-emerald-400/12'
                    : 'bg-white/90 dark:bg-white/[0.05]'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300">
                    {step.dir === 'right' ? (
                      <IconArrowRight className="h-3.5 w-3.5" />
                    ) : step.dir === 'left' ? (
                      <IconArrowLeft className="h-3.5 w-3.5" />
                    ) : (
                      <IconArrowBoth className="h-3.5 w-3.5" />
                    )}
                  </span>

                  <div className="min-w-0 flex-1">
                    {masked ? (
                      <MysteryPill text="关键交互待揭晓" />
                    ) : (
                      <p className="leading-relaxed font-medium text-slate-800 dark:text-slate-100">
                        {step.label}
                      </p>
                    )}
                  </div>
                </div>

                {!masked && (step.leftState || step.rightState) && (
                  <div className="mt-1 flex items-center justify-between gap-2 pl-7 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                    <span>{step.leftState ?? ''}</span>
                    <span>{step.rightState ?? ''}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // 2. Structure / Layers / Packet Fields
  if (visual.kind === 'structure') {
    return (
      <div className="rounded-2xl bg-slate-100/80 p-3.5 dark:bg-white/[0.04]">
        <div className="mb-2.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
          {visual.caption}
        </div>

        <div className="space-y-1.5">
          {visual.fields.map((field, idx) => {
            const masked = quizMasked && field.hideInQuiz;
            const unlocked = !quizMasked && field.hideInQuiz;
            const dot = TONE_DOT[field.tone ?? 'slate'];
            return (
              <div
                key={idx}
                className={`rounded-xl px-3 py-2 transition-colors ${
                  unlocked
                    ? 'bg-emerald-500/12 ring-1 ring-emerald-500/30 dark:bg-emerald-400/12'
                    : 'bg-white/90 dark:bg-white/[0.05]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <span className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-100">
                    <span className={`h-2 w-2 shrink-0 rounded-full ${dot}`} />
                    <span>{field.name}</span>
                  </span>
                  {field.size && !masked && (
                    <span className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-600 dark:bg-white/10 dark:text-slate-300">
                      {field.size}
                    </span>
                  )}
                </div>
                <div className="mt-1 pl-4 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {masked ? <MysteryPill /> : field.detail}
                </div>
              </div>
            );
          })}
        </div>

        {visual.footerNote && !quizMasked && (
          <p className="mt-2 px-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
            {visual.footerNote}
          </p>
        )}
      </div>
    );
  }

  // 3. Flow / State Machine
  if (visual.kind === 'flow') {
    return (
      <div className="rounded-2xl bg-slate-100/80 p-3.5 dark:bg-white/[0.04]">
        <div className="mb-2.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
          {visual.caption}
        </div>

        <div className="space-y-1">
          {visual.nodes.map((node, idx) => {
            const masked = quizMasked && node.hideInQuiz;
            const unlocked = !quizMasked && (node.highlight || node.hideInQuiz);
            return (
              <div key={idx}>
                <div
                  className={`rounded-xl px-3 py-2 text-xs transition-colors ${
                    unlocked
                      ? 'bg-emerald-500/12 ring-1 ring-emerald-500/30 dark:bg-emerald-400/12'
                      : 'bg-white/90 dark:bg-white/[0.05]'
                  }`}
                >
                  {masked ? (
                    <MysteryPill text="关键流转规则待揭晓" />
                  ) : (
                    <>
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <span className="font-bold text-slate-800 dark:text-slate-100">
                          {node.title}
                        </span>
                        {node.badge && (
                          <span className="rounded-md bg-indigo-500/10 px-1.5 py-0.5 text-[11px] font-semibold text-indigo-600 dark:bg-indigo-400/15 dark:text-indigo-300">
                            {node.badge}
                          </span>
                        )}
                      </div>
                      {node.detail && (
                        <p className="mt-1 leading-relaxed text-slate-600 dark:text-slate-300">
                          {node.detail}
                        </p>
                      )}
                      {node.warning && (
                        <p className="mt-1 font-semibold text-rose-600 dark:text-rose-400">
                          {node.warning}
                        </p>
                      )}
                    </>
                  )}
                </div>
                {idx < visual.nodes.length - 1 && (
                  <div className="flex justify-center py-0.5 text-slate-400 dark:text-slate-600">
                    <IconArrowDown className="h-3 w-3" />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // 4. Mobile-First 2-Column Side-by-Side Comparison (No cramped 3-column table!)
  if (visual.kind === 'compare') {
    return (
      <div className="rounded-2xl bg-slate-100/80 p-3.5 dark:bg-white/[0.04]">
        <div className="mb-2 text-[11px] font-medium text-slate-500 dark:text-slate-400">
          {visual.caption}
        </div>

        {/* Clean 50/50 Column Headers */}
        <div className="mb-2 grid grid-cols-2 gap-2">
          <div className="rounded-xl bg-indigo-500/10 px-2.5 py-1.5 text-center text-xs font-bold text-indigo-700 dark:bg-indigo-400/15 dark:text-indigo-300">
            {visual.leftTitle}
          </div>
          <div className="rounded-xl bg-emerald-500/10 px-2.5 py-1.5 text-center text-xs font-bold text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300">
            {visual.rightTitle}
          </div>
        </div>

        <div className="space-y-1.5">
          {visual.rows.map((row, idx) => {
            const hideLeft = quizMasked && row.hideSideInQuiz === 'left';
            const hideRight = quizMasked && row.hideSideInQuiz === 'right';
            return (
              <div
                key={idx}
                className="rounded-xl bg-white/90 p-2.5 dark:bg-white/[0.05]"
              >
                <div className="mb-1 text-center text-[10px] font-bold tracking-wide text-slate-400 uppercase dark:text-slate-500">
                  {row.dim}
                </div>
                <div className="grid grid-cols-2 gap-2.5 text-xs leading-relaxed">
                  <div className="border-r border-slate-100 pr-2 text-slate-700 dark:border-white/[0.07] dark:text-slate-200">
                    {hideLeft ? <MysteryPill text="待辨析" /> : row.left}
                  </div>
                  <div className="pl-0.5 text-slate-700 dark:text-slate-200">
                    {hideRight ? <MysteryPill text="待辨析" /> : row.right}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // 5. Formula Sandbox
  const hideFormula = quizMasked && visual.hideExpressionInQuiz;
  return (
    <div className="rounded-2xl bg-slate-100/80 p-3.5 dark:bg-white/[0.04]">
      <div className="mb-2 text-[11px] font-medium text-slate-500 dark:text-slate-400">
        {visual.title}
      </div>

      <div className="rounded-xl bg-slate-900 px-3.5 py-2.5 text-center font-mono text-xs leading-relaxed font-semibold text-amber-300 dark:bg-black/50 dark:ring-1 dark:ring-white/10">
        {hideFormula ? (
          <span className="font-sans text-slate-300">先心算选答案，立即揭晓速算公式</span>
        ) : (
          <span className="break-words">{visual.expression}</span>
        )}
      </div>

      <div className="mt-2.5 space-y-1.5">
        {visual.vars.map((v, idx) => (
          <div key={idx} className="flex items-baseline gap-2 text-xs leading-relaxed">
            <span className="shrink-0 rounded-md bg-white px-1.5 py-0.5 font-mono text-[11px] font-bold text-indigo-600 shadow-2xs dark:bg-white/10 dark:text-indigo-300">
              {v.sym}
            </span>
            <span className="text-slate-600 dark:text-slate-300">{v.meaning}</span>
          </div>
        ))}
      </div>

      {!quizMasked && (
        <div className="mt-2.5 border-t border-slate-200/70 pt-2 text-xs font-medium text-emerald-700 dark:border-white/[0.07] dark:text-emerald-300">
          {visual.example}
        </div>
      )}
    </div>
  );
});
