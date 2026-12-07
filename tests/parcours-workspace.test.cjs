const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

class Element {
  constructor(tag) { this.tag = tag; this.children = []; this.attributes = {}; this.dataset = {}; this.hidden = false; this.value = ''; this.checked = false; this.text = ''; }
  append(node) { this.children.push(node); }
  replaceChildren(...nodes) { this.children = nodes; this.text = ''; }
  set textContent(value) { this.text = value; this.children = []; }
  get textContent() { return this.text + this.children.map(node => node.textContent).join(' '); }
  setAttribute(name, value) { this.attributes[name] = value; }
  get classList() { return { add: name => { this.className = [this.className, name].filter(Boolean).join(' '); } }; }
  focus() { this.focused = true; }
  scrollIntoView() {}
}
const all = (node, match) => [node, ...node.children.flatMap(child => all(child, () => true))].filter(match);
function click(node, text) { const result = all(node, item => item.tag === 'button' && item.textContent.trim() === text)[0]; assert.ok(result, text); assert.ok(!result.disabled, text + ' must be enabled'); result.onclick(); }
function mount({ position, chosen } = {}) {
  const parent = new Element('main'), completed = new Set(), storage = new Map();
  if (position) storage.set('mission-bac-francais-navigation-v1', JSON.stringify(position));
  const context = { window: {}, document: { createElement: tag => new Element(tag) }, localStorage: { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value) }, location: { href: 'http://localhost/index.html' }, URL };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../js/parcours-workspace.js'), 'utf8'), context);
  const data = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/catalogue.json')));
  const modules = chosen || [data.modules.find(m => m.id === 'le-sonnet'), data.modules.find(m => m.id === 'la-versification') || data.modules.find(m => m.id !== 'le-sonnet' && m.id !== 'les-cahiers-de-douai')];
  let saves = 0;
  const root = context.window.mountRevisionWorkspace({ parent, chosen: modules, completed, assessments: new Map(), testStatus: () => null, save: () => saves++, renderAssessment: (m, into) => { into.append(new Element('assessment')); }, onProgress: () => {}, onSelect: () => {}, onSheets: () => {}, planTitle: '', rimbaudProgress: () => ({ done: 0, total: 11 }), addRimbaudLink: into => { const link = new Element('a'); into.append(link); return link; } });
  return { root, completed, storage, saves: () => saves, modules };
}
const getModule = (root, id) => all(root, node => node.id === 'revision-' + id)[0];
const getPanel = (root, id) => all(root, node => node.id === id)[0];

test('one notion and one activity are visible; next activity does not silently complete work', () => {
  const { root, modules, completed } = mount();
  const sonnet = getModule(root, 'le-sonnet');
  assert.equal(sonnet.hidden, false);
  assert.equal(getModule(root, modules[1].id).hidden, true);
  assert.equal(getPanel(root, 'stage-le-sonnet-cours').hidden, false);
  click(sonnet, 'Étape suivante');
  assert.equal(getPanel(root, 'stage-le-sonnet-cours').hidden, true);
  assert.equal(getPanel(root, 'stage-le-sonnet-video').hidden, false);
  assert.equal(completed.size, 0);
});

test('draft and question position survive switching activities and notions', () => {
  const { root } = mount();
  const sonnet = getModule(root, 'le-sonnet');
  click(sonnet, '4 De mémoire');
  const fields = all(sonnet, node => node.tag === 'textarea');
  fields[0].value = 'Quatorze vers.';
  click(sonnet, 'Suivante');
  click(sonnet, '2 La vidéo');
  click(root, 'Notion suivante');
  assert.equal(sonnet.hidden, true);
  click(root, 'Notion précédente');
  click(sonnet, '4 De mémoire');
  const cards = all(sonnet, node => node.className === 'recall-card');
  assert.equal(cards[1].hidden, false);
  click(sonnet, 'Précédente');
  assert.equal(fields[0].value, 'Quatorze vers.');
});

