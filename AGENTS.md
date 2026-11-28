# Kaptein Kode — agent instructions

Read README.md and docs/HANDOFF.md before making changes. This file applies to Codex and other repository-aware assistants. CLAUDE.md points to the same contract.

## Invariants

- Spend zero V-Bucks and zero real money. Unknown price is not free.
- Use visible official shop UI. Never implement private Epic endpoints, cookie/token extraction, CAPTCHA workarounds, or account restriction bypasses.
- Recheck price, ownership, account, balance and token immediately before a Purchase click.
- Stop for user agreements and confirmations. Do not automate Confirm/Continue based on text heuristics.
- Persist pending intent before a click. After interruption, inspect ownership; never blindly retry.
- Keep the user's other tabs and site mute setting alone. The extension creates and mutes its own tab.
- Keep personal logs, screenshots, raw account data and credentials outside version control and packages. Root haul files are private input, not fixtures.
- Count unique individual items separately from transactions. Keep partial counts explicitly partial.
- Use synthetic fixtures in tests. A live purchase test requires a user's active account, authorization, and an explicitly free offer.
- Do not describe unit tests or mock UI checks as installed Chrome integration tests.

## Verification

Run npm test and npm run check after code changes. Run npm run package and inspect ZIP members before distributing. Update docs/RELEASE-CHECKLIST.md with evidence, including anything not tested.

No telemetry, paid infrastructure, or additional permissions without a concrete requirement and review. Prefer straightforward JavaScript and small modules. No generated or bundled opaque browser code.
