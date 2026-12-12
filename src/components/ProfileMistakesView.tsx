import { useMemo, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  Check,
  Copy,
  Download,
  Flame,
  Play,
  RotateCcw,
  Smartphone,
  Star,
  Swords,
  Trash2,
  Upload,
} from 'lucide-react';
import { SUBJECT_META } from '../data';
import { decodeSyncCode, encodeSyncCode, getCardState, getTodayKey } from '../store/progress';
import type { StudyCard, UserProgressData } from '../types';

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

export function ProfileMistakesView({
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
  const [syncMsg, setSyncMsg] = useState<{ ok: boolean; text: string } | null>(null);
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

  const examCountdownDays = useMemo(() => {
    if (!progress.examDate) return null;
    const target = new Date(`${progress.examDate}T00:00:00`);
    if (Number.isNaN(target.getTime())) return null;
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return Math.ceil((target.getTime() - todayStart.getTime()) / (24 * 3600 * 1000));
  }, [progress.examDate]);

  const handleCopySyncCode = async () => {
    try {
      const code = encodeSyncCode(progress);
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setSyncMsg({ ok: true, text: '同步码已复制！发到微信/备忘录即可在手机或电脑端粘贴恢复。' });
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setSyncMsg({ ok: false, text: '复制失败，请使用下方的导出 JSON 文件备份。' });
    }
  };

  const handleDownloadJson = () => {
    const blob = new Blob([JSON.stringify(progress, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `chasenet-backup-${getTodayKey()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleApplyImport = () => {
    try {
      const next = decodeSyncCode(syncInput);
      onImportProgress(next);
      setSyncInput('');
      setSyncMsg({ ok: true, text: '🎉 进度导入成功！错题本与已斩考点已全部同步。' });
    } catch {
      setSyncMsg({ ok: false, text: '同步码或 JSON 格式不正确，请检查是否完整复制。' });
    }
  };

  const activeList =
    vaultTab === 'mistakes'
      ? stats.mistakeCards
      : vaultTab === 'starred'
        ? stats.starredCards
        : stats.choppedCards;

  return (
    <div className="mx-auto max-w-3xl space-y-4 px-3.5 py-3.5 sm:px-5">
      {/* Top Overview & Exam Countdown */}
      <div className="rounded-3xl border border-slate-200/90 bg-white p-4 shadow-2xs sm:p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
                <Flame className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                <span>连续备考 {progress.streakDays} 天</span>
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                今日已刷 <strong>{stats.todayStat.reviewed}</strong> 题 · 今日已斩{' '}
                <strong>{stats.todayStat.chopped}</strong> 题
              </span>
            </div>
            <h2 className="mt-1.5 text-lg font-extrabold text-slate-900 dark:text-white">
              我的期末备考战绩 & 错题本
            </h2>
          </div>

          {/* Exam Date Picker */}
          <label className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800/80">
            <Calendar className="h-4 w-4 text-indigo-500" />
            <span className="font-semibold text-slate-600 dark:text-slate-300">
              {examCountdownDays !== null
                ? examCountdownDays >= 0
                  ? `距期末考 ${examCountdownDays} 天`
                  : '期末已结束'
                : '设定期末日期:'}
            </span>
            <input
              type="date"
              value={progress.examDate ?? ''}
              onChange={(e) => onChangeExamDate(e.target.value)}
              className="bg-transparent font-mono text-xs font-bold text-indigo-600 focus:outline-none dark:text-indigo-400"
            />
          </label>
        </div>

        {/* Two Subject Progress Bars */}
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-2xl bg-indigo-50/60 p-3.5 dark:bg-indigo-500/10">
            <div className="flex items-center justify-between text-xs font-bold text-indigo-900 dark:text-indigo-200">
              <span>🌐 计算机网络（谢希仁）</span>
              <span>
                {stats.cnDone} / {stats.cnTotal}
              </span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-indigo-200/70 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-indigo-600 transition-all"
                style={{
                  width: `${stats.cnTotal > 0 ? Math.round((stats.cnDone / stats.cnTotal) * 100) : 0}%`,
                }}
              />
            </div>
          </div>

          <div className="rounded-2xl bg-emerald-50/60 p-3.5 dark:bg-emerald-500/10">
            <div className="flex items-center justify-between text-xs font-bold text-emerald-900 dark:text-emerald-200">
              <span>⚙️ 操作系统（汤小丹）</span>
              <span>
                {stats.osDone} / {stats.osTotal}
              </span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-emerald-200/70 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-emerald-600 transition-all"
                style={{
                  width: `${stats.osTotal > 0 ? Math.round((stats.osDone / stats.osTotal) * 100) : 0}%`,
                }}
              />
            </div>
          </div>
        </div>

        {/* Round Size Setting */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3.5 text-xs dark:border-slate-800">
          <span className="font-semibold text-slate-600 dark:text-slate-300">
            每组闯关题量（手机碎片时间推荐 15 题/组）：
          </span>
          <div className="inline-flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
            {[10, 15, 25, 40].map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => onChangeDailyGoal(num)}
                className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                  progress.dailyGoal === num
                    ? 'bg-white text-indigo-600 shadow-2xs dark:bg-slate-950 dark:text-indigo-400'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
                }`}
              >
                {num}题
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Vault Sub-Tabs: Mistakes / Starred / Chopped */}
      <div className="rounded-3xl border border-slate-200/90 bg-white p-4 shadow-2xs sm:p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex rounded-2xl bg-slate-100 p-1 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setVaultTab('mistakes')}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                vaultTab === 'mistakes'
                  ? 'bg-white text-rose-600 shadow-2xs dark:bg-slate-950 dark:text-rose-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              📕 错题本 ({stats.mistakeCards.length})
            </button>
            <button
              type="button"
              onClick={() => setVaultTab('starred')}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                vaultTab === 'starred'
                  ? 'bg-white text-amber-600 shadow-2xs dark:bg-slate-950 dark:text-amber-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              ⭐ 重点收藏 ({stats.starredCards.length})
            </button>
            <button
              type="button"
              onClick={() => setVaultTab('chopped')}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                vaultTab === 'chopped'
                  ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-950 dark:text-white'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              ⚔️ 已斩词库 ({stats.choppedCards.length})
            </button>
          </div>

          {vaultTab === 'mistakes' && stats.mistakeCards.length > 0 && (
            <button
              type="button"
              onClick={onStartMistakesBlitz}
              className="inline-flex items-center gap-1.5 rounded-2xl bg-rose-600 px-3.5 py-2 text-xs font-bold text-white shadow-2xs hover:bg-rose-500"
            >
              <Play className="h-3.5 w-3.5 fill-white" />
              <span>错题专项清剿</span>
            </button>
          )}

          {vaultTab === 'starred' && stats.starredCards.length > 0 && (
            <button
              type="button"
              onClick={onStartStarredBlitz}
              className="inline-flex items-center gap-1.5 rounded-2xl bg-amber-500 px-3.5 py-2 text-xs font-bold text-white shadow-2xs hover:bg-amber-400"
            >
              <Play className="h-3.5 w-3.5 fill-white" />
              <span>特训重点收藏</span>
            </button>
          )}
        </div>

        {/* Active Card List */}
        <div className="mt-3.5 divide-y divide-slate-100 dark:divide-slate-800">
          {activeList.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400 dark:text-slate-500">
              {vaultTab === 'mistakes'
                ? '目前没有待攻克的错题，继续保持！'
                : vaultTab === 'starred'
                  ? '闯关时点击右上角星标 ★ 可将难背考点收入此处考前突击'
                  : '闯关时对烂熟考点点击「斩」即可移入已斩库，误斩可随时在此复活'}
            </div>
          ) : (
            activeList.map((card) => {
              const st = getCardState(progress, card.id);
              const subj = SUBJECT_META[card.subject];
              return (
                <div
                  key={card.id}
                  className="flex items-center justify-between gap-2 py-3 first:pt-1 last:pb-1"
                >
                  <button
                    type="button"
                    onClick={() => onInspectCard(card)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ring-1 ring-inset ${subj.badgeClass}`}
                      >
                        {subj.shortName}
                      </span>
                      <span className="truncate text-xs font-bold text-slate-800 sm:text-sm dark:text-slate-100">
                        {card.term}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
                      {vaultTab === 'mistakes'
                        ? `累计答错 ${st.wrongCount} 次 · 点击复盘图解与坑点`
                        : card.intuition}
                    </p>
                  </button>

                  {vaultTab === 'chopped' && (
                    <button
                      type="button"
                      onClick={() => onUnchopCard(card.id)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-slate-100 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
                    >
                      <RotateCcw className="h-3 w-3" />
                      <span>复活</span>
                    </button>
                  )}

                  {vaultTab === 'mistakes' && (
                    <button
                      type="button"
                      onClick={() => onClearMistake(card.id)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-emerald-50 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-500/15 dark:text-emerald-300"
                    >
                      <Check className="h-3 w-3" />
                      <span>已吃透移出</span>
                    </button>
                  )}

                  {vaultTab === 'starred' && (
                    <Star className="h-4 w-4 shrink-0 fill-amber-400 text-amber-400" />
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Cross-Device Progress Sync (Mobile <-> Desktop) & Mobile PWA Tip */}
      <div className="rounded-3xl border border-slate-200/90 bg-white p-4 shadow-2xs sm:p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900 dark:text-white">
          <Smartphone className="h-4 w-4 text-indigo-500" />
          <span>手机 ⇄ 电脑进度同步 & 主屏幕 App 模式</span>
        </div>
        <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
          免登录自动保存在本地浏览器。想把手机上刷完的进度同步到电脑（或反之），一键复制同步码粘贴即可；在手机 Safari / Chrome 点击「分享 → 添加到主屏幕」可全屏沉浸刷题。
        </p>

        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleCopySyncCode}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-indigo-500"
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? '已复制同步码' : '一键复制进度同步码'}</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadJson}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
          >
            <Download className="h-3.5 w-3.5" />
            <span>导出 JSON 备份</span>
          </button>
        </div>

        <div className="mt-3 flex gap-2">
          <input
            type="text"
            value={syncInput}
            onChange={(e) => setSyncInput(e.target.value)}
            placeholder="在此粘贴另一台设备复制的 CHASENET1:... 同步码或 JSON"
            className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-100"
          />
          <button
            type="button"
            disabled={!syncInput.trim()}
            onClick={handleApplyImport}
            className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white disabled:opacity-40 hover:bg-emerald-500"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>恢复进度</span>
          </button>
        </div>

        {syncMsg && (
          <p
            className={`mt-2 flex items-center gap-1.5 text-xs font-medium ${
              syncMsg.ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            <span>{syncMsg.text}</span>
          </p>
        )}

        {/* Danger Zone Reset */}
        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
          <span className="text-slate-400 dark:text-slate-500">清空本地学习记录重头二刷：</span>
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1 text-slate-400 hover:text-rose-600"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>重置进度</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onResetProgress();
                  setConfirmReset(false);
                }}
                className="rounded-lg bg-rose-600 px-2.5 py-1 font-bold text-white"
              >
                确认清空
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="rounded-lg bg-slate-100 px-2.5 py-1 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
              >
                取消
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Unused Swords icon silence helper removed; keep clean */}
      <div className="pb-2 text-center text-[11px] text-slate-400 dark:text-slate-600">
        <span className="inline-flex items-center gap-1">
          <Swords className="h-3 w-3" />
          <span>Chasenet · 祝你计网与操作系统期末高分稳过</span>
        </span>
      </div>
    </div>
  );
}