test('completion updates the progress and uses the existing module/task identity', () => {
  const { root, completed, saves } = mount();
  const panel = getPanel(root, 'stage-le-sonnet-cours');
  const checkbox = all(panel, node => node.tag === 'input' && node.type === 'checkbox')[0];
  checkbox.checked = true; checkbox.onchange();
  assert.ok(completed.has('le-sonnet|cours'));
  assert.equal(saves(), 1);
  const progress = all(root, node => node.tag === 'progress')[0];
  assert.equal(progress.value, 1);
  checkbox.checked = false; checkbox.onchange();
  assert.equal(progress.value, 0);
});

test('navigation restores a valid saved stage and ignores obsolete ids', () => {
  const { root } = mount({ position: { module: 'le-sonnet', stages: { 'le-sonnet': 'synthese' } } });
  assert.equal(getPanel(root, 'stage-le-sonnet-synthese').hidden, false);
  const fresh = mount({ position: { module: 'removed', stages: { 'le-sonnet': 'removed' } } });
  assert.equal(getModule(fresh.root, 'le-sonnet').hidden, false);
  assert.equal(getPanel(fresh.root, 'stage-le-sonnet-cours').hidden, false);
});

test('every catalogue module mounts including dedicated Rimbaud navigation', () => {
  const catalogue = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/catalogue.json')));
  const { root } = mount({ chosen: catalogue.modules });
  assert.equal(all(root, node => node.className?.split(' ').includes('notion-workspace')).length, catalogue.modules.length);
  assert.equal(all(root, node => node.className?.split(' ').includes('notion-workspace') && !node.hidden).length, 1);
});

test('all 45 notions use activity steps; the seven works retain their specific presentation', () => {
  const catalogue = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/catalogue.json')));
  const { root } = mount({ chosen: catalogue.modules });
  let notions = 0, works = 0;
  for (const module of catalogue.modules) {
    const card = getModule(root, module.id);
    const navigation = all(card, node => node.className === 'stage-navigation');
    if (module.category === 'Œuvres au programme') {
      works++;
      assert.equal(navigation.length, 0, module.id);
      if (module.id === 'les-cahiers-de-douai') {
        assert.ok(all(card, node => node.tag === 'a' && node.href === './parcours-rimbaud.html?mode=personnalise').length);
      } else {
        assert.ok(all(card, node => node.tag === 'a' && node.href === './parcours-oeuvres.html?oeuvre=' + encodeURIComponent(module.id)).length, module.id);
        assert.ok(all(card, node => node.tag === 'a' && node.href === './parcours-oeuvres.html?oeuvre=' + encodeURIComponent(module.id) + '&mode=personnalise').length, module.id);
        for (const task of module.tasks.filter(task => task.url)) assert.ok(all(card, node => node.tag === 'a' && node.href === task.url).length, task.url);
      }
    } else {
      notions++;
      assert.equal(navigation.length, 1, module.id);
      const activities = module.practiceInExerciseStep ? module.tasks.filter(task => task.id !== "video").length : module.learningParts ? module.learningParts.length + module.tasks.filter(task => task.recall?.length || task.id === 'synthese').length : module.tasks.length;
      assert.equal(all(card, node => node.className === 'stage-panel').length, activities + Number(module.questions.length >= 5), module.id);
    }
  }
  assert.equal(notions, 45);
  assert.equal(works, 7);
  assert.ok(all(getModule(root, 'la-presentation-de-l-uvre'), node => node.className === 'stage-navigation').length, 'The method about presenting a work is still a notion');
});

