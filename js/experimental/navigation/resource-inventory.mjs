// Experimental adapter for the actual catalogue, not a second resource index.
export function inventory(modules){
 const resources=[],diagnostics=[],seen=new Set();
 const defaults={cours:5,video:6,exercices:5,synthese:3,test:4};
 function add(m,t,type,id){
 const key=m.id+"|"+id;
 if(seen.has(key))throw Error("Duplicate resource: "+key);
 seen.add(key);
 const explicit=Number.isFinite(t.estimatedMinutes)&&t.estimatedMinutes>0;
 if(!explicit)diagnostics.push({key,code:"estimated_duration_missing"});
 resources.push({key,moduleId:m.id,id,type,title:t.title||id,minutes:explicit?Math.ceil(t.estimatedMinutes):defaults[type]||5,durationSource:explicit?"metadata":"fallback"});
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
