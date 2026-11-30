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

const assessments=new Map();
function shuffle(items){const a=[...items];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function renderAssessment(m,article){
const panel=el("section","",article);panel.className="assessment";el("h4","Vérifier mes connaissances",panel);
const content=el("div","",panel);
function show(){
content.replaceChildren();const state=assessments.get(m.id);
if(!state){el("p","5 questions tirées au hasard. Réponds sans consulter le cours.",content);const start=el("button","Commencer le mini-test",content);start.onclick=begin;return}
if(state.index>=state.items.length){
const score=state.answers.filter(a=>a.correct).length;el("h4","Résultat : "+score+" / "+state.items.length,content);
el("p",score===5?"Toutes les réponses sont justes dans ce test.":score>=3?"Revois les points sur lesquels tu t’es trompé.":"Reprends le cours puis entraîne-toi à nouveau.",content);
for(const a of state.answers.filter(a=>!a.correct)){el("p",a.prompt,content);el("p","À retenir : "+a.explanation,content)}
const resource=m.tasks?.find(t=>t.url);if(resource){const link=el("a","Revoir la ressource de révision",content);link.href=resource.url;link.target="_blank";link.rel="noopener noreferrer"}
const retry=el("button","Refaire un mini-test",content);retry.onclick=begin;return}
const q=state.items[state.index];el("p","Question "+(state.index+1)+" / "+state.items.length,content);const field=el("fieldset","",content);field.className="quiz-options";el("legend",q.prompt,field);
let choice=null;const radios=[];for(const option of q.options){const label=el("label","",field);label.className="choice";const radio=el("input","",label);radio.type="radio";radio.name="quiz-"+m.id;radio.value=option;radios.push(radio);el("span",option,label);radio.onchange=()=>{choice=option;validate.disabled=false}}
const feedback=el("div","",content);feedback.setAttribute("role","status");const validate=el("button","Valider ma réponse",content);validate.disabled=true;
function reveal(a){for(const radio of radios){radio.disabled=true;radio.checked=radio.value===a.choice}validate.remove();el("p",a.correct?"Bonne réponse !":"Réponse incorrecte. Bonne réponse : "+q.answer,feedback);el("p",q.explanation,feedback);const next=el("button",state.index===state.items.length-1?"Voir mon résultat":"Question suivante",content);next.onclick=()=>{state.index++;show()}}
validate.onclick=()=>{if(choice===null||state.answers[state.index])return;const a={id:q.id,prompt:q.prompt,choice,correct:choice===q.answer,explanation:q.explanation};state.answers.push(a);reveal(a)};
if(state.answers[state.index])reveal(state.answers[state.index]);
}
function begin(){assessments.set(m.id,{index:0,items:shuffle(m.questions).slice(0,5).map(q=>({...q,options:shuffle([q.answer,...q.distractors])})),answers:[]});show()}
show();
}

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
if(Array.isArray(m.questions)&&m.questions.length>=5)renderAssessment(m,article);else el("p","Évaluation des connaissances : à venir.",article);
}
update();el("p","La progression indique les activités cochées, pas la maîtrise des connaissances. Elle est conservée pendant cette session uniquement.",p);const back=el("button","Modifier ma sélection",p);back.onclick=()=>search.focus();p.scrollIntoView({block:"start"});
}

function renderResults(){results.replaceChildren();const visible=modules.filter(m=>(category==="Toutes"||m.category===category)&&normalize(m.title+" "+m.group).includes(normalize(query)));if(!visible.length)el("p","Aucune notion trouvée.",results);for(const group of new Set(visible.map(m=>m.category+" — "+m.group))){const field=el("fieldset","",results);el("legend",group,field);for(const m of visible.filter(m=>m.category+" — "+m.group===group)){const label=el("label","",field);label.className="choice";const c=el("input","",label);c.type="checkbox";c.checked=selected.has(m.id);el("span",m.title,label);c.onchange=()=>{if(c.checked)selected.add(m.id);else selected.delete(m.id);renderSummary()}}}}
function renderNav(){nav.replaceChildren();for(const name of categories){const b=el("button",name,nav);b.setAttribute("aria-pressed",String(name===category));b.onclick=()=>{category=name;renderNav();renderResults()}}}
search.oninput=()=>{query=search.value;renderResults()};renderNav();renderResults();renderSummary();
}catch(e){app.textContent="Impossible de charger le catalogue. Recharge la page.";console.error(e)}
})();