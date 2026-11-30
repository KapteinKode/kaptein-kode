import test from 'node:test';
import assert from 'node:assert/strict';
import '../extension/policy.js';
const P=globalThis.KKPolicy;
const expiry=Date.parse('2030-12-09T23:49:00+01:00');
const now=Date.parse('2030-12-01T12:00:00Z');
const good={url:P.SHOP+'/outfits/example-123',detail:true,account:'Example player',token:'Active until Dec 9, 11:49 PM (GMT+01:00)',dialog:'',free:true,paid:false,purchase:true,owned:false,loading:false};
test('requires every free-only gate, including fresh token verification',()=>{
  assert.equal(P.eligibility(good,expiry,now).action,'claim');
  for(const change of [{free:false},{paid:true},{purchase:false},{account:''},{dialog:'Confirm'},{token:''},{detail:false},{url:'https://evil.test/item-shop/outfits/foo'},{sidekick:true,sidekickCopies:null},{sidekick:true,sidekickCopies:1}])assert.notEqual(P.eligibility({...good,...change},expiry,now).action,'claim',JSON.stringify(change));
  assert.equal(P.eligibility(good,now-1,now).action,'pause');
  assert.equal(P.eligibility({...good,owned:true},expiry,now).action,'skip');
  assert.equal(P.eligibility({...good,owned:true,loading:true},expiry,now).action,'wait');
});
test('token parsing honors GMT offset, AM/PM and mismatched settings',()=>{
  assert.equal(P.tokenExpiry(good.token,expiry),expiry);
  assert.equal(P.tokenExpiry(good.token,expiry+3600000),null);
  assert.equal(P.tokenExpiry('Active until Dec 9, 12:00 AM (GMT-05:00)',Date.parse('2030-12-09T05:00:00Z')),Date.parse('2030-12-09T05:00:00Z'));
  assert.equal(P.tokenExpiry('Active until Foo 9, 88:99 PM (GMT+01:00)',expiry),null);
});
test('only canonical official shop detail URLs are accepted',()=>{
  assert.equal(P.itemURL('/item-shop/jam-tracks/example-123'),P.SHOP+'/jam-tracks/example-123');
  for(const u of ['javascript:alert(1)','https://www.fortnite.com.evil.test/item-shop/outfits/x','/item-shop','/item-shop/v-bucks','/item-shop/outfits/x?itemNotAvailable=true','/item-shop/outfits/x#login','https://store.epicgames.com/p/foo'])assert.equal(P.itemURL(u),null,u);
});
test('counts distinct items, never offer containers or preexisting skips',()=>{
  const a={url:P.SHOP+'/outfits/a',name:'A'},b={url:P.SHOP+'/jam-tracks/b',name:'B'};
  const ledger=[{url:P.SHOP+'/offers/bundle',account:'one',status:'claimed',items:[a,b],itemizationComplete:true},{url:P.SHOP+'/outfits/a',account:'one',status:'claimed',items:[a],itemizationComplete:true},{url:P.SHOP+'/offers/unknown',account:'one',status:'claimed',items:[],itemizationComplete:false},{url:P.SHOP+'/outfits/z',account:'two',status:'claimed',items:[{url:P.SHOP+'/outfits/z'}],itemizationComplete:true}];
  assert.deepEqual(P.summarize(ledger,'one'),{offers:3,items:2,incomplete:1,spent:null});
  assert.equal(P.summarize(ledger,'one',{balance:200,lastBalance:200}).spent,0);
  assert.equal(P.summarize(ledger,'one',{balance:200,lastBalance:150}).spent,50);
  assert.deepEqual(P.summarize([...ledger,ledger[0]],'one'),P.summarize(ledger,'one'));
});
test('daily time uses next local calendar occurrence',()=>{
  const before=new Date(2030,3,2,6,0);const after=new Date(2030,3,2,8,0);
  assert.equal(new Date(P.nextDaily('07:00',before)).getDate(),2);
  assert.equal(new Date(P.nextDaily('07:00',after)).getDate(),3);
  assert.throws(()=>P.nextDaily('25:00'));
});
