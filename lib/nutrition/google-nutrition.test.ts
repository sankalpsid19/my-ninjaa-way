import { test } from "node:test";
import assert from "node:assert/strict";
import { parseGoogleNutritionResults } from "./google-nutrition";

test("extracts nutrition values from Google snippets and includes contributing sources", () => {
  const result = parseGoogleNutritionResults([
    {
      title: "Nutrition facts",
      snippet: "Per 100 g: Calories: 265 kcal, Protein: 18.3 g, Carbohydrates: 1.2 g, Total fat: 20.8 g.",
      link: "https://example.com/nutrition",
    },
    {
      title: "Minerals",
      snippet: "Sodium: 300 mg, calcium: 480 mg.",
      link: "https://example.org/minerals",
    },
  ]);

  assert.deepEqual(result.values, {
    calories: 265,
    protein: 18.3,
    carbs: 1.2,
    fat: 20.8,
    sodium: 300,
    calcium: 480,
  });
  assert.deepEqual(result.sources, [
    { title: "Nutrition facts", url: "https://example.com/nutrition" },
    { title: "Minerals", url: "https://example.org/minerals" },
  ]);
});

test("keeps the first parsed value for a nutrient and ignores invalid source URLs", () => {
  const result = parseGoogleNutritionResults([
    { title: "First", snippet: "Calories: 100 kcal", link: "javascript:alert(1)" },
    { title: "Second", snippet: "Calories: 120 kcal, protein: 4 g", link: "https://example.com" },
  ]);

  assert.deepEqual(result.values, { calories: 100, protein: 4 });
  assert.deepEqual(result.sources, [{ title: "Second", url: "https://example.com" }]);
});

test("returns no values for snippets without recognized nutrition fields", () => {
  assert.deepEqual(parseGoogleNutritionResults([{ title: "Food", snippet: "A delicious food.", link: "https://example.com" }]), {
    values: {},
    sources: [],
  });
});

test("converts gram minerals to milligrams and milligram vitamins to micrograms", () => {
  const result = parseGoogleNutritionResults([
    {
      title: "Nutrient information",
      snippet: "Sodium: 0.3 g, vitamin D: 0.002 mg.",
      link: "https://example.com/nutrients",
    },
  ]);

  assert.deepEqual(result.values, { sodium: 300, vitaminD: 2 });
});
