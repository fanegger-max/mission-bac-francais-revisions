const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const base = path.join(__dirname, '..');
const data = JSON.parse(fs.readFileSync(path.join(base, 'data/vocabulaire-rimbaud.json')));

// Small DOM harness: execute the shipped script and operate its actual controls.
class Element {
  constructor(tag, text = '') { this.tag = tag; this.children = []; this.text = text; this.value = ''; this.checked = false; this.hidden = false; this.className = ''; }
  set textContent(value) { this.text = value; this.children = []; }
  get textContent() { return this.text + this.children.map(x => x.textContent).join(' '); }
  append(...nodes) { for (const n of nodes) { if (n.parent) n.parent.children = n.parent.children.filter(x => x !== n); n.parent = this; this.children.push(n); } }
  replaceChildren(...nodes) { for (const n of this.children) n.parent = null; this.children = []; this.text = ''; this.append(...nodes); }
  setAttribute(name, value) { this[name] = value; }
  scrollIntoView() {}
  get classList() { return { add: name => this.classList.toggle(name, true), toggle: (name, enabled) => { const set = new Set(this.className.split(' ').filter(Boolean)); if (enabled) set.add(name); else set.delete(name); this.className = [...set].join(' '); } }; }
}
function all(node, predicate) { return [node, ...node.children.flatMap(x => all(x, () => true))].filter(predicate); }
function button(node, label) { const result = all(node, x => x.tag === 'button' && x.textContent === label)[0]; assert.ok(result, `Missing button ${label}`); result.onclick(); }
async function app(level = 'intermediaire') {
  const root = new Element('section'), saved = new Map();
  const context = { document: { getElementById: () => root, createElement: tag => new Element(tag), createTextNode: text => new Element('#text', text) }, localStorage: { getItem: key => saved.get(key), setItem: (key, value) => saved.set(key, value) }, fetch: async () => ({ ok: true, json: async () => data }), console };
  vm.runInNewContext(fs.readFileSync(path.join(base, 'js/vocabulaire-rimbaud.js'), 'utf8'), context);
  await new Promise(resolve => setImmediate(resolve));
  button(root, { guide: 'Guidé', intermediaire: 'Intermédiaire', autonome: 'Autonome' }[level]);
  button(root, 'Commencer la séance');
  return { root, saved };
}
function items(root) { return all(root, x => x.tag === 'fieldset'); }
function write(item, value) { const field = all(item, x => x.tag === 'textarea')[0]; field.value = value; field.oninput(); }
function choose(item, answer) { const label = all(item, x => x.tag === 'label' && x.textContent.trim() === answer)[0]; assert.ok(label, answer); const radio = label.children[0]; radio.checked = true; radio.onchange(); }
function verify(item, answer) { button(item, '2. Vérifier le sens du mot'); choose(item, answer); button(item, 'Valider la vérification'); const checkbox = all(item, x => x.tag === 'input' && x.type === 'checkbox')[0]; assert.ok(checkbox); checkbox.checked = true; }

test('all intermediate checks have matching guided words, choices and individual feedback', () => {
  let count = 0;
  for (const exercise of data.lots[0].exercices) {
    for (const [i, item] of (exercise.variantes.intermediaire.items || []).entries()) {
      const guided = exercise.variantes.guide.items[i];
      if (!guided.feedback_choix) continue;
      count++;
      assert.equal(item.mot, guided.mot);
      assert.ok(item.correction);
      for (const choice of guided.choix) assert.ok(guided.feedback_choix[choice]);
      for (const answer of guided.reponses) assert.ok(guided.choix.includes(answer));
    }
  }
  assert.equal(count, 27);
});

test('all 92 vocabulary QCM explain every choice and preserve accepted alternatives', () => {
  let count = 0;
  for (const lot of data.lots) for (const exercise of lot.exercices) {
    for (const variant of Object.values(exercise.variantes)) for (const item of variant.items || [variant]) {
      if (!item.choix) continue;
      count++;
      assert.equal(new Set(item.choix).size, item.choix.length, exercise.id);
      for (const choice of item.choix) assert.ok(item.feedback_choix?.[choice]?.length > 30, `${exercise.id}: ${choice}`);
      for (const answer of item.reponses) assert.ok(item.choix.includes(answer), exercise.id);
    }
  }
  assert.equal(count, 92);
});

test('all 165 variants render and allow continuing without a forced assessment', async () => {
  for (const [lotIndex, lot] of data.lots.entries()) for (const level of ['guide', 'intermediaire', 'autonome']) {
    const { root } = await app(level);
    button(root, 'Quitter la séance');
    const name = ['Comprendre les mots', 'Mémoriser', 'Préciser ma rédaction', 'Comprendre les sujets', 'Comprendre les poèmes'][lotIndex];
    button(root, `${name} — ${lot.exercices.length} exercices`);
    button(root, 'Commencer la séance');
    for (let i = 0; i < lot.exercices.length; i++) {
      assert.ok(items(root).length > 0);
      button(root, i + 1 < lot.exercices.length ? 'Exercice suivant →' : 'Voir mon bilan de séance');
    }
    assert.match(root.textContent, new RegExp(`Non autoévalué : ${lot.exercices.length} / ${lot.exercices.length}`));
  }
});

test('an incorrect checkpoint cannot be saved as success; detailed written correction appears', async () => {
  const { root, saved } = await app();
  const questions = items(root);
  questions.forEach(x => write(x, 'Ma première explication.'));
  verify(questions[0], "Elle assume davantage de responsabilités.");
  verify(questions[1], "Ils limitent sa liberté d'organisation.");
  verify(questions[2], "Il se conforme aux opinions dominantes sans les remettre en question.");
  assert.match(questions[0].textContent, /avoir son propre revenu permet de moins dépendre/);
  assert.match(questions[0].textContent, /responsabilités peuvent augmenter/);
  button(root, 'Réussi sans aide');
  assert.equal(saved.size, 0);
  assert.match(root.textContent, /Une vérification contient encore une erreur/);
  button(root, 'À revoir');
  assert.match([...saved.values()][0], /À revoir/);
});

test('retrying after feedback records assistance; editing the answer invalidates comparison', async () => {
  const { root, saved } = await app();
  const questions = items(root);
  questions.forEach(x => write(x, 'Mon explication.'));
  verify(questions[0], "Elle assume davantage de responsabilités.");
  verify(questions[0], "Elle acquiert davantage d'indépendance.");
  verify(questions[1], "Ils limitent sa liberté d'organisation.");
  verify(questions[2], "Il se conforme aux opinions dominantes sans les remettre en question.");
  write(questions[0], 'Explication modifiée.');
  button(root, 'Réussi sans aide');
  assert.equal(saved.size, 0);
  verify(questions[0], "Elle acquiert davantage d'indépendance.");
  button(root, 'Réussi sans aide');
  assert.match([...saved.values()][0], /Réussi avec aide/);
});

test('a correct checkpoint still requires comparison with the written response', async () => {
  const { root, saved } = await app();
  const answers = ["Elle acquiert davantage d'indépendance.", "Ils limitent sa liberté d'organisation.", "Il se conforme aux opinions dominantes sans les remettre en question."];
  items(root).forEach((item, i) => { write(item, 'Mon explication.'); verify(item, answers[i]); });
  const checkbox = all(items(root)[0], x => x.type === 'checkbox')[0];
  checkbox.checked = false;
  button(root, 'Réussi sans aide');
  assert.equal(saved.size, 0);
  checkbox.checked = true;
  button(root, 'Réussi sans aide');
  assert.match([...saved.values()][0], /Réussi sans aide/);
});
