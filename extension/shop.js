/* Conservative DOM adapter. No cookies, hidden app state, or private endpoints. */
(() => {
  const P = globalThis.KKPolicy;
  const text = el => (el?.innerText || el?.textContent || '').replace(/\s+/g,' ').trim();
  const visible = el => Boolean(el && !el.closest('[hidden],[aria-hidden="true"]') && el.getClientRects().length);
  const buttons = doc => [...doc.querySelectorAll('button')].filter(visible);
  const exactButton = (doc, label) => buttons(doc).find(b => text(b).toLowerCase() === label.toLowerCase());
  // Text that belongs to an element itself, so a price drawn as <span><svg/>1,500</span> is still read.
  const ownText = el => [...el.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join(' ').replace(/\s+/g,' ').trim();
  const PRICE = /^(?:[$€£]|kr\s*|NOK\s*|USD\s*)\d|^\d[\d,.]*(?:\s*(?:V-Bucks|USD|NOK|EUR))?$/i;
  // The one Purchase button on the page, inside main. Two or more candidates means none: never guess which to click.
  function purchaseTarget(doc) {
    const main = doc.querySelector('main');
    const all = buttons(doc).filter(b => /^Purchase$/i.test(text(b)));
    return main && all.length === 1 && main.contains(all[0]) ? all[0] : null;
  }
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
    const purchaseEl = purchaseTarget(doc);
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
    // After a claim the button can give way to an "Owned" label anywhere beside the title.
    const titleBox = heading?.parentElement;
    const ownedNearTitle = !purchaseEl && Boolean(titleBox && titleBox !== main && [...titleBox.querySelectorAll('*')].some(e=>visible(e) && !e.children.length && !e.closest('a') && /^Owned$/i.test(text(e))));
    const sidekick = new URL(url).pathname.includes('/sidekicks/');
    const copies = /Owned\s*:\s*(\d+)/i.exec(regionText);
    const sidekickCopies = copies ? +copies[1] : (owned || ownedOnly || ownedNearTitle ? 1 : null);
    // A standalone Free label is required; a marketing sentence containing "free" is insufficient.
    // Struck-through original prices are not the price to pay; any other non-zero price means paid.
    const priceTexts = regionKnown ? [...region.querySelectorAll('*')].filter(e=>visible(e) && !e.closest('s,del,strike') && !heading.contains(e) && !e.closest('button')).map(ownText).filter(Boolean) : [];
    const free = priceTexts.some(x=>/^Free$/i.test(x));
    const paid = priceTexts.some(x=>PRICE.test(x) && /[1-9]/.test(x));
    const links = main ? [...main.querySelectorAll('a[href]')].filter(visible).map(a=>({url:P.itemURL(a.getAttribute('href')),name:text(a),owned:/\bOwned\b/i.test(text(a))})).filter(x=>x.url) : [];
    const isBundle = new URL(url).pathname.includes('/offers/');
    const includedHeading = main && [...main.querySelectorAll('h2')].find(e=>/^Included in Offer$/i.test(text(e)));
    const included = includedHeading ? links.filter(x=>!x.url.includes('/offers/') && x.url!==url) : [];
    const items = isBundle ? included.filter(x=>!x.owned) : (detail ? [{url:P.itemURL(url),name:text(heading),owned:false}] : []);
    return {url,detail,account,token,dialog,balance,title:text(heading),owned:owned||ownedOnly||ownedNearTitle,free,paid,purchase:Boolean(purchaseEl && !purchaseEl.disabled),loading:mainButtons.some(b=>/Loading/i.test(text(b))),sidekick,sidekickCopies,items,itemizationComplete:!isBundle || Boolean(includedHeading && included.length),links,clearFilters:Boolean(exactButton(doc,'Clear Filters')),success:/Purchase Successful/i.test(text(doc.querySelector('[role="region"][aria-label="Notifications (F8)"]')))};
  }
  globalThis.KKShop = Object.freeze({read,exactButton,purchaseTarget,text});
})();
