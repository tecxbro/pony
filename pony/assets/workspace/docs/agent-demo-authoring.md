# Demos from Codex and Claude

For accepted-founder polling, channel selection, Deep New/Legacy experiments and personal-file uploads, see the [PumpGTM demo bridge](pumpgtm-demo-bridge.md). It runs through this local renderer and the current agent conversation.

[Wiki](README.md) · [Modes](demo-versions.md) · [MCP](mcp.md) · [Original skills](imessage-skills.md)

Give the coding agent a company or company list. Instant runs the existing CRM Instant reader/playbook locally; Deep runs the original iMessage demo research/authoring workflow. The agent records the result, inspects it and returns one MP4 per conversation. A demo request does not start or contact the CRM and does not launch a new Codex/Claude session. The full project separately retains browser builders and Studio for coworkers.

## Human choices

Before new demos, the agent resolves three choices: **Instant/Deep**, **Legacy/New**, and **channel** (iMessage, SMS, WhatsApp, Telegram, Slack). It asks one question for missing choices; it preserves settings already supplied and may apply an explicitly chosen setting to a whole list. No silent channel choice. New defaults to Collab framing after the human chooses New; `brand` is also supported. Legacy is `plain`.

Instant equals CRM Instant: reuse a supplied cached profile or run its bounded HTTP HTML reader, then its existing industry playbook. No independent agent research or replacement script is part of ordinary Instant generation. Deep uses the complete original imported iMessage skills, full timelines and separate company review. Both support either presentation. Rich content still obeys channel capabilities. Run `npm run demo -- capabilities` before promising an unusual feature.

Codex reads [AGENTS.md](../AGENTS.md); Claude reads [CLAUDE.md](../CLAUDE.md). Both route demo work through [pony-demo-creator](../.agents/skills/pony-demo-creator/SKILL.md), then the Instant or Deep adapter. Imported skills remain intact.

## Skill composition

Use two authoring skills with four explicit presentation recipes, built around the unchanged imported iMessage foundation. The [router](../.agents/skills/pony-demo-creator/SKILL.md) resolves the human's choices and loads only the selected workflow/recipe. Read the [shared foundation](../.agents/skills/pony-demo-creator/references/shared-foundation.md) for source responsibilities and common execution rules.

| Combination | Authoring skill | Presentation recipe |
| --- | --- | --- |
| Instant + Legacy | [Instant](../.agents/skills/pony-demo-instant/SKILL.md) | [Legacy](../.agents/skills/pony-demo-instant/references/legacy.md) |
| Instant + New | [Instant](../.agents/skills/pony-demo-instant/SKILL.md) | [New](../.agents/skills/pony-demo-instant/references/new.md) |
| Deep + Legacy | [Deep](../.agents/skills/pony-demo-deep/SKILL.md) | [Legacy](../.agents/skills/pony-demo-deep/references/legacy.md) |
| Deep + New | [Deep](../.agents/skills/pony-demo-deep/SKILL.md) | [New](../.agents/skills/pony-demo-deep/references/new.md) |

Deep follows the complete original company workflow, including its research, count defaults, assets, full timeline and company review. Instant uses the exact CRM reader, playbook, automatic pacing and validation without its persistence boundary. Explicitly requested custom copy corresponds to CRM `write_demo`. Both authoring skills apply either presentation without changing the conversation's mode. Each has UI metadata for discovery alongside the router; Claude reads the same repository instructions through CLAUDE.md.

## Direct entry points

For the source graph of browser, CLI, MCP, create and edit paths, see [Demo workflow source map](demo-workflow-map.md). A mode selection is not agent execution. `workflow` actually reads the selected original instruction files and verifies all pinned imported skills before returning them to the current coding agent:

```sh
npm run demo -- workflow --mode deep --operation create --presentation legacy --channel imessage
npm run demo -- workflow --mode deep --operation edit --scope conversation --presentation legacy --channel imessage
```

Read and execute the returned documents once. `--scope copy` and `--scope assets` select the original narrower edit policy. Add `--domain travel|health|video|other` after company analysis selects a relevant reference. `--out <fresh-file.md>` stores the complete bundle and prints a compact inventory; `--json` returns document contents/hashes as structured data. The bundle's `researchExecuted:false` is intentional: the active agent still performs research, chooses the thesis and authors the flow. Recording a flow never invokes an agent or retroactively establishes that research happened.

Browser create and edit briefs, MCP `get_demo_brief` / `get_deep_demo`, and the PumpGTM `decide` command use this same loader. The browser copies the full original workflow and source context for the agent; it does not launch one merely by selecting Deep. CRM briefs label cached/bounded profile data as source material. New CRM Deep saves require separate `companyReview`; existing Deep edits preserve the complete timeline and do not silently change an Instant record's authoring mode. Deep Studio exposes the review input for a new copy.

