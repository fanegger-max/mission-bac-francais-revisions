import {pedagogicalIndicators} from "./pedagogical-indicators.mjs";
// Recommendations only; never mark an activity complete or infer durable mastery.
export function recommendRevision(modules,{history=new Map(),completed=new Set(),minutes=20,limit=3}={}){
 if(!Number.isFinite(minutes)||minutes<0||!Number.isInteger(limit)||limit<0)throw Error("Invalid recommendation budget");
 const candidates=[];
 for(const m of modules){
  const questions=m.questions??[], stats=pedagogicalIndicators({moduleId:m.id,tasks:m.tasks??[],questions,history,completed});
  if(!stats.questionTotal)continue;
  const errors=questions.filter(q=>history.get(q.id)?.lastCorrect===false);
  const unseen=questions.filter(q=>!history.has(q.id));
  const persistent=errors.filter(q=>{const h=history.get(q.id);return h.attempts-h.correct>=2;});
  const kind=errors.length?"corriger":unseen.length?"verifier":"entretenir";
  const duration=kind==="corriger"?10:5;
  if(duration>minutes)continue;
  candidates.push({moduleId:m.id,kind,minutes:duration,questionIds:[...new Set((errors.length?[...persistent,...errors]:unseen).map(q=>q.id))],priority:kind==="corriger"?3:kind==="verifier"?2:1,persistentCount:persistent.length,stats});
 }
 return candidates.sort((a,b)=>b.priority-a.priority||b.persistentCount-a.persistentCount||(a.stats.accuracy??1)-(b.stats.accuracy??1)).slice(0,limit);
}
