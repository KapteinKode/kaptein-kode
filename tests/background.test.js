import test from 'node:test';
import assert from 'node:assert/strict';
const hooks={},event=name=>({addListener(fn){hooks[name]=fn;}});
let stored={},sent=[],tabCounter=10,reloads=0;
globalThis.chrome={
  storage:{local:{get:async()=>structuredClone(stored),set:async v=>{stored=structuredClone(v);}}},
  runtime:{id:'test',getURL:path=>'chrome-extension://test/'+path,onMessage:event('message'),onStartup:event('startup'),onInstalled:event('installed')},
  tabs:{create:async options=>({id:++tabCounter,...options}),update:async(id,options)=>({id,windowId:1,...options}),reload:async()=>{reloads++;},sendMessage:async(id,message)=>{sent.push(message);return {ok:true};},onRemoved:event('removed')},
  windows:{update:async()=>{}},
  action:{setBadgeText:async()=>{},setBadgeBackgroundColor:async()=>{}},
  alarms:{get:async()=>null,clear:async()=>{},create:async()=>{},onAlarm:event('alarm')}
};
await import('../extension/background.js');
const P=globalThis.KKPolicy;
const expiry=Date.parse('2090-12-09T22:49:00Z');
const popup={id:'test',url:'chrome-extension://test/popup.html'};
function message(data,sender=popup){return new Promise(resolve=>hooks.message(data,sender,resolve));}
function snap(overrides={}){return {url:stored.app.run.expected,detail:true,account:'Example Player',token:'Active until Dec 9, 11:49 PM (GMT+01:00)',dialog:'',balance:200,title:'Example',owned:false,free:true,paid:false,purchase:true,loading:false,sidekick:false,items:[],itemizationComplete:true,links:[],...overrides};}
function emit(s,loadedAt=Date.now()){return message({type:'SNAPSHOT',snapshot:s,loadedAt},{id:'test',url:s.url,frameId:0,tab:{id:stored.app.run.tabId}});}
async function setup(mode='claim'){
  stored={};sent=[];
  assert.equal((await message({type:'SETTINGS',settings:{expiresAt:expiry,time:'07:00',daily:false,autoClaim:false}})).ok,true);
  assert.equal((await message({type:'START',mode})).ok,true);
}
test('claim flow persists intent, pauses at agreement, resumes by ownership, deduplicates and completes both catalogues',async()=>{
  await setup();const url=P.SHOP+'/outfits/example';
  await emit(snap({detail:false,links:[{url,name:'Example',owned:false}]}));
  assert.equal(stored.app.run.expected,url);
  const item={url,name:'Example'};
  await emit(snap({items:[item]}));
  assert.equal(sent.filter(x=>x.type==='CLICK_FREE').length,1);
  assert.equal(stored.app.run.pending.url,url);
  await emit(snap({dialog:'Right of Withdrawal'}));
  assert.equal(stored.app.run.status,'paused');
  assert.equal(sent.filter(x=>x.type==='CLICK_FREE').length,1);
  assert.equal(stored.app.ledger.length,0);
  await message({type:'RESUME'});
  const before=reloads;await emit(snap({owned:true,purchase:false,free:false}));
  assert.equal(reloads,before+1);assert.equal(stored.app.ledger.length,0);
  await emit(snap({owned:true,purchase:false,free:false}),0);assert.equal(stored.app.ledger.length,0);
  await emit(snap({owned:true,purchase:false,free:false}));
  assert.equal(stored.app.ledger.length,1);
  assert.equal(stored.app.run.expected,P.TRACKS);
  await emit(snap({detail:false,links:[{url:P.SHOP+'/jam-tracks/already-owned',owned:true}]}));
  assert.equal(stored.app.run.expected,P.SHOP);
  await emit(snap({detail:false,links:[{url,owned:true}]}));
  await emit(snap({detail:false,links:[{url:P.SHOP+'/jam-tracks/already-owned',owned:true}]}));
  assert.equal(stored.app.run.status,'complete');
  const exported=await message({type:'EXPORT'});
  assert.equal(exported.data.summary.items,1);
  assert.equal(JSON.stringify(exported.data).includes('Example Player'),false);
});
test('scout never sends a purchase, and website senders cannot start a run',async()=>{
  await setup('scout');const url=P.SHOP+'/outfits/example';
  await emit(snap({detail:false,links:[{url,owned:false}]}));
  await emit(snap());
  assert.equal(sent.length,0);assert.equal(stored.app.run.results[0].status,'free');
  assert.equal((await message({type:'START',mode:'claim'},{id:'test',url:P.SHOP,tab:{id:1}})).ok,false);
});
test('account or balance changes halt before purchases; unknown outcomes are never retried',async()=>{
  await setup();const url=P.SHOP+'/outfits/example';
  await emit(snap({detail:false,links:[{url,owned:false}]}));
  await emit(snap({account:'Different account'}));assert.equal(stored.app.run.status,'paused');assert.equal(sent.length,0);
  await message({type:'RESUME'});await emit(snap({balance:199}));assert.equal(stored.app.run.status,'paused');assert.equal(sent.length,0);
  await message({type:'RESUME'});await emit(snap());assert.equal(sent.length,1);
  stored.app.run.pending.clickedAt=Date.now()-31000;
  await emit(snap());assert.equal(stored.app.run.status,'paused');assert.equal(sent.length,1);
  await message({type:'RESUME'});await emit(snap());assert.equal(stored.app.run.status,'running');assert.ok(stored.app.run.pending);
  stored.app.run.pending.resumedAt=Date.now()-31000;stored.app.run.pending.clickedAt=Date.now()-62000;
  await emit(snap());assert.equal(stored.app.run.pending,null);assert.equal(stored.app.run.results.at(-1).status,'unverified');assert.equal(sent.length,1);
});
test('a Clear Filters button is pressed once per page, then the scan proceeds as partial',()=>{
  return (async()=>{
    await setup('scout');const url=P.SHOP+'/outfits/example';
    await emit(snap({detail:false,clearFilters:true,links:[{url,owned:false}]}));
    assert.equal(sent.filter(x=>x.type==='CLEAR_FILTERS').length,1);assert.equal(stored.app.run.expected,P.SHOP);
    await emit(snap({detail:false,clearFilters:true,links:[{url,owned:false}]}));
    assert.equal(sent.filter(x=>x.type==='CLEAR_FILTERS').length,1);assert.equal(stored.app.run.expected,url);
    assert.equal(stored.app.run.results.at(-1).status,'unknown');
  })();
});
test('spent is measured from the run balance, not assumed',async()=>{
  await setup('scout');const url=P.SHOP+'/outfits/example';
  await emit(snap({detail:false,links:[{url,owned:false}]}));
  await emit(snap({balance:150}));assert.equal(stored.app.run.status,'paused');
  assert.equal((await message({type:'GET'})).summary.spent,50);
});
