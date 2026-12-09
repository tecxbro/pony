import { authoringDocumentSchema } from "@/cli/authoring";
import { companyReviewSchema, checkCompanyAuthoring } from "@/cli/company-review";
import { preflightAssets } from "@/cli/preflight";
import { realpathSync } from "node:fs";

/** PONY transport for the unchanged standalone company preflight; context stays outside DemoFlow. */
export function validateDeepCompanyReview(flow: unknown, raw: unknown, repoRoot = process.cwd()) {
  const document = authoringDocumentSchema.parse(flow);
  const review = companyReviewSchema.parse(raw);
  const root = realpathSync(repoRoot);
  preflightAssets(document, root);
  const issues = checkCompanyAuthoring(document, review, root);
  if (issues.length) throw new Error(issues.map((issue) => `${issue.path}: ${issue.message}`).join("\n"));
  return review;
}
