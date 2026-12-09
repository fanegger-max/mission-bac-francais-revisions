// Experimental provenance gate; no central approval format is assumed.
// Only a trusted release manifest supplied by the deployment process can authorize a resource.
export function verifiedApprovals(records=[], trustedManifest=[]){
 return records.filter(r=>{
  if(!r || r.simulated===true || !r.sourcePath || !/^[a-f0-9]{40}$/.test(r.sourceBlob||'')) return false;
  const matches=trustedManifest.filter(t=>t.sourcePath===r.sourcePath && t.sourceBlob===r.sourceBlob && t.modelId===r.modelId && t.version===r.version && t.variantId===r.variantId && t.seriesId===r.seriesId && t.rendererId===r.rendererId && t.rendererVersion===r.rendererVersion && t.publication===true && t.pedagogical===true && t.referencesVerified===true);
  return matches.length===1 && r.publication===true && r.pedagogical===true && r.referencesVerified===true;
 });
}
