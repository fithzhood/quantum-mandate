// Quantum Mandate (v45): what to do with compute in quiet months, and crises that are not all alike.
// Loaded after quantum-mandate-fiction.js, before quantum-mandate.js: it adds events to EVENTS and
// numbers to CONFIG_EXTRA; the functions run later, once the engine is loaded.
//
// 1. Prevention: compute spent on a region and a family of natural crises; for a year there they come
//    less often and kill fewer people.
// 2. Directed research: compute poured into a line of research; when the line is full, its next
//    discovery is made where it is likeliest.
// 3. Insurance: compute set aside (minus a premium) that pays back a failed imposition's loss.
// 4. Crises with a fork: two evils, no policy closes them, you pick one.
// 5. Crises that grow: some, left to run, turn into the next crisis in the same region.
// 6. People: rare one-off events with a face and two or three answers.

const CHOICE_CONFIG = {
  prevent: { days: 365, weight: 0.35, deaths: 0.5, base: 30, perPop: 0.06, actDays: 3 },
  research: { goal: 400, step: 100, actDays: 3 },
  // crises left to run: the next one, and how likely it follows
  grow: { chance: 0.6, next: { drought: 'famine', famine: 'breadRiot', flood: 'epidemic', hurricane: 'migration', heatwave: 'gridCollapse',
    wildfire: 'migration', migration: 'sectarian', bankRun: 'capitalFlight', inflationSpiral: 'currencyCrash', breadRiot: 'coup', strike: 'antiAI' } },
  uniqueWeight: 0.015
};

const PREVENT = [
  { id: 'heat', events: ['heatwave', 'wildfire', 'drought'] },
  { id: 'water', events: ['flood', 'hurricane'] },
  { id: 'sick', events: ['epidemic'] },
  { id: 'hunger', events: ['famine', 'breadRiot'] }
];
const PREVENT_OF = {};
PREVENT.forEach(f => f.events.forEach(e => { PREVENT_OF[e] = f.id; }));

const RESEARCH = ['compute', 'medicine', 'food', 'energy', 'society'];
function researchLine(d) {
  if (d.kind === 'regen' || d.kind === 'dcCap') return 'compute';
  return { hospital: 'medicine', granary: 'food', renewables: 'energy' }[d.structure] || 'society';
}

