import { CHAPTERS } from './chapters.ts';
import { CN_CH1_CARDS } from './network/ch1-overview.ts';
import { CN_CH2_CARDS } from './network/ch2-phy-datalink.ts';
import { CN_CH3_CARDS } from './network/ch3-network.ts';
import { CN_CH4_CARDS } from './network/ch4-transport.ts';
import { CN_CH5_CARDS } from './network/ch5-application-sec.ts';
import { OS_CH1_CARDS } from './os/ch1-intro.ts';
import { OS_CH2_CARDS } from './os/ch2-process-sync.ts';
import { OS_CH3_CARDS } from './os/ch3-memory.ts';
import { OS_CH4_CARDS } from './os/ch4-filesystem.ts';
import { OS_CH5_CARDS } from './os/ch5-io-disk.ts';
import { EXAM_CHEATSHEET } from './cheatsheet.ts';
import type { ChapterMeta, StudyCard, SubjectId } from '../types';

export const ALL_CARDS: StudyCard[] = [
  ...CN_CH1_CARDS,
  ...CN_CH2_CARDS,
  ...CN_CH3_CARDS,
  ...CN_CH4_CARDS,
  ...CN_CH5_CARDS,
  ...OS_CH1_CARDS,
  ...OS_CH2_CARDS,
  ...OS_CH3_CARDS,
  ...OS_CH4_CARDS,
  ...OS_CH5_CARDS,
];

// O(1) precomputed indices
export const CHAPTER_MAP = new Map<string, ChapterMeta>(CHAPTERS.map((c) => [c.id, c]));
export const CARDS_BY_CHAPTER = new Map<string, StudyCard[]>();

for (const ch of CHAPTERS) {
  CARDS_BY_CHAPTER.set(ch.id, []);
}
for (const card of ALL_CARDS) {
  CARDS_BY_CHAPTER.get(card.chapterId)?.push(card);
}

export { CHAPTERS, EXAM_CHEATSHEET };

export const SUBJECT_META: Record<
  SubjectId,
  {
    id: SubjectId;
    name: string;
    shortName: string;
    textbook: string;
    accentBg: string;
    dotColor: string;
    pillClass: string;
  }
> = {
  network: {
    id: 'network',
    name: '计算机网络',
    shortName: '计网',
    textbook: '谢希仁 第8版',
    accentBg: 'from-indigo-500 to-sky-500',
    dotColor: 'bg-indigo-500',
    pillClass: 'bg-indigo-500/10 text-indigo-600 dark:bg-indigo-400/15 dark:text-indigo-300',
  },
  os: {
    id: 'os',
    name: '操作系统',
    shortName: 'OS',
    textbook: '汤小丹 第4版',
    accentBg: 'from-emerald-500 to-teal-500',
    dotColor: 'bg-emerald-500',
    pillClass: 'bg-emerald-500/10 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300',
  },
};

export function getChapterById(chapterId: string): ChapterMeta | undefined {
  return CHAPTER_MAP.get(chapterId);
}
