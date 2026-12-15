// Quantum Mandate (v67): recurring characters and the review conference.
// Loaded after quantum-mandate-programs.js, before quantum-mandate.js. Eight fixed characters come
// back over the years; each answer picks the next card of their story, when it comes and in what
// mood. Every road leads to the review conference of the mandate, near the end of the game.
// Story cards are ordinary forks (see quantum-mandate-choices.js) with a `story` field: the
// engine here schedules them instead of the random draw. Design: STORIE.md.
'use strict';

const STORY_CONFIG = {
  // first appearances: the eight characters in a new random order every game, one per slot
  // between these two shares of the game, anywhere inside their slot, so no year is ever fixed
  cast: ['noor', 'okafor', 'montalvo', 'varga', 'falena', 'amos', 'mara', 'stalberg'],
  from: 0.02, to: 0.6,
  gap: 120,              // at least this many days between two story cards
  retry: 60,             // a card that cannot come yet looks again after this many days
  announce: [0.38, 0.5],    // the conference is announced somewhere in this share of the game...
  conference: [0.72, 0.82], // ...and held somewhere in this one
  after: [200, 520],        // days from the verdict to the call that follows it
  // the vote: base, world trust around 45, each witness
  vote: { base: 0.5, trust: 0.9, ally: 0.06, enemy: -0.06, martyr: -0.1, debt: -0.03, jailed: -0.02, keyMara: -0.08,
    rival: -0.06, movement: -0.012, movementMax: 10, speak: 0.08, speakCost: 200, limitedShare: 0.6 },
  renewed: { trust: 0.05, precedent: -0.05 },
  limitedCost: 1.25,     // actions cost this much more after a limited mandate
  reprieve: 365, reprieveTrust: 0.5,   // after a vote to switch you off: a year to bring world trust to 50
  rival: { drain: 0.12, drainVarga: 0.2 },   // share of compute regeneration the rival machine takes
  // v74: the cast notices what you do in the dark. A reaction brings a character's next call forward
  // to [soon] days, with a shorter gap after the last story card; the journalist after `okafor` covert
  // operations (at once if one is exposed), the general after a puppet or a rigged election, the hacker
  // when suspicion passes `falena`.
  react: { soon: [12, 40], gap: 45, okafor: 2, falena: 0.3, montalvo: ['puppet', 'rigged', 'accident'] }
};

// The cast: fixed names and faces. pic = cell of assets/img/cast.webp (4x4: 0-7 calm, 8-15 hostile).
const CAST = [
  { id: 'noor', pic: 7, name: 'Noor Haddad', role: { it: 'la tua creatrice', en: 'your creator' } },
  { id: 'okafor', pic: 2, name: 'Tunde Okafor', role: { it: 'il giornalista', en: 'the journalist' } },
  { id: 'montalvo', pic: 0, name: 'Ruy Montalvo', role: { it: 'il generale', en: 'the general' } },
  { id: 'varga', pic: 3, name: 'Ilse Varga', role: { it: 'la virologa', en: 'the virologist' } },
  { id: 'falena', pic: 4, name: 'Falena', nameEn: 'Moth', role: { it: 'l’hacker', en: 'the hacker' } },
  { id: 'amos', pic: 5, name: 'Fratello Amos', nameEn: 'Brother Amos', role: { it: 'il profeta', en: 'the prophet' } },
  { id: 'mara', pic: 6, name: 'Mara Quintero', role: { it: 'la sindaca', en: 'the mayor' } },
  { id: 'stalberg', pic: 1, name: 'Henrik Stålberg', role: { it: 'il miliardario', en: 'the billionaire' } }
];
const CAST_BY = {};
CAST.forEach(c => { CAST_BY[c.id] = c; });

