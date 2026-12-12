import { useMemo, useState } from 'react';
import { AlertTriangle, Calculator, CheckCircle2, Search } from 'lucide-react';
import { EXAM_CHEATSHEET, SUBJECT_META } from '../data';
import type { SubjectId } from '../types';

export function CheatSheetView() {
  const [subjectTab, setSubjectTab] = useState<'all' | SubjectId>('all');
  const [search, setSearch] = useState('');

  const items = useMemo(() => {
    const q = search.trim().toLowerCase();
    return EXAM_CHEATSHEET.filter((item) => {
      if (subjectTab !== 'all' && item.subject !== subjectTab) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.formulaOrRule.toLowerCase().includes(q) ||
        item.explanation.toLowerCase().includes(q) ||
        item.pitfall.toLowerCase().includes(q)
      );
    });
  }, [search, subjectTab]);

  return (
    <div className="mx-auto max-w-3xl px-3.5 py-3.5 sm:px-5">
      <div className="mb-4 rounded-3xl border border-slate-200/90 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-1.5 text-base font-extrabold text-slate-900 sm:text-lg dark:text-white">
              <Calculator className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
              <span>期末考前急救公式 & 大题模板锦囊</span>
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              进考场前 30 分钟必扫一遍的高频算分公式、答题规范与防错红线
            </p>
          </div>

          <div className="inline-flex rounded-2xl bg-slate-100 p-1 dark:bg-slate-800">
            {(
              [
                { id: 'all', label: '全部锦囊' },
                { id: 'network', label: '🌐 计网公式' },
                { id: 'os', label: '⚙️ OS 模板' },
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

        <div className="relative mt-3">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="快速定位公式：如 香农、分片、拥塞、PV、银行家、EAT、位示图、磁盘..."
            className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-2.5 pr-4 pl-10 text-xs text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-100 dark:focus:bg-slate-900"
          />
        </div>
      </div>

      <div className="space-y-3">
        {items.map((item) => {
          const subj = SUBJECT_META[item.subject];
          return (
            <div
              key={item.id}
              className="rounded-3xl border border-slate-200/90 bg-white p-4 shadow-2xs sm:p-5 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ring-1 ring-inset ${subj.badgeClass}`}
                  >
                    {subj.shortName} · {item.chapterTitle}
                  </span>
                  <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-bold text-rose-600 dark:bg-rose-500/15 dark:text-rose-300">
                    {item.tag}
                  </span>
                </div>
              </div>

              <h3 className="mt-2 text-base font-extrabold text-slate-900 dark:text-white">
                {item.title}
              </h3>

              {/* Monospaced Formula Board */}
              <pre className="mt-2.5 overflow-x-auto rounded-2xl bg-slate-950 p-3.5 font-mono text-xs leading-relaxed whitespace-pre-wrap text-amber-300 shadow-inner dark:border dark:border-slate-800">
                {item.formulaOrRule}
              </pre>

              <p className="mt-2.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {item.explanation}
              </p>

              <div className="mt-2.5 rounded-2xl border border-emerald-200/70 bg-emerald-50/70 p-3 text-xs text-emerald-950 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200">
                <div className="flex items-start gap-1.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <span>
                    <strong>真题速算示范：</strong>
                    {item.examExample}
                  </span>
                </div>
              </div>

              <div className="mt-2 rounded-2xl border border-rose-200/70 bg-rose-50/70 p-3 text-xs text-rose-950 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200">
                <div className="flex items-start gap-1.5">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
                  <span>
                    <strong>考场防坑红线：</strong>
                    {item.pitfall}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
