const fs=require('node:fs');
const {formatParatext}=require('./paratexte.cjs');
const decode=s=>s.replace(/&rsquo;|&lsquo;/g,'’').replace(/&nbsp;/g,' ').replace(/&quot;/g,'"').replace(/&#0?39;|&apos;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&#(\d+);/g,(_,n)=>String.fromCodePoint(Number(n))).replace(/&amp;/g,'&');
(async()=>{const entries=[];for(let page=1;page<=10;page++){
 const response=await fetch('https://missionbacfrancais.fr/wp-json/wp/v2/pages?per_page=100&page='+page+'&_fields=id,link,title,content');
 if(!response.ok)throw Error('Banque indisponible : '+response.status);
 const pages=await response.json();
 for(const p of pages)for(const match of p.content.rendered.matchAll(/data-explication\s*=\s*"([^"]+)"/g)){
 const d=JSON.parse(decode(match[1]));const text=d.texte||d.text||d.mouvements?.map(m=>m.texte||'').join('\n\n');
 if(typeof text==='string'&&text.trim())entries.push({id:d.slug||String(p.id),title:d.titre||decode(p.title.rendered),author:d.auteur||'',reference:d.introduction?.oeuvre||'',text,parts:(d.mouvements||[]).map(m=>({number:m.numero,text:Array.isArray(m.texte)?m.texte.join('\n'):m.texte})),paratext:decode((p.content.rendered.match(/<h1[^>]*>[\s\S]*?<\/h1>\s*<p[^>]*>([\s\S]*?)<\/p>/i)||[])[1]||d.introduction?.oeuvre||'').replace(/<[^>]*>/g,''),notes:decode((p.content.rendered.match(/<details[^>]*>\s*<summary[^>]*>Vocabulaire du texte<\/summary>([\s\S]*?)<\/details>/i)||[])[1]||'').replace(/<li[^>]*>/g,'\n').replace(/<[^>]*>/g,'').trim(),source:p.link});
 }
 if(page>=Number(response.headers.get('x-wp-totalpages')||page))break;
 }const unique=[...new Map(entries.map(e=>[e.id,e])).values()];const refs=JSON.parse(fs.readFileSync('data/paratextes-textes.json','utf8'));for(const t of unique){if(!refs[t.id])throw Error('Paratexte à renseigner pour le nouveau texte : '+t.id);t.metadata=refs[t.id];t.genre=t.metadata.genre;t.author=t.metadata.author;t.reference=t.metadata.workTitle;t.paratext=formatParatext(t.metadata)}fs.writeFileSync('data/banque-textes.json',JSON.stringify({updated:new Date().toISOString(),source:'https://missionbacfrancais.fr/explications-lineaires/',texts:unique},null,2));console.log(unique.length+' textes récupérés.');})().catch(e=>{console.error(e.message);process.exitCode=1});
