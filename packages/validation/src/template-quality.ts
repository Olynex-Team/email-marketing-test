import type { BuilderContent } from "./builder";

export type QualityCheckStatus = "pass" | "warn" | "fail";

export interface EmailQualityCheck {
  id: string;
  label: string;
  status: QualityCheckStatus;
  detail: string;
}

export interface EmailQualityReport {
  score: number;
  grade: "A" | "B" | "C" | "D";
  htmlSizeKb: number;
  gmailClipSafe: boolean;
  checks: EmailQualityCheck[];
}

const SPAM_TRIGGER_PATTERN =
  /\b(act now|guarantee[sd]?|free money|winner|100% free|click below|urgent action|no obligation|risk-free|buy direct|cash bonus)\b/i;

/**
 * Evaluates deliverability, inbox placement, accessibility, and Gmail size guardrails
 * for any email template or campaign draft.
 */
export function analyzeEmailQuality(input: {
  subject?: string | null;
  previewText?: string | null;
  htmlContent?: string | null;
  textContent?: string | null;
  builderContent?: BuilderContent | null;
}): EmailQualityReport {
  const subject = (input.subject || "").trim();
  const previewText = (input.previewText || "").trim();
  const html = input.htmlContent || "";
  const text = (input.textContent || "").trim();
  const checks: EmailQualityCheck[] = [];
  let score = 100;

  // 1. Subject line check
  if (!subject) {
    score -= 20;
    checks.push({
      id: "subject",
      label: "Subject Line",
      status: "fail",
      detail: "Subject line is missing.",
    });
  } else if (subject.length < 15 || subject.length > 78) {
    score -= 6;
    checks.push({
      id: "subject",
      label: "Subject Line Length",
      status: "warn",
      detail: `${subject.length} chars (sweet spot is 25–65 chars for mobile & desktop).`,
    });
  } else {
    checks.push({
      id: "subject",
      label: "Subject Line Length",
      status: "pass",
      detail: `${subject.length} chars — crisp length for mobile & inbox views.`,
    });
  }

  // 2. Preview text / Preheader
  if (!previewText) {
    score -= 10;
    checks.push({
      id: "preheader",
      label: "Inbox Preview Text",
      status: "warn",
      detail: "Add preview text to boost open rates instead of showing code snippets.",
    });
  } else if (previewText.length < 25) {
    score -= 4;
    checks.push({
      id: "preheader",
      label: "Inbox Preview Text",
      status: "warn",
      detail: `${previewText.length} chars — consider 35–100 chars for stronger context.`,
    });
  } else {
    checks.push({
      id: "preheader",
      label: "Inbox Preview Text",
      status: "pass",
      detail: `${previewText.length} chars configured cleanly.`,
    });
  }

  // 3. Unsubscribe compliance check
  const hasUnsubscribe =
    html.includes("{{unsubscribe_url}}") ||
    html.includes("{{unsubscribeUrl}}") ||
    /unsubscribe|manage preferences|opt[- ]out/i.test(html);
  if (!hasUnsubscribe) {
    score -= 20;
    checks.push({
      id: "unsubscribe",
      label: "Unsubscribe Compliance",
      status: "fail",
      detail:
        "Include a Footer block or {{unsubscribe_url}} tag for CAN-SPAM / Gmail compliance.",
    });
  } else {
    checks.push({
      id: "unsubscribe",
      label: "Unsubscribe Compliance",
      status: "pass",
      detail: "Unsubscribe tag or footer link detected.",
    });
  }

  // 4. Gmail 102 KB clipping guardrail
  const htmlBytes =
    typeof TextEncoder !== "undefined"
      ? new TextEncoder().encode(html).length
      : html.length;
  const htmlSizeKb = Number((htmlBytes / 1024).toFixed(1));
  const gmailClipSafe = htmlSizeKb < 102;
  if (!gmailClipSafe) {
    score -= 18;
    checks.push({
      id: "gmail-size",
      label: "Gmail Clipping Weight",
      status: "fail",
      detail: `${htmlSizeKb} KB exceeds Gmail's 102 KB limit and will clip in inbox.`,
    });
  } else if (htmlSizeKb > 75) {
    score -= 5;
    checks.push({
      id: "gmail-size",
      label: "Gmail Clipping Weight",
      status: "warn",
      detail: `${htmlSizeKb} KB — approaching Gmail's 102 KB clipping ceiling.`,
    });
  } else {
    checks.push({
      id: "gmail-size",
      label: "Gmail Clipping Weight",
      status: "pass",
      detail: `${htmlSizeKb} KB — well under Gmail's 102 KB threshold.`,
    });
  }

  // 5. Spam trigger heuristic check
  const combinedCopy = `${subject} ${previewText} ${text}`;
  const hasShouting = /\b[A-Z]{5,}\b/.test(subject) || /!!!|\$\$\$/.test(subject);
  const spamMatch = SPAM_TRIGGER_PATTERN.exec(combinedCopy);
  if (hasShouting || spamMatch) {
    score -= 10;
    checks.push({
      id: "spam-tone",
      label: "Spam Filter Tone",
      status: "warn",
      detail: spamMatch
        ? `Phrase "${spamMatch[0]}" or heavy punctuation can trigger Promotions/Spam filters.`
        : "Avoid all-caps words or multiple exclamation marks in the subject line.",
    });
  } else {
    checks.push({
      id: "spam-tone",
      label: "Spam Filter Tone",
      status: "pass",
      detail: "Clean copy without high-risk spam trigger patterns.",
    });
  }

  // 6. Accessibility (Alt tags on images)
  const missingAlt =
    input.builderContent?.sections?.some((s) => {
      if (s.type === "image") return !s.alt?.trim();
      if (s.type === "columns") return !s.imageAlt?.trim();
      if (s.type === "hero" && s.imageUrl) return !s.imageAlt?.trim();
      return false;
    }) ?? /<img\b(?![^>]*\balt=)[^>]*>/i.test(html);

  if (missingAlt) {
    score -= 6;
    checks.push({
      id: "alt-text",
      label: "Image Alt Accessibility",
      status: "warn",
      detail: "One or more images lack descriptive alt text when images are blocked.",
    });
  } else {
    checks.push({
      id: "alt-text",
      label: "Image Alt Accessibility",
      status: "pass",
      detail: "All visual imagery has alt text coverage.",
    });
  }

  // 7. Liquid personalization check
  const hasMergeTag = /\{\{\s*[a-zA-Z0-9_.]/.test(`${subject} ${html}`);
  checks.push({
    id: "personalization",
    label: "Personalization Tags",
    status: hasMergeTag ? "pass" : "warn",
    detail: hasMergeTag
      ? "Merge tags (e.g. {{firstName}}) active for dynamic rendering."
      : "No personalization tags detected — adding {{firstName}} often lifts engagement.",
  });

  const clampedScore = Math.max(0, Math.min(100, score));
  const grade: EmailQualityReport["grade"] =
    clampedScore >= 90
      ? "A"
      : clampedScore >= 75
        ? "B"
        : clampedScore >= 60
          ? "C"
          : "D";

  return {
    score: clampedScore,
    grade,
    htmlSizeKb,
    gmailClipSafe,
    checks,
  };
}