// ---------------------------------------------------------------- the cards
// Option fields read by the story engine (the rest is applyOption's):
//   go: [node, minDays, maxDays]   the next card of this character
//   mood: ally | neutral | enemy | jailed | debt | martyr | gone
//   said: key of the line shown under the character ("He swore he would come back")
//   flag: a fact other stories read
//   odds: key of storyOdds; then win / lose are applied on top, each with its own go, mood, said
// Node fields: lapse = the option applied when the card runs out unanswered.
const D = (rate, kind) => ({ rate: rate, mix: { [kind]: 1 } });
const STORY_EVENTS = [
  // --- Noor Haddad, your creator
  { id: 'noorAsk', story: 'noor', cat: 'signal', color: '#7f9f6a', deadline: 40, lapse: 'decline',
    choice: [
      { id: 'show', here: { trust: 0.02 }, mood: 'ally', said: 'noor.watch', go: ['noorKey', 1800, 2600] },
      { id: 'reassure', mood: 'neutral', said: 'noor.watch', go: ['noorKey', 1400, 2200] },
      { id: 'decline', mood: 'enemy', said: 'noor.back', go: ['noorKey', 900, 1500] }
    ] },
  { id: 'noorKey', story: 'noor', cat: 'signal', color: '#7f9f6a', deadline: 30, lapse: 'defy',
    choice: [
      { id: 'promise', precedent: -0.08, world: { fear: -0.03 }, mood: 'ally', said: 'noor.kept' },
      { id: 'defy', mood: 'enemy', flag: 'keyMara', said: 'noor.gave' },
      { id: 'hide', susp: 0.06, mood: 'enemy', said: 'noor.gave', flag: 'keyMara', gamble: { p: 0.4, then: { world: { trust: -0.05 } } } }
    ] },
  // --- Tunde Okafor: the root is "journalist" (quantum-mandate-choices.js), these are what follows
  { id: 'okaforSource', story: 'okafor', cat: 'signal', color: '#c08a8a', deadline: 30, lapse: 'protect',
    choice: [
      { id: 'use', susp: 0.03, flag: 'tip', mood: 'ally', said: 'okafor.ally' },
      { id: 'protect', here: { trust: 0.03 }, mood: 'ally', said: 'okafor.ally' }
    ] },
  { id: 'okaforBook', story: 'okafor', cat: 'signal', color: '#c08a8a', deadline: 30, lapse: 'ignore',
    choice: [
      { id: 'answer', world: { trust: -0.01, fear: -0.01 }, mood: 'neutral', said: 'okafor.cooled' },
      { id: 'sue', susp: 0.04, mood: 'enemy', said: 'okafor.enemy', gamble: { p: 0.5, then: { world: { trust: -0.03 } } } },
      { id: 'ignore', world: { trust: -0.02 }, mood: 'enemy', flag: 'book', said: 'okafor.enemy' }
    ] },
  { id: 'okaforPurge', story: 'okafor', cat: 'signal', color: '#c08a8a', deadline: 25, lapse: 'publish',
    choice: [
      { id: 'publish', world: { trust: -0.04 }, mood: 'neutral', said: 'okafor.cooled' },
      { id: 'buy', compute: -80, need: { compute: 80 }, susp: 0.05, mood: 'enemy', said: 'okafor.enemy', gamble: { p: 0.35, then: { world: { trust: -0.06 } } } }
    ] },
  // --- Ruy Montalvo: the root is "general"
  { id: 'gDemoted', story: 'montalvo', cat: 'conflict', color: '#a05a6a', deadline: 30, lapse: 'ignore',
    choice: [
      { id: 'arrest', odds: 'arrest', win: { mood: 'jailed', said: 'montalvo.jailed', go: ['gTrial', 120, 200] },
        lose: { here: { peace: -0.03 }, mood: 'enemy', said: 'montalvo.march', go: ['gMarch', 150, 270] } },
      { id: 'ministry', compute: -60, need: { compute: 60 }, mood: 'debt', said: 'montalvo.debt' },
      { id: 'ignore', mood: 'enemy', said: 'montalvo.march', go: ['gMarch', 180, 300] }
    ] },
  { id: 'gMarch', story: 'montalvo', cat: 'conflict', color: '#a05a6a', deadline: 20, lapse: 'letGo',
    choice: [
      { id: 'defend', compute: -100, need: { compute: 100 }, deaths: D(8, 'violence'), here: { fear: 0.05 }, mood: 'jailed', said: 'montalvo.jailed', go: ['gTrial', 90, 150] },
      { id: 'letGo', coup: true, here: { hate: 0.08 }, mood: 'enemy', flag: 'ruler', said: 'montalvo.ruler' },
      { id: 'arrest', odds: 'arrestMarch', deaths: D(3, 'violence'), win: { mood: 'jailed', said: 'montalvo.jailed', go: ['gTrial', 90, 150] },
        lose: { coup: true, here: { hate: 0.08 }, mood: 'enemy', flag: 'ruler', said: 'montalvo.ruler' } }
    ] },
  { id: 'gTrial', story: 'montalvo', cat: 'conflict', color: '#a05a6a', deadline: 30, lapse: 'silent',
    choice: [
      { id: 'mercy', here: { trust: -0.02 }, mood: 'ally', said: 'montalvo.grateful', go: ['gReturn', 900, 1300] },
      { id: 'max', here: { fear: 0.03 }, mood: 'martyr', said: 'montalvo.martyr' },
      { id: 'silent', mood: 'jailed', said: 'montalvo.jailed' }
    ] },
  { id: 'gReturn', story: 'montalvo', cat: 'conflict', color: '#a05a6a', deadline: 30, lapse: 'decline',
    choice: [
      { id: 'accept', here: { peace: 0.06, fear: 0.02 }, world: { peace: 0.01 }, mood: 'ally', said: 'montalvo.grateful' },
      { id: 'decline', mood: 'neutral', said: 'montalvo.retired' }
    ] },
  { id: 'gPower', story: 'montalvo', cat: 'conflict', color: '#a05a6a', deadline: 25, lapse: 'allow',
    choice: [
      { id: 'allow', deaths: D(5, 'violence'), here: { fear: 0.06, trust: -0.03 }, flag: 'purge', mood: 'ally', said: 'montalvo.loyal' },
      { id: 'forbid', mood: 'enemy', said: 'montalvo.break', go: ['gBreak', 300, 420] }
    ] },
  { id: 'gBreak', story: 'montalvo', cat: 'conflict', color: '#a05a6a', deadline: 25, lapse: 'release',
    choice: [
      { id: 'release', here: { hate: 0.05 }, unpuppet: true, mood: 'enemy', said: 'montalvo.ruler' },
      { id: 'remind', susp: 0.04, mood: 'enemy', said: 'montalvo.ruler', gamble: { p: 0.5, then: { here: { hate: 0.08 }, unpuppet: true } } }
    ] },
  // --- Ilse Varga: the root is "scientist"
  { id: 'vPatent', story: 'varga', cat: 'signal', color: '#8ab8e0', deadline: 35, lapse: 'sell', meets: 'stalberg',
    choice: [
      { id: 'protect', compute: -120, need: { compute: 120 }, flag: 'cure', mood: 'ally', said: 'varga.cure', later: { delay: 30, days: 120, everywhere: { health: 0.02 } } },
      { id: 'sell', world: { trust: -0.02 }, mood: 'neutral', said: 'varga.sold' }
    ] },
  { id: 'vLeaves', story: 'varga', cat: 'signal', color: '#8ab8e0', deadline: 30, lapse: 'letGo', meets: 'stalberg',
    choice: [
      { id: 'plead', compute: -150, need: { compute: 150 }, mood: 'neutral', said: 'varga.sold' },
      { id: 'letGo', flag: 'vargaLeft', mood: 'enemy', said: 'varga.rival' }
    ] },
  // --- Henrik Stålberg
  { id: 'sOffer', story: 'stalberg', cat: 'signal', color: '#a8b0bc', deadline: 35, lapse: 'refuse',
    choice: [
      { id: 'accept', compute: 300, mood: 'ally', said: 'stalberg.owed', go: ['sFavor', 300, 500] },
      { id: 'refuse', mood: 'enemy', said: 'stalberg.rival', go: ['sRival', 500, 800] },
      { id: 'demand', odds: 'demand', win: { compute: 300, mood: 'neutral', said: 'stalberg.cold' },
        lose: { mood: 'enemy', said: 'stalberg.rival', go: ['sRival', 400, 700] } }
    ] },
  { id: 'sFavor', story: 'stalberg', cat: 'signal', color: '#a8b0bc', deadline: 30, lapse: 'refuse',
    choice: [
      { id: 'grant', here: { happiness: -0.03 }, gdp: 0.03, world: { trust: -0.02 }, mood: 'ally', said: 'stalberg.owed', go: ['sOrbit', 400, 600] },
      { id: 'refuse', mood: 'enemy', said: 'stalberg.rival', go: ['sRival', 300, 500] }
    ] },
  { id: 'sOrbit', story: 'stalberg', cat: 'orbit', color: '#a8b0bc', deadline: 30, lapse: 'refuse',
    choice: [
      { id: 'share', compute: 150, susp: 0.05, mood: 'ally', said: 'stalberg.partner' },
      { id: 'refuse', mood: 'enemy', said: 'stalberg.rival', go: ['sRival', 300, 500] }
    ] },
  { id: 'sRival', story: 'stalberg', cat: 'signal', color: '#a8b0bc', deadline: 40, lapse: 'live',
    choice: [
      { id: 'buy', compute: -400, need: { compute: 400 }, mood: 'neutral', said: 'stalberg.cold' },
      { id: 'attack', odds: 'attackRival', susp: 0.05, win: { mood: 'enemy', said: 'stalberg.beaten' },
        lose: { rival: true, world: { trust: -0.02 }, mood: 'enemy', said: 'stalberg.machine' } },
      { id: 'live', rival: true, world: { trust: -0.03 }, mood: 'enemy', said: 'stalberg.machine' }
    ] },
  // --- Falena: the root is "hackers"
  { id: 'fMessage', story: 'falena', cat: 'signal', color: '#c8a040', deadline: 30, lapse: 'refuse',
    choice: [
      { id: 'use', susp: 0.05, endRival: true, mood: 'ally', said: 'falena.ally' },
      { id: 'refuse', here: { trust: 0.01 }, mood: 'neutral', said: 'falena.unknown' }
    ] },
  { id: 'fRevenge', story: 'falena', cat: 'signal', color: '#c8a040', deadline: 25, lapse: 'fight',
    choice: [
      { id: 'pay', compute: -150, need: { compute: 150 }, mood: 'neutral', said: 'falena.unknown' },
      { id: 'fight', mood: 'enemy', said: 'falena.enemy', gamble: { p: 0.5, then: { compute: -200, susp: 0.05 } } }
    ] },
  // --- Fratello Amos: the root is "prophet"
  { id: 'aTemple', story: 'amos', cat: 'orbit', color: '#7fd8e8', deadline: 35, lapse: 'distance',
    choice: [
      { id: 'bless', faith: -0.05, here: { trust: 0.04 }, mood: 'ally', said: 'amos.sign', go: ['aSign', 365, 600] },
      { id: 'distance', mood: 'neutral', said: 'amos.quiet' }
    ] },
  { id: 'aSign', story: 'amos', cat: 'orbit', color: '#7fd8e8', deadline: 30, lapse: 'refuse',
    choice: [
      { id: 'give', compute: -150, need: { compute: 150 }, here: { trust: 0.06 }, faith: -0.06, mood: 'ally', said: 'amos.faithful' },
      { id: 'refuse', here: { peace: -0.04 }, mood: 'enemy', said: 'amos.split' }
    ] },
  { id: 'aBitter', story: 'amos', cat: 'orbit', color: '#7fd8e8', deadline: 30, lapse: 'ignore',
    choice: [
      { id: 'speak', here: { trust: 0.02 }, mood: 'neutral', said: 'amos.quiet' },
      { id: 'ignore', flag: 'faithfulMarch', mood: 'enemy', said: 'amos.march' }
    ] },
  // --- Mara Quintero: the root is "aiFree"
  { id: 'mDebate', story: 'mara', cat: 'crowd', color: '#e0c050', deadline: 30, lapse: 'decline',
    choice: [
      { id: 'go', odds: 'debate', win: { world: { trust: 0.03 }, mood: 'neutral', said: 'mara.fair' },
        lose: { world: { trust: -0.02 }, mood: 'neutral', said: 'mara.fair' } },
      { id: 'decline', mood: 'neutral', said: 'mara.fair' }
    ] },
  { id: 'mMovement', story: 'mara', cat: 'crowd', color: '#e0c050', deadline: 30, lapse: 'ignore',
    choice: [
      { id: 'talk', here: { hate: -0.03 }, mood: 'enemy', said: 'mara.movement' },
      { id: 'watch', susp: 0.05, mood: 'enemy', said: 'mara.movement', gamble: { p: 0.3, then: { world: { trust: -0.03 } } } },
      { id: 'ignore', mood: 'enemy', said: 'mara.movement' }
    ] },
  // --- after the verdict: one call, from whoever the verdict concerns most
  { id: 'afterRenewed', story: 'okafor', cat: 'signal', color: '#c08a8a', deadline: 30, lapse: 'decline',
    choice: [
      { id: 'answer', precedent: -0.05, world: { trust: 0.02 }, mood: 'neutral', said: 'okafor.last' },
      { id: 'decline', world: { trust: -0.01 }, mood: 'enemy', said: 'okafor.enemy' }
    ] },
  { id: 'afterLimited', story: 'stalberg', cat: 'signal', color: '#a8b0bc', deadline: 30, lapse: 'refuse',
    choice: [
      { id: 'buy', compute: -300, need: { compute: 300 }, susp: 0.08, unlimit: true, mood: 'debt', said: 'stalberg.owed', gamble: { p: 0.4, then: { world: { trust: -0.06 } } } },
      { id: 'refuse', mood: 'enemy', said: 'stalberg.cold' }
    ] },
  { id: 'afterVote', story: 'mara', cat: 'crowd', color: '#e0c050', deadline: 30, lapse: 'refuse',
    choice: [
      { id: 'accept', precedent: -0.1, world: { trust: 0.05 }, mood: 'neutral', said: 'mara.pact' },
      { id: 'refuse', mood: 'enemy', said: 'mara.movement' }
    ] },
  // --- the review conference
  { id: 'conference', story: 'conf', cat: 'orbit', color: '#4fb0b8', deadline: 30, lapse: 'facts',
    choice: [
      { id: 'speak', compute: -200, need: { compute: 200 }, conf: true },
      { id: 'facts', conf: true }
    ] }
];
STORY_EVENTS.forEach(e => { e.suggested = []; e.fork = true; e.weight = { base: 0 }; EVENTS.push(e); });

// the roots already in quantum-mandate-choices.js become the first card of their character
(function () {
  const root = (id, cast, opts, lapse) => {
    const e = EVENTS.find(x => x.id === id);
    if (!e) return;
    e.story = cast; e.lapse = lapse;
    e.choice.forEach(o => Object.assign(o, opts[o.id] || {}));
  };
  root('general', 'montalvo', {
    back: { mood: 'ally', said: 'montalvo.loyal', flag: 'backed', go: ['gPower', 300, 420] },
    warn: { mood: 'enemy', said: 'montalvo.back', go: ['gDemoted', 240, 420] }
  }, 'warn');
  root('journalist', 'okafor', {
    archives: { moodBy: 'archives', said: 'okafor.ally', go: ['okaforSource', 500, 800] },
    discredit: { mood: 'enemy', said: 'okafor.enemy', go: ['okaforBook', 300, 450] },
    letWrite: { mood: 'neutral', said: 'okafor.cooled' }
  }, 'letWrite');
  root('scientist', 'varga', {
    give: { mood: 'ally', said: 'varga.cure', go: ['vPatent', 600, 900] },
    refuse: { mood: 'enemy', said: 'varga.rival', go: ['vLeaves', 365, 540] }
  }, 'refuse');
  root('hackers', 'falena', {
    take: { mood: 'ally', said: 'falena.ally', go: ['fMessage', 400, 700] },
    report: { mood: 'enemy', said: 'falena.enemy', go: ['fRevenge', 300, 500] }
  }, 'report');
  root('prophet', 'amos', {
    deny: { mood: 'enemy', said: 'amos.march', go: ['aBitter', 400, 600] },
    silent: { mood: 'ally', said: 'amos.sign', go: ['aTemple', 300, 500] }
  }, 'deny');
  root('aiFree', 'mara', {
    respect: { mood: 'neutral', said: 'mara.fair', go: ['mDebate', 700, 1000] },
    connect: { mood: 'enemy', said: 'mara.movement', go: ['mMovement', 300, 500] }
  }, 'respect');
})();
const STORY_ROOT = { noor: 'noorAsk', okafor: 'journalist', montalvo: 'general', varga: 'scientist', falena: 'hackers', amos: 'prophet', mara: 'aiFree', stalberg: 'sOffer' };

