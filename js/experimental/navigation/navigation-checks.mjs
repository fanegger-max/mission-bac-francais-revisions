import {inventory} from "./resource-inventory.mjs";
import {allocateSession} from "./session-budget.mjs";
import {initialConfig,saveDraft,publishDraft,publishedSettings} from "./duration-config.mjs";
import {snapshotSession,reconcileSession,approvedSeries} from "./session-continuity.mjs";
export function runChecks(modules){
 let n=0;const check=(x,label)=>{if(!x)throw Error(label);n++};
 const base=inventory(modules);const total=base.resources.length;
 for(const minutes of [5,10,20,30,60,180]){const r=allocateSession(modules,{minutes});check(r.estimatedUsed<=minutes&&r.planned.concat(r.deferred).flatMap(g=>g.activities).length===total,"budget "+minutes)}
 const m=[{id:"fixture",tasks:[{id:"synthese",recall:Array(12).fill({})},{id:"exercices"}],questions:[{}]}];
 const a=initialConfig(),b=saveDraft(a,{synthese:20},0),c=publishDraft(b,1);
 check(allocateSession(m,{minutes:15,durationOverrides:publishedSettings(b)}).estimatedUsed===9,"draft isolated");
 check(allocateSession(m,{minutes:15,durationOverrides:publishedSettings(c)}).estimatedUsed===0,"published applied");
 const r=allocateSession(m,{minutes:30});const snap=snapshotSession(r,"fixture-v1");
 m[0].tasks.push({id:"new",estimatedMinutes:2});
 check(inventory(m).resources.length===4,"addition");
 check(reconcileSession(snap,inventory(m).resources).length===r.planned.flatMap(g=>g.activities).length,"snapshot");
 m[0].tasks.pop();check(inventory(m).resources.length===3,"removal");
 check(allocateSession(m,{minutes:30,completed:new Set(["fixture|synthese"])}).planned.flatMap(g=>g.activities).every(x=>x.id!=="synthese"),"progress");
 check(approvedSeries({groups:{fixture:[{active:true,series:[{active:false,reason:"draft"}]}]}}).length===0,"draft resource");
 return {checks:n,modules:modules.length,resources:total};
}
