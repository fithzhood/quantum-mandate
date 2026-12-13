// Quantum Mandate (v49): grief and armed cells.
// When too many people die in a region because of what the AI chose, or did not choose, someone decides
// whose fault it is. Deaths that count: crises left to expire or lost (the AI's non-choices) and the deaths
// of a fork the AI picked (its choices). Wars, pandemics and old age do not count: nobody blames the AI for
// those. The grief is kept per million inhabitants and fades slowly. Past a threshold an armed cell can form;
// left alone it strikes the region's structures, data centres first, and can grow into a civil war.
// Loaded after quantum-mandate-choices.js, before the engine.

const TERROR_CONFIG = {
  fade: 0.001,          // share of grief that fades each day (half-life about two years)
  threshold: 700,        // deaths per million inhabitants blamed on the AI before a cell can form
  chance: 0.01,         // daily chance per unit of excess (grief / threshold - 1), capped below
  maxChance: 0.02,
  cool: 120,            // days without a new cell after one ends
  relief: 0.35,         // share of grief that goes when a cell is answered
  civil: { base: 0.3, perExcess: 0.15, max: 0.8 },   // chance a cell left alone grows into a civil war
  showAt: 0.5           // the region pane shows the grief from this share of the threshold
};

const TERROR_EVENTS = [
  { id: 'terrorCell', cat: 'conflict', color: '#b04848', deadline: 30, suggested: ['transparency', 'social', 'censorship'],
    weight: { base: 0 }, terror: true, strike: 1, relief: true,
    arrive: { fear: 0.03 },
    ignore: { fear: 0.05, hate: 0.04, peace: -0.04 },
    name: { it: 'Cellula armata contro l’IA', en: 'Armed cell against the AI' },
    text: { it: 'Hanno contato i morti di questi anni e hanno deciso di chi è la colpa: tua. Un gruppo armato prepara attacchi contro le tue strutture, data center compresi.', en: 'They have counted the dead of these years and decided whose fault it is: yours. An armed group is planning attacks on your structures, data centres included.' } },
  { id: 'civilWar', cat: 'conflict', color: '#a03040', deadline: 60, suggested: ['peace', 'dialogue'],
    weight: { base: 0 }, terror: true, strike: 2, relief: true, fallLeader: true,
    arrive: { peace: -0.08, fear: 0.05, happiness: -0.04 },
    ignore: { peace: -0.12, health: -0.05, hunger: 0.08, happiness: -0.08 },
    name: { it: 'Guerra civile', en: 'Civil war' },
    text: { it: 'La cellula è diventata un esercito. Metà del paese combatte contro l’altra metà, e tutte e due contro le tue macchine.', en: 'The cell has become an army. Half the country is fighting the other half, and both are fighting your machines.' } }
];
TERROR_EVENTS.forEach(e => EVENTS.push(e));
Object.assign(EVENT_DEATHS, {
  terrorCell: { rate: 6, mix: { violence: 1 } },
  civilWar: { rate: 220, mix: { violence: 0.7, hunger: 0.3 } }
});
CHOICE_CONFIG.grow.next.terrorCell = 'civilWar';
CHOICE_CONFIG.grow.chanceOf = CHOICE_CONFIG.grow.chanceOf || {};
CHOICE_CONFIG.grow.chanceOf.terrorCell = (state, regionId) => civilChance(state, regionId);

