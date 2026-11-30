(() => {
  const P = globalThis.KKPolicy, S = globalThis.KKShop;
  let lastSignature = '', stableSince = Date.now(), checking = false;
  chrome.runtime.onMessage.addListener((message, sender, respond) => {
    if (sender.id !== chrome.runtime.id) return;
    if (message.type === 'CLICK_FREE') {
      const snapshot = S.read(document, location.href);
      const eligible = P.eligibility(snapshot, message.expiresAt);
      // The last guard runs synchronously with the click, against fresh visible UI.
      const target = S.purchaseTarget(document);
      if (location.href !== message.url || snapshot.account !== message.account || snapshot.balance !== message.balance || eligible.action !== 'claim' || !target) {
        respond({ok:false,reason:'The page changed before the click. Recheck required.'}); return;
      }
      target.click();
      respond({ok:true});
    } else if (message.type === 'CLEAR_FILTERS') {
      S.exactButton(document,'Clear Filters')?.click(); respond({ok:true});
    }
  });
  async function check() {
    if (checking) return;
    checking = true;
    try {
      const snapshot = S.read(document, location.href);
      const signature = JSON.stringify(snapshot);
      if (signature !== lastSignature) { lastSignature = signature; stableSince = Date.now(); }
      if (Date.now() - stableSince >= 2000) await chrome.runtime.sendMessage({type:'SNAPSHOT',snapshot,loadedAt:performance.timeOrigin});
    } catch { /* Extension reloaded or worker unavailable; next heartbeat retries. */ }
    finally { checking = false; }
  }
  setInterval(check,1000);
  check();
})();
