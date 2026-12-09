export function verifiedApprovals(records=[], trustedManifest=[]){
 const keys=['sourcePath','sourceBlob','modelId','version','variantId','seriesId','rendererId','rendererVersion'];
 const valid=r=>r && r.simulated!==true && keys.every(k=>r[k]!==undefined&&r[k]!==null&&r[k]!=='') && /^[a-f0-9]{40}$/.test(r.sourceBlob) && ['publication','pedagogical','referencesVerified'].every(k=>r[k]===true);
 return records.filter(r=>valid(r)&&trustedManifest.filter(t=>valid(t)&&keys.every(k=>t[k]===r[k])).length===1);
}
