import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
import {
  IconFlame,
  IconFormula,
  IconLayers,
  IconMoon,
  IconSlash,
  IconSun,
  IconUser,
  IconVolume,
  IconVolumeOff,
} from './components/Icons';
import { StudyArena } from './components/StudyArena';

// Lazy code-split secondary views + silent idle prefetch for 0ms tab switches
const loadChapters = () => import('./components/ChaptersView');
const loadCheatSheet = () => import('./components/CheatSheetView');
const loadProfile = () => import('./components/ProfileMistakesView');
const loadModal = () => import('./components/CardDetailModal');

const ChaptersView = lazy(loadChapters);
const CheatSheetView = lazy(loadCheatSheet);
const ProfileMistakesView = lazy(loadProfile);
const CardDetailModal = lazy(loadModal);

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

  // Silent idle prefetch of secondary tabs after first paint
  useEffect(() => {
    const prefetch = () => {
      loadChapters();
      loadCheatSheet();
      loadProfile();
      loadModal();
    };
    const ric = (
      window as Window & {
        requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      }
    ).requestIdleCallback;
    if (ric) {
      const id = ric(prefetch, { timeout: 1500 });
      return () => (window as Window & { cancelIdleCallback?: (id: number) => void }).cancelIdleCallback?.(id);
    }
    const timer = window.setTimeout(prefetch, 350);
    return () => window.clearTimeout(timer);
  }, []);

  const buildQueue = useCallback((filter: SessionFilter) => {
    return buildSessionQueue(ALL_CARDS, progressRef.current, filter);
  }, []);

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
    setSessionFilter({ mode: 'chapter', chapterId, title });
    setSessionVersion((v) => v + 1);
    setActiveTab('study');
    window.scrollTo({ top: 0 });
  }, []);

  const handleStartMistakesBlitz = useCallback(() => {
    setSessionFilter({ mode: 'mistakes', title: '错题清剿' });
    setSessionVersion((v) => v + 1);
    setActiveTab('study');
    window.scrollTo({ top: 0 });
  }, []);

  const handleStartStarredBlitz = useCallback(() => {
    setSessionFilter({ mode: 'starred', title: '重点收藏' });
    setSessionVersion((v) => v + 1);
    setActiveTab('study');
    window.scrollTo({ top: 0 });
  }, []);

  const handleExitSpecialSession = useCallback(() => {
    setSessionFilter({ mode: 'daily', subject: progressRef.current.preferredSubject });
    setSessionVersion((v) => v + 1);
  }, []);

  const mistakeCount = useMemo(() => {
    let count = 0;
    for (const c of ALL_CARDS) {
      if (getCardState(progress, c.id).inMistakeBook) count++;
    }
    return count;
  }, [progress]);

  const soundOn = progress.soundEnabled !== false;

  const navItems: Array<{
    id: ActiveTab;
    label: string;
    icon: typeof IconSlash;
    badge?: number;
  }> = [
    { id: 'study', label: '闯关', icon: IconSlash },
    { id: 'chapters', label: '章节', icon: IconLayers },
    { id: 'cheatsheet', label: '锦囊', icon: IconFormula },
    { id: 'profile', label: '我的', icon: IconUser, badge: mistakeCount },
  ];

  return (
    <div className="flex min-h-[100dvh] flex-col bg-[#F7F8FA] text-slate-900 dark:bg-[#090D16] dark:text-slate-100">
      {/* Ultra-Clean Minimal Header */}
      <header className="pt-safe sticky top-0 z-30 border-b border-slate-200/65 bg-[#F7F8FA]/85 backdrop-blur-md dark:border-white/[0.06] dark:bg-[#090D16]/85">
        <div className="mx-auto flex h-12 max-w-3xl items-center justify-between px-4">
          <button
            type="button"
            onClick={() => setActiveTab('study')}
            className="flex items-center gap-2"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600 text-white">
              <IconSlash className="h-3.5 w-3.5" />
            </span>
            <span className="text-[15px] font-black tracking-tight text-slate-900 dark:text-white">
              Chasenet
            </span>
          </button>

          {/* Desktop Center Nav */}
          <nav className="hidden items-center gap-1 md:flex">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
                    active
                      ? 'bg-white text-slate-900 shadow-2xs ring-1 ring-slate-200/80 dark:bg-white/12 dark:text-white dark:ring-white/10'
                      : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{item.label}</span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span className="rounded-full bg-rose-500 px-1.5 text-[10px] font-extrabold text-white">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right Minimal Utilities */}
          <div className="flex items-center gap-1.5">
            {progress.streakDays > 0 && (
              <span className="inline-flex items-center gap-0.5 rounded-lg px-2 py-1 text-xs font-bold text-amber-600 dark:text-amber-400">
                <IconFlame className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                <span>{progress.streakDays}</span>
              </span>
            )}

            <button
              type="button"
              onClick={() =>
                setProgress((prev) => ({ ...prev, soundEnabled: !(prev.soundEnabled !== false) }))
              }
              aria-label="切换音效"
              title={soundOn ? '关闭答题微音效' : '开启答题微音效'}
              className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-200/60 hover:text-slate-700 dark:hover:bg-white/[0.07] dark:hover:text-slate-200"
            >
              {soundOn ? <IconVolume className="h-4 w-4" /> : <IconVolumeOff className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              aria-label="切换深浅色"
              className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-200/60 dark:text-slate-300 dark:hover:bg-white/[0.07]"
            >
              {theme === 'dark' ? <IconSun className="h-4 w-4 text-amber-400" /> : <IconMoon className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 pb-16 md:pb-8">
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

        <Suspense fallback={null}>
          {activeTab === 'chapters' && (
            <ChaptersView
              allCards={ALL_CARDS}
              progress={progress}
              onStartChapterBlitz={handleStartChapterBlitz}
              onInspectCard={setInspectedCard}
            />
          )}

          {activeTab === 'cheatsheet' && <CheatSheetView />}

          {activeTab === 'profile' && (
            <ProfileMistakesView
              allCards={ALL_CARDS}
              progress={progress}
              onStartMistakesBlitz={handleStartMistakesBlitz}
              onStartStarredBlitz={handleStartStarredBlitz}
              onInspectCard={setInspectedCard}
              onUnchopCard={handleUnchop}
              onClearMistake={handleClearMistake}
              onChangeDailyGoal={(goal) => {
                setProgress((prev) => ({ ...prev, dailyGoal: goal }));
                if (sessionFilter.mode === 'daily') setSessionVersion((v) => v + 1);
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

          {inspectedCard && (
            <CardDetailModal
              card={inspectedCard}
              progress={getCardState(progress, inspectedCard.id)}
              onClose={() => setInspectedCard(null)}
              onToggleStar={handleToggleStar}
              onChop={(id) => {
                handleChop(id);
              }}
              onUnchop={handleUnchop}
            />
          )}
        </Suspense>
      </main>

      {/* Mobile Bottom Tab Bar */}
      <nav className="pb-safe fixed right-0 bottom-0 left-0 z-30 border-t border-slate-200/70 bg-white/92 backdrop-blur-md md:hidden dark:border-white/[0.06] dark:bg-[#090D16]/92">
        <div className="mx-auto grid max-w-md grid-cols-4 px-2 pt-1.5">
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
                className={`flex flex-col items-center justify-center gap-0.5 py-0.5 text-[10px] font-bold transition ${
                  active
                    ? 'text-indigo-600 dark:text-indigo-400'
                    : 'text-slate-400 dark:text-slate-500'
                }`}
              >
                <div className="relative">
                  <Icon className="h-5 w-5" />
                  {item.badge !== undefined && item.badge > 0 && (
                    <span className="absolute -top-1 -right-2.5 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-extrabold text-white">
                      {item.badge}
                    </span>
                  )}
                </div>
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
