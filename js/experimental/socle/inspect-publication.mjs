import {createVerifiedReader} from "./verified-reader.mjs";
import {buildTrainingSnapshot} from "./build-training-snapshot.mjs";
import {prepareTrainingRelease} from "./training-release.mjs";
// Explicit build step; no writes to the live catalogue. Inputs must come from a trusted release operator.
export async function inspectPublication({repoDir,revision,entries,approvedRecords,catalogue,registry}){
 const {snapshot,diagnostics}=await buildTrainingSnapshot({revision,entries,approvedRecords,readVerified:createVerifiedReader(repoDir)});
 const prepared=prepareTrainingRelease(catalogue,snapshot,registry);
 const active=Object.values(prepared.integrated.groups).flat().flatMap(g=>g.series.filter(s=>s.active).map(s=>({modelId:g.modelId,seriesId:s.id,variantId:s.variantId})));
 return {snapshot,active,diagnostics:[...diagnostics,...prepared.integrated.diagnostics],publishable:false};
}
