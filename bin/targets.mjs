import { stat } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

/** Prefer the shared skills location, with compatibility for existing agent configurations. */
export async function installationTargets({ agent, skillsDir, userDirectory = os.homedir() } = {}) {
  if (agent !== undefined && !["codex", "claude", "both"].includes(agent)) throw new Error("Unknown explicit agent target. Omit --agent for automatic setup.");
  if (skillsDir && agent === "both") throw new Error("Use --skills-dir without --agent both.");
  const shared = path.join(userDirectory, ".agents/skills");
  const compatibility = path.join(userDirectory, ".claude/skills");
  let directories;
  if (skillsDir) directories = [path.resolve(skillsDir)];
  else if (agent === "codex") directories = [shared];
  else if (agent === "claude") directories = [compatibility];
  else if (agent === "both") directories = [shared, compatibility];
  else {
    directories = [shared];
    const configured = await stat(path.join(userDirectory, ".claude")).then(entry => entry.isDirectory(), error => {
      if (error.code === "ENOENT") return false;
      throw error;
    });
    if (configured) directories.push(compatibility);
  }
  return [...new Set(directories)].map(directory => path.join(directory, "pony"));
}
