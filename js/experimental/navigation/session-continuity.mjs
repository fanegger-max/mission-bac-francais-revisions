// Experimental session boundary. Central resources must come from the SOCLE integration result.
export function approvedSeries(integration){
 const result=[];
 for(const [moduleId,slots] of Object.entries(integration.groups||{}))
 for(const slot of slots)for(const s of slot.series||[])
 if(slot.active===true&&s.active===true&&s.reason==="approved"&&s.variantId&&s.rendererId)
 result.push({moduleId,modelId:slot.modelId,seriesId:s.id,variantId:s.variantId,rendererId:s.rendererId});
 return result;
}
// Prerequisite keys are explicit activity identifiers, not inferred competencies.
export function checkPrerequisites(keys,completed){
 return keys.every(k=>completed.has(k));
}
export function snapshotSession(plan,revision){
 if(typeof revision!=="string"||!revision)throw Error("Missing catalogue revision");
 return JSON.parse(JSON.stringify({version:1,revision,selectedIds:plan.selectedIds,planned:plan.planned,deferred:plan.deferred}));
}
export function reconcileSession(snapshot,currentResources,completed=new Set()){
 const current=new Map(currentResources.map(r=>[r.key,r]));
 return snapshot.planned.flatMap(group=>group.activities.map(activity=>{
 const now=current.get(activity.key);
 return {...activity,state:completed.has(activity.key)?"completed":!now?"unavailable":snapshot.revision&&activity.minutes!==now.minutes?"changed":"available"};
 }));
}