// ---------------------------------------------------------------- engine
function griefExcess(state, id) {
  return (state.regions[id].grief || 0) / TERROR_CONFIG.threshold - 1;
}
function civilChance(state, id) {
  const C = TERROR_CONFIG.civil;
  return clamp(C.base + C.perExcess * Math.max(0, griefExcess(state, id)), 0, C.max);
}
function cellChance(state, id) {
  const x = griefExcess(state, id);
  return x > 0 ? Math.min(TERROR_CONFIG.maxChance, TERROR_CONFIG.chance * x) : 0;
}
// deaths the region blames on the AI, per million inhabitants
function griefAdd(state, id, dead) {
  const r = state.regions[id];
  if (!r || !r.connected || !(dead > 0)) return;
  r.grief = (r.grief || 0) + dead / REGION[id].pop;
}
function updateTerror(state) {
  REGION_IDS.forEach(id => {
    const r = state.regions[id];
    if (!r.grief) return;
    r.grief *= 1 - TERROR_CONFIG.fade;
    if (r.grief < 1) { r.grief = 0; return; }
    if (r.grief > (state.stats.maxGrief || 0)) state.stats.maxGrief = r.grief;
    if (r.grief > (r.griefPeak || 0)) r.griefPeak = r.grief;
    if (!r.connected || (r.terrorCool || 0) > state.day) return;
    if (state.events.some(e => e.regionId === id && EVENT[e.eventId].terror)) return;
    if (rand(state) < cellChance(state, id)) {
      const ev = spawnEvent(state, EVENT.terrorCell, id);
      if (ev) { ev.grief = Math.round(r.grief); state.stats.cells = (state.stats.cells || 0) + 1; }
    }
  });
}
// a cell answered, or a civil war ended by a truce: part of the grief goes
function griefRelief(state, id) {
  const r = state.regions[id];
  r.grief = (r.grief || 0) * (1 - TERROR_CONFIG.relief);
  r.terrorCool = state.day + TERROR_CONFIG.cool;
}
// a cell left alone strikes: a data centre if the region has one (never the last in the world), else a structure
function terrorStrike(state, ev, n) {
  const id = ev.regionId, r = state.regions[id];
  r.terrorCool = state.day + TERROR_CONFIG.cool;
  for (let i = 0; i < n; i++) {
    if (r.dataCenters > 0 && connectedDataCenters(state) > 1) {
      r.dataCenters -= 1;
      r.dcClosed = (r.dcClosed || 0) + 1;
      state.stats.dcClosed = (state.stats.dcClosed || 0) + 1;
      state.stats.dcAttacked = (state.stats.dcAttacked || 0) + 1;
      state.compute = Math.min(state.compute, computeCap(state));
      log(state, 'feed.terrorDc', { region: id, event: ev.eventId }, 'bad');
      continue;
    }
    const have = STRUCTURES.filter(st => lvl(r, st.id) > 0).sort((a, b) => (b.good ? 1 : 0) - (a.good ? 1 : 0));
    if (!have.length) break;
    const st = have[0];
    r.structures[st.id] -= 1;
    r.sprog[st.id] = 0;
    log(state, 'feed.terrorStruct', { region: id, event: ev.eventId, structure: st.id }, 'bad');
  }
  if (EVENT[ev.eventId].fallLeader) coup(state, ownerOf(state, id));
}

// ---------------------------------------------------------------- views
// the line in the region pane: how much grief, and where the threshold is
function griefLine(state, id) {
  const r = state.regions[id];
  const g = r.grief || 0;
  if (g < TERROR_CONFIG.threshold * TERROR_CONFIG.showAt) return '';
  const over = g >= TERROR_CONFIG.threshold;
  return '<p class="small ' + (over ? 'bad-line' : 'warn') + '">' + esc(t(over ? 'grief.over' : 'grief.under', {
    n: fmtInt(Math.round(g)), m: TERROR_CONFIG.threshold, p: fmtPct(cellChance(state, id) * 30) })) + '</p>';
}
// the card of a cell or a civil war says where it came from
function terrorCardLine(state, ev) {
  const def = EVENT[ev.eventId];
  if (!def.terror) return '';
  const g = Math.round(state.regions[ev.regionId].grief || ev.grief || 0);
  return '<p class="small warn">' + esc(t('card.grief', { n: fmtInt(g) })) + '</p>' +
    '<p class="small">' + esc(t(def.strike > 1 ? 'card.strike2' : 'card.strike1')) + '</p>';
}

Object.assign(STRINGS.it, {
  'grief.under': 'Lutto contro di te: {n} morti per milione imputati alle tue scelte e alle crisi lasciate andare. Oltre {m} possono nascere cellule armate.',
  'grief.over': 'Lutto contro di te: {n} morti per milione, oltre la soglia di {m}. Una cellula armata può nascere: circa {p}% al mese.',
  'card.grief': 'Nata dal lutto: {n} morti per milione che la regione imputa a te.',
  'card.strike1': 'Se la lasci fare, colpisce: un data center se la regione ne ha, altrimenti una struttura. Rispondere toglie un terzo del lutto.',
  'card.strike2': 'Se nessuno la ferma, distrugge due strutture o data center e chi vince prende il potere. Una tregua toglie un terzo del lutto.',
  'feed.terrorDc': '{region}: {event}, un data center distrutto.',
  'feed.terrorStruct': '{region}: {event}, colpita la struttura {structure}.'
});
Object.assign(STRINGS.en, {
  'grief.under': 'Grief against you: {n} deaths per million blamed on your choices and on crises left to run. Above {m} armed cells can form.',
  'grief.over': 'Grief against you: {n} deaths per million, above the threshold of {m}. An armed cell may form: about {p}% a month.',
  'card.grief': 'Born of grief: {n} deaths per million that the region blames on you.',
  'card.strike1': 'Left alone, it strikes: a data centre if the region has one, otherwise a structure. Answering it takes away a third of the grief.',
  'card.strike2': 'If nobody stops it, it destroys two structures or data centres and the winner takes power. A truce takes away a third of the grief.',
  'feed.terrorDc': '{region}: {event}, a data centre destroyed.',
  'feed.terrorStruct': '{region}: {event}, the {structure} hit.'
});
