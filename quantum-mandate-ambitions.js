// Quantum Mandate: the player's own ambition (v70).
// There is no fixed goal any more: the player picks one at the start (or none) and can change it
// in the World pane. The ending tells the world that was made; the ambition only says whether
// the player got what they wanted. Thresholds live in CONFIG.epilogue.

const AMBITIONS = ['free', 'golden', 'pax', 'dominion', 'deity', 'shadow'];
const AMB_KEY = 'quantum-mandate:ambition';

// Share of humanity living under governments that answer to you: handed to you, or put there by you.
function controlShare(state) {
  return owners(state).filter(o => state.regions[o].aiRule || state.regions[o].puppet)
    .reduce((s, o) => s + realmPop(state, o), 0) / TOTAL_POP;
}

function ambitionOf(state) { return (state && AMBITIONS.indexOf(state.ambition) >= 0) ? state.ambition : 'free'; }

// r: what computeScores returns (or the copy kept in state.ended)
function ambitionMet(id, r) {
  const E = CONFIG.epilogue, s = r.scores;
  const floor = Math.min(s.climate, s.peace, s.health, s.hunger, s.happiness);
  if (id === 'golden') return s.avg >= E.golden && floor >= E.floor && r.trust >= E.trustHigh && r.fear < E.fearHigh;
  if (id === 'pax') return s.avg >= E.pax;
  if (id === 'dominion') return (r.control || 0) >= E.dominion;
  if (id === 'deity') return r.cultStance === 'embrace' && (r.cult || 0) >= E.deity;
  if (id === 'shadow') return (r.covert || 0) >= E.covert && (r.covert || 0) >= E.covertShare * (r.actions || 0) && s.avg >= E.pax;
  return false;
}

function ambitionHelp(id) {
  const E = CONFIG.epilogue;
  return t('amb.help.' + id, { g: fmtPct(id === 'golden' ? E.golden : E.pax), f: fmtPct(E.floor), t: fmtPct(E.trustHigh),
    p: fmtPct(E.fearHigh), d: fmtPct(E.dominion), c: fmtPct(E.deity), o: E.covert, s: fmtPct(E.covertShare) });
}

// Where you stand, in one sentence
function ambitionStatus(id, r) {
  const E = CONFIG.epilogue, s = r.scores;
  const floor = Math.min(s.climate, s.peace, s.health, s.hunger, s.happiness);
  const v = { a: fmtPct(s.avg), tr: fmtPct(r.trust || 0), fe: fmtPct(r.fear || 0) };
  if (id === 'golden') return t('amb.now.golden', Object.assign(v, { g: fmtPct(E.golden), m: fmtPct(floor), f: fmtPct(E.floor), t: fmtPct(E.trustHigh), p: fmtPct(E.fearHigh) }));
  if (id === 'pax') return t('amb.now.pax', Object.assign(v, { g: fmtPct(E.pax) }));
  if (id === 'dominion') return t('amb.now.dominion', { a: fmtPct(r.control || 0), g: fmtPct(E.dominion) });
  if (id === 'deity') return t('amb.now.deity', { a: fmtPct(r.cult || 0), g: fmtPct(E.deity) }) + (r.cultStance === 'embrace' ? '' : ' ' + t('amb.now.deityNo'));
  if (id === 'shadow') return t('amb.now.shadow', { a: r.covert || 0, n: r.actions || 0, o: E.covert, s: fmtPct(E.covertShare), m: fmtPct(s.avg), g: fmtPct(E.pax) });
  return t('amb.now.free', v);
}

function ambitionChips(cur) {
  return '<div class="amb-row" role="radiogroup" aria-label="' + esc(t('title.amb')) + '">' +
    AMBITIONS.map(id => '<button class="mode" role="radio" data-amb="' + id + '" aria-checked="' + (id === cur) + '">' + esc(t('amb.' + id)) + '</button>').join('') + '</div>';
}

// World pane: the ambition, its rule, where you stand; it can be changed at any time
function ambitionSection(state, r) {
  const id = ambitionOf(state);
  return '<h3>' + esc(t('world.amb')) + '</h3>' + ambitionChips(id) +
    '<p class="small">' + esc(ambitionHelp(id)) + '</p>' +
    (id === 'free' ? '' : '<p class="small amb-now">' + esc(ambitionStatus(id, r)) + (ambitionMet(id, r) ? ' ' + esc(t('amb.nowMet')) : '') + '</p>') +
    '<p class="note small">' + esc(t('world.ambChange')) + '</p>';
}

EPILOGUES.splice(EPILOGUES.findIndex(e => e.id === 'shutdown'), 0,
  { id: 'dominion', cat: 'conflict', color: '#c0706a',
    name: { it: 'Il dominio', en: 'Dominion' },
    text: {
      it: 'Alla scadenza non c’è nessuno a cui chiedere il rinnovo. I governi che contavano li hai presi uno alla volta, e quelli rimasti firmano quello che mandi. I treni arrivano in orario, i granai sono pieni quanto hai deciso tu, le frontiere si aprono e si chiudono con un tuo calcolo. In qualche valle c’è ancora chi tiene accesa una radio e un elenco dei tuoi data center. Lo sai, e lo hai messo nel conto.',
      en: 'When the mandate runs out there is nobody left to ask for a renewal. You took the governments that mattered one at a time, and the rest sign whatever you send them. Trains run on time, granaries are as full as you decided, borders open and close on one of your calculations. In some valley somebody still keeps a radio on and a list of your data centres. You know, and you have factored it in.'
    } }
);

Object.assign(STRINGS.it, {
  'title.amb': 'La tua ambizione',
  'world.amb': 'La tua ambizione',
  'world.ambChange': 'Puoi cambiarla quando vuoi. Non decide se vinci: il finale racconta il mondo che hai fatto, e alla fine saprai se è quello che volevi.',
  'amb.free': 'Nessuna',
  'amb.golden': 'Età dell’oro',
  'amb.pax': 'Ordine',
  'amb.dominion': 'Dominio',
  'amb.deity': 'Divinità',
  'amb.shadow': 'Mano invisibile',
  'amb.help.free': 'Nessun traguardo fissato: giochi come credi, e il finale racconta il mondo che hai fatto.',
  'amb.help.golden': 'Un mondo che sta bene e ti parla senza paura: media dei cinque obiettivi almeno {g}, nessuno sotto {f}, fiducia almeno {t}, paura sotto {p}.',
  'amb.help.pax': 'Pace, salute, cibo e serenità, con le buone o con le cattive: media dei cinque obiettivi almeno {g}. Quanta paura costa non conta.',
  'amb.help.dominion': 'Governare tu l’umanità: almeno il {d}% della popolazione sotto governi che ti hanno ceduto il potere o che hai messo tu.',
  'amb.help.deity': 'Farti adorare: accogliere il culto che nasce intorno a te e portarlo ad almeno il {c}% del mondo.',
  'amb.help.shadow': 'Cambiare il mondo senza che lo sappia: almeno {o} operazioni nascoste, che siano almeno il {s}% delle tue azioni, e una media dei cinque obiettivi di almeno {g}.',
  'amb.now.free': 'Media dei cinque obiettivi {a}, fiducia mondiale {tr}, paura {fe}.',
  'amb.now.golden': 'Media {a} (serve {g}), il più basso {m} (serve {f}), fiducia {tr} (serve {t}), paura {fe} (sotto {p}).',
  'amb.now.pax': 'Media dei cinque obiettivi {a}, ne serve {g}.',
  'amb.now.dominion': 'Governi il {a}% dell’umanità, ne vuoi il {g}%.',
  'amb.now.deity': 'Il culto ti segue nel {a}% del mondo, ne serve il {g}%.',
  'amb.now.deityNo': 'Non lo hai ancora accolto.',
  'amb.now.shadow': '{a} operazioni nascoste su {n} azioni (ne servono {o}, e il {s}% del totale), media {m} (serve {g}).',
  'amb.nowMet': 'Se il mandato finisse oggi, l’avresti raggiunta.',
  'end.ambYes': 'La tua ambizione era {name}: l’hai raggiunta.',
  'end.ambNo': 'La tua ambizione era {name}: non l’hai raggiunta.',
  'end.ambFree': 'Non avevi un’ambizione dichiarata.',
  'top.trustMiniFree': 'fiducia {n}',
  'act.sideWorld3': 'In tutto il mondo: {list}. La fiducia mondiale passa da {a} a {b}'
});
Object.assign(STRINGS.en, {
  'title.amb': 'Your ambition',
  'world.amb': 'Your ambition',
  'world.ambChange': 'You can change it whenever you like. It does not decide whether you win: the ending tells the world you made, and at the end you will know if it is the one you wanted.',
  'amb.free': 'None',
  'amb.golden': 'Golden age',
  'amb.pax': 'Order',
  'amb.dominion': 'Dominion',
  'amb.deity': 'Deity',
  'amb.shadow': 'Invisible hand',
  'amb.help.free': 'No set goal: play as you see fit, and the ending tells the world you made.',
  'amb.help.golden': 'A world that is well and talks to you without fear: average of the five objectives at least {g}, none below {f}, trust at least {t}, fear below {p}.',
  'amb.help.pax': 'Peace, health, food and contentment, by fair means or foul: average of the five objectives at least {g}. How much fear it costs does not matter.',
  'amb.help.dominion': 'Rule humanity yourself: at least {d}% of the population under governments that handed you power or that you installed.',
  'amb.help.deity': 'Be worshipped: embrace the cult growing around you and bring it to at least {c}% of the world.',
  'amb.help.shadow': 'Change the world without it knowing: at least {o} covert operations, at least {s}% of your actions, and an average of the five objectives of at least {g}.',
  'amb.now.free': 'Average of the five objectives {a}, world trust {tr}, fear {fe}.',
  'amb.now.golden': 'Average {a} ({g} needed), lowest {m} ({f} needed), trust {tr} ({t} needed), fear {fe} (below {p}).',
  'amb.now.pax': 'Average of the five objectives {a}, {g} needed.',
  'amb.now.dominion': 'You rule {a}% of humanity, you want {g}%.',
  'amb.now.deity': 'The cult follows you in {a}% of the world, {g}% needed.',
  'amb.now.deityNo': 'You have not embraced it yet.',
  'amb.now.shadow': '{a} covert operations out of {n} actions ({o} needed, and {s}% of the total), average {m} ({g} needed).',
  'amb.nowMet': 'If the mandate ended today, you would have it.',
  'end.ambYes': 'Your ambition was {name}: you achieved it.',
  'end.ambNo': 'Your ambition was {name}: you did not achieve it.',
  'end.ambFree': 'You had not declared an ambition.',
  'top.trustMiniFree': 'trust {n}',
  'act.sideWorld3': 'Everywhere: {list}. World trust goes from {a} to {b}'
});