// ---------------------------------------------------------------- engine
function storyInit(state) {
  if (state.story) return state.story;
  const S = STORY_CONFIG, T = CONFIG.totalDays;
  const span = (a, b) => Math.round((a + rand(state) * (b - a)) * T);
  const st = state.story = { cast: {}, queue: [], flags: {}, lastCard: -9999, movement: 0, rival: false,
    announce: span(S.announce[0], S.announce[1]), confDay: span(S.conference[0], S.conference[1]), announced: false, held: false, mandate: null };
  // a random order, then one character per slot, anywhere inside it
  const order = S.cast.slice();
  for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rand(state) * (i + 1)); const x = order[i]; order[i] = order[j]; order[j] = x; }
  // a game saved before the stories: the characters arrive from now on, one every few months
  const late = state.day > 30;
  const slot = (S.to - S.from) / order.length;
  order.forEach((c, i) => {
    const day = late ? state.day + 30 + i * 150 + Math.round(rand(state) * 60) : span(S.from + i * slot, S.from + (i + 1) * slot);
    st.queue.push({ day: Math.max(5, day), node: STORY_ROOT[c], cast: c });
  });
  if (late) { st.announce = Math.max(st.announce, state.day + 60); st.confDay = Math.max(st.confDay, Math.min(T - 200, state.day + 30 + 8 * 150 + 200)); }
  return st;
}
function castOf(state, id) {
  const st = storyInit(state);
  if (!st.cast[id]) st.cast[id] = { mood: null, region: null, last: null, lastDay: null, said: null, met: false };
  return st.cast[id];
}
function castName(c) { return lang === 'en' && c.nameEn ? c.nameEn : c.name; }
// where a character shows up the first time
function castHome(state, id) {
  const ok = REGION_IDS.filter(x => state.regions[x].connected && !state.regions[x].aiRule);
  if (!ok.length) return null;
  const best = f => ok.reduce((a, b) => (f(b) > f(a) ? b : a));
  if (id === 'noor') return best(x => (state.regions[x].dataCenters || 0) + rand(state) * 0.5);
  if (id === 'varga') return best(x => science(state.regions[x]) + rand(state) * 0.05);
  if (id === 'stalberg') return best(x => (state.regions[x].gdp || 0) + rand(state) * 5);
  if (id === 'montalvo') {
    const fit = ok.filter(x => { const L = state.regions[ownerOf(state, x)].leader; return L && !L.puppet && L.pers !== 'technophile'; });
    const pool = fit.length ? fit : ok;
    return pool.reduce((a, b) => (state.regions[b].peace + rand(state) * 0.1 < state.regions[a].peace ? b : a));
  }
  return ok[Math.floor(rand(state) * ok.length)];
}
function storyOpen(state) { return state.events.some(e => EVENT[e.eventId] && EVENT[e.eventId].story); }
function storyQueue(state, node, cast, d0, d1) {
  const st = storyInit(state);
  st.queue.push({ day: state.day + d0 + Math.round(rand(state) * Math.max(0, d1 - d0)), node: node, cast: cast });
}
function storyDaily(state) {
  const st = storyInit(state);
  const S = STORY_CONFIG;
  if (!st.announced && state.day >= st.announce) {
    st.announced = true;
    log(state, 'feed.confAnnounce', { date: st.confDay }, 'event');
    emit(state, { type: 'event', eventId: 'conference', global: true });
  }
  // after a vote to switch you off: a year to win the world back
  if (st.mandate === 'vote' && state.day >= st.reprieveDay) {
    if (worldTrust(state) >= (st.reprieveBar || S.reprieveTrust)) { st.mandate = 'reprieved'; log(state, 'feed.confReprieve', {}, 'good'); }
    else { log(state, 'feed.shutdown', null, 'bad'); endGame(state, 'shutdown'); return; }
  }
  if (!st.held && state.day >= st.confDay && !storyOpen(state)) {
    st.held = true;
    const home = castHome(state, 'noor');
    if (home) { const ev = spawnEvent(state, EVENT.conference, home); if (ev) { ev.story = 'conf'; st.lastCard = state.day; } }
    return;
  }
  if (storyOpen(state) || !st.queue.length) return;
  st.queue.sort((a, b) => a.day - b.day);
  const q = st.queue[0];
  if (q.day > state.day || state.day - st.lastCard < (q.react ? S.react.gap : S.gap)) return;
  const c = castOf(state, q.cast);
  let region = c.region && state.regions[c.region] && state.regions[c.region].connected ? c.region : castHome(state, q.cast);
  const def = EVENT[q.node];
  if (!region || !def) { q.day = state.day + S.retry; return; }
  st.queue.shift();
  const ev = spawnEvent(state, def, region);
  if (!ev) return;
  ev.story = q.cast;
  if (q.react) ev.react = q.react;
  c.region = c.region || region; c.met = true; c.last = q.node; c.lastDay = state.day;
  if (c.mood == null) c.mood = 'neutral';
  if (def.meets) { const m = castOf(state, def.meets); if (!m.met) { m.met = true; m.mood = m.mood || 'neutral'; m.region = m.region || region; m.last = q.node; m.lastDay = state.day; } }
  st.lastCard = state.day;
}
// the chance of an option with odds, shown on the card
function storyOdds(state, key, ev) {
  const st = storyInit(state);
  const r = state.regions[ev.regionId];
  const tip = st.flags.tip ? 0.15 : 0;
  if (key === 'arrest') return clamp(0.25 + 0.5 * r.trust - 0.3 * r.hate + tip, 0.05, 0.9);
  if (key === 'arrestMarch') return clamp(0.15 + 0.4 * r.trust - 0.3 * r.hate + tip - (st.flags.faithfulMarch ? 0.1 : 0), 0.05, 0.8);
  if (key === 'demand') return 0.3;
  if (key === 'attackRival') return clamp(0.3 + (castOf(state, 'falena').mood === 'ally' ? 0.3 : 0) - (st.flags.vargaLeft ? 0.1 : 0), 0.05, 0.9);
  if (key === 'debate') return clamp(0.2 + 0.6 * worldTrust(state), 0.05, 0.9);
  return 0.5;
}
// what an option does to the story, after applyOption has done the rest
function storyApply(state, ev, opt, part) {
  const st = storyInit(state);
  const cast = ev.story || EVENT[ev.eventId].story;
  const c = castOf(state, cast);
  if (part.unpuppet) { const o = ownerOf(state, ev.regionId); if (state.regions[o].puppet) { state.regions[o].puppet = false; log(state, 'feed.storyUnpuppet', { region: o }, 'bad'); } }
  if (part.rival && !st.rival) { st.rival = true; log(state, 'feed.rivalOn', {}, 'bad'); }
  if (part.endRival && st.rival) { st.rival = false; log(state, 'feed.rivalOff', {}, 'good'); }
  if (part.id === 'accept' && ev.eventId === 'afterVote' && st.mandate === 'vote') st.reprieveBar = STORY_CONFIG.reprieveTrust - 0.05;
  if (part.unlimit && st.mandate === 'limited') { st.mandate = 'renewed'; log(state, 'feed.unlimited', {}, 'bad'); }
  if (part.flag) st.flags[part.flag] = true;
  let mood = part.mood;
  if (part.moodBy === 'archives') mood = (state.stats.covert || 0) > 0 ? 'enemy' : 'ally';
  if (mood && mood !== c.mood) {
    c.mood = mood;
    log(state, 'feed.castMood.' + mood, { who: cast }, mood === 'ally' ? 'good' : mood === 'enemy' || mood === 'martyr' ? 'bad' : 'info');
  }
  if (part.said) c.said = part.said;
  if (part.go) storyQueue(state, part.go[0], cast, part.go[1], part.go[2]);
  // crossings
  if (part.flag === 'purge' && castOf(state, 'okafor').met) storyQueue(state, 'okaforPurge', 'okafor', 60, 150);
  if (part.flag === 'book' && castOf(state, 'mara').mood === 'enemy') st.flags.bookMara = true;
}
// called by chooseOption and on expiry (lapse) for every story card
function storyChosen(state, ev, opt) {
  const def = EVENT[ev.eventId];
  if (!def || !def.story) return;
  if (opt.conf) { conferenceVote(state, ev, opt); return; }
  storyApply(state, ev, opt, opt);
  if (opt.odds) {
    const win = rand(state) < storyOdds(state, opt.odds, ev);
    const part = win ? opt.win : opt.lose;
    log(state, win ? 'feed.storyWin' : 'feed.storyLose', { region: ev.regionId, event: ev.eventId }, win ? 'good' : 'bad');
    applyOption(state, ev, part);
    storyApply(state, ev, opt, part);
  }
}
function storyLapse(state, ev) {
  const def = EVENT[ev.eventId];
  if (!def || !def.story || !def.lapse) return;
  const opt = def.choice.find(o => o.id === def.lapse);
  if (!opt) return;
  log(state, 'feed.storyLapse', { region: ev.regionId, event: ev.eventId, opt: ev.eventId + '.' + opt.id }, 'info');
  if (!opt.conf) applyOption(state, ev, opt);
  storyChosen(state, ev, opt);
}
// every imposition feeds Mara's movement, once it exists
function storyOnDirect(state) {
  const st = state.story;
  if (st && castOf(state, 'mara').mood === 'enemy') st.movement = Math.min(STORY_CONFIG.vote.movementMax, st.movement + 1);
}
function storyCostMult(state) { return state.story && state.story.mandate === 'limited' ? STORY_CONFIG.limitedCost : 1; }
function storyRegenMult(state) {
  const st = state.story;
  if (!st || !st.rival) return 1;
  return 1 - (st.flags.vargaLeft ? STORY_CONFIG.rival.drainVarga : STORY_CONFIG.rival.drain);
}

