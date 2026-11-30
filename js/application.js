"use strict";
(async()=>{
const app=document.getElementById("app");
const el=(tag,text,parent)=>{const n=document.createElement(tag);if(text)n.textContent=text;if(parent)parent.append(n);return n};
try{
const r=await fetch("./data/catalogue.json");if(!r.ok)throw Error("Catalogue indisponible");
const data=await r.json();if(data.schemaVersion!==1||!Array.isArray(data.modules))throw Error("Catalogue incompatible");
const modules=data.modules, selected=new Set();let category="Toutes", query="";
app.replaceChildren();
const notice=el("p","Prototype : sélection des notions uniquement. Les parcours complets et les tests seront ajoutés ensuite.",app);notice.className="notice";
const searchLabel=el("label","Rechercher une notion",app);const search=el("input","",searchLabel);search.type="search";search.placeholder="Ex. sonnet, négation…";
const nav=el("div","",app);nav.className="tabs";const categories=["Toutes",...new Set(modules.map(m=>m.category))];
const results=el("div","",app);const summary=el("section","",app);summary.className="selection";
const normalize=s=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
function renderSummary(){summary.replaceChildren();el("h2","Ma sélection ("+selected.size+")",summary);if(!selected.size)el("p","Choisis au moins une notion.",summary);const chips=el("div","",summary);chips.className="tabs";for(const m of modules.filter(m=>selected.has(m.id))){const b=el("button",m.title+" ×",chips);b.setAttribute("aria-label","Retirer "+m.title);b.onclick=()=>{selected.delete(m.id);renderResults();renderSummary()}}const clear=el("button","Vider ma sélection",summary);clear.disabled=!selected.size;clear.onclick=()=>{selected.clear();renderResults();renderSummary()};const next=el("button","Voir mon parcours (aperçu)",summary);next.disabled=!selected.size;next.onclick=()=>{const old=document.getElementById("preview");if(old)old.remove();const p=el("section","",app);p.id="preview";el("h2","Mon parcours — aperçu",p);for(const m of modules.filter(m=>selected.has(m.id)))el("p",m.title,p);el("p","Les liens, activités et bilans seront intégrés dans les prochains lots.",p);p.scrollIntoView({block:"start"})};const old=document.getElementById("preview");if(old)old.remove()}
function renderResults(){results.replaceChildren();const visible=modules.filter(m=>(category==="Toutes"||m.category===category)&&normalize(m.title+" "+m.group).includes(normalize(query)));if(!visible.length)el("p","Aucune notion trouvée.",results);for(const group of new Set(visible.map(m=>m.category+" — "+m.group))){const field=el("fieldset","",results);el("legend",group,field);for(const m of visible.filter(m=>m.category+" — "+m.group===group)){const label=el("label","",field);label.className="choice";const c=el("input","",label);c.type="checkbox";c.checked=selected.has(m.id);el("span",m.title,label);c.onchange=()=>{if(c.checked)selected.add(m.id);else selected.delete(m.id);renderSummary()}}}}
function renderNav(){nav.replaceChildren();for(const name of categories){const b=el("button",name,nav);b.setAttribute("aria-pressed",String(name===category));b.onclick=()=>{category=name;renderNav();renderResults()}}}
search.oninput=()=>{query=search.value;renderResults()};renderNav();renderResults();renderSummary();
}catch(e){app.textContent="Impossible de charger le catalogue. Recharge la page.";console.error(e)}
})();