# Demo engine and authoring

[Wiki](README.md) · [Contract notes](../src/contracts/NOTES.md) · [Capability metadata](../src/contracts/capabilities.json)

## CRM workspaces and presentation

The business page offers [Legacy and New](demo-versions.md) through `DemoSection`. Both use this shared contract/compiler/runtime; Legacy preserves controls and plain presentation rather than a second engine. Instant/Deep authoring is independent of Legacy/New. New adds Stage branding around the same iMessage/SMS Phone player. Only Apple Business uses PaperPhone. Deep Studio preserves the complete authored flow; Instant Studio edits simplified items. Persisted styles (`plain`, `collab`, `brand`) and the transient Apple Business view are UI/presentation concerns, not new DemoChannel values.

Plain Phone playback uses `window.IMESSAGE_DEMO` and revision receipts. Branded capture uses `window.KEIKI_STAGE` (`durationMs`, `posterMs`, `seek`) from [Stage](../src/crm/ui/Stage.tsx). The exporter selects the driver from its target element; the stage's capture API is distinct from the shared player's readiness contract.

## Pipeline and owning modules

| Step | Implementation | Contract |
| --- | --- | --- |
| Parse authored JSON | [authoring.ts](../src/cli/authoring.ts) | `authoringDocumentSchema`: DemoFlow plus optional targets/checkpoints |
| Validate flow | [validate.ts](../src/compiler/validate.ts) | Unknown input → `{ok:true,demo}` or `{ok:false,issues}` |
| Compile | [compile.ts](../src/compiler/compile.ts) | Valid DemoFlow → CompiledDemo with relative event times |
| Project time | [project.ts](../src/runtime/project.ts) | `stateAt` for logical state; `frameAt` includes visual cues |
| Control playback | [runtime player](../src/runtime/player.ts) | Play/pause/seek/reset, revisions, subscriptions, injectable clock |
| Bind browser API | [controller.ts](../src/player/controller.ts) | Async seek/reset, revision readiness, view and local interactions |
| Render | [DemoPlayer](../src/player/DemoPlayer.tsx) | iOS/macOS Messages or iOS-sized channel renderer |
| CRM integration | [Phone](../src/studio/Phone.tsx) | Strip authoring metadata, validate, compile, apply channel view |

The compiler is implemented. It expects validated input; it does not repeat every validator rule. It subtracts `startAtMs`, otherwise the first message/event time, so playback uses relative milliseconds. Animation settle windows can extend duration beyond the last authored event. Use a consistent time axis for messages/events; `nowMs` controls the displayed clock.

Authoring metadata (`targets`, `checkpoints`) is not part of strict `DemoFlow`; parse it with the authoring schema and call `toDemoFlow` before validation. The CRM Phone strips those fields for the same reason. Unknown fields are not a supported extension mechanism.

## Runnable offline example

[Minimal flow JSON](examples/minimal-flow.json) has two fictional messages and typing events, with no remote assets or providers. [validate-demo.ts](examples/validate-demo.ts) parses it, converts authoring metadata, validates and compiles the flow, and projects its final frame.

```sh
npx tsx docs/examples/validate-demo.ts
```

A validation issue contains a path, code, and message. Inspect those rather than bypassing validation with a cast. `normalizeFlow` in outreach adds deterministic typing pairs and grapheme-safe outgoing composer drafts to model-generated messages. `validateFlowDocument` adds outreach checks; the minimal example uses the lower-level engine without story-length/marketing lint requirements.

## Channel support

| Channel/platform | Supported scope and important limits |
| --- | --- |
| iMessage / SMS, iOS | Messages shell and repository-owned capabilities, subject to each validator rule. SMS defaults unspecified message services to green SMS bubbles. |
| iMessage / SMS, macOS | Messages desktop renderer; iOS-only features are rejected/limited. Consult [macOS limits](../src/renderers/macos/limits.ts) and validator before porting a flow. |
| WhatsApp / Telegram, iOS-sized frame | Conversation only: text, links, images/video, attachments/audio, replies, reactions, typing, drafts and supported status/edit behavior. |
| Slack, iOS-sized frame | Similar chat timeline; accepted status events do not draw read receipts. |
| Non-Messages channels on macOS | Rejected by validation. |

Chat skins do not support Messages app cards, polls, sheets, FaceTime, stickers/system messages, Messages navigation/overlays, or bubble/screen effects. The JSON capability entries and `chatChannelIssues` in the validator provide the detailed restrictions. `applyChannel()` changes a compiled view and SMS defaults; it does not validate every cross-channel feature, so author/validate for the intended channel.

