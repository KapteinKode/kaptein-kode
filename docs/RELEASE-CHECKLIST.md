# Alpha validation

## Required for every code change

- `npm test`: policy, DOM fixtures and mocked worker integration.
- `npm run check`: manifest, minimum permissions, referenced files, syntax.
- `npm run package`: allowlisted ZIPs; inspect members for personal logs or secrets.

## Before claiming live compatibility

- [ ] Load unpacked in Chrome and verify the worker starts without errors.
- [ ] Scout the English live shop with zero purchases.
- [ ] Confirm positive prices, mixed prices, absent prices and partial bundles fail safely.
- [ ] Complete one explicitly free claim, with the user handling the shop confirmation.
- [ ] Verify actual ownership, unchanged balance and ledger contents.
- [ ] Test a sidekick already owned and unknown ownership; neither should create an extra copy.
- [ ] Stop/restart the worker during a pending confirmation; no second Purchase click.
- [ ] Close/reopen Chrome; schedule and ledger remain intact.
- [ ] Test expiry, missing login, account switch and stalled content.
- [ ] Confirm complete shop and music coverage, including any lazy loading or pagination.

## Distribution status

This is an unpacked alpha for review and testing. It has no Chrome Web Store listing. Synthetic tests and a local popup preview do not prove a live extension purchase flow. Do not remove this distinction without completing the live checks above.

## Recorded verification — 28 November 2026

- Automated tests cover free-only guards, ownership, expiry offsets, duplicate counts, partial bundles, dialog pauses, account/balance changes, intent persistence, and the scout/claim worker flows using synthetic data.
- Manifest permissions, referenced files and JavaScript syntax checked.
- Local Chrome popup preview exercised expiry entry, settings save, opening/closing settings and a synthetic Scout result. The preview explicitly labels its synthetic data.
- Actual extension installation, service-worker suspension in Chrome, and live checkout remain untested. Start with Scout only.

## Security dependency verification — 14 December 2026

Updated the test DOM dependency. All 14 fixture tests and the manifest, file-reference, permission and syntax checks passed. The extension ZIP contained the eight expected extension files. npm reported zero advisories. Live checkout and installed-extension testing remain pending.
