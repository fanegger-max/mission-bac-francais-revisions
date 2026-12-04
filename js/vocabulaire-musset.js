"use strict";
(async()=>{
const root=document.getElementById("lex"), el=(tag,txt,p)=>{const n=document.createElement(tag);if(txt!==undefined)n.textContent=txt;if(p)p.append(n);return n};
const button=(txt,p,fn)=>{const b=el("button",txt,p);b.type="button";b.onclick=fn;return b};
try{
const res=await fetch("./data/vocabulaire-musset.json?v=10",{cache:"no-cache"});if(!res.ok)throw Error("Données indisponibles");const data=await res.json(),byId=new Map(data.entrees.map(e=>[e.id,e])), names=["Comprendre les mots","Mémoriser","Préciser ma rédaction","Comprendre les sujets","Comprendre la pièce"], levels={guide:"Guidé",intermediaire:"Intermédiaire",autonome:"Autonome"}, key="mbf-vocabulaire-musset-v1";let saved={};try{saved=JSON.parse(localStorage.getItem(key)||"{}")||{}}catch{};let storage=true;const persist=()=>{try{localStorage.setItem(key,JSON.stringify(saved))}catch{storage=false}};
const norm=s=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/œ/g,"oe").replace(/[’']/g," ").trim();
// Les corrections et références pédagogiques restent locales et stables.
let client;
function glossaireCentral(){
  if(!client) client=import("./glossaire/acces.mjs").then(({creerGlossaire})=>creerGlossaire({
    base:"https://raw.githubusercontent.com/fanegger-max/mission-bac-francais-ressources/66e0abf6acabefbf09381e6632f56fc8291528f9/glossaire/",
    secours:data.entrees.map(e=>({...e,statut:"valide"}))
  })).catch(()=>{client=null;return null});
  return client;
}
function enrichir(d,id,definition,exemple){
  let charge=false;
  return async ()=>{
    if(!d.open||charge)return;
    charge=true;
    try{
      const api=await glossaireCentral();
      const resultat=api&&await api.aide(id);
      if(resultat?.source==="central"&&resultat.fiche?.definition_simple){
        definition.textContent=resultat.fiche.definition_simple;
        if(exemple&&resultat.fiche.exemple_courant)exemple.textContent=resultat.fiche.exemple_courant;
      }else charge=false;
    }catch{charge=false}
  };
}
const ref=x=>x&&byId.get(x.entree)?.[x.champ]||"";
root.replaceChildren();const nav=el("section",undefined,root);nav.className="lex-panel lex-nav";const tabs=el("div",undefined,nav),host=el("section",undefined,root);host.className="lex-panel";const stats=el("p","",nav);const refresh=()=>stats.textContent=Object.keys(saved).length+" variantes autoévaluées sur "+data.lots.reduce((n,l)=>n+l.exercices.length*3,0)+(storage?" — progression locale à ce navigateur.":" — sauvegarde indisponible.");
function glossary(){host.replaceChildren();el("h2","Glossaire — "+data.entrees.length+" mots",host);const q=el("input",undefined,host);q.type="search";q.placeholder="Chercher un mot";q.setAttribute("aria-label","Chercher un mot");const results=el("div",undefined,host);function show(){results.replaceChildren();const hits=data.entrees.filter(e=>norm(e.mot).includes(norm(q.value)));el("p",hits.length+" résultats",results);for(const e of hits){const d=el("details",undefined,results);el("summary",e.mot,d);const definition=el("p",e.definition_simple,d),exemple=e.exemple_courant?el("p",e.exemple_courant,d):null;d.ontoggle=enrichir(d,e.id,definition,exemple)}}q.oninput=show;show()}
function exercises(){host.replaceChildren();el("h2","Exercices différenciés",host);const menu=el("div",undefined,host),area=el("div",undefined,host);let lot={value:0},ex={value:0},level={value:"guide"},session=[], selection=[], bloc=0;
function setup(){menu.replaceChildren();area.replaceChildren();el("h3","1. Choisis une compétence",menu);const cards=el("div",undefined,menu);cards.className="lex-choices";names.forEach((n,i)=>{const b=button(n+" — "+data.lots[i].exercices.length+" exercices",cards,()=>{lot.value=i;bloc=0;setup()});b.setAttribute("aria-pressed",String(lot.value===i))});el("h3","2. Choisis un thème et une séance",menu);
const exercises=data.lots[lot.value].exercices, groupes=exercises.map(e=>[e]);
const labels={"notions litteraires":"Notions littéraires","verbes analyse":"Verbes d’analyse","jugement valeurs":"Jugement et valeurs","relations humaines":"Relations humaines","connecteurs logiques":"Connecteurs logiques","verbes consigne":"Verbes de consigne"};
const themeOf=e=>{const t=e.bloc?.split(" — bloc ")[0];return t?(labels[t]||t):["Compréhension en contexte","Premiers mots à mémoriser","Reformulation et analyse","Consignes de dissertation","Vocabulaire de la pièce"][lot.value]};
const themes=[...new Set(exercises.map(themeOf))];
const theme=el("select",undefined,menu);theme.setAttribute("aria-label","Thème de vocabulaire");theme.style.cssText="display:block;width:100%;max-width:36rem;padding:.7rem;margin:.5rem 0";
for(const t of themes){const o=el("option",t,theme);o.value=t}
theme.value=themeOf(exercises[bloc]||exercises[0]);
theme.onchange=()=>{bloc=exercises.findIndex(e=>themeOf(e)===theme.value);setup()};
const sessions=el("select",undefined,menu);sessions.setAttribute("aria-label","Séance de vocabulaire");sessions.style.cssText="display:block;width:100%;max-width:36rem;padding:.7rem;margin:.5rem 0";
exercises.forEach((e,i)=>{if(themeOf(e)!==theme.value)return;const n=(e.variantes[level.value].items||[e.variantes[level.value]]).length;const done=!!saved[e.id+"|"+level.value];const number=exercises.slice(0,i+1).filter(x=>themeOf(x)===theme.value).length;const o=el("option","Séance "+number+" — "+n+" question"+(n>1?"s":"")+(done?" — bilan enregistré":""),sessions);o.value=String(i)});
sessions.value=String(bloc);sessions.onchange=()=>{bloc=Number(sessions.value);setup()};selection=groupes[bloc]||groupes[0];
el("h3","3. Choisis ton accompagnement",menu);const modes=el("div",undefined,menu);modes.className="lex-choices";for(const [k,n] of Object.entries(levels)){const b=button(n,modes,()=>{level.value=k;setup()});b.setAttribute("aria-pressed",String(level.value===k))}el("p","Tu peux passer à l'exercice suivant à tout moment. Compare tes réponses aux corrections pour enregistrer ton bilan.",menu);button("Commencer la séance",menu,()=>{session=[];ex.value=0;menu.hidden=true;render()})}
function render(){area.replaceChildren();const total=selection.length;button("Quitter la séance",area,()=>{menu.hidden=false;setup()});el("p",names[+lot.value]+" · "+levels[level.value]+" · Exercice "+(+ex.value+1)+" / "+total,area);const progress=el("progress",undefined,area);progress.max=total;progress.value=+ex.value;progress.setAttribute("aria-label","Progression de la séance");const e=selection[+ex.value],v=e.variantes[level.value],id=e.id+"|"+level.value;let used=false;const checks=[],automaticResults=new Map();el("h3",e.objectif,area);el("p",v.consigne,area);if(saved[id])el("p","Dernière autoévaluation : "+saved[id].etat,area);
function aid(ids,p){if(level.value==="autonome"||!ids?.length)return;const d=el("details",undefined,p);el("summary","Consulter le glossaire",d);const charges=[];d.ontoggle=()=>{if(d.open){used=true;for(const charger of charges)void charger()}};for(const id of [...new Set(ids)]){const x=byId.get(id);if(x){el("strong",x.mot,d);const definition=el("p",x.definition_simple,d);charges.push(enrichir(d,id,definition))}}}
function item(x,i){const p=el("fieldset",undefined,area);p.className="lex-question";if((v.items||[v]).length>1)el("legend","Question "+(i+1),p);else p.setAttribute("aria-label","Exercice");if(x!==v&&x.consigne)el("p",x.consigne,p);if(x.mot)el("strong",x.mot,p).className="lex-word";if(x.phrase)el("p",x.phrase.replace(/ \/ /g,"\n"),p).className="lex-context";if(x.definition_ref)el("p",ref(x.definition_ref),p);const help=el("div",undefined,p);help.className="lex-help";aid(x.aides||v.aides,help);if(x.indice&&level.value!=="autonome"){const d=el("details",undefined,help);el("summary","Indice",d);el("p",x.indice,d);d.ontoggle=()=>{if(d.open)used=true}}
const opts=x.choix||v.choix, answers=x.reponses||[x.reponse].filter(Boolean);let selected="",field=null,submitted=false;const feedback=el("div");feedback.className="lex-feedback";feedback.setAttribute("role","status");if(opts?.length){const shuffled=[...opts];for(let j=shuffled.length-1;j>0;j--){const k=Math.floor(Math.random()*(j+1));[shuffled[j],shuffled[k]]=[shuffled[k],shuffled[j]]}for(const o of shuffled){const l=el("label",undefined,p),r=el("input",undefined,l);l.className="lex-option";r.type="radio";r.name="lex-"+i;r.value=o;r.onchange=()=>{selected=o;submitted=false;automaticResults.delete(i);feedback.replaceChildren()};l.append(document.createTextNode(" "+o))}}if(!opts?.length||e.type==="precision-redaction"){field=el("textarea",undefined,p);field.rows=3;field.placeholder="Ta réponse…";field.setAttribute("aria-label","Réponse à la question "+(i+1));field.oninput=()=>{submitted=false;automaticResults.delete(i);feedback.replaceChildren()}}
const guided=level.value==="intermediaire"&&+lot.value===0?e.variantes.guide.items?.[i]:null;
if(guided?.feedback_choix){
const verify=el("div",undefined,p);verify.hidden=true;let compared=null;
el("p","1. Écris ton explication, puis vérifie le sens du mot. Ta réponse rédigée ne sera pas notée automatiquement.",p);
field.oninput=()=>{submitted=false;compared=null;automaticResults.delete(i);verify.hidden=true;verify.replaceChildren();feedback.replaceChildren()};
p.append(help);
button("2. Vérifier le sens du mot",p,()=>{
if(!field.value.trim()){feedback.className="lex-feedback lex-neutral";feedback.textContent="Écris d’abord ton explication avec tes propres mots.";return}
verify.replaceChildren();feedback.replaceChildren();verify.hidden=false;compared=null;submitted=false;automaticResults.delete(i);
el("strong","Quelle proposition correspond au sens du mot dans cette phrase ?",verify);
let picked="";const options=[...guided.choix];for(let j=options.length-1;j>0;j--){const k=Math.floor(Math.random()*(j+1));[options[j],options[k]]=[options[k],options[j]]}
for(const option of options){const l=el("label",undefined,verify);l.className="lex-option";const radio=el("input",undefined,l);radio.type="radio";radio.name="verify-"+i;radio.onchange=()=>{picked=option;submitted=false;compared=null;automaticResults.delete(i);feedback.replaceChildren()};l.append(document.createTextNode(" "+option))}
button("Valider la vérification",verify,()=>{
if(!picked){feedback.className="lex-feedback lex-neutral";feedback.textContent="Choisis une proposition pour vérifier ta compréhension.";return}
feedback.replaceChildren();const good=guided.reponses.includes(picked);automaticResults.set(i,good);if(!good)used=true;
feedback.className="lex-feedback "+(good?"":"lex-error");
el("strong",good?"Le sens du mot est compris dans cette vérification.":"Le sens du mot reste à revoir.",feedback);
el("p",guided.feedback_choix[picked],feedback);
if(!good){el("strong","Pourquoi la réponse attendue convient",feedback);el("p",guided.reponses[0],feedback);el("p",guided.feedback_choix[guided.reponses[0]],feedback)}
const comparison=el("section",undefined,feedback);comparison.className="lex-comparison";
el("strong","3. Compare avec ta première explication",comparison);
el("p",x.correction||guided.correction,comparison);
if(x.explication)el("p",x.explication,comparison);
el("p","La vérification porte sur ton choix. Elle ne valide pas automatiquement ta réponse rédigée.",comparison);
const label=el("label",undefined,comparison);label.className="lex-selfcheck";compared=el("input",undefined,label);compared.type="checkbox";label.append(document.createTextNode(" J’ai comparé ma première explication avec la correction et repéré ce que je dois compléter ou corriger."));
submitted=true;
})
});p.append(verify,feedback);checks.push(()=>submitted&&!!compared?.checked);return}

p.append(help);button(opts?.length&&!field?"Valider ma réponse":"Comparer avec la correction",p,()=>{if((opts?.length&&!selected)||(field&&!field.value.trim())){feedback.textContent="Réponds d’abord.";return}feedback.replaceChildren();const correct=answers.includes(selected);if(opts?.length){automaticResults.set(i,correct);if(!correct)used=true;}feedback.classList.toggle("lex-error",!!opts?.length&&!correct);feedback.classList.toggle("lex-neutral",!opts?.length||!!field);if(!opts?.length)el("strong","Proposition de correction — à comparer avec ta réponse",feedback);if(opts?.length){el("strong",correct?(field?"Choix lexical correct — reformulation à comparer":"Bonne réponse !"):"Choix à revoir",feedback);if(field)el("p","Seul le choix du terme est vérifié ici. Compare ta phrase rédigée au modèle ci-dessous ; elle n’est pas notée automatiquement.",feedback);if(!correct&&x.feedback_choix?.[selected])el("p",x.feedback_choix[selected],feedback);if(!correct)el("p","Réponse attendue : "+answers.join(" / "),feedback);const explanation=x.feedback_choix?.[correct?selected:answers[0]];if(explanation)el("p",explanation,feedback)}const model=x.correction||ref(x.correction_ref)||answers.join(" / ");if(model&&(!opts?.length||!answers.includes(model)))el("p",model,feedback);if(x.explication)el("p",x.explication,feedback);if(x.criteres?.length){el("strong","Critères pour vérifier ta réponse",feedback);for(const c of x.criteres){const l=el("label",undefined,feedback);l.className="lex-selfcheck";const cb=el("input",undefined,l);cb.type="checkbox";l.append(document.createTextNode(" "+c))}}submitted=true});p.append(feedback);checks.push(()=>submitted);
if(x.suite){const s=el("div",undefined,p);s.className="lex-followup";el("p",x.suite.consigne,s);const a=el("textarea",undefined,s);a.rows=4;a.setAttribute("aria-label","Analyse rédigée");let ok=false;const out=el("div");out.className="lex-feedback";out.setAttribute("role","status");a.oninput=()=>{ok=false;out.replaceChildren()};button("Comparer mon analyse",s,()=>{if(!a.value.trim())return;out.replaceChildren();out.classList.add("lex-neutral");el("strong","Proposition de correction",out);el("p",x.suite.correction,out);if(x.suite.criteres?.length)el("strong","Critères pour vérifier ta réponse",out);for(const c of x.suite.criteres||[]){const l=el("label",undefined,out);l.className="lex-selfcheck";const cb=el("input",undefined,l);cb.type="checkbox";l.append(document.createTextNode(" "+c))}ok=true});s.append(out);checks.push(()=>ok)}}
(v.items||[v]).forEach(item);const end=el("section",undefined,area);el("h3","Mon bilan",end);el("p","Facultatif : compare toutes tes réponses aux corrections, puis indique ta réussite. Tu peux aussi continuer sans autoévaluation.",end);const msg=el("p","",end);for(const state of ["Réussi sans aide","Réussi avec aide","À revoir"]){button(state,end,()=>{if(!checks.every(f=>f())){msg.textContent="Compare d’abord toutes tes réponses aux corrections et confirme la comparaison de tes réponses rédigées.";return}if(state!=="À revoir"&&[...automaticResults.values()].some(correct=>!correct)){msg.textContent="Une vérification contient encore une erreur. Choisis « À revoir » ou reprends cette question avant de déclarer une réussite.";return}const etat=used&&state==="Réussi sans aide"?"Réussi avec aide":state;saved[id]={etat,date:new Date().toISOString()};persist();refresh();session[+ex.value]=etat;msg.textContent="Bilan : "+etat+(storage?" — enregistré.":" — non sauvegardé.");next.hidden=false})}const next=button(+ex.value+1<total?"Exercice suivant →":"Voir mon bilan de séance",end,()=>{if(!session[+ex.value])session[+ex.value]="Non autoévalué";if(+ex.value+1<total){ex.value++;render();area.scrollIntoView({block:"start"})}else{area.replaceChildren();el("h3","Bilan de la séance",area);for(const state of ["Réussi sans aide","Réussi avec aide","À revoir","Non autoévalué"])el("p",state+" : "+session.filter(x=>x===state).length+" / "+total,area);button("Choisir une autre séance",area,()=>{menu.hidden=false;setup()})}});next.hidden=false}
setup()}
button("Glossaire",tabs,glossary);button("Exercices",tabs,exercises);refresh();exercises();
}catch(e){root.textContent="Impossible de charger le vocabulaire. Recharge la page.";console.error(e)}
})();