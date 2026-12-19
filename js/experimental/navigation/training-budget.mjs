import {durationSettings,estimateDuration} from "./duration-policy.mjs";
// Complementary series are alternatives, not mandatory additions to the existing pathway.
export function trainingOptions(prepared,snapshot,overrides={}){
 const settings=durationSettings(overrides), result=[];
 for(const [moduleId,groups] of Object.entries(prepared?.integrated?.groups??{})){
  for(const g of groups)for(const s of g.series??[]){
   if(!g.active||!s.active)continue;
   const v=snapshot?.variants?.find(v=>v.id===s.variantId&&v.modele_id===g.modelId&&v.serie_id===s.id);
   if(!v||!Array.isArray(v.questions)||!v.questions.length)continue;
   result.push({key:JSON.stringify([moduleId,g.modelId,s.id,v.id]),moduleId,modelId:g.modelId,seriesId:s.id,variantId:v.id,questionCount:v.questions.length,...estimateDuration(v,"exercices",settings)});
  }
 }
 return result;
}
export function chooseTraining(options,{moduleId,minutes,weakModels=new Set(),completed=new Set()}){
 if(!Number.isFinite(minutes)||minutes<0)throw Error("Invalid budget");
 return options.filter(o=>o.moduleId===moduleId&&o.minutes<=minutes&&!completed.has(o.key)).sort((a,b)=>Number(weakModels.has(b.modelId))-Number(weakModels.has(a.modelId))||a.minutes-b.minutes)[0]??null;
}
