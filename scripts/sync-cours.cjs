const fs = require('node:fs');
(async () => {
  const catalogue = require('../data/catalogue.json');
  fs.mkdirSync('data/lectures-oeuvres', { recursive: true });
  for (const id of ['louise-labe', 'on-ne-badine-pas-avec-l-amour', 'pour-un-oui-pour-un-non', 'therese-raquin']) {
    const module = catalogue.modules.find(m => m.id === id), url = module.tasks.find(t => t.id === 'cours').url;
    const response = await fetch(url);
    if (!response.ok) throw Error(id + ': ' + response.status);
    const source = await response.text(), main = source.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i);
    if (!main) throw Error('Contenu principal absent : ' + id);
    let html = main[1].replace(/<(script|style|iframe|form|nav|footer)\b[^>]*>[\s\S]*?<\/\1>/gi, '');
    const allowed = new Set('h1 h2 h3 h4 h5 p div section article details summary ul ol li table thead tbody tr th td blockquote strong em b i a img br hr span figure figcaption'.split(' '));
    html = html.replace(/<\/?([a-z][a-z0-9-]*)\b[^>]*>/gi, (tag, name) => {
      if (!allowed.has(name.toLowerCase())) return '';
      if (tag.startsWith('</')) return '</' + name + '>';
      const attributes = [...tag.matchAll(/\s(id|href|src|alt|colspan|rowspan)\s*=\s*(["'])(.*?)\2/gi)].map(([, key, , value]) => {
        if (['href', 'src'].includes(key.toLowerCase())) {
          try { const target = new URL(value, url); if (!['http:', 'https:'].includes(target.protocol)) return ''; value = target.href; } catch { return ''; }
        }
        return ' ' + key + '="' + value.replace(/"/g, '&quot;') + '"';
      }).join('');
      return '<' + name + attributes + '>';
    });
    fs.writeFileSync('data/lectures-oeuvres/' + id + '.json', JSON.stringify({ title: module.title, sourceUrl: url, html }));
    console.log(id + ': cours récupéré');
  }
})().catch(error => { console.error(error.message); process.exitCode = 1; });