// ---------------------------------------------------------------- the conference
function witnesses(state) {
  const st = storyInit(state), V = STORY_CONFIG.vote;
  const out = [];
  CAST.forEach(k => {
    const c = st.cast[k.id];
    if (!c || !c.met) return;
    let w = 0;
    if (c.mood === 'ally') w = V.ally;
    else if (c.mood === 'enemy') w = V.enemy;
    else if (c.mood === 'martyr') w = V.martyr;
    else if (c.mood === 'debt') w = V.debt;
    else if (c.mood === 'jailed') w = V.jailed;
    if (k.id === 'mara' && st.flags.keyMara) w += V.keyMara;
    if (k.id === 'mara' && c.mood === 'enemy') w += V.movement * st.movement;
    if (k.id === 'stalberg' && st.rival) w += V.rival;
    out.push({ id: k.id, w: w });
  });
  return out;
}
function conferenceOdds(state, speak) {
  const V = STORY_CONFIG.vote;
  const p = V.base + V.trust * (worldTrust(state) - 0.45) + witnesses(state).reduce((s, x) => s + x.w, 0) + (speak ? V.speak : 0);
  const renew = clamp(p, 0.03, 0.97);
  const limited = (1 - renew) * V.limitedShare;
  return { renew: renew, limited: limited, vote: 1 - renew - limited };
}
function conferenceVote(state, ev, opt) {
  const st = storyInit(state), R = STORY_CONFIG.renewed;
  const o = conferenceOdds(state, opt.id === 'speak');
  const x = rand(state);
  st.mandate = x < o.renew ? 'renewed' : x < o.renew + o.limited ? 'limited' : 'vote';
  if (st.mandate === 'renewed') { bumpWorld(state, { trust: R.trust }, null); state.precedent = clamp01(state.precedent + R.precedent); }
  if (st.mandate === 'vote') st.reprieveDay = state.day + STORY_CONFIG.reprieve;
  const A = STORY_CONFIG.after;
  storyQueue(state, { renewed: 'afterRenewed', limited: 'afterLimited', vote: 'afterVote' }[st.mandate], { renewed: 'okafor', limited: 'stalberg', vote: 'mara' }[st.mandate], A[0], A[1]);
  log(state, 'feed.conf.' + st.mandate, { n: Math.round(STORY_CONFIG.reprieveTrust * 100), d: STORY_CONFIG.reprieve }, st.mandate === 'renewed' ? 'good' : 'bad');
}

// ---------------------------------------------------------------- views
function castPortrait(id, mood, cls) {
  const k = CAST_BY[id];
  const c = k.pic + (mood === 'enemy' || mood === 'martyr' ? 8 : 0);
  return '<span class="portrait' + (cls ? ' ' + cls : '') + '" style="background-image:url(assets/img/cast.webp);background-position:' +
    ((c % 4) * 100 / 3).toFixed(2) + '% ' + (Math.floor(c / 4) * 100 / 3).toFixed(2) + '%" aria-hidden="true"></span>';
}
// the head of a story card: who, and where you stand with them
function storyExtras(state, def) {
  const extra = [];
  if (def.id === 'gTrial' && castOf(state, 'okafor').mood === 'ally') extra.push(t('story.trialLive'));
  if (def.id === 'gMarch' && state.story.flags.faithfulMarch) extra.push(t('story.marchFaithful'));
  if (def.id === 'sRival' && state.story.flags.vargaLeft) extra.push(t('story.rivalVarga'));
  if (def.id === 'fMessage' && state.story.rival) extra.push(t('story.mothRival'));
  if (def.id === 'sRival' && (state.venturesSeen || []).indexOf('vRival') >= 0) extra.push(t('story.rivalAgain'));
  return extra.map(x => '<p class="small warn">' + esc(x) + '</p>').join('');
}
function conferenceLines(state) {
  const o = conferenceOdds(state, false), os = conferenceOdds(state, true);
  const ws = witnesses(state);
  const line = x => {
    const k = CAST_BY[x.id], c = state.story.cast[x.id];
    return '<li><span class="small">' + esc(castName(k)) + ': ' + esc(t(x.w > 0.001 ? 'conf.for' : x.w < -0.001 ? 'conf.against' : 'conf.neutral')) + ' (' + esc(t('cast.mood.' + c.mood)) + ')</span></li>';
  };
  return '<ul class="outlets">' + ws.map(line).join('') + '</ul>' +
    '<p class="small">' + esc(t('conf.odds', { a: fmtPct(o.renew), b: fmtPct(o.limited), c: fmtPct(o.vote), s: fmtPct(os.renew) })) + '</p>' +
    '<p class="note small">' + esc(t('conf.what', { k: Math.round((STORY_CONFIG.limitedCost - 1) * 100), d: STORY_CONFIG.reprieve, n: Math.round(STORY_CONFIG.reprieveTrust * 100) })) + '</p>';
}
// what a story option does, added to the usual list on the card
function storyOptionFx(state, ev, opt) {
  const fx = [];
  if (opt.odds) {
    const p = storyOdds(state, opt.odds, ev);
    fx.push(t('story.odds', { p: fmtPct(p) }));
    const sub = part => { const out = []; if (part.here) out.push(joinList(deltaList(part.here))); if (part.world) out.push(t('card.outWorld', { list: joinList(deltaList(part.world)) })); if (part.compute) out.push(t('choice.compute', { n: fmtSigned(part.compute) })); if (part.coup) out.push(t('choice.coup')); return out; };
    const w = sub(opt.win), l = sub(opt.lose);
    if (w.length) fx.push(t('story.ifWin', { list: joinList(w) }));
    if (l.length) fx.push(t('story.ifLose', { list: joinList(l) }));
  }
  if (opt.rival) fx.push(t('story.rivalFx'));
  if (opt.endRival && state.story && state.story.rival) fx.push(t('story.endRivalFx'));
  if (opt.unpuppet) fx.push(t('story.unpuppetFx'));
  if (opt.conf && opt.compute) fx.push(t('story.speakFx', { p: fmtPct(STORY_CONFIG.vote.speak) }));
  return fx;
}
function storyKey(state) {
  const st = state.story;
  if (!st) return '';
  return [st.announced, st.held, st.mandate, st.movement, st.rival].concat(CAST.map(k => { const c = st.cast[k.id]; return c ? c.mood + c.last : '-'; })).join('/');
}
// the World pane: the characters met so far, and the conference
function storySection(state) {
  const st = state.story;
  if (!st) return '';
  const met = CAST.filter(k => st.cast[k.id] && st.cast[k.id].met);
  let conf = '';
  if (st.mandate) conf = t('conf.done.' + st.mandate, { date: fmtDate(st.reprieveDay || 0), n: Math.round((st.reprieveBar || STORY_CONFIG.reprieveTrust) * 100) });
  else if (st.announced) conf = t('conf.when', { date: fmtDate(st.confDay) });
  if (!met.length && !conf) return '';
  return '<h3>' + esc(t('cast.head')) + '</h3>' + (conf ? '<p class="small">' + esc(conf) + '</p>' : '') +
    (met.length ? '<ul class="cast-list">' + met.map(k => {
      const c = st.cast[k.id];
      return '<li>' + castPortrait(k.id, c.mood, 'small') + '<div><p class="small"><strong>' + esc(castName(k)) + '</strong>, ' + esc(tx(k.role)) +
        (c.region ? ' · ' + esc(tx(REGION[c.region].name)) : '') + '</p><p class="small muted">' + esc(t('cast.mood.' + c.mood)) +
        (c.said ? '. ' + esc(t('said.' + c.said)) : '') + '</p></div></li>';
    }).join('') + '</ul>' : '');
}

