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
 const make=(tag,label,parent)=>{const e=doc.createElement(tag);e.textContent=label;parent.append(e);return e;};
 const button=(label,parent,action)=>{const b=make("button",label,parent);b.type="button";b.addEventListener("click",action);return b;};
 const names={"MOD-GRAM-001":"Identifier la nature des subordonnées","MOD-GRAM-002":"Types de phrase","MOD-GRAM-003":"Formes de phrase","MOD-GRAM-004":"Identifier les propositions","MOD-GRAM-005":"Identifier les liaisons","MOD-GRAM-006":"Délimiter les subordonnées"};
 make("h3","Entraînements complémentaires",section);
 const menu=make("div","",section), choices=make("div","",section), work=make("div","",section);
 const panels=new Map();
 function showMenu(){menu.hidden=false;choices.hidden=true;work.hidden=true;}
 function showGroup(g){menu.hidden=true;choices.hidden=false;work.hidden=true;choices.replaceChildren();button("Retour aux compétences",choices,showMenu);make("h4",names[g.modelId]||g.modelId,choices);
 for(const series of g.series){const b=button("Série "+series.id,choices,()=>open(g,series));const colors={bleue:["#dce8f2","#294a65",1],verte:["#dfebdd","#345a40",2],violette:["#e8e0f2","#594475",3]};const c=colors[series.id];if(c){b.style.background=c[0];b.style.color=c[1];b.textContent+=" · "+"★".repeat(c[2]);}b.style.cssText+=";display:block;width:100%;margin:8px 0;padding:12px;border-radius:12px;border:1px solid currentColor;";}}
 function open(g,series){menu.hidden=true;choices.hidden=true;work.hidden=false;for(const p of panels.values())p.hidden=true;const key=JSON.stringify([g.modelId,series.id,series.variantId]);let panel=panels.get(key);if(!panel){panel=make("div","",work);button("Retour aux séries",panel,()=>showGroup(g));button("Retour aux compétences",panel,showMenu);const target=make("div","",panel);try{registry.get(series.rendererId)(target,series.variantId);}catch{target.replaceChildren();target.textContent="Cette série est momentanément indisponible.";}panels.set(key,panel);}panel.hidden=false;}
 for(const g of groups)button((names[g.modelId]||g.modelId)+" — "+g.series.length+" séries",menu,()=>showGroup(g));
 showMenu();host.append(section);return section;
}
