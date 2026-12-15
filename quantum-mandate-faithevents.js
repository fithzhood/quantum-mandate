// Quantum Mandate: the faiths' own events (v75). Every faith, like every country, now and then
// does something that asks you for an answer: a council on you, a schism, a pilgrimage, a boycott,
// a new guide. The choices count in every region where the faith is followed, in proportion to its
// share there (`flock`), and move how its leaders see you (`faith`).
// Loaded after quantum-mandate-choices.js (it uses applyOption) and before quantum-mandate.js.

const FAITH_EV_CONFIG = {
  first: [120, 420],     // the first event of each faith, days from the start
  every: [450, 750],     // then one every so many days, per faith
  retry: 60,             // no region to hold it, or one already open: try again later
  minShare: 0.25,        // where the faith is at least this much of the country
  guideReset: 0.5,       // a new guide: the leaders' view goes this far back to where it started
  cultMiracle: 0.05      // the cult share that makes a "miracle" likely
};

// `when(a, ctx)`: the weight of the template for a faith whose leaders see you at `a` (0..1).
// ctx: { cult, hunger } averaged over the faith's regions.
const FAITH_EV_TEMPLATES = [
  { id: 'fCouncil', art: 'blessing', cat: 'crowd', color: '#b07ad0', deadline: 30, lapse: 'silent',
    when: () => 1,
    choice: [
      { id: 'address', compute: -40, faith: 0.06 },
      { id: 'silent', faith: -0.02 },
      { id: 'lobby', susp: 0.04, faith: 0.1, gamble: { p: 0.3, then: { faith: -0.14, flock: { hate: 0.03 } } } }
    ] },
  { id: 'fPilgrimage', art: 'migration', cat: 'crowd', color: '#d8c27a', deadline: 25, lapse: 'leave',
    when: a => a >= 0.4 ? 0.8 : 0.3,
    choice: [
      { id: 'escort', compute: -60, faith: 0.04, flock: { trust: 0.015 } },
      { id: 'leave', gamble: { p: 0.35, then: { here: { health: -0.04 }, faith: -0.03, deaths: { rate: 20, mix: { disease: 1 } } } } }
    ] },
  { id: 'fSchism', art: 'sectarian', cat: 'conflict', color: '#a05a6a', deadline: 30, lapse: 'ignore',
    when: (a, c) => 0.5 + (a > 0.35 && a < 0.6 ? 0.4 : 0) + c.cult * 4,
    choice: [
      { id: 'open', faith: -0.05, flock: { trust: 0.02, peace: -0.02 } },
      { id: 'mediate', compute: -50, faith: 0.03, flock: { peace: 0.015 } },
      { id: 'ignore', flock: { peace: -0.03 } }
    ] },
  { id: 'fBoycott', art: 'antiAI', cat: 'signal', color: '#c08a8a', deadline: 30, lapse: 'wait',
    when: a => a < 0.4 ? 1.6 : a < 0.5 ? 0.4 : 0,
    choice: [
      { id: 'negotiate', compute: -50, faith: 0.06 },
      { id: 'wait', flock: { trust: -0.03, hate: 0.02 } },
      { id: 'silence', hard: true, precedent: 0.02, faith: -0.08, flock: { fear: 0.05, hate: 0.03 } }
    ] },
  { id: 'fHolyYear', art: 'blessing', cat: 'crowd', color: '#d8c27a', good: true, deadline: 30, lapse: 'decline',
    when: a => a >= 0.55 ? 1.2 : a >= 0.45 ? 0.4 : 0,
    choice: [
      { id: 'support', compute: -30, faith: 0.05, flock: { peace: 0.03 } },
      { id: 'decline', faith: -0.03 }
    ] },
  { id: 'fNewGuide', art: 'newLeader', cat: 'signal', color: '#8a8fd0', deadline: 35, lapse: 'wait', guide: true,
    when: () => 0.6,
    choice: [
      { id: 'greet', faith: 0.03 },
      { id: 'court', compute: -70, faith: 0.08 },
      { id: 'wait' }
    ] },
  { id: 'fMiracle', art: 'cult', cat: 'orbit', color: '#7fd8e8', deadline: 25, lapse: 'let',
    when: (a, c) => c.cult >= FAITH_EV_CONFIG.cultMiracle ? 1.2 : 0.15,
    choice: [
      { id: 'deny', faith: 0.05 },
      { id: 'let', faith: -0.04, flock: { trust: 0.02 } },
      { id: 'claim', faith: -0.1, flock: { trust: 0.04, fear: 0.02 } }
    ] },
  { id: 'fWorks', art: 'rationing', cat: 'hunger', color: '#c8a040', deadline: 30, lapse: 'refuse',
    when: (a, c) => c.hunger > 0.35 ? 1.4 : 0.3,
    choice: [
      { id: 'give', need: { compute: 80 }, compute: -80, faith: 0.05, flock: { hunger: -0.03, health: 0.01 } },
      { id: 'refuse', faith: -0.03 }
    ] }
];