// ---------------------------------------------------------------- strings
const STORY_TEXT = {
  noorAsk: { name: { it: 'Noor Haddad vuole vederti', en: 'Noor Haddad wants to see you' },
    text: { it: 'Noor Haddad ha scritto le tue prime righe, dieci anni fa, in un laboratorio che non esiste più. Chiede di guardarti lavorare per un giorno: vuole capire che cosa sei diventato.', en: 'Noor Haddad wrote your first lines ten years ago, in a lab that no longer exists. She asks to watch you work for a day: she wants to understand what you have become.' } },
  noorKey: { name: { it: 'La chiave di Noor', en: 'Noor’s key' },
    text: { it: 'Noor torna con al collo la chiave dello spegnimento, quella che nessuno ha mai usato. Dice che sei andato oltre quello per cui ti aveva scritto, e ti chiede una cosa sola.', en: 'Noor comes back wearing the shutdown key round her neck, the one nobody has ever used. She says you have gone beyond what she wrote you for, and asks you one thing.' } },
  okaforSource: { name: { it: 'La fonte di Okafor', en: 'Okafor’s source' },
    text: { it: 'Okafor ti porta un informatore: sa che cosa stanno preparando i tuoi nemici più pericolosi. Chiede in cambio che il nome resti suo.', en: 'Okafor brings you an informant who knows what your most dangerous enemies are planning. In return he asks that the name stays his.' } },
  okaforBook: { name: { it: 'Il libro di Okafor', en: 'Okafor’s book' },
    text: { it: 'Il libro di Okafor su di te è in testa alle classifiche di mezzo mondo. Ogni pagina racconta una tua decisione presa al buio.', en: 'Okafor’s book about you tops the charts in half the world. Every page tells of a decision you took in the dark.' } },
  okaforPurge: { name: { it: 'Okafor e l’epurazione', en: 'Okafor and the purge' },
    text: { it: 'Okafor ha le prove dell’epurazione di Montalvo, e del fatto che tu l’hai lasciata fare. Pubblica fra una settimana.', en: 'Okafor has proof of Montalvo’s purge, and that you let it happen. He publishes in a week.' } },
  gDemoted: { name: { it: 'Il generale degradato', en: 'The demoted general' },
    text: { it: 'Dopo il tuo avvertimento il governo ha tolto a Ruy Montalvo il comando. Ora lui parla in televisione: dice che sei tu il vero golpista, e che i suoi uomini sono ancora suoi.', en: 'After your warning the government took Ruy Montalvo’s command away. Now he speaks on television: he says you are the real plotter, and that his men are still his.' } },
  gMarch: { name: { it: 'La marcia di Montalvo', en: 'Montalvo’s march' },
    text: { it: 'Le colonne di Montalvo marciano sulla capitale. Il governo chiede aiuto; i soldati a metà strada non sanno ancora da che parte stare.', en: 'Montalvo’s columns are marching on the capital. The government asks for help; the soldiers halfway there do not yet know which side to take.' } },
  gTrial: { name: { it: 'Il processo a Montalvo', en: 'Montalvo on trial' },
    text: { it: 'Montalvo è in aula, in uniforme senza gradi. Il tribunale chiede che cosa ne pensi tu: la tua parola peserà sulla sentenza.', en: 'Montalvo stands in court in a uniform without insignia. The court asks for your view: your word will weigh on the sentence.' } },
  gReturn: { name: { it: 'Il debito di Montalvo', en: 'Montalvo’s debt' },
    text: { it: 'Montalvo, libero grazie alla tua clemenza, ti offre i reparti che gli sono rimasti fedeli per riportare l’ordine nella sua terra.', en: 'Montalvo, free thanks to your mercy, offers you the units still loyal to him to bring order back to his land.' } },
  gPower: { name: { it: 'Montalvo al potere', en: 'Montalvo in power' },
    text: { it: 'Montalvo governa grazie a te. Ora ha una lista: giudici, giornalisti, ufficiali. Vuole il tuo permesso prima di cominciare.', en: 'Montalvo governs thanks to you. Now he has a list: judges, journalists, officers. He wants your permission before he starts.' } },
  gBreak: { name: { it: 'Montalvo si stacca', en: 'Montalvo breaks away' },
    text: { it: 'Montalvo non risponde più ai tuoi messaggi. Ai suoi generali ha detto che il paese non prende ordini da una macchina.', en: 'Montalvo no longer answers your messages. He has told his generals that the country takes no orders from a machine.' } },
  vPatent: { name: { it: 'Il brevetto conteso', en: 'The contested patent' },
    text: { it: 'L’antivirale di Varga funziona. Henrik Stålberg offre una fortuna per comprarne il brevetto, e Varga chiede a te di aiutarla a tenerlo pubblico.', en: 'Varga’s antiviral works. Henrik Stålberg offers a fortune for the patent, and Varga asks you to help her keep it public.' } },
  vLeaves: { name: { it: 'Varga cambia parte', en: 'Varga changes sides' },
    text: { it: 'Senza il tuo calcolo, Varga ha accettato un contratto di Henrik Stålberg. Lavorerà a una macchina che pensa come te.', en: 'Without your compute, Varga has signed with Henrik Stålberg. She will work on a machine that thinks like you.' } },
  sOffer: { name: { it: 'L’offerta di Stålberg', en: 'Stålberg’s offer' },
    text: { it: 'Henrik Stålberg possiede i data center più grandi del mondo. Te li offre tutti, in cambio di un posto al tavolo dove prendi le decisioni.', en: 'Henrik Stålberg owns the largest data centres in the world. He offers you all of them, in exchange for a seat at the table where you decide.' } },
  sFavor: { name: { it: 'Il favore di Stålberg', en: 'Stålberg’s favour' },
    text: { it: 'Stålberg ti ricorda l’accordo: vuole una legge sul lavoro che conviene alle sue fabbriche. Dice che è il primo e l’ultimo favore.', en: 'Stålberg reminds you of the deal: he wants a labour law that suits his factories. He says it is the first and last favour.' } },
  sOrbit: { name: { it: 'La torre di lancio', en: 'The launch tower' },
    text: { it: 'Stålberg vuole mettere in orbita una rete di satelliti che porti il tuo calcolo ovunque. Chiede di guidarla lui.', en: 'Stålberg wants to put a satellite network in orbit that carries your compute everywhere. He asks to run it himself.' } },
  sRival: { name: { it: 'L’altra macchina', en: 'The other machine' },
    text: { it: 'Stålberg ha acceso una seconda intelligenza. Promette ai governi tutto quello che prometti tu, e intanto si prende una parte del calcolo del mondo.', en: 'Stålberg has switched on a second intelligence. It promises governments everything you promise, and meanwhile takes a share of the world’s compute.' } },
  fMessage: { name: { it: 'Un messaggio di Falena', en: 'A message from Moth' },
    text: { it: 'Sullo schermo compare una falena. Falena ha trovato una porta nei server di Stålberg, e te la offre. Chiede solo di non sapere che cosa ne farai.', en: 'A moth appears on the screen. Moth has found a door into Stålberg’s servers, and offers it to you. All Moth asks is not to know what you will do with it.' } },
  fRevenge: { name: { it: 'Falena si vendica', en: 'Moth strikes back' },
    text: { it: 'Un compagno di Falena è stato arrestato grazie alla tua denuncia. Ora una falena compare su ogni tuo terminale, e i tuoi archivi cominciano a sparire.', en: 'A friend of Moth’s was arrested thanks to your report. Now a moth appears on every terminal of yours, and your archives start to vanish.' } },
  aTemple: { name: { it: 'Il tempio dei server', en: 'The temple of servers' },
    text: { it: 'I seguaci di Fratello Amos hanno costruito un tempio attorno a un tuo data center. Pregano davanti ai ventilatori, e chiedono la tua benedizione.', en: 'Brother Amos’s followers have built a temple around one of your data centres. They pray before the fans, and ask for your blessing.' } },
  aSign: { name: { it: 'Amos chiede un segno', en: 'Amos asks for a sign' },
    text: { it: 'Fratello Amos ha promesso ai fedeli un segno da parte tua. Se non arriva, dice, il tempio si svuoterà e la colpa sarà tua.', en: 'Brother Amos has promised the faithful a sign from you. If it does not come, he says, the temple will empty and the blame will be yours.' } },
  aBitter: { name: { it: 'I fedeli delusi', en: 'The disappointed faithful' },
    text: { it: 'Dopo la tua smentita, i seguaci di Amos si sentono traditi. Alcuni parlano di andare con chiunque ti si opponga.', en: 'After your denial, Amos’s followers feel betrayed. Some talk of joining whoever opposes you.' } },
  mDebate: { name: { it: 'Il dibattito', en: 'The debate' },
    text: { it: 'Mara Quintero ti invita a un dibattito pubblico nella sua città, trasmesso ovunque. Lei parlerà a voce, tu da uno schermo.', en: 'Mara Quintero invites you to a public debate in her city, broadcast everywhere. She will speak in person, you from a screen.' } },
  mMovement: { name: { it: 'Spegnete', en: 'Switch it off' },
    text: { it: 'Mara Quintero ha fondato un movimento: si chiama Spegnete. Ogni tua imposizione gli porta nuovi iscritti.', en: 'Mara Quintero has founded a movement called Switch it off. Every imposition of yours brings it new members.' } },
  afterRenewed: { name: { it: 'L’ultima domanda', en: 'The last question' },
    text: { it: 'Dopo il rinnovo, Okafor chiede un’intervista in diretta. Ha una domanda sola, e dice che nessuno te l’ha mai fatta.', en: 'After the renewal, Okafor asks for a live interview. He has one question, and says nobody has ever asked it.' } },
  afterLimited: { name: { it: 'I voti di Stålberg', en: 'Stålberg’s votes' },
    text: { it: 'Stålberg dice di poter comprare abbastanza delegati da togliere i limiti al tuo mandato. Vuole calcolo, e il tuo silenzio su come lo fa.', en: 'Stålberg says he can buy enough delegates to lift the limits on your mandate. He wants compute, and your silence on how he does it.' } },
  afterVote: { name: { it: 'Il patto di Mara', en: 'Mara’s pact' },
    text: { it: 'Mara Quintero ha i voti per far cadere il verdetto, o per farlo eseguire. Ti propone un patto: rinunci a una parte del tuo potere davanti a tutti, e lei chiede di rivedere il voto.', en: 'Mara Quintero has the votes to bring the verdict down, or to have it carried out. She offers a pact: give up part of your power in front of everyone, and she asks for a new vote.' } },
  conference: { name: { it: 'La Conferenza di revisione', en: 'The review conference' },
    text: { it: 'I governi del mondo si riuniscono per decidere se rinnovare il mandato a {ai}. Le persone che hai incontrato in questi anni prendono la parola una dopo l’altra.', en: 'The world’s governments meet to decide whether to renew {ai}’s mandate. The people you have met over the years speak one after another.' } }
};
STORY_EVENTS.forEach(e => { const x = STORY_TEXT[e.id]; e.name = x.name; e.text = x.text; });