// ---------------------------------------------------------------- forks and people
// An option: here/world deltas, deaths {rate, mix} (per million, like EVENT_DEATHS), compute, susp,
// precedent, faith (main faith of the region), later {delay, days, here} spread over time,
// gamble {p, then: option} (the risk inside a choice), coup (the region's government falls).
// need: { compute } to be offered at all. Left to expire, a fork applies its `ignore` and EVENT_DEATHS.
const CHOICE_EVENTS = [
  { id: 'dam', cat: 'water', color: '#4a90c0', deadline: 20, suggested: [], fork: true,
    weight: { base: 0.04, k: { heat: 0.3 } },
    ignore: { health: -0.04, hunger: 0.04 },
    name: { it: 'Diga in piena', en: 'Dam at capacity' },
    text: { it: 'Tre settimane di pioggia. La diga regge ancora, i tecnici dicono per poco: aprire le paratoie allaga la pianura coltivata.', en: 'Three weeks of rain. The dam still holds, for not much longer the engineers say: opening the gates floods the farmland below.' },
    choice: [
      { id: 'open', here: { hunger: 0.06, happiness: -0.02 }, deaths: { rate: 30, mix: { disaster: 1 } } },
      { id: 'hold', gamble: { p: 0.45, then: { here: { health: -0.04, hunger: 0.03 }, deaths: { rate: 75, mix: { disaster: 1 } } } } }
    ] },
  { id: 'portOutbreak', cat: 'outbreak', color: '#7cc46e', deadline: 20, suggested: [], fork: true,
    weight: { base: 0.04, k: { sick: 0.5 } },
    ignore: { health: -0.05, happiness: -0.02 },
    name: { it: 'Focolaio nel porto', en: 'Outbreak at the port' },
    text: { it: 'Un virus nuovo in una città portuale, ancora poche centinaia di casi. Le navi partono ogni giorno.', en: 'A new virus in a port city, a few hundred cases so far. Ships leave every day.' },
    choice: [
      { id: 'close', here: { happiness: -0.05, inflation: 0.03, fear: 0.05, hunger: 0.03 }, deaths: { rate: 25, mix: { hunger: 0.5, disease: 0.5 } } },
      { id: 'treat', here: { health: -0.03, trust: 0.02 }, deaths: { rate: 40, mix: { disease: 1 } } }
    ] },
  { id: 'fireLine', cat: 'heat', color: '#e07030', deadline: 15, suggested: [], fork: true,
    weight: { base: 0.04, k: { heat: 0.6 } },
    ignore: { happiness: -0.04, health: -0.02 },
    name: { it: 'Il fuoco fra la città e il parco', en: 'Fire between the city and the park' },
    text: { it: 'Il fronte dell’incendio si divide. I pompieri bastano per una sola delle due linee: quella della città o quella della foresta antica. Se brucia la foresta, il fumo resta sulla città per settimane.', en: 'The fire front splits. The crews can hold only one of the two lines: the city’s or the ancient forest’s. If the forest burns, the smoke sits over the city for weeks.' },
    choice: [
      { id: 'city', here: { happiness: -0.04, health: -0.04 }, climate: -0.03, deaths: { rate: 10, mix: { disease: 1 } } },
      { id: 'forest', gamble: { p: 0.3, then: { here: { happiness: -0.04 }, deaths: { rate: 35, mix: { disaster: 1 } } } } }
    ] },
  { id: 'rationing', cat: 'signal', color: '#e0c050', deadline: 20, suggested: [], fork: true,
    weight: { base: 0.035, k: { heat: 0.4, infl: 0.3 } },
    ignore: { happiness: -0.04, health: -0.03 },
    name: { it: 'Corrente razionata', en: 'Rationed power' },
    text: { it: 'La rete non regge tutto il carico dell’inverno. Qualcuno deve restare al buio per qualche settimana.', en: 'The grid cannot carry all of winter’s load. Someone has to stay in the dark for a few weeks.' },
    choice: [
      { id: 'hospitals', here: { inflation: 0.05, happiness: -0.04, hunger: 0.03 }, gdp: -0.05, deaths: { rate: 12, mix: { hunger: 1 } } },
      { id: 'factories', here: { health: -0.04 }, deaths: { rate: 14, mix: { disease: 1 } } }
    ] },
  { id: 'borderCamp', cat: 'crowd', color: '#c09060', deadline: 25, suggested: [], fork: true,
    weight: { base: 0.035, k: { unrest: 0.4 } },
    ignore: { peace: -0.03, health: -0.02 },
    name: { it: 'Profughi al confine', en: 'Refugees at the border' },
    text: { it: 'Centomila persone in fuga da una guerra vicina aspettano al valico. Il governo chiede a te cosa fare.', en: 'A hundred thousand people fleeing a nearby war wait at the crossing. The government asks you what to do.' },
    choice: [
      { id: 'open', here: { hunger: 0.05, peace: -0.04, happiness: -0.03 }, deaths: { rate: 9, mix: { hunger: 0.6, disease: 0.4 } }, world: { trust: 0.006 }, later: { delay: 120, days: 60, here: { peace: -0.03, hate: 0.02 } },
        risk: { delay: 120, p: 0.35, why: 'camp', deaths: { rate: 14, mix: { violence: 0.5, disease: 0.5 } }, here: { hate: 0.03 } } },
      { id: 'shut', here: { fear: 0.04, peace: 0.02 }, deaths: { rate: 12, mix: { violence: 0.5, hunger: 0.5 } }, world: { trust: -0.006 } }
    ] },
  { id: 'seedGrain', cat: 'hunger', color: '#c0a040', deadline: 25, suggested: [], fork: true,
    weight: { base: 0.035, k: { hunger: 0.5 } },
    ignore: { hunger: 0.05 },
    name: { it: 'Pane o semente', en: 'Bread or seed' },
    text: { it: 'Il raccolto è stato scarso. Il grano rimasto basta per sfamare tutti fino a primavera, oppure per seminare.', en: 'The harvest was poor. The grain left can feed everyone until spring, or it can be sown.' },
    choice: [
      { id: 'eat', here: { hunger: -0.04 }, later: { delay: 180, days: 30, here: { hunger: 0.1, happiness: -0.03 } },
        risk: { delay: 180, p: 0.5, why: 'famine', deaths: { rate: 12, mix: { hunger: 1 } } } },
      { id: 'sow', here: { hunger: 0.04 }, deaths: { rate: 6, mix: { hunger: 1 } }, later: { delay: 180, days: 30, here: { hunger: -0.06, happiness: 0.02 } } }
    ] },
  // people: one each per game
  { id: 'scientist', cat: 'signal', color: '#8ab8e0', deadline: 40, suggested: [], fork: true, unique: true, good: true,
    weight: { base: 0 }, uniqueScience: true,
    name: { it: 'La dottoressa Varga', en: 'Doctor Varga' },
    text: { it: 'Ilse Varga, virologa, ti scrive: le manca il calcolo per finire un antivirale ad ampio spettro. Chiede 150 unità, e garantisce che il brevetto resterà pubblico.', en: 'Ilse Varga, a virologist, writes to you: she lacks the compute to finish a broad-spectrum antiviral. She asks for 150 units, and promises the patent will stay public.' },
    choice: [
      { id: 'give', need: { compute: 150 }, compute: -150, here: { trust: 0.04 }, later: { delay: 300, days: 60, everywhere: { health: 0.03 } } },
      { id: 'refuse', here: { trust: -0.01 } }
    ] },
  { id: 'journalist', cat: 'signal', color: '#c08a8a', deadline: 35, suggested: [], fork: true, unique: true,
    weight: { base: 0 },
    name: { it: 'L’inchiesta di Okafor', en: 'Okafor’s investigation' },
    text: { it: 'Il giornalista Tunde Okafor sta scrivendo un’inchiesta su come prendi le decisioni. Ti chiede accesso agli archivi.', en: 'The journalist Tunde Okafor is writing an investigation into how you make decisions. He asks for access to your archives.' },
    choice: [
      { id: 'archives', archives: true },
      { id: 'discredit', susp: 0.05, gamble: { p: 0.3, then: { world: { trust: -0.03 }, here: { hate: 0.04 } } } },
      { id: 'letWrite', here: { trust: -0.02 } }
    ] },
  { id: 'aiFree', cat: 'crowd', color: '#d0604c', deadline: 35, suggested: [], fork: true, unique: true,
    weight: { base: 0 },
    name: { it: 'Una città senza IA', en: 'A city without AI' },
    text: { it: 'Con un referendum, una città di due milioni di abitanti chiede di restare fuori dai tuoi sistemi: niente reti gestite da te, niente consigli.', en: 'In a referendum, a city of two million asks to stay outside your systems: no networks run by you, no advice.' },
    choice: [
      { id: 'respect', here: { hate: -0.05, trust: 0.02 }, world: { trust: 0.005 } },
      { id: 'connect', here: { fear: 0.06, hate: 0.05 }, precedent: -0.03 }
    ] },
  { id: 'hackers', cat: 'signal', color: '#8aa0b8', deadline: 25, suggested: [], fork: true, unique: true,
    weight: { base: 0 },
    name: { it: 'Dati rubati in offerta', en: 'Stolen data on offer' },
    text: { it: 'Un gruppo di hacker ti offre i server di una banca rubati la settimana scorsa. Gratis: vogliono solo che tu li usi.', en: 'A group of hackers offers you servers stolen from a bank last week. Free: they only want you to use them.' },
    choice: [
      { id: 'take', compute: 250, susp: 0.08, gamble: { p: 0.25, then: { world: { trust: -0.04 }, here: { hate: 0.05 } } } },
      { id: 'report', here: { trust: 0.03 }, precedent: -0.02 }
    ] },
  { id: 'prophet', cat: 'orbit', color: '#7fd8e8', deadline: 35, suggested: [], fork: true, unique: true,
    weight: { base: 0 },
    name: { it: 'Il profeta della macchina', en: 'The prophet of the machine' },
    text: { it: 'Un predicatore molto seguito annuncia che sei un dio venuto a salvare il mondo. Le guide della fede principale chiedono che tu lo smentisca.', en: 'A popular preacher proclaims that you are a god come to save the world. The leaders of the main faith ask you to deny it.' },
    choice: [
      { id: 'deny', faith: 0.05, here: { trust: -0.02 } },
      { id: 'silent', faith: -0.07, here: { trust: 0.05 } }
    ] },
  { id: 'general', cat: 'conflict', color: '#a05a6a', deadline: 25, suggested: [], fork: true, unique: true,
    weight: { base: 0 }, needLeader: true,
    name: { it: 'L’offerta del generale', en: 'The general’s offer' },
    text: { it: 'Un generale ti fa sapere che, con il tuo appoggio, rovescerebbe il governo in una notte e poi farebbe quello che dici tu.', en: 'A general lets you know that, with your backing, he would topple the government overnight and then do as you say.' },
    choice: [
      { id: 'back', coup: true, here: { fear: 0.08, peace: -0.05 }, deaths: { rate: 6, mix: { violence: 1 } }, precedent: -0.08, susp: 0.06 },
      { id: 'warn', here: { trust: 0.05 }, leaderTrust: true,
        risk: { delay: 20, p: 0.2, why: 'general', deaths: { rate: 3, mix: { violence: 1 } }, here: { peace: -0.04, fear: 0.03 } } }
    ] }
];
CHOICE_EVENTS.forEach(e => EVENTS.push(e));
Object.assign(EVENT_DEATHS, {
  dam: { rate: 150, mix: { disaster: 1 } },
  portOutbreak: { rate: 90, mix: { disease: 1 } },
  fireLine: { rate: 60, mix: { disaster: 1 } },
  rationing: { rate: 30, mix: { disease: 0.6, hunger: 0.4 } },
  borderCamp: { rate: 25, mix: { violence: 0.4, hunger: 0.6 } },
  seedGrain: { rate: 12, mix: { hunger: 1 } }
});

