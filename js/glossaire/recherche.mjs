export function normaliser(texte) { return String(texte).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/œ/g,"oe").replace(/['’\-]/g," ").replace(/\s+/g," ").trim(); }
export function rechercher(index, requete, { brouillons=false, categorie }={}) {
 const q=normaliser(requete); if(!q)return [];
 return index.entrees.filter(e=>(brouillons||e.statut==="valide")&&(!categorie||e.categories.includes(categorie))&&e.cles.some(c=>c.includes(q))).sort((a,b)=>Number(b.cles.includes(q))-Number(a.cles.includes(q))||a.mot.localeCompare(b.mot,"fr"));
}
export function localiser(index,id,{brouillons=false}={}) {return index.entrees.find(e=>e.id===id&&(brouillons||e.statut==="valide"))??null;}
