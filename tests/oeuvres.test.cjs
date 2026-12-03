const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const catalogue = require('../data/catalogue.json');
const source = name => fs.readFileSync(path.join(__dirname, '../js', name), 'utf8');
class Element {
  constructor(tag) { this.tag = tag; this.children = []; this.text = ''; this.style = {}; this.className = ''; }
  append(node) { this.children.push(node); }
  replaceChildren(...nodes) { this.text = ''; this.children = nodes; }
  set textContent(value) { this.text = String(value); this.children = []; }
  get textContent() { return this.text + this.children.map(node => node.textContent).join(' '); }
  setAttribute(name, value) { this[name] = value; }
  querySelectorAll(tag) { return all(this, node => node.tag === tag); }
  get classList() { return { contains: name => this.className.split(' ').includes(name), toggle: (name, value) => { const classes = new Set(this.className.split(' ')); if (value) classes.add(name); else classes.delete(name); this.className = [...classes].join(' '); } }; }
}
const all = (node, filter) => [node, ...node.children.flatMap(child => all(child, () => true))].filter(filter);
function press(root, match) { const result = all(root, node => node.tag === 'button' && (typeof match === 'string' ? node.textContent === match : match.test(node.textContent)))[0]; assert.ok(result, String(match)); assert.ok(!result.disabled); result.onclick(); }
async function open(id, initial) {
  const elements = Object.fromEntries(['app', 'print', 'work-title', 'work-author'].map(id => [id, new Element('section')]));
  const storage = new Map(initial || []);
  const context = { window: {}, document: { getElementById: id => elements[id], createElement: tag => new Element(tag), createTextNode: text => { const node = new Element('#text'); node.textContent = text; return node; } }, localStorage: { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value) }, location: { search: '?oeuvre=' + id }, URLSearchParams, fetch: async () => ({ ok: true, json: async () => catalogue }), console, setTimeout };
  vm.createContext(context);
  vm.runInContext(source('oeuvres-config.js'), context);
  vm.runInContext(source('parcours-oeuvres.js'), context);
  await new Promise(resolve => setImmediate(resolve));
  return { context, elements, storage, root: elements.app };
}

test('all six additional works have their own themed course, tests, memory sheets and final challenge', async () => {
  const ids = catalogue.modules.filter(module => module.category === 'Œuvres au programme' && module.id !== 'les-cahiers-de-douai').map(module => module.id);
  assert.equal(ids.length, 6);
  for (const id of ids) {
    const { context, root, elements } = await open(id);
    const module = catalogue.modules.find(module => module.id === id);
    assert.equal(elements['work-title'].textContent, module.title);
    const data = context.window.MBFWorks.build(module);
    assert.equal(data.themes.length, 3);
    assert.equal(new Set(data.themes.flatMap(theme => theme.questions.map(question => question.id))).size, module.questions.length);
    for (const theme of data.themes) {
      assert.equal(theme.testSize, theme.questions.length);
      assert.equal(theme.memorySheet.length, theme.questions.length);
      assert.ok(theme.memorySheet.every(row => row.length === 3 && row.every(Boolean)));
    }
    assert.match(root.textContent, /Défi final — 5 questions/);
    const final = all(root, node => node.tag === 'button' && node.textContent === 'Accéder au défi final')[0];
    assert.equal(final.disabled, true);
    assert.ok(!root.textContent.includes('Impossible'));
  }
});

test('a theme quiz and memory sheet work, and progress is isolated per work', async () => {
  const id = 'therese-raquin';
  const { root, context, storage } = await open(id);
  const module = catalogue.modules.find(module => module.id === id);
  const first = context.window.MBFWorks.build(module).themes[0];
  press(root, /^2 · Commencer le mini-test/);
  for (let i = 0; i < first.testSize; i++) {
    const prompt = all(root, node => node.tag === 'h3')[0].textContent;
    const question = first.questions.find(question => question.prompt === prompt);
    assert.ok(question);
    press(root, question.answer);
    press(root, 'Continuer');
  }
  assert.match(root.textContent, /Résultat : 3\/3/);
  press(root, 'Retour au parcours');
  press(root, '3 · Fiche de mémorisation');
  assert.match(root.textContent, /Thérèse Raquin/);
  press(root, 'J’ai travaillé cette fiche');
  const reading = all(root, node => node.type === 'checkbox')[0];
  reading.checked = true; reading.onchange();
  assert.equal(context.window.MBFWorks.progress(id).validated, 1);
  assert.equal(context.window.MBFWorks.progress('pot-bouille').validated, 0);
  const restored = await open(id, [...storage]);
  assert.equal(restored.context.window.MBFWorks.progress(id).validated, 1);
});

test('all works route to shared-screen reading pages and available course snapshots contain content', async () => {
  const { context } = await open('therese-raquin');
  for (const module of catalogue.modules.filter(module => context.window.MBFWorks.configs[module.id])) {
    for (const theme of context.window.MBFWorks.build(module).themes) {
      assert.match(theme.readingUrl, /^\.\/lecture-guidee-/);
      const file = theme.readingUrl.split('?')[0];
      assert.ok(fs.existsSync(path.join(__dirname, '..', file)), file);
    }
    if (['pot-bouille', 'entretiens-sur-la-pluralite-des-mondes'].includes(module.id)) continue;
    const snapshot = require('../data/lectures-oeuvres/' + module.id + '.json');
    assert.ok(snapshot.html.replace(/<[^>]*>/g, '').length > 500, module.id);
    assert.doesNotMatch(snapshot.html, /<script\b|<iframe\b|\sonclick\s*=/i);
  }
});
