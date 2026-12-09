import { z } from "zod";
import { authoringDocumentSchema, toDemoFlow } from "@/cli/authoring";
import { compileDemo, validateDemo } from "@/compiler";

/** Authoring and presentation are independent; a Deep flow keeps the agent's exact timeline. */
export type AuthoringMode = "instant" | "deep";

const deepDemoFieldsSchema = z.object({
  businessId: z.string().uuid(),
  demoId: z.string().uuid().optional(),
  story: z.string().trim().min(1).max(500),
  flow: z.record(z.string(), z.unknown()),
  companyReview: z.record(z.string(), z.unknown()).optional().describe("Separate original iMessage company authoring review: flowId, avatar source/exception and receiptExceptions. Required by the imported skill for newly authored company demos; not a flow field."),
  style: z.enum(["plain", "collab", "brand"]).optional(),
  caption: z.string().max(90).nullable().optional(),
  email: z.object({ subject: z.string().max(300), body: z.string().max(10000) }).nullable().optional(),
}).strict();
/** Offline render/validation envelopes have no CRM identity or implicit create operation. */
export const deepDemoResultSchema = deepDemoFieldsSchema.omit({ businessId: true });
export const deepDemoInputSchema = deepDemoFieldsSchema.superRefine((input, ctx) => {
  if (!input.demoId && !input.companyReview) ctx.addIssue({ code: "custom", path: ["companyReview"], message: "A new company Deep demo requires the separate original companyReview. Read the Deep workflow before authoring; an encoded full flow alone does not establish research or review." });
});

export type DeepDemoInput = z.infer<typeof deepDemoInputSchema>;

/** Validate without normalizing: authored times, receipts, drafts and richer events must survive saving. */
export function validateDeepFlow(input: unknown) {
  const document = authoringDocumentSchema.parse(input);
  if (document.platform !== "ios" || document.targets?.some((target) => target !== "ios")) {
    throw new Error("PONY previews use iOS. Submit an iOS flow and iOS targets.");
  }
  const checked = validateDemo(toDemoFlow(document, "ios"));
  if (!checked.ok) throw new Error(checked.issues.map((issue) => `${issue.path}: ${issue.message}`).join("\n"));
  const compiled = compileDemo(checked.demo);
  for (const checkpoint of document.checkpoints ?? []) {
    if (checkpoint.atMs < 0 || checkpoint.atMs > compiled.durationMs) {
      throw new Error(`Checkpoint ${checkpoint.id} must be within the compiled timeline (0–${compiled.durationMs} ms).`);
    }
  }
  return { flow: document as unknown as Record<string, unknown>, channel: document.channel ?? "imessage", durationMs: compiled.durationMs };
}
