# PONY 0.1

Give your sales team PONY, and they can ask Codex or Claude Code to make company demo videos. PONY includes the existing Messages UI components, renderer, original authoring skills, and Instant/Deep × Legacy/New workflows.

## For the team

Give your agent the command for its app:

**Codex**

```sh
npx --yes github:tecxbro/pony#v0.1.0 install --agent codex
```

**Claude Code**

```sh
npx --yes github:tecxbro/pony#v0.1.0 install --agent claude
```

Then tell it:

> Read the installed PONY skill and finish setup. Then make a demo for [company URL].

The command installs one self-contained skill in `~/.agents/skills/pony/` for Codex or `~/.claude/skills/pony/` for Claude Code. PONY includes the existing UI and renderer, all 55 local component files and 13 demo skills, including Deep Legacy, Deep New, Instant Legacy and Instant New. The agent handles the demo workspace and dependencies; the salesperson supplies the company and demo choices.

You can also clone this repository or download its source ZIP, open the folder in your agent, and say:

> Read AGENTS.md and set up PONY for me. Then use PONY to make a demo for [company URL].

The download includes a top-level `AGENTS.md` with the complete agent setup steps and a matching `CLAUDE.md` entry point. The agent checks prerequisites, installs PONY, creates the demo workspace, installs dependencies and validates the bundled sample.

From a clone, `node bin/pony.mjs install --agent codex` or `--agent claude` performs the same installation; `both` installs for both apps. Reopen the agent after installation if needed. Invoke `$pony` in Codex or `/pony` in Claude Code, or ask it to use PONY in ordinary language. Existing installations are never overwritten.

PONY asks for the missing demo choices, handles the local workspace, and returns an MP4. Node 22.12+, npm, Chromium and ffmpeg/ffprobe are runtime prerequisites; the skill guides the agent through setup. Installation itself only copies files. Existing installations are never overwritten.

This release targets local Codex and Claude Code with shell/file access. Uploading it to Claude web chat or Cowork is not a verified video-rendering workflow.

## Maintain the bundle

This repository includes the ready-to-install skill and all runtime sources. Installing PONY itself needs no dependency installation or build. The package has no outer dependencies or preparation hooks.

```sh
npm run build
npm test
```

The build writes `dist/PONY-0.1.zip` and `dist/pony-0.1.0.tgz` (Python 3 is needed to create the ZIP). Tests unpack the npm payload, install into isolated agent directories, create a fresh workspace, install its locked dependencies, typecheck, load the four workflows, validate/compile fixtures and build the viewer. They do not launch a browser or render an MP4.

`pony/assets/workspace/demo-kit.json` records the exported source hashes and dependencies. Update the reviewed source snapshot deliberately; imported originals retain their pinned hashes. `AGENTS.md` and `CLAUDE.md` contain the same setup instructions and are regular files so npm's GitHub packaging retains both.

The display version is **0.1**, with package metadata `0.1.0` and Git tag `v0.1.0`. The package is `private:true` to prevent accidental npm-registry publication; the commands above install directly from this public GitHub repository. No npm-registry name is claimed. See [source provenance](THIRD_PARTY_NOTICES.md) for the local UI fork and preserved upstream references.
