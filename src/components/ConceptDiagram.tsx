import { ArrowDown, ArrowLeft, ArrowLeftRight, ArrowRight, Eye, Sparkles } from 'lucide-react';
import type { ConceptVisual, StructureField } from '../types';

interface ConceptDiagramProps {
  visual: ConceptVisual;
  quizMasked: boolean;
}

const TONE_MAP: Record<
  NonNullable<StructureField['tone']>,
  string
> = {
  indigo:
    'border-indigo-200 bg-indigo-50/80 text-indigo-900 dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-200',
  sky: 'border-sky-200 bg-sky-50/80 text-sky-900 dark:border-sky-500/30 dark:bg-sky-500/10 dark:text-sky-200',
  emerald:
    'border-emerald-200 bg-emerald-50/80 text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200',
  amber:
    'border-amber-200 bg-amber-50/80 text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200',
  rose: 'border-rose-200 bg-rose-50/80 text-rose-900 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200',
  slate:
    'border-slate-200 bg-slate-100/80 text-slate-800 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200',
};

function MaskedBadge({ label = '关键考点待揭晓 · 请选下方答案' }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-indigo-400/70 bg-indigo-500/10 px-2.5 py-1 text-xs font-medium text-indigo-700 dark:border-indigo-400/50 dark:bg-indigo-500/15 dark:text-indigo-300">
      <Eye className="h-3.5 w-3.5 shrink-0" />
      <span>{label}</span>
    </span>
  );
}

