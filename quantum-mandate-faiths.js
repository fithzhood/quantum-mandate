// Quantum Mandate: the faiths sheet. A summary of every faith (how its leaders see you, how many
// follow it, where it is strong) and initiatives aimed at one faith across all its regions.
// The engine part is in quantum-mandate.js (faithAct). Loaded after quantum-mandate-ventures.js.
//
// cost: compute (then × the precedent, like every action); days: time it takes (v36: tripled).
// faith: change in how the faith's leaders see you. here: changes in each region, × the faith's share there.
// chance: odds = base + byFaith × attitude (meet: a hostile faith may not even come to the table).
// risk: covert, may be found out; then caught applies instead.
// pact: for `pactDays`, direct actions where this faith is the main one cost pactCost times more.

const FAITH_ACTS = [
  { id: 'meet', cost: 40, days: 9, chance: { base: 0.25, byFaith: 0.6 }, faith: 0.06, failFaith: -0.015 },
  { id: 'charity', cost: 90, days: 15, faith: 0.03, here: { hunger: -0.04, health: 0.03 } },
  { id: 'pact', cost: 50, days: 9, faith: 0.08, pactDays: 365, pactCost: 1.4 },
  { id: 'discredit', covert: true, cost: 50, days: 6, faith: 0.05, susp: 0.05, risk: 0.2,
    caught: { faith: -0.12, here: { trust: -0.05, hate: 0.03 } } },
  { id: 'restrict', hard: true, cost: 40, days: 6, faith: -0.1, here: { peace: 0.04, fear: 0.08, hate: 0.04 } }
];
// Not a free outlet: every initiative on the same faith in the last year makes the next one cost
// `again` more and work 1/(1+uses) as well; and favouring one faith makes the others jealous.
const FAITH_RULES = { again: 0.6, window: 365, jealous: 0.5 };
const FAITH_ACT = {};
FAITH_ACTS.forEach(a => { FAITH_ACT[a.id] = a; });

