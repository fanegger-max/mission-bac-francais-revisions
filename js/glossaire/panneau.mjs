import { creerGlossaire } from "./acces.mjs";
const api = creerGlossaire({base:"https://raw.githubusercontent.com/fanegger-max/mission-bac-francais-ressources/66e0abf6acabefbf09381e6632f56fc8291528f9/glossaire/"});
export function installerGlossaire(parent) {
  if (!parent || parent.querySelector("[data-glossaire-commun]")) return;
  const lecture = /lecture-guidee-/.test(location.pathname);
  if(lecture) installerSelecteur(parent);
  const el=(tag,texte,p)=>{const n=document.createElement(tag);if(texte)n.textContent=texte;p.append(n);return n};
  const panel=el("details","",parent);panel.dataset.glossaireCommun="true";
  el("summary","Consulter le glossaire",panel);
  const label=el("label","Mot à rechercher",panel), input=el("input","",label);
  input.type="search";input.placeholder="Ex. : naturalisme";
  const bouton=el("button","Rechercher",panel);bouton.type="button";
  const resultats=el("div","",panel);resultats.setAttribute("aria-live","polite");
  let generation=0;
  async function chercher(){
    const token=++generation, q=input.value.trim();resultats.replaceChildren();
    if(!q)return;
    el("p","Recherche en cours…",resultats);
    try{
      const hits=await api.rechercher(q);
      if(token!==generation)return;
      resultats.replaceChildren();
      el("p",hits.length?hits.length+" résultat(s) — 20 premiers au maximum.":"Aucun mot trouvé.",resultats);
      for(const hit of hits.slice(0,20)){
        const d=el("details","",resultats);el("summary",hit.mot,d);
        const contenu=el("div","",d);let charge=false;
        d.ontoggle=async()=>{if(!d.open||charge)return;charge=true;
          contenu.textContent="Chargement…";
          const r=await api.aide(hit.id);contenu.replaceChildren();
          if(!r.fiche){el("p","Définition indisponible. Tu peux poursuivre ton travail.",contenu);charge=false;return}
          el("p",r.fiche.definition_simple,contenu);
          if(r.fiche.exemple_courant)el("p",r.fiche.exemple_courant,contenu);
        };
      }
    }catch{if(token===generation)resultats.textContent="Glossaire temporairement indisponible. Tu peux poursuivre ton travail."}
  }
  bouton.onclick=chercher;
  input.oninput=()=>{generation++;resultats.replaceChildren()};
  input.onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();chercher()}};
}

