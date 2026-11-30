# Architecture and recovery

```text
Popup ── trusted controls ──► MV3 worker ── local storage
                                │
                           working tab
                                │
                     isolated content script
                                │
                         visible shop DOM
```

The worker is event-driven. A queue, run identity, expected URL, initial account/balance, pending purchase and ledger are stored together in Chrome local storage. Content scripts only send stable read-only observations until a worker-authorized Purchase command arrives. The worker rejects control messages from website tabs; only its own popup can start or change a run. It accepts observations only from the current working tab, top frame, and expected URL.

The in-memory promise chain serializes commands while the worker lives; durable state survives worker shutdown. Intent is saved before dispatch. A restart with pending intent proceeds to ownership reconciliation, not another click. Browser-local alarms provide daily entry points and a watchdog. The content script heartbeat wakes the worker after navigation without relying on an indefinitely running background process.

The content script re-reads the page synchronously before clicking. It requires an explicit standalone Free label within a known purchase region, a matching active token, unchanged account and balance, no modal, no existing ownership and an enabled Purchase button. Dialogs are surfaced to the user rather than accepted. Failure is not success.

Already-owned items are skipped. A claim is recorded only when the detail page, reloaded after the attempt, shows ownership and an unchanged balance. After a Resume, an unconfirmed attempt is rechecked once and then recorded as unverified; it is never clicked again. Bundle contents are captured before purchase, excluding already-owned components. Canonical individual item URLs provide deduplication; offer containers are not cosmetics. Missing itemization remains an explicit lower bound.

References: [MV3 lifecycle](https://developer.chrome.com/docs/extensions/develop/concepts/service-workers/lifecycle), [isolated content scripts](https://developer.chrome.com/docs/extensions/develop/concepts/content-scripts), [local storage](https://developer.chrome.com/docs/extensions/reference/api/storage), [alarms](https://developer.chrome.com/docs/extensions/reference/api/alarms).