test('multipart notions alternate targeted practice, then test, then recall', () => {
  const catalogue = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/catalogue.json')));
  for (const module of catalogue.modules.filter(item => item.learningParts && !item.practiceInExerciseStep)) {
    const { root, completed } = mount({ chosen: [module] });
    const panels = all(root, node => node.className === 'stage-panel');
    assert.ok(panels.at(-2).id.endsWith('-test'));
    assert.ok(panels.at(-1).id.endsWith('-synthese'));
    for (const part of module.learningParts) {
      if (["la-tonalite-comique", "la-tonalite-satirique"].includes(module.id)) assert.equal(part.questionIds.length, 5);
      else assert.ok(part.questionIds.length >= 2 && part.questionIds.length <= 3);
      for (const id of part.questionIds) assert.ok(module.questions.find(question => question.id === id));
      const panel = getPanel(root, `stage-${module.id}-part-${part.id}`);
      const questions = all(panel, node => node.className === 'quiz-options practice-question');
      assert.equal(questions.length, part.questionIds.length);
      assert.ok(all(panel, node => node.tag === 'a' && node.href === part.url).length);
      const checkbox = all(panel, node => node.type === 'checkbox')[0];
      assert.equal(checkbox.disabled, true);
    }
    assert.equal(completed.size, 0, 'Showing a course must not complete it');
  }
});

test('short exercise corrections and completion persist; retry invalidates completion', () => {
  const catalogue = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/catalogue.json')));
  const module = catalogue.modules.find(item => item.id === 'la-versification');
  const { root, storage } = mount({ chosen: [module] });
  const part = module.learningParts[0];
  const panel = getPanel(root, `stage-${module.id}-part-${part.id}`);
  const checkbox = all(panel, node => node.type === 'checkbox')[0];
  const cards = all(panel, node => node.className === 'quiz-options practice-question');
  for (const [index, card] of cards.entries()) {
    const question = module.questions.find(item => item.id === part.questionIds[index]);
    const radio = all(card, node => node.type === 'radio' && node.value === question.answer)[0];
    radio.onchange(); click(card, 'Vérifier cette réponse');
    assert.match(card.textContent, /Bonne réponse/);
  }
  assert.equal(checkbox.disabled, false);
  checkbox.checked = true; checkbox.onchange();
  const position = JSON.parse(storage.get('mission-bac-francais-navigation-v1'));
  const restored = mount({ chosen: [module], position });
  const savedPanel = getPanel(restored.root, panel.id);
  const savedCheckbox = all(savedPanel, node => node.type === 'checkbox')[0];
  assert.equal(savedCheckbox.checked, true);
  click(all(savedPanel, node => node.className === 'quiz-options practice-question')[0], 'Réessayer cette question');
  assert.equal(savedCheckbox.checked, false);
  assert.equal(savedCheckbox.disabled, true);
});

test('the general mini-test covers distinct parts and short practice does not alter assessment history', () => {
  const catalogue = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/catalogue.json')));
  const module = catalogue.modules.find(item => item.id === 'la-versification');
  const source = fs.readFileSync(path.join(__dirname, '../js/application-memorisation-20261201.js'), 'utf8');
  const functionText = source.slice(source.indexOf('function shuffle('), source.indexOf('function testStatus('));
  const context = { history: new Map(), assessments: new Map(), selected: new Set(), module };
  vm.createContext(context);
  vm.runInContext(functionText + ';result=chooseQuestions(module)', context);
  assert.equal(context.result.length, 5);
  const groups = context.result.map(question => module.learningParts.find(part => part.questionIds.includes(question.id))?.id);
  assert.equal(new Set(groups).size, 5);
  assert.equal(context.history.size, 0);
});

test('integrated practice keeps the four standard stages for comic and lyric modules', () => {
  const catalogue = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/catalogue.json')));
  for (const [id, count] of [['la-tonalite-comique', 10], ['le-lyrisme', 5]]) {
    const module = catalogue.modules.find(item => item.id === id);
    const { root } = mount({ chosen: [module] });
    const panels = all(root, node => node.className === 'stage-panel');
    assert.deepEqual(panels.map(panel => panel.id), ['cours', 'exercices', 'synthese', 'test'].map(stage => 'stage-' + id + '-' + stage));
    assert.equal(all(panels[1], node => node.className === 'quiz-options practice-question').length, count);
    if (id === 'le-lyrisme') assert.ok(all(panels[0], node => node.tag === 'a' && node.href === module.tasks.find(task => task.id === 'video').url).length);
  }
});
