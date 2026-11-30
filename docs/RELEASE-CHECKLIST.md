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

## Recorded verification — 30 November 2026 (review fixes)

- The click now targets the single Purchase button inside `main`; with two or more candidates nothing is clicked.
- Paid detection reads each element's own text, so a price with an inline icon counts as paid; struck-through original prices are ignored.
- An "Owned" label beside the title counts as ownership; claims are recorded only after a reload shows ownership and an unchanged balance.
- Resume rechecks an unconfirmed purchase once, then records it as unverified without clicking. Clear Filters is pressed once per page.
- The summary reports spend measured from the run's balance readings (`null` when unknown).
- `npm run package` uses `python3`, runs in CI, and refuses unexpected files in `extension/`, `docs/`, `tests/`, `scripts/` and `.github/`.
- Evidence: `npm test` (20 passing), `npm run check`, `npm run package` (8 extension files), plus failing-package checks with a stray JSON in `tests/` and `extension/`. All synthetic; the live shop layout and an installed-extension run remain untested.
