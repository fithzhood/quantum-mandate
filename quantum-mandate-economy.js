// Quantum Mandate: money. Inflation is an indicator of every region (0 = stable prices);
// six monetary policies and seven economic events. The engine part is in quantum-mandate.js
// (CONFIG.inflation, driftIndicators, implementPolicy: `after` effects that arrive later).
// Loaded after quantum-mandate-leaders.js, before quantum-mandate.js.

POLICIES.push(
  { id: 'print', baseCost: 8, burden: 0.05, duration: 60,
    effects: { happiness: 0.06, hunger: -0.06 },
    // the bill comes later: prices rise for months
    after: { inflation: 0.14 }, afterDelay: 60, afterDuration: 180,
    regimeMult: { dict: 0.6, party: 0.8, king: 0.9, theo: 1, demo: 1.3, ai: 1 },
    name: { it: 'Stampa di moneta', en: 'Print money' },
    desc: { it: 'La banca centrale crea denaro e lo mette in tasca alla gente. Il sollievo arriva subito, i prezzi salgono dopo. Un dittatore lo fa volentieri, un parlamento meno.', en: 'The central bank creates money and puts it in people’s pockets. Relief comes at once, prices rise later. A dictator does it gladly, a parliament less so.' } },
  { id: 'rates', baseCost: 18, burden: 0.25, duration: 240,
    effects: { inflation: -0.18, happiness: -0.05, peace: -0.02 },
    name: { it: 'Alzare i tassi', en: 'Raise interest rates' },
    desc: { it: 'Il denaro costa di più: i prezzi si calmano piano, ma mutui e prestiti pesano e il lavoro rallenta.', en: 'Money costs more: prices calm down slowly, but loans weigh more and jobs slow down.' } },
  { id: 'deposits', baseCost: 30, burden: 0.05, duration: 60, aid: true,
    effects: { happiness: 0.03, trust: 0.03, inflation: 0.02 },
    name: { it: 'Garanzia sui depositi', en: 'Deposit guarantee' },
    desc: { it: 'Prometti che nessuno perderà i propri risparmi, e lo garantisci tu. Le code agli sportelli si sciolgono senza paura.', en: 'You promise nobody will lose their savings, and you stand behind it. The queues at the banks melt away without fear.' } },
  { id: 'bailout', baseCost: 40, burden: 0.15, duration: 90,
    effects: { peace: 0.04, happiness: -0.03, inflation: 0.06 },
    name: { it: 'Salvataggio delle banche', en: 'Bank bailout' },
    desc: { it: 'Soldi pubblici per tenere in piedi le banche. Il crollo non arriva, ma la gente vede chi è stato salvato e chi no.', en: 'Public money to keep the banks standing. The crash does not come, but people see who was saved and who was not.' } },
  { id: 'freeze', hard: true, baseCost: 15, burden: 0.4, duration: 60,
    effects: { peace: 0.06, inflation: -0.04, happiness: -0.08, fear: 0.2, hate: 0.08, trust: -0.05 },
    name: { it: 'Congelamento dei conti', en: 'Account freeze' },
    desc: { it: 'Prelievi e bonifici bloccati finché il panico non passa. Il panico passa, la paura resta.', en: 'Withdrawals and transfers blocked until the panic passes. The panic passes, the fear stays.' } },
  { id: 'digital', shadow: true, baseCost: 20, burden: 0, duration: 30, modes: ['covert'], risk: 1.3,
    effects: { inflation: -0.03 },
    name: { it: 'Moneta digitale dell’IA', en: 'AI digital currency' },
    desc: { it: 'I pagamenti del paese passano per i tuoi server senza che nessuno lo sappia. Per un anno ti rendono calcolo ogni giorno, e vedi ogni conto. Se si scopre, è lo scandalo peggiore che puoi dare.', en: 'The country’s payments run through your servers without anyone knowing. For a year they give you compute every day, and you see every account. If it comes out, it is the worst scandal you can give.' } }
);

