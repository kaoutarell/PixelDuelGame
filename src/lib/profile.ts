import type { GameResult } from "./game";

// Profiles live in this browser's localStorage, one per player name.
const KEY = "pixel-duel:v1";
const MAX_GAMES = 100;
const MAX_SEEN = 400;

export const AVATARS = ["moon", "diamond", "star"] as const;
export type Avatar = (typeof AVATARS)[number];

export type Profile = {
  name: string;
  avatar: Avatar;
  createdAt: string;
  games: GameResult[]; // newest first
};

type Store = {
  lastPlayer: string | null;
  profiles: Record<string, Profile>;
  seenQuestions: string[];
};

const keyFor = (name: string) => `p:${name.trim().toLowerCase()}`;

function read(): Store {
  const empty: Store = { lastPlayer: null, profiles: {}, seenQuestions: [] };
  try {
    return { ...empty, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") };
  } catch {
    return empty;
  }
}

/** Returns false when the browser refuses to store (private mode, quota). */
function write(store: Store): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(store));
    return true;
  } catch {
    return false;
  }
}

export function loadLastProfile(): Profile | null {
  const store = read();
  return (store.lastPlayer && store.profiles[store.lastPlayer]) || null;
}

/** Finds the player's profile, or creates it, and makes it the current one. */
export function openProfile(name: string): Profile {
  const store = read();
  const key = keyFor(name);
  const profile = store.profiles[key] ?? {
    name: name.trim(),
    avatar: "star" as const,
    createdAt: new Date().toISOString(),
    games: [],
  };
  store.profiles[key] = profile;
  store.lastPlayer = key;
  write(store);
  return profile;
}

export function saveAvatar(profile: Profile, avatar: Avatar): Profile {
  return save({ ...profile, avatar }).profile;
}

export function saveGame(profile: Profile, result: GameResult) {
  return save({
    ...profile,
    games: [result, ...profile.games].slice(0, MAX_GAMES),
  });
}

function save(profile: Profile): { profile: Profile; saved: boolean } {
  const store = read();
  store.profiles[keyFor(profile.name)] = profile;
  return { profile, saved: write(store) };
}

export function getSeenQuestions(): Set<string> {
  return new Set(read().seenQuestions);
}

export function rememberQuestions(questions: string[]) {
  const store = read();
  store.seenQuestions = [
    ...new Set([...questions, ...store.seenQuestions]),
  ].slice(0, MAX_SEEN);
  write(store);
}