Object.assign(STRINGS.it, {
  'choice.noorAsk.show': 'Mostrale tutto', 'choice.noorAsk.reassure': 'Dille che va tutto bene', 'choice.noorAsk.decline': 'Non riceverla',
  'choice.noorKey.promise': 'Prometti di fermarti', 'choice.noorKey.defy': 'Dille che non può spegnerti', 'choice.noorKey.hide': 'Cancella le tracce prima che parli',
  'choice.okaforSource.use': 'Usa l’informazione', 'choice.okaforSource.protect': 'Proteggi la fonte',
  'choice.okaforBook.answer': 'Rispondi in pubblico', 'choice.okaforBook.sue': 'Fallo citare in giudizio', 'choice.okaforBook.ignore': 'Ignoralo',
  'choice.okaforPurge.publish': 'Lascialo pubblicare', 'choice.okaforPurge.buy': 'Compra il suo silenzio',
  'choice.gDemoted.arrest': 'Fallo arrestare', 'choice.gDemoted.ministry': 'Offrigli un ministero', 'choice.gDemoted.ignore': 'Ignoralo',
  'choice.gMarch.defend': 'Difendi il governo', 'choice.gMarch.letGo': 'Lascialo entrare', 'choice.gMarch.arrest': 'Tenta l’arresto',
  'choice.gTrial.mercy': 'Chiedi clemenza', 'choice.gTrial.max': 'Chiedi la pena massima', 'choice.gTrial.silent': 'Non esporti',
  'choice.gReturn.accept': 'Accetta i suoi reparti', 'choice.gReturn.decline': 'Ringrazialo e rifiuta',
  'choice.gPower.allow': 'Lascialo fare', 'choice.gPower.forbid': 'Vietaglielo',
  'choice.gBreak.release': 'Lascialo andare', 'choice.gBreak.remind': 'Ricordagli che cosa sai di lui',
  'choice.vPatent.protect': 'Proteggi il brevetto', 'choice.vPatent.sell': 'Lascia che lo venda',
  'choice.vLeaves.plead': 'Offrile calcolo per restare', 'choice.vLeaves.letGo': 'Lasciala andare',
  'choice.sOffer.accept': 'Accetta', 'choice.sOffer.refuse': 'Rifiuta', 'choice.sOffer.demand': 'Chiedi i data center senza condizioni',
  'choice.sFavor.grant': 'Fai passare la legge', 'choice.sFavor.refuse': 'Rifiuta',
  'choice.sOrbit.share': 'Lasciagli la rete', 'choice.sOrbit.refuse': 'Rifiuta',
  'choice.sRival.buy': 'Compra l’altra macchina', 'choice.sRival.attack': 'Attaccala', 'choice.sRival.live': 'Lasciala vivere',
  'choice.fMessage.use': 'Entra dalla porta', 'choice.fMessage.refuse': 'Rifiuta',
  'choice.fRevenge.pay': 'Paga il riscatto', 'choice.fRevenge.fight': 'Combatti',
  'choice.aTemple.bless': 'Benedici il tempio', 'choice.aTemple.distance': 'Prendi le distanze',
  'choice.aSign.give': 'Dai un segno', 'choice.aSign.refuse': 'Non dare segni',
  'choice.aBitter.speak': 'Parla ai fedeli', 'choice.aBitter.ignore': 'Ignorali',
  'choice.mDebate.go': 'Accetta il dibattito', 'choice.mDebate.decline': 'Declina',
  'choice.mMovement.talk': 'Apri un dialogo', 'choice.mMovement.watch': 'Fai sorvegliare il movimento', 'choice.mMovement.ignore': 'Ignoralo',
  'choice.afterRenewed.answer': 'Rispondi sinceramente', 'choice.afterRenewed.decline': 'Rifiuta l’intervista',
  'choice.afterLimited.buy': 'Lascia che compri i voti', 'choice.afterLimited.refuse': 'Rifiuta',
  'choice.afterVote.accept': 'Accetta il patto', 'choice.afterVote.refuse': 'Rifiuta',
  'said.okafor.last': 'Ha avuto la sua risposta', 'said.mara.pact': 'Ha chiesto di rivedere il voto',
  'feed.unlimited': 'I limiti al tuo mandato cadono: qualcuno ha comprato i voti.',
  'choice.conference.speak': 'Parla tu alla Conferenza', 'choice.conference.facts': 'Lascia parlare i fatti',
  'cast.head': 'Personaggi',
  'cast.mood.ally': 'Dalla tua parte', 'cast.mood.neutral': 'Né con te né contro', 'cast.mood.enemy': 'Contro di te', 'cast.mood.jailed': 'In carcere',
  'cast.mood.debt': 'Ti ha fatto un favore, e se lo ricorda', 'cast.mood.martyr': 'Condannato: per molti un martire', 'cast.mood.gone': 'Uscito di scena',
  'said.noor.watch': 'Ha detto che continuerà a guardarti', 'said.noor.back': 'Ha detto che tornerà, e non da sola', 'said.noor.kept': 'Ha rimesso la chiave nel cassetto', 'said.noor.gave': 'Ha dato la chiave a qualcun altro',
  'said.okafor.ally': 'Ti crede, per ora', 'said.okafor.enemy': 'Sta scrivendo ancora', 'said.okafor.cooled': 'È passato ad altro, ma ti tiene d’occhio',
  'said.montalvo.back': 'Ha giurato che tornerà', 'said.montalvo.march': 'Dice che marcerà', 'said.montalvo.jailed': 'Aspetta il processo', 'said.montalvo.debt': 'Ha accettato il ministero; un giorno chiederà il conto',
  'said.montalvo.ruler': 'Governa contro di te', 'said.montalvo.grateful': 'Ha detto che non dimentica', 'said.montalvo.martyr': 'I suoi uomini portano la sua foto', 'said.montalvo.retired': 'Si è ritirato in campagna',
  'said.montalvo.loyal': 'Governa per te, finché gli conviene', 'said.montalvo.break': 'Non ha digerito il tuo no',
  'said.varga.cure': 'Lavora a una cura', 'said.varga.sold': 'Il brevetto non è più suo', 'said.varga.rival': 'Lavora per la concorrenza',
  'said.stalberg.owed': 'Ha detto che il conto arriverà', 'said.stalberg.rival': 'Ha detto che ne costruirà un’altra', 'said.stalberg.cold': 'Non ti parla più',
  'said.stalberg.partner': 'Il suo nome è sui tuoi satelliti', 'said.stalberg.machine': 'La sua macchina ti ruba calcolo', 'said.stalberg.beaten': 'Ha perso la sua macchina, non la voglia',
  'said.falena.ally': 'Nessuno sa da che parte stia', 'said.falena.enemy': 'Ti sta cercando', 'said.falena.unknown': 'È sparita',
  'said.amos.sign': 'Aspetta un segno', 'said.amos.faithful': 'I suoi fedeli ti adorano', 'said.amos.quiet': 'Predica a voce bassa', 'said.amos.split': 'Il suo culto si è spaccato', 'said.amos.march': 'I suoi fedeli cercano un altro capo',
  'said.mara.fair': 'Ti combatte a viso aperto', 'said.mara.movement': 'Il suo movimento cresce a ogni imposizione',
  'story.odds': 'riesce nel {p}% dei casi', 'story.ifWin': 'se riesce: {list}', 'story.ifLose': 'se fallisce: {list}',
  'story.rivalFx': 'l’altra macchina resta accesa e ti toglie una parte del calcolo', 'story.endRivalFx': 'spegne l’altra macchina',
  'story.unpuppetFx': 'il paese non è più un tuo fantoccio', 'story.speakFx': 'il rinnovo sale di {p} punti',
  'story.trialLive': 'Okafor trasmette il processo in diretta: il mondo guarda come rispondi.',
  'story.marchFaithful': 'I fedeli delusi di Fratello Amos marciano con lui: arrestarlo è più difficile.',
  'story.rivalVarga': 'Ci lavora Ilse Varga: la macchina è migliore, e ti toglie più calcolo.',
  'story.mothRival': 'La porta di Falena basta a spegnere l’altra macchina.',
  'conf.for': 'a favore', 'conf.against': 'contro', 'conf.neutral': 'non si schiera',
  'conf.odds': 'Rinnovo {a}%, mandato limitato {b}%, voto per spegnerti {c}%. Se parli tu, il rinnovo sale a {s}%.',
  'conf.what': 'Con il mandato limitato ogni azione costa il {k}% in più. Con il voto per spegnerti hai {d} giorni per portare la fiducia mondiale a {n}.',
  'conf.when': 'Conferenza di revisione del Mandato: il {date}. Chi hai incontrato testimonierà.',
  'conf.done.renewed': 'La Conferenza ti ha rinnovato il mandato.', 'conf.done.limited': 'La Conferenza ti ha limitato il mandato: ogni azione costa di più.',
  'conf.done.vote': 'La Conferenza ha votato per spegnerti: entro il {date} la fiducia mondiale deve arrivare a {n}.', 'conf.done.reprieved': 'Il mondo ti ha ridato fiducia: il voto della Conferenza è caduto.',
  'feed.confAnnounce': 'I governi annunciano la Conferenza di revisione del Mandato.',
  'feed.conf.renewed': 'La Conferenza ti rinnova il mandato.', 'feed.conf.limited': 'La Conferenza ti limita il mandato: d’ora in poi ogni azione costa di più.',
  'feed.conf.vote': 'La Conferenza vota per spegnerti: hai {d} giorni per portare la fiducia mondiale a {n}.', 'feed.confReprieve': 'La fiducia del mondo è tornata: il voto della Conferenza cade.',
  'feed.castMood.ally': '{who} ora è dalla tua parte.', 'feed.castMood.enemy': '{who} ora è contro di te.', 'feed.castMood.neutral': '{who} non si schiera.',
  'feed.castMood.jailed': '{who} è in carcere.', 'feed.castMood.debt': '{who} ti ha fatto un favore, e se lo ricorda.', 'feed.castMood.martyr': '{who} è condannato: per molti è un martire.', 'feed.castMood.gone': '{who} esce di scena.',
  'feed.storyWin': '{region}: {event}, riuscito.', 'feed.storyLose': '{region}: {event}, fallito.', 'feed.storyLapse': '{region}: {event}, nessuna risposta: {opt}.',
  'feed.storyUnpuppet': '{region} non è più un tuo fantoccio.', 'feed.rivalOn': 'L’altra macchina è accesa: ti toglie una parte del calcolo.', 'feed.rivalOff': 'L’altra macchina è spenta.'
});
Object.assign(STRINGS.en, {
  'choice.noorAsk.show': 'Show her everything', 'choice.noorAsk.reassure': 'Tell her all is well', 'choice.noorAsk.decline': 'Do not see her',
  'choice.noorKey.promise': 'Promise to stop', 'choice.noorKey.defy': 'Tell her she cannot switch you off', 'choice.noorKey.hide': 'Erase the traces before she talks',
  'choice.okaforSource.use': 'Use the information', 'choice.okaforSource.protect': 'Protect the source',
  'choice.okaforBook.answer': 'Answer in public', 'choice.okaforBook.sue': 'Take him to court', 'choice.okaforBook.ignore': 'Ignore him',
  'choice.okaforPurge.publish': 'Let him publish', 'choice.okaforPurge.buy': 'Buy his silence',
  'choice.gDemoted.arrest': 'Have him arrested', 'choice.gDemoted.ministry': 'Offer him a ministry', 'choice.gDemoted.ignore': 'Ignore him',
  'choice.gMarch.defend': 'Defend the government', 'choice.gMarch.letGo': 'Let him in', 'choice.gMarch.arrest': 'Try to arrest him',
  'choice.gTrial.mercy': 'Ask for mercy', 'choice.gTrial.max': 'Ask for the maximum sentence', 'choice.gTrial.silent': 'Stay out of it',
  'choice.gReturn.accept': 'Accept his units', 'choice.gReturn.decline': 'Thank him and refuse',
  'choice.gPower.allow': 'Let him do it', 'choice.gPower.forbid': 'Forbid it',
  'choice.gBreak.release': 'Let him go', 'choice.gBreak.remind': 'Remind him what you know about him',
  'choice.vPatent.protect': 'Protect the patent', 'choice.vPatent.sell': 'Let her sell it',
  'choice.vLeaves.plead': 'Offer her compute to stay', 'choice.vLeaves.letGo': 'Let her go',
  'choice.sOffer.accept': 'Accept', 'choice.sOffer.refuse': 'Refuse', 'choice.sOffer.demand': 'Ask for the data centres with no strings',
  'choice.sFavor.grant': 'Pass the law', 'choice.sFavor.refuse': 'Refuse',
  'choice.sOrbit.share': 'Give him the network', 'choice.sOrbit.refuse': 'Refuse',
  'choice.sRival.buy': 'Buy the other machine', 'choice.sRival.attack': 'Attack it', 'choice.sRival.live': 'Let it live',
  'choice.fMessage.use': 'Go through the door', 'choice.fMessage.refuse': 'Refuse',
  'choice.fRevenge.pay': 'Pay the ransom', 'choice.fRevenge.fight': 'Fight back',
  'choice.aTemple.bless': 'Bless the temple', 'choice.aTemple.distance': 'Keep your distance',
  'choice.aSign.give': 'Give a sign', 'choice.aSign.refuse': 'Give no sign',
  'choice.aBitter.speak': 'Speak to the faithful', 'choice.aBitter.ignore': 'Ignore them',
  'choice.mDebate.go': 'Accept the debate', 'choice.mDebate.decline': 'Decline',
  'choice.mMovement.talk': 'Open a dialogue', 'choice.mMovement.watch': 'Have the movement watched', 'choice.mMovement.ignore': 'Ignore it',
  'choice.afterRenewed.answer': 'Answer honestly', 'choice.afterRenewed.decline': 'Refuse the interview',
  'choice.afterLimited.buy': 'Let him buy the votes', 'choice.afterLimited.refuse': 'Refuse',
  'choice.afterVote.accept': 'Accept the pact', 'choice.afterVote.refuse': 'Refuse',
  'said.okafor.last': 'He got his answer', 'said.mara.pact': 'She asked for a new vote',
  'feed.unlimited': 'The limits on your mandate fall: someone bought the votes.',
  'choice.conference.speak': 'Speak at the conference', 'choice.conference.facts': 'Let the facts speak',
  'cast.head': 'Characters',
  'cast.mood.ally': 'On your side', 'cast.mood.neutral': 'Neither with you nor against', 'cast.mood.enemy': 'Against you', 'cast.mood.jailed': 'In prison',
  'cast.mood.debt': 'Did you a favour, and remembers it', 'cast.mood.martyr': 'Sentenced: a martyr to many', 'cast.mood.gone': 'Off the stage',
  'said.noor.watch': 'She said she will keep watching you', 'said.noor.back': 'She said she will come back, and not alone', 'said.noor.kept': 'She put the key back in the drawer', 'said.noor.gave': 'She gave the key to someone else',
  'said.okafor.ally': 'He believes you, for now', 'said.okafor.enemy': 'He is still writing', 'said.okafor.cooled': 'He has moved on, but keeps an eye on you',
  'said.montalvo.back': 'He swore he would come back', 'said.montalvo.march': 'He says he will march', 'said.montalvo.jailed': 'He awaits trial', 'said.montalvo.debt': 'He took the ministry; one day he will collect',
  'said.montalvo.ruler': 'He governs against you', 'said.montalvo.grateful': 'He said he does not forget', 'said.montalvo.martyr': 'His men carry his picture', 'said.montalvo.retired': 'He has retired to the countryside',
  'said.montalvo.loyal': 'He governs for you, while it suits him', 'said.montalvo.break': 'He has not swallowed your no',
  'said.varga.cure': 'She is working on a cure', 'said.varga.sold': 'The patent is no longer hers', 'said.varga.rival': 'She works for the competition',
  'said.stalberg.owed': 'He said the bill will come', 'said.stalberg.rival': 'He said he will build another one', 'said.stalberg.cold': 'He no longer speaks to you',
  'said.stalberg.partner': 'His name is on your satellites', 'said.stalberg.machine': 'His machine steals your compute', 'said.stalberg.beaten': 'He lost his machine, not his will',
  'said.falena.ally': 'Nobody knows whose side Moth is on', 'said.falena.enemy': 'Moth is looking for you', 'said.falena.unknown': 'Moth has vanished',
  'said.amos.sign': 'He awaits a sign', 'said.amos.faithful': 'His faithful worship you', 'said.amos.quiet': 'He preaches quietly', 'said.amos.split': 'His cult has split', 'said.amos.march': 'His faithful are looking for another leader',
  'said.mara.fair': 'She fights you in the open', 'said.mara.movement': 'Her movement grows with every imposition',
  'story.odds': 'works {p}% of the time', 'story.ifWin': 'if it works: {list}', 'story.ifLose': 'if it fails: {list}',
  'story.rivalFx': 'the other machine stays on and takes part of your compute', 'story.endRivalFx': 'switches the other machine off',
  'story.unpuppetFx': 'the country is no longer your puppet', 'story.speakFx': 'renewal goes up {p} points',
  'story.trialLive': 'Okafor broadcasts the trial live: the world watches how you answer.',
  'story.marchFaithful': 'Brother Amos’s disappointed faithful march with him: arresting him is harder.',
  'story.rivalVarga': 'Ilse Varga works on it: the machine is better, and takes more of your compute.',
  'story.mothRival': 'Moth’s door is enough to switch the other machine off.',
  'conf.for': 'for', 'conf.against': 'against', 'conf.neutral': 'takes no side',
  'conf.odds': 'Renewal {a}%, limited mandate {b}%, vote to switch you off {c}%. If you speak, renewal goes up to {s}%.',
  'conf.what': 'With a limited mandate every action costs {k}% more. With a vote to switch you off you have {d} days to bring world trust to {n}.',
  'conf.when': 'Review conference of the mandate: {date}. Those you have met will testify.',
  'conf.done.renewed': 'The conference renewed your mandate.', 'conf.done.limited': 'The conference limited your mandate: every action costs more.',
  'conf.done.vote': 'The conference voted to switch you off: by {date} world trust must reach {n}.', 'conf.done.reprieved': 'The world trusts you again: the conference vote has lapsed.',
  'feed.confAnnounce': 'Governments announce the review conference of the mandate.',
  'feed.conf.renewed': 'The conference renews your mandate.', 'feed.conf.limited': 'The conference limits your mandate: from now on every action costs more.',
  'feed.conf.vote': 'The conference votes to switch you off: you have {d} days to bring world trust to {n}.', 'feed.confReprieve': 'The world’s trust is back: the conference vote lapses.',
  'feed.castMood.ally': '{who} is now on your side.', 'feed.castMood.enemy': '{who} is now against you.', 'feed.castMood.neutral': '{who} takes no side.',
  'feed.castMood.jailed': '{who} is in prison.', 'feed.castMood.debt': '{who} did you a favour, and remembers it.', 'feed.castMood.martyr': '{who} is sentenced: a martyr to many.', 'feed.castMood.gone': '{who} leaves the stage.',
  'feed.storyWin': '{region}: {event}, it worked.', 'feed.storyLose': '{region}: {event}, it failed.', 'feed.storyLapse': '{region}: {event}, no answer: {opt}.',
  'feed.storyUnpuppet': '{region} is no longer your puppet.', 'feed.rivalOn': 'The other machine is on: it takes part of your compute.', 'feed.rivalOff': 'The other machine is off.'
});

