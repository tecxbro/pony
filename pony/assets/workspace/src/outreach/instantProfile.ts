import { analyzeSite, type AnalyzeDeps } from "./analyze";
import { safeFetch } from "./publicFetch";
import type { SiteProfile } from "./types";

type ProfileBusiness = {
  name: string;
  url: string | null;
  domain: string | null;
  category?: string | null;
  one_liner?: string | null;
  summary?: string | null;
  email?: string | null;
};

/** The CRM Instant reader, shared with demo-only authoring. No browser, model or persistence. */
export async function readInstantProfile(business: ProfileBusiness, deps: AnalyzeDeps = {}): Promise<SiteProfile> {
  let profile: SiteProfile;
  try {
    profile = await analyzeSite(business.url!, { ...deps, fetch: deps.fetch ?? safeFetch }, { browser: "never", maxPages: 5, timeoutMs: 9000, llm: false });
  } catch {
    profile = {
      url: business.url ?? "", domain: business.domain ?? "", name: business.name, summary: business.one_liner ?? business.summary ?? "",
      vertical: business.category ?? "", audience: "", offerings: [], tone: "friendly", socials: {}, contacts: business.email ? [{ kind: "email", value: business.email, source: business.url ?? "", confidence: 0.6 }] : [],
      channelsSeen: [], fetchedAt: new Date().toISOString(), analyzedWith: "heuristic",
    };
  }
  return { ...profile, name: business.name };
}
