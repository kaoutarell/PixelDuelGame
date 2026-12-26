import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import {
  CATEGORIES,
  PER_CATEGORY,
  shuffle,
  type Category,
  type Question,
} from "@/lib/game";

export const maxDuration = 60;

// Free tier, and fast. The bigger free models are often overloaded or take longer
// than a player (or a serverless function) can wait.
const MODEL = "gemini-3.5-flash-lite";
const ATTEMPT_MS = 25_000; // two steps in a row stay below maxDuration
const CANDIDATES = PER_CATEGORY + 2; // spares for questions the checker rejects

const TOPICS: Record<Category, { brief: string; topics: string[] }> = {
  math: {
    brief:
      "Maths a curious adult can solve in their head in under 30 seconds. Work out each answer step by step before writing it.",
    topics: ["mental arithmetic", "percentages", "fractions", "geometry", "primes and divisibility", "sequences", "simple algebra", "probability", "powers and roots", "time and money problems", "averages", "unit conversion", "angles", "famous mathematicians", "number systems"],
  },
  physics: {
    brief: "School-level physics: concepts, units, laws and everyday phenomena.",
    topics: ["motion", "forces", "energy", "electricity", "magnetism", "light and optics", "sound", "heat", "pressure", "space and gravity", "atoms", "SI units", "waves", "famous physicists", "states of matter", "simple machines"],
  },
  general: {
    brief: "General knowledge with an international flavour.",
    topics: ["capitals", "oceans and rivers", "world history", "painting", "literature", "music", "human body", "animals", "food", "languages", "inventions", "sports rules", "mythology", "plants", "architecture", "film classics", "currencies", "chemistry basics"],
  },
  riddle: {
    brief:
      "Short 'what am I' style riddles and wordplay. The wrong options must be things that plainly contradict the clues. Never use a near miss that also fits, such as a saw for something with teeth, a globe for a map, or a potato for something with eyes.",
    topics: ["household objects", "nature", "time", "letters and words", "body parts", "weather", "animals", "food", "tools", "light and shadow", "travel", "music", "books", "water", "clothing", "games"],
  },
};

const Generated = z.object({
  questions: z.array(
    z.object({
      category: z.enum(CATEGORIES),
      question: z.string(),
      correct: z.string(),
      wrong1: z.string(),
      wrong2: z.string(),
    })
  ),
});

const Solved = z.object({
  results: z.array(
    z.object({
      id: z.number().describe("The question's id"),
      verdict: z.enum(["A", "B", "C", "unsure"]),
    })
  ),
});

const Judged = z.object({
  results: z.array(
    z.object({
      id: z.number().describe("The question's id"),
      aFits: z.boolean(),
      bFits: z.boolean(),
      cFits: z.boolean(),
    })
  ),
});

// Best-effort brake (per server instance) on one visitor using up the free quota.
const WINDOW_MS = 60 * 60 * 1000;
const MAX_REQUESTS = 15; // one request per game
const hits = new Map<string, { count: number; resetAt: number }>();

function rateLimited(ip: string): boolean {
  const now = Date.now();
  for (const [key, hit] of hits) if (hit.resetAt < now) hits.delete(key);
  const hit = hits.get(ip) ?? { count: 0, resetAt: now + WINDOW_MS };
  hit.count++;
  hits.set(ip, hit);
  return hit.count > MAX_REQUESTS;
}

/** Hard time limit: rejects on time even if the request itself ignores its signal. */
async function withDeadline<T>(
  parent: AbortSignal,
  run: (signal: AbortSignal) => Promise<T>
): Promise<T> {
  const controller = new AbortController();
  let stop = () => {};
  const stopped = new Promise<never>((_, reject) => {
    stop = () => {
      reject(new Error("Stopped waiting for the model"));
      controller.abort();
    };
  });
  const timer = setTimeout(stop, ATTEMPT_MS);
  parent.addEventListener("abort", stop);
  try {
    return await Promise.race([run(controller.signal), stopped]);
  } finally {
    clearTimeout(timer);
    parent.removeEventListener("abort", stop);
  }
}

