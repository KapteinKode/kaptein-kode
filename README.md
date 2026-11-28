# Kaptein Kode ⚑

**Leave no free loot behind.** A Chrome extension that scouts the Fortnite Item Shop, attempts only explicitly **FREE** claims, and keeps a private, local haul ledger.

**Version 0.1.0 is an alpha.** The underlying shop workflow has been exercised with a browser assistant. The extension has automated fixture tests, but has not yet completed an installed-extension test against a live checkout. Start with **Scout only**. This is not yet a Chrome Web Store release.

## What you get

- A muted background shop tab, so you can keep using your computer.
- Bundles before individual offers, followed by the full available Jam Track catalogue.
- A fresh price, token, ownership, account and balance check before each Purchase click.
- A pause when the shop presents an agreement or confirmation. You review and complete it in Fortnite, then press **Resume**.
- Separate counts for **claimed offers** and **distinct individual items**. Missing bundle detail is visibly marked as an incomplete count.
- A local JSON export, incremental progress and optional daily checks until your token expires.
- Setup and development instructions for **Codex or Claude**. No AI subscription is required to run the extension itself.

This does not grant free items, activate tokens, bypass restrictions, or make paid offers free. You need an eligible account with an already-active token. The shop must explicitly display **Free** on each offer’s detail page.

## Install the alpha

1. Download this repository or the extension ZIP and extract it.
2. In Chrome, open `chrome://extensions` and enable **Developer mode**.
3. Choose **Load unpacked**, then select the **`extension` folder** containing `manifest.json`.
4. Pin **Kaptein Kode** from Chrome’s extensions menu.
5. Sign in at [the official Fortnite shop](https://www.fortnite.com/item-shop). Use the shop’s **English** language setting for this alpha.
6. Open Kaptein Kode. Enter the active token’s expiration date and time, converted to **your computer’s local time**, and save.
7. Press **Scout only**. Review the result. When ready, press **Plunder free loot**.

**No terminal or build step is needed to install.** Developer mode does not upload or publish anything. Only install a copy whose source you trust.

## During a run

Keep Chrome running and leave the extension’s working tab open. Do not navigate that tab or switch Fortnite accounts during a run. Your other tabs remain available.

If the badge shows **!**, open the extension and read the reason. Use **Open working tab** to review the shop’s prompt. Complete any confirmation yourself, then **Resume**. Kaptein Kode never clicks agreement, warning, payment or sign-in buttons for you.

**Stop** prevents further automatic steps. A Purchase click already sent may still complete. Its pending intent is saved; resuming checks ownership before doing anything else. If you canceled the shop’s confirmation, stop the run and start a new one to inspect ownership afresh.

If the working tab was closed, stop and start a fresh run. If the browser restarted, open the working tab and resume if prompted. Changes to the shop layout, language or account can cause a pause or an incomplete run. Do not loosen the price checks to force it through.

## Daily lookout

Enable daily checks and choose a time. Times follow your computer’s timezone. Daily runs **scout only** unless you separately enable free claims. The schedule stops at the configured token expiry, and the token’s visible expiry must also match during every run.

Chrome must be running. A sleeping computer is not woken by this extension; a missed alarm can run after wake. Confirmations still need you. This is not an unattended cloud service. See [Chrome’s alarm behavior](https://developer.chrome.com/docs/extensions/reference/api/alarms#concepts).

## What the counts mean

- **Offer:** one verified successful claim; a bundle counts as one offer.
- **Item:** a unique individual shop URL included in a verified claim. Outfits, tracks, decals, loading screens and quest packs all count. Items already owned inside a partial bundle are excluded.
- **Styles:** alternate styles and instrument-use variants not separately listed in the bundle are not additional items.
- **Incomplete:** the extension could not read an offer’s full item list. It shows `+` and a partial-count label rather than inventing a total.

The ledger starts when you install this extension. It does not import historical account ownership or the author’s personal haul. Counts are isolated by the signed-in display name; changing that name creates a separate local ledger view. We do not read private account IDs.

## Privacy and permissions

Everything stays in `chrome.storage.local` until you choose to export it. No telemetry, analytics, remote code, cookie extraction, Epic credentials, private Epic APIs, or backend. Shop access is limited to `https://www.fortnite.com/item-shop*`. The only extra permissions are local storage and alarms. See [PRIVACY.md](PRIVACY.md).

## Develop with Codex or Claude

Read [AGENTS.md](AGENTS.md) or [CLAUDE.md](CLAUDE.md), then [the handoff](docs/HANDOFF.md).

```sh
npm ci
npm test
npm run check
npm run package
```

Node 22+ runs the tests. Python 3 creates two allowlisted ZIP files in `dist/`. The installed extension has **no runtime dependencies** and no build system. Only DOM tests use a development dependency.

See [architecture](docs/ARCHITECTURE.md), [release checks](docs/RELEASE-CHECKLIST.md), and [the original browser-agent workflow](docs/AGENT-WORKFLOW.md).

## The captain’s code

Be calm, clear, and a little piratical. “Your loot is aboard.” Never obscure a failed claim with a joke. Show what is verified, what is waiting, and what needs the user.

Independent fan project. Not affiliated with or endorsed by Epic Games. Fortnite and related marks belong to their owners. This project includes no game artwork or account data. MIT licensed.
