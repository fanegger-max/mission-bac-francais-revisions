import { creerGlossaire } from "./acces.mjs";
const api = creerGlossaire({base:"https://raw.githubusercontent.com/fanegger-max/mission-bac-francais-ressources/714fa05c63a72fa0a5f01d8ac959aac84318f47f/glossaire/"});
export function installerGlossaire(parent) {
  if (!parent || parent.querySelector("[data-glossaire-commun]")) return;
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
