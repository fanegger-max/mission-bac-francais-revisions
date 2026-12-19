// Build-time adapter. The caller must supply independently trusted approval records
// and a reader pinned to an immutable central commit, verifying actual Git blob bytes.
export async function buildTrainingSnapshot({revision,entries,readVerified,approvedRecords=[]}){
 if(!/^[a-f0-9]{40}$/.test(revision)||!Array.isArray(entries)||typeof readVerified!=="function")throw Error("Invalid release inputs");
 const snapshot={revision,bindings:[],models:[],variants:[],approvals:[],trustedManifest:[]},diagnostics=[];
 const unique=(list,key)=>list.filter(x=>list.filter(y=>y[key]===x[key]).length===1);
 for(const e of unique(entries,"modelId")){
  try{
   if(!e.modelId||!e.moduleId||e.stageId!=="exercices"||!Array.isArray(e.variants))throw Error("Invalid binding");
   const model=await readVerified(e.modelPath,e.modelBlob,revision);
   if(model.id!==e.modelId||!Array.isArray(model.series))throw Error("Invalid model");
   const accepted=[];
   for(const v of unique(e.variants,"variantId")){
    const a=approvedRecords.filter(a=>a.modelId===model.id&&a.version===model.version&&a.variantId===v.variantId&&a.sourcePath===v.path&&a.sourceBlob===v.blob&&a.publication===true&&a.pedagogical===true&&a.referencesVerified===true&&a.simulated!==true);
    if(a.length!==1){diagnostics.push({variantId:v.variantId,reason:"missing-approval"});continue;}
    const data=await readVerified(v.path,v.blob,revision);
    if(data.id!==v.variantId||data.modele_id!==model.id||data.modele_version!==model.version||data.support!=="moteur_autonome"||data.serie_id!==a[0].seriesId)throw Error("Variant mismatch");
    accepted.push({data:{...data,sourcePath:v.path,sourceBlob:v.blob},approval:a[0]});
   }
   if(accepted.length){snapshot.bindings.push({modelId:e.modelId,moduleId:e.moduleId,stageId:e.stageId});snapshot.models.push(model);for(const v of accepted){snapshot.variants.push(v.data);snapshot.approvals.push(v.approval);snapshot.trustedManifest.push({...v.approval});}}
  }catch(err){diagnostics.push({modelId:e.modelId,reason:String(err.message)});}
 }
 return {snapshot,diagnostics};
}
