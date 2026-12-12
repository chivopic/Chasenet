import type { CardProgress, StudyCard, SubjectId, UserProgressData } from '../types';

const STORAGE_KEY = 'chasenet_progress_v1';
const THEME_KEY = 'chasenet_theme_v1';

export const DEFAULT_CARD_PROGRESS: CardProgress = {
  status: 'new',
  proficiency: 0,
  correctCount: 0,
  wrongCount: 0,
  inMistakeBook: false,
  starred: false,
};

export function getTodayKey(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getYesterdayKey(now = new Date()): string {
  const prev = new Date(now);
  prev.setDate(prev.getDate() - 1);
  return getTodayKey(prev);
}

export function createInitialProgress(): UserProgressData {
  return {
    version: 1,
    dailyGoal: 15,
    preferredSubject: 'all',
    soundEnabled: true,
    streakDays: 0,
    cards: {},
    dailyStats: {},
  };
}

export function loadProgress(): UserProgressData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialProgress();
    const parsed = JSON.parse(raw) as Partial<UserProgressData>;
    if (!parsed || typeof parsed !== 'object') return createInitialProgress();
    return {
      version: 1,
      dailyGoal: typeof parsed.dailyGoal === 'number' ? parsed.dailyGoal : 15,
      preferredSubject:
        parsed.preferredSubject === 'network' || parsed.preferredSubject === 'os'
          ? parsed.preferredSubject
          : 'all',
      soundEnabled: typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
      examDate: typeof parsed.examDate === 'string' ? parsed.examDate : undefined,
      streakDays: typeof parsed.streakDays === 'number' ? parsed.streakDays : 0,
      lastStudyDate: typeof parsed.lastStudyDate === 'string' ? parsed.lastStudyDate : undefined,
      cards: parsed.cards && typeof parsed.cards === 'object' ? parsed.cards : {},
      dailyStats:
        parsed.dailyStats && typeof parsed.dailyStats === 'object' ? parsed.dailyStats : {},
    };
  } catch {
    return createInitialProgress();
  }
}

// Non-blocking off-frame persistence: keeps tap-to-paint latency < 1ms
let pendingSaveData: UserProgressData | null = null;
let idleHandle: number | null = null;

function flushSaveNow(): void {
  if (!pendingSaveData) return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(pendingSaveData));
  } catch {
    // Ignore storage quota errors
  }
  pendingSaveData = null;
  idleHandle = null;
}

if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', flushSaveNow);
}

export function saveProgress(data: UserProgressData): void {
  pendingSaveData = data;
  if (typeof window === 'undefined') {
    flushSaveNow();
    return;
  }
  if (idleHandle !== null) return;
  const ric = (
    window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
    }
  ).requestIdleCallback;
  if (ric) {
    idleHandle = ric(flushSaveNow, { timeout: 600 });
  } else {
    idleHandle = window.setTimeout(flushSaveNow, 32);
  }
}

export function getCardState(data: UserProgressData, cardId: string): CardProgress {
  return data.cards[cardId] ?? DEFAULT_CARD_PROGRESS;
}

function touchDailyStreak(
  data: UserProgressData,
  now = new Date()
): {
  streakDays: number;
  lastStudyDate: string;
} {
  const today = getTodayKey(now);
  if (data.lastStudyDate === today) {
    return { streakDays: Math.max(1, data.streakDays), lastStudyDate: today };
  }
  const yesterday = getYesterdayKey(now);
  const nextStreak = data.lastStudyDate === yesterday ? data.streakDays + 1 : 1;
  return { streakDays: nextStreak, lastStudyDate: today };
}

const REVIEW_INTERVALS_MS: Record<0 | 1 | 2 | 3, number> = {
  0: 5 * 60 * 1000,
  1: 6 * 60 * 60 * 1000,
  2: 24 * 60 * 60 * 1000,
  3: 4 * 24 * 60 * 60 * 1000,
};

export function applyAnswerResult(
  data: UserProgressData,
  cardId: string,
  isCorrect: boolean
): UserProgressData {
  const now = Date.now();
  const today = getTodayKey(new Date(now));
  const prev = getCardState(data, cardId);
  const { streakDays, lastStudyDate } = touchDailyStreak(data, new Date(now));

  let nextProf: 0 | 1 | 2 | 3;
  let nextStatus = prev.status;
  let nextMistake = prev.inMistakeBook;

  if (isCorrect) {
    nextProf = Math.min(3, prev.proficiency + 1) as 0 | 1 | 2 | 3;
    if (prev.status !== 'chopped') {
      nextStatus = nextProf >= 3 ? 'mastered' : 'learning';
    }
    if (nextProf >= 3 && prev.inMistakeBook) {
      nextMistake = false;
    }
  } else {
    nextProf = Math.max(0, prev.proficiency - 1) as 0 | 1 | 2 | 3;
    nextStatus = 'learning';
    nextMistake = true;
  }

  const prevDay = data.dailyStats[today] ?? { reviewed: 0, chopped: 0, correct: 0 };

  return {
    ...data,
    streakDays,
    lastStudyDate,
    cards: {
      ...data.cards,
      [cardId]: {
        ...prev,
        status: nextStatus,
        proficiency: nextProf,
        correctCount: prev.correctCount + (isCorrect ? 1 : 0),
        wrongCount: prev.wrongCount + (isCorrect ? 0 : 1),
        inMistakeBook: nextMistake,
        lastReviewedAt: now,
        nextReviewAt: now + REVIEW_INTERVALS_MS[nextProf],
      },
    },
    dailyStats: {
      ...data.dailyStats,
      [today]: {
        ...prevDay,
        reviewed: prevDay.reviewed + 1,
        correct: prevDay.correct + (isCorrect ? 1 : 0),
      },
    },
  };
}

