import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BookMarked, Calculator, Flame, Layers, Moon, Sun, Swords } from 'lucide-react';
import { ALL_CARDS } from './data';
import {
  applyAnswerResult,
  applyChopCard,
  applyTheme,
  buildSessionQueue,
  clearCardMistake,
  createInitialProgress,
  getCardState,
  loadInitialTheme,
  loadProgress,
  restoreCardState,
  saveProgress,
  toggleCardStar,
  unchopCard,
  type SessionFilter,
  type ThemeMode,
} from './store/progress';
import type { CardProgress, StudyCard, SubjectId, UserProgressData } from './types';
import { CardDetailModal } from './components/CardDetailModal';
import { ChaptersView } from './components/ChaptersView';
import { CheatSheetView } from './components/CheatSheetView';
import { ProfileMistakesView } from './components/ProfileMistakesView';
import { StudyArena } from './components/StudyArena';

type ActiveTab = 'study' | 'chapters' | 'cheatsheet' | 'profile';

export function App() {
  const [theme, setTheme] = useState<ThemeMode>(() => loadInitialTheme());
  const [progress, setProgress] = useState<UserProgressData>(() => loadProgress());
  const progressRef = useRef(progress);
  progressRef.current = progress;

  const [activeTab, setActiveTab] = useState<ActiveTab>('study');
  const [sessionFilter, setSessionFilter] = useState<SessionFilter>(() => ({
    mode: 'daily',
    subject: loadProgress().preferredSubject,
  }));
  const [sessionVersion, setSessionVersion] = useState(0);
  const [inspectedCard, setInspectedCard] = useState<StudyCard | null>(null);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  const buildQueue = useCallback(
    (filter: SessionFilter) => {
      return buildSessionQueue(ALL_CARDS, progressRef.current, filter);
    },
    []
  );

  const handleAnswer = useCallback((cardId: string, isCorrect: boolean) => {
    setProgress((prev) => applyAnswerResult(prev, cardId, isCorrect));
  }, []);

  const handleChop = useCallback((cardId: string): CardProgress => {
    const prevCardState = getCardState(progressRef.current, cardId);
    setProgress((prev) => applyChopCard(prev, cardId).next);
    return prevCardState;
  }, []);

  const handleUndoChop = useCallback((cardId: string, restored: CardProgress) => {
    setProgress((prev) => restoreCardState(prev, cardId, restored));
  }, []);

  const handleUnchop = useCallback((cardId: string) => {
    setProgress((prev) => unchopCard(prev, cardId));
  }, []);

  const handleToggleStar = useCallback((cardId: string) => {
    setProgress((prev) => toggleCardStar(prev, cardId));
  }, []);

  const handleClearMistake = useCallback((cardId: string) => {
    setProgress((prev) => clearCardMistake(prev, cardId));
  }, []);

  const handleChangeDailySubject = useCallback((subj: 'all' | SubjectId) => {
    setProgress((prev) => ({ ...prev, preferredSubject: subj }));
    setSessionFilter({ mode: 'daily', subject: subj });
    setSessionVersion((v) => v + 1);
  }, []);

  const handleStartChapterBlitz = useCallback((chapterId: string, title: string) => {
    setSessionFilter({
      mode: 'chapter',
      chapterId,
      title: `章节突击 · ${title}`,
    });
    setSessionVersion((v) => v + 1);
    setActiveTab('study');
    window.scrollTo({ top: 0 });
  }, []);

  const handleStartMistakesBlitz = useCallback(() => {
    setSessionFilter({
      mode: 'mistakes',
      title: '错题本专项清剿',
    });
    setSessionVersion((v) => v + 1);
    setActiveTab('study');
    window.scrollTo({ top: 0 });
  }, []);

  const handleStartStarredBlitz = useCallback(() => {
    setSessionFilter({
      mode: 'starred',
      title: '重点收藏考点特训',
    });
    setSessionVersion((v) => v + 1);
    setActiveTab('study');
    window.scrollTo({ top: 0 });
  }, []);

  const handleExitSpecialSession = useCallback(() => {
    setSessionFilter({
      mode: 'daily',
      subject: progressRef.current.preferredSubject,
    });
    setSessionVersion((v) => v + 1);
  }, []);

  const mistakeCount = useMemo(() => {
    let count = 0;
    for (const c of ALL_CARDS) {
      if (getCardState(progress, c.id).inMistakeBook) count++;
    }
    return count;
  }, [progress]);

  const navItems: Array<{
    id: ActiveTab;
    label: string;
    icon: typeof Swords;
    badge?: number;
  }> = [
    { id: 'study', label: '百词斩闯关', icon: Swords },
    { id: 'chapters', label: '章节词典', icon: Layers },
    { id: 'cheatsheet', label: '期末锦囊', icon: Calculator },
    { id: 'profile', label: '错题·我的', icon: BookMarked, badge: mistakeCount },
  ];

  return (
    <div className="flex min-h-[100dvh] flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Sticky Top Header */}
      <header className="pt-safe sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-950/85">
        <div className="mx-auto flex h-13 max-w-5xl items-center justify-between px-4">
          {/* Brand */}
          <button
            type="button"
            onClick={() => setActiveTab('study')}
            className="flex items-center gap-2.5 text-left"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-sky-500 text-white shadow-xs">
              <Swords className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-black tracking-tight text-slate-900 dark:text-white">
                  Chasenet
                </span>
                <span className="rounded-md bg-indigo-50 px-1.5 py-0.5 text-[10px] font-bold text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
                  期末版
                </span>
              </div>
              <p className="hidden text-[10px] text-slate-500 sm:block dark:text-slate-400">
                谢希仁《计网》& 汤小丹《OS》图解闯关
              </p>
            </div>
          </button>

          {/* Desktop Navigation Pills */}
          <nav className="hidden items-center gap-1 md:flex">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`relative inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
                    active
                      ? 'bg-indigo-600 text-white shadow-2xs'
                      : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800/70'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{item.label}</span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span
                      className={`rounded-full px-1.5 py-0.2 text-[10px] font-extrabold ${
                        active ? 'bg-white text-indigo-700' : 'bg-rose-500 text-white'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right Streak + Theme Toggle */}
          <div className="flex items-center gap-2">
            <div
              className="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-2.5 py-1.5 text-xs font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-200"
              title="连续备考打卡天数"
            >
              <Flame className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
              <span>{progress.streakDays}天</span>
            </div>

            <button
              type="button"
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              aria-label="切换深浅色主题"
              title="切换夜间护眼模式"
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area (leaves bottom space for mobile tab bar) */}
      <main className="flex-1 pb-20 md:pb-8">
        {activeTab === 'study' && (
          <StudyArena
            allCards={ALL_CARDS}
            progress={progress}
            sessionFilter={sessionFilter}
            sessionVersion={sessionVersion}
            onChangeDailySubject={handleChangeDailySubject}
            onExitSpecialSession={handleExitSpecialSession}
            onAnswer={handleAnswer}
            onChop={handleChop}
            onUndoChop={handleUndoChop}
            onToggleStar={handleToggleStar}
            onStartNewRound={() => setSessionVersion((v) => v + 1)}
            onGoToChapters={() => setActiveTab('chapters')}
            onStartMistakesBlitz={handleStartMistakesBlitz}
            buildQueue={buildQueue}
          />
        )}

        {activeTab === 'chapters' && (
          <ChaptersView
            allCards={ALL_CARDS}
            progress={progress}
            onStartChapterBlitz={handleStartChapterBlitz}
            onInspectCard={(c) => setInspectedCard(c)}
          />
        )}

        {activeTab === 'cheatsheet' && <CheatSheetView />}

        {activeTab === 'profile' && (
          <ProfileMistakesView
            allCards={ALL_CARDS}
            progress={progress}
            onStartMistakesBlitz={handleStartMistakesBlitz}
            onStartStarredBlitz={handleStartStarredBlitz}
            onInspectCard={(c) => setInspectedCard(c)}
            onUnchopCard={handleUnchop}
            onClearMistake={handleClearMistake}
            onChangeDailyGoal={(goal) => {
              setProgress((prev) => ({ ...prev, dailyGoal: goal }));
              if (sessionFilter.mode === 'daily') {
                setSessionVersion((v) => v + 1);
              }
            }}
            onChangeExamDate={(dateStr) =>
              setProgress((prev) => ({ ...prev, examDate: dateStr || undefined }))
            }
            onImportProgress={(next) => {
              setProgress(next);
              setSessionVersion((v) => v + 1);
            }}
            onResetProgress={() => {
              setProgress(createInitialProgress());
              setSessionFilter({ mode: 'daily', subject: 'all' });
              setSessionVersion((v) => v + 1);
            }}
          />
        )}
      </main>

      {/* Mobile Bottom Thumb-Friendly Navigation Bar */}
      <nav className="pb-safe fixed right-0 bottom-0 left-0 z-30 border-t border-slate-200/90 bg-white/95 backdrop-blur-md md:hidden dark:border-slate-800 dark:bg-slate-950/95">
        <div className="mx-auto grid max-w-lg grid-cols-4 px-2 pt-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  window.scrollTo({ top: 0 });
                }}
                className={`relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-[11px] font-bold transition ${
                  active
                    ? 'text-indigo-600 dark:text-indigo-400'
                    : 'text-slate-400 hover:text-slate-600 dark:text-slate-500'
                }`}
              >
                <div className="relative">
                  <Icon className={`h-5 w-5 ${active ? 'stroke-[2.4]' : 'stroke-[1.9]'}`} />
                  {item.badge !== undefined && item.badge > 0 && (
                    <span className="absolute -top-1 -right-2.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-extrabold text-white">
                      {item.badge}
                    </span>
                  )}
                </div>
                <span>{item.label.replace('百词斩', '')}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Card Detail Preview Drawer/Modal */}
      <CardDetailModal
        card={inspectedCard}
        progress={inspectedCard ? getCardState(progress, inspectedCard.id) : getCardState(progress, '')}
        onClose={() => setInspectedCard(null)}
        onToggleStar={handleToggleStar}
        onChop={(id) => {
          handleChop(id);
        }}
        onUnchop={handleUnchop}
      />
    </div>
  );
}
