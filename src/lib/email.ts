/**
 * Transactional email through Resend (server only).
 *
 * No domain is verified yet, so mail is sent from Resend's test sender
 * (onboarding@resend.dev). Resend only delivers that to the account owner's
 * own address; for anyone else it refuses, and we report `sent: false`
 * instead of failing the signup. Verifying a domain and setting EMAIL_FROM
 * makes it work for everyone, with no code change.
 */
import type { Report } from "./engine";
import { usd } from "./format";

const FROM = process.env.EMAIL_FROM || "ShrinkYourBills <onboarding@resend.dev>";

export interface EmailContent {
  subject: string;
  text: string;
}

export function buildEmail(kind: "report" | "price_alert", report: Report, shareUrl: string): EmailContent {
  if (kind === "price_alert") {
    return {
      subject: "You're on the ShrinkYourBills price-drop list",
      text: [
        "Thanks for signing up.",
        "",
        `Your LLM bill today: ${usd(report.currentMonthly)}/month. We'll email you when a price change would save you money.`,
        "",
        `Your report: ${shareUrl}`,
        "",
        "ShrinkYourBills, a free tool from Meterline.",
      ].join("\n"),
    };
  }
  return {
    subject: `Your LLM bill could drop by ${usd(report.monthlySavings)}/month`,
    text: [
      "Here is your ShrinkYourBills report.",
      "",
      `You pay now: ${usd(report.currentMonthly)}/month`,
      `You could pay: ${usd(report.optimisedMonthly)}/month`,
      `Saved per year: ${usd(report.annualSavings)}`,
      "",
      `Full breakdown: ${shareUrl}`,
      "",
      "Estimates use published list prices. Test any cheaper model on your own prompts before switching.",
      "ShrinkYourBills, a free tool from Meterline.",
    ].join("\n"),
  };
}

export async function sendEmail(to: string, content: EmailContent): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return false;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: FROM, to: [to], subject: content.subject, text: content.text }),
      signal: AbortSignal.timeout(8_000),
    });
    return res.ok;
  } catch {
    return false;
  }
}