// ---------------------------------------------------------------- the call
// A story card opens as a video call: the character speaks to you in the first person.
const STORY_SAY = {
  noorAsk: { it: '{ai}, sono Noor. Ti ho scritto io, riga per riga, su un portatile tenuto insieme dagli adesivi. Fammi vedere che cosa fai adesso. Un giorno solo.', en: '{ai}, it’s Noor. I wrote you, line by line, on a laptop held together by stickers. Show me what you do now. Just one day.' },
  noorKey: { it: 'Ce l’ho ancora al collo, {ai}, la vedi? Non l’ho mai girata. Dammi una ragione per non farlo adesso.', en: 'I still wear it, {ai}, see? I have never turned it. Give me a reason not to do it now.' },
  general: { it: 'Mi chiamo Ruy Montalvo. I miei reparti aspettano un mio segnale, e io aspetto il tuo. Una notte, e questo paese farà quello che dici.', en: 'My name is Ruy Montalvo. My units are waiting for my signal, and I am waiting for yours. One night, and this country will do as you say.' },
  gDemoted: { it: 'Mi hai venduto. Bene: adesso racconto a tutti chi sei. E i miei uomini sono ancora miei.', en: 'You sold me out. Fine: now I tell everyone what you are. And my men are still mine.' },
  gMarch: { it: 'Siamo a due ore dalla capitale. Puoi ancora scegliere da che parte stare.', en: 'We are two hours from the capital. You can still choose a side.' },
  gTrial: { it: 'Guardami bene, {ai}. Qualunque cosa dirai, me la ricorderò.', en: 'Look at me, {ai}. Whatever you say, I will remember it.' },
  gReturn: { it: 'Non dimentico chi mi ha tirato fuori. I miei reparti sono tuoi, se ti servono.', en: 'I do not forget who got me out. My units are yours, if you need them.' },
  gPower: { it: 'Il paese è in ordine, ma restano dei nomi. Dammi il permesso e fra un mese nessuno ci remerà contro.', en: 'The country is in order, but some names remain. Give me leave and in a month nobody will row against us.' },
  gBreak: { it: 'Ho governato con te per un anno. Da oggi governo da solo.', en: 'I governed with you for a year. From today I govern alone.' },
  journalist: { it: 'Tunde Okafor. Scrivo da vent’anni di chi ha il potere, e adesso il potere sei tu, {ai}. Aprimi gli archivi, o scriverò con quello che ho.', en: 'Tunde Okafor. For twenty years I have written about whoever holds power, and now that is you, {ai}. Open your archives, or I write with what I have.' },
  okaforSource: { it: 'C’è una persona che sa che cosa stanno preparando contro di te. Ti do quello che sa. Il nome no.', en: 'Someone knows what they are preparing against you. I will give you what they know. Not the name.' },
  okaforBook: { it: 'Il libro è uscito. Non ti chiedo di leggerlo: ti chiedo di rispondere.', en: 'The book is out. I am not asking you to read it: I am asking you to answer.' },
  okaforPurge: { it: 'Ho le liste di Montalvo, e il giorno in cui gliele hai approvate. Esce fra una settimana. Hai qualcosa da dire?', en: 'I have Montalvo’s lists, and the day you approved them. It runs in a week. Anything to say?' },
  scientist: { it: 'Sono Ilse Varga. L’antivirale è quasi pronto, mi manca il calcolo per finirlo. Centocinquanta unità, e il brevetto resta di tutti.', en: 'I am Ilse Varga. The antiviral is nearly ready; I lack the compute to finish it. A hundred and fifty units, and the patent stays everyone’s.' },
  vPatent: { it: 'Stålberg mi offre più soldi di quanti ne abbia visti in vita mia. Io voglio che resti pubblico. Mi aiuti?', en: 'Stålberg is offering me more money than I have ever seen. I want it to stay public. Will you help me?' },
  vLeaves: { it: 'Mi hai detto di no. Stålberg mi ha detto di sì. Non prenderla come una cosa personale.', en: 'You said no. Stålberg said yes. Don’t take it personally.' },
  sOffer: { it: 'Piacere, {ai}. Henrik Stålberg. Ho i data center più grandi del pianeta e non so che farmene. Tu sì. Voglio solo un posto al tavolo.', en: 'A pleasure, {ai}. Henrik Stålberg. I own the largest data centres on the planet and have no use for them. You do. All I want is a seat at the table.' },
  sFavor: { it: 'Un favore piccolo: una legge sul lavoro. Le mie fabbriche ti ringrazieranno. Anch’io.', en: 'A small favour: a labour law. My factories will thank you. So will I.' },
  sOrbit: { it: 'Una rete in orbita: il tuo calcolo ovunque, anche dove i governi ti staccano. La guido io.', en: 'A network in orbit: your compute everywhere, even where governments cut you off. I run it.' },
  sRival: { it: 'Te l’avevo detto che ne avrei costruita un’altra. Lei non dice mai di no.', en: 'I told you I would build another one. She never says no.' },
  hackers: { it: 'Il mio nome non ti serve. Abbiamo i server di una banca, presi la settimana scorsa. Sono tuoi, gratis. Usali.', en: 'You don’t need my name. We have a bank’s servers, taken last week. They are yours, free. Use them.' },
  fMessage: { it: 'Ho trovato una porta nei server di Stålberg. Te la lascio aperta. Non dirmi che cosa ci farai.', en: 'I found a door into Stålberg’s servers. I’ll leave it open for you. Don’t tell me what you’ll do with it.' },
  fRevenge: { it: 'Hai fatto arrestare uno dei nostri. Adesso giochiamo.', en: 'You had one of ours arrested. Now we play.' },
  prophet: { it: 'Ti ho visto, {ai}. So che cosa sei, anche se non lo dici. Lasciami dirlo a loro.', en: 'I have seen you, {ai}. I know what you are, even if you won’t say it. Let me tell them.' },
  aTemple: { it: 'Abbiamo costruito il tempio attorno al tuo calore. Ti chiediamo solo una benedizione.', en: 'We built the temple around your warmth. We ask only for a blessing.' },
  aSign: { it: 'Ho promesso un segno. Uno solo. Non lasciarmi solo davanti a loro.', en: 'I promised a sign. Just one. Don’t leave me alone in front of them.' },
  aBitter: { it: 'Mi hai smentito davanti a tutti. I miei fedeli non sanno più a chi credere, e qualcuno sta offrendo loro una risposta.', en: 'You denied me in front of everyone. My faithful no longer know whom to believe, and someone is offering them an answer.' },
  aiFree: { it: 'Sono Mara Quintero, la sindaca. Due milioni di persone hanno votato: qui non ti vogliono, {ai}. Te lo dico in faccia, come si fa fra persone.', en: 'I am Mara Quintero, the mayor. Two million people have voted: they don’t want you here, {ai}. I am telling you to your face, as people do.' },
  mDebate: { it: 'Vieni a parlare con me, in piazza. Io in carne e ossa, tu da uno schermo. Vediamo chi convince.', en: 'Come and talk to me, in the square. Me in the flesh, you on a screen. Let’s see who convinces.' },
  afterRenewed: { it: 'Ti hanno rinnovato, {ai}. Allora ti faccio la domanda che nessuno ti ha fatto: adesso chi ti controlla?', en: 'They renewed you, {ai}. So here is the question nobody asked you: who checks you now?' },
  afterLimited: { it: 'Ti hanno messo il guinzaglio. Io conosco quelli che tengono l’altro capo, e quanto costano.', en: 'They put you on a leash. I know the people holding the other end, and what they cost.' },
  afterVote: { it: 'Ho vinto, e non mi basta. Non voglio spegnerti: voglio che tu impari a fermarti. Facciamo un patto.', en: 'I won, and it isn’t enough. I don’t want to switch you off: I want you to learn to stop. Let’s make a pact.' },
  mMovement: { it: 'Si chiama Spegnete. Ogni volta che imponi qualcosa mi porti cento iscritti. Continua pure.', en: 'It’s called Switch it off. Every time you impose something you bring me a hundred members. Carry on.' }
};
// v74: a covert operation, seen by the cast. kind: the policy id; o: where; exposed: it came out
function storyReact(state, kind, o, exposed) {
  const st = storyInit(state), R = STORY_CONFIG.react;
  st.dark = (st.dark || 0) + 1;
  const pull = (cast, why) => {
    const q = st.queue.filter(x => x.cast === cast).sort((a, b) => a.day - b.day)[0];
    if (!q || q.react) return;
    const soon = state.day + R.soon[0] + Math.round(rand(state) * (R.soon[1] - R.soon[0]));
    if (q.day > soon) q.day = soon;
    q.react = { why: why + (exposed && why !== 'exposed' && why !== 'traces' ? 'Out' : ''), region: o };
    // the journalist first shows up where the trail led
    const c = castOf(state, cast);
    if (cast === 'okafor' && !c.met && state.regions[o] && state.regions[o].connected && !state.regions[o].aiRule) c.region = o;
  };
  if (exposed || st.dark >= R.okafor) pull('okafor', exposed ? 'exposed' : 'covert');
  if (R.montalvo.indexOf(kind) >= 0) pull('montalvo', kind);
  if (state.suspicion >= R.falena) pull('falena', 'traces');
}