Polls are implemented as repository-owned iOS content, with vote/option events and interactive local votes. System, video, sticker and app-card kinds also exist in the current contract. This support goes beyond the original imported UI and must not be inferred from the old registry union.

## Playback and readiness

`frameAt(compiled,timeMs)` projects events from initial state, so seeking does not depend on traversing every previous animation frame. Visual cues include progress and before-state snapshots. `createPlayer` clamps seeks, invalidates snapshots on revisions, and fences scheduled frames after pause/reset/dispose. Its default clock requires browser animation APIs for playback; tests/examples can inject a clock.

The browser exposes `window.IMESSAGE_DEMO` (also `__demoPlayer`) with `seek`, `reset`, `ready`, `play`, `pause`, `state`, `frame`, and optional `castPollVote`. Await `seek()` and then `ready(seek.revision)` before capture. The session has its own revision sequence; do not substitute the runtime player's internal counter. Readiness waits for DOM commit, fonts/images/video, checks authored logical state, and returns a digest of that logical frame, not a pixel hash.

Font waits are bounded, image load completion does not prove every asset visually rendered correctly, and receipt success does not prove handset/native behavior. Reset clears local poll votes and restarts the authored session. Local preview interactions do not save new database demos.

## Embeds and custom sheets

- Checkout app cards use `app:"checkout"` and an exact allowed remote origin from `NEXT_PUBLIC_PHOTON_CHECKOUT_ORIGINS`. The host supplies `presentation=visual` and parent origin, and validates bridge messages against the configured origin. The Apple Pay overlay is a recreated presentation; it does not itself charge a card.
- Existing web mini apps use `app:"miniapp"`, local HTML under the restricted `/demo-apps/` pattern, or an origin in `NEXT_PUBLIC_PHOTON_MINIAPP_ORIGINS`. They run in a sandboxed sheet; close/reopen retains the hosted session while replay/reload resets it. See [host](../src/renderers/ios/mini-app/sheet/SheetAppHost.tsx).
- Custom company sheets use `app:"sheet"` with a `SheetAppSpec`. [sheet-request.ts](../src/generator/sheet-request.ts) requires a separately supplied, explicit described human request registered in a WeakSet; a JSON object that looks like a request is insufficient. The context must resolve the hero asset/dimensions and content/action handlers. Both validation and compilation enforce this gate.
- `sheet-app` events open, compact, expand, and close the sheet against the existing playback clock. Update host restoration behavior when extending that lifecycle.

The current CRM Phone and general authoring example do not supply a custom-sheet validation context. Engine support alone does not make custom sheet generation available in every product surface. See [presentation notes](apple-pay-presentation.md) for the recreated checkout boundary.

## Exports

[exporter.ts](../src/crm/ui/exporter.ts) captures the DOM through `html-to-image`. Plain-phone PNG takes the final authored frame; branded PNG uses the stage's poster time. GIF uses 12 fps; video uses 24 fps with even dimensions. Plain-phone capture uses 1× for GIF and 2× for PNG/video, with a 1.6-second animated tail. A branded stage exports at its own 1080-pixel width (half size for GIF) and controls its full duration. Video encoders use WebCodecs, H.264 for MP4/MOV-labelled output and VP9 for WebM; codec support is checked at runtime.

The MOV choice currently uses the MP4 muxer and changes filename/MIME to QuickTime. It is not an independent MOV muxing implementation. The export loop supplies video frames only, so embedded audio is not mixed into an audio track. Font/media loading, cross-origin resources, sandboxed iframe content and browser codec availability can affect captured output; the presence of a playable embed does not guarantee its internals are captured.

The exporter uses a readiness/stage digest to reuse unchanged captures when available and bakes scroll offsets into temporary transforms. Plain-phone finalization resets/restarts playback; stage finalization is a no-op. [The export workflow](workflows.md#export-handshake) explains style-aware hidden iframes, browser caches, and optional Blob persistence. Inspect exported files visually when changing layout, fonts, media, timing, sheets, or encoding.

## Demo-only agent execution

Browser builders and Studio remain part of the full Next.js CRM. Separately, `src/demo/` drives the same player and branded Stage from validated local data. Its `window.PONY_DEMO` wraps readiness, seek, Play and Pause across both presentations; branded Stage now exposes equivalent clock controls. `record` uses continuous browser playback and ffmpeg, rather than the existing browser frame encoder. See [agent authoring](agent-demo-authoring.md) for explicit choices, batch manifests and verification receipts.
