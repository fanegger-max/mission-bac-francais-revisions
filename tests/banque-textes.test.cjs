const {test}=require('node:test');
const assert=require('node:assert/strict');
const bank=require('../data/banque-textes.json');
const refs=require('../data/paratextes-textes.json');
const {formatParatext}=require('../scripts/paratexte.cjs');

test('chaque texte partage une référence complète, sans entités HTML ni attribution héritée de sa page',()=>{
  assert.equal(new Set(bank.texts.map(t=>t.id)).size,bank.texts.length);
  for(const t of bank.texts){
    const m=refs[t.id];assert.ok(m,t.id);assert.deepEqual(t.metadata,m,t.id);
    for(const k of ['author','workTitle','excerptTitle','source'])assert.ok(m[k]?.trim(),t.id+' : '+k);
    assert.ok(Number.isInteger(m.publicationYear)&&m.publicationYear>1400,t.id);
    assert.ok(['identified','not_applicable','not_provided'].includes(m.locationStatus),t.id);
    if(m.locationStatus==='identified')assert.ok(m.location,t.id);
    assert.equal(t.author,m.author);assert.equal(t.reference,m.workTitle);
    assert.equal(t.paratext,formatParatext(m));assert.doesNotMatch(t.paratext,/&(?:[a-z]+|#\d+);/i);
    assert.ok(t.text.trim(),t.id);
  }
});

test('les références distinguent les auteurs invités et les dates de publication, rédaction et représentation',()=>{
  assert.equal(refs['le-crapaud'].author,'Tristan Corbière');
  assert.equal(refs['fausses-confidences-texte-4'].author,'Marivaux');
  assert.equal(refs['cent-millions-annees-texte-4'].author,'Jean-Baptiste Andrea');
  assert.equal(refs['fontenelle-texte-3'].location,'Cinquième Soir');
  assert.equal(refs['fausses-confidences-texte-4'].publicationYear,1738);
  assert.equal(refs['fausses-confidences-texte-4'].firstPerformanceYear,1737);
  assert.equal(refs['dormeur-du-val'].writingYear,1870);
  assert.equal(refs['dormeur-du-val'].publicationYear,1888);
  const figaro=refs['beaumarchais-mariage-figaro-monologue'];
  assert.equal(figaro.writingYear,1778);assert.equal(figaro.firstPerformanceYear,1784);assert.equal(figaro.publicationYear,1785);
});