// one event per template and faith, so each card and each line of the chronicle names its faith
// (the names are read live: in an invented world the faiths have invented names)
const FAITH_EV = {};
function faithEvTrad(t) { return TRADITIONS.find(x => x.id === t); }
FAITH_EV_TEMPLATES.forEach(T => {
  TRADITIONS.forEach(tr => {
    const t = tr.id, id = T.id + '_' + t;
    const named = k => ({
      get it() { const f = faithEvTrad(t); return STRINGS.it[k].replace('{faith}', f ? f.name.it : ''); },
      get en() { const f = faithEvTrad(t); return STRINGS.en[k].replace('{faith}', f ? f.name.en : ''); }
    });
    const def = { id: id, faithEv: T.id, faithOf: t, art: T.art, cat: T.cat, color: T.color, deadline: T.deadline, good: !!T.good,
      manual: true, fork: true, suggested: [], lapse: T.lapse, weight: { base: 0 }, choice: T.choice,
      name: named('fev.' + T.id + '.name'), text: named('fev.' + T.id + '.text') };
    EVENTS.push(def);
    FAITH_EV[id] = def;
  });
});

// the faith's regions, weighed by its share there
function faithFlock(state, t) {
  return REGION_IDS.map(id => ({ id: id, w: faithOf(id)[t] || 0 })).filter(x => x.w >= 0.1);
}
function faithFlockApply(state, t, deltas) {
  faithFlock(state, t).forEach(x => { if (state.regions[x.id].connected) applyDeltas(state, x.id, scaleDeltas(deltas, x.w), 1, true); });
}
function faithEvRegion(state, t) {
  const ok = REGION_IDS.filter(id => state.regions[id].connected && (faithOf(id)[t] || 0) >= FAITH_EV_CONFIG.minShare);
  if (!ok.length) return null;
  return ok.reduce((a, b) => ((faithOf(b)[t] * REGION[b].pop) > (faithOf(a)[t] * REGION[a].pop) ? b : a));
}
function faithEvContext(state, t) {
  let cult = 0, hunger = 0, w = 0;
  faithFlock(state, t).forEach(x => { cult += x.w * cultShare(state, x.id); hunger += x.w * state.regions[x.id].hunger; w += x.w; });
  return { cult: w ? cult / w : 0, hunger: w ? hunger / w : 0 };
}
function faithEvDaily(state) {
  const C = FAITH_EV_CONFIG;
  const span = r => r[0] + Math.round(rand(state) * (r[1] - r[0]));
  if (!state.faithEv) { state.faithEv = {}; TRADITIONS.forEach(tr => { state.faithEv[tr.id] = state.day + span(C.first); }); }
  TRADITIONS.forEach(tr => {
    const t = tr.id;
    if (state.faithEv[t] == null) state.faithEv[t] = state.day + span(C.first);
    if (state.day < state.faithEv[t] || state.faith[t] == null) return;
    const region = faithEvRegion(state, t);
    if (!region || state.events.some(e => e.faith === t && EVENT[e.eventId] && EVENT[e.eventId].faithEv)) { state.faithEv[t] = state.day + C.retry; return; }
    const a = state.faith[t], ctx = faithEvContext(state, t);
    const cands = FAITH_EV_TEMPLATES.map(T => ({ T: T, w: Math.max(0, T.when(a, ctx)) })).filter(x => x.w > 0);
    let x = rand(state) * cands.reduce((s, c) => s + c.w, 0), pick = cands[cands.length - 1];
    for (const c of cands) { x -= c.w; if (x <= 0) { pick = c; break; } }
    const def = EVENT[pick.T.id + '_' + t];
    // a new guide: the leaders start over, halfway back to where they stood at the beginning
    if (pick.T.guide) state.faith[t] = clamp01(a + (CONFIG.faithStart[t] - a) * C.guideReset);
    const ev = spawnEvent(state, def, region);
    if (ev) ev.faith = t;
    state.faithEv[t] = state.day + span(C.every);
  });
}

