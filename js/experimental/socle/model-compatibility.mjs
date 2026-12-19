// Compatibility adapter, not a publication manifest or a second catalogue.
const aliases=Object.freeze({
 "MOD-GRAM-001":"phrase-complexe-04",
 "MOD-GRAM-002":"types-phrase",
 "MOD-GRAM-003":"formes-phrase",
 "MOD-GRAM-004":"propositions",
 "MOD-GRAM-005":"liaisons",
 "MOD-GRAM-006":"delimitation-subordonnees"
});
export function resolveModelSlot(modelId,slots){
 const legacy=aliases[modelId]??modelId;
 const matches=slots.filter(s=>s.modelId===legacy);
 return matches.length===1?{...matches[0],modelId,legacyModelId:legacy}:null;
}
export function inspectModel(model,slots){
 const slot=resolveModelSlot(model?.id,slots);
 if(!slot)return {slot:null,ready:false,reason:"unmapped-model"};
 const series=Array.isArray(model.series)?model.series:[];
 const ready=series.length>0&&series.every(s=>Array.isArray(s.questions)&&s.questions.length>0&&s.questions.every(q=>typeof q.id==="string"&&q.id.length>0));
 return {slot,title:model.titre??model.id,series:series.map(s=>({id:s.id,count:Array.isArray(s.questions)?s.questions.length:Number.isInteger(s.questions)?s.questions:null})),ready:false,reason:ready?"requires-existing-approval-pipeline":"descriptive-model-not-executable"};
}