export function applyChopCard(
  data: UserProgressData,
  cardId: string
): { next: UserProgressData; previousCardState: CardProgress } {
  const now = Date.now();
  const today = getTodayKey(new Date(now));
  const prev = getCardState(data, cardId);
  const { streakDays, lastStudyDate } = touchDailyStreak(data, new Date(now));
  const prevDay = data.dailyStats[today] ?? { reviewed: 0, chopped: 0, correct: 0 };

  const next: UserProgressData = {
    ...data,
    streakDays,
    lastStudyDate,
    cards: {
      ...data.cards,
      [cardId]: {
        ...prev,
        status: 'chopped',
        proficiency: 3,
        inMistakeBook: false,
        lastReviewedAt: now,
      },
    },
    dailyStats: {
      ...data.dailyStats,
      [today]: {
        ...prevDay,
        chopped: prevDay.chopped + 1,
      },
    },
  };
  return { next, previousCardState: prev };
}

export function restoreCardState(
  data: UserProgressData,
  cardId: string,
  restored: CardProgress
): UserProgressData {
  return {
    ...data,
    cards: {
      ...data.cards,
      [cardId]: restored,
    },
  };
}

export function unchopCard(data: UserProgressData, cardId: string): UserProgressData {
  const prev = getCardState(data, cardId);
  return {
    ...data,
    cards: {
      ...data.cards,
      [cardId]: {
        ...prev,
        status: 'learning',
        proficiency: 1,
      },
    },
  };
}

export function toggleCardStar(data: UserProgressData, cardId: string): UserProgressData {
  const prev = getCardState(data, cardId);
  return {
    ...data,
    cards: {
      ...data.cards,
      [cardId]: {
        ...prev,
        starred: !prev.starred,
      },
    },
  };
}

export function clearCardMistake(data: UserProgressData, cardId: string): UserProgressData {
  const prev = getCardState(data, cardId);
  return {
    ...data,
    cards: {
      ...data.cards,
      [cardId]: {
        ...prev,
        inMistakeBook: false,
      },
    },
  };
}

export interface SessionFilter {
  mode: 'daily' | 'chapter' | 'mistakes' | 'starred';
  subject?: 'all' | SubjectId;
  chapterId?: string;
  title?: string;
}

export function buildSessionQueue(
  allCards: StudyCard[],
  data: UserProgressData,
  filter: SessionFilter
): StudyCard[] {
  const now = Date.now();
  let pool = allCards;

  if (filter.mode === 'chapter' && filter.chapterId) {
    pool = allCards.filter((c) => c.chapterId === filter.chapterId);
  } else if (filter.mode === 'mistakes') {
    pool = allCards.filter((c) => getCardState(data, c.id).inMistakeBook);
    return [...pool].sort(
      (a, b) => getCardState(data, b.id).wrongCount - getCardState(data, a.id).wrongCount
    );
  } else if (filter.mode === 'starred') {
    pool = allCards.filter((c) => getCardState(data, c.id).starred);
    return [...pool];
  } else if (filter.subject && filter.subject !== 'all') {
    pool = allCards.filter((c) => c.subject === filter.subject);
  }

  const activePool = pool.filter((c) => getCardState(data, c.id).status !== 'chopped');
  const candidatePool = activePool.length > 0 ? activePool : pool;

  const scored = candidatePool.map((card) => {
    const st = getCardState(data, card.id);
    const freqBonus = card.examFreq === '必考' ? 3 : card.examFreq === '高频' ? 2 : 1;
    let priority = 0;

    if (st.inMistakeBook) {
      priority = 100 + st.wrongCount * 5 + freqBonus;
    } else if (st.status === 'learning') {
      const isDue = !st.nextReviewAt || st.nextReviewAt <= now;
      priority = (isDue ? 85 : 55) + (3 - st.proficiency) * 4 + freqBonus;
    } else if (st.status === 'new') {
      priority = 70 + freqBonus * 2 + Math.random() * 4;
    } else if (st.status === 'mastered') {
      const isDue = st.nextReviewAt && st.nextReviewAt <= now;
      priority = (isDue ? 65 : 25) + freqBonus + Math.random() * 3;
    } else {
      priority = 10 + Math.random() * 2;
    }

    return { card, priority };
  });

  scored.sort((a, b) => b.priority - a.priority);

  const limit = filter.mode === 'chapter' ? candidatePool.length : data.dailyGoal;
  return scored.slice(0, Math.max(1, limit)).map((s) => s.card);
}

export function encodeSyncCode(data: UserProgressData): string {
  const json = JSON.stringify(data);
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return `CHASENET1:${btoa(binary)}`;
}

export function decodeSyncCode(raw: string): UserProgressData {
  const trimmed = raw.trim();
  let jsonStr = trimmed;
  if (trimmed.startsWith('CHASENET1:')) {
    const b64 = trimmed.slice('CHASENET1:'.length);
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    jsonStr = new TextDecoder().decode(bytes);
  }
  const parsed = JSON.parse(jsonStr) as UserProgressData;
  if (!parsed || typeof parsed !== 'object' || !parsed.cards) {
    throw new Error('无效的进度数据格式');
  }
  return {
    ...createInitialProgress(),
    ...parsed,
    version: 1,
  };
}

export type ThemeMode = 'light' | 'dark';

export function loadInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
    if (window.matchMedia('(prefers-color-scheme: dark)').matches) return 'dark';
  } catch {
    // ignore
  }
  return 'light';
}

export function applyTheme(theme: ThemeMode): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // ignore
  }
  if (theme === 'dark') {
    document.documentElement.classList.add('dark');
  } else {
    document.documentElement.classList.remove('dark');
  }
}
