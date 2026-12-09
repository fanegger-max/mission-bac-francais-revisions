// Local fail-closed prototype. Approval records are adapter inputs, not a new central contract.
export function availability({slot,model,variant,approval,renderers=new Map()}={}) {
 const reject=reason=>({active:false,reason});
 if(!slot || !model || !variant) return reject('missing-reference');
 if(model.id!==slot.modelId || variant.modele_id!==model.id || variant.modele_version!==model.version) return reject('model-mismatch');
 if(variant.support!=='moteur_autonome') return reject('wrong-support');
 const series=model.series?.find(s=>s.id===variant.serie_id);
 if(!series || !Array.isArray(series.questions) || !Array.isArray(variant.questions) || !series.questions.length) return reject('missing-series');
 const expected=series.questions.map(q=>q.id), actual=variant.questions.map(q=>q.question_id);
 if(new Set(expected).size!==expected.length || new Set(actual).size!==actual.length || expected.length!==actual.length || !expected.every(id=>actual.includes(id))) return reject('question-mismatch');
 if(!approval || approval.modelId!==model.id || approval.version!==model.version || approval.variantId!==variant.id || approval.seriesId!==series.id || approval.pedagogical!==true || approval.publication!==true || approval.referencesVerified!==true) return reject('not-approved');
 if(/brouillon|provisoire|partiel|non_deployable|bloqu/i.test(String(model.statut)+' '+String(variant.statut))) return reject('draft');
 if(!approval.rendererId || renderers.get(approval.rendererId)!==approval.rendererVersion || !approval.rendererVersion) return reject('unsupported-renderer');
 return {active:true,reason:'approved'};
}
