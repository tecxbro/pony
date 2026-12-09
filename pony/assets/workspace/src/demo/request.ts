import { z } from "zod";
import { validateDeepFlow } from "@/crm/deepDemo";
import { assertDeepAssets } from "@/crm/deepAssets";
import { validateDeepCompanyReview } from "@/crm/deepCompanyReview";
import { compileDemo, validateDemo } from "@/compiler";
import { authoringDocumentSchema, toDemoFlow } from "@/cli/authoring";
import { createInstantDemo } from "./instant";

export const choicesSchema = z.object({
  mode: z.enum(["instant", "deep"]),
  presentation: z.enum(["legacy", "new"]),
  channel: z.enum(["imessage", "sms", "whatsapp", "telegram", "slack"]),
  style: z.enum(["plain", "collab", "brand"]).optional(),
});
export type Choices = z.infer<typeof choicesSchema>;
export const jobSchema = choicesSchema.extend({
  id: z.string().regex(/^[a-zA-Z0-9][a-zA-Z0-9_-]*$/),
  business: z.string().min(1).optional(),
  source: z.string().min(1).optional(),
  companyReview: z.string().min(1).optional(),
  caption: z.string().max(90).optional(),
}).strict().superRefine((job, ctx) => {
  if (!job.source && (!job.business || job.mode !== "instant")) ctx.addIssue({ code: "custom", message: "Deep needs an agent-authored source file; Instant needs a source file or CRM business." });
});
export const batchSchema = z.object({ jobs: z.array(jobSchema).min(1) }).strict().superRefine((batch, ctx) => {
  if (new Set(batch.jobs.map((job) => job.id)).size !== batch.jobs.length) ctx.addIssue({ code: "custom", message: "Each job needs a unique id." });
});

export function chosenStyle(choices: Choices) {
  const style = choices.style ?? (choices.presentation === "legacy" ? "plain" : "collab");
  if ((choices.presentation === "legacy") !== (style === "plain")) throw new Error("Legacy requires plain style; New requires collab or brand style.");
  return style;
}

export async function prepareDemo(input: unknown, choices: Choices, review?: unknown) {
  choicesSchema.parse(choices);
  const row = z.record(z.string(), z.unknown()).parse(input);
  const saved = "company" in row && !("flow" in row) ? await createInstantDemo(row, choices) : row.demo ? z.record(z.string(), z.unknown()).parse(row.demo) : row;
  if (saved.authoring_mode && saved.authoring_mode !== choices.mode) throw new Error(`Saved demo is ${saved.authoring_mode}; select that mode or author a new demo.`);
  const document = authoringDocumentSchema.parse(saved.flow ?? input);
  if (document.channel !== choices.channel) throw new Error(`Flow channel is ${document.channel ?? "unset"}; requested ${choices.channel}. Author the requested channel explicitly.`);
  const checked = validateDeepFlow(document);
  await assertDeepAssets(checked.flow);
  if (review) validateDeepCompanyReview(checked.flow, review);
  const validated = validateDemo(toDemoFlow(document, "ios"));
  if (!validated.ok) throw new Error(validated.issues.map((issue) => issue.message).join("\n"));
  return {
    choices: { ...choices, style: chosenStyle(choices) },
    flow: checked.flow,
    compiled: compileDemo(validated.demo),
    story: String(saved.story ?? document.title ?? document.id),
    name: document.contact.name,
    logo: document.contact.photo ?? (typeof saved.logo_url === "string" ? saved.logo_url : null),
    brand: typeof saved.brand_color === "string" ? saved.brand_color : null,
    siteColor: typeof saved.site_color === "string" ? saved.site_color : null,
    caption: typeof saved.caption === "string" ? saved.caption : `Customers text. ${document.contact.name} answers.`,
  };
}
export type PreparedDemo = Awaited<ReturnType<typeof prepareDemo>>;