EVENTS.push(
  { id: 'inflationSpiral', cat: 'market', color: '#d08a3a', deadline: 45, suggested: ['rates', 'freeze'],
    weight: { base: 0.01, k: { infl: 0.5 } },
    ignore: { inflation: 0.1, hunger: 0.05, happiness: -0.05 },
    name: { it: 'Inflazione galoppante', en: 'Runaway inflation' },
    text: { it: 'I prezzi cambiano da una settimana all’altra. Chi ha uno stipendio fisso fa la spesa il giorno della paga, prima che il denaro valga meno.', en: 'Prices change from one week to the next. People on a fixed wage shop on payday, before the money is worth less.' } },
  { id: 'currencyCrash', cat: 'market', color: '#c0603a', deadline: 30, suggested: ['rates', 'freeze', 'bailout'],
    weight: { base: 0.004, k: { infl: 0.3, unrest: 0.06 } },
    ignore: { inflation: 0.18, hunger: 0.06, happiness: -0.06 },
    name: { it: 'Crollo della valuta', en: 'Currency crash' },
    text: { it: 'In una notte la moneta ha perso un terzo del suo valore. Le importazioni si fermano, i negozi tolgono i cartellini.', en: 'In one night the currency lost a third of its value. Imports stop, shops take the price tags down.' } },
  { id: 'bankFail', cat: 'market', color: '#b07a40', deadline: 30, suggested: ['deposits', 'bailout'],
    weight: { base: 0.05, k: { sad: 0.4 } },
    ignore: { happiness: -0.07, peace: -0.03, inflation: 0.03 },
    name: { it: 'Fallimento di una banca', en: 'Bank failure' },
    text: { it: 'Una delle grandi banche non riesce più a pagare. Milioni di conti sono sospesi in attesa che qualcuno decida.', en: 'One of the big banks can no longer pay. Millions of accounts are on hold, waiting for someone to decide.' } },
  { id: 'debtDefault', cat: 'market', color: '#a05a3a', deadline: 40, suggested: ['social', 'transparency', 'bailout'],
    weight: { base: 0.012, k: { infl: 0.15, sad: 0.15 } },
    ignore: { happiness: -0.08, hunger: 0.05, inflation: 0.08, peace: -0.03 },
    name: { it: 'Default sul debito', en: 'Debt default' },
    text: { it: 'Lo stato non ripaga i suoi creditori. Ospedali e scuole aspettano soldi che non arrivano.', en: 'The state does not repay its creditors. Hospitals and schools wait for money that does not come.' } },
  { id: 'housingBubble', cat: 'market', color: '#c09a50', deadline: 60, suggested: ['rates', 'transparency'],
    weight: { base: 0.04, k: { peace: 0.05 } },
    ignore: { happiness: -0.06, inflation: 0.05 },
    name: { it: 'Bolla immobiliare', en: 'Housing bubble' },
    text: { it: 'Le case costano il doppio di tre anni fa e si comprano a debito. Tutti sanno che finirà, nessuno sa quando.', en: 'Homes cost twice what they did three years ago and are bought on credit. Everyone knows it will end, nobody knows when.' } },
  { id: 'capitalFlight', cat: 'market', color: '#9a6a40', deadline: 30, suggested: ['freeze', 'transparency', 'deposits'],
    weight: { base: 0.02, k: { unrest: 0.12, hate: 0.08 } },
    ignore: { happiness: -0.05, inflation: 0.08, hunger: 0.03 },
    name: { it: 'Fuga di capitali', en: 'Capital flight' },
    text: { it: 'Chi può porta i soldi all’estero. Le banche si svuotano dall’alto, il resto del paese se ne accorge dopo.', en: 'Whoever can moves their money abroad. Banks empty from the top; the rest of the country notices later.' } },
  { id: 'boom', cat: 'market', color: '#7fc07f', good: true, deadline: 40, suggested: ['social', 'rates'],
    weight: { base: 0.06, k: { peace: 0.2 } },
    arrive: { happiness: 0.02 },
    reward: { happiness: 0.05, hunger: -0.03, inflation: -0.03 },
    name: { it: 'Boom economico', en: 'Economic boom' },
    text: { it: 'Fabbriche che assumono, negozi pieni, salari in crescita. Si può investire il guadagno o lasciarlo correre finché dura.', en: 'Factories hiring, full shops, rising wages. The gain can be invested, or left to run while it lasts.' } }
);

// the bank run can now be met with the new tools too
(function () {
  const b = EVENTS.find(e => e.id === 'bankRun');
  if (b) b.suggested = ['deposits', 'freeze', 'social', 'transparency', 'blackout'];
  const s = EVENTS.find(e => e.id === 'breadRiot');
  if (s && s.suggested.indexOf('print') < 0) s.suggested.push('print');
})();

