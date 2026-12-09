import { z } from "zod";
import type { DemoChannel } from "@/contracts";
import { playbookDemo } from "@/crm/playbook";
import { DEFAULT_NOW_MS, lintGeneratedFlow, normalizeFlow, validateFlowDocument } from "@/outreach/flow";
import type { SiteProfile } from "@/outreach/types";
import { readInstantProfile } from "@/outreach/instantProfile";
import type { AnalyzeDeps } from "@/outreach/analyze";
import type { Choices } from "./request";

const webUrl = z.string().url().refine((value) => /^https?:\/\//.test(value), "Use an HTTP(S) website URL.");
const lineSchema = z.object({
  from: z.enum(["customer", "business"]),
  text: z.string().min(1).max(320),
  link: z.object({ url: webUrl, title: z.string().min(1) }).nullable().optional(),
}).strict();
export type InstantLine = z.infer<typeof lineSchema>;

/** Same inputs as CRM Instant: business, optional cached profile, variant or explicit write_demo copy. */
export const instantInputSchema = z.object({
  company: z.object({
    name: z.string().trim().min(1).max(150),
    url: webUrl,
    icp: z.number().int().min(1).max(10).optional(),
    category: z.string().optional(),
    city: z.string().optional(),
    logo: z.string().min(1).optional(),
    brandColor: z.string().optional(),
    siteColor: z.string().optional(),
  }).strict(),
  profile: z.object({
    summary: z.string().optional(),
    vertical: z.string().optional(),
    offerings: z.array(z.string()).optional(),
    textSample: z.string().optional(),
    pages: z.array(webUrl).optional(),
    facts: z.object({
      prices: z.array(z.string()).optional(), hours: z.array(z.string()).optional(),
      locations: z.array(z.string()).optional(), policies: z.array(z.string()).optional(),
    }).strict().optional(),
  }).passthrough().optional(),
  id: z.string().regex(/^[a-zA-Z0-9][a-zA-Z0-9_-]*$/).optional(),
  story: z.string().trim().min(1).max(500).optional(),
  lines: z.array(lineSchema).min(3).max(12).optional(),
  variant: z.number().int().nonnegative().optional(),
  caption: z.string().max(90).optional(),
}).strict().superRefine((input, ctx) => {
  if (input.lines && !input.story) ctx.addIssue({ code: "custom", message: "Supply the story for the written conversation.", path: ["story"] });
});

/** Shared Instant pacing/validation for browser/MCP and local authoring. No provider or persistence. */
export function instantFlowFromLines(business: { name: string; url: string | null; domain: string | null }, siteProfile: SiteProfile | null, channel: DemoChannel, story: string, lines: InstantLine[], flowId: string) {
  const profile = siteProfile ?? ({ url: "", domain: business.domain ?? "", name: business.name, summary: "", vertical: "", audience: "", offerings: [], tone: "", socials: {}, contacts: [], channelsSeen: [], fetchedAt: new Date().toISOString() } satisfies SiteProfile);
  const host = business.domain ?? (business.url ? new URL(business.url).hostname.replace(/^www\./, "") : "example.com");
  let at = DEFAULT_NOW_MS - 60000;
  let previous = "";
  const messages: Record<string, unknown>[] = [];
  lines.forEach((line, index) => {
    if (index > 0) at += line.from === "customer" ? 1400 + previous.length * 18 + line.text.length * 50 : 1900 + Math.min(1100, line.text.length * 10);
    previous = line.text;
    const id = `m${messages.length + 1}`;
    messages.push(line.from === "customer" ? { id, direction: "outgoing", text: line.text, atMs: at, status: "read" } : { id, direction: "incoming", text: line.text, atMs: at });
    if (line.link && line.from === "business") {
      at += 900;
      messages.push({ id: `m${messages.length + 1}`, direction: "incoming", kind: "link", text: line.link.url, atMs: at, link: { url: line.link.url, title: line.link.title, host: (() => { try { return new URL(line.link!.url).hostname.replace(/^www\./, ""); } catch { return host; } })() } });
    }
  });
  const initials = business.name.split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "").join("") || "K";
  const flow = normalizeFlow({ id: flowId, platform: "ios", channel, theme: "light", contact: { name: business.name, initials }, nowMs: DEFAULT_NOW_MS, draft: "", typing: false, screen: "conversation", targets: ["ios"], messages, events: [] }, { flowId, channel, businessName: business.name });
  const checked = validateFlowDocument(flow);
  const issues = [...checked.issues, ...lintGeneratedFlow(flow, { channel, profile: { ...profile, name: business.name }, durationMs: checked.durationMs })];
  if (issues.length || checked.durationMs === undefined) throw new Error(`The demo didn't pass validation. Fix these and try again:\n${issues.slice(0, 12).map((issue) => `- ${issue.path}: ${issue.message}`).join("\n")}`);
  flow.checkpoints = [{ id: "opening", atMs: 0 }, { id: "final", atMs: checked.durationMs }];
  return { flow, story: story.trim() || String(flow.title), durationMs: checked.durationMs };
}

/** Both CRM make_demo and local Instant use this exact playbook and pacing path. */
export function instantFlowFromProfile(business: Parameters<typeof playbookDemo>[0] & { domain: string | null }, profile: SiteProfile, channel: DemoChannel, variant: number, flowId: string) {
  const play = playbookDemo(business, profile, variant);
  return instantFlowFromLines(business, profile, channel, play.story, play.lines, flowId);
}

export async function createInstantDemo(raw: unknown, choices: Choices, deps: AnalyzeDeps = {}) {
  if (choices.mode !== "instant") throw new Error("An Instant brief cannot replace a Deep authored timeline.");
  const input = instantInputSchema.parse(raw);
  const company = input.company;
  const domain = new URL(company.url).hostname.replace(/^www\./, "");
  const business = { id: input.id ?? "local", name: company.name, url: company.url, domain, icp: company.icp ?? null, category: company.category ?? null, city: company.city ?? null };
  const profile: SiteProfile = input.profile
    ? { url: company.url, domain, name: company.name, summary: "", vertical: company.category ?? "", offerings: [], audience: "", tone: "friendly", socials: {}, contacts: [], channelsSeen: [], fetchedAt: new Date().toISOString(), analyzedWith: "heuristic", ...input.profile }
    : await readInstantProfile(business, deps);
  const slug = company.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "company";
  const flowId = input.id ?? `${slug}-instant-${choices.channel}`;
  const result = input.lines
    ? instantFlowFromLines(business, profile, choices.channel, input.story!, input.lines, flowId)
    : instantFlowFromProfile(business, profile, choices.channel, input.variant ?? 0, flowId);
  if (company.logo) result.flow.contact = { ...(result.flow.contact as object), photo: company.logo };
  return { story: result.story, authoring_mode: "instant", via: input.lines ? "caller" : "template", profile, flow: result.flow, caption: input.caption ?? null, logo_url: company.logo ?? null, brand_color: company.brandColor ?? null, site_color: company.siteColor ?? null };
}
