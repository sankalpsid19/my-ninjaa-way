import { NextRequest, NextResponse } from "next/server";
import { parseGoogleNutritionResults } from "@/lib/nutrition/google-nutrition";

interface GoogleSearchResponse {
  items?: Array<{
    title?: string;
    snippet?: string;
    link?: string;
  }>;
  error?: {
    message?: string;
  };
}

export async function GET(req: NextRequest) {
  const query = req.nextUrl.searchParams.get("q")?.trim() || "";
  if (query.length < 2 || query.length > 120) {
    return NextResponse.json({ error: "Enter a food name between 2 and 120 characters." }, { status: 400 });
  }

  const apiKey = process.env.GOOGLE_CSE_API_KEY;
  const searchEngineId = process.env.GOOGLE_CSE_CX;
  if (!apiKey || !searchEngineId) {
    return NextResponse.json(
      { error: "Google nutrition lookup is not configured. Set GOOGLE_CSE_API_KEY and GOOGLE_CSE_CX." },
      { status: 503 }
    );
  }

  const params = new URLSearchParams({
    key: apiKey,
    cx: searchEngineId,
    q: `${query} nutrition facts per 100 g`,
    num: "10",
  });

  try {
    const response = await fetch(`https://www.googleapis.com/customsearch/v1?${params}`, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(8000),
    });
    const result = (await response.json().catch(() => null)) as GoogleSearchResponse | null;
    if (!response.ok || !result) {
      console.error("Google nutrition lookup failed:", response.status, result?.error?.message || "Invalid response");
      return NextResponse.json({ error: "Google nutrition search is temporarily unavailable." }, { status: 502 });
    }

    const parsed = parseGoogleNutritionResults(result.items || []);
    return NextResponse.json(parsed);
  } catch (error) {
    console.error("Google nutrition lookup error:", error);
    return NextResponse.json({ error: "Google nutrition search is temporarily unavailable." }, { status: 502 });
  }
}
