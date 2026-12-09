# Source provenance

PONY 0.1 packages the existing local demo UI and authoring workflows as of December 9, 2026. It does not declare a new blanket license for third-party components or assets.

- The local Messages UI fork identifies `https://imessage.swerdlow.dev/r/registry.json` as its original registry. Original component pin/license verification is unresolved in the source checkout; this package preserves that uncertainty rather than claiming verified upstream coverage or permissions.
- Six original demo skill folders and their support files come from `https://github.com/tecxbro/imessagedemo` at commit `807e86e03e4a7e95ae6954b4a8c4dd5e031854bc`. Their exact source hashes are recorded in `pony/assets/workspace/docs/imessage-skills-source.json` and checked by the bundled verification script.
- Additional PONY wrappers, presentations and engine changes were exported from the local PONY workspace. `pony/assets/workspace/demo-kit.json` identifies every exported source file and its SHA-256 digest.
- Existing source comments, attribution and provenance references are retained. Referenced services and brand assets remain associated with their respective owners.

The outer package is `private:true` to prevent accidental npm-registry publication. Installation from this GitHub repository does not require npm-registry publication.
