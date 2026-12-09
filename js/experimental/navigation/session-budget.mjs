// Indicative time allocation, independent of mastery and persisted progress.
export function allocateSession(modules,{minutes=10,weakModules=new Set(),completed=new Set(),assessed=new Set()}={}){
 if(!Number.isInteger(minutes)||minutes<1||minutes>180)throw Error("Invalid minutes");
 const costs={cours:5,video:6,exercices:5,synthese:3,test:4};
 const ranked=modules.map((m,i)=>({m,i})).sort((a,b)=>Number(weakModules.has(b.m.id))-Number(weakModules.has(a.m.id))||a.i-b.i);
 let remaining=minutes;const planned=[],deferred=[];
 for(const {m} of ranked){
 const tasks=(m.tasks||[]).flatMap(t=>{
 const parts=(m.learningParts||[]).filter(p=>p.taskId===t.id);
 return parts.length?parts.map(p=>({id:"part-"+p.id,title:p.title,minutes:costs[t.id]||5})): [{id:t.id,title:t.title,minutes:costs[t.id]||5}];
 }).filter(t=>!completed.has(m.id+"|"+t.id));
 const test=m.questions?.length?{id:"test",title:"Mini-test",minutes:4}:null;
 const candidates=weakModules.has(m.id)?[...tasks.filter(t=>t.id==="exercices"||t.id.startsWith("part-")),...tasks.filter(t=>t.id!=="exercices"&&!t.id.startsWith("part-"))]:tasks;
 if(test&&!assessed.has(m.id))candidates.push(test);
 const today=[],later=[];
 for(const t of candidates){if(t.minutes<=remaining){today.push(t);remaining-=t.minutes;}else later.push(t);}
 if(today.length)planned.push({moduleId:m.id,activities:today});
 if(later.length)deferred.push({moduleId:m.id,activities:later});
 }
 return {minutes,estimatedUsed:minutes-remaining,remaining,planned,deferred,selectedIds:modules.map(m=>m.id)};
}
