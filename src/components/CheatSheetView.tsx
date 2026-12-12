import { useDeferredValue, useMemo, useState } from 'react';
import { EXAM_CHEATSHEET, SUBJECT_META } from '../data';
import type { SubjectId } from '../types';
import { IconBolt, IconSearch } from './Icons';

export default function CheatSheetView() {
  const [subjectTab, setSubjectTab] = useState<'all' | SubjectId>('all');
  const [search, setSearch] = useState('');
  const deferredSearch = useDeferredValue(search);

  const items = useMemo(() => {
    const q = deferredSearch.trim().toLowerCase();
    return EXAM_CHEATSHEET.filter((item) => {
      if (subjectTab !== 'all' && item.subject !== subjectTab) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.mnemonic.toLowerCase().includes(q) ||
        item.formulaOrRule.toLowerCase().includes(q) ||
        item.pitfall.toLowerCase().includes(q)
      );
    });
  }, [deferredSearch, subjectTab]);

  return (
    <div className="mx-auto max-w-xl px-4 py-4">
      <div className="mb-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
              考前 30 分钟速记锦囊
            </h2>
            <p className="text-xs text-slate-400">全部大题模板与算分公式浓缩版</p>
          </div>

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
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="搜公式或模板：香农、分片、拥塞、PV、银行家、EAT、位示图..."
            className="w-full rounded-2xl bg-white py-2.5 pr-4 pl-10 text-xs text-slate-800 ring-1 ring-slate-200/80 placeholder:text-slate-400 focus:ring-2 focus:ring-indigo-500 focus:outline-none dark:bg-[#111726] dark:text-slate-100 dark:ring-white/[0.08]"
          />
        </div>
      </div>

      <div className="space-y-3">
        {items.map((item) => {
          const subj = SUBJECT_META[item.subject];
          return (
            <div
              key={item.id}
              className="cv-auto rounded-3xl bg-white p-4 ring-1 ring-slate-200/75 sm:p-5 dark:bg-[#111726] dark:ring-white/[0.07]"
            >
              <div className="flex items-center justify-between text-xs">
                <span className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${subj.pillClass}`}>
                  {item.chapterTitle}
                </span>
                <span className="text-[11px] font-bold text-rose-500">{item.tag}</span>
              </div>

              <h3 className="mt-2 text-base font-extrabold text-slate-900 dark:text-white">
                {item.title}
              </h3>

              <div className="mt-2 flex items-start gap-1.5 text-xs font-bold text-amber-700 dark:text-amber-300">
                <IconBolt className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{item.mnemonic}</span>
              </div>

              <pre className="mt-2.5 overflow-x-auto rounded-2xl bg-slate-900 p-3.5 font-mono text-xs leading-relaxed whitespace-pre-wrap text-amber-300 dark:bg-black/50 dark:ring-1 dark:ring-white/10">
                {item.formulaOrRule}
              </pre>

              <p className="mt-2.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                <strong className="text-slate-800 dark:text-slate-100">例：</strong>
                {item.examExample}
              </p>

              <p className="mt-2 border-l-2 border-rose-500 pl-2.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                <strong className="text-rose-600 dark:text-rose-400">防坑：</strong>
                {item.pitfall}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
