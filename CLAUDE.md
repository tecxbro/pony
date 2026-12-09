# PONY 0.1 agent setup

## Start here

- This folder is the PONY installer and bundled skill. Read `README.md` for the teammate-facing overview.
- When asked to set up PONY, perform the setup in this chat; the salesperson should not need to operate the terminal or author JSON.
- Use the current agent's identity to select Codex or Claude Code. Ask only if the target agent is unknown; install both only when requested.
- Keep the bundled UI and original skills intact. Create demos in a separate working directory.

## Install PONY

- Check Node 22.12+ and npm with `node --version` and `npm --version`. Report a missing prerequisite and follow the host's installation permissions.
- Run the matching command from this folder:

| Target | Command |
| --- | --- |
| Codex | `node bin/pony.mjs install --agent codex` |
| Claude Code | `node bin/pony.mjs install --agent claude` |
| Both, when requested | `node bin/pony.mjs install --agent both` |

- The installer prints the installed skill directory. Read its `SKILL.md` and use that directory for the next step.
- If PONY is already installed, inspect the existing version and preserve it; the installer refuses overwrites. Do not delete an existing skill to bypass that protection.
- Future chats may need the agent to reopen before `$pony` (Codex) or `/pony` (Claude Code) appears. Continue setup now by reading the installed skill directly.

## Prepare the demo workspace

- Choose a fresh directory in the user's working area, or reuse their existing PONY 0.1 workspace.
- For a fresh directory, run `node <installed-skill-directory>/scripts/create-workspace.mjs <new-workspace-directory>` with the actual resolved paths, quoting paths containing spaces.
- Run the following commands from the created workspace, using its bundled lockfile:

| Task | Command |
| --- | --- |
| Install dependencies | `npm ci` |
| Check the renderer commands | `npm run demo -- --help` |
| Verify original skill files | `node scripts/check-imported-demo-skills.mjs` |
| Validate the fictional sample | `npm run demo -- validate docs/examples/minimal-flow.json` |

- Check `ffmpeg -version` and `ffprobe -version` before promising video export. Report missing system tools and resolve them within the host's installation permissions.
- Recording also needs the locked Playwright Chromium. Use `npx playwright install chromium` in the workspace when it is missing and the download is authorized.
- Browser launch, preview, recording and visual review follow the user's and host's permissions; setup checks do not grant browser permission.

## Continue with the salesperson's request

- Read the workspace's `.agents/skills/pony-demo-creator/SKILL.md` and follow its selected workflow in this same chat.
- Preserve choices already supplied. Ask together for any missing company, Instant/Deep, Legacy/New and channel choices.
- Load the selected workflow once before authoring; follow the workspace's `AGENTS.md` for execution and file organization.
- Keep company assets, source flows and final MP4s in the workspace. Deliver clickable output links in the chat.
- Use local rendering; CRM access, outreach, publication and real payments are outside this installer.
- Confirm setup only after the relevant commands succeed; disclose missing prerequisites or unperformed checks.