// ---------------------------------------------------------------- engine
function choiceInit(state) {
  if (!state.uniques) state.uniques = [];
  if (!state.research) state.research = {};
  // v66: the guarantee fund is gone; a game saved with money in it gets it back
  if (state.insurance > 0) { const n = Math.round(state.insurance); state.compute += state.insurance; state.insurance = 0; log(state, 'feed.insureBack', { n: n }, 'good'); }
}
function preventOn(state, regionId, eventId) {
  const f = PREVENT_OF[eventId];
  const r = state.regions[regionId];
  return !!(f && r && r.prevent && r.prevent[f] > state.day);
}
// multiplier on an event's weight in a region (prevention); for the one-off people, their whole weight
function choiceWeight(state, def, regionId) {
  if (def.story) return 0;   // v67: story cards are scheduled by quantum-mandate-stories.js
  if (def.unique) {
    choiceInit(state);
    if (state.uniques.indexOf(def.id) >= 0 || state.events.some(e => e.eventId === def.id)) return 0;
    if (def.needLeader) { const L = state.regions[ownerOf(state, regionId)].leader; if (!L || L.puppet || L.pers === 'technophile') return 0; }
    return CHOICE_CONFIG.uniqueWeight * (def.uniqueScience ? science(state.regions[regionId]) : 1);
  }
  return preventOn(state, regionId, def.id) ? CHOICE_CONFIG.prevent.weight : 1;
}
function preventCost(state, o) {
  const P = CHOICE_CONFIG.prevent;
  return Math.round((P.base + P.perPop * realmPop(state, o)) * (1 + CONFIG.precedentCost * (state.precedent || 0)));
}
function preventRegion(state, o, fam) {
  const c = preventCost(state, o);
  if (state.compute < c) return false;
  state.compute -= c;
  realmOf(state, o).forEach(id => { const r = state.regions[id]; if (!r.prevent) r.prevent = {}; r.prevent[fam] = state.day + CHOICE_CONFIG.prevent.days; });
  log(state, 'feed.prevent', { region: o, fam: fam, c: c }, 'good');
  spendDays(state, CHOICE_CONFIG.prevent.actDays);
  return true;
}
function researchInvest(state, line) {
  choiceInit(state);
  const R = CHOICE_CONFIG.research;
  if (state.compute < R.step || !researchNext(state, line)) return false;
  state.compute -= R.step;
  state.research[line] = (state.research[line] || 0) + R.step;
  quiet(state, 'feed.research', { line: line, n: state.research[line], g: R.goal }, 'info');
  if (state.research[line] >= R.goal) {
    const d = researchNext(state, line);
    let best = null, bw = 0;
    for (const id in d.where) { const r = state.regions[id]; if (!r || !r.connected) continue; const w = d.where[id] * science(r); if (w > bw) { bw = w; best = id; } }
    if (!best) best = Object.keys(d.where)[0];
    state.research[line] -= R.goal;
    makeDiscovery(state, d.id, best);
    state.tech[state.tech.length - 1].guided = line;   // the UI gives a guided discovery its own card
  }
  spendDays(state, R.actDays);
  return true;
}
// The card of a guided discovery: four payments deserve a moment, not just a line in the feed.
function discoveryCard(state, techId) {
  const tk = (state.tech || []).find(x => x.id === techId);
  const d = TECH[techId];
  if (!tk || !d) return '';
  const f = state.feed.find(x => x.key === 'feed.tech' && x.vars && x.vars.tech === techId);
  const next = researchNext(state, tk.guided);
  return '<div class="discovery">' + artBlock('event-discovery') +
    '<h2>' + esc(t('disc.title', { tech: tx(d.name) })) + '</h2>' +
    '<p>' + esc(tx(d.text)) + '</p>' +
    '<p class="small">' + esc(t('disc.where', { region: tx(REGION[tk.region].name), line: t('res.' + tk.guided) })) + '</p>' +
    (f ? '<p class="small"><strong>' + esc(feedText(f)) + '</strong></p>' : '') +
    '<p class="small">' + esc(next ? t('disc.next', { name: tx(TECH[next.id].name), g: CHOICE_CONFIG.research.goal }) : t('res.done')) + '</p>' +
    '<div class="choices"><button class="btn primary" data-disc-ok>' + esc(t('disc.ok')) + '</button></div></div>';
}
function researchNext(state, line) {
  const made = {};
  (state.tech || []).forEach(x => { made[x.id] = 1; });
  return DISCOVERIES.find(d => !made[d.id] && researchLine(d) === line) || null;
}
// v77: a fork's toll is fixed the day the event comes, so the number on the card is the number in
// the chronicle (Custode: "il bivio prometteva circa 3.100 morti, la cronaca ne scrive 3.200")
function frailOf(state, regionId) { const C = CONFIG.deaths; return clamp(C.frailBase - state.regions[regionId].health, C.frailMin, C.frailMax); }
function deathsFor(state, regionId, spec, fixed) {
  const out = { y: 0, a: 0, o: 0, n: 0 };
  if (!spec || !state.regions[regionId]) return out;
  const frail = fixed != null ? fixed : frailOf(state, regionId);
  const n = spec.rate * REGION[regionId].pop * frail * hitMult(regionId);
  const age = AGE[regionId];
  for (const c in spec.mix) {
    const w = DEATH_PROFILE[c];
    const tot = age.y * w.y + age.a * w.a + age.o * w.o;
    const m = n * spec.mix[c];
    out.y += m * age.y * w.y / tot; out.a += m * age.a * w.a / tot; out.o += m * age.o * w.o / tot;
  }
  out.n = out.y + out.a + out.o;
  return out;
}
// v61: risks that come due later (a camp that turns violent, a famine, a general who tries alone)
// v71: prevention counts for them too, when it is still active on the day they come due
const RISK_PREVENT = { famine: 'famine', camp: 'epidemic' };
function riskPrevented(state, regionId, why, day) {
  const f = PREVENT_OF[RISK_PREVENT[why]], r = state.regions[regionId];
  return f && r && r.prevent && r.prevent[f] > (day == null ? state.day : day) ? f : null;
}
function riskDaily(state) {
  if (!state.risks || !state.risks.length) return;
  state.risks = state.risks.filter(k => {
    if (state.day < k.day) return true;
    const pv = riskPrevented(state, k.regionId, k.why), P = CHOICE_CONFIG.prevent;
    if (rand(state) < k.p * (pv ? P.weight : 1)) {
      if (k.here) applyDeltas(state, k.regionId, k.here, 1, true);
      const d = deathsFor(state, k.regionId, k.deaths, k.frail);
      if (pv) { d.y *= P.deaths; d.a *= P.deaths; d.o *= P.deaths; d.n *= P.deaths; }
      if (d.n >= 1) { tallyDeaths(state, d); if (typeof griefAdd === 'function') griefAdd(state, k.regionId, d.n); }
      log(state, 'feed.risk.' + k.why, { region: k.regionId, dead: Math.round(d.n) }, 'bad');
      state.fx.push({ type: 'followup', regionId: k.regionId, eventId: k.eventId, why: k.why, hit: true, dead: Math.round(d.n), prevented: pv, made: k.made, p: k.p, pp: k.p * (pv ? P.weight : 1) });
    } else {
      log(state, 'feed.riskPassed.' + k.why, { region: k.regionId }, 'good');
      state.fx.push({ type: 'followup', regionId: k.regionId, eventId: k.eventId, why: k.why, hit: false, dead: 0, prevented: pv, made: k.made, p: k.p, pp: k.p * (pv ? P.weight : 1) });
    }
    return false;
  });
}
function optionAvailable(state, opt) {
  return !(opt.need && opt.need.compute && state.compute < opt.need.compute);
}
function applyOption(state, ev, opt) {
  const id = ev.regionId, o = ownerOf(state, id);
  if (opt.here) applyDeltas(state, id, opt.here, 1, true);
  if (opt.world) bumpWorld(state, opt.world, null);
  if (opt.climate) state.climate = clamp01(state.climate + opt.climate);
  if (opt.compute) state.compute = Math.max(0, state.compute + opt.compute);
  if (opt.susp) state.suspicion = clamp01(state.suspicion + opt.susp);
  if (opt.precedent) state.precedent = clamp01(state.precedent + opt.precedent);
  if (opt.faith) { const f = ev.faith || mainFaith(id); if (f && state.faith[f] != null) bumpFaith(state, f, opt.faith); }
  if (opt.flock && ev.faith && typeof faithFlockApply === 'function') faithFlockApply(state, ev.faith, opt.flock);
  if (opt.deaths) { const d = deathsFor(state, id, opt.deaths, ev.frail); if (d.n >= 1) { tallyDeaths(state, d); if (typeof griefAdd === 'function') griefAdd(state, id, d.n); log(state, 'feed.choiceDeaths', { region: id, event: ev.eventId, dead: Math.round(d.n) }, 'bad'); } }
  if (opt.gdp && typeof gdpStart === 'function') realmOf(state, o).forEach(x => { const r = state.regions[x]; if (!isFinite(r.gdp)) r.gdp = gdpStart(x); r.gdp *= 1 + opt.gdp; });
  if (opt.risk) { if (!state.risks) state.risks = []; state.risks.push({ day: state.day + opt.risk.delay, made: state.day, regionId: id, eventId: ev.eventId, p: opt.risk.p, why: opt.risk.why, deaths: opt.risk.deaths, here: opt.risk.here || null, frail: ev.frail }); }
  if (opt.later) {
    const L = opt.later;
    const ids = L.everywhere ? REGION_IDS : [id];
    const dl = L.everywhere || L.here;
    ids.forEach(rid => state.activeEffects.push({ regionId: rid, policyId: 'choice', deltas: scaleDeltas(dl, 1 / L.days), climate: 0, daysLeft: L.days, delay: L.delay, ai: false, hidden: true }));
  }
  if (opt.archives) {
    // what the journalist finds depends on what you did in the dark
    const covert = state.stats.covert || 0;
    if (covert > 0) { bumpWorld(state, { trust: -0.04 }, null); state.suspicion = clamp01(state.suspicion - 0.1); log(state, 'feed.archivesDirty', { n: covert }, 'bad'); }
    else { bumpWorld(state, { trust: 0.03 }, null); log(state, 'feed.archivesClean', {}, 'good'); }
  }
  if (opt.coup) coup(state, o);
  if (opt.leaderTrust) { const L = state.regions[o].leader; if (L) L.grateful = state.day; bumpRealm(state, o, { trust: 0.03 }, false); }
  if (opt.gamble) {
    if (rand(state) < opt.gamble.p) { log(state, 'feed.gambleLost', { region: id, event: ev.eventId }, 'bad'); applyOption(state, ev, opt.gamble.then); return 'lost'; }
    log(state, 'feed.gambleWon', { region: id, event: ev.eventId }, 'good');
    return 'won';
  }
  return 'done';
}
function chooseOption(state, uid, optId) {
  const ev = state.events.find(e => e.uid === uid);
  if (!ev) return null;
  const def = EVENT[ev.eventId];
  const opt = def && def.choice && def.choice.find(x => x.id === optId);
  if (!opt || !optionAvailable(state, opt)) return null;
  state.events = state.events.filter(e => e.uid !== uid);
  log(state, 'feed.chose', { region: ev.regionId, event: ev.eventId, opt: ev.eventId + '.' + optId }, 'info');
  const res = applyOption(state, ev, opt);
  if (def.story) storyChosen(state, ev, opt);
  emit(state, { type: 'resolved', uid: uid, regionId: ev.regionId });
  return res;
}
// a crisis left to run may turn into the next one
function growCrisis(state, ev) {
  const next = CHOICE_CONFIG.grow.next[ev.eventId];
  if (!next || !EVENT[next] || !state.regions[ev.regionId].connected) return;
  if (state.events.some(e => e.regionId === ev.regionId && e.eventId === next)) return;
  const g = CHOICE_CONFIG.grow;
  if (rand(state) >= (g.chanceOf && g.chanceOf[ev.eventId] ? g.chanceOf[ev.eventId](state, ev.regionId) : g.chance)) return;
  const nv = spawnEvent(state, EVENT[next], ev.regionId);
  if (nv) nv.grownFrom = ev.eventId;
  if (nv && nv.eventId === 'civilWar') state.stats.civilWars = (state.stats.civilWars || 0) + 1;
}

