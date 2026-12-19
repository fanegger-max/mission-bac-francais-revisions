// Local adapter prototype. Not loaded by the active engine.
const routes = Object.freeze({
  'types-phrase':'les-types-et-formes-de-phrase',
  'formes-phrase':'les-types-et-formes-de-phrase',
  'propositions':'la-phrase-complexe',
  'liaisons':'la-phrase-complexe',
  'delimitation-subordonnees':'la-phrase-complexe',
  'phrase-complexe-04':'la-phrase-complexe'
});
export function planSlots(catalogue) {
  const modules = new Map(catalogue.modules.map(m=>[m.id,m]));
  return Object.entries(routes).map(([modelId,moduleId])=>{
    const module=modules.get(moduleId);
    if (!module?.tasks?.some(t=>t.id==='exercices')) throw new Error('Missing practice slot: '+moduleId);
    return {modelId,moduleId,stageId:'exercices',active:false};
  });
}
