// Read-only indicators: observed answers are not proof of durable mastery.
export function pedagogicalIndicators({moduleId,tasks=[],questions=[],completed=new Set(),history=new Map()}){
 const ids=[...new Set(questions.map(q=>q.id).filter(id=>typeof id==="string"&&id))];
 const taskIds=[...new Set(tasks.map(t=>t.id))];
 const observed=ids.map(id=>history.get(id)).filter(h=>h&&Number.isInteger(h.attempts)&&h.attempts>0&&Number.isInteger(h.correct)&&h.correct>=0&&h.correct<=h.attempts&&typeof h.lastCorrect==="boolean");
 const right=observed.filter(h=>h.lastCorrect).length, done=taskIds.filter(id=>completed.has(moduleId+"|"+id)).length;
 const coverage=ids.length?observed.length/ids.length:null, accuracy=observed.length?right/observed.length:null;
 const status=accuracy===null?"non-evalue":accuracy<.6?"a-retravailler":coverage===1&&accuracy>=.8?"reussite-observee":"a-consolider";
 return {done,taskTotal:taskIds.length,observed:observed.length,questionTotal:ids.length,right,coverage,accuracy,status,durableMastery:null};
}