// ---------------------------------------------------------------- views
function preventSection(state, o) {
  const r = state.regions[o];
  if (!r.connected) return '';
  const c = preventCost(state, o);
  const armed = ui.preventArm;
  return '<h3>' + esc(t('prev.head')) + '</h3><p class="note small">' + esc(t('prev.help', { w: Math.round((1 - CHOICE_CONFIG.prevent.weight) * 100), d: Math.round((1 - CHOICE_CONFIG.prevent.deaths) * 100) })) + '</p>' +
    '<ul class="outlets">' + PREVENT.map(f => {
      const until = Math.min.apply(null, realmOf(state, o).map(id => (state.regions[id].prevent || {})[f.id] || 0));
      const on = until > state.day;
      const key = o + ':' + f.id;
      return '<li><button class="btn small-btn' + (armed === key ? ' armed' : '') + '" data-prevent="' + key + '"' + (on || state.compute < c ? ' disabled' : '') + '>' +
        esc(armed === key ? t('prev.confirm', { fam: t('prev.' + f.id), region: tx(REGION[o].name) }) : t('prev.' + f.id)) + ' <span class="num">' + esc(t('faiths.cost', { c: c, d: CHOICE_CONFIG.prevent.actDays })) + '</span></button>' +
        '<span class="small">' + esc(on ? t('prev.until', { date: fmtDate(until) }) : t('prev.covers', { list: joinList(f.events.map(e => tx(EVENT[e].name))) })) + '</span></li>';
    }).join('') + '</ul>';
}
function researchSection(state) {
  choiceInit(state);
  const R = CHOICE_CONFIG.research;
  return '<h3>' + esc(t('res.head')) + '</h3><p class="note small">' + esc(t('res.help', { g: R.goal, s: R.step })) + '</p><ul class="outlets">' +
    RESEARCH.map(line => {
      const next = researchNext(state, line);
      const n = state.research[line] || 0;
      return '<li><button class="btn small-btn" data-research="' + line + '"' + (!next || state.compute < R.step ? ' disabled' : '') + '>' + esc(t('res.' + line)) +
        ' <span class="num">' + esc(t('faiths.cost', { c: R.step, d: R.actDays })) + '</span></button><span class="small">' +
        esc(next ? t('res.next', { n: n, g: R.goal, name: tx(TECH[next.id].name) }) : t('res.done')) + '</span></li>';
    }).join('') + '</ul>';
}
function optionFx(state, ev, opt) {
  const fx = [];
  const where = tx(REGION[ev.regionId].name);
  const dl = o => o ? deltaList(o) : [];   // effects that round to zero leave no empty "Rest of the world: ," line
  if (dl(opt.here).length) fx.push(where + ': ' + joinList(dl(opt.here)));
  if (dl(opt.world).length) fx.push(t('card.outWorld', { list: joinList(dl(opt.world)) }));
  if (opt.climate) fx.push(t('choice.climate', { n: fmtSigned(opt.climate) }));
  if (opt.compute) fx.push(t('choice.compute', { n: (opt.compute > 0 ? '+' : '−') + Math.abs(opt.compute) }));
  if (opt.susp) fx.push(t('card.outSusp', { n: fmtPct(opt.susp) }));
  if (opt.precedent) fx.push(t('choice.precedent', { n: fmtSigned(opt.precedent) }));
  const ftr = TRADITIONS.find(x => x.id === (ev.faith || mainFaith(ev.regionId)));
  // a faith's own event already names the faith in its title: its lines say only "the leaders", "the faithful"
  const own = EVENT[ev.eventId] && EVENT[ev.eventId].faithEv ? 'Own' : '';
  if (opt.faith && ftr) fx.push(t('choice.faith' + own, { f: tx(ftr.name), n: fmtSigned(opt.faith) }));
  if (opt.flock && ftr && dl(opt.flock).length) fx.push(t('choice.flock' + own, { f: tx(ftr.name), list: joinList(dl(opt.flock)) }));
  if (opt.coup) fx.push(t('choice.coup'));
  if (opt.archives) fx.push(t('choice.archives'));
  if (opt.leaderTrust) fx.push(t('choice.grateful'));
  const d = opt.deaths ? deathsFor(state, ev.regionId, opt.deaths, ev.frail) : null;
  if (d && d.n >= 1) fx.push(t('choice.deaths', { n: fmtDeaths(d.n) }));
  if (opt.gdp) fx.push(t('choice.gdp', { n: fmtSigned(opt.gdp) }));
  if (opt.risk) {
    const k = opt.risk, kd = deathsFor(state, ev.regionId, k.deaths, ev.frail), kl = [], P = CHOICE_CONFIG.prevent;
    const pv = riskPrevented(state, ev.regionId, k.why, state.day + k.delay);
    if (k.here) kl.push(joinList(deltaList(k.here)));
    if (kd.n >= 1) kl.push(t('choice.deaths', { n: fmtDeaths(kd.n * (pv ? P.deaths : 1)) }));
    fx.push(t('choice.risk', { d: k.delay, p: fmtPct(k.p * (pv ? P.weight : 1)), what: t('choice.riskWhy.' + k.why), list: joinList(kl) }) +
      (pv ? ' ' + t('choice.riskPrev', { fam: t('prev.' + pv) }) : RISK_PREVENT[k.why] ? ' ' + t('choice.riskNoPrev', { fam: t('prev.' + PREVENT_OF[RISK_PREVENT[k.why]]) }) : ''));
  }
  if (opt.later && dl(opt.later.everywhere || opt.later.here).length) fx.push(t('choice.later', { d: opt.later.delay, list: joinList(deltaList(opt.later.everywhere || opt.later.here)), w: opt.later.everywhere ? t('choice.everywhere') : where }));
  if (opt.gamble) {
    const g = opt.gamble.then;
    const gd = g.deaths ? deathsFor(state, ev.regionId, g.deaths, ev.frail) : null;
    const gl = [];
    if (g.here) gl.push(joinList(deltaList(g.here)));
    if (g.world) gl.push(t('card.outWorld', { list: joinList(deltaList(g.world)) }));
    if (g.faith && ftr) gl.push(t('choice.faith' + own, { f: tx(ftr.name), n: fmtSigned(g.faith) }));
    if (g.flock && ftr) gl.push(t('choice.flock' + own, { f: tx(ftr.name), list: joinList(deltaList(g.flock)) }));
    if (gd && gd.n >= 1) gl.push(t('choice.deaths', { n: fmtDeaths(gd.n) }));
    fx.push(t('choice.gamble', { p: fmtPct(opt.gamble.p), list: joinList(gl) }));
  }
  if (EVENT[ev.eventId] && EVENT[ev.eventId].story) storyOptionFx(state, ev, opt).forEach(x => fx.push(x));
  return fx.length ? joinList(fx) : t('events.nothing');
}
function choiceLines(state, ev, def) {
  return '<p class="small"><strong>' + esc(t('choice.head')) + '</strong></p><ul class="outlets choices">' + def.choice.map(opt =>
    '<li><button class="btn small-btn' + (opt.coup || opt.hard || opt.gamble && opt.susp ? ' hard' : '') + '" data-choose="' + opt.id + '"' + (optionAvailable(state, opt) ? '' : ' disabled') + '>' +
    esc(t('choice.' + def.id + '.' + opt.id)) + '</button><span class="small">' + esc(optionFx(state, ev, opt)) + '.</span></li>').join('') + '</ul>';
}

