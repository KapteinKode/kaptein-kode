// Local-only popup demonstration with synthetic state. Never included in extension ZIP.
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
const mock = `<script>
let app={settings:{expiresAt:null,time:'07:00',daily:false,autoClaim:false},run:null,ledger:[]};
let summary={offers:0,items:0,incomplete:0,spent:0};
window.chrome={runtime:{async sendMessage(m){
if(m.type==='GET')return {ok:true,app,summary};
if(m.type==='SETTINGS'){app.settings=m.settings;return {ok:true};}
if(m.type==='START'){app.run={mode:m.mode,status:'scouted',reason:'Demo only: 3 synthetic free offers found. No shop connection or purchases.',results:[1,2,3],queue:[]};return {ok:true};}
if(m.type==='EXPORT')return {ok:true,data:{demo:true,summary}};
return {ok:true};
}}};
</script>`;
const allowed=new Map([['/','popup.html'],['/popup.css','popup.css'],['/popup.js','popup.js']]);
createServer(async(req,res)=>{
  try {
    const file=allowed.get(new URL(req.url,'http://localhost').pathname);
    if(!file){res.writeHead(404);res.end();return;}
    let body=await readFile(new URL('../extension/'+file,import.meta.url),'utf8');
    if(file.endsWith('.html'))body=body.replace('<script src="popup.js"',mock+'<script src="popup.js"');
    res.setHeader('Content-Type',file.endsWith('.css')?'text/css':file.endsWith('.js')?'text/javascript':'text/html');
    res.end(body);
  }catch{res.writeHead(500);res.end('Preview unavailable');}
}).listen(4173,'127.0.0.1',()=>console.log('Synthetic preview: http://127.0.0.1:4173'));
