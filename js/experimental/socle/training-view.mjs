// Adapter for the training UI; consumes the existing SOCLE integration output.
export function trainingGroups(moduleId, integrated, registry=new Map()){
 const groups=integrated?.groups?.[moduleId];
 if(!Array.isArray(groups))return [];
 return groups.filter(g=>g.active===true&&g.stageId==="exercices").map(g=>({
 modelId:g.modelId,
 series:(g.series||[]).filter(s=>s.active===true&&typeof s.variantId==="string"&&typeof registry.get(s.rendererId)==="function").map(s=>({id:s.id,variantId:s.variantId,rendererId:s.rendererId}))
 })).filter(g=>g.series.length);
}
export function mountTrainingGroups(host,moduleId,integrated,registry=new Map()){
 const groups=trainingGroups(moduleId,integrated,registry);
 if(!groups.length)return null;
 const doc=host.ownerDocument, section=doc.createElement("section");
 section.className="socle-training-groups";
 const title=doc.createElement("h3");title.textContent="Entraînements complémentaires";section.append(title);
 for(const group of groups){
 const details=doc.createElement("details"), summary=doc.createElement("summary");
 summary.textContent=group.modelId;details.append(summary);
 for(const series of group.series){
 const button=doc.createElement("button");button.type="button";button.textContent="Série "+series.id;
 const panel=doc.createElement("div");panel.hidden=true;
 button.addEventListener("click",()=>{if(!panel.hidden){panel.hidden=true;return;}if(!panel.dataset.mounted){try{registry.get(series.rendererId)(panel,series.variantId);panel.dataset.mounted="true";}catch{panel.replaceChildren();panel.textContent="Cette série est momentanément indisponible.";}}panel.hidden=false;});
 details.append(button,panel);
 }
 section.append(details);
 }
 host.append(section);return section;
}
