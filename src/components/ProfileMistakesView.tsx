import { useMemo, useState } from 'react';
import { SUBJECT_META } from '../data';
import { decodeSyncCode, encodeSyncCode, getCardState, getTodayKey } from '../store/progress';
import type { StudyCard, UserProgressData } from '../types';
import { IconCheck, IconStar, IconUndo } from './Icons';

interface ProfileMistakesViewProps {
  allCards: StudyCard[];
  progress: UserProgressData;
  onStartMistakesBlitz: () => void;
  onStartStarredBlitz: () => void;
  onInspectCard: (card: StudyCard) => void;
  onUnchopCard: (cardId: string) => void;
  onClearMistake: (cardId: string) => void;
  onChangeDailyGoal: (goal: number) => void;
  onChangeExamDate: (dateStr: string) => void;
  onImportProgress: (next: UserProgressData) => void;
  onResetProgress: () => void;
}

export default function ProfileMistakesView({
  allCards,
  progress,
  onStartMistakesBlitz,
  onStartStarredBlitz,
  onInspectCard,
  onUnchopCard,
  onClearMistake,
  onChangeDailyGoal,
  onChangeExamDate,
  onImportProgress,
  onResetProgress,
}: ProfileMistakesViewProps) {
  const [vaultTab, setVaultTab] = useState<'mistakes' | 'starred' | 'chopped'>('mistakes');
  const [syncInput, setSyncInput] = useState('');
  const [copied, setCopied] = useState(false);
  const [syncMsg, setSyncMsg] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const stats = useMemo(() => {
    const today = getTodayKey();
    const todayStat = progress.dailyStats[today] ?? { reviewed: 0, chopped: 0, correct: 0 };

    const mistakeCards: StudyCard[] = [];
    const starredCards: StudyCard[] = [];
    const choppedCards: StudyCard[] = [];

    let cnDone = 0;
    let cnTotal = 0;
    let osDone = 0;
    let osTotal = 0;

    for (const c of allCards) {
      const st = getCardState(progress, c.id);
      if (c.subject === 'network') {
        cnTotal++;
        if (st.status === 'mastered' || st.status === 'chopped') cnDone++;
      } else {
        osTotal++;
        if (st.status === 'mastered' || st.status === 'chopped') osDone++;
      }
      if (st.inMistakeBook) mistakeCards.push(c);
      if (st.starred) starredCards.push(c);
      if (st.status === 'chopped') choppedCards.push(c);
    }

    mistakeCards.sort(
      (a, b) => getCardState(progress, b.id).wrongCount - getCardState(progress, a.id).wrongCount
    );

    return {
      todayStat,
      mistakeCards,
      starredCards,
      choppedCards,
      cnDone,
      cnTotal,
      osDone,
      osTotal,
    };
  }, [allCards, progress]);

  const examDays = useMemo(() => {
    if (!progress.examDate) return null;
    const target = new Date(`${progress.examDate}T00:00:00`);
    if (Number.isNaN(target.getTime())) return null;
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return Math.ceil((target.getTime() - todayStart.getTime()) / 86400000);
  }, [progress.examDate]);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(encodeSyncCode(progress));
      setCopied(true);
      setSyncMsg('同步码已复制，发到手机或电脑粘贴即可同步');
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setSyncMsg('复制失败，请检查浏览器剪贴板权限');
    }
  };

  const handleImport = () => {
    try {
      onImportProgress(decodeSyncCode(syncInput));
      setSyncInput('');
      setSyncMsg('进度同步成功');
    } catch {
      setSyncMsg('同步码格式有误，请完整复制后重试');
    }
  };

  const activeList =
    vaultTab === 'mistakes'
      ? stats.mistakeCards
      : vaultTab === 'starred'
        ? stats.starredCards
        : stats.choppedCards;

  return (
    <div className="mx-auto max-w-xl space-y-3.5 px-4 py-4">
      {/* Clean Stats Card */}
      <div className="rounded-3xl bg-white p-5 ring-1 ring-slate-200/75 dark:bg-[#111726] dark:ring-white/[0.07]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">备考总览</h2>
            <p className="mt-0.5 text-xs text-slate-400">
              今日已刷 {stats.todayStat.reviewed} 题 · 已斩 {stats.todayStat.chopped} 题
            </p>
          </div>

          <label className="flex items-center gap-1.5 rounded-xl bg-slate-100 px-3 py-1.5 text-xs dark:bg-white/[0.06]">
            <span className="text-slate-500 dark:text-slate-400">
              {examDays !== null && examDays >= 0 ? `距考试 ${examDays} 天` : '考试日'}
            </span>
            <input
              type="date"
              value={progress.examDate ?? ''}
              onChange={(e) => onChangeExamDate(e.target.value)}
              className="bg-transparent font-mono text-xs font-bold text-indigo-600 focus:outline-none dark:text-indigo-400"
            />
          </label>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <div className="rounded-2xl bg-slate-50 p-3.5 dark:bg-white/[0.04]">
            <div className="flex justify-between text-xs font-bold">
              <span>计网</span>
              <span className="text-indigo-600 dark:text-indigo-400">
                {stats.cnDone}/{stats.cnTotal}
              </span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
              <div
                className="h-full rounded-full bg-indigo-500"
                style={{ width: `${Math.round((stats.cnDone / stats.cnTotal) * 100)}%` }}
              />
            </div>
          </div>

          <div className="rounded-2xl bg-slate-50 p-3.5 dark:bg-white/[0.04]">
            <div className="flex justify-between text-xs font-bold">
              <span>操作系统</span>
              <span className="text-emerald-600 dark:text-emerald-400">
                {stats.osDone}/{stats.osTotal}
              </span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
              <div
                className="h-full rounded-full bg-emerald-500"
                style={{ width: `${Math.round((stats.osDone / stats.osTotal) * 100)}%` }}
              />
            </div>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3.5 text-xs dark:border-white/[0.06]">
          <span className="text-slate-500 dark:text-slate-400">每组题量</span>
          <div className="inline-flex rounded-xl bg-slate-100 p-0.5 dark:bg-white/[0.06]">
            {[10, 15, 25, 40].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => onChangeDailyGoal(n)}
                className={`rounded-[10px] px-2.5 py-1 font-bold transition ${
                  progress.dailyGoal === n
                    ? 'bg-white text-indigo-600 shadow-2xs dark:bg-white/15 dark:text-white'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {n}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Mistakes / Starred / Chopped */}
      <div className="rounded-3xl bg-white p-4 ring-1 ring-slate-200/75 sm:p-5 dark:bg-[#111726] dark:ring-white/[0.07]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex rounded-xl bg-slate-100 p-0.5 dark:bg-white/[0.06]">
            <button
              type="button"
              onClick={() => setVaultTab('mistakes')}
              className={`rounded-[10px] px-3 py-1.5 text-xs font-bold transition ${
                vaultTab === 'mistakes'
                  ? 'bg-white text-rose-600 shadow-2xs dark:bg-white/15 dark:text-rose-300'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              错题 ({stats.mistakeCards.length})
            </button>
            <button
              type="button"
              onClick={() => setVaultTab('starred')}
              className={`rounded-[10px] px-3 py-1.5 text-xs font-bold transition ${
                vaultTab === 'starred'
                  ? 'bg-white text-amber-600 shadow-2xs dark:bg-white/15 dark:text-amber-300'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              收藏 ({stats.starredCards.length})
            </button>
            <button
              type="button"
              onClick={() => setVaultTab('chopped')}
              className={`rounded-[10px] px-3 py-1.5 text-xs font-bold transition ${
                vaultTab === 'chopped'
                  ? 'bg-white text-slate-900 shadow-2xs dark:bg-white/15 dark:text-white'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              已斩 ({stats.choppedCards.length})
            </button>
          </div>

          {vaultTab === 'mistakes' && stats.mistakeCards.length > 0 && (
            <button
              type="button"
              onClick={onStartMistakesBlitz}
              className="rounded-xl bg-rose-600 px-3.5 py-1.5 text-xs font-bold text-white"
            >
              专刷错题
            </button>
          )}
          {vaultTab === 'starred' && stats.starredCards.length > 0 && (
            <button
              type="button"
              onClick={onStartStarredBlitz}
              className="rounded-xl bg-amber-500 px-3.5 py-1.5 text-xs font-bold text-white"
            >
              专刷收藏
            </button>
          )}
        </div>

        <div className="mt-3 divide-y divide-slate-100 dark:divide-white/[0.06]">
          {activeList.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-400">
              {vaultTab === 'mistakes'
                ? '暂无错题，保持手感'
                : vaultTab === 'starred'
                  ? '点击题目右上角星标即可收藏重点'
                  : '点击「斩」可把已烂熟的题移入此处'}
            </p>
          ) : (
            activeList.map((card) => {
              const st = getCardState(progress, card.id);
              const subj = SUBJECT_META[card.subject];
              return (
                <div key={card.id} className="flex items-center justify-between gap-2 py-3">
                  <button
                    type="button"
                    onClick={() => onInspectCard(card)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${subj.pillClass}`}
                      >
                        {subj.shortName}
                      </span>
                      <span className="truncate text-xs font-bold text-slate-800 sm:text-sm dark:text-slate-100">
                        {card.term}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-[11px] text-slate-400">
                      {vaultTab === 'mistakes' ? `答错 ${st.wrongCount} 次 · ${card.mnemonic}` : card.mnemonic}
                    </p>
                  </button>

                  {vaultTab === 'chopped' && (
                    <button
                      type="button"
                      onClick={() => onUnchopCard(card.id)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-600 dark:bg-white/[0.07] dark:text-slate-300"
                    >
                      <IconUndo className="h-3 w-3" />
                      <span>恢复</span>
                    </button>
                  )}

                  {vaultTab === 'mistakes' && (
                    <button
                      type="button"
                      onClick={() => onClearMistake(card.id)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-emerald-500/10 px-2.5 py-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300"
                    >
                      <IconCheck className="h-3 w-3" />
                      <span>移出</span>
                    </button>
                  )}

                  {vaultTab === 'starred' && (
                    <IconStar className="h-4 w-4 shrink-0 fill-amber-400 text-amber-400" />
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Sync & Reset */}
      <div className="rounded-3xl bg-white p-5 ring-1 ring-slate-200/75 dark:bg-[#111726] dark:ring-white/[0.07]">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">手机 ⇄ 电脑同步</h3>
          <button
            type="button"
            onClick={handleCopyCode}
            className="rounded-xl bg-indigo-500/10 px-3 py-1.5 text-xs font-bold text-indigo-600 dark:text-indigo-300"
          >
            {copied ? '已复制' : '复制同步码'}
          </button>
        </div>

        <div className="mt-3 flex gap-2">
          <input
            type="text"
            value={syncInput}
            onChange={(e) => setSyncInput(e.target.value)}
            placeholder="粘贴另一台设备的同步码恢复进度"
            className="min-w-0 flex-1 rounded-xl bg-slate-50 px-3 py-2 text-xs ring-1 ring-slate-200/80 focus:ring-2 focus:ring-indigo-500 focus:outline-none dark:bg-white/[0.04] dark:ring-white/10"
          />
          <button
            type="button"
            disabled={!syncInput.trim()}
            onClick={handleImport}
            className="shrink-0 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white disabled:opacity-40"
          >
            恢复
          </button>
        </div>

        {syncMsg && <p className="mt-2 text-xs text-indigo-600 dark:text-indigo-400">{syncMsg}</p>}

        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs dark:border-white/[0.06]">
          <span className="text-slate-400">添加到手机主屏幕可离线全屏使用</span>
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="text-slate-400 hover:text-rose-500"
            >
              重置记录
            </button>
          ) : (
            <span className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  onResetProgress();
                  setConfirmReset(false);
                }}
                className="font-bold text-rose-600"
              >
                确认清空
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="text-slate-400"
              >
                取消
              </button>
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
