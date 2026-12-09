---
name: pony
description: Create, edit and deliver sales demo videos from a company URL or an existing conversation using PONY's bundled messaging UI and original demo workflows.
metadata:
  version: "0.1"
---

# PONY 0.1

Turn the salesperson's company brief into finished demo videos. Handle setup, research, authoring, rendering and file delivery in this conversation; the salesperson should not need to write JSON or operate the renderer.

## Set up the bundled workspace

This skill is self-contained. Its `assets/workspace/` contains the actual UI components, engine, technical docs and original skills; no PONY repository checkout or CRM account is needed. Resolve paths from this SKILL.md's installed directory, never from another machine's home folder.

For a new project, run `node <this-skill-directory>/scripts/create-workspace.mjs <new-workspace-directory>`, choosing a fresh directory in the user's working area. Run `npm ci` there using its bundled lockfile. Reuse a workspace from this same PONY version for subsequent demos. Keep company sources, assets and final exports in that workspace; do not write them into the installed skill.

The workstation needs Node 22.12+ and npm. For video, check for `ffmpeg`, `ffprobe` and the locked Playwright Chromium. Install Chromium with `npx playwright install chromium` when needed and authorized by the host. Report a missing system prerequisite clearly; do not replace the UI or deliver an incomplete recording as a finished demo. Use browser capabilities only within the user's permissions.

## Make the demo

In the workspace, read `.agents/skills/pony-demo-creator/SKILL.md` and follow its selected workflow. Preserve supplied company, count, channel and mode choices. Ask together for any missing **Instant/Deep**, **Legacy/New** and **channel** choices. Load the selected bundle once with `npm run demo -- workflow` and its explicit flags; then execute those instructions. All original imported skills remain intact in this bundle.

Instant uses the existing bounded HTML reader and playbook. Deep uses the original company research and full conversation-authoring workflow. The agent performs the research; recording JSON does not perform it. Preserve a supplied transcript and untouched passages during edits.

Use the bundled UI and supported flow features. Run the actual validator, compiler and recorder through `npm run demo -- ...`. Inspect the opening, proof, ending and motion when browser use is authorized. Deliver the complete MP4 with a clickable local file link and disclose any review that could not be performed. Keep source assets and authoring evidence alongside the result.

The CRM is not included. Use local source files and batches; do not use `--crm` or the inherited CRM persistence examples. Making a demo does not authorize sending it to a prospect, publishing it, or operating real payments. Share the finished files in the current conversation for the salesperson to use.
