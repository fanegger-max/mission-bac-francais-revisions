// FICHE-02 — banc permanent « cas réel » : textes justifiés avec retours à la ligne automatiques.
// Usage : FICHE_PRINT_OUTPUT=dossier FICHE_BROWSERS=msedge,chrome,firefox node tests/fiche-print-reel.browser.cjs [racine]
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const {chromium,firefox}=require('playwright');const {PDFDocument}=require('pdf-lib');
const edge=require('./helpers/edge-test-profile.cjs');
const root=process.argv[2]||path.resolve(__dirname,'..'),out=process.env.FICHE_PRINT_OUTPUT||path.join(require('os').tmpdir(),'fiche02-reel');fs.mkdirSync(out,{recursive:true});
const real=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures/fiche-02/cas-reel-candide.json'),'utf8').replace(/^\uFEFF/,''));
const copy=o=>JSON.parse(JSON.stringify(o));
const SENT='Le regard naïf du personnage souligne la violence de la situation et prépare la critique menée par l’auteur. ';
const CIT='« quand nous travaillons aux sucreries, et que la meule nous attrape le doigt, on nous coupe la main ; quand nous voulons nous enfuir, on nous coupe la jambe » ';
const idea=(n,k,long)=>`<div data-idea="${n}"><strong>Idée ${n} : </strong><span data-idea-field="title">Une dénonciation progressive ${n}</span><div data-idea-field="procedure" style="background-color: rgb(219, 233, 255);">${long?CIT:''}Parallélisme et énumération</div><div data-idea-field="interpretation">${SENT.repeat(k)}</div></div>`;
const ideas=(n,k,long)=>Array.from({length:n},(_,i)=>idea(i+1,k,long)).join('');
function variant(name,fields,extra={}){const s=copy(real);Object.assign(s.fields,fields);Object.assign(s,extra);return{name,state:s}}
const introOf=k=>({oeuvre:SENT.repeat(k),extrait:SENT.repeat(k),problematique:'En quoi ce récit dénonce-t-il l’esclavage ?',bilan:SENT.repeat(k),ouverture:SENT.repeat(Math.ceil(k/2))});
const prose=n=>Array.from({length:n},(_,i)=>`<div>Paragraphe importé ${i+1}. ${SENT.repeat(4)}</div>`).join('');
const verse=n=>Array.from({length:n},(_,i)=>`<div data-line="${i+1}"><span data-movement="${i<n/2?'I':'II'}">Sous le ciel lourd du soir, la route recommence ${i+1}</span></div>`).join('');
const scenarios=[
 {...variant('reel',{}),pages:1},
 // Complétion progressive par l’élève.
 {...variant('etape1-m1',{m1:ideas(2,1)}),pages:1},
 {...variant('etape2-m1m2',{m1:ideas(2,1),m2:ideas(1,1)}),max:2},
 {...variant('etape3-trois-mouvements',{m1:ideas(2,1),m2:ideas(2,1),m3:ideas(2,1)}),pages:2},
 {...variant('etape4-complete',{m1:ideas(2,1),m2:ideas(2,1),m3:ideas(2,1),...introOf(2)}),pages:2},
 {...variant('longue-intro-conclusion',{m1:ideas(2,1),m2:ideas(1,1),m3:ideas(1,1),...introOf(6)}),pages:2},
 {...variant('citations-longues',{m1:ideas(2,1,true),m2:ideas(2,1,true),m3:ideas(1,1,true),...introOf(2)}),pages:2},
 {...variant('tres-longue',{m1:ideas(6,4,true),m2:ideas(6,4,true),m3:ideas(6,4,true),...introOf(6)}),min:3,max:7},
 {...variant('texte-importe-court',{source:prose(3),m1:ideas(1,1),m2:'',m3:'',plan:''}),pages:1},
 {...variant('texte-importe-long',{source:prose(14),m1:ideas(2,1),m2:ideas(2,1),m3:'',plan:'',...introOf(2)}),max:4},
 {...variant('poeme-deux-mouvements',{source:verse(28),m1:ideas(2,1),m2:ideas(2,1),m3:'',...introOf(1)},{genre:'poesie',numberLines:true}),max:2},
 {...variant('prose-numerotee',{m1:ideas(2,1)},{numberLines:true}),pages:1}
];
async function open(channel){const browser=channel==='firefox'?await firefox.launch({headless:true}):await chromium.launch(channel==='msedge'?edge.playwrightLaunchOptions():{channel,headless:true});
 const page=await (await browser.newContext({viewport:{width:1366,height:768},locale:'fr-FR'})).newPage();
 await page.route('**/*',async r=>{const u=new URL(r.request().url()),f=path.join(root,decodeURIComponent(u.pathname));const type={'.html':'text/html','.css':'text/css','.json':'application/json'}[path.extname(f)]||'application/javascript';if(u.hostname==='fiche.test'&&fs.existsSync(f)&&fs.statSync(f).isFile())await r.fulfill({body:fs.readFileSync(f),contentType:type});else await r.abort()});return{browser,page}}
