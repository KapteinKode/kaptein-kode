import test from 'node:test';
import assert from 'node:assert/strict';
import {parseHTML} from 'linkedom';
import '../extension/policy.js';
import '../extension/shop.js';
const P=globalThis.KKPolicy,S=globalThis.KKShop;
function doc(markup){const {document,Element}=parseHTML(`<html><body><button aria-label="Account menu">Example player</button><button>Active until Dec 9, 11:49 PM (GMT+01:00)</button><a aria-label="V-Bucks 200">200</a>${markup}</body></html>`);Element.prototype.getClientRects=function(){return this.hasAttribute('data-invisible')?[]:[{}];};return document;}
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
test('only the single Purchase button inside main can be clicked',()=>{
  const two=doc('<header><button>Purchase</button></header>'+region('<span>Free</span><button id="real">Purchase</button>'));
  assert.equal(S.purchaseTarget(two),null);assert.equal(S.read(two,P.SHOP+'/outfits/example').purchase,false);
  const one=doc(region('<span>Free</span><button id="real">Purchase</button>'));
  assert.equal(S.purchaseTarget(one).id,'real');assert.equal(S.read(one,P.SHOP+'/outfits/example').purchase,true);
});
test('a price drawn with an icon counts as paid even beside a Free badge',()=>{
  const s=S.read(doc(region('<span>Free</span><span><svg></svg>1,500</span><button>Purchase</button>')),P.SHOP+'/outfits/example');
  assert.equal(s.paid,true);assert.notEqual(P.eligibility({...s,token:'Active until Dec 9, 11:49 PM (GMT+01:00)'},Date.parse('2030-12-09T23:49:00+01:00'),Date.parse('2030-12-01T12:00:00Z')).action,'claim');
});
test('a struck-through original price does not hide a Free final price',()=>{
  const s=S.read(doc(region('<s>1,500</s><span>Free</span><button>Purchase</button>')),P.SHOP+'/outfits/example');
  assert.equal(s.free,true);assert.equal(s.paid,false);
});
test('after a claim, an Owned label below the title counts as owned',()=>{
  assert.equal(S.read(doc(region('<span>Owned</span>')),P.SHOP+'/outfits/example').owned,true);
  assert.equal(S.read(doc('<main><div><h1>Example</h1><span>Free</span></div><section><div><span>Other</span><span>Owned</span></div></section></main>'),P.SHOP+'/outfits/example').owned,false);
});
