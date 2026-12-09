import {integrate} from "./integration.mjs";
// Input is a release snapshot supplied by a trusted deployment process, not fetched from arbitrary URLs.
export function releaseSlots(catalogue,bindings){
 const modules=new Map(catalogue.modules.map(m=>[m.id,m]));
 const counts=new Map();
 for(const b of bindings)if(b?.modelId)counts.set(b.modelId,(counts.get(b.modelId)||0)+1);
 return bindings.filter(b=>b&&typeof b.modelId==="string"&&counts.get(b.modelId)===1&&b.stageId==="exercices"&&modules.get(b.moduleId)?.tasks?.some(t=>t.id==="exercices")).map(b=>({modelId:b.modelId,moduleId:b.moduleId,stageId:b.stageId,active:false}));
}
export function prepareTrainingRelease(catalogue,snapshot,registry=new Map()){
 const empty={integrated:{groups:{},diagnostics:[]},registry:new Map(),revision:null};
 if(!snapshot||typeof snapshot.revision!=="string"||!["bindings","models","variants","approvals","trustedManifest"].every(k=>Array.isArray(snapshot[k])))return empty;
 const renderers=new Map(), mounts=new Map();
 for(const [id,r] of registry)if(typeof r?.mount==="function"&&typeof r.version==="string"&&r.version){renderers.set(id,r.version);mounts.set(id,r.mount);}
 const slots=releaseSlots(catalogue,snapshot.bindings);
 const integrated=integrate(catalogue,{models:snapshot.models,variants:snapshot.variants,approvals:snapshot.approvals,trustedManifest:snapshot.trustedManifest,renderers,slots});
 return {integrated,registry:mounts,revision:snapshot.revision};
}