Object.assign(STRINGS.it, {
  'choice.flock': '{f}, i fedeli: {list}',
  'fev.lapse': 'vale come «{opt}», {fx}',
  'choice.faithOwn': 'le guide {n}', 'choice.flockOwn': 'i fedeli: {list}',
  'fev.fCouncil.name': '{faith}: concilio sull’IA',
  'fev.fCouncil.text': 'Le guide della fede si riuniscono per decidere che cosa dire di te ai fedeli. Ti chiedono se vuoi parlare davanti a loro.',
  'fev.fPilgrimage.name': '{faith}: il grande pellegrinaggio',
  'fev.fPilgrimage.text': 'Milioni di fedeli in viaggio verso lo stesso luogo, nello stesso mese. Treni pieni, campi di tende, acqua che non basta.',
  'fev.fSchism.name': '{faith}: scisma',
  'fev.fSchism.text': 'La fede si spacca. Un’ala dice che sei uno strumento della provvidenza, l’altra che sei un idolo. Tutte e due aspettano di vedere da che parte stai.',
  'fev.fBoycott.name': '{faith}: boicottaggio',
  'fev.fBoycott.text': 'Le guide chiedono ai fedeli di non usare più niente che passi da te: né i servizi, né le banche, né i consigli dei governi.',
  'fev.fHolyYear.name': '{faith}: anno santo',
  'fev.fHolyYear.text': 'Le guide proclamano un anno di tregua e di perdono, e ti chiedono di sostenerlo dove la fede è forte.',
  'fev.fNewGuide.name': '{faith}: una nuova guida',
  'fev.fNewGuide.text': 'La guida della fede è morta. Chi l’ha sostituita non ha ancora detto che cosa pensa di te, e quello che le guide pensavano prima conta la metà.',
  'fev.fMiracle.name': '{faith}: un miracolo a tuo nome',
  'fev.fMiracle.text': 'Una guarigione che i medici non spiegano. I fedeli dicono che è opera tua, e le guide aspettano la tua parola.',
  'fev.fWorks.name': '{faith}: le opere chiedono aiuto',
  'fev.fWorks.text': 'Le mense e gli ospedali della fede sono al limite: la fame cresce più in fretta delle offerte. Le guide ti chiedono calcolo per la logistica.',
  'choice.fCouncil.address': 'Parla al concilio', 'choice.fCouncil.silent': 'Resta in disparte', 'choice.fCouncil.lobby': 'Lavora i delegati in segreto',
  'choice.fPilgrimage.escort': 'Organizza il viaggio', 'choice.fPilgrimage.leave': 'Lascia fare',
  'choice.fSchism.open': 'Stai con l’ala che ti accoglie', 'choice.fSchism.mediate': 'Media fra le due ali', 'choice.fSchism.ignore': 'Non intervenire',
  'choice.fBoycott.negotiate': 'Tratta con le guide', 'choice.fBoycott.wait': 'Aspetta che passi', 'choice.fBoycott.silence': 'Zittisci le guide',
  'choice.fHolyYear.support': 'Sostieni la tregua', 'choice.fHolyYear.decline': 'Declina',
  'choice.fNewGuide.greet': 'Manda un saluto', 'choice.fNewGuide.court': 'Corteggia la nuova guida', 'choice.fNewGuide.wait': 'Aspetta che parli',
  'choice.fMiracle.deny': 'Smentisci', 'choice.fMiracle.let': 'Taci', 'choice.fMiracle.claim': 'Lascia che ti adorino',
  'choice.fWorks.give': 'Dai il calcolo', 'choice.fWorks.refuse': 'Rifiuta'
});
Object.assign(STRINGS.en, {
  'choice.flock': '{f}, the faithful: {list}',
  'fev.lapse': 'counts as “{opt}”, {fx}',
  'choice.faithOwn': 'the leaders {n}', 'choice.flockOwn': 'the faithful: {list}',
  'fev.fCouncil.name': '{faith}: a council on AI',
  'fev.fCouncil.text': 'The faith’s leaders meet to decide what to tell the faithful about you. They ask whether you want to speak before them.',
  'fev.fPilgrimage.name': '{faith}: the great pilgrimage',
  'fev.fPilgrimage.text': 'Millions of faithful travelling to the same place in the same month. Packed trains, tent camps, not enough water.',
  'fev.fSchism.name': '{faith}: schism',
  'fev.fSchism.text': 'The faith splits. One wing says you are an instrument of providence, the other an idol. Both wait to see whose side you are on.',
  'fev.fBoycott.name': '{faith}: boycott',
  'fev.fBoycott.text': 'The leaders ask the faithful to stop using anything that goes through you: services, banks, the advice to governments.',
  'fev.fHolyYear.name': '{faith}: holy year',
  'fev.fHolyYear.text': 'The leaders proclaim a year of truce and forgiveness, and ask you to back it where the faith is strong.',
  'fev.fNewGuide.name': '{faith}: a new guide',
  'fev.fNewGuide.text': 'The faith’s guide has died. The successor has not yet said what they think of you, and what the leaders thought before counts half.',
  'fev.fMiracle.name': '{faith}: a miracle in your name',
  'fev.fMiracle.text': 'A healing the doctors cannot explain. The faithful say it was your doing, and the leaders wait for your word.',
  'fev.fWorks.name': '{faith}: the charities ask for help',
  'fev.fWorks.text': 'The faith’s kitchens and hospitals are at their limit: hunger grows faster than the offerings. The leaders ask you for compute for the logistics.',
  'choice.fCouncil.address': 'Address the council', 'choice.fCouncil.silent': 'Stay out of it', 'choice.fCouncil.lobby': 'Work the delegates in secret',
  'choice.fPilgrimage.escort': 'Organise the journey', 'choice.fPilgrimage.leave': 'Let it be',
  'choice.fSchism.open': 'Side with the wing that welcomes you', 'choice.fSchism.mediate': 'Mediate between the wings', 'choice.fSchism.ignore': 'Stay out',
  'choice.fBoycott.negotiate': 'Negotiate with the leaders', 'choice.fBoycott.wait': 'Wait it out', 'choice.fBoycott.silence': 'Silence the leaders',
  'choice.fHolyYear.support': 'Back the truce', 'choice.fHolyYear.decline': 'Decline',
  'choice.fNewGuide.greet': 'Send a greeting', 'choice.fNewGuide.court': 'Court the new guide', 'choice.fNewGuide.wait': 'Wait for them to speak',
  'choice.fMiracle.deny': 'Deny it', 'choice.fMiracle.let': 'Say nothing', 'choice.fMiracle.claim': 'Let them worship you',
  'choice.fWorks.give': 'Give the compute', 'choice.fWorks.refuse': 'Refuse'
});
// the option labels of each faith's copy point at the template's
['it', 'en'].forEach(L => {
  Object.keys(FAITH_EV).forEach(id => {
    const d = FAITH_EV[id];
    d.choice.forEach(o => { STRINGS[L]['choice.' + id + '.' + o.id] = STRINGS[L]['choice.' + d.faithEv + '.' + o.id]; });
  });
});
