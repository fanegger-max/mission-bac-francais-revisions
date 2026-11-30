"use strict";
(async()=>{
const app=document.getElementById("app");
const el=(tag,text,parent)=>{const n=document.createElement(tag);if(text)n.textContent=text;if(parent)parent.append(n);return n};
try{
const r=await fetch("./data/catalogue.json");if(!r.ok)throw Error("Catalogue indisponible");
const data=await r.json();if(data.schemaVersion!==1||!Array.isArray(data.modules))throw Error("Catalogue incompatible");
const modules=data.modules, selected=new Set();let category="Toutes", query=""; const completed=new Set();
app.replaceChildren();
const notice=el("p","Prototype : crée ton parcours et suis tes étapes. Les ressources et tests seront ajoutés progressivement.",app);notice.className="notice";
const searchLabel=el("label","Rechercher une notion",app);const search=el("input","",searchLabel);search.type="search";search.placeholder="Ex. sonnet, négation…";
const nav=el("div","",app);nav.className="tabs";const categories=["Toutes",...new Set(modules.map(m=>m.category))];
const results=el("div","",app);const summary=el("section","",app);summary.className="selection";
const normalize=s=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
function renderSummary(){summary.replaceChildren();el("h2","Ma sélection ("+selected.size+")",summary);if(!selected.size)el("p","Choisis au moins une notion.",summary);const chips=el("div","",summary);chips.className="tabs";for(const m of modules.filter(m=>selected.has(m.id))){const b=el("button",m.title+" ×",chips);b.setAttribute("aria-label","Retirer "+m.title);b.onclick=()=>{selected.delete(m.id);renderResults();renderSummary()}}const clear=el("button","Vider ma sélection",summary);clear.disabled=!selected.size;clear.onclick=()=>{selected.clear();renderResults();renderSummary()};const next=el("button","Créer mon parcours",summary);next.disabled=!selected.size;next.onclick=renderPlan;const old=document.getElementById("preview");if(old)old.remove()}
function renderPlan(){
const old=document.getElementById("preview");if(old)old.remove();
const p=el("section","",app);p.id="preview";el("h2","Mon parcours personnalisé",p);
const chosen=modules.filter(m=>selected.has(m.id));el("p",chosen.length+" notion(s) à travailler",p);
const progressText=el("p","",p);const progress=el("progress","",p);progress.setAttribute("aria-label","Progression des activités");
const tasks=chosen.flatMap(m=>(m.tasks||[{id:"cours",title:"Relire le cours"},{id:"exercices",title:"Faire les exercices"},{id:"synthese",title:"Reformuler les points essentiels"}]).map(t=>({...t,module:m.id})));
function update(){const count=tasks.filter(t=>completed.has(t.module+"|"+t.id)).length;progress.max=tasks.length||1;progress.value=count;progressText.textContent=count+" / "+tasks.length+" activités déclarées réalisées ("+Math.round(100*count/(tasks.length||1))+" %)";}
for(const [i,m] of chosen.entries()){
const article=el("article","",p);article.className="revision-step";el("h3",(i+1)+". "+m.title,article);el("p",m.objective||"Objectif : revoir les connaissances essentielles de cette notion.",article);
if(m.status==="preview")el("p","Ressources en préparation : les activités ci-dessous sont une liste de travail provisoire.",article);
for(const t of tasks.filter(t=>t.module===m.id)){const label=el("label","",article);label.className="choice";const c=el("input","",label);c.type="checkbox";const key=m.id+"|"+t.id;c.checked=completed.has(key);el("span",t.title,label);c.onchange=()=>{if(c.checked)completed.add(key);else completed.delete(key);update()};if(t.url){const url=new URL(t.url,location.href);if(url.protocol==="https:"||url.protocol==="http:"){const a=el("a","Accéder à la ressource",article);a.href=url.href;a.target="_blank";a.rel="noopener noreferrer"}}}
el("p","Évaluation des connaissances : à venir.",article);
}
update();el("p","La progression indique les activités cochées, pas la maîtrise des connaissances. Elle est conservée pendant cette session uniquement.",p);const back=el("button","Modifier ma sélection",p);back.onclick=()=>search.focus();p.scrollIntoView({block:"start"});
}

function renderResults(){results.replaceChildren();const visible=modules.filter(m=>(category==="Toutes"||m.category===category)&&normalize(m.title+" "+m.group).includes(normalize(query)));if(!visible.length)el("p","Aucune notion trouvée.",results);for(const group of new Set(visible.map(m=>m.category+" — "+m.group))){const field=el("fieldset","",results);el("legend",group,field);for(const m of visible.filter(m=>m.category+" — "+m.group===group)){const label=el("label","",field);label.className="choice";const c=el("input","",label);c.type="checkbox";c.checked=selected.has(m.id);el("span",m.title,label);c.onchange=()=>{if(c.checked)selected.add(m.id);else selected.delete(m.id);renderSummary()}}}}
function renderNav(){nav.replaceChildren();for(const name of categories){const b=el("button",name,nav);b.setAttribute("aria-pressed",String(name===category));b.onclick=()=>{category=name;renderNav();renderResults()}}}
search.oninput=()=>{query=search.value;renderResults()};renderNav();renderResults();renderSummary();
}catch(e){app.textContent="Impossible de charger le catalogue. Recharge la page.";console.error(e)}
})();