import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import {
  CATEGORIES,
  PER_CATEGORY,
  shuffle,
  type Category,
  type Question,
} from "@/lib/game";

export const maxDuration = 60;

const MODEL = "claude-opus-5-6";
const BUDGET_MS = 50_000; // both AI calls together, below maxDuration
const CANDIDATES = PER_CATEGORY + 3; // spares for questions the checker rejects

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
      "Short 'what am I' style riddles and wordplay. The wrong options must clearly fail at least one clue.",
    topics: ["household objects", "nature", "time", "letters and words", "body parts", "weather", "animals", "food", "tools", "light and shadow", "travel", "music", "books", "water", "clothing", "games"],
  },
};

const Generated = z.object({
  questions: z.array(
    z.object({
      question: z.string(),
      correct: z.string(),
      wrong1: z.string(),
      wrong2: z.string(),
    })
  ),
});

const Checked = z.object({
  results: z.array(
    z.object({
      id: z.number().describe("The question's id"),
      verdict: z.enum(["A", "B", "C", "unsure"]),
    })
  ),
});

// Best-effort brake on one visitor burning API credit. It is per server
// instance, so the real ceiling is the spend limit set in the Claude Console.
const WINDOW_MS = 60 * 60 * 1000;
const MAX_REQUESTS = 60; // 15 games an hour (4 requests each)
const hits = new Map<string, { count: number; resetAt: number }>();

function rateLimited(ip: string): boolean {
  const now = Date.now();
  for (const [key, hit] of hits) if (hit.resetAt < now) hits.delete(key);
  const hit = hits.get(ip) ?? { count: 0, resetAt: now + WINDOW_MS };
  hit.count++;
  hits.set(ip, hit);
  return hit.count > MAX_REQUESTS;
}

async function ask<T extends z.ZodType>(
  client: Anthropic,
  signal: AbortSignal,
  schema: T,
  effort: "low" | "medium",
  system: string,
  prompt: string
): Promise<z.infer<T>> {
  const response = await client.beta.messages.parse(
    {
      model: MODEL,
      max_tokens: 16000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort, format: betaZodOutputFormat(schema) },
      system,
      messages: [{ role: "user", content: prompt }],
    },
    { signal }
  );
  if (response.stop_reason !== "end_turn" || !response.parsed_output) {
    throw new Error(`No usable output: ${response.stop_reason}`);
  }
  return response.parsed_output;
}

async function generate(client: Anthropic, signal: AbortSignal, type: Category) {
  const { brief, topics } = TOPICS[type];
  const { questions } = await ask(
    client,
    signal,
    Generated,
    "low",
    "You write multiple-choice questions for Pixel Duel, a family-friendly quiz board game played on phones. Accuracy matters more than cleverness: only write a question when you are certain of the answer, exactly one option is correct, and the answer will not change over time. Avoid records, rankings, current office holders and anything experts dispute.",
    `Write ${CANDIDATES} different questions.
Category: ${brief}
Spread them over these topics: ${shuffle(topics).slice(0, 6).join(", ")}.
Mix the difficulty: a third easy, a third medium, a third hard.
Each question is at most 140 characters and each option at most 40, in plain text without markdown or LaTeX. Wrong options must be believable but definitely wrong. The question must not give the answer away.`
  );

  return questions.flatMap((q): Question[] => {
    const options = [q.correct, q.wrong1, q.wrong2].map((o) => o.trim());
    const distinct = new Set(options.map((o) => o.toLowerCase())).size === 3;
    if (!distinct || options.includes("") || !q.question.trim()) return [];
    return [
      {
        type,
        question: q.question.trim(),
        options: shuffle(options),
        answer: options[0],
      },
    ];
  });
}

/** A second call answers every question without seeing the key; only matches survive. */
async function verify(
  client: Anthropic,
  signal: AbortSignal,
  candidates: Question[]
): Promise<Question[]> {
  const { results } = await ask(
    client,
    signal,
    Checked,
    "medium",
    "You check quiz questions before they reach players. Solve each question yourself, working out any calculation. Reply with the letter of the correct option. Reply 'unsure' if no option is right, more than one could reasonably be argued, the wording is ambiguous, or you are not certain.",
    candidates
      .map(
        (q, id) =>
          `id ${id}: ${q.question}\nA) ${q.options[0]}\nB) ${q.options[1]}\nC) ${q.options[2]}`
      )
      .join("\n\n")
  );
  const verdicts = new Map(results.map((r) => [r.id, r.verdict]));
  return candidates.filter((q, id) => {
    const verdict = verdicts.get(id);
    if (!verdict || verdict === "unsure") return false;
    return q.options["ABC".indexOf(verdict)] === q.answer;
  });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const category = CATEGORIES.find((c) => c === body?.category);
  if (!category) {
    return Response.json({ error: "Unknown category" }, { status: 400 });
  }
  if (!process.env.ANTHROPIC_API_KEY) {
    return Response.json({ error: "AI is not configured" }, { status: 503 });
  }
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  if (rateLimited(ip)) {
    return Response.json({ error: "Too many games, slow down" }, { status: 429 });
  }

  try {
    const client = new Anthropic({ maxRetries: 1 });
    const signal = AbortSignal.any([
      AbortSignal.timeout(BUDGET_MS),
      request.signal,
    ]);
    const candidates = await generate(client, signal, category);
    const questions = await verify(client, signal, candidates);
    return Response.json({ questions: questions.slice(0, PER_CATEGORY) });
  } catch (error) {
    if (error instanceof Anthropic.AuthenticationError) {
      console.error("Claude API key was rejected");
    } else if (error instanceof Anthropic.RateLimitError) {
      console.error("Claude API rate limit reached");
    } else if (error instanceof Anthropic.APIError) {
      console.error(`Claude API error ${error.status}: ${error.message}`);
    } else {
      console.error("Question generation failed:", error);
    }
    return Response.json({ error: "Could not generate questions" }, { status: 502 });
  }
}
