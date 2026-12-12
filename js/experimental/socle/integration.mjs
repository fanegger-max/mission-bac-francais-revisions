import {verifiedApprovals} from './provenance.mjs';
import {planSlots} from './socle-slots.mjs';
import {availability} from './availability.mjs';
export function integrate(catalogue,{models=[],variants=[],approvals=[],trustedManifest=[],renderers=new Map(),preview=false,slots:providedSlots=null}={}){
 approvals=verifiedApprovals(approvals,trustedManifest);
 const slots=providedSlots??planSlots(catalogue), diagnostics=[], groups=new Map();
 for(const slot of slots){
  const candidates=models.filter(m=>m.id===slot.modelId);
  const model=candidates.length===1?candidates[0]:null;
  const series=[];
  for(const s of model?.series??[]){
   const vs=variants.filter(v=>v.modele_id===slot.modelId&&v.serie_id===s.id&&v.support==='moteur_autonome');
   const v=vs.length===1?vs[0]:null;
   const as=approvals.filter(a=>a.variantId===v?.id&&a.modelId===model.id&&a.seriesId===s.id&&a.sourceBlob===v?.sourceBlob&&a.sourcePath===v?.sourcePath);
   const result=availability({slot,model,variant:v,approval:as.length===1?as[0]:null,renderers});
   diagnostics.push({modelId:slot.modelId,seriesId:s.id,...result});
   if(result.active||preview)series.push({id:s.id,...result,rendererId:result.active?as[0].rendererId:null,variantId:result.active?v.id:null});
  }
  if(!model)diagnostics.push({modelId:slot.modelId,active:false,reason:'missing-or-ambiguous-model'});
  if(series.length||preview){if(!groups.has(slot.moduleId))groups.set(slot.moduleId,[]);groups.get(slot.moduleId).push({...slot,active:series.some(s=>s.active),series});}
 }
 return {groups:Object.fromEntries(groups),diagnostics};
}
