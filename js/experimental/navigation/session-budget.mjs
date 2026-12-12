import { inventory } from "./resource-inventory.mjs";
// Experimental allocation; no writes to progress or catalogue.
export function allocateSession(modules,{minutes=10,weakModules=new Set(),completed=new Set(),assessed=new Set(),durationOverrides={}}={}){
 if(!Number.isInteger(minutes)||minutes<1||minutes>180)throw Error("Invalid minutes");
 const {resources,diagnostics}=inventory(modules,durationOverrides);
 const ranked=modules.map((m,i)=>({m,i})).sort((a,b)=>Number(weakModules.has(b.m.id))-Number(weakModules.has(a.m.id))||a.i-b.i);
 let remaining=minutes;const planned=[],deferred=[];
 for(const {m} of ranked){
 const candidates=resources.filter(t=>t.moduleId===m.id&&(t.type==="test"?!assessed.has(m.id):!completed.has(t.key)));
 const today=[],later=[];
 // Preserve catalogue order; do not jump over a pending activity within a module.
 let blocked=false;
 for(const t of candidates){if(!blocked&&t.minutes<=remaining){today.push(t);remaining-=t.minutes;}else{blocked=true;later.push(t);}}
 if(today.length)planned.push({moduleId:m.id,activities:today});
 if(later.length)deferred.push({moduleId:m.id,activities:later});
 }
 return {minutes,estimatedUsed:minutes-remaining,remaining,planned,deferred,selectedIds:modules.map(m=>m.id),diagnostics};
}