async function ask<T extends z.ZodType>(
  client: GoogleGenAI,
  parent: AbortSignal,
  schema: T,
  thinking: "low" | "medium",
  system: string,
  prompt: string
): Promise<z.infer<T>> {
  const startedAt = Date.now();
  const interaction = await withDeadline(parent, (signal) =>
    client.interactions.create(
      {
        model: MODEL,
        store: false,
        system_instruction: system,
        input: prompt,
        generation_config: { thinking_level: thinking },
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: z.toJSONSchema(schema),
        },
      },
      // Retrying a busy model only wastes time and free quota.
      { signal, retries: { strategy: "none" } }
    )
  );
  console.info(`${MODEL} answered in ${Date.now() - startedAt}ms`);
  return schema.parse(JSON.parse(interaction.output_text ?? ""));
}

async function generate(client: GoogleGenAI, signal: AbortSignal) {
  const briefs = CATEGORIES.map((type) => {
    const { brief, topics } = TOPICS[type];
    return `- ${type}: ${brief} Topics: ${shuffle(topics).slice(0, 6).join(", ")}.`;
  }).join("\n");

  const { questions } = await ask(
    client,
    signal,
    Generated,
    "low",
    "You write multiple-choice questions for Pixel Duel, a family-friendly quiz board game played on phones. Accuracy matters more than cleverness: only write a question when you are certain of the answer, exactly one option is correct, and the answer will not change over time. Avoid records, rankings, current office holders and anything experts dispute.",
    `Write ${CANDIDATES} different questions for each of these ${CATEGORIES.length} categories, ${CANDIDATES * CATEGORIES.length} in total:
${briefs}

In every category, mix the difficulty: a third easy, a third medium, a third hard.
Each question is at most 140 characters and each option at most 40, in plain text without markdown or LaTeX. Wrong options must be believable but definitely wrong. The question must not give the answer away.`
  );

  return questions.flatMap((q): Question[] => {
    const options = [q.correct, q.wrong1, q.wrong2].map((o) => o.trim());
    const distinct = new Set(options.map((o) => o.toLowerCase())).size === 3;
    if (!distinct || options.includes("") || !q.question.trim()) return [];
    return [
      {
        type: q.category,
        question: q.question.trim(),
        options: shuffle(options),
        answer: options[0],
      },
    ];
  });
}

/**
 * Two independent checks, neither of which sees the answer key: one solves each
 * question, the other judges every option on its own to catch questions with a
 * second arguable answer. A question must pass both.
 */
async function verify(
  client: GoogleGenAI,
  signal: AbortSignal,
  candidates: Question[]
): Promise<Question[]> {
  const sheet = candidates
    .map(
      (q, id) =>
        `id ${id}: ${q.question}\nA) ${q.options[0]}\nB) ${q.options[1]}\nC) ${q.options[2]}`
    )
    .join("\n\n");

  const [solved, judged] = await Promise.all([
    ask(
      client,
      signal,
      Solved,
      "medium",
      "You check quiz questions before they reach players. Solve each question yourself, working out any calculation. Reply with the letter of the correct option. Reply 'unsure' if no option is right, the wording is ambiguous, experts dispute the answer, or you are not certain.",
      sheet
    ),
    ask(
      client,
      signal,
      Judged,
      "medium",
      "You look for quiz questions with more than one defensible answer. For each question, take every option on its own, as if it were the only one offered, and decide whether a player could reasonably argue that it answers the question. Mark it true if it could, even when another option is the better or more traditional answer. Take riddle clues literally: for 'What has one eye but cannot see?', a needle, a potato and a hurricane all fit.",
      sheet
    ),
  ]);

  const verdicts = new Map(solved.results.map((r) => [r.id, r.verdict]));
  const fits = new Map(
    judged.results.map((r) => [r.id, [r.aFits, r.bFits, r.cFits]])
  );
  return candidates.filter((q, id) => {
    const key = q.options.indexOf(q.answer);
    return (
      verdicts.get(id) === "ABC"[key] &&
      fits.get(id)?.every((fit, option) => fit === (option === key))
    );
  });
}

export async function POST(request: Request) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return Response.json({ error: "AI is not configured" }, { status: 503 });
  }
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  if (rateLimited(ip)) {
    return Response.json({ error: "Too many games, slow down" }, { status: 429 });
  }

  try {
    const client = new GoogleGenAI({ apiKey });
    const candidates = await generate(client, request.signal);
    const questions = await verify(client, request.signal, candidates);
    return Response.json({ questions });
  } catch (error) {
    // Includes 429 when the free quota is used up: the classic questions take over.
    console.error("Question generation failed:", error);
    return Response.json({ error: "Could not generate questions" }, { status: 502 });
  }
}
