import crypto from "crypto";
import OpenAI from "openai";
import { ALLOWED_SEATING, ALLOWED_VIBES } from "@/lib/cafe-rules";
import { parseQueryRuleBased } from "@/lib/nl-parser";

const DEFAULT_MODEL = process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini";

// Conservative gpt-4o-mini USD per 1M tokens estimate
const INPUT_COST_PER_1M = 0.15;
const OUTPUT_COST_PER_1M = 0.6;

let cachedClient: OpenAI | null = null;
let cachedKey: string | null = null;

export function isOpenAIConfigured(): boolean {
  const key = process.env.OPENAI_API_KEY?.trim();
  return Boolean(key && key.length > 10 && !key.startsWith("replace-"));
}

export function getOpenAIDailyLimit(): number {
  const raw = Number.parseInt(process.env.AI_DAILY_LIMIT ?? "50", 10);
  return Number.isFinite(raw) && raw > 0 ? raw : 50;
}

function getClient(): OpenAI | null {
  if (!isOpenAIConfigured()) {
    cachedClient = null;
    cachedKey = null;
    return null;
  }
  const key = process.env.OPENAI_API_KEY!.trim();
  if (cachedClient && cachedKey === key) return cachedClient;
  cachedClient = new OpenAI({ apiKey: key, timeout: 15_000, maxRetries: 1 });
  cachedKey = key;
  return cachedClient;
}

export function hashQuery(query: string): string {
  return crypto
    .createHash("sha256")
    .update(query.trim().toLowerCase().replace(/\s+/g, " "))
    .digest("hex")
    .slice(0, 32);
}

export interface ExtractionResult {
  rawFilters: Record<string, unknown>;
  mode: "openai" | "rule-fallback";
  model: string | null;
  inputTokens: number;
  outputTokens: number;
  estimatedCostUsd: number;
  notice?: string;
}

/**
 * Extracts raw cafe filters from a free-text query.
 * Always passes `store: false` to OpenAI Responses API when consent is enabled.
 * IMPORTANT: Returned `rawFilters` MUST ALWAYS pass through `cleanFilters()` before querying!
 */
export async function extractRawCafeFilters(options: {
  query: string;
  aiDataConsent: boolean;
  dailyLiveUsed: number;
}): Promise<ExtractionResult> {
  const { query, aiDataConsent, dailyLiveUsed } = options;
  const dailyLimit = getOpenAIDailyLimit();

  if (!aiDataConsent) {
    return {
      rawFilters: parseQueryRuleBased(query),
      mode: "rule-fallback",
      model: null,
      inputTokens: 0,
      outputTokens: 0,
      estimatedCostUsd: 0,
      notice: "AI consent is off — using deterministic local parser.",
    };
  }

  const client = getClient();
  if (!client) {
    return {
      rawFilters: parseQueryRuleBased(query),
      mode: "rule-fallback",
      model: null,
      inputTokens: 0,
      outputTokens: 0,
      estimatedCostUsd: 0,
      notice: "OPENAI_API_KEY not configured — using deterministic local parser.",
    };
  }

  if (dailyLiveUsed >= dailyLimit) {
    return {
      rawFilters: parseQueryRuleBased(query),
      mode: "rule-fallback",
      model: null,
      inputTokens: 0,
      outputTokens: 0,
      estimatedCostUsd: 0,
      notice: `Daily AI limit (${dailyLimit}) reached — using deterministic local parser.`,
    };
  }

  try {
    const response = await client.responses.create({
      model: DEFAULT_MODEL,
      store: false,
      max_output_tokens: 180,
      input: [
        {
          role: "system",
          content: [
            "Extract cafe search filters as a single JSON object only (no markdown).",
            "Allowed keys:",
            '- "noise_max": integer 1 (library quiet) to 5 (loud)',
            '- "wifi_min": integer 1 (weak) to 5 (fiber fast)',
            '- "outlets": boolean',
            `- "vibe": array containing only ${ALLOWED_VIBES.join(", ")}`,
            `- "seating": array containing only ${ALLOWED_SEATING.join(", ")}`,
            "Omit keys not implied by the user prompt.",
          ].join("\n"),
        },
        {
          role: "user",
          content: query,
        },
      ],
    });

    const text = (response.output_text ?? "").trim();
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error("No JSON object returned by model.");
    }
    const parsed = JSON.parse(jsonMatch[0]) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error("Model output was not a JSON object.");
    }

    const inputTokens = response.usage?.input_tokens ?? 0;
    const outputTokens = response.usage?.output_tokens ?? 0;
    const estimatedCostUsd = Number(
      (
        (inputTokens / 1_000_000) * INPUT_COST_PER_1M +
        (outputTokens / 1_000_000) * OUTPUT_COST_PER_1M
      ).toFixed(6)
    );

    return {
      rawFilters: parsed as Record<string, unknown>,
      mode: "openai",
      model: DEFAULT_MODEL,
      inputTokens,
      outputTokens,
      estimatedCostUsd,
    };
  } catch {
    return {
      rawFilters: parseQueryRuleBased(query),
      mode: "rule-fallback",
      model: null,
      inputTokens: 0,
      outputTokens: 0,
      estimatedCostUsd: 0,
      notice: "OpenAI request failed — fell back to deterministic local parser.",
    };
  }
}