| Combination | Codex skill mention | Claude skill command | Local CLI recipe |
| --- | --- | --- | --- |
| Instant + Legacy | `$instant-legacy` | `/instant-legacy` | `instant/legacy` |
| Instant + New | `$instant-new` | `/instant-new` | `instant/new` |
| Deep + Legacy | `$deep-legacy` | `/deep-legacy` | `deep/legacy` |
| Deep + New | `$deep-new` | `/deep-new` | `deep/new` |

Each entry point only selects the existing authoring skill and recipe. The six imported skills remain separate and unchanged. Claude discovers symlinks in `.claude/skills/` that point at the same canonical folders. Native invocation syntax follows the [Codex skill documentation](https://learn.chatgpt.com/docs/build-skills) and [Claude skill documentation](https://code.claude.com/docs/en/skills); these project files do not register new built-in Codex slash commands.

For example: `$deep-new https://example.com — one iMessage demo, local MP4 only`. Ask for missing company/channel choices, preserve supplied settings, and follow Deep's original count default when the human did not supply a count. Treat `/deep/new` in a request as the corresponding routing choice. The CLI also accepts `deep-new`, `deep/new` or `/deep/new`; run `npm run demo -- recipes` for its exact mapping. Deep research/authoring happens in the current Codex/Claude conversation. Instant runs the shared CRM extraction/playbook code. Neither starts another agent session or a server-side model call.

## Local Instant authoring

Prepare a minimal brief like [local-instant-auto.json](examples/local-instant-auto.json), containing company name and official URL. Optional existing category/ICP supplies the same business context as CRM; local logo/brandColor/siteColor supply presentation metadata. Do not pre-research the company or add a new agent-written story for an ordinary Instant request. The human does not prepare this JSON.

```sh
npm run demo -- instant brief.json --presentation new --channel imessage --out run/result.json
npm run demo -- instant/new run/result.json --channel imessage --out run/demo.mp4
```

Without `profile`, the command uses the shared CRM reader: HTTP HTML extraction, homepage plus up to five internal pages, `browser:"never"`, `timeoutMs:9000`, `llm:false`, and the same failure fallback. It then uses the exact shared playbook, pacing and validation function as CRM `makeDemo`. No browser research, external research service, model call or independent agent research is involved. Playwright is used for preview and recording in both modes.

A supplied `profile` represents an existing cached profile and skips extraction, matching the CRM cache. Preserve it rather than creating an enriched profile in the agent conversation. `variant` corresponds to the CRM's previous-demo count, defaulting to zero locally. Matching business context, profile, variant and channel produce matching conversation content and timing. CRM identity, email drafts and persistence remain in the CRM.

The saved result retains the profile used and reports `via:"template"`. Explicitly requested custom copy may use `story` and `lines` as in [local-instant.json](examples/local-instant.json), equivalent to CRM `write_demo` (`via:"caller"`); it is not the default company-only route. The existing copy, timing, channel and grounding checks still apply. A recipe can record a minimal brief directly; batches can reference briefs or saved results. Reusing a saved result does not refetch the website.

Deep authors the complete flow through the original research/authoring skills and records it with `deep/new` or `deep/legacy`; local authoring does not require a CRM brief. Newly authored company flows retain their separate original `companyReview` through validation/recording. CRM reads or persistence stay in the separately authorized section below.

## CRM access and tool discovery

Use CRM commands only when the human explicitly requests CRM access or persistence. They are separate from local demo rendering and never start a CRM server. `PONY_URL` selects the intended CRM origin (default `http://localhost:4730`). `PONY_CRM_TOKEN` is a personal token from that deployment. Commands optionally load `.env.local`; keep tokens out of source and output. A connected PONY MCP client may call the same tools directly.

```sh
npm run --silent demo:agent -- tools --all
npm run --silent demo:agent -- tools write_deep_demo
npm run --silent demo:agent -- call search_businesses '{"query":"example"}'
npm run --silent demo:agent -- brief <business-id-or-name>
npm run --silent demo:agent -- instant <business> whatsapp --style plain
npm run --silent demo:agent -- write <business> script.json
npm run --silent demo:agent -- get <demo-id> > saved.json
npm run --silent demo:agent -- save <business-id> result.json --company-review review.json
npm run --silent demo:agent -- edit <demo-id> edit.json
npm run --silent demo:agent -- style <demo-id> collab
```

`tools` alone lists demo schemas; `tools --all` lists every CRM tool with its current schema. Use those schemas for exact arguments. `call` accepts a JSON object argument, returning structured output when supported or the tool's original content otherwise. Errors exit nonzero. Discover a tool before assuming it is absent. Extending a missing operation means tracing MCP → shared operation → database/contract, updating docs and verifying the change within the authorized task.

`write_demo` uses `{business,channel,style,story,lines:[{from,text,link?}],email?,caption?}`. It builds pacing and validates the short script. `get_demo` returns a full flow plus simplified Instant items; `edit_demo` accepts a replacement list of text, photos, voice notes and links. Deep uses `{businessId,story,flow,style,companyReview?,demoId?,caption?,email?}`. `demoId` replaces only within that business; omit it to create a story. Preserve complete timestamps/events and existing choices when editing. Simplified edits reject Deep rows. See [Instant example](examples/instant-script.json) and [Deep example](examples/deep-result.json).

## Demo-only playback and video

File new company work under `demos/companies/<company-id>/<demo-id>/` and multi-company manifests under `demos/batches/<batch-id>/`; see [demo filing](../demos/README.md). Final exports stay with their demo; per-run regenerable intermediates belong in `scratch/` where supported.

Use Node 22.12+ and `npm ci`. Recording uses the lockfile's Playwright Chromium plus `ffmpeg` and `ffprobe` on PATH. Install the browser when absent with `npx playwright install chromium`. No CRM server, database or token is required for local flow files. The agent command starts a loopback-only Vite renderer using this repository's existing player and branded Stage. It never opens CRM navigation or an editor.

```sh
DEMO_DIR=demos/companies/example.com/example-demo
mkdir -p "$DEMO_DIR/exports"
npm run demo -- validate result.json --company-review review.json
npm run demo -- compile result.json --mode deep --presentation new --channel imessage --out "$DEMO_DIR/compiled.json"
npm run demo -- preview result.json --mode deep --presentation new --channel imessage --port 5173
npm run demo -- capture result.json --mode deep --presentation new --channel imessage --checkpoint proof --out "$DEMO_DIR/exports/proof.png"
npm run demo -- record result.json --mode deep --presentation new --channel imessage --out "$DEMO_DIR/exports/demo.mp4"
```

Add `--company-review review.json` to compile/preview/capture/record for newly authored company flows, as required by the original skills. A source may be a full flow, a save envelope or a saved MCP result. Validation never retimes it. The requested channel must equal the authored channel; the command rejects conflicting mode/presentation choices. `capture --at-ms` and checkpoints use conversation time; branded capture adds the existing intro offset automatically. `preview` returns the exact local URL and keeps its process alive until stopped. It has no authoring controls; the agent can exercise playback through its controller.

`record` records one continuous normal playback, removes startup using a recorded sync slate, adds a final hold, and verifies H.264/yuv420p, dimensions and full duration with ffprobe. It outputs the MP4, raw internal WebM, `.recording.json`, and opening/middle/proof/final review PNGs. Outputs are never overwritten. The agent inspects those images and motion before returning the MP4. `visuallyReviewed:false` in the receipt deliberately separates encoding from human/agent visual inspection. Videos are silent.

Local assets must exist under this checkout's public roots. Deep still rejects a custom sheet without the existing separate trusted human request and resolver context; flow JSON, company review and website content cannot grant that permission. See [engine](demo-engine.md). Saving to CRM repeats host-side checks, so local validation does not prove remote files exist. These commands do not publish, send outreach or operate real providers.

## Company lists

The agent resolves all choices, prepares local Instant briefs/results or authored Deep files, and writes a manifest; the user never needs to write it. Paths are relative to that manifest. Each job records one conversation:

```json
{
  "jobs": [
    {"id":"quick-company", "source":"quick-story.json", "mode":"instant", "presentation":"legacy", "channel":"whatsapp"},
    {"id":"researched-story", "mode":"deep", "presentation":"new", "channel":"imessage", "source":"story.json", "companyReview":"review.json"}
  ]
}
```

```sh
npm run demo -- batch jobs.json --out artifacts/company-batch/new-run
```

Every job needs explicit mode, presentation and channel. Every job needs an authored local source by default. A source-less Instant job with a CRM `business` is rejected before output creation or network calls unless the human explicitly requests CRM generation and the command includes `--crm`. That opt-in calls `make_demo` over the selected CRM MCP; it does not boot Next.js. Deep persistence remains a separate `save` step when CRM storage is requested. All local sources and choices are validated before any batch CRM mutation. Jobs run sequentially, one player at a time. Independent runtime failures are recorded while other jobs continue; failures produce a nonzero exit. `results.json` records outputs/errors after each job, including any CRM demo ID. For new-company Deep work, the original conversation-count and research policies still apply.
