import './policy.js';
const P = globalThis.KKPolicy;
const defaults = {expiresAt:null,daily:false,time:'07:00',autoClaim:false};
const empty = () => ({settings:{...defaults},run:null,ledger:[]});
const load = async () => (await chrome.storage.local.get('app')).app || empty();
const save = app => chrome.storage.local.set({app});
let chain = Promise.resolve();
const serial = work => { const next = chain.then(work); chain = next.catch(()=>{}); return next; };
async function badge(app) {
  const status = app.run?.status;
  await chrome.action.setBadgeText({text:status === 'running' ? '…' : status === 'paused' ? '!' : ''});
  await chrome.action.setBadgeBackgroundColor({color:'#b64027'});
}
async function pause(app, reason) {
  app.run.status = 'paused'; app.run.reason = reason;
  await save(app); await badge(app);
}
async function navigate(app, url) {
  app.run.expected = url; app.run.lastSeen = Date.now();app.run.pageSince=Date.now();
  await save(app);
  try { await chrome.tabs.update(app.run.tabId,{url}); }
  catch { await pause(app,'The working shop tab was closed. Start a fresh run to recheck ownership.'); }
}
async function schedule(app) {
  await chrome.alarms.clear('daily');
  if (!app.settings.daily) return;
  const when = P.nextDaily(app.settings.time);
  if (when < app.settings.expiresAt) await chrome.alarms.create('daily',{when});
}
async function start(app, mode) {
  if (app.run && ['running','paused'].includes(app.run.status)) throw Error('Stop or resume the current run first.');
  if (!Number.isFinite(app.settings.expiresAt) || app.settings.expiresAt <= Date.now()) throw Error('Set your active token’s expiry first.');
  const tab = await chrome.tabs.create({url:P.SHOP,active:false});
  await chrome.tabs.update(tab.id,{muted:true});
  app.run = {id:crypto.randomUUID(),mode,tabId:tab.id,status:'running',phase:'shop',expected:P.SHOP,queue:[],seen:[],results:[],account:null,balance:null,pending:null,lastSeen:Date.now(),pageSince:Date.now(),startedAt:new Date().toISOString(),reason:'Opening a muted background shop tab.'};
  await save(app); await badge(app);
  await chrome.alarms.create('watchdog',{periodInMinutes:1});
}
async function advance(app) {
  const r = app.run;
  const next = r.queue.shift();
  if (next) {r.phase='items';await navigate(app,next);return;}
  if (!r.tracksScanned) { r.phase='tracks';await navigate(app,P.TRACKS);return; }
  if (!r.shopVerified) { r.phase='verify-shop';await navigate(app,P.SHOP);return; }
  if (!r.tracksVerified) { r.phase='verify-tracks';await navigate(app,P.TRACKS);return; }
  const unknown = r.results.filter(x=>['unknown','unverified'].includes(x.status)).length;
  const free = r.results.filter(x=>x.status==='free').length;
  r.status = unknown ? 'partial' : (r.mode==='scout' ? 'scouted' : 'complete');
  r.reason = unknown ? `${unknown} offers could not be verified. Review the exported log.` : r.mode==='scout' ? `${free} free offers found. No purchases made.` : 'All discovered free offers checked. Haul saved.';
  r.finishedAt = new Date().toISOString();
  await save(app);await badge(app);await chrome.alarms.clear('watchdog');
}
function enqueue(run, links) {
  const candidates = links.filter(x=>!x.owned && P.itemURL(x.url));
  // Offers first: buying a bundle lets subsequent detail checks skip its contents.
  candidates.sort((a,b)=>Number(!a.url.includes('/offers/'))-Number(!b.url.includes('/offers/')));
  for (const item of candidates) if (!run.seen.includes(item.url)) {run.seen.push(item.url);run.queue.push(item.url);}
}
async function snapshot(app, s, sender, loadedAt) {
  const r = app.run;
  if (!r || sender.tab?.id !== r.tabId || sender.frameId !== 0 || r.status!=='running') return;
  if (sender.url !== s.url || s.url !== r.expected) {await pause(app,'The working tab changed pages. Restore it, then resume.');return;}
  r.lastSeen = Date.now();
  if (Date.now()-r.pageSince>90000 && !r.pending) {await pause(app,'This page has not finished loading. Check the working tab and resume.');return;}
  if (app.settings.expiresAt <= Date.now() || !P.tokenExpiry(s.token,app.settings.expiresAt)) {await pause(app,'Token expiry could not be verified against your settings.');return;}
  if (!s.account) {await pause(app,'Sign in on the shop tab, then resume.');return;}
  if (r.account && r.account !== s.account) {await pause(app,'The signed-in account changed. Stop this run and start another for this account.');return;}
  r.account ||= s.account;
  if (!Number.isFinite(s.balance)) {await pause(app,'Could not read your V-Bucks balance.');return;}
  r.lastBalance = s.balance;
  if (r.balance !== null && r.balance !== s.balance) {await pause(app,'Your V-Bucks balance changed. Review the shop before continuing.');return;}
  r.balance = s.balance;
  if (s.dialog) {await pause(app,'The shop needs your confirmation. Open the shop, review it yourself, then resume.');return;}
  if (r.pending) {
    if (s.owned && s.url===r.pending.url) {
      // Reload once and require a fresh page (and so a fresh balance reading) before recording the claim.
      if (!r.pending.reloadedAt) {
        r.pending.reloadedAt = Date.now(); r.pageSince = Date.now(); await save(app);
        try { await chrome.tabs.reload(r.tabId); } catch { await pause(app,'The working shop tab was closed. Start a fresh run to recheck ownership.'); }
        return;
      }
      if (!(loadedAt >= r.pending.reloadedAt)) {await save(app);return;}
      const entry = {...r.pending,status:'claimed',verifiedAt:new Date().toISOString(),account:r.account,runId:r.id,spent:0};
      if (!app.ledger.some(x=>x.account===entry.account && x.url===entry.url && x.status==='claimed')) app.ledger.push(entry);
      r.results.push({url:s.url,status:'claimed',title:s.title});r.pending=null;
      await save(app);await advance(app);return;
    }
    if (Date.now()-Math.max(r.pending.clickedAt, r.pending.resumedAt || 0, r.pending.reloadedAt || 0) > 30000) {
      if (r.pending.resumedAt) {
        // Rechecked once after Resume and still not owned: record it as unverified and move on. Never click again.
        r.results.push({url:r.pending.url,title:r.pending.title,status:'unverified',reason:'Ownership was not confirmed after resuming. No retry was sent.'});
        r.pending = null; await save(app); await advance(app); return;
      }
      await pause(app,'Purchase outcome is not verified. Check ownership in the shop, then resume: it is rechecked once and never retried.');return;
    }
    await save(app);return;
  }
  if (['shop','tracks','verify-shop','verify-tracks'].includes(r.phase)) {
    if (s.loading || !s.title || !s.links.length) {await save(app);return;}
    if (s.clearFilters) {
      // Try once per page. If filters stay on, scan what is shown and mark the run partial.
      const key = `${r.phase}|${r.expected}`;
      if (r.filtersClearedOn !== key) {r.filtersClearedOn = key;await save(app);await chrome.tabs.sendMessage(r.tabId,{type:'CLEAR_FILTERS'});return;}
      r.results.push({url:r.expected,title:s.title,status:'unknown',reason:'Shop filters stayed on after one attempt to clear them; coverage may be incomplete.'});
    }
    enqueue(r,s.links);
    if (r.phase==='tracks') r.tracksScanned=true;
    if (r.phase==='verify-shop') r.shopVerified=true;
    if (r.phase==='verify-tracks') r.tracksVerified=true;
    await advance(app);return;
  }
  const decision = P.eligibility(s,app.settings.expiresAt);
  if (decision.action==='wait') {await save(app);return;}
  if (decision.action==='pause') {await pause(app,decision.reason);return;}
  if (decision.action==='skip') {
    r.results.push({url:s.url,title:s.title,status:s.owned?'owned':s.paid?'paid':'unknown',reason:decision.reason});
    await advance(app);return;
  }
  if (r.mode==='scout') {r.results.push({url:s.url,title:s.title,status:'free',items:s.items});await advance(app);return;}
  // Persist BEFORE clicking. A worker restart must never cause a blind retry.
  r.pending = {url:s.url,title:s.title,items:s.items,itemizationComplete:s.itemizationComplete,clickedAt:Date.now()};
  await save(app);
  const answer = await chrome.tabs.sendMessage(r.tabId,{type:'CLICK_FREE',url:s.url,account:r.account,balance:s.balance,expiresAt:app.settings.expiresAt});
  if (!answer?.ok) {r.pending=null;await pause(app,answer?.reason || 'The page did not accept the click.');}
}
async function command(message, sender) {
  const app = await load();
  if (message.type==='SNAPSHOT') {await snapshot(app,message.snapshot,sender,message.loadedAt);return {ok:true};}
  // Only the extension popup may control runs/settings. Website messages cannot start purchases.
  if (sender.tab || sender.url !== chrome.runtime.getURL('popup.html')) throw Error('Untrusted control source.');
  if (message.type==='GET') return {ok:true,app,summary:P.summarize(app.ledger,app.run?.account,app.run)};
  if (message.type==='SETTINGS') {
    if (app.run?.status==='running') throw Error('Stop the run before changing settings.');
    const s=message.settings;
    if (!Number.isFinite(s.expiresAt) || s.expiresAt<=Date.now()) throw Error('Choose a future token expiry.');
    P.nextDaily(s.time);
    app.settings={expiresAt:s.expiresAt,time:s.time,daily:s.daily===true,autoClaim:s.autoClaim===true};
    await save(app);await schedule(app);
  } else if (message.type==='START') {
    if (!['scout','claim'].includes(message.mode)) throw Error('Unknown run mode.');
    await start(app,message.mode);
  } else if (message.type==='STOP') {
    if(app.run) {app.run.status='stopped';app.run.reason='Stopped. A purchase already submitted may still complete.';await save(app);await badge(app);await chrome.alarms.clear('watchdog');}
  } else if (message.type==='RESUME') {
    if (!app.run || !['paused','stopped'].includes(app.run.status)) throw Error('No paused run to resume.');
    app.run.status='running';app.run.lastSeen=Date.now();app.run.pageSince=Date.now();
    if (app.run.pending) app.run.pending.resumedAt=Date.now();
    await save(app);await badge(app);
    await chrome.alarms.create('watchdog',{periodInMinutes:1});
  } else if (message.type==='OPEN') {
    if(app.run) {const tab=await chrome.tabs.update(app.run.tabId,{active:true});await chrome.windows.update(tab.windowId,{focused:true});}
  } else if (message.type==='EXPORT') {
    const clean = app.ledger.filter(x=>x.account===app.run?.account).map(({account,...x})=>x);
    const {account, ...run} = app.run || {};
    return {ok:true,data:{version:1,exportedAt:new Date().toISOString(),summary:P.summarize(app.ledger,app.run?.account,app.run),ledger:clean,run}};
  } else throw Error('Unknown command.');
  return {ok:true};
}
chrome.runtime.onMessage.addListener((message,sender,reply)=>{
  serial(()=>command(message,sender)).then(reply,async error=>{
    reply({ok:false,error:error.message});
    if (message.type==='SNAPSHOT') {const app=await load();if(app.run?.status==='running')await pause(app,'Shop connection interrupted. Open the shop and resume.');}
  });return true;
});
chrome.alarms.onAlarm.addListener(alarm=>serial(async()=>{
  const app=await load();
  if(alarm.name==='daily') {
    if(app.settings.daily && app.settings.expiresAt>Date.now() && !['running','paused'].includes(app.run?.status)) await start(app,app.settings.autoClaim?'claim':'scout');
    await schedule(app);
  } else if(alarm.name==='watchdog' && app.run?.status==='running' && Date.now()-app.run.lastSeen>90000) {
    await pause(app,'The shop stopped responding. Open the shop tab and resume.');
  }
}).catch(()=>{}));
chrome.tabs.onRemoved.addListener(tabId=>serial(async()=>{
  const app=await load();if(app.run?.tabId===tabId && app.run.status==='running')await pause(app,'The working shop tab was closed. Stop and start a fresh run.');
}));
async function restore() {
  const app=await load();
  if(app.settings.daily && !(await chrome.alarms.get('daily')))await schedule(app);
  if(app.run?.status==='running')await chrome.alarms.create('watchdog',{periodInMinutes:1});
  await badge(app);
}
chrome.runtime.onStartup.addListener(()=>serial(restore));
chrome.runtime.onInstalled.addListener(()=>serial(restore));