const aidesParOeuvre = {
 "la-versification-v2": {3:["langueur-01"],6:["demeure-01"],12:["egrener-01","auberge-01"],13:["astre-01","lactescent-01"],18:["declore-01","pourpre-01","vespree-01"],22:["schako-01"],24:["lierre-01"],26:["luire-01"]},
 "les-figures-de-style": {3:["rosee-01","vigueur-01"],4:["auberge-01"]},
"fontenelle-auteur":{"1":["accessible-01"],"3":["nuancer-01"]},
"fontenelle-connaissances":{"2":["mobiliser-01","astronomie-01"],"3":["divertir-01"]},
"fontenelle-construction":{"2":["decentrement-01"],"3":["rigueur-01","nuancer-01"]},
"fontenelle-demarche":{"3":["incertitude-01"]},
"fontenelle-dialogue":{"1":["dialogue-01"],"2":["transmission-01"]},
"fontenelle-gout-science":{"1":["mobiliser-01"],"3":["nuancer-01"]},
"fontenelle-imagination":{"1":["phenomene-01"],"2":["divertir-01"]},
"fontenelle-personnage-feminin":{"1":["interlocuteur-01"],"3":["accessible-01"]},
"fontenelle-plaisir":{"2":["se-substituer-01","seduction-01"],"3":["immensite-01"]},
"fontenelle-presentation":{"3":["marquise-01"]},

 "on-ne-badine-pas-avec-l-amour": {2:["couvent-01"],5:["denouement-01","reveler-01"],8:["reveler-01"]},
 "therese-raquin": {3:["durable-01"],6:["paralyse-01"],7:["anatomie-01","passion-01"],8:["denouement-01","reveler-01"]},
 "entretiens-sur-la-pluralite-des-mondes": {2:["interlocuteur-01","marquise-01","philosophe-01"],3:["astronomie-01"],7:["comparaison-01"]}
};
export function installerAideContextuelle(parent, questionId, onAide=()=>{}, niveau=lireNiveau()) {
 if(parent) inscriptions.set(parent,{questionId,onAide});
 const n=String(questionId).match(/^(.*)-(\d+)$/);
 const ids=n&&aidesParOeuvre[n[1]]?.[n[2]];
 if(niveau==="autonome"||!ids?.length||!parent||parent.querySelector("[data-aide-contextuelle]"))return;
 const d=document.createElement("details"), titre=document.createElement("summary"), contenu=document.createElement("div");
 d.dataset.aideContextuelle="true";titre.textContent="Comprendre les mots difficiles";d.append(titre,contenu);parent.append(d);
 contenu.setAttribute("aria-live","polite");let charge=false;
 d.ontoggle=async()=>{if(!d.open)return;if(charge)return;charge=true;contenu.textContent="Chargement…";
 const fiches=await Promise.all(ids.map(id=>api.aide(id)));if(!d.isConnected)return;contenu.replaceChildren();if(niveau==="guide"&&fiches.some(r=>r.fiche))onAide();
 for(const r of fiches){if(!r.fiche)continue;const mot=document.createElement("strong"),def=document.createElement("p");mot.textContent=r.fiche.mot;def.textContent=r.fiche.definition_simple;if(niveau==="intermediaire"){const detail=document.createElement("details"),summary=document.createElement("summary");summary.textContent=r.fiche.mot;detail.append(summary,def);let consultee=false;detail.ontoggle=()=>{if(detail.open&&!consultee){consultee=true;onAide()}};contenu.append(detail)}else contenu.append(mot,def)}
 if(fiches.some(r=>!r.fiche)){const p=document.createElement("p");p.textContent="Certaines définitions sont indisponibles. Tu peux poursuivre ton travail.";contenu.append(p);charge=false}
 };
}

export function installerAidesFontenelle() {
 const page=location.pathname.match(/lecture-guidee-(fontenelle-[a-z-]+)\.html$/);
 if(!page)return;
 document.querySelectorAll("#fields .question").forEach((card,i)=>installerAideContextuelle(card,page[1]+"-"+(i+1)));
}

const inscriptions=new Map();
const cleNiveau="mbf-niveau-lexical-v1";
let niveauCourant="guide";
try{const n=localStorage.getItem(cleNiveau);if(["guide","intermediaire","autonome"].includes(n))niveauCourant=n}catch{}
export function lireNiveau(){return niveauCourant}
function installerSelecteur(parent){
 const label=document.createElement("label"),select=document.createElement("select");
 label.textContent="Accompagnement lexical : ";
 for(const [v,t] of [["guide","Guidé"],["intermediaire","Intermédiaire"],["autonome","Autonome"]]){
 const o=document.createElement("option");o.value=v;o.textContent=t;select.append(o)}
 select.value=lireNiveau();label.append(select);parent.append(label);
 function appliquer(){
  const libre=parent.querySelector("[data-glossaire-commun]");
  if(libre){libre.hidden=niveauCourant==="autonome";if(libre.hidden)libre.open=false}
  for(const [card,info] of inscriptions){if(!card.isConnected){inscriptions.delete(card);continue}card.querySelector("[data-aide-contextuelle]")?.remove();installerAideContextuelle(card,info.questionId,info.onAide,niveauCourant)}
 }
 select.onchange=()=>{niveauCourant=select.value;try{localStorage.setItem(cleNiveau,niveauCourant)}catch{}appliquer()};
 installerAidesFontenelle();
 queueMicrotask(appliquer);
}
