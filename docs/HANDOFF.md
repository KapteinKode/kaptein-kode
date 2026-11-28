# Build and maintain Kaptein Kode

Kaptein Kode is a Chrome Manifest V3 extension for people with a legitimately active Fortnite shop token. It automates the browser workflow previously carried out by Codex or Claude: bundles first, then individual items, then the full Jam Track catalogue, and finally another shop/catalogue scan.

The first complete slice is: install unpacked → enter expiry → scout → claim free offers → resolve shop confirmations manually → verify ownership → export a deduplicated haul. The user can stop, resume, or start a fresh run after a browser interruption. Daily runs are optional and scout-only by default.

## Current implementation

- `policy.js`: strict official URLs, configured/live expiry matching, free-only gates, scheduling and counting.
- `shop.js`: DOM adapter for the English shop. It intentionally fails closed when the price region cannot be identified.
- `content.js`: periodic stable DOM snapshots and a final synchronous pre-click check.
- `background.js`: serialized message handling, durable queue/pending intent, account checks, alarms, verification and local ledger.
- `popup.*`: user controls, status, settings, incomplete counts and export.
- `tests/`: synthetic DOM, policy and worker lifecycle tests.
- `scripts/package.py`: packages allowlisted source only, excluding all personal haul files.

## Next validation step

An installed-extension test in the user’s Chrome remains required. First run Scout only and inspect unknown offers. Confirm the live DOM adapter matches both standalone items and bundles, including partially owned bundles and sidekicks. Then, with the user present and an explicitly free offer available, verify one claim through Fortnite’s own confirmation and ownership result. Do not infer that the earlier assistant-driven claims validate this new extension code.

If DOM markup differs, capture only a small sanitized fixture of the relevant visible price/ownership region, then tighten the adapter and add regression coverage. Never widen the price check to whole-page “free” text.

## Boundaries and known limits

- English shop only; unfamiliar languages and markup produce unknown/skipped or paused results.
- Sidekicks require explicit zero ownership before automatic purchase. Bundles may acquire a sidekick normally. Unknown sidekick ownership is intentionally skipped.
- “Complete” means all offers discovered in the rendered shop and Jam Track pages were checked, not the entire game’s historical catalogue.
- No scrolling/pagination implementation for a future virtualized catalogue. Such a shop change requires a new adapter and completeness test before claiming full coverage.
- Agreements and warnings always pause. This version cannot guarantee fully unattended daily claims.
- Account isolation uses visible display name; no secret or private ID access.
- Price valuation and historic locker import are not implemented.
- Token settings are not activation; a live active token with matching expiry is required.

## Personality

Practical pirate, competent navigator, dry humor. Short phrases: “Scout only”, “Plunder free loot”, “Your attention on deck”, “The free loot is aboard”. Never say “claimed” before ownership verification. Avoid forced pirate spelling and jokes in error explanations.

## A prompt for either assistant

> Read README.md, AGENTS.md, and docs/HANDOFF.md in this repo. Help me set up and validate Kaptein Kode in Chrome. Start with Scout only. Use my connected official shop UI and keep spending at zero. Respect all confirmation and browser permission rules. Do not access cookies, private account endpoints, or unrelated tabs. Report what was actually tested and any remaining gaps. Preserve the local ledger and never publish my personal data.
