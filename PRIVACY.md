# Privacy

Kaptein Kode has no server and sends no analytics. It reads visible text and links only on the official Fortnite Item Shop pages. Purchases use Fortnite’s own page controls and the user’s existing sign-in session.

The extension stores its settings, current run, visible account display name, V-Bucks balance checkpoints, offer/item URLs, item names, and verification timestamps locally in Chrome. It never reads passwords, authentication cookies, access tokens, payments, browsing history, or other websites.

The account display name is used only to prevent mixing accounts. JSON export excludes that name. Exports still reveal your acquired items, so review them before sharing. The extension does not automatically upload exports.

Chrome’s `storage` permission saves progress locally. `alarms` supports scheduled checks and detects stalled runs. Host access is restricted to the official shop. The extension creates a dedicated muted tab; it does not need broad `tabs`, `cookies`, `debugger`, or `webRequest` permissions.

Uninstalling the extension removes its Chrome-local data. Files you exported remain on your device until you delete them. The repository and release ZIPs do not contain the author’s personal claim history.