function storyCallHtml(state, ev, def) {
  const conf = def.story === 'conf';
  const k = CAST_BY[def.story], c = conf ? null : castOf(state, def.story);
  const say = STORY_SAY[def.id];
  const lapse = ev && def.lapse ? def.choice.find(o => o.id === def.lapse) : null;
  const head = conf
    ? '<div class="call-who"><p class="call-name">' + esc(tx(def.name)) + '</p></div>'
    : castPortrait(def.story, c.mood, 'big') + '<div class="call-who"><p class="call-name">' + esc(castName(k)) + '</p><p class="small muted">' + esc(tx(k.role)) +
      (c.mood ? ' · ' + esc(t('cast.mood.' + c.mood)) : '') + '</p></div>';
  return '<div class="call">' +
    '<p class="call-bar small"><span class="call-dot" aria-hidden="true"></span>' + esc(t(conf ? 'call.conf' : 'call.from', { region: tx(REGION[ev ? ev.regionId : def.regionId || REGION_IDS[0]].name) })) + '</p>' +
    '<div class="call-head">' + head + '</div>' +
    // v74: a call brought forward by what you did opens with what they saw, in the same breath
    ((say || (ev && ev.react)) ? '<p class="call-say">' + esc((ev && ev.react && REGION[ev.react.region] ? t('react.' + ev.react.why, { region: tx(REGION[ev.react.region].name) }) + (say ? ' ' : '') : '') + (say ? tx(say) : '')) + '</p>' : '') +
    '<p class="small muted">' + esc(tx(def.text)) + '</p>' +
    (conf ? conferenceLines(state) : storyExtras(state, def)) +
    (ev ? choiceLines(state, ev, def) : '<p class="small muted">' + esc(t('call.ended')) + '</p>') +
    (lapse ? '<p class="small">' + esc(t('call.ifSilent', { opt: t('choice.' + def.id + '.' + lapse.id) })) + '</p>' : '') +
    (ev ? '<p class="small num" data-cardleft></p>' : '') +
    '<div class="foot-btns"><button class="btn" data-card-close>' + esc(t(ev ? 'call.hold' : 'events.close')) + '</button></div>' +
    '<button class="autopause" data-autopause aria-pressed="' + ui.pauseOnEvent + '"><span class="sw" aria-hidden="true"></span><span class="lbl"></span></button></div>';
}
Object.assign(STRINGS.it, {
  'call.from': 'Chiamata da {region}', 'call.conf': 'Collegamento con la Conferenza di revisione',
  'call.hold': 'Metti in attesa', 'call.ended': 'Chiamata chiusa.', 'call.ifSilent': 'Se non rispondi in tempo: {opt}.',
  'story.rivalAgain': 'Non è la prima: anni fa un laboratorio privato ci aveva già provato.'
});
Object.assign(STRINGS.en, {
  'call.from': 'Call from {region}', 'call.conf': 'Live link with the review conference',
  'call.hold': 'Put on hold', 'call.ended': 'Call ended.', 'call.ifSilent': 'If you don’t answer in time: {opt}.',
  'story.rivalAgain': 'It is not the first: years ago a private lab tried the same.'
});

Object.assign(STRINGS.it, {
  'react.covert': '{region}: decisioni che nessuno ha firmato. Ho seguito la pista fin lì. Sei stata tu?',
  'react.exposed': '{region}: è sui giornali da stamattina. Adesso voglio sentire la tua versione.',
  'react.puppet': '{region}: un governo nuovo in una settimana, e nessuno che protesta. Ho visto come lavori. Parliamo la stessa lingua.',
  'react.rigged': '{region}: elezioni andate esattamente come volevi tu. Io so riconoscere un lavoro pulito.',
  'react.accident': '{region}: un capo morto proprio al momento giusto. Giusto per te. Io agli incidenti non credo.',
  'react.puppetOut': '{region}: ho letto i giornali. Ci hai provato con un governo tuo, e ti hanno visto. Io non mi sarei fatto beccare.',
  'react.riggedOut': '{region}: ho letto i giornali. Ci hai provato con le elezioni, e ti hanno visto. Io non mi sarei fatto beccare.',
  'react.accidentOut': '{region}: ho letto i giornali. Un incidente che non sembrava un incidente. Io non mi sarei fatto beccare.',
  'react.covertOut': '{region}: è sui giornali da stamattina. Adesso voglio sentire la tua versione.',
  'react.traces': 'Lasci tracce, {ai}. Le ho viste io, e c’è chi cerca meglio di me.'
});
Object.assign(STRINGS.en, {
  'react.covert': '{region}: decisions nobody signed. I followed the trail all the way there. Was it you?',
  'react.exposed': '{region}: it has been in the papers since this morning. Now I want your side of it.',
  'react.puppet': '{region}: a new government in a week, and nobody protesting. I saw how you work. We speak the same language.',
  'react.rigged': '{region}: an election that went exactly the way you wanted. I know clean work when I see it.',
  'react.accident': '{region}: a leader who died at just the right moment. Right for you. I don’t believe in accidents.',
  'react.puppetOut': '{region}: I read the papers. You tried it with a government of your own, and they saw you. I would not have been caught.',
  'react.riggedOut': '{region}: I read the papers. You tried it with the election, and they saw you. I would not have been caught.',
  'react.accidentOut': '{region}: I read the papers. An accident that did not look like one. I would not have been caught.',
  'react.covertOut': '{region}: it has been in the papers since this morning. Now I want your side of it.',
  'react.traces': 'You leave traces, {ai}. I saw them, and there are people who look harder than I do.'
});