export function ConceptDiagram({ visual, quizMasked }: ConceptDiagramProps) {
  if (visual.kind === 'sequence') {
    return (
      <div className="rounded-2xl border border-slate-200/90 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-900/60">
        <div className="mb-2.5 flex items-center justify-between gap-2 text-[11px] font-medium text-slate-500 dark:text-slate-400">
          <span className="flex items-center gap-1">
            <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
            <span>时序交互图解 · {visual.caption}</span>
          </span>
        </div>

        <div className="mb-2.5 grid grid-cols-2 gap-2">
          <div className="rounded-xl bg-indigo-600/10 px-3 py-1.5 text-center text-xs font-semibold text-indigo-800 ring-1 ring-indigo-500/20 dark:bg-indigo-500/15 dark:text-indigo-200">
            {visual.leftActor}
          </div>
          <div className="rounded-xl bg-sky-600/10 px-3 py-1.5 text-center text-xs font-semibold text-sky-800 ring-1 ring-sky-500/20 dark:bg-sky-500/15 dark:text-sky-200">
            {visual.rightActor}
          </div>
        </div>

        <div className="space-y-2">
          {visual.steps.map((step, idx) => {
            const masked = quizMasked && step.hideInQuiz;
            return (
              <div
                key={idx}
                className={`rounded-xl border px-3 py-2 text-xs transition-all ${
                  step.highlight && !quizMasked
                    ? 'border-emerald-400/70 bg-emerald-50/90 shadow-xs dark:border-emerald-500/40 dark:bg-emerald-500/10'
                    : 'border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900/90'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                      step.dir === 'right'
                        ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300'
                        : step.dir === 'left'
                          ? 'bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300'
                          : 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300'
                    }`}
                  >
                    {step.dir === 'right' ? (
                      <ArrowRight className="h-3.5 w-3.5" />
                    ) : step.dir === 'left' ? (
                      <ArrowLeft className="h-3.5 w-3.5" />
                    ) : (
                      <ArrowLeftRight className="h-3.5 w-3.5" />
                    )}
                  </span>

                  <div className="min-w-0 flex-1">
                    {masked ? (
                      <MaskedBadge label="此处交互参数 / 状态待你揭晓 [ ? ]" />
                    ) : (
                      <p className="font-medium leading-snug text-slate-800 dark:text-slate-100">
                        {step.label}
                      </p>
                    )}
                  </div>
                </div>

                {!masked && (step.leftState || step.rightState) && (
                  <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1 border-t border-slate-100 pt-1 text-[11px] dark:border-slate-800">
                    <span className="font-mono text-indigo-600 dark:text-indigo-300">
                      {step.leftState ? `左端: ${step.leftState}` : ''}
                    </span>
                    <span className="font-mono text-sky-600 dark:text-sky-300">
                      {step.rightState ? `右端: ${step.rightState}` : ''}
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (visual.kind === 'structure') {
    return (
      <div className="rounded-2xl border border-slate-200/90 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-900/60">
        <div className="mb-2.5 flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
          <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
          <span>结构透视图 · {visual.caption}</span>
        </div>

        <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
          {visual.fields.map((field, idx) => {
            const masked = quizMasked && field.hideInQuiz;
            const toneClass = TONE_MAP[field.tone ?? 'slate'];
            return (
              <div
                key={idx}
                className={`rounded-xl border px-3 py-2 transition-all ${toneClass} ${
                  visual.fields.length % 2 === 1 && idx === visual.fields.length - 1
                    ? 'sm:col-span-2'
                    : ''
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold">{field.name}</span>
                  {field.size && !masked && (
                    <span className="rounded-md bg-white/75 px-1.5 py-0.5 font-mono text-[11px] font-semibold shadow-2xs dark:bg-slate-950/50">
                      {field.size}
                    </span>
                  )}
                </div>
                <div className="mt-1 text-[11px] opacity-90">
                  {masked ? <MaskedBadge label="[ ? 待选出正确结构特性 ]" /> : field.detail}
                </div>
              </div>
            );
          })}
        </div>

        {visual.footerNote && !quizMasked && (
          <p className="mt-2 rounded-lg bg-slate-200/60 px-2.5 py-1.5 text-[11px] font-medium text-slate-700 dark:bg-slate-800/80 dark:text-slate-300">
            📌 {visual.footerNote}
          </p>
        )}
      </div>
    );
  }

  if (visual.kind === 'flow') {
    return (
      <div className="rounded-2xl border border-slate-200/90 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-900/60">
        <div className="mb-2.5 flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
          <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
          <span>机制状态流转图 · {visual.caption}</span>
        </div>

        <div className="space-y-1.5">
          {visual.nodes.map((node, idx) => {
            const masked = quizMasked && node.hideInQuiz;
            return (
              <div key={idx}>
                <div
                  className={`rounded-xl border px-3 py-2 text-xs transition-all ${
                    node.highlight && !quizMasked
                      ? 'border-emerald-400/70 bg-emerald-50/90 dark:border-emerald-500/40 dark:bg-emerald-500/10'
                      : 'border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900/90'
                  }`}
                >
                  {masked ? (
                    <MaskedBadge label="关键流转节点 / 禁区规则待揭晓 [ ? ]" />
                  ) : (
                    <>
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <span className="font-bold text-slate-800 dark:text-slate-100">
                          {node.title}
                        </span>
                        {node.badge && (
                          <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
                            {node.badge}
                          </span>
                        )}
                      </div>
                      {node.detail && (
                        <p className="mt-1 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                          {node.detail}
                        </p>
                      )}
                      {node.warning && (
                        <p className="mt-1 rounded-md bg-rose-50 px-2 py-1 text-[11px] font-semibold text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">
                          ⚠️ {node.warning}
                        </p>
                      )}
                    </>
                  )}
                </div>
                {idx < visual.nodes.length - 1 && (
                  <div className="flex justify-center py-0.5 text-slate-400 dark:text-slate-600">
                    <ArrowDown className="h-3.5 w-3.5" />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (visual.kind === 'compare') {
    return (
      <div className="rounded-2xl border border-slate-200/90 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-900/60">
        <div className="mb-2.5 flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
          <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
          <span>双栏辨析图 · {visual.caption}</span>
        </div>

        <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-white dark:border-slate-800 dark:bg-slate-900/90">
          <div className="grid grid-cols-12 border-b border-slate-200 bg-slate-100/80 text-[11px] font-bold dark:border-slate-800 dark:bg-slate-800/80">
            <div className="col-span-3 px-2.5 py-2 text-slate-500 dark:text-slate-400">维度</div>
            <div className="col-span-4 border-l border-slate-200 px-2.5 py-2 text-indigo-700 dark:border-slate-700 dark:text-indigo-300">
              {visual.leftTitle}
            </div>
            <div className="col-span-5 border-l border-slate-200 px-2.5 py-2 text-emerald-700 dark:border-slate-700 dark:text-emerald-300">
              {visual.rightTitle}
            </div>
          </div>

          {visual.rows.map((row, idx) => {
            const hideLeft = quizMasked && row.hideSideInQuiz === 'left';
            const hideRight = quizMasked && row.hideSideInQuiz === 'right';
            return (
              <div
                key={idx}
                className="grid grid-cols-12 border-b border-slate-100 text-[11px] last:border-b-0 dark:border-slate-800/80"
              >
                <div className="col-span-3 flex items-center bg-slate-50/60 px-2.5 py-2 font-semibold text-slate-600 dark:bg-slate-900/50 dark:text-slate-400">
                  {row.dim}
                </div>
                <div className="col-span-4 border-l border-slate-100 px-2.5 py-2 leading-snug text-slate-700 dark:border-slate-800 dark:text-slate-200">
                  {hideLeft ? <MaskedBadge label="[ ? 待辨析 ]" /> : row.left}
                </div>
                <div className="col-span-5 border-l border-slate-100 px-2.5 py-2 leading-snug text-slate-700 dark:border-slate-800 dark:text-slate-200">
                  {hideRight ? <MaskedBadge label="[ ? 待辨析 ]" /> : row.right}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // visual.kind === 'formula'
  const hideFormula = quizMasked && visual.hideExpressionInQuiz;
  return (
    <div className="rounded-2xl border border-slate-200/90 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-900/60">
      <div className="mb-2 flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
        <Sparkles className="h-3.5 w-3.5 text-amber-500" />
        <span>期末计算沙盘 · {visual.title}</span>
      </div>

      <div className="rounded-xl border border-indigo-200/80 bg-indigo-950 px-3.5 py-2.5 text-center font-mono text-xs font-semibold text-amber-300 shadow-xs dark:border-indigo-500/30">
        {hideFormula ? (
          <span className="text-indigo-200">🧮 核心计算关系式待揭晓 · 先试着口算下题！</span>
        ) : (
          <span className="break-words">{visual.expression}</span>
        )}
      </div>

      <div className="mt-2 space-y-1">
        {visual.vars.map((v, idx) => (
          <div key={idx} className="flex items-baseline gap-2 text-[11px]">
            <span className="shrink-0 rounded-md bg-slate-200/80 px-1.5 py-0.5 font-mono font-bold text-slate-800 dark:bg-slate-800 dark:text-indigo-300">
              {v.sym}
            </span>
            <span className="text-slate-600 dark:text-slate-300">{v.meaning}</span>
          </div>
        ))}
      </div>

      {!quizMasked && (
        <div className="mt-2 rounded-lg border border-emerald-200/80 bg-emerald-50/80 px-2.5 py-1.5 text-[11px] font-medium text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200">
          ⚡ 速算示范：{visual.example}
        </div>
      )}
    </div>
  );
}
