export type SubjectId = 'network' | 'os';

export type ExamFrequency = '必考' | '高频' | '常考';

export type QuestionCategory = '概念辨析' | '期末计算' | '协议/机制' | '大题核心';

export interface SequenceStep {
  dir: 'right' | 'left' | 'both';
  label: string;
  leftState?: string;
  rightState?: string;
  highlight?: boolean;
  hideInQuiz?: boolean;
}

export interface StructureField {
  name: string;
  size?: string;
  detail?: string;
  tone?: 'indigo' | 'emerald' | 'amber' | 'rose' | 'sky' | 'slate';
  hideInQuiz?: boolean;
}

export interface FlowNode {
  title: string;
  badge?: string;
  detail?: string;
  highlight?: boolean;
  warning?: string;
  hideInQuiz?: boolean;
}

export interface CompareRow {
  dim: string;
  left: string;
  right: string;
  hideSideInQuiz?: 'left' | 'right';
}

export type ConceptVisual =
  | {
      kind: 'sequence';
      caption: string;
      leftActor: string;
      rightActor: string;
      steps: SequenceStep[];
    }
  | {
      kind: 'structure';
      caption: string;
      fields: StructureField[];
      footerNote?: string;
    }
  | {
      kind: 'flow';
      caption: string;
      nodes: FlowNode[];
    }
  | {
      kind: 'compare';
      caption: string;
      leftTitle: string;
      rightTitle: string;
      rows: CompareRow[];
    }
  | {
      kind: 'formula';
      title: string;
      expression: string;
      hideExpressionInQuiz?: boolean;
      vars: Array<{ sym: string; meaning: string }>;
      example: string;
    };

export interface StudyCard {
  id: string;
  subject: SubjectId;
  chapterId: string;
  term: string;
  englishTag: string;
  textbookRef: string;
  examFreq: ExamFrequency;
  category: QuestionCategory;
  /** 7~20字超好记顺口溜/记忆锚点 */
  mnemonic: string;
  visual: ConceptVisual;
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  /** 轻松幽默的生活化类比，两三句话秒懂本质 */
  intuition: string;
  /** 精炼短句采分点（每条一眼扫完） */
  keyPoints: string[];
  /** 一针见血的考场最高频掉坑提醒 */
  examTrap: string;
}

export interface ChapterMeta {
  id: string;
  subject: SubjectId;
  order: number;
  title: string;
  shortTitle: string;
  textbookSection: string;
  examWeight: string;
  summary: string;
}

export interface CheatSheetItem {
  id: string;
  subject: SubjectId;
  chapterTitle: string;
  title: string;
  tag: string;
  mnemonic: string;
  formulaOrRule: string;
  explanation: string;
  examExample: string;
  pitfall: string;
}

export type CardLearnStatus = 'new' | 'learning' | 'mastered' | 'chopped';

export interface CardProgress {
  status: CardLearnStatus;
  proficiency: 0 | 1 | 2 | 3;
  correctCount: number;
  wrongCount: number;
  inMistakeBook: boolean;
  starred: boolean;
  lastReviewedAt?: number;
  nextReviewAt?: number;
}

export interface DailyActivityMap {
  [yyyyMmDd: string]: {
    reviewed: number;
    chopped: number;
    correct: number;
  };
}

export interface UserProgressData {
  version: 1;
  dailyGoal: number;
  preferredSubject: 'all' | SubjectId;
  soundEnabled?: boolean;
  examDate?: string;
  streakDays: number;
  lastStudyDate?: string;
  cards: Record<string, CardProgress>;
  dailyStats: DailyActivityMap;
}
