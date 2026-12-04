// Référence commune à la synchronisation, aux exports et aux contrôles de la banque.
function formatParatext(m) {
  return [m.author, m.workTitle,
    m.excerptTitle && m.excerptTitle !== m.workTitle ? m.excerptTitle : '',
    `Publication : ${m.publicationYear}${m.publicationScope ? ' (' + m.publicationScope + ')' : ''}`,
    m.writingYear ? `Rédaction : ${m.writingYear}` : '',
    m.firstPerformanceYear ? `Première représentation : ${m.firstPerformanceYear}` : '',
    m.location, m.publicationNote].filter(Boolean).join(' · ');
}
module.exports = { formatParatext };
