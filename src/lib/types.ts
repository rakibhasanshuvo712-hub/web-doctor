export type CheckStatus = "pass" | "warning" | "fail" | "unavailable";

export type CheckId =
  | "pagespeed"
  | "https"
  | "mobile"
  | "seo"
  | "response"
  | "availability"
  | "security"
  | "links"
  | "ux"
  | "errors";

export interface CheckDetail {
  label: string;
  value: string;
  ok: boolean;
}

export interface CheckResult {
  id: CheckId;
  code: string;
  title: string;
  titleBn: string;
  status: CheckStatus;
  score: number | null; // 0-100 for this check, or null if unavailable
  summary: string; // one-line simple Bengali explanation of why it matters
  metric?: string; // concise primary reading e.g. "1.8s", "200 OK", "86/100"
  details?: CheckDetail[];
}

export interface PageSpeedSuggestion {
  title: string;
  displayValue?: string;
  descriptionBn: string;
}

export interface PageSpeedData {
  performanceScore: number;
  lcp: string;
  cls: string;
  tbt: string;
  fcp: string;
  suggestions: PageSpeedSuggestion[];
}

export interface HealthReport {
  url: string;
  finalUrl: string;
  checkedAt: string;
  overallScore: number;
  gradeBn: string;
  verdictBn: string;
  checks: CheckResult[];
  pageSpeed: PageSpeedData | null;
  aiSummary: string;
  aiSource: "openrouter" | "gemini" | "groq" | "fallback";
  counts: {
    pass: number;
    warning: number;
    fail: number;
    unavailable: number;
  };
}

export interface LeadRecord {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  checkedUrl: string;
  overallScore: number;
  scoresJson: string | null;
  createdAt: string;
}
