import type { FoodItemBreakdown } from "../store/trackingStore";
import { getSessionUserId, getSupabase } from "../lib/supabase";
import { FOOD_DATABASE } from "./foodDatabase";

export interface OracleAnalysisResult {
  headline: string;
  totalCalories: number;
  totalProtein: number;
  totalCarbs: number;
  totalFat: number;
  items: FoodItemBreakdown[];
  guruCommentary: string;
  poweredBy: "google_gemini" | "offline_nlp";
  /** Parts of the description the phone's own food list did not recognise; not counted in the totals. */
  unmatched?: string[];
}

const UNICODE_FRACTIONS: Record<string, number> = { "½": 0.5, "¼": 0.25, "¾": 0.75, "⅓": 1 / 3, "⅔": 2 / 3 };

/**
 * How many of the food's default portion a clause asks for: "2 eggs", "1/2 cup", "1 1/2 cups",
 * "½ cup", "half", "two", or grams against the portion's own weight ("200g" of a 100 g portion is 2).
 */
export function parsePortionCount(clause: string, defaultPortion: string): number {
  const c = clause.toLowerCase();
  const unicode = c.match(/(\d+)?\s*([½¼¾⅓⅔])/);
  if (unicode) return (unicode[1] ? Number(unicode[1]) : 0) + UNICODE_FRACTIONS[unicode[2]!]!;
  const fraction = c.match(/(?:(\d+)\s+)?(\d+)\s*\/\s*(\d+)/);
  if (fraction && Number(fraction[3]) > 0) {
    const value = (fraction[1] ? Number(fraction[1]) : 0) + Number(fraction[2]) / Number(fraction[3]);
    if (value > 0 && value <= 30) return value;
  }
  const grams = c.match(/(\d+(?:\.\d+)?)\s*(?:grams?|g)\b/);
  const portionGrams = defaultPortion.match(/(\d+(?:\.\d+)?)\s*g\b/i);
  if (grams && portionGrams && Number(portionGrams[1]) > 0) {
    return Math.round((Number(grams[1]) / Number(portionGrams[1])) * 10) / 10;
  }
  const ml = c.match(/(\d+(?:\.\d+)?)\s*ml\b/);
  const portionMl = defaultPortion.match(/(\d+(?:\.\d+)?)\s*ml\b/i);
  if (ml && portionMl && Number(portionMl[1]) > 0) {
    return Math.round((Number(ml[1]) / Number(portionMl[1])) * 10) / 10;
  }
  const count = c.match(/(\d+(?:\.\d+)?)/);
  if (count) {
    const value = Number(count[1]);
    if (value > 0 && value <= 30) return value;
  }
  if (c.includes("half")) return 0.5;
  if (c.includes("two") || c.includes("double")) return 2;
  if (c.includes("three") || c.includes("triple")) return 3;
  if (c.includes("four")) return 4;
  return 1;
}

/**
 * The food a clause names: the longest name on the list that appears as whole words, so "egg whites"
 * is egg whites, not whole eggs, "almond milk" is not almonds, and "pineapple" is not an apple.
 */
function bestFoodFor(clause: string) {
  const text = ` ${clause.toLowerCase().replace(/[^a-z0-9ñ]+/g, " ")} `;
  let best: { food: (typeof FOOD_DATABASE)[number]; length: number } | null = null;
  for (const food of FOOD_DATABASE) {
    for (const keyword of food.keywords) {
      if (text.includes(` ${keyword} `) && (!best || keyword.length > best.length))
        best = { food, length: keyword.length };
    }
  }
  return best?.food ?? null;
}

/**
 * Server-side AI parse via the `nutrition-parse` edge function (the Gemini key
 * never ships in the app). Returns null when signed out, offline, rate-limited
 * or on any upstream error, so the caller can use the on-device parser.
 */
async function parseWithServer(query: string): Promise<OracleAnalysisResult | null> {
  const supabase = getSupabase();
  if (!supabase || !(await getSessionUserId())) return null;
  try {
    const { data, error } = await supabase.functions.invoke<OracleAnalysisResult>("nutrition-parse", {
      body: { meal: query },
    });
    if (error || !data) return null;
    return { ...data, items: data.items.slice(0, 20) };
  } catch {
    return null;
  }
}

export async function askOracleAiFoodGuru(userPrompt: string): Promise<OracleAnalysisResult> {
  const query = userPrompt.trim();

  // 1. SERVER-SIDE AI (authenticated, quota-limited)
  const serverResult = await parseWithServer(query);
  if (serverResult) return serverResult;

  // 2. INTELLIGENT MULTI-ITEM LOCAL NLP ENGINE
  const clauses = query
    .split(/,|\band\b|&|\+|\n|with/i)
    .map((s) => s.trim())
    .filter(Boolean);

  const matchedItems: FoodItemBreakdown[] = [];
  const unmatched: string[] = [];
  const processedRules = new Set<string>();

  for (const clause of clauses) {
    let clauseMatched = false;
    const food = bestFoodFor(clause);
    if (food && !processedRules.has(food.baseName)) {
      processedRules.add(food.baseName);
      const count = parsePortionCount(clause, food.defaultPortion);
      matchedItems.push({
        name: food.baseName,
        portion: count === 1 ? food.defaultPortion : `${+count.toFixed(2)} × ${food.defaultPortion}`,
        cal: Math.round(food.cal * count),
        p: Math.round(food.p * count * 10) / 10,
        c: Math.round(food.c * count * 10) / 10,
        f: Math.round(food.f * count * 10) / 10,
      });
      clauseMatched = true;
    }

    // Not on the phone's food list: said so, never guessed.
    if (!clauseMatched && clause.length > 2) unmatched.push(clause.slice(0, 40));
  }

  const totalCal = matchedItems.reduce((acc, i) => acc + i.cal, 0);
  const totalP = matchedItems.reduce((acc, i) => acc + i.p, 0);
  const totalC = matchedItems.reduce((acc, i) => acc + i.c, 0);
  const totalF = matchedItems.reduce((acc, i) => acc + i.f, 0);

  const proteinPct = Math.round(((totalP * 4) / Math.max(1, totalCal)) * 100);

  const source = "Estimated on your phone from common foods, because the Oracle Estimate wasn't available.";
  return {
    headline:
      matchedItems.length === 0
        ? "Not recognised"
        : matchedItems.length === 1
          ? matchedItems[0]!.name
          : `${matchedItems[0]!.name} + ${matchedItems.length - 1} items`,
    totalCalories: totalCal,
    totalProtein: Math.round(totalP),
    totalCarbs: Math.round(totalC),
    totalFat: Math.round(totalF),
    items: matchedItems,
    guruCommentary:
      matchedItems.length === 0 ? source : `${source} ${Math.round(totalP)} g protein (${proteinPct}% of calories).`,
    poweredBy: "offline_nlp",
    unmatched,
  };
}
