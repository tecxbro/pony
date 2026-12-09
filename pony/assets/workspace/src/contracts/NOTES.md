# Current demo contracts

These notes describe the CRM fork's current implementation. The former frozen-interface/stub notes no longer describe this code. Start with the [demo engine guide](../../docs/demo-engine.md) and [architecture](../../architecture.md).

## Sources of truth

| Concern | Owner |
| --- | --- |
| JSON schemas and TypeScript interfaces | [index.ts](index.ts), [sheet-app.ts](sheet-app.ts) |
| Semantic, timeline and channel validation | [validate.ts](../compiler/validate.ts) |
| Relative timeline compilation | [compile.ts](../compiler/compile.ts) |
| Logical state and visual cue projection | [project.ts](../runtime/project.ts) |
| Runtime controller | [player.ts](../runtime/player.ts) |
| Browser readiness and capture API | [controller.ts](../player/controller.ts), [types.ts](../player/types.ts) |
| Capabilities and channel restrictions | [capabilities.json](capabilities.json) and the validator |

## Implemented interfaces

- `validateDemo`, `compileDemo`, `stateAt`, `frameAt`, `createPlayer`, `DemoPlayer` and platform renderers are implemented. The `notImplemented()` helper remains defined; its existence does not make those implementations stubs.
- `DemoFlow` includes text, link, attachment, image, audio, video, app-card, system, FaceTime, sticker and poll message kinds. Typing is an event/state field, not a message kind. Support is still platform/channel dependent.
- Repository-owned iOS polls, mini-app hosts, custom sheet apps and visual checkout presentation extend the imported UI. They are not claims about a native messaging provider's APIs.
- App-card payloads name `checkout`, `miniapp`, or `sheet`. Custom sheets need a separately trusted human request plus asset/content resolvers during both validation and compilation. See [sheet-request.ts](../generator/sheet-request.ts).
- `RendererProps` is `{compiled, frame}`. `RendererHandle` exposes `seek(timeMs)` and `element`. Catalogue scenes have real implementations with their own platform restrictions.
- Runtime projection can return richer visual state than the minimal `RenderFrame` interface. Read the owning runtime types rather than extending a fixture by assumption.
- Authoring `targets`/`checkpoints` are parsed outside strict DemoFlow. The CRM and authoring adapter remove them before flow validation.
- The browser capture API uses session revisions, readiness receipts, and logical frame digests. It is described in the wiki; success does not establish visual/native fidelity.

## Motion and provenance

Motion data lives in [motion-tokens.json](motion-tokens.json), [tapback-motion.ts](tapback-motion.ts), and runtime/renderer motion modules. Keep their existing confidence annotations: fitted or unverified values are not measured native guarantees.

Capability metadata retains a historical `pin` path and registry URL. The original `vendor/upstream/` lock/registry/export artifacts and full patch set are not bundled here. Historical registry counts, hashes and divergence claims cannot be reverified from this checkout. The separate [demo skill provenance check](../../docs/imessage-skills.md) still applies to the imported skills and their pinned support files.

The original studio CLI entrypoint is also absent. [Contract doubles](../../tests/contracts/doubles.ts) are simplified fixtures, not the real implementation or a runnable test suite. Follow the [current codebase map](../../docs/codebase-map.md) instead of assuming original tooling is installed.
