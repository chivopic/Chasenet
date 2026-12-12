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

export { CHAPTERS, EXAM_CHEATSHEET };

export const SUBJECT_META: Record<
  SubjectId,
  {
    id: SubjectId;
    name: string;
    shortName: string;
    textbook: string;
    accentBg: string;
    badgeClass: string;
  }
> = {
  network: {
    id: 'network',
    name: '计算机网络',
    shortName: '计网',
    textbook: '谢希仁《计算机网络（第 8 版）》',
    accentBg: 'from-indigo-600 to-sky-500',
    badgeClass:
      'bg-indigo-50 text-indigo-700 ring-indigo-600/20 dark:bg-indigo-500/15 dark:text-indigo-300 dark:ring-indigo-400/30',
  },
  os: {
    id: 'os',
    name: '操作系统',
    shortName: '操作系统',
    textbook: '汤小丹《计算机操作系统（第 4 版）》',
    accentBg: 'from-emerald-600 to-teal-500',
    badgeClass:
      'bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/30',
  },
};

export function getChapterById(chapterId: string): ChapterMeta | undefined {
  return CHAPTERS.find((c) => c.id === chapterId);
}