async function check(page,s){
 const d=await page.evaluate(()=>{const pages=[...document.querySelectorAll('#paper-host .paper')],norm=t=>t.replace(/\s+/g,'');const got={},exp={},bad=[],split=[];
  for(const e of document.querySelectorAll('#editor [data-key]'))exp[e.dataset.key]=norm(e.textContent);
  const info=pages.map((p,i)=>{const b=p.querySelector('.columns').getBoundingClientRect();let last=b.top;const keys=[];
   for(const n of p.querySelectorAll('.columns [data-key]')){if(!n.textContent.trim())continue;keys.push(n.dataset.key);got[n.dataset.key]=(got[n.dataset.key]||'')+norm(n.textContent);
    const col=n.closest('section').getBoundingClientRect(),r=document.createRange(),w=document.createTreeWalker(n,NodeFilter.SHOW_TEXT);
    while(w.nextNode())for(const m of w.currentNode.data.matchAll(/\S+/g)){r.setStart(w.currentNode,m.index);r.setEnd(w.currentNode,m.index+m[0].length);for(const q of r.getClientRects())if(q.width&&q.height){last=Math.max(last,q.bottom);if(q.bottom>b.bottom+1.3||q.right>col.right+1.3||q.left<col.left-1.3)bad.push([i+1,n.dataset.key,m[0]])}}}
   return{keys,fill:(last-b.top)/b.height,size:parseFloat(getComputedStyle(p).fontSize)*.75,braces:p.querySelectorAll('.brace').length}});
  for(const k of ['m1','m2','m3'])if(info.filter(p=>p.keys.includes(k)).length>1)split.push(k);
  const h=document.querySelector('#paper-host');const cut=h.querySelectorAll('[data-idea]').length-document.querySelectorAll('#editor [data-idea]').length;return{cut,exp,got,bad,split,info,profile:h.dataset.printProfile,shift:+h.dataset.printShift}});
 assert.deepEqual(d.bad,[],'Aucun texte hors cadre');
 for(const [k,v] of Object.entries(d.exp))if(!['title','reference'].includes(k))assert.equal(d.got[k]||'',v,'Contenu intégral '+k);
 assert.equal(d.cut,0,'Aucune idée coupée entre deux pages');
 const n=d.info.length;if(s.pages)assert.equal(n,s.pages,'Nombre de pages');if(s.max)assert.ok(n<=s.max,n+' pages');if(s.min)assert.ok(n>=s.min,n+' pages');
 for(const p of d.info)assert.ok(p.size>=10.4,'Caractères lisibles : '+p.size);
 // L’anomalie du 15 décembre laissait des pages presque vides : interdit avant la dernière page.
 for(const p of d.info.slice(0,-1))assert.ok(p.fill>.4,'Page presque vide : '+p.fill.toFixed(2));
 if(n===2){assert.ok(d.info[0].keys.includes('source'));assert.deepEqual(d.split,[]);for(const k of ['oeuvre','extrait','bilan','ouverture'])if(d.exp[k])assert.ok(d.info[1].keys.includes(k)&&!d.info[0].keys.includes(k),k+' au verso')}
 if(/data-movement/.test(s.state.fields.source))assert.ok(d.info[0].braces>=1,'Crochets');
 return d}
(async()=>{let failed=0;const rows=[];for(const channel of (process.env.FICHE_BROWSERS||'msedge,chrome,firefox').split(',')){const {browser,page}=await open(channel);const errors=[];page.on('pageerror',e=>errors.push(e.message));try{for(const s of scenarios){try{
 await page.goto('http://fiche.test/construire-ma-fiche.html');await page.evaluate(st=>localStorage.setItem('mbf-fiche-library-v1',JSON.stringify({active:'f1',items:[{id:'f1',name:'',state:st}]})),s.state);await page.reload();
 const t0=Date.now();await page.click('#preview');await page.waitForFunction(()=>document.querySelector('#paper-host .paper'));const ms=Date.now()-t0;const a=await check(page,s);
 await page.emulateMedia({media:'print'});await page.evaluate(()=>window.dispatchEvent(new Event('beforeprint')));const b=await check(page,s);assert.equal(a.info.length,b.info.length,'Aperçu = impression');
 if(channel!=='firefox'){const buf=await page.pdf({preferCSSPageSize:true,printBackground:true});fs.writeFileSync(path.join(out,channel+'-'+s.name+'.pdf'),buf);assert.equal((await PDFDocument.load(buf)).getPageCount(),b.info.length,'Pages du PDF')}
 await page.emulateMedia({media:'screen'});rows.push({channel,scenario:s.name,pages:b.info.length,profile:b.profile,shift:b.shift});
 console.log('PASS',channel,s.name,b.info.length+'p',b.profile,'shift='+b.shift,b.info.map(p=>Math.round(p.fill*100)+'%['+p.keys.join(',')+']').join(' | '),ms+'ms');
 }catch(e){failed++;console.log('FAIL',channel,s.name,e.message.split('\n').slice(0,6).join(' '))}}
 assert.deepEqual(errors,[]);}finally{await browser.close()}}
 fs.writeFileSync(path.join(out,'results.json'),JSON.stringify(rows,null,1));console.log(failed?failed+' échec(s)':'TOUT PASSE');process.exitCode=failed?1:0})();
