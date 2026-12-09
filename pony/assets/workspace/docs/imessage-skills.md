# Original iMessage skills in PONY Deep mode

[Wiki](README.md) · [Agent control](agent-demo-authoring.md) · [Import manifest](imessage-skills-source.json)

Deep uses the complete original skills from [tecxbro/imessagedemo](https://github.com/tecxbro/imessagedemo/tree/807e86e03e4a7e95ae6954b4a8c4dd5e031854bc/.agents/skills), pinned at `807e86e03e4a7e95ae6954b4a8c4dd5e031854bc`. All 21 files across these six folders are copied byte for byte, including every reference, UI metadata file and the recording helper:

- [photon-demo-creator](../.agents/skills/photon-demo-creator/SKILL.md): original company research, story selection, HTML workflow and domain references.
- [make-imessage-demo](../.agents/skills/make-imessage-demo/SKILL.md): original authoring/schema, pacing, capabilities, company review, preview and capture workflow.
- [record-imessage-demo](../.agents/skills/record-imessage-demo/SKILL.md): original complete-video workflow and script.
- [create-imessage-sheet-app](../.agents/skills/create-imessage-sheet-app/SKILL.md): original opt-in sheet workflow.
- [recreate-imessage-sheet-motion](../.agents/skills/recreate-imessage-sheet-motion/SKILL.md): original motion reference and implementation workflow.
- [recreate-apple-pay](../.agents/skills/recreate-apple-pay/SKILL.md): original scoped visual checkout workflow.

The source clone and personal/global installations were not edited. Supporting docs/examples that were absent in PONY were copied intact; the manifest lists them. Existing PONY `AGENTS.md`, contracts, authoring schema and Apple Pay configuration notes remain PONY's owning runtime documentation rather than being overwritten with standalone versions.

The original sheet-app documentation links to two historical report artifacts absent from the original Git checkout. Their paths are recorded in the manifest; no replacement reports or verification claims were invented.

## Authoring authority

The initial PONY implementation incorrectly replaced Deep with a short adapted guide. That guide has been removed. `pony-demo-deep` is now only a transport adapter which loads the actual imported `photon-demo-creator` and `make-imessage-demo` files and every reference they require. Instant keeps its own fast playbook/script workflow.

The originals retain their company-only default of three distinct conversations when the user has not supplied a count or transcript; research and evidence labels; official assets and provenance; exact transcript and timeline preservation; full company-review policy; detailed composer typing, receipt and tapback rules; opt-in sheets; and capture/playback review. Read those original files directly. This page does not replace their instructions.

## PONY execution mapping

The executable instruction loader is [src/demo/workflow.ts](../src/demo/workflow.ts), exposed by `npm run demo -- workflow`. It verifies every pinned original skill file and returns the selected documents verbatim. Browser/MCP create and edit briefs use it too. Reading these files is an observable load operation; the current coding agent must then execute their research/authoring/review policy. Recording `mode: deep` does not certify those actions. See the [code-based workflow chart](demo-workflow-map.md).

The imported files intentionally retain their original standalone command cookbook. PONY is the existing Next.js CRM and has a different execution transport. Resolve that difference here rather than editing or shortening the originals:

| Original responsibility | PONY execution |
| --- | --- |
| Company context | Public first-party research and local notes by default. MCP `get_demo_brief` or CLI `brief` only for explicitly requested CRM context. |
| Flow files and one story per flow | Keep original `scenarios/<company>-<use-case>.json`, provenance notes and unique IDs. Prepare one `{story,flow,...}` save envelope per conversation. |
| Validate and compile | CLI `validate result.json`; PONY calls its actual authoring validator and compiler. This checks duration but does not emit the standalone compiled-file manifest. |
| Company preflight | `validate result.json --company-review review.json`; `save <business-id> result.json --company-review review.json`. MCP `write_deep_demo` accepts the same separate object as `companyReview`, beside `flow`. The original checker in `src/cli/company-review.ts` is unchanged. |
| Save a researched conversation | Write a local result file first. For explicitly requested CRM persistence, use MCP `write_deep_demo` or CLI `save`, once per authored flow. No flattening or automatic retiming. |
| Read/edit a saved conversation | Read/edit the local full result by default. For requested CRM access, use MCP `get_deep_demo` or CLI `get`, then save the complete original timeline. |
| Preview | Use `npm run demo -- preview result.json --mode deep --presentation legacy|new --channel <chosen-channel>`. It starts the existing player/Stage without the CRM. Saved `/d/<demo-id>` links remain available. |
| Capture and review | Use `npm run demo -- capture` and `record` with explicit choices and inspect the original required moments. Re-run the same company-review validation against the unchanged flow before capture. Saving or a successful check is not visual approval. |
| Recording, custom sheets and standalone-specific outputs | The original recording policy remains intact; `npm run demo -- record` supplies PONY's continuous recording transport for Legacy and New. Locked Playwright Chromium plus ffmpeg/ffprobe are required. Custom-sheet authorization remains a separate gate; the importer does not infer it from flow JSON. |

The review context stays outside `DemoFlow` and is not inserted into its strict schema. Like the standalone CLI, the generic validator cannot infer whether every arbitrary flow is a new company demo: the original skill requires the review for newly authored company work. Supplying a review causes both CLI and server saves to run the original raster-asset and receipt checks. Existing generic/example flows remain valid without company context. This review is distinct from the trusted human request required for a custom sheet.

PONY's presentation/export implementation does not change the original research and conversation-design brain. Provider operations and publication keep their original authorization boundaries.

## Verify preservation

```sh
node scripts/check-imported-demo-skills.mjs
node scripts/check-imported-demo-skills.mjs --source /path/to/imessagedemo
```

The first command checks the complete imported inventory and SHA-256 hashes. The second also compares all 21 skill files to the actual pinned Git objects in an original checkout. This establishes byte preservation, not that every standalone command or recording dependency is installed in PONY. Intentional future upstream updates must explicitly update the pin and verified manifest rather than silently editing imported originals.

The PONY adapter asks for missing authoring mode, presentation and channel choices, overriding the originals' iMessage default when no human channel choice exists. Video is the default deliverable for a demo request. Batch jobs retain the originals' research/count/review policies; see [agent control](agent-demo-authoring.md).

## PONY skills derived from the foundation

Four thin entry points (`instant-legacy`, `instant-new`, `deep-legacy`, `deep-new`) select the existing authoring skills and recipes. They are shared with Claude through project symlinks. Local Instant uses `npm run demo -- instant` with the same bounded HTTP HTML reader, industry playbook and pacing/validation as CRM Instant. A minimal company brief triggers extraction; an actual supplied cache or explicit custom-copy request follows the same corresponding CRM path. Deep reads and follows the complete original research/full-flow skills without requiring a CRM brief. Both default to local recording; neither launches a new agent session. See [direct entry points](agent-demo-authoring.md#direct-entry-points).

The PONY router now composes two authoring skills and four explicit recipes: Instant/Legacy, Instant/New, Deep/Legacy and Deep/New. Deep loads the full unchanged original workflow in either presentation. Instant reuses the applicable conversation, renderer and recording guidance while keeping its bounded profile/playbook/script process. The [shared foundation](../.agents/skills/pony-demo-creator/references/shared-foundation.md) explains these responsibilities; [agent control](agent-demo-authoring.md#skill-composition) links every recipe. This adaptation does not modify the six imported folders.