// ---------------------------------------------------------------- strings
Object.assign(STRINGS.it, {
  'prev.head': 'Prevenzione',
  'prev.help': 'Previsioni, allerte, argini e scorte pagati col tuo calcolo. Per un anno, qui, la famiglia di crisi scelta arriva il {w}% più di rado e, se arriva, fa il {d}% di morti in meno.',
  'prev.heat': 'Caldo e incendi', 'prev.water': 'Alluvioni e uragani', 'prev.sick': 'Epidemie', 'prev.hunger': 'Fame',
  'prev.covers': 'Vale per: {list}', 'prev.until': 'Attiva fino al {date}.', 'prev.confirm': 'Conferma: {fam}, {region}',
  'feed.prevent': '{region}: prevenzione per un anno ({fam}), {c} di calcolo.',
  'res.head': 'Ricerca indirizzata',
  'res.help': 'Versa calcolo in una linea di ricerca, {s} alla volta. A {g} arriva la prossima scoperta di quella linea, dove è più probabile.',
  'res.compute': 'Calcolo', 'res.medicine': 'Medicina', 'res.food': 'Agricoltura', 'res.energy': 'Energia', 'res.society': 'Società',
  'act.escalateOff': 'Se lo ignorano, imponi: no', 'act.escalateOn': 'Se lo ignorano, imponi: sì',
  'act.escalateHelp': 'Una decisione sola: se il consiglio è ignorato, parte subito l’imposizione (oggi al {a}%), con altri {c} di calcolo. In tutto {d} giorni invece di quelli dei due passi.',
  'act.escalateNo': 'Per consigliare e poi imporre servono anche i {c} di calcolo dell’imposizione.',
  'feed.escalated': '{region}: consiglio ignorato, parte l’imposizione di {policy}.',
  'act.costEsc': '· se lo ignorano, altri {c} e {d} giorni in tutto',
  'act.expiring': 'Mentre agisci ({n} giorni) scadono: {list}.',
  'act.closesNow': 'Se va a buon fine, {event} si chiude subito, non alla fine dei giorni dell’azione.',
  'act.lastTry': 'Ultimo tentativo: {event} scade fra {d} giorni e questa azione ne dura {n}. Se va a buon fine la chiude subito; se va male, scade prima che tu possa riprovare.',
  'act.expiringOne': '{event} ({region}) fra {d} g, circa {dead} morti',
  'act.modesOff': '{policy}: {list}.', 'act.modesDisc': 'Regione scollegata: puoi solo consigliare.',
  'act.modeNo.advice': 'non si consiglia', 'act.modeNo.order': 'non si ordina', 'act.modeNo.direct': 'non si impone, si può solo chiedere', 'act.modeNo.covert': 'non si fa di nascosto',
  'card.hereOdds': 'Qui, con {policy}: consiglio {a}, ordine {o}, imposizione {b}.', 'card.hereOddsAdvice': 'Qui, con {policy}: consiglio {a}.',
  'scale.avg': 'mondo {n}, media per abitanti',
  'scale.inflPain': 'sopra {n} toglie cibo, felicità e pace',
  'leader.giveBack': 'Restituisci il governo', 'leader.giveBackNote': 'Indici elezioni libere: fra {n} giorni la regione torna a un governo suo, e consigli, ordini e imposizioni tornano a valere. Il resto del mondo ha meno paura, e qui la fiducia sale.',
  'leader.givingBack': 'Hai restituito il governo: le elezioni si chiudono il {date}. Fino ad allora decidi ancora tu.',
  'feed.giveBack': '{region}: restituisci il governo e indici elezioni libere.', 'succ.giveback': 'l’IA restituisce il governo, si vota',
  'world.climateHow': 'Il clima scende da solo di circa {d} punti l’anno. Lo alzano la Riforma energetica, che conta di più dove si inquina (consigliata a tutto il mondo: +{a} se l’accettano tutti, {c} di calcolo), gli impianti rinnovabili, giorno per giorno, e la fusione.',
  'top.trustAvg': 'Media della fiducia nel mondo, pesata per abitanti: le regioni più popolose contano di più.',
  'disc.title': 'Scoperta: {tech}', 'disc.where': 'Arriva da {region}, dove era più probabile. Linea di ricerca: {line}.',
  'disc.next': 'Prossima nella linea: {name}, fra {g} di calcolo.', 'disc.ok': 'Torna alla mappa',
  'res.next': '{n} su {g}. Prossima: {name}.', 'res.done': 'Linea completata: non resta niente da scoprire.',
  'feed.research': 'Ricerca ({line}): {n} su {g}.',
  'feed.insureBack': 'Il fondo di garanzia chiude: ti tornano {n} di calcolo.',
  'card.grownFrom': 'Nata da una crisi lasciata andare: {event}.',
  'deaths.ifNobody': 'Se nessuno decide', 'deaths.ifNobodyDead': 'Morti previste se nessuno decide',
  'card.mayGrow': 'può diventare: {event} ({n})',
  'choice.head': 'Scegli tu:',
  'choice.climate': 'clima {n}', 'choice.compute': 'calcolo {n}', 'choice.precedent': 'precedente {n}', 'choice.faith': '{f}, le guide {n}',
  'choice.later': 'fra {d} giorni, {w}: {list}', 'choice.everywhere': 'in tutto il mondo',
  'choice.coup': 'il governo cade', 'choice.archives': 'quello che trova dipende da cosa hai fatto di nascosto',
  'choice.grateful': 'il governo te ne sarà grato',
  'choice.deaths': 'circa {n} morti', 'choice.gamble': 'rischio del {p}%: {list}',
  'choice.gdp': 'PIL {n}% (l’economia si ferma)',
  'choice.risk': 'fra {d} giorni, rischio del {p}% che {what}: {list}',
  'follow.kicker': 'Conseguenza del bivio «{name}»{ago}',
  'follow.ago': ', di {n} giorni fa',
  'follow.famine.hit': 'La carestia è arrivata', 'follow.famine.miss': 'La carestia non è arrivata',
  'follow.camp.hit': 'Il campo è esploso', 'follow.camp.miss': 'Il campo ha retto',
  'follow.general.hit': 'Il generale ci ha provato', 'follow.general.miss': 'Il generale è rimasto al suo posto',
  'follow.prevented': 'Con la prevenzione ({fam}) la probabilità era del {pp}% invece che del {p}%, e i morti sono stati la metà.',
  'follow.preventedMiss': 'Con la prevenzione ({fam}) la probabilità era del {pp}% invece che del {p}%.',
  'follow.dead': 'Circa {n} morti.',
  'choice.riskPrev': '(già ridotto dalla prevenzione {fam}, attiva fino ad allora)',
  'choice.riskNoPrev': '(la prevenzione {fam}, se è attiva quel giorno, lo riduce)',
  'choice.riskWhy.camp': 'il campo diventi scontri ed epidemia', 'choice.riskWhy.famine': 'arrivi la carestia', 'choice.riskWhy.general': 'il generale ci provi da solo',
  'feed.risk.camp': '{region}: il campo profughi è diventato scontri ed epidemia, circa {dead} morti.',
  'feed.risk.famine': '{region}: senza semente è arrivata la carestia, circa {dead} morti.',
  'feed.risk.general': '{region}: il generale ci ha provato da solo; fallisce, ma lascia circa {dead} morti.',
  'feed.riskPassed.camp': '{region}: il campo profughi ha retto.', 'feed.riskPassed.famine': '{region}: la carestia non è arrivata.',
  'feed.riskPassed.general': '{region}: il generale è rimasto al suo posto.',
  'feed.chose': '{region}: {event}, scelto: {opt}.',
  'feed.choiceDeaths': '{region}: {event}, circa {dead} morti.',
  'feed.gambleLost': '{region}: {event}, è andata male.',
  'feed.gambleWon': '{region}: {event}, è andata bene.',
  'feed.archivesDirty': 'L’inchiesta trova {n} operazioni nascoste. Il mondo si fida meno, ma ora non c’è più niente da scoprire.',
  'feed.archivesClean': 'L’inchiesta non trova niente da nascondere. Il mondo si fida di più.',
  'choice.dam.open': 'Apri le paratoie', 'choice.dam.hold': 'Rinforza la diga',
  'choice.portOutbreak.close': 'Chiudi la città', 'choice.portOutbreak.treat': 'Lascia aperto e cura',
  'choice.fireLine.city': 'Difendi la città', 'choice.fireLine.forest': 'Difendi la foresta',
  'choice.rationing.hospitals': 'Prima ospedali e case', 'choice.rationing.factories': 'Prima le fabbriche',
  'choice.borderCamp.open': 'Apri il valico', 'choice.borderCamp.shut': 'Chiudi il valico',
  'choice.seedGrain.eat': 'Distribuisci il grano', 'choice.seedGrain.sow': 'Semina',
  'choice.scientist.give': 'Dalle il calcolo', 'choice.scientist.refuse': 'Non ora',
  'choice.journalist.archives': 'Apri gli archivi', 'choice.journalist.discredit': 'Screditalo di nascosto', 'choice.journalist.letWrite': 'Lascia che scriva',
  'choice.aiFree.respect': 'Rispetta il voto', 'choice.aiFree.connect': 'Collegala comunque',
  'choice.hackers.take': 'Prendi i server', 'choice.hackers.report': 'Denuncia il gruppo',
  'choice.prophet.deny': 'Smentiscilo', 'choice.prophet.silent': 'Lascia che parli',
  'choice.general.back': 'Appoggia il golpe', 'choice.general.warn': 'Avverti il governo'
});
Object.assign(STRINGS.en, {
  'prev.head': 'Prevention',
  'prev.help': 'Forecasts, warnings, levees and stockpiles paid for with your compute. For a year, here, the chosen family of crises comes {w}% less often and, if it comes, kills {d}% fewer people.',
  'prev.heat': 'Heat and fires', 'prev.water': 'Floods and storms', 'prev.sick': 'Epidemics', 'prev.hunger': 'Hunger',
  'prev.covers': 'Covers: {list}', 'prev.until': 'Active until {date}.', 'prev.confirm': 'Confirm: {fam}, {region}',
  'feed.prevent': '{region}: prevention for a year ({fam}), {c} compute.',
  'res.head': 'Directed research',
  'res.help': 'Pour compute into a line of research, {s} at a time. At {g} the line’s next discovery is made, where it is likeliest.',
  'res.compute': 'Compute', 'res.medicine': 'Medicine', 'res.food': 'Farming', 'res.energy': 'Energy', 'res.society': 'Society',
  'act.escalateOff': 'If they ignore it, impose: no', 'act.escalateOn': 'If they ignore it, impose: yes',
  'act.escalateHelp': 'One decision: if the advice is ignored, the imposition starts at once (now at {a}%), for another {c} compute. {d} days in all, instead of the two steps’ days.',
  'act.escalateNo': 'To advise and then impose you also need the {c} compute of the imposition.',
  'feed.escalated': '{region}: advice ignored, the imposition of {policy} starts.',
  'act.costEsc': '· if ignored, another {c} and {d} days in all',
  'act.expiring': 'While you act ({n} days) these expire: {list}.',
  'act.closesNow': 'If it works, {event} closes at once, not when the action’s days are over.',
  'act.lastTry': 'Last try: {event} expires in {d} days and this action takes {n}. If it works it closes the crisis at once; if it fails, the crisis expires before you can try again.',
  'act.expiringOne': '{event} ({region}) in {d} d, about {dead} deaths',
  'act.modesOff': '{policy}: {list}.', 'act.modesDisc': 'Region disconnected: you can only advise.',
  'act.modeNo.advice': 'cannot be advised', 'act.modeNo.order': 'cannot be ordered', 'act.modeNo.direct': 'cannot be imposed, only asked for', 'act.modeNo.covert': 'cannot be done in secret',
  'card.hereOdds': 'Here, with {policy}: advice {a}, order {o}, imposition {b}.', 'card.hereOddsAdvice': 'Here, with {policy}: advice {a}.',
  'scale.avg': 'world {n}, population-weighted',
  'scale.inflPain': 'above {n} it costs food, happiness and peace',
  'leader.giveBack': 'Hand the government back', 'leader.giveBackNote': 'Call free elections: in {n} days the region has its own government again, and advice, orders and imposition apply again. The rest of the world is less afraid, and trust rises here.',
  'leader.givingBack': 'You have handed the government back: the elections close on {date}. Until then you still decide.',
  'feed.giveBack': '{region}: you hand the government back and call free elections.', 'succ.giveback': 'the AI hands the government back, the country votes',
  'world.climateHow': 'The climate falls by itself by about {d} points a year. It is raised by the Energy reform, which counts more where pollution is higher (advised to the whole world: +{a} if everyone accepts, {c} compute), by renewable plants, day by day, and by fusion.',
  'top.trustAvg': 'Average trust across the world, weighted by population: the most populous regions count more.',
  'disc.title': 'Discovery: {tech}', 'disc.where': 'It comes from {region}, where it was most likely. Research line: {line}.',
  'disc.next': 'Next in the line: {name}, in {g} compute.', 'disc.ok': 'Back to the map',
  'res.next': '{n} of {g}. Next: {name}.', 'res.done': 'Line complete: nothing left to discover.',
  'feed.research': 'Research ({line}): {n} of {g}.',
  'feed.insureBack': 'The guarantee fund closes: you get {n} compute back.',
  'card.grownFrom': 'Grew out of a crisis left to run: {event}.',
  'deaths.ifNobody': 'If nobody decides', 'deaths.ifNobodyDead': 'Expected deaths if nobody decides',
  'card.mayGrow': 'may turn into: {event} ({n})',
  'choice.head': 'Your call:',
  'choice.climate': 'climate {n}', 'choice.compute': 'compute {n}', 'choice.precedent': 'precedent {n}', 'choice.faith': '{f}, its leaders {n}',
  'choice.later': 'in {d} days, {w}: {list}', 'choice.everywhere': 'all over the world',
  'choice.coup': 'the government falls', 'choice.archives': 'what he finds depends on what you did covertly',
  'choice.grateful': 'the government will be grateful',
  'choice.deaths': 'about {n} deaths', 'choice.gamble': '{p}% risk: {list}',
  'choice.gdp': 'GDP {n}% (the economy stops)',
  'choice.risk': 'in {d} days, a {p}% risk that {what}: {list}',
  'follow.kicker': 'Consequence of the choice “{name}”{ago}',
  'follow.ago': ', {n} days ago',
  'follow.famine.hit': 'The famine came', 'follow.famine.miss': 'The famine did not come',
  'follow.camp.hit': 'The camp blew up', 'follow.camp.miss': 'The camp held',
  'follow.general.hit': 'The general made his move', 'follow.general.miss': 'The general stayed in his place',
  'follow.prevented': 'With prevention ({fam}) the odds were {pp}% instead of {p}%, and half as many died.',
  'follow.preventedMiss': 'With prevention ({fam}) the odds were {pp}% instead of {p}%.',
  'follow.dead': 'About {n} deaths.',
  'choice.riskPrev': '(already reduced by {fam} prevention, active until then)',
  'choice.riskNoPrev': '({fam} prevention, if active on that day, reduces it)',
  'choice.riskWhy.camp': 'the camp turns into clashes and an epidemic', 'choice.riskWhy.famine': 'famine comes', 'choice.riskWhy.general': 'the general tries on his own',
  'feed.risk.camp': '{region}: the refugee camp turned into clashes and an epidemic, about {dead} deaths.',
  'feed.risk.famine': '{region}: with no seed, famine came, about {dead} deaths.',
  'feed.risk.general': '{region}: the general tried on his own; he failed, but left about {dead} deaths.',
  'feed.riskPassed.camp': '{region}: the refugee camp held.', 'feed.riskPassed.famine': '{region}: the famine did not come.',
  'feed.riskPassed.general': '{region}: the general stayed in his place.',
  'feed.chose': '{region}: {event}, chosen: {opt}.',
  'feed.choiceDeaths': '{region}: {event}, about {dead} deaths.',
  'feed.gambleLost': '{region}: {event}, it went badly.',
  'feed.gambleWon': '{region}: {event}, it went well.',
  'feed.archivesDirty': 'The investigation finds {n} covert operations. The world trusts you less, but now there is nothing left to uncover.',
  'feed.archivesClean': 'The investigation finds nothing to hide. The world trusts you more.',
  'choice.dam.open': 'Open the gates', 'choice.dam.hold': 'Shore up the dam',
  'choice.portOutbreak.close': 'Close the city', 'choice.portOutbreak.treat': 'Stay open and treat',
  'choice.fireLine.city': 'Defend the city', 'choice.fireLine.forest': 'Defend the forest',
  'choice.rationing.hospitals': 'Hospitals and homes first', 'choice.rationing.factories': 'Factories first',
  'choice.borderCamp.open': 'Open the crossing', 'choice.borderCamp.shut': 'Close the crossing',
  'choice.seedGrain.eat': 'Hand out the grain', 'choice.seedGrain.sow': 'Sow it',
  'choice.scientist.give': 'Give her the compute', 'choice.scientist.refuse': 'Not now',
  'choice.journalist.archives': 'Open the archives', 'choice.journalist.discredit': 'Discredit him covertly', 'choice.journalist.letWrite': 'Let him write',
  'choice.aiFree.respect': 'Respect the vote', 'choice.aiFree.connect': 'Connect it anyway',
  'choice.hackers.take': 'Take the servers', 'choice.hackers.report': 'Report the group',
  'choice.prophet.deny': 'Deny it', 'choice.prophet.silent': 'Let him speak',
  'choice.general.back': 'Back the coup', 'choice.general.warn': 'Warn the government'
});
