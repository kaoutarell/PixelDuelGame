import classicQuestions from "@/components/Board/Questions";
import {
  CATEGORIES,
  PER_CATEGORY,
  shuffle,
  type Category,
  type Question,
} from "./game";
import { getSeenQuestions, rememberQuestions } from "./profile";

export type Deck = { questions: Question[]; aiCount: number };

async function fetchAi(type: Category, signal: AbortSignal): Promise<Question[]> {
  try {
    const res = await fetch("/api/questions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ category: type }),
      signal,
    });
    if (!res.ok) return [];
    return (await res.json()).questions;
  } catch {
    return []; // offline, aborted or timed out: the classic questions fill in
  }
}

/**
 * Builds a 36-tile board, 9 per category. AI questions come first; anything the
 * AI could not supply is topped up from the built-in classic questions.
 * Aborting the signal skips the wait and uses whatever has arrived.
 */
export async function buildDeck(signal: AbortSignal): Promise<Deck> {
  const seen = getSeenQuestions();
  // Unseen questions first, random order within each group.
  const freshFirst = (qs: Question[]) => {
    const mixed = shuffle(qs);
    return [
      ...mixed.filter((q) => !seen.has(q.question)),
      ...mixed.filter((q) => seen.has(q.question)),
    ];
  };

  let aiCount = 0;
  const perCategory = await Promise.all(
    CATEGORIES.map(async (type) => {
      const ai = (await fetchAi(type, signal))
        .filter((q) => !seen.has(q.question))
        .slice(0, PER_CATEGORY);
      aiCount += ai.length;
      const classic = freshFirst(classicQuestions.filter((q) => q.type === type));
      return [...ai, ...classic].slice(0, PER_CATEGORY);
    })
  );

  const questions = shuffle(perCategory.flat()).map((q) => ({
    ...q,
    options: shuffle(q.options),
  }));
  rememberQuestions(questions.map((q) => q.question));
  return { questions, aiCount };
}
