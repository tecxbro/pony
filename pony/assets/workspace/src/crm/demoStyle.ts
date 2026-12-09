/** How a demo video is framed: the phone on its own, a collab split with the business, or the phone on their brand colour. */
export type DemoStyle = "plain" | "collab" | "brand";

export const DEMO_STYLES: { key: DemoStyle; label: string; sub: string }[] = [
  { key: "collab", label: "Collab", sub: "Their colour on top, Keiki below" },
  { key: "brand", label: "Their brand", sub: "The phone on their colour" },
  { key: "plain", label: "Classic", sub: "Just the phone, no frame" },
];

export const DEFAULT_STYLE: DemoStyle = "collab";

export function isStyle(value: unknown): value is DemoStyle {
  return value === "plain" || value === "collab" || value === "brand";
}

/** "Agentcard's", "ManyPixels'". */
export function possessive(name: string): string {
  return /s$/i.test(name.trim()) ? `${name.trim()}'` : `${name.trim()}'s`;
}

const WHO: Record<number, string> = { 4: "Guests", 5: "Clients", 8: "Clients", 10: "Developers" };

/** The line under the phone, e.g. "Developers text. Agentcard answers." */
export function defaultCaption(name: string, icp: number | null): string {
  return `${WHO[icp ?? 0] ?? "Customers"} text. ${shortName(name)} answers.`;
}

/** Splits a caption into the bold first sentence and the quieter rest. */
export function splitCaption(caption: string): [string, string] {
  const match = /^(.+?[.!?])\s+(.+)$/.exec(caption.trim());
  return match ? [match[1], match[2]] : [caption.trim(), ""];
}

const ON: Record<string, string> = { business: "in Apple Messages for Business", imessage: "on iMessage", whatsapp: "on WhatsApp", sms: "by text", telegram: "on Telegram", slack: "in Slack" };

export function endCard(name: string, channel: string) {
  const line = channel === "business" ? "It answers in Messages for Business, day or night." : `It answers ${ON[channel] ?? "by text"} and everywhere else, day or night.`;
  return { title: `${possessive(shortName(name))} agent is ready.`, line, cta: "Claim it at onkeiki.com" };
}

/** Video size for a style: the stage is a 4:5 post, plain is the phone itself. */
export function frameSize(style: DemoStyle): { width: number; height: number } {
  return style === "plain" ? { width: 680, height: 1440 } : { width: 1080, height: 1350 };
}

/**
 * The stage timeline (ms). The chat plays from CHAT_AT for the conversation's length; then the phone leaves
 * and the end card holds.
 */
export const BEATS = { openMs: 2400, chatAt: 3200, holdMs: 900, outMs: 700, endMs: 2600 } as const;

export function stageDuration(chatMs: number): number {
  return BEATS.chatAt + chatMs + BEATS.holdMs + BEATS.outMs + BEATS.endMs;
}

/** Which file to render: one demo, on one channel, in one style. */
export type RenderTarget = { demoId: string; channel: string; style: DemoStyle };

/** What the branded stage needs from the demo and business rows. */
export type StageInfo = { name: string; logo: string | null; brand: string | null; siteColor: string | null; caption: string };

export function stageInfo(row: { name: string; business_id: string; logo_url: string | null; domain: string | null; brand_color: string | null; site_color: string | null; icp: number | null; caption: string | null }): StageInfo {
  return { name: row.name, logo: row.logo_url || row.domain ? `/api/logo/${row.business_id}` : null, brand: row.brand_color, siteColor: row.site_color, caption: row.caption?.trim() || defaultCaption(row.name, row.icp) };
}

const LEGAL = /[,\s]+(llc|l\.l\.c\.|pllc|inc\.?|incorporated|ltd\.?|limited|corp\.?|corporation|co\.|company|llp|lp|p\.?c\.?|p\.?a\.?|gmbh|s\.?a\.?|dds|d\.d\.s\.|dmd|md|m\.d\.|b\.h\.sc\.?)$/i;

/**
 * The name as it fits on the phone's contact header and in the video's lines: no legal suffixes or
 * credentials, no taglines, and at most `max` characters, cut on a word, never mid-word.
 * "Comite Center for Precision Medicine & Healthy Longevity" → "Comite Center".
 */
export function shortName(full: string, max = 24): string {
  let name = full.replace(/\s*\([^)]*\)/g, "").replace(/\s+/g, " ").trim();
  for (let i = 0; i < 4 && LEGAL.test(name); i += 1) name = name.replace(LEGAL, "").trim();
  name = name.split(/\s+[|–—-]\s+|:\s/)[0].trim();
  if (name.length <= max) return name || full.trim();
  const beforeComma = name.split(",")[0].trim();
  if (name.includes(",") && beforeComma.split(" ").length >= 2) name = beforeComma;
  name = name.replace(/^the\s+/i, "");
  // Drop a trailing "for …", "of …", "at …", "in …" phrase, then anything after an "&" / "and".
  const lead = name.split(/\s+(?:for|of|at|in|by|on)\s+/i)[0];
  if (lead.split(" ").length >= 2 || lead.length >= 4) name = lead;
  if (name.length > max) name = name.split(/\s+(?:&|and|\+)\s+/i)[0];
  if (name.length > max) {
    const words = name.split(" ");
    let out = "";
    for (const word of words) {
      if ((out ? `${out} ${word}` : word).length > max) break;
      out = out ? `${out} ${word}` : word;
    }
    name = out || name.slice(0, max);
  }
  return name.replace(/[\s&,+-]+$/, "").trim() || full.trim().slice(0, max);
}
