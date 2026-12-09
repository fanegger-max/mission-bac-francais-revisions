// Provisional settings, not a published administrator configuration.
export const defaults=Object.freeze({cours:5,video:6,exercices:10,synthese:8,test:5,bilan:5,other:5,recallSeconds:45});
export function durationSettings(overrides={}){
 for(const [k,v] of Object.entries(overrides))if(!Object.hasOwn(defaults,k)||!Number.isFinite(v)||v<1||v>(k==="recallSeconds"?600:180))throw Error("Invalid duration setting: "+k);
 return {...defaults,...overrides};
}
export function estimateDuration(t,type,settings){
 if(Number.isFinite(t.estimatedMinutes)&&t.estimatedMinutes>0)return {minutes:Math.ceil(t.estimatedMinutes),durationSource:"metadata"};
 if(type==="synthese"&&Array.isArray(t.recall)&&t.recall.length)return {minutes:Math.max(Math.ceil(settings.synthese),Math.ceil(t.recall.length*settings.recallSeconds/60)),durationSource:"recall-count"};
 return {minutes:Math.ceil(Object.hasOwn(settings,type)?settings[type]:settings.other),durationSource:"fallback"};
}
