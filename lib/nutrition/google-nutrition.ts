export const GOOGLE_NUTRIENT_KEYS = [
  "calories",
  "protein",
  "carbs",
  "fat",
  "fiber",
  "sugar",
  "saturatedFat",
  "sodium",
  "potassium",
  "calcium",
  "iron",
  "magnesium",
  "zinc",
  "vitaminA",
  "vitaminC",
  "vitaminD",
  "vitaminB12",
  "folate",
] as const;

export type GoogleNutritionKey = (typeof GOOGLE_NUTRIENT_KEYS)[number];
export type GoogleNutritionValues = Partial<Record<GoogleNutritionKey, number>>;

export interface GoogleNutritionSource {
  title: string;
  url: string;
}

interface GoogleSearchItem {
  title?: string;
  snippet?: string;
  link?: string;
}

const NUTRIENT_PATTERNS: Record<GoogleNutritionKey, RegExp> = {
  calories: /(?:calories|energy)\s*[:=-]?\s*(\d+(?:\.\d+)?)\s*(?:kcal|calories?)?/i,
  protein: /(?:protein)\s*[:=-]?\s*(\d+(?:\.\d+)?)\s*(?:g|grams?)?/i,
  carbs: /(?:total\s+carbohydrates?|carbohydrates?|carbs?)\s*[:=-]?\s*(\d+(?:\.\d+)?)\s*(?:g|grams?)?/i,
  fat: /(?:total\s+fat|fat)\s*[:=-]?\s*(\d+(?:\.\d+)?)\s*(?:g|grams?)?/i,
  fiber: /(?:dietary\s+fiber|fiber|fibre)\s*[:=-]?\s*(\d+(?:\.\d+)?)\s*(?:g|grams?)?/i,
  sugar: /(?:total\s+sugars?|sugars?)\s*[:=-]?\s*(\d+(?:\.\d+)?)\s*(?:g|grams?)?/i,
  saturatedFat: /(?:saturated\s+fat)\s*[:=-]?\s*(\d+(?:\.\d+)?)\s*(?:g|grams?)?/i,
  sodium: /(?:sodium)\s*[:=-]?\s*(\d+(?:\.\d+)?)\s*(?:mg|milligrams?|g|grams?)?/i,
  potassium: /(?:potassium)\s*[:=-]?\s*(\d+(?:\.\d+)?)\s*(?:mg|milligrams?|g|grams?)?/i,
  calcium: /(?:calcium)\s*[:=-]?\s*(\d+(?:\.\d+)?)\s*(?:mg|milligrams?|g|grams?)?/i,
  iron: /(?:iron)\s*[:=-]?\s*(\d+(?:\.\d+)?)\s*(?:mg|milligrams?|g|grams?)?/i,
  magnesium: /(?:magnesium)\s*[:=-]?\s*(\d+(?:\.\d+)?)\s*(?:mg|milligrams?|g|grams?)?/i,
  zinc: /(?:zinc)\s*[:=-]?\s*(\d+(?:\.\d+)?)\s*(?:mg|milligrams?|g|grams?)?/i,
  vitaminA: /(?:vitamin\s*A)\s*[:=-]?\s*(\d+(?:\.\d+)?)\s*(?:mcg|µg|ug|mg)?/i,
  vitaminC: /(?:vitamin\s*C)\s*[:=-]?\s*(\d+(?:\.\d+)?)\s*(?:mg|milligrams?)?/i,
  vitaminD: /(?:vitamin\s*D)\s*[:=-]?\s*(\d+(?:\.\d+)?)\s*(?:mcg|µg|ug|mg)?/i,
  vitaminB12: /(?:vitamin\s*B-?12|B-?12)\s*[:=-]?\s*(\d+(?:\.\d+)?)\s*(?:mcg|µg|ug|mg)?/i,
  folate: /(?:folate|folic\s+acid)\s*[:=-]?\s*(\d+(?:\.\d+)?)\s*(?:mcg|µg|ug|mg)?/i,
};

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

export function parseGoogleNutritionResults(items: GoogleSearchItem[]): {
  values: GoogleNutritionValues;
  sources: GoogleNutritionSource[];
} {
  const values: GoogleNutritionValues = {};
  const sources: GoogleNutritionSource[] = [];

  for (const item of items) {
    const text = `${item.title || ""}. ${item.snippet || ""}`;
    let contributed = false;

    for (const key of GOOGLE_NUTRIENT_KEYS) {
      if (values[key] !== undefined) continue;
      const match = text.match(NUTRIENT_PATTERNS[key]);
      if (!match) continue;

      const value = Number(match[1]);
      if (!Number.isFinite(value) || value < 0) continue;
      const unit = match[0].match(/\s*(mg|milligrams?|g|grams?|mcg|µg|ug)\s*$/i)?.[1]?.toLowerCase();
      const isMicrogramField = ["vitaminA", "vitaminD", "vitaminB12", "folate"].includes(key);
      const isMilligramField = ["sodium", "potassium", "calcium", "iron", "magnesium", "zinc"].includes(key);
      values[key] =
        (isMicrogramField && (unit === "mg" || unit?.startsWith("milligram"))) ||
        (isMilligramField && (unit === "g" || unit?.startsWith("gram")))
          ? value * 1000
          : value;
      contributed = true;
    }

    if (contributed && item.title && item.link && isHttpUrl(item.link)) {
      sources.push({ title: item.title, url: item.link });
    }
  }

  return { values, sources };
}
