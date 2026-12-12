import { ALL_CARDS, CHAPTERS, EXAM_CHEATSHEET } from '../src/data/index.ts';
import {
  applyAnswerResult,
  applyChopCard,
  buildSessionQueue,
  createInitialProgress,
  decodeSyncCode,
  encodeSyncCode,
  getCardState,
  unchopCard,
} from '../src/store/progress.ts';

const chapterIds = new Set(CHAPTERS.map((c) => c.id));
const seenCardIds = new Set<string>();

let cnCount = 0;
let osCount = 0;

for (const card of ALL_CARDS) {
  if (seenCardIds.has(card.id)) {
    throw new Error(`Duplicate card id: ${card.id}`);
  }
  seenCardIds.add(card.id);

  if (!chapterIds.has(card.chapterId)) {
    throw new Error(`Card ${card.id} references unknown chapterId: ${card.chapterId}`);
  }

  if (card.options.length !== 4) {
    throw new Error(`Card ${card.id} does not have exactly 4 options`);
  }

  const uniqueOpts = new Set(card.options);
  if (uniqueOpts.size !== 4) {
    throw new Error(`Card ${card.id} has duplicate option texts`);
  }

  if (![0, 1, 2, 3].includes(card.correctIndex)) {
    throw new Error(`Card ${card.id} has invalid correctIndex: ${card.correctIndex}`);
  }

  if (
    !card.mnemonic.trim() ||
    !card.intuition.trim() ||
    card.keyPoints.length === 0 ||
    !card.examTrap.trim()
  ) {
    throw new Error(`Card ${card.id} is missing mnemonic or explanation fields`);
  }

  if (card.subject === 'network') cnCount++;
  else if (card.subject === 'os') osCount++;
}

if (EXAM_CHEATSHEET.length < 10) {
  throw new Error('Cheat sheet has fewer than 10 items');
}

// Test learning engine & sync code round-trip
let state = createInitialProgress();
const firstCardId = ALL_CARDS[0].id;
state = applyAnswerResult(state, firstCardId, false);
if (!getCardState(state, firstCardId).inMistakeBook) {
  throw new Error('Wrong answer should add card to mistake book');
}

const mistakesQueue = buildSessionQueue(ALL_CARDS, state, { mode: 'mistakes' });
if (mistakesQueue.length !== 1 || mistakesQueue[0].id !== firstCardId) {
  throw new Error('Mistakes queue failed to prioritize wrong card');
}

state = applyChopCard(state, firstCardId).next;
if (getCardState(state, firstCardId).status !== 'chopped') {
  throw new Error('Chop failed to mark card chopped');
}

// Encode & decode UTF-8 sync code
const syncCode = encodeSyncCode(state);
const decoded = decodeSyncCode(syncCode);
if (getCardState(decoded, firstCardId).status !== 'chopped') {
  throw new Error('Sync code round-trip failed');
}

state = unchopCard(decoded, firstCardId);
if (getCardState(state, firstCardId).status === 'chopped') {
  throw new Error('Unchop failed');
}

console.log(
  `✅ Verified ${ALL_CARDS.length} study cards (计网: ${cnCount}, 操作系统: ${osCount}), ${CHAPTERS.length} chapters, ${EXAM_CHEATSHEET.length} exam cheat-sheet templates, and learning/sync engine.`
);
