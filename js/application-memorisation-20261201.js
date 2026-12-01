"use strict";
(async()=>{
const app=document.getElementById("app");
const el=(tag,text,parent)=>{const n=document.createElement(tag);if(text)n.textContent=text;if(parent)parent.append(n);return n};
try{
const r=await fetch("./data/catalogue.json",{cache:"no-cache"});if(!r.ok)throw Error("Catalogue indisponible");
const data=await r.json();if(data.schemaVersion!==1||!Array.isArray(data.modules))throw Error("Catalogue incompatible");
const modules=data.modules, selected=new Set();let category="Toutes", query="", level="Tous les niveaux"; const completed=new Set(); const assessments=new Map(); const history=new Map();
const storageKey="mission-bac-francais-revisions-v1";
let storageOK=true, restoredPlan=false, planOpen=false, planTitle="", protectBackup=false;let outdatedTests=[];
const earned=new Set();let trophyPanel=null,trophyNotice=null;
function snapshot(){return {version:1,selected:[...selected],completed:[...completed],assessments:[...assessments],history:[...history],trophies:[...earned],planOpen,planTitle}}
function validateBackup(saved){
if(!saved||saved.version!==1||!Array.isArray(saved.selected)||!Array.isArray(saved.completed)||!Array.isArray(saved.assessments)||typeof saved.planOpen!=="boolean")throw Error("Format de sauvegarde incompatible.");
const byId=new Map(modules.map(m=>[m.id,m]));
const ids=new Set(saved.selected);if(ids.size!==saved.selected.length||[...ids].some(id=>!byId.has(id)))throw Error("Certaines notions ne sont plus disponibles.");
const keys=new Set(modules.flatMap(m=>(m.tasks||[{id:"cours"},{id:"exercices"},{id:"synthese"}]).map(t=>m.id+"|"+t.id)));
if(saved.completed.some(k=>!keys.has(k)))throw Error("Certaines activités ne sont plus disponibles.");
const states=new Map(), assessmentIds=new Set(), outdated=[];
for(const entry of saved.assessments){
if(!Array.isArray(entry)||entry.length!==2)throw Error("Test invalide.");
const [id,state]=entry,m=byId.get(id);
if(assessmentIds.has(id)||!m?.questions||!state||!Array.isArray(state.items)||state.items.length!==5||!Number.isInteger(state.index)||state.index<0||state.index>5||!Array.isArray(state.answers)||state.answers.length<state.index||state.answers.length>Math.min(5,state.index+1))throw Error("Test incompatible.");
assessmentIds.add(id);const seen=new Set();let changed=false;const items=state.items.map(q=>{if(!q||typeof q.id!=="string"||seen.has(q.id)||!Array.isArray(q.options)||q.options.length!==4||new Set(q.options).size!==4||q.options.some(o=>typeof o!=="string")||!q.options.includes(q.answer))throw Error("Questions invalides.");seen.add(q.id);const current=m.questions.find(x=>x.id===q.id);if(!current||q.answer!==current.answer||q.prompt!==current.prompt||q.options.some(o=>![current.answer,...current.distractors].includes(o)))changed=true;return current?{...current,options:[...q.options]}:q});
if(changed){outdated.push(m.title);continue;}
const answers=state.answers.map((answer,i)=>{const q=items[i];if(!answer||answer.id!==q.id||!q.options.includes(answer.choice))throw Error("Réponse invalide.");return {id:q.id,prompt:q.prompt,choice:answer.choice,correct:answer.choice===q.answer,explanation:q.explanation}});
states.set(id,{index:state.index,items,answers});
}
const records=new Map(); const known=new Set(modules.flatMap(m=>m.questions.map(q=>q.id))); if(saved.history!==undefined){if(!Array.isArray(saved.history))throw Error("Historique invalide.");for(const entry of saved.history){if(!Array.isArray(entry)||entry.length!==2)throw Error("Historique invalide.");const [id,h]=entry;if(!known.has(id))continue;if(!h||!Number.isInteger(h.attempts)||h.attempts<1||!Number.isInteger(h.correct)||h.correct<0||h.correct>h.attempts||typeof h.lastCorrect!=="boolean")throw Error("Historique invalide.");records.set(id,h);}}else{for(const state of states.values())for(const a of state.answers)records.set(a.id,{attempts:1,correct:Number(a.correct),lastCorrect:a.correct});} return {trophies:Array.isArray(saved.trophies)?saved.trophies.filter(x=>typeof x==="string"):[],ids,keys:new Set(saved.completed),states,records,outdated,planOpen:saved.planOpen&&ids.size>0,planTitle:typeof saved.planTitle==="string"?saved.planTitle.slice(0,120):""};
}
function applyBackup(valid){earned.clear();for(const id of valid.trophies)earned.add(id);outdatedTests=valid.outdated;history.clear();for(const [id,h] of valid.records)history.set(id,h);selected.clear();completed.clear();assessments.clear();for(const id of valid.ids)selected.add(id);for(const key of valid.keys)completed.add(key);for(const [id,state] of valid.states)assessments.set(id,state);planOpen=valid.planOpen;planTitle=valid.planTitle}
try{const raw=localStorage.getItem(storageKey);if(raw){applyBackup(validateBackup(JSON.parse(raw)));restoredPlan=planOpen}}catch(e){storageOK=false;protectBackup=true;console.warn(e)}
function save(){refreshTrophies();document.getElementById("revision-report")?.remove();if(protectBackup){saveStatus.textContent="Ancienne sauvegarde illisible : elle est conservée. Exporte tes nouvelles révisions ou réinitialise pour réactiver la sauvegarde.";return}try{localStorage.setItem(storageKey,JSON.stringify(snapshot()));storageOK=true}catch(e){storageOK=false}saveStatus.textContent=storageOK?"Progression sauvegardée sur cet appareil.":"Sauvegarde locale indisponible : télécharge ta progression.";}
app.replaceChildren();
const notice=el("p","Crée ton parcours, révise les notions et vérifie tes connaissances.",app);notice.className="notice";
const saveStatus=el("p",storageOK?"Sauvegarde automatique sur cet appareil.":"Sauvegarde locale indisponible.",app);saveStatus.setAttribute("role","status");
const controls=el("div","",app);controls.className="tabs utility-actions";const resume=el("button","Reprendre mes révisions",controls);resume.disabled=!selected.size;resume.onclick=()=>renderPlan();const reset=el("button","Réinitialiser mes révisions",controls);reset.onclick=()=>{if(!confirm("Effacer les sélections, activités et résultats enregistrés sur cet appareil ?"))return;protectBackup=false;outdatedTests=[];transferStatus.textContent="";selected.clear();completed.clear();assessments.clear();history.clear();earned.clear();if(trophyNotice)trophyNotice.textContent="";planTitle="";planOpen=false;renderResults();renderSummary();save()};
const transferStatus=el("p",outdatedTests.length?"Tests actualisés à refaire : "+outdatedTests.join(", ")+". Tes autres activités et résultats sont conservés.":"",app);transferStatus.setAttribute("role","status");
const download=el("button","Télécharger ma progression",controls);download.onclick=()=>{try{const blob=new Blob([JSON.stringify(snapshot(),null,2)],{type:"application/json"});const url=URL.createObjectURL(blob);const link=document.createElement("a");link.href=url;link.download="mission-bac-francais-revisions-"+new Date().toISOString().slice(0,10)+".json";document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);transferStatus.textContent="Téléchargement demandé. Conserve le fichier pour reprendre tes révisions."}catch(e){transferStatus.textContent="Impossible de télécharger la progression."}};
const upload=el("button","Importer ma progression",controls);const picker=el("input","",controls);picker.type="file";picker.accept=".json,application/json";picker.hidden=true;upload.onclick=()=>picker.click();
picker.onchange=async()=>{const file=picker.files?.[0];picker.value="";if(!file)return;try{if(file.size>2000000)throw Error("Fichier trop volumineux (2 Mo maximum).");const valid=validateBackup(JSON.parse(await file.text()));if((selected.size||completed.size||assessments.size)&&!confirm("Remplacer la progression actuelle par celle du fichier ?")){transferStatus.textContent="Import annulé : progression inchangée.";return}protectBackup=false;applyBackup(valid);renderResults();renderSummary();if(valid.planOpen)renderPlan();transferStatus.textContent="Progression importée : "+selected.size+" notion(s)."+(outdatedTests.length?" Tests actualisés à refaire : "+outdatedTests.join(", ")+".":"")+(storageOK?"":" Télécharge une copie avant de quitter.")}catch(e){transferStatus.textContent="Import impossible : "+e.message+" La progression actuelle est conservée."}};

const teacher=el("section","",app);teacher.className="no-print teacher-tools";
const toggleTeacher=el("button","Mode enseignant — préparer un lien",teacher);
const teacherPanel=el("div","",teacher);teacherPanel.hidden=true;
toggleTeacher.setAttribute("aria-expanded","false");toggleTeacher.onclick=()=>{teacherPanel.hidden=!teacherPanel.hidden;toggleTeacher.setAttribute("aria-expanded",String(!teacherPanel.hidden))};
el("p","Sélectionne les notions dans le catalogue, puis donne un titre au parcours. Seuls le titre et les identifiants des notions sont partagés, jamais tes résultats.",teacherPanel);
const titleLabel=el("label","Titre du parcours",teacherPanel);const titleInput=el("input","",titleLabel);titleInput.type="text";titleInput.maxLength=120;titleInput.placeholder="Ex. Seconde — Réviser la poésie";titleInput.oninput=()=>{output.hidden=true;copy.hidden=true;teacherStatus.textContent=""};
const generate=el("button","Générer le lien à partager",teacherPanel);
const output=el("textarea","",teacherPanel);output.readOnly=true;output.rows=4;output.hidden=true;output.setAttribute("aria-label","Lien du parcours à partager");
const copy=el("button","Copier le lien pour Pronote",teacherPanel);copy.hidden=true;
const teacherStatus=el("p","",teacherPanel);teacherStatus.setAttribute("role","status");
generate.onclick=()=>{if(!selected.size){teacherStatus.textContent="Sélectionne au moins une notion.";return}const url=new URL(location.href);url.search="";url.hash="";url.searchParams.set("parcours",[...selected].join(","));url.searchParams.set("titre",titleInput.value.trim()||"Parcours de révision");output.value=url.href;output.hidden=false;copy.hidden=false;teacherStatus.textContent="Lien prêt. Il contient "+selected.size+" notion(s)."};
copy.onclick=async()=>{try{await navigator.clipboard.writeText(output.value);teacherStatus.textContent="Lien copié."}catch(e){output.focus();output.select();teacherStatus.textContent="Copie le lien sélectionné manuellement."}};
function receiveTeacherLink(){const params=new URLSearchParams(location.search);if(!params.has("parcours"))return false;const ids=[...new Set((params.get("parcours")||"").split(",").filter(Boolean))];if(!ids.length||ids.some(id=>!modules.some(m=>m.id===id))){teacherStatus.textContent="Ce lien de parcours est invalide ou incompatible.";teacherPanel.hidden=false;toggleTeacher.setAttribute("aria-expanded","true");return false}const title=(params.get("titre")||"Parcours de révision").slice(0,120);const same=ids.length===selected.size&&ids.every(id=>selected.has(id));if(!same&&selected.size&&!confirm("Ouvrir le parcours « "+title+" » ? Ta sélection changera, mais tes activités et résultats enregistrés seront conservés."))return false;selected.clear();for(const id of ids)selected.add(id);planTitle=title;try{const clean=new URL(location.href);clean.searchParams.delete("parcours");clean.searchParams.delete("titre");window.history.replaceState(null,"",clean.href)}catch(e){}return true}

trophyPanel=el("section","",app);trophyPanel.className="trophy-gallery no-print";trophyNotice=el("div","",trophyPanel);trophyNotice.setAttribute("role","status");trophyNotice.className="trophy-notice";const trophyBody=el("div","",trophyPanel);trophyBody.className="trophy-body";
function refreshTrophies(){if(!trophyPanel)return;const finished=m=> (m.tasks||[{id:"cours"},{id:"exercices"},{id:"synthese"}]).every(t=>completed.has(m.id+"|"+t.id))&&assessments.get(m.id)?.index>=5;const done=modules.filter(finished);const perfect=[...assessments.values()].some(a=>a.index>=5&&a.answers.length===5&&a.answers.every(x=>x.correct));const recovered=[...history.values()].some(h=>h.lastCorrect&&h.attempts>h.correct);const domain=(cat)=>{const ms=modules.filter(m=>m.category===cat&&m.levels?.includes("Seconde"));return ms.length>0&&ms.every(finished)};const defs=[["first","🚀","Décollage réussi","Terminer un parcours de notion",done.length>=1],["three","🥉","Sur la bonne voie","Terminer 3 parcours de notions",done.length>=3],["perfect","🎯","Dans le mille","Réussir un mini-test à 5/5",perfect],["ten","🥈","Explorateur","Terminer 10 parcours de notions",done.length>=10],["grammar","📚","As de la grammaire","Terminer toutes les notions de grammaire accessibles en seconde",domain("Grammaire")],["literary","🪶","Plume d’or","Terminer toutes les notions littéraires accessibles en seconde",domain("Notions littéraires")],["recover","💪","Belle remontée","Réussir une question après une erreur",recovered],["methods","🎓","Stratège du bac","Terminer toutes les méthodes accessibles en seconde",domain("Méthodes")],["mission","🏆","Mission accomplie","Terminer 20 parcours de notions",done.length>=20]];const fresh=defs.filter(x=>x[4]&&!earned.has(x[0]));for(const x of fresh)earned.add(x[0]);if(fresh.length)trophyNotice.textContent="Bravo ! Nouveau trophée : "+fresh.map(x=>x[2]).join(" · ");trophyBody.replaceChildren();el("h2","🏆 Mes trophées",trophyBody);el("p",defs.filter(x=>earned.has(x[0])).length+" / "+defs.length+" trophées débloqués · "+done.length+" parcours de notions terminés",trophyBody);const grid=el("div","",trophyBody);grid.className="trophy-grid";for(const [id,emoji,title,desc] of defs){const unlocked=earned.has(id);const card=el("article","",grid);card.className="trophy-card "+(unlocked?"unlocked":"locked");el("span",unlocked?emoji:"🔒",card).className="trophy-icon";el("strong",title,card);el("small",desc,card);el("small",unlocked?"Obtenu":"À débloquer",card).className="trophy-status";}}
const searchLabel=el("label","Rechercher une notion",app);const search=el("input","",searchLabel);search.type="search";search.placeholder="Ex. sonnet, négation…";
const levelLabel=el("label","Niveau scolaire",app);const levelSelect=el("select","",levelLabel);for(const name of ["Tous les niveaux","Seconde","Première générale","Première technologique"]){const option=el("option",name,levelSelect);option.value=name}levelSelect.onchange=()=>{level=levelSelect.value;renderResults()};el("p","Le filtre ne modifie pas les notions déjà sélectionnées.",app);
const nav=el("div","",app);nav.className="tabs domain-nav";const categories=["Toutes",...new Set(modules.map(m=>m.category))];
const results=el("div","",app);results.className="catalogue-results";const summary=el("section","",app);summary.className="selection";
const normalize=s=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
function renderSummary(){output.hidden=true;copy.hidden=true;teacherStatus.textContent="";planOpen=false;resume.disabled=!selected.size;save();summary.replaceChildren();el("h2","Ma sélection ("+selected.size+")",summary);if(!selected.size)el("p","Choisis au moins une notion.",summary);const chips=el("div","",summary);chips.className="tabs";for(const m of modules.filter(m=>selected.has(m.id))){const b=el("button",m.title+" ×",chips);b.setAttribute("aria-label","Retirer "+m.title);b.onclick=()=>{selected.delete(m.id);planTitle="";renderResults();renderSummary()}}const clear=el("button","Vider ma sélection",summary);clear.disabled=!selected.size;clear.onclick=()=>{selected.clear();planTitle="";renderResults();renderSummary()};const next=el("button","Créer mon parcours",summary);next.disabled=!selected.size;next.onclick=renderPlan;const old=document.getElementById("preview");if(old)old.remove()}


function shuffle(items){const a=[...items];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function eligibleQuestions(m){return m.questions.filter(q=>!q.requiresModule||selected.has(q.requiresModule));}
function priority(q){const h=history.get(q.id);return !h?1:!h.lastCorrect?0:2;}
function chooseQuestions(m){
 const pool=eligibleQuestions(m),rank=qs=>shuffle(qs).sort((a,b)=>priority(a)-priority(b));
 const contextual=rank(pool.filter(q=>q.requiresModule)),general=rank(pool.filter(q=>!q.requiresModule));
 const picked=[],topics=new Set();
 const take=(qs,limit,distinct)=>{let n=0;for(const q of qs){if(picked.length>=5||n>=limit)break;const topic=q.topic||q.id;if(picked.includes(q)||(distinct&&topics.has(topic)))continue;picked.push(q);topics.add(topic);n++;}};
 take(general,contextual.length?3:5,true);
 if(contextual.length)take(contextual,2,true);
 take(rank(pool),5,true);
 take(rank(pool),5,false);
 return shuffle(picked);
}
function testStatus(m){const a=assessments.get(m.id);if(!a||a.index<a.items.length)return null;const score=a.answers.filter(x=>x.correct).length;const ratio=score/a.items.length;return {score,total:a.items.length,kind:ratio>=.8?"good":ratio>=.6?"medium":"low",label:ratio>=.8?"Notion maîtrisée lors du test":ratio>=.6?"Notion à consolider":"Notion à retravailler",advice:ratio>=.8?"Entretiens tes acquis avec ta fiche de mémorisation.":ratio>=.6?"Revois les points sur lesquels tu t’es trompé, puis refais un mini-test.":"Tu as terminé le test, mais la notion n’est pas encore maîtrisée. Reprends le cours, fais les exercices et refais un mini-test."}}
function renderTestStatus(m,parent){const st=testStatus(m);if(!st)return;const box=el("div","",parent);box.className="test-status "+st.kind;el("strong",st.label+" — "+st.score+"/"+st.total,box);el("p",st.advice,box);}
function renderAssessment(m,article){
const existing=assessments.get(m.id);if(existing&&existing.items.some(q=>!eligibleQuestions(m).some(x=>x.id===q.id))){assessments.delete(m.id);save();}
const panel=el("section","",article);panel.className="assessment";el("h4","Vérifier mes connaissances",panel);
const content=el("div","",panel);
function show(){
content.replaceChildren();const state=assessments.get(m.id);
if(!state){el("p","5 questions adaptées à tes réponses précédentes : erreurs, questions inédites, puis réactivation. Réponds sans consulter le cours.",content);const start=el("button","Commencer le mini-test",content);start.onclick=begin;return}
if(state.index>=state.items.length){
const score=state.answers.filter(a=>a.correct).length;el("h4","Résultat : "+score+" / "+state.items.length,content);
renderTestStatus(m,content);
for(const a of state.answers.filter(a=>!a.correct)){el("p",a.prompt,content);el("p","À retenir : "+a.explanation,content)}
const resource=m.tasks?.find(t=>t.url);if(resource){const link=el("a","Revoir la ressource de révision",content);link.href=resource.url;link.target="_blank";link.rel="noopener noreferrer"}
const retry=el("button","Refaire un mini-test",content);retry.onclick=begin;return}
const q=state.items[state.index];const counter=el("p","Question "+(state.index+1)+" / "+state.items.length,content);counter.className="quiz-counter";const quizProgress=el("progress","",content);quizProgress.max=state.items.length;quizProgress.value=state.index;quizProgress.setAttribute("aria-label","Questions terminées");const field=el("fieldset","",content);field.className="quiz-options";const prompt=el("p",q.prompt,field);prompt.className="quiz-prompt";prompt.id="quiz-prompt-"+m.id;field.setAttribute("aria-labelledby",prompt.id);
let choice=null;const radios=[];for(const option of q.options){const label=el("label","",field);label.className="choice";const radio=el("input","",label);radio.type="radio";radio.name="quiz-"+m.id;radio.value=option;radios.push(radio);el("span",option,label);radio.onchange=()=>{choice=option;validate.disabled=false}}
const feedback=el("div","",content);feedback.setAttribute("role","status");const validate=el("button","Valider ma réponse",content);validate.disabled=true;
function reveal(a){feedback.className=a.correct?"quiz-feedback correct":"quiz-feedback retry";quizProgress.value=state.index+1;for(const radio of radios){radio.disabled=true;radio.checked=radio.value===a.choice}validate.remove();el("strong",a.correct?"Bravo, bonne réponse !":"À retenir : "+q.answer,feedback);el("p",q.explanation,feedback);const next=el("button",state.index===state.items.length-1?"Voir mon résultat":"Question suivante",content);next.onclick=()=>{state.index++;save();show();const plan=document.getElementById("preview");if(plan)renderDashboard(modules.filter(m=>selected.has(m.id)),plan)}}
validate.onclick=()=>{if(choice===null||state.answers[state.index])return;const a={id:q.id,prompt:q.prompt,choice,correct:choice===q.answer,explanation:q.explanation};state.answers.push(a);const h=history.get(q.id)||{attempts:0,correct:0};history.set(q.id,{attempts:h.attempts+1,correct:h.correct+Number(a.correct),lastCorrect:a.correct});save();const plan=document.getElementById("preview");if(plan)renderDashboard(modules.filter(m=>selected.has(m.id)),plan);reveal(a)};
if(state.answers[state.index])reveal(state.answers[state.index]);
}
function begin(){assessments.set(m.id,{index:0,items:chooseQuestions(m).map(q=>({...q,options:shuffle([q.answer,...q.distractors])})),answers:[]});save();show();const plan=document.getElementById("preview");if(plan)renderDashboard(modules.filter(m=>selected.has(m.id)),plan)}
show();
}


function renderMemorySheet(m,part){
const controls=el("div","",part);controls.className="no-print memory-controls";
const table=el("table","",part);table.className="memory-sheet";
const head=el("thead","",table),hr=el("tr","",head);for(const label of ["Question","Indice","Réponse"]){const th=el("th",label,hr);th.scope="col";}
const body=el("tbody","",table),toggles=[];
for(const [question,hint,answer] of m.memorySheet){const tr=el("tr","",body);el("td",question,tr);for(const [label,value] of [["Indice",hint],["Réponse",answer]]){const td=el("td","",tr);td.className=label==="Réponse"?"memory-answer":"memory-hint";const b=el("button","Afficher",td);b.className="no-print";b.setAttribute("aria-label","Afficher "+label.toLowerCase()+" : "+question);const span=el("div",value,td);span.className="memory-value concealed";const toggle=show=>{span.classList.toggle("concealed",!show);b.textContent=show?"Masquer":"Afficher";b.setAttribute("aria-expanded",String(show));};toggle(false);b.onclick=()=>toggle(span.classList.contains("concealed"));toggles.push({label,toggle});}}
for(const [label,mode] of [["Tout masquer",0],["Afficher les indices",1],["Tout afficher",2]]){const b=el("button",label,controls);b.onclick=()=>toggles.forEach(t=>t.toggle(mode===2||(mode===1&&t.label==="Indice")));}
for(const [label,mode] of [["Imprimer cette fiche",false],["Imprimer sans réponses",true]]){const b=el("button",label,controls);b.onclick=()=>{const report=part.closest("#revision-report");report.classList.toggle("memory-practice",mode);report.classList.add("memory-single");part.classList.add("memory-print-target");try{window.print()}finally{report.classList.remove("memory-single","memory-practice");part.classList.remove("memory-print-target")}};}
}
function renderReport(){
document.getElementById("revision-report")?.remove();
const report=el("section","",document.body);report.id="revision-report";
const reportBrand=el("p","",report);reportBrand.style.cssText="display:flex;align-items:center;gap:8px;font-weight:700;break-after:avoid";const reportLogo=el("img","",reportBrand);reportLogo.src="https://missionbacfrancais.fr/wp-content/uploads/2026/11/icone-192.png";reportLogo.alt="";reportLogo.width=32;reportLogo.height=32;reportLogo.style.cssText="width:32px;height:32px;object-fit:contain;flex-shrink:0";reportLogo.onerror=()=>reportLogo.remove();el("span","MISSION BAC FRANÇAIS",reportBrand);el("h1","Mes fiches de mémorisation personnalisées",report);if(planTitle)el("p",planTitle,report);el("p","Bilan du "+new Date().toLocaleDateString("fr-FR"),report);
const actions=el("div","",report);actions.className="no-print";const print=el("button","Imprimer / Enregistrer en PDF",actions);print.onclick=()=>window.print();const practice=el("button","Imprimer sans réponses",actions);practice.onclick=()=>{report.classList.add("memory-practice");try{window.print()}finally{report.classList.remove("memory-practice")}};const close=el("button","Fermer le bilan",actions);close.onclick=()=>{report.remove();document.getElementById("report-button")?.focus()};
const memoryIntro=el("div","",report);memoryIntro.style.cssText="display:flex;align-items:center;gap:12px;border:1px solid #aebdcb;border-radius:10px;padding:8px 12px;margin:12px 0;break-inside:avoid";
const mascot=el("img","",memoryIntro);mascot.src="https://missionbacfrancais.fr/wp-content/uploads/2026/11/mascotte-lire-200.png";mascot.alt="";mascot.width=76;mascot.style.cssText="width:76px;max-width:22%;height:auto;object-fit:contain;flex-shrink:0";mascot.onerror=()=>mascot.remove();
const memoryAdvice=el("div","",memoryIntro);el("strong","À toi de jouer !",memoryAdvice);
const memoryTip=el("p","Cache les colonnes Indice et Réponse. Réponds de mémoire, découvre l’indice si nécessaire, puis vérifie la réponse. Sur papier, utilise une feuille pour masquer les colonnes.",memoryAdvice);memoryTip.style.margin="4px 0 0";
for(const m of modules.filter(m=>selected.has(m.id))){
const part=el("article","",report);part.className="report-part";el("h2",m.title,part);renderTestStatus(m,part);
if(m.memorySheet?.length){renderMemorySheet(m,part);continue;}
el("h3","À retenir",part);el("p",m.summary||"Fiche de connaissances en préparation.",part);
for(const section of m.reportSections||[]){el("h3",section.title,part);const ul=el("ul","",part);for(const [heading,body] of section.items){const li=el("li","",ul);el("strong",heading+" : ",li);li.append(document.createTextNode(body));}}
if(m.example){el("h3","Exemple d’application",part);el("p",m.example,part);for(const stanza of m.examplePoem||[]){const p=el("p",stanza,part);p.style.whiteSpace="pre-line";}if(m.exampleAnalysis?.length){el("h4","Analyse technique",part);const ul=el("ul","",part);for(const [heading,body] of m.exampleAnalysis){const li=el("li","",ul);el("strong",heading+" : ",li);li.append(document.createTextNode(body));}}}
el("h3","Mon travail",part);const tasks=m.tasks||[{id:"cours",title:"Relire le cours"},{id:"exercices",title:"Faire les exercices"},{id:"synthese",title:"Reformuler les points essentiels"}];const count=tasks.filter(t=>completed.has(m.id+"|"+t.id)).length;el("p",count+" / "+tasks.length+" activités déclarées réalisées",part);
const list=el("ul","",part);for(const t of tasks)el("li",(completed.has(m.id+"|"+t.id)?"Réalisée — ":"À faire — ")+t.title,list);
el("h3","Mon évaluation",part);const state=assessments.get(m.id);
if(!state){el("p",m.questions?"Mini-test non commencé.":"Mini-test en préparation.",part)}
else{const n=state.answers.length;const score=state.answers.filter(a=>a.correct).length;el("p",n===5?"Résultat du dernier test : "+score+"/5":"Test en cours : "+n+"/5 réponses validées, dont "+score+" justes.",part);const errors=state.answers.filter(a=>!a.correct);if(errors.length){el("h3","Mes priorités de révision",part);const ul=el("ul","",part);for(const a of errors){const li=el("li","",ul);el("strong",a.prompt,li);el("p",a.explanation,li)}}else if(n===5){el("p","Aucune erreur dans ce test. Poursuis l’entraînement.",part)}}
const resources=tasks.filter(t=>t.url);if(resources.length){el("h3","Ressources utiles",part);const ul=el("ul","",part);for(const t of resources){const li=el("li","",ul);const a=el("a",t.title,li);a.href=t.url;a.target="_blank";a.rel="noopener noreferrer";const url=el("span"," — "+t.url,li);url.className="report-url"}}
}
el("p","La progression est déclarative ; le bilan détaillé présente le dernier mini-test. Les entraînements suivants tiennent compte de l’historique des réponses.",report);report.scrollIntoView({block:"start"});print.focus();
}

function renderDashboard(chosen,p){
p.querySelector(".knowledge-dashboard")?.remove();
const panel=document.createElement("section");panel.className="knowledge-dashboard dashboard-v2";p.insertBefore(panel,p.querySelector(".revision-step")||null);
const heading=el("div","",panel);heading.className="dashboard-heading";const copy=el("div","",heading);el("h3","Mon tableau de bord",copy);el("p","Chaque révision compte. Voici où tu en es et ce que tu peux faire ensuite.",copy);const mascot=el("img","",heading);mascot.src="https://missionbacfrancais.fr/wp-content/uploads/2026/11/mascotte-lire-200.png";mascot.alt="";mascot.width=90;mascot.height=90;mascot.onerror=()=>mascot.remove();
const stats=chosen.map(m=>{const pool=eligibleQuestions(m),seen=pool.filter(q=>history.has(q.id)),right=seen.filter(q=>history.get(q.id).lastCorrect).length;const tasks=m.tasks||[{id:"cours"},{id:"exercices"},{id:"synthese"}];const done=tasks.filter(t=>completed.has(m.id+"|"+t.id)).length;const test=testStatus(m);const kind=!seen.length?"new":test?.kind==="low"||right/seen.length<.6?"low":seen.length===pool.length&&right===seen.length?"good":"medium";return {m,seen:seen.length,right,errors:seen.length-right,total:pool.length,done,taskTotal:tasks.length,test,kind}});
const count=k=>stats.filter(x=>x.kind===k).length;const sum=k=>stats.reduce((n,x)=>n+x[k],0);
const cards=el("div","",panel);cards.className="dashboard-metrics";
for(const [kind,icon,label,value] of [["work","✓","Activités réalisées",sum("done")+"/"+sum("taskTotal")],["good","★","Notions maîtrisées",count("good")],["medium","↗","À consolider",count("medium")],["low","↻","À retravailler",count("low")],["new","◇","À découvrir",count("new")]]){const card=el("div","",cards);card.className="dashboard-metric "+kind;el("span",icon,card).className="metric-icon";el("strong",String(value),card);el("small",label,card);}
el("p","Une notion est considérée comme maîtrisée ici lorsque toutes ses questions disponibles ont été réussies au dernier essai. Un bon mini-test est un premier indicateur.",panel).className="dashboard-note";
const order={low:0,medium:1,new:2,good:3};const ranked=[...stats].sort((a,b)=>order[a.kind]-order[b.kind]||b.errors-a.errors);
const goTo=x=>{const target=document.getElementById("revision-"+x.m.id);target?.scrollIntoView({block:"start"});const button=target?.querySelector(".assessment button");button?.focus({preventScroll:true})};
const priority=el("div","",panel);priority.className="dashboard-priorities";el("h4","🎯 Mes prochaines missions",priority);
const pending=ranked.filter(x=>x.kind!=="good"||x.done<x.taskTotal);
if(!pending.length)el("p","Bravo ! Toutes les questions disponibles ont été réussies et tes activités sont terminées. Entretiens tes acquis avec les fiches de mémorisation.",priority);
for(const x of pending.slice(0,3)){const row=el("div","",priority);row.className="dashboard-priority";const info=el("div","",row);el("strong",x.m.title,info);el("p",x.kind==="low"?"Revois le cours et corrige tes erreurs.":x.kind==="new"?"Découvre le cours et fais ton premier mini-test.":x.errors?"Revois les erreurs, puis refais un mini-test.":x.kind==="medium"?"Poursuis les mini-tests pour consolider tes acquis.":"Termine les activités restantes.",info);const btn=el("button","Travailler",row);btn.onclick=()=>goTo(x);}
el("h4","Mes progrès par domaine",panel);
const domains=el("div","",panel);domains.className="dashboard-domains";
for(const category of new Set(stats.map(x=>x.m.category))){const group=stats.filter(x=>x.m.category===category);const card=el("div","",domains);card.className="dashboard-domain";el("strong",category,card);const n=group.filter(x=>x.kind==="good").length;el("p",n+" / "+group.length+" notions maîtrisées",card);const bar=el("progress","",card);bar.max=group.length;bar.value=n;bar.setAttribute("aria-label",category+" : notions maîtrisées");}
el("h4","Le détail de mes notions",panel);
const details=el("div","",panel);details.className="dashboard-details";
for(const x of ranked){const item=el("article","",details);item.className="knowledge-item "+x.kind;el("h4",x.m.title,item);const status=el("strong",({new:"À découvrir",low:"À retravailler",medium:"À consolider",good:"Toutes les questions réussies"})[x.kind],item);status.className="dashboard-status";el("p",x.done+"/"+x.taskTotal+" activités réalisées · "+x.right+"/"+x.total+" questions réussies au dernier essai",item);const bar=el("progress","",item);bar.max=x.total||1;bar.value=x.right;bar.setAttribute("aria-label",x.m.title+" : questions réussies");el("small",x.seen+"/"+x.total+" questions découvertes",item);renderTestStatus(x.m,item);const go=el("button",x.kind==="low"?"Retravailler cette notion":"Continuer cette notion",item);go.onclick=()=>goTo(x);}
}
function renderPlan(){
if(!selected.size)return;
planOpen=true;save();
const old=document.getElementById("preview");if(old)old.remove();
const p=el("section","",app);p.id="preview";el("h2",planTitle||"Mon parcours personnalisé",p);
const chosen=modules.filter(m=>selected.has(m.id));el("p",chosen.length+" notion(s) à travailler",p);
const progressText=el("p","",p);const progress=el("progress","",p);progress.setAttribute("aria-label","Progression des activités");
const tasks=chosen.flatMap(m=>(m.tasks||[{id:"cours",title:"Relire le cours"},{id:"exercices",title:"Faire les exercices"},{id:"synthese",title:"Reformuler les points essentiels"}]).map(t=>({...t,module:m.id})));
function update(){const count=tasks.filter(t=>completed.has(t.module+"|"+t.id)).length;progress.max=tasks.length||1;progress.value=count;progressText.textContent=count+" / "+tasks.length+" activités déclarées réalisées ("+Math.round(100*count/(tasks.length||1))+" %)";}
for(const [i,m] of chosen.entries()){
const article=el("article","",p);article.className="revision-step";article.id="revision-"+m.id;el("h3",(i+1)+". "+m.title,article);el("p",m.objective||"Objectif : revoir les connaissances essentielles de cette notion.",article);
if(m.status==="preview")el("p","Ressources en préparation : les activités ci-dessous sont une liste de travail provisoire.",article);
for(const t of tasks.filter(t=>t.module===m.id)){const label=el("label","",article);label.className="choice";const c=el("input","",label);c.type="checkbox";const key=m.id+"|"+t.id;c.checked=completed.has(key);el("span",t.title,label);c.onchange=()=>{if(c.checked)completed.add(key);else completed.delete(key);update();save();renderDashboard(chosen,p)};if(t.recall){const recall=el("section","",article);recall.className="assessment";el("p","Réponds avec tes propres mots, sans consulter le cours. Compare ensuite tes réponses avec la correction.",recall);for(const q of t.recall){const label=el("label",q.prompt,recall);const field=el("textarea","",label);field.rows=4;field.style.width="100%";field.placeholder="Écris ta réponse ici…";const details=el("details","",recall);el("summary","Afficher la correction",details);el("p",q.answer,details);}el("p","Tes réponses rédigées ne sont pas sauvegardées. Coche l’activité après avoir comparé tes réponses.",recall);}if(t.url){const url=new URL(t.url,location.href);if(url.protocol==="https:"||url.protocol==="http:"){const a=el("a","Accéder à la ressource",article);a.href=url.href;a.target="_blank";a.rel="noopener noreferrer"}}}
if(Array.isArray(m.questions)&&m.questions.length>=5)renderAssessment(m,article);else el("p","Évaluation des connaissances : à venir.",article);
}
const reportButton=el("button","Créer mes fiches de mémorisation imprimables",p);reportButton.id="report-button";reportButton.onclick=renderReport;
renderDashboard(chosen,p);update();el("p","La progression indique les activités cochées, pas la maîtrise des connaissances. Elle est sauvegardée automatiquement dans ce navigateur lorsque le stockage local est disponible.",p);const back=el("button","Modifier ma sélection",p);back.onclick=()=>search.focus();p.scrollIntoView({block:"start"});
}

function renderResults(){results.replaceChildren();const visible=modules.filter(m=>(level==="Tous les niveaux"||m.levels?.includes(level))&&(category==="Toutes"||m.category===category)&&normalize(m.title+" "+m.group).includes(normalize(query)));if(!visible.length)el("p","Aucune notion trouvée.",results);for(const group of new Set(visible.map(m=>m.category+" — "+m.group))){const field=el("fieldset","",results);el("legend",group,field);for(const m of visible.filter(m=>m.category+" — "+m.group===group)){const label=el("label","",field);label.className="choice";const c=el("input","",label);c.type="checkbox";c.checked=selected.has(m.id);el("span",m.title,label);if(m.levels)el("small"," — "+m.levels.join(" / "),label);c.onchange=()=>{if(c.checked)selected.add(m.id);else selected.delete(m.id);planTitle="";renderSummary()}}}}
function renderNav(){nav.replaceChildren();for(const name of categories){const b=el("button",name,nav);const symbols={"Toutes":"✦","Grammaire":"Aa","Notions littéraires":"✎","Histoire littéraire":"⌛","Méthodes":"✓","Œuvres":"▤"};const symbol=el("span",symbols[name]||"◇",b);symbol.className="domain-symbol";symbol.setAttribute("aria-hidden","true");b.prepend(symbol);b.setAttribute("aria-pressed",String(name===category));b.onclick=()=>{category=name;renderNav();renderResults()}}}
search.oninput=()=>{query=search.value;renderResults()};renderNav();renderResults();renderSummary();const incoming=receiveTeacherLink();if(incoming){renderResults();renderSummary();}if((incoming||restoredPlan)&&selected.size)renderPlan();
}catch(e){app.textContent="Impossible de charger le catalogue. Recharge la page.";console.error(e)}
})();