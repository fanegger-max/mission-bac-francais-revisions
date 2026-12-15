// Les fiches créées avec la version publique doivent rester identiques après passage à la version corrigée.
const fs=require('fs'),path=require('path'),assert=require('assert/strict');const {chromium}=require('playwright');const edge=require('./helpers/edge-test-profile.cjs');
const [pub,fix,fixture]=process.argv.slice(2);let root=pub;const st=JSON.parse(fs.readFileSync(fixture,'utf8').replace(/^\uFEFF/,''));
const read=p=>p.evaluate(()=>Object.fromEntries(Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)])));
const strip=o=>{const l=JSON.parse(o['mbf-fiche-library-v1']);return JSON.stringify({...o,'mbf-fiche-library-v1':{active:l.active,items:l.items.map(({updated,...x})=>x)}})};
(async()=>{const b=await chromium.launch(edge.playwrightLaunchOptions());const c=await b.newContext({viewport:{width:1366,height:768}});const p=await c.newPage();
await p.route('**/*',async r=>{const u=new URL(r.request().url()),f=path.join(root,decodeURIComponent(u.pathname));const ty={'.html':'text/html','.css':'text/css','.json':'application/json'}[path.extname(f)]||'application/javascript';if(u.hostname==='fiche.test'&&fs.existsSync(f)&&fs.statSync(f).isFile())await r.fulfill({body:fs.readFileSync(f),contentType:ty});else await r.abort()});
const url='http://fiche.test/construire-ma-fiche.html';await p.goto(url);
await p.evaluate(s=>{const mk=(id,n,t)=>({id,name:n,state:{...s,fields:{...s.fields,title:t}}});localStorage.setItem('mbf-fiche-library-v1',JSON.stringify({active:'f2',items:[mk('f1','Ma fiche Candide','A'),mk('f2','','B'),{id:'f3',name:'Ancienne',state:{version:1,fields:{title:'C',source:'Texte ancien sans genre'}}}]}));localStorage.setItem('mbf-fiche-lineaire-v1',JSON.stringify({version:1,fields:{title:'Très ancienne'}}));localStorage.setItem('mbf-oral-eval-v1:f1','[{"note":"bilan"}]')},st);
await p.reload();await p.waitForTimeout(300);const before=await read(p);
root=fix;await p.reload();await p.waitForTimeout(300);assert.equal(strip(await read(p)),strip(before));console.log('PASS ouverture version corrigée : stockage identique ('+Object.keys(before).length+' clés, 3 fiches)');
const s=await p.evaluate(()=>[...document.scripts].map(x=>x.src).find(x=>x.includes('fiche-print')));assert.match(s,/fiche02f/);
await p.click('#preview');await p.waitForTimeout(200);await p.evaluate(()=>window.dispatchEvent(new Event('beforeprint')));await p.click('#preview');assert.equal(strip(await read(p)),strip(before));console.log('PASS aperçu + impression : stockage inchangé');
await p.evaluate(()=>{for(let n=document.querySelector('#library-select');n;n=n.parentElement)if(n.tagName==='DETAILS')n.open=true});
for(const id of ['f1','f3','f2']){await p.selectOption('#library-select',id);assert.equal(await p.locator('#editor [data-key=title]').textContent(),{f1:'A',f2:'B',f3:'C'}[id])}console.log('PASS les trois fiches se rouvrent');
await p.click('#memory-start');assert.ok(await p.locator('dialog[open]').count());console.log('PASS mémorisation ouverte');await p.click('#memory-close');
await b.close()})().catch(e=>{console.error('FAIL',e.message.slice(0,600));process.exit(1)});