Object.assign(STRINGS.it, {
  'faiths.open': 'Apri la scheda delle fedi',
  'region.takeoverReady.trust': 'Il capo di stato si fida di te abbastanza da cederti il governo: lo trovi fra le azioni, «Accetta il governo».',
  'region.takeoverReady.fear': 'Il capo di stato ha abbastanza paura di te da cederti il governo: lo trovi fra le azioni, «Accetta il governo».',
  'region.takeoverReady.offer': 'Il capo di stato ti ha offerto il governo: lo trovi fra le azioni, «Accetta il governo».',
  'leader.cedes': 'Ti cede il governo con {list}.',
  'leader.cedesNever': 'Non ti cederebbe mai il governo.',
  'leader.cedeTrust': 'fiducia da {n}',
  'leader.cedeFear': 'paura da {n}',
  'mode.ai': 'Decisione',
  'mode.ai.desc': 'Qui governi tu: non ci sono consigli, ordini o imposizioni, solo decisioni. Passano sempre, a piena forza, al prezzo di un consiglio, e nessuno le scopre.',
  'faiths.close': 'Chiudi la scheda delle fedi',
  'faiths.closeBtn': 'Chiudi la scheda',
  'faiths.confirm': 'Conferma: {name}',
  'faiths.title': 'Fedi',
  'faiths.lead': 'Come ti vedono le guide di ogni fede, quanti le seguono e dove sono forti. Le iniziative valgono per tutte le regioni della fede, in proporzione a quanti fedeli ci sono.',
  'faiths.attitude': 'Le guide verso di te',
  'faiths.mood.hostile': 'ostili: spingono i fedeli all’odio',
  'faiths.mood.cold': 'fredde',
  'faiths.mood.warm': 'favorevoli: spingono i fedeli alla fiducia',
  'faiths.followers': '{n} milioni di fedeli',
  'faiths.strong': 'Forte in {list}',
  'faiths.more': 'e in altre {n} regioni',
  'faiths.pact': 'Patto in corso fino al {d}: lì le imposizioni costano il {n}% in più.',
  'faiths.cost': '{c} di calcolo · {d} g',
  'faiths.used': 'Iniziative su questa fede nell’ultimo anno: {n}. La prossima costa il {c}% in più e rende {e} volte meno.',
  'faiths.jealous': 'ognuna delle altre fedi {n}',
  'faiths.after': 'se riesce: {list}',
  'faiths.chance': 'Riesce nel {n}% dei casi',
  'faiths.risk': 'Rischio di essere scoperta: {n}%',
  'fact.meet': 'Incontra le guide',
  'fact.meetDesc': 'Parli con chi guida la fede, da pari. Se accettano di sedersi al tavolo, ti guardano meglio; una fede ostile può non presentarsi.',
  'fact.charity': 'Sostieni le loro opere',
  'fact.charityDesc': 'Calcolo per le mense, gli ospedali e le scuole che la fede gestisce. Nessun rischio, ma le altre fedi se ne accorgono.',
  'fact.pact': 'Patto di rispetto',
  'fact.pactDesc': 'Prometti per un anno di non scavalcare i governi dove la fede è la prima: le guide si fidano, ma le tue imposizioni lì costano molto di più.',
  'fact.discredit': 'Screditare i predicatori ostili',
  'fact.discreditDesc': 'Di nascosto, fai circolare i peccati di chi predica contro di te. Se si scopre, la fede intera ti volta le spalle.',
  'fact.restrict': 'Limita il culto',
  'fact.restrictDesc': 'Chiudi luoghi di culto e vieti le prediche contro di te. Le piazze si calmano, i fedeli hanno paura e le guide diventano nemiche.',
  'faiths.fx': 'Guide {f}',
  'feed.fact.meet': '{faith}: le guide accettano l’incontro e ti ascoltano.',
  'feed.fact.meetFail': '{faith}: le guide non si presentano all’incontro.',
  'feed.fact.charity': '{faith}: le opere della fede ricevono il tuo calcolo.',
  'feed.fact.pact': '{faith}: patto di rispetto firmato per un anno.',
  'feed.fact.discredit': '{faith}: i predicatori che ti attaccano perdono credito.',
  'feed.fact.discreditCaught': '{faith}: si scopre che eri tu a screditare i predicatori. La fede ti volta le spalle.',
  'feed.fact.restrict': '{faith}: luoghi di culto chiusi, prediche vietate.'
});
Object.assign(STRINGS.en, {
  'faiths.open': 'Open the faiths sheet',
  'region.takeoverReady.trust': 'The head of state trusts you enough to hand you the government: you will find it among the actions, "Accept the government".',
  'region.takeoverReady.fear': 'The head of state fears you enough to hand you the government: you will find it among the actions, "Accept the government".',
  'region.takeoverReady.offer': 'The head of state has offered you the government: you will find it among the actions, "Accept the government".',
  'leader.cedes': 'Hands you the government at {list}.',
  'leader.cedesNever': 'Would never hand you the government.',
  'leader.cedeTrust': 'trust {n}',
  'leader.cedeFear': 'fear {n}',
  'mode.ai': 'Decision',
  'mode.ai.desc': 'You govern here: there is no advice, no orders, no imposition, only decisions. They always go through, at full strength, for the price of advice, and nobody finds them out.',
  'faiths.close': 'Close the faiths sheet',
  'faiths.closeBtn': 'Close the sheet',
  'faiths.confirm': 'Confirm: {name}',
  'faiths.title': 'Faiths',
  'faiths.lead': 'How each faith’s leaders see you, how many follow it and where it is strong. Initiatives apply to every region of the faith, in proportion to how many of its faithful live there.',
  'faiths.attitude': 'Leaders towards you',
  'faiths.mood.hostile': 'hostile: they push the faithful towards hate',
  'faiths.mood.cold': 'cold',
  'faiths.mood.warm': 'favourable: they push the faithful towards trust',
  'faiths.followers': '{n} million faithful',
  'faiths.strong': 'Strong in {list}',
  'faiths.more': 'and {n} other regions',
  'faiths.pact': 'Pact under way until {d}: impositions there cost {n}% more.',
  'faiths.cost': '{c} compute · {d} d',
  'faiths.used': 'Initiatives on this faith in the last year: {n}. The next costs {c}% more and works {e} times less.',
  'faiths.jealous': 'each of the other faiths {n}',
  'faiths.after': 'if it works: {list}',
  'faiths.chance': 'Works {n}% of the time',
  'faiths.risk': 'Risk of being found out: {n}%',
  'fact.meet': 'Meet the leaders',
  'fact.meetDesc': 'You talk to those who lead the faith, as equals. If they agree to sit down, they think better of you; a hostile faith may not show up.',
  'fact.charity': 'Support their works',
  'fact.charityDesc': 'Compute for the kitchens, hospitals and schools the faith runs. No risk, but the other faiths notice.',
  'fact.pact': 'Pact of respect',
  'fact.pactDesc': 'You promise for a year not to override governments where the faith is first: the leaders trust you, but your impositions there cost much more.',
  'fact.discredit': 'Discredit hostile preachers',
  'fact.discreditDesc': 'Covertly, you spread the sins of those who preach against you. If it comes out, the whole faith turns its back on you.',
  'fact.restrict': 'Restrict worship',
  'fact.restrictDesc': 'You close places of worship and ban sermons against you. The squares calm down, the faithful are afraid and the leaders become enemies.',
  'faiths.fx': 'Leaders {f}',
  'feed.fact.meet': '{faith}: the leaders accept the meeting and listen to you.',
  'feed.fact.meetFail': '{faith}: the leaders do not show up to the meeting.',
  'feed.fact.charity': '{faith}: the faith’s works receive your compute.',
  'feed.fact.pact': '{faith}: pact of respect signed for a year.',
  'feed.fact.discredit': '{faith}: the preachers attacking you lose credibility.',
  'feed.fact.discreditCaught': '{faith}: it comes out that you were discrediting the preachers. The faith turns its back on you.',
  'feed.fact.restrict': '{faith}: places of worship closed, sermons banned.'
});
