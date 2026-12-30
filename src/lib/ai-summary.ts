import { siteConfig } from "@/config/site.config";
import type { CheckResult, PageSpeedData } from "./types";

function buildFallbackSummary(
  overallScore: number,
  checks: CheckResult[],
  pageSpeed: PageSpeedData | null
): string {
  const fails = checks.filter((c) => c.status === "fail");
  const warnings = checks.filter((c) => c.status === "warning");

  if (fails.length === 0 && warnings.length === 0) {
    return `দারুণ! আপনার ওয়েবসাইটের স্কোর ${overallScore}/100। মূল স্পিড, মোবাইল ভিউ, HTTPS এবং SEO বেসিক ঠিক আছে। নিয়মিত মনিটরিং করলে গ্রাহকরা দ্রুত ও নিরাপদ অভিজ্ঞতা পাবেন।`;
  }

  const issueNames = [...fails, ...warnings]
    .slice(0, 3)
    .map((c) => c.titleBn)
    .join(", ");

  if (overallScore >= 80) {
    return `আপনার সাইটের অবস্থা ভালো (${overallScore}/100), তবে ${issueNames} অংশে কিছুটা উন্নতি করলে গ্রাহকদের অভিজ্ঞতা ও গুগল র‍্যাঙ্কিং আরও ভালো হবে।`;
  }

  if (pageSpeed && pageSpeed.performanceScore < 50) {
    return `আপনার ওয়েবসাইটের স্পিড কম (${overallScore}/100)। মোবাইল ডেটায় সাইট দেরিতে খুললে অনেক গ্রাহক না কিনেই চলে যান। বিশেষ করে ${issueNames} দ্রুত ঠিক করা জরুরি।`;
  }

  return `আপনার ওয়েবসাইটে কিছু গুরুত্বপূর্ণ সমস্যা পাওয়া গেছে (স্কোর ${overallScore}/100)। ${issueNames} ঠিক করলে সাইটের গতি, নিরাপত্তা এবং গুগল ভিজিবিলিটি স্পষ্টভাবে বাড়বে।`;
}

function buildPrompt(
  url: string,
  overallScore: number,
  checks: CheckResult[],
  pageSpeed: PageSpeedData | null
): string {
  const lines = checks.map(
    (c) => `- ${c.title}: ${c.status}${c.metric ? ` (${c.metric})` : ""}`
  );
  if (pageSpeed) {
    lines.push(
      `- PageSpeed Details: LCP ${pageSpeed.lcp}, CLS ${pageSpeed.cls}, TBT ${pageSpeed.tbt}`
    );
  }
  return [
    "তুমি একজন বন্ধুত্বপূর্ণ বাংলাদেশি ওয়েব কনসালটেন্ট (SiteSastho by MavroNex Solutions)।",
    "নিচের ওয়েবসাইট হেলথ চেকের ফলাফল দেখে ২-৩ লাইনে খুব সহজ, ঘরোয়া বাংলায় একটি সারাংশ লিখো।",
    "কোনো জটিল টেকনিক্যাল শব্দ ব্যাখ্যা ছাড়া ব্যবহার করবে না। ব্যবসার মালিকের জন্য কেন এটা গুরুত্বপূর্ণ সেটা বলবে।",
    `Website: ${url}`,
    `Overall Score: ${overallScore}/100`,
    "Checks:",
    ...lines,
  ].join("\n");
}

async function tryGemini(prompt: string): Promise<string | null> {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) return null;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), siteConfig.limits.aiTimeoutMs);
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(key)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.4, maxOutputTokens: 220 },
        }),
        signal: controller.signal,
      }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    return text && text.length > 20 ? text : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

async function tryGroq(prompt: string): Promise<string | null> {
  const key = process.env.GROQ_API_KEY?.trim();
  if (!key) return null;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), siteConfig.limits.aiTimeoutMs);
  try {
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile",
        messages: [{ role: "user", content: prompt }],
        temperature: 0.4,
        max_tokens: 220,
      }),
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const text = data.choices?.[0]?.message?.content?.trim();
    return text && text.length > 20 ? text : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

async function tryOpenRouter(prompt: string): Promise<string | null> {
  const key = process.env.OPENROUTER_API_KEY?.trim();
  if (!key) return null;

  const customModel = process.env.OPENROUTER_MODEL?.trim();
  const candidates = customModel
    ? [customModel]
    : ["particle-ai/particle-1:free", "google/gemma-4-26b-a4b-it:free", "openrouter/free"];

  for (const model of candidates) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), siteConfig.limits.aiTimeoutMs);
    try {
      const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${key}`,
          "HTTP-Referer": siteConfig.links.website,
          "X-Title": siteConfig.appName,
        },
        body: JSON.stringify({
          model,
          messages: [{ role: "user", content: prompt }],
          temperature: 0.4,
          max_tokens: 260,
        }),
        signal: controller.signal,
      });
      if (!res.ok) continue;
      const data = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const text = data.choices?.[0]?.message?.content?.trim();
      if (text && text.length > 20) return text;
    } catch {
      continue;
    } finally {
      clearTimeout(timeout);
    }
  }
  return null;
}

export async function generateBengaliSummary(
  url: string,
  overallScore: number,
  checks: CheckResult[],
  pageSpeed: PageSpeedData | null
): Promise<{ text: string; source: "openrouter" | "gemini" | "groq" | "fallback" }> {
  const fallback = buildFallbackSummary(overallScore, checks, pageSpeed);

  const hasOpenRouter = Boolean(process.env.OPENROUTER_API_KEY?.trim());
  const hasGemini = Boolean(process.env.GEMINI_API_KEY?.trim());
  const hasGroq = Boolean(process.env.GROQ_API_KEY?.trim());
  if (!hasOpenRouter && !hasGemini && !hasGroq) {
    return { text: fallback, source: "fallback" };
  }

  const prompt = buildPrompt(url, overallScore, checks, pageSpeed);

  if (hasOpenRouter) {
    const openRouterText = await tryOpenRouter(prompt);
    if (openRouterText) return { text: openRouterText, source: "openrouter" };
  }

  if (hasGemini) {
    const geminiText = await tryGemini(prompt);
    if (geminiText) return { text: geminiText, source: "gemini" };
  }

  if (hasGroq) {
    const groqText = await tryGroq(prompt);
    if (groqText) return { text: groqText, source: "groq" };
  }

  return { text: fallback, source: "fallback" };
}
