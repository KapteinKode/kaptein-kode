/* Shared pure rules. Loaded in the isolated content-script world and worker. */
(() => {
  const ORIGIN = 'https://www.fortnite.com';
  const SHOP = `${ORIGIN}/item-shop`;
  const TRACKS = `${SHOP}/jam-tracks`;
  const categories = new Set(['offers','outfits','emotes','gliders','pickaxes','back-bling','wraps','kicks','car-bodies','wheels','trails','boosts','jam-tracks','guitars','bass','drums','microphones','keytars','sidekicks','loading-screens','decals','quest-packs','emoticons','sprays','contrails']);
  function itemURL(value) {
    try {
      const u = new URL(value, ORIGIN);
      const parts = u.pathname.split('/');
      if (u.origin !== ORIGIN || parts.length !== 4 || parts[1] !== 'item-shop' || !categories.has(parts[2]) || !/^[a-z0-9-]+$/.test(parts[3]) || u.search || u.hash) return null;
      return u.href;
    } catch { return null; }
  }
  function tokenExpiry(text, configured) {
    const m = /^Active until ([A-Z][a-z]{2}) (\d{1,2}), (\d{1,2}):(\d{2}) (AM|PM) \(GMT([+-])(\d{2}):(\d{2})\)$/.exec(text.trim());
    if (!m || !Number.isFinite(configured)) return null;
    const month = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'].indexOf(m[1]);
    if (month < 0 || +m[2] < 1 || +m[2] > 31 || +m[3] < 1 || +m[3] > 12 || +m[4] > 59 || +m[7] > 14 || +m[8] > 59) return null;
    const offset = (m[6] === '+' ? 1 : -1) * (+m[7] * 60 + +m[8]);
    const year = new Date(configured + offset * 60000).getUTCFullYear();
    const hour = +m[3] % 12 + (m[5] === 'PM' ? 12 : 0);
    const actual = Date.UTC(year, month, +m[2], hour, +m[4]) - offset * 60000;
    return Math.abs(actual - configured) < 60000 ? actual : null;
  }
  function eligibility(s, expiresAt, now = Date.now()) {
    if (!Number.isFinite(expiresAt) || expiresAt <= now) return {action:'pause', reason:'Token expiry is missing or has passed.'};
    if (!s.account) return {action:'pause', reason:'Sign in to Fortnite in the shop tab.'};
    const actual = tokenExpiry(s.token, expiresAt);
    if (!actual || actual <= now) return {action:'pause', reason:'The active token date could not be matched. Check the expiry in settings.'};
    if (s.dialog) return {action:'pause', reason:'The shop needs your confirmation. Open the shop, review it yourself, then resume.'};
    if (!s.detail || !itemURL(s.url)) return {action:'pause', reason:'This is not a recognized item detail page.'};
    if (s.loading) return {action:'wait', reason:'Waiting for the shop'};
    if (s.owned) return {action:'skip', reason:'Already owned'};
    if (s.free !== true || s.paid !== false || s.purchase !== true) return {action:'skip', reason:'Not explicitly FREE or not purchasable'};
    if (s.sidekickCopies !== 0 && s.sidekick) return {action:'skip', reason:'Sidekick ownership is unknown or already owned'};
    return {action:'claim', reason:'Verified FREE'};
  }
  function summarize(ledger, account, run) {
    const claims = ledger.filter(x => x.account === account && x.status === 'claimed');
    const offers = new Map(claims.map(x => [x.url, x]));
    const items = new Map();
    let incomplete = 0;
    for (const x of offers.values()) {
      if (!x.itemizationComplete) incomplete++;
      for (const item of x.items || []) if (itemURL(item.url) && !item.url.includes('/offers/')) items.set(item.url, item);
    }
    // Measured over the current run: V-Bucks at its first reading minus the latest reading. null = unknown.
    const spent = Number.isFinite(run?.balance) && Number.isFinite(run?.lastBalance) ? run.balance - run.lastBalance : null;
    return {offers:offers.size, items:items.size, incomplete, spent};
  }
  function nextDaily(time, now = new Date()) {
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) throw Error('Choose a valid daily time.');
    const [h,m] = time.split(':').map(Number);
    const next = new Date(now); next.setHours(h,m,0,0);
    if (next <= now) next.setDate(next.getDate()+1);
    return next.getTime();
  }
  globalThis.KKPolicy = Object.freeze({ORIGIN,SHOP,TRACKS,itemURL,tokenExpiry,eligibility,summarize,nextDaily});
})();
