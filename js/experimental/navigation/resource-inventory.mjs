import { durationSettings, estimateDuration } from "./duration-policy.mjs";
// Experimental adapter for the actual catalogue, not a second resource index.
export function inventory(modules,overrides={}){
 const resources=[],diagnostics=[],seen=new Set();
 const settings=durationSettings(overrides);
 function add(m,t,type,id){
 const key=m.id+"|"+id;
 if(seen.has(key))throw Error("Duplicate resource: "+key);
 seen.add(key);
 const estimate=estimateDuration(t,type,settings);
 if(estimate.durationSource==="fallback")diagnostics.push({key,code:"estimated_duration_missing"});
 resources.push({key,moduleId:m.id,id,type,title:t.title||id,...estimate});
 }
 for(const m of modules){
 if(!m.id)throw Error("Missing module id");
 for(const t of m.tasks||[]){
 const parts=(m.learningParts||[]).filter(p=>p.taskId===t.id);
 if(parts.length)for(const p of parts)add(m,p,t.id,"part-"+p.id);
 else add(m,t,t.id,t.id);
 }
 if(m.questions?.length)add(m,{title:"Mini-test"},"test","test");
 }
 return {resources,diagnostics};
}
