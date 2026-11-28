import test from 'node:test';
import assert from 'node:assert/strict';
import {parseHTML} from 'linkedom';
import '../extension/policy.js';
import '../extension/shop.js';
const P=globalThis.KKPolicy,S=globalThis.KKShop;
function doc(markup){const {document,HTMLElement}=parseHTML(`<html><body><button aria-label="Account menu">Example player</button><button>Active until Dec 9, 11:49 PM (GMT+01:00)</button><a aria-label="V-Bucks 200">200</a>${markup}</body></html>`);HTMLElement.prototype.getClientRects=function(){return this.hasAttribute('data-invisible')?[]:[{}];};return document;}
const region=content=>`<main><div><h1>Example Outfit</h1>${content}</div><h2>Included in Offer</h2></main>`;
test('reads the offer price separately from account balance and footer marketing',()=>{
  const s=S.read(doc(region('<span>Discounted V-Bucks Price</span><span>FREE</span><button>Purchase</button>')+'<footer>Free rewards everywhere</footer>'),P.SHOP+'/outfits/example');
  assert.equal(s.balance,200);assert.equal(s.free,true);assert.equal(s.paid,false);assert.equal(s.items.length,1);
});
test('rejects marketing free, hidden free, positive final price and unavailable redirects',()=>{
  for(const inner of ['<span>Free bonus included</span><span>500</span>','<span hidden>Free</span><span>500</span>','<span>FREE</span><span>500 V-Bucks</span>']){
    const s=S.read(doc(region(inner+'<button>Purchase</button>')),P.SHOP+'/outfits/example');assert.ok(!s.free||s.paid);
  }
  assert.equal(S.read(doc(region('<span>FREE</span><button>Purchase</button>')),P.SHOP+'/outfits/example?itemNotAvailable=true').detail,false);
});
test('included owned items do not make a partial bundle look owned',()=>{
  const s=S.read(doc('<main><div><h1>Example Bundle</h1><span>Free</span><button>Purchase</button></div><section><h2>Included in Offer</h2><a href="/item-shop/outfits/a">Outfit A Owned</a><a href="/item-shop/outfits/b">Outfit B</a></section></main>'),P.SHOP+'/offers/example');
  assert.equal(s.owned,false);assert.equal(s.items.length,1);assert.equal(s.items[0].url,P.SHOP+'/outfits/b');assert.equal(s.itemizationComplete,true);
});
test('unknown region fails closed and dialogs are surfaced',()=>{
  const s=S.read(doc('<main><h1>Example</h1><span>Free</span><button>Purchase</button></main><div role="dialog">Right of Withdrawal</div>'),P.SHOP+'/outfits/example');
  assert.equal(s.free,false);assert.match(s.dialog,/Withdrawal/);
});
test('an owned sidekick never becomes an extra-copy claim',()=>{
  const s=S.read(doc(region('<span>Owned: 1</span><span>Free</span><button>Purchase</button>')),P.SHOP+'/sidekicks/example');
  assert.equal(s.sidekickCopies,1);assert.equal(s.owned,true);
});
test('zero sidekick copies are not mistaken for owned',()=>{
  const s=S.read(doc(region('<span>Owned: 0</span><span>Free</span><button>Purchase</button>')),P.SHOP+'/sidekicks/example');
  assert.equal(s.sidekickCopies,0);assert.equal(s.owned,false);
});
