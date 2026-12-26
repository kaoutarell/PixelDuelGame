export const CATEGORIES = ["math", "physics", "general", "riddle"] as const;
export type Category = (typeof CATEGORIES)[number];

export type Question = {
  type: Category;
  question: string;
  options: string[];
  answer: string;
};

export type Outcome = "correct" | "wrong" | "skipped";

export const BOARD_SIZE = 36;
export const PER_CATEGORY = BOARD_SIZE / CATEGORIES.length;
export const GAME_SECONDS = 20 * 60;
export const WIN_SCORE = 10;
export const MAX_MISTAKES = 5; // reaching this ends the game as a loss

export type GameResult = {
  playedAt: string; // ISO date
  score: number; // correct answers + diamond bonus
  correct: number;
  wrong: number;
  skipped: number;
  secondsUsed: number;
  win: boolean;
  gameOver?: boolean; // ended by too many mistakes (absent in older saved games)
  perfect: boolean; // all 36 correct
};

export type Level = {
  min: number;
  name: string;
  icon: string;
  verdict: string;
  message: string;
};

// Highest first. Levels follow the score alone, so a game lost on mistakes can
// still earn a high one. The two lowest sit below WIN_SCORE.
export const LEVELS: Level[] = [
  {
    min: 33,
    name: "Pixel Genius",
    icon: "👑",
    verdict: "Outstanding!",
    message: "Legendary run. The board bows to you.",
  },
  {
    min: 26,
    name: "Master Mind",
    icon: "🧠",
    verdict: "Very well done!",
    message: "Very few tiles can fool you.",
  },
  {
    min: 18,
    name: "Sharp Mage",
    icon: "🔮",
    verdict: "Well done!",
    message: "Strong play. The next level is within reach.",
  },
  {
    min: WIN_SCORE,
    name: "Clever Cadet",
    icon: "⭐",
    verdict: "Not bad!",
    message: "A solid brain, with room to grow.",
  },
  {
    min: 5,
    name: "Curious Sprite",
    icon: "🌱",
    verdict: "Rough round",
    message: "You are warming up. Try again!",
  },
  {
    min: 0,
    name: "Sleepy Pixel",
    icon: "💤",
    verdict: "That went badly",
    message: "Every genius starts at tile one. Try again!",
  },
];

export function getLevel(score: number): Level {
  return LEVELS.find((l) => score >= l.min) ?? LEVELS[LEVELS.length - 1];
}

export function shuffle<T>(items: readonly T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function formatTime(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

/** Browsers can reject play() (autoplay rules, silent mode): never let that break the game. */
export function playSound(name: string) {
  new Audio(`/sounds/${name}.mp3`).play().catch(() => {});
}
