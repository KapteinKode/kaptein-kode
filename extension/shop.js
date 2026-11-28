/* Conservative DOM adapter. No cookies, hidden app state, or private endpoints. */
(() => {
  const P = globalThis.KKPolicy;
  const text = el => (el?.innerText || el?.textContent || '').replace(/\s+/g,' ').trim();
  const visible = el => Boolean(el && !el.closest('[hidden],[aria-hidden="true"]') && el.getClientRects().length);
  const buttons = doc => [...doc.querySelectorAll('button')].filter(visible);
  const exactButton = (doc, label) => buttons(doc).find(b => text(b).toLowerCase() === label.toLowerCase());
  function read(doc, url) {
    const main = doc.querySelector('main');
    const heading = main?.querySelector('h1');
    const detail = Boolean(P.itemURL(url) && heading && !new URL(url).search);
    const account = text(doc.querySelector('[aria-label="Account menu"]'));
    const token = buttons(doc).map(text).find(x=>x.startsWith('Active until ')) || '';
    const dialog = [...doc.querySelectorAll('[role="dialog"],dialog[open],[role="alertdialog"]')].filter(visible).map(text).join('\n');
    const balanceEl = [...doc.querySelectorAll('[aria-label],a')].find(e => /^V-Bucks\s+[\d,]+$/.test(e.getAttribute('aria-label') || text(e)));
    const balanceText = balanceEl?.getAttribute('aria-label') || text(balanceEl);
    const balance = balanceText ? Number(balanceText.replace(/[^\d]/g,'')) : null;
    const mainButtons = main ? [...main.querySelectorAll('button')].filter(visible) : [];
    const purchaseEl = mainButtons.find(b=>/^Purchase$/i.test(text(b)));
    // Only inspect the detail's purchase region, before carousel/item contents.
    // Find a shared container of h1 and Purchase (or Cancel Purchase) without using all of main.
    const actionEl = purchaseEl || mainButtons.find(b=>/^Cancel Purchase$/i.test(text(b)));
    let region = heading?.parentElement;
    while (region && region !== main && actionEl && !region.contains(actionEl)) region = region.parentElement;
    const regionKnown = Boolean(region && region !== main && actionEl && region.contains(actionEl));
    const regionText = regionKnown ? text(region) : '';
    const leaves = regionKnown ? [...region.querySelectorAll('*')].filter(e=>visible(e) && !e.children.length).map(text) : [];
    const owned = Boolean(mainButtons.some(b=>/^Cancel Purchase$/i.test(text(b))) || leaves.some(x=>/^Owned(?:\s*:\s*[1-9]\d*)?$/i.test(x)));
    const ownedOnly = !purchaseEl && Boolean(main && heading && [...main.querySelectorAll('*')].some(e=>visible(e) && !e.children.length && !e.closest('a') && /^Owned$/i.test(text(e)) && (e.compareDocumentPosition(heading) & 4)));
    const sidekick = new URL(url).pathname.includes('/sidekicks/');
    const copies = /Owned\s*:\s*(\d+)/i.exec(regionText);
    const sidekickCopies = copies ? +copies[1] : (owned || ownedOnly ? 1 : null);
    // A standalone Free label is required; a marketing sentence containing "free" is insufficient.
    const free = leaves.some(x=>/^Free$/i.test(x));
    const paid = leaves.some(x=>/^(?:[$€£]|kr\s*|NOK\s*|USD\s*)\d|^\d[\d,.]*(?:\s*(?:V-Bucks|USD|NOK|EUR))?$/i.test(x));
    const links = main ? [...main.querySelectorAll('a[href]')].filter(visible).map(a=>({url:P.itemURL(a.getAttribute('href')),name:text(a),owned:/\bOwned\b/i.test(text(a))})).filter(x=>x.url) : [];
    const isBundle = new URL(url).pathname.includes('/offers/');
    const includedHeading = main && [...main.querySelectorAll('h2')].find(e=>/^Included in Offer$/i.test(text(e)));
    const included = includedHeading ? links.filter(x=>!x.url.includes('/offers/') && x.url!==url) : [];
    const items = isBundle ? included.filter(x=>!x.owned) : (detail ? [{url:P.itemURL(url),name:text(heading),owned:false}] : []);
    return {url,detail,account,token,dialog,balance,title:text(heading),owned:owned||ownedOnly,free,paid,purchase:Boolean(purchaseEl && !purchaseEl.disabled),loading:mainButtons.some(b=>/Loading/i.test(text(b))),sidekick,sidekickCopies,items,itemizationComplete:!isBundle || Boolean(includedHeading && included.length),links,clearFilters:Boolean(exactButton(doc,'Clear Filters')),success:/Purchase Successful/i.test(text(doc.querySelector('[role="region"][aria-label="Notifications (F8)"]')))};
  }
  globalThis.KKShop = Object.freeze({read,exactButton,text});
})();
