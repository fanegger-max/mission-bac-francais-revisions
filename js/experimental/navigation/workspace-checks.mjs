// Static smoke checks; not a substitute for browser interaction tests.
export function checkWorkspace(source, html) {
  new Function(source);
  const checks = {
    location: source.includes('locationLabel.setAttribute("aria-live", "polite")'),
    previous: source.includes('entry.stages[index-1]'),
    concentration: source.includes('root.classList.toggle("workspace-concentration")') && html.includes('.workspace-concentration .plan-sidebar'),
    resourceAid: source.includes('workspace-resource-aid'),
    glossary: source.includes('installerAideContextuelle'),
    vocabulary: ['rimbaud','musset','fontenelle'].every(x=>source.includes('vocabulaire-'+x+'.html')),
    multipart: source.includes('module.learningParts.map(part =>'),
    differentiated: source.includes('renderDifferentiated(module, body'),
    recall: source.includes('function addRecall'),
    resume: source.includes('position.stages?.[module.id]'),
    scriptVersion: /parcours-workspace\.js\?v=nav(?:05|06)[a-z]/.test(html),
    styles: ['b','c','d','e','f'].every(x=>html.includes('id="nav-05'+x+'"'))
  };
  const failed=Object.keys(checks).filter(k=>!checks[k]);
  if(failed.length) throw Error(failed.join(', '));
  return {syntax:true,...checks};
}
