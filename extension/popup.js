const $ = id => document.getElementById(id);
let initialized = false;
async function send(message) {
  const result = await chrome.runtime.sendMessage(message);
  if(!result?.ok)throw Error(result?.error || 'The extension did not respond.');
  return result;
}
function error(e) {$('error').textContent=e.message;$('error').hidden=false;}
async function refresh() {
  const {app,summary}=await send({type:'GET'}), r=app.run;
  $('status').textContent=r?.status || 'Ready to scout';
  $('headline').textContent=r?.status==='complete'?'The free loot is aboard.':r?.status==='paused'?'Your attention on deck.':'Leave no free loot behind.';
  $('message').textContent=r?.reason || 'Sign in to Fortnite, set your token expiry, then scout the shop.';
  $('offers').textContent=summary.offers;
  $('items').textContent=summary.items+(summary.incomplete?'+':'');
  $('items-label').textContent=summary.incomplete?'known items (partial)':'distinct items';
  $('progress').textContent=r?`${r.results.length} offers checked · ${r.queue.length} queued · ${r.mode==='scout'?'scout only':'free claims enabled'}`:'Your haul stays on this device.';
  const active=['running','paused'].includes(r?.status);
  $('claim').disabled=active;$('scout').disabled=active;
  $('stop').disabled=!active;
  $('resume').disabled=!['paused','stopped'].includes(r?.status);
  $('open').disabled=!r;
  if(!initialized) {
    if(app.settings.expiresAt) {
      const date=new Date(app.settings.expiresAt);const local=new Date(date.getTime()-date.getTimezoneOffset()*60000);
      $('expires').value=local.toISOString().slice(0,16);
    } else $('settings').open=true;
    $('daily').checked=app.settings.daily;$('auto').checked=app.settings.autoClaim;$('time').value=app.settings.time;
    $('timezone').textContent=Intl.DateTimeFormat().resolvedOptions().timeZone;
    initialized=true;
  }
}
async function act(message) {try{$('error').hidden=true;await send(message);await refresh();}catch(e){error(e);}}
$('scout').onclick=()=>act({type:'START',mode:'scout'});
$('claim').onclick=()=>act({type:'START',mode:'claim'});
$('stop').onclick=()=>act({type:'STOP'});
$('resume').onclick=()=>act({type:'RESUME'});
$('open').onclick=()=>act({type:'OPEN'});
$('settings-form').onsubmit=async e=>{e.preventDefault();await act({type:'SETTINGS',settings:{expiresAt:new Date($('expires').value).getTime(),time:$('time').value,daily:$('daily').checked,autoClaim:$('auto').checked}});};
$('export').onclick=async()=>{try{const {data}=await send({type:'EXPORT'});const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=`kaptein-kode-haul-${new Date().toISOString().slice(0,10)}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}catch(e){error(e);}};
refresh().catch(error);
setInterval(()=>refresh().catch(error),1500);
