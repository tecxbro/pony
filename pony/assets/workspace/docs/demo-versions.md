# Demo authoring and presentation

[Wiki](README.md) · [Agent workflow](agent-demo-authoring.md) · [Engine](demo-engine.md)

Codex and Claude create local demos through the separate demo-only command. Coworkers retain browser Legacy/New builders, independent Instant/Deep controls, saved history, channel previews, downloads and Studio editing in the full CRM. A demo request does not start or contact that CRM; `npm run dev` starts the full application when requested.

Two independent choices produce four combinations:

| Authoring | Legacy presentation | New presentation |
| --- | --- | --- |
| Instant | CRM Instant HTML reader and playbook; plain messaging frame | Same Instant flow in Collab or Their brand framing |
| Deep | Agent-researched complete timeline; plain messaging frame | Same complete timeline in Collab or Their brand framing |

Use the [Instant skill](../.agents/skills/pony-demo-instant/SKILL.md) or [Deep skill](../.agents/skills/pony-demo-deep/SKILL.md), then its explicit Legacy or New recipe. The [skill composition table](agent-demo-authoring.md#skill-composition) links all four paths. The imported source remains the foundation; Deep executes its full workflow, while Instant runs the existing CRM Instant pipeline locally.

Direct entry skills are `instant-legacy`, `instant-new`, `deep-legacy` and `deep-new`. They select those existing workflows. The CLI accepts `instant/new`, `instant/legacy`, `deep/new` and `deep/legacy` with a local input, explicit channel and output path. `npm run demo -- instant` reads the site using the CRM HTTP-only policy and builds the same playbook flow; no CRM record or token is needed for either mode. See [direct entry points](agent-demo-authoring.md#direct-entry-points).

The human chooses the channel as well. The agent asks for missing authoring, presentation and channel choices before creating demos. Saving/recording uses explicit choices; rich content must be supported on that channel. Existing saved choices are preserved during edits unless changed by the human.

`authoring_mode` is independent of style and channel. Instant edits use simplified message items; Deep edits preserve the complete JSON, timestamps, events and checkpoints. Simplified editing rejects Deep. In-place edits clear stored media; they do not automatically produce a new video.

The demo-only CLI starts the existing renderer without the CRM. `preview`, `capture`, `record` and `batch` are documented in [agent control](agent-demo-authoring.md). The agent delivers actual MP4s and inspected evidence. Explicit CRM operations use `src/crm/ops.ts` through MCP or the restored browser generation/import routes. Local demo batches require a source for every job unless CRM generation is explicitly enabled with `--crm`.

Public `/d/<id>` uses saved framing; `?version=legacy` forces plain playback. Existing browser downloads/media preparation remain for saved outputs. Apple Business retains its narrower presentation in existing saved public demos; it is not a channel alias for authoring rich iMessage features or a live service connection.

The historical `demo_requests` queue and worker tools remain compatible. The application does not launch a Codex/Claude session or background worker.

## Browser behavior

The full application keeps both presentation workspaces. Legacy provides plain-phone preview, channel switching, replay, saved-story history, Studio access, downloads and editable Short/Personal/Full email drafts. New provides the branded preview, playback, saved-story history, channel/look/caption controls, Studio access and downloads. Instant generation starts only after a button click; Deep offers Copy agent brief and Import agent result, with full-flow Studio editing. Switching authoring/presentation does not generate a demo or queue a worker. Downloads create export renderers on demand.

`npm run dev` starts these pages with the rest of the CRM. `npm run demo` starts only the local renderer needed for an explicitly selected preview, capture or recording; it never opens the CRM. A local-source batch stays local even when CRM credentials are configured. An explicit `--crm` batch can use an already-running local or hosted MCP endpoint; it does not start that endpoint.

Owning code: `src/demo/` (agent rendering/recording/batches), `scripts/demo-author.mjs` (MCP client), `src/crm/mcp.ts` (tool schemas), `src/crm/ops.ts` (shared persistence), `src/crm/deepDemo.ts` and `deepAssets.ts` (validation), `src/player/` and `src/renderers/` (playback).