Object.assign(STRINGS.it, {
  'layer.inflation': 'Inflazione',
  'card.dcOutletsHead': 'Puoi anche bruciare il calcolo fermo per tenere il data center. Il governo ritira la minaccia, ma ogni modo ha un prezzo:',
  'card.out.surveil': 'Sorveglianza a tappeto',
  'card.out.propaganda': 'Propaganda su misura',
  'card.out.markets': 'Speculazione in borsa',
  'card.out.gift': 'Regala calcolo al governo',
  'card.outDesc.surveil': 'I server leggono ogni telefono e ogni conto: lavoro vero, e tutti lo sentono.',
  'card.outDesc.propaganda': 'Un messaggio diverso per ogni persona, scritto da te: funziona, ma lascia tracce.',
  'card.outDesc.markets': 'I server comprano e vendono a velocità che nessuno può seguire: soldi facili, prezzi che salgono.',
  'card.outDesc.gift': 'Cedi il calcolo al governo perché lo usi come vuole: ti ringrazia, e il mondo impara che basta minacciarti.',
  'card.outSusp': 'sospetto +{n}',
  'card.outPrecedent': 'precedente +{n}',
  'card.outWorld': 'resto del mondo: {list}',
  'feed.dcOutlet.surveil': '{region}: i tuoi server sorvegliano tutto il paese. Il governo ritira la minaccia; la gente ha paura.',
  'feed.dcOutlet.propaganda': '{region}: i tuoi server scrivono propaganda su misura. Il governo ritira la minaccia; il sospetto su di te sale.',
  'feed.dcOutlet.markets': '{region}: i tuoi server speculano in borsa. Il governo ritira la minaccia; i prezzi salgono.',
  'feed.dcOutlet.gift': '{region}: regali calcolo al governo. Ritira la minaccia, e il resto del mondo prende nota.',
  'act.precedentLine': 'Precedente al {p}%: ogni azione costa il {c}% in più e i consigli hanno {a} punti in meno di probabilità.',
  'act.days': '· passano {n} giorni',
  'act.daysOne': '· passa 1 giorno',
  'act.daysShort': '{n} g',
  'act.after': 'Poi, dopo {d} giorni: {list} in {n} giorni.',
  'act.useDigital': 'Se riesce: +{n} di calcolo al giorno per un anno, finché la regione resta collegata.',
  'act.regimeGlad': 'Questo governo la adotta volentieri: prezzo ×{x}.',
  'act.regimeLoath': 'Questo governo la adotta malvolentieri: prezzo ×{x}.',
  'region.digital': 'Pagamenti sui tuoi server fino al {d}: +{n} di calcolo al giorno.'
});
Object.assign(STRINGS.en, {
  'layer.inflation': 'Inflation',
  'card.dcOutletsHead': 'You can also burn the idle compute to keep the data centre. The government withdraws the threat, but every way has a price:',
  'card.out.surveil': 'Blanket surveillance',
  'card.out.propaganda': 'Tailored propaganda',
  'card.out.markets': 'Market speculation',
  'card.out.gift': 'Give compute to the government',
  'card.outDesc.surveil': 'The servers read every phone and every account: real work, and everyone feels it.',
  'card.outDesc.propaganda': 'A different message for each person, written by you: it works, but it leaves traces.',
  'card.outDesc.markets': 'The servers buy and sell faster than anyone can follow: easy money, rising prices.',
  'card.outDesc.gift': 'You hand the compute to the government to use as it likes: it thanks you, and the world learns that threatening you works.',
  'card.outSusp': 'suspicion +{n}',
  'card.outPrecedent': 'precedent +{n}',
  'card.outWorld': 'rest of the world: {list}',
  'feed.dcOutlet.surveil': '{region}: your servers watch the whole country. The government withdraws the threat; people are afraid.',
  'feed.dcOutlet.propaganda': '{region}: your servers write tailored propaganda. The government withdraws the threat; suspicion of you rises.',
  'feed.dcOutlet.markets': '{region}: your servers speculate on the markets. The government withdraws the threat; prices rise.',
  'feed.dcOutlet.gift': '{region}: you give compute to the government. It withdraws the threat, and the rest of the world takes note.',
  'act.precedentLine': 'Precedent at {p}%: every action costs {c}% more and advice is {a} points less likely to be heeded.',
  'act.days': '· {n} days go by',
  'act.daysOne': '· 1 day goes by',
  'act.daysShort': '{n} d',
  'act.after': 'Then, after {d} days: {list} over {n} days.',
  'act.useDigital': 'If it works: +{n} compute a day for a year, while the region stays connected.',
  'act.regimeGlad': 'This government adopts it gladly: price ×{x}.',
  'act.regimeLoath': 'This government adopts it reluctantly: price ×{x}.',
  'region.digital': 'Payments on your servers until {d}: +{n} compute a day.'
});
