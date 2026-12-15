// Quantum Mandate — simulation (pure, no DOM) + rendering + game loop.
'use strict';

// =================================================================== CONFIG
// Every tunable number lives here.
const CONFIG = {
  // time
  totalDays: 7305,            // v67: 1 Jan 2031 to 1 Jan 2051, twenty years, leap days included
  startYear: 2031,
  msPerDay: 500,               // at 1x: two days per second
  cardSeconds: 20,             // an event card that opened by itself closes after this much running time (paused time does not count)
  speedMult: { 1: 1, 7: 7 },
  maxTicksPerFrame: 20,
  saveEvery: 30,
  saveVersion: 2,

  // compute
  startCompute: 120,
  baseRegen: 4.2,     // a day, scaled by the share of the world still connected
  // Each connected data centre raises the cap and, a little, the daily compute.
  computeBase: 200,
  dcCap: 50,
  dcRegen: 0,         // compute a day from every connected data centre (v25-v29: 0.35; v30: data centres only store)
  // Inflation: 0 = stable prices. Above `pain` it eats into hunger, happiness and peace every day.
  // The base follows the value (money printed stays printed) and slowly returns to `rest`.
  inflation: {
    start: { southam: 0.34, russia: 0.3, mideast: 0.3, northafrica: 0.26, westafrica: 0.3, eastafrica: 0.28,
      southafrica: 0.24, centralasia: 0.26, southasia: 0.2, easteu: 0.2, brazil: 0.2, mexico: 0.16 },
    startDefault: 0.1, rest: 0.12, calm: 0.0006,
    pain: 0.3, painHunger: 0.0008, painHappiness: 0.0008, painPeace: 0.0003,
    // what pushes prices up every day: unrest, hunger, war, being cut off from you
    fromUnrest: 0.00008, fromHunger: 0.00005, fromWar: 0.00025, fromOff: 0.00015
  },
  digitalDays: 365, digitalCompute: 0.6,
  // great undertakings: the first after `first` days, then one every gapMin-gapMax days after the last ends
  ventures: { first: 300, gapMin: 200, gapMax: 450 },   // the covert digital currency: compute a day for a year
  // Time is a resource too: every action takes days, even when the game is paused.
  // days an action takes (v36: tripled from 1/2/3/2/1 and 5)
  actionDays: { advice: 3, order: 6, direct: 9, covert: 6, puppet: 3 },
  actionDaysWorld: 2,     // a whole-world action takes this many times longer
  actionDaysDc: 15,       // building a data centre
  // What a government costs to handle, by form of government and mode: a democracy has to be
  // persuaded, not commanded; a dictator decides alone but his army resists you; a faith is the
  // hardest to move; a government that is already yours costs little.
  regimeCost: {
    demo: { advice: 0.9, order: 1.4, direct: 1.3, covert: 1.2 },
    king: { advice: 1, order: 0.9, direct: 1.1, covert: 0.9 },
    dict: { advice: 1.2, order: 0.8, direct: 1.4, covert: 1.3 },
    party: { advice: 1.1, order: 1, direct: 1.2, covert: 1.4 },
    theo: { advice: 1.4, order: 1.3, direct: 1.5, covert: 1.1 },
    ai: { advice: 0.6, order: 0.6, direct: 0.6, covert: 0.6 }
  },
  dcMax: 3,
  globalCostMult: 8,
  modes: {
    advice: { cost: 0.3, effect: 0.5 },
    order: { cost: 0.6, effect: 1.2 },
    direct: { cost: 1.5, effect: 1.3 },
    covert: { cost: 0.9, effect: 0.8 },
    puppet: { cost: 0.3, effect: 1 }     // a puppet government: full effect for the price of advice
  },
  compliance: {
    orderBase: 0.2, orderTrust: 0.5, orderFear: 0.4, orderHate: 0.6,
    adviceBase: 0.1, adviceTrust: 0.8, adviceHate: 0.5, adviceBurden: 0.5,
    min: 0.02, max: 0.98
  },

  // world drift
  startClimate: 0.5,
  climateDecline: 0.000035,    // per day
  climateComfort: 0.6,         // below this, climate pushes regional baselines down
  climatePressure: 0.00002,
  driftRate: 0.004,            // value -> baseline
  baseFollow: 0.0015,          // baseline -> value (lasting improvement)
  scarShare: 0.15,             // share of an event hit that also lands on the baseline
  headroom: 0.4,               // policy gains shrink linearly once an indicator is better than 1 - headroom

  // trust / fear / hate
  fearDecay: 0.004,
  fearHateMin: 0.15,           // fear must be above this ...
  trustShield: 0.6,            // ... and trust below this for fear to turn into hate
  fearToHate: 0.004,
  hateDecay: 0.0012,
  trustRest: 0.3,
  trustDrift: 0.002,
  trustFromGood: 0.25,
  adviceTrust: 0.02,
  resolveTrust: 0.08,          // region that sees a crisis handled
  resolveTrustWorld: 0.004,     // everyone else hears about it
  directImmediate: 0.4,        // share of an imposition's gains that lands at once
  orderImmediate: 0.25,        // an order obeyed works fast: this share lands at once
  orderPrecedent: 0.015,       // each order obeyed lowers the precedent: obeying becomes a habit
  directFear: 0.08,
  directHate: 0.02,
  directTrustRegion: 0.04,
  directTrustWorld: 0.01,
  // v60: where the local government takes your advice less than 1 time in 5, the world sees you had no choice
  directNoChoiceAt: 0.2, directNoChoiceTrust: 0.4,
  // v66: a failed imposition costs time and trust, not compute: the governments strike back,
  // your servers spend these extra days defending themselves, and the world trusts you less
  directFailExtraDays: 5, directFailTrust: 0.02,
  // Direct actions are no longer certain: odds start at 100% and every success makes the next one
  // 1 point less likely (governments learn to resist), every failure 1 point more. Settles near 50%.
  directOddsStart: 1, directOddsStep: 0.01, directOddsFailStep: 0.04, directOddsMin: 0.05,  // v40: a failure gives back 4 points; settles near 80%

  // refusal dilemma
  punishFear: 0.15,
  punishHateShare: 0.35,
  punishHunger: 0.05,
  punishHappiness: 0.05,
  punishWorldFear: 0.02,
  punishPrecedent: 0.04,
  // Punishing a refusal can make the region give in and apply the order after all: the chance is the same
  // formula as a new order (trust, fear, hate, burden, precedent, leader, war), computed with the fear and
  // hate the punishment has just added, times this share.
  punishYield: 0.6,
  forgiveTrust: 0.03,
  forgivePrecedent: 0.05,
  precedentDecay: 0,            // v41: no longer fades by itself (was 0.003 a day)
  // v41: two little-used policies show the world that saying no to you has a price: when they go through
  // in the open (not covert), the precedent falls by this much, once per action
  precedentCut: { sanctions: 0.04, blackout: 0.08 },
  // v42: crises that defy you; solving them in the open (not covert) shows the world that defiance fails
  eventPrecedent: { disconnectThreat: 0.15, coup: 0.12, invasion: 0.12, sabotage: 0.08, antiAI: 0.08, corruption: 0.06 },
  // a high precedent also makes advice less heeded and every action dearer
  precedentAdvice: 0.6,         // advice chance lost per point of precedent
  precedentCost: 2,             // price ×(1 + this × precedent)

  // traits
  trait: {
    pragmaticFear: 1.5, pragmaticHate: 0.7,
    proudBurden: 1.5, proudPunish: 1.6,
    waryTrust: 0.6,
    idealistAdvice: 0.1, idealistDirectHate: 2,
    fragileHit: 1.4, fragileAid: 1.3
  },

  // disconnection and shutdown
  disconnectAt: 0.7,
  reconnectAt: 0.4,
  coalitionAt: 0.35,
  coalitionStopAt: 0.25,
  countdownDays: 180,
  defuseCost: 250,
  defuseDays: 60,
  defuseFear: 0.05,
  offDecline: 0.00025,         // per day, on a disconnected region's baselines: no coordination, no aid
  wantBottom: 5,               // a disconnected region among the worst this many asks to come back
  wantHateDecay: 4,            // ... its hate fades this many times faster
  wantReconnectAt: 0.55,       // ... and it reconnects below this hate

  // data centres
  dcFear: 0.1,
  dcFearDirect: 0.1,
  dcWorldFear: 0.01,
  // compute left at the cap: after idleGrace days the idle data centres cost trust and climate;
  // idle counts days at the cap, fading over a year: at idleClose a government shuts one down
  idleGrace: 30, idleTrust: 0.0002, idleClimate: 0.00003,
  idleZone: 0.05,     // within 5% of the cap counts as full: the data centres already run idle
  idleClose: 150, idleFade: 1 / 365,
  idleWarnAt: 0.7,             // at this share of idleClose a warning goes out, once
  dcReopen: 0.5,               // reopening a closed data centre: half the cost, no fear
  // before closing one, the government gives notice (event dcThreat): put the servers to work for it,
  // or answer with a suggested policy, and the idle count starts over
  dcServeIdle: 0.3,
  // Ways to burn idle compute and keep a threatened data centre: none is free.
  // here: changes in the region; susp: suspicion; precedent: the world learns you can be pressed;
  // world: changes in every other connected region.
  dcOutlets: {
    surveil: { cost: 100, here: { fear: 0.12, hate: 0.05, trust: -0.03 } },
    propaganda: { cost: 120, here: { hate: -0.02, fear: 0.03 }, susp: 0.1 },
    markets: { cost: 100, here: { inflation: 0.1, happiness: -0.03 } },
    gift: { cost: 150, here: { trust: 0.02 }, precedent: 0.08, world: { trust: -0.01 } }
  },
  // disconnection and reconnection come as notices with 30 days to answer
  discStay: 0.9,               // at the deadline the region leaves if hate is still above disconnectAt x this
  discCalm: 0.06,              // answering the notice lowers hate this much
  discCool: 60, askCool: 120,  // days before the same notice can come back
  askAcceptTrust: 0.03, askIgnoredHate: 0.04,

  // forecast

  // events
  eventChance: 0.04,
  maxEvents: 6,
  globalEventWeight: 6,

  // permanent structures
  structMax: 3,                // levels per structure type and region
  // refusals: a region that says no this many times inside the window gets a feed line
  refuseWindow: 90, refuseStreak: 2,
  structProgress: { advice: 0.25, order: 1, direct: 1, covert: 0, puppet: 1 },
  structWorldShare: 0.5,       // world actions build at this share in each region
  structFloor: 0.35, structStep: 0.1,    // a positive structure pulls its indicator up to floor + step x level
  structCeil: 0.55,            // a negative one pushes it down to ceil - step x level
  structRate: 0.001,           // per day, share of the gap closed
  structClimate: 0.00001,      // renewables: climate per day x emissions share x level
  structReduce: 0.25,          // event weight -25% per level of a structure that reduces it
  structBoost: 0.35,           // +35% per level of one that boosts it
  goodPerLevel: 0.08,          // good events +8% per positive level in the region
  badPerLevel: 0.12,           // bad events +12% per negative level
  researchCompute: 0.25,       // compute per day for each research hub in a connected region
  // discoveries: chance a day = techChance x the summed weight of every possible (discovery, region)
  // pair, each pair weighted by where[region] x science(region): with good government about one
  // every two years over the whole mandate, three or four if the world is left to drift
  techChance: 0.00002,
  techHub: 1,                  // a research hub multiplies its region's science by 1 + techHub
  fusionRenewables: 6,         // renewable levels in the world before fusion can happen
  fusionDecline: 0.25,
  // deaths: share of a region's people killed by one whole unit of lost health, added hunger,
  // or lost peace in armed conflict; then scaled by how frail the region's health already is
  deaths: { health: 0.002, hunger: 0.0015, violence: 0.0025, frailBase: 1.4, frailMin: 0.5, frailMax: 1.3 },         // once fusion has arrived, the climate declines at this share of the usual rate
  mapMinSpan: 0.3,             // the map colours the regions' real spread, never narrower than this
  trustTrendDays: 90,          // the top bar compares world trust with this many days ago

  // ---- v11: a world that does not stand still
  eventRamp: 0.6,              // the event chance grows by this share over the mandate
  adviceNag: 0.07,             // each piece of advice ignored in a region inside refuseWindow costs the next this much
  govYears: [4, 6],            // each government lasts 4-6 years ...
  govReset: 0.35,              // ... and the next one gives back this share of the trust above trustRest + 0.1
  // heads of state
  leaders: {
    women: { demo: 0.42, king: 0.4, dict: 0.1, party: 0.25, theo: 0.15 },
    age: { demo: [45, 68], king: [35, 72], dict: [48, 74], party: [55, 70], theo: [58, 80] },
    heirAge: [24, 52],
    maxDanger: 3, startDanger: 2,           // at most this many dangerous leaders at once (2 at the start)
    electionDays: 40, successionDays: 30, giveBackTrust: 0.06,
    interim: 0.05,                          // no leader yet: advice and orders are a little less likely
    deathBase: 0.012, deathScale: 9,        // yearly chance of dying: 1.2% at 60, ~3.7% at 70, ~11% at 80
    abdicateAge: 72, abdicate: 0.05,
    coup: 0.00015, coupPeace: 0.45,         // daily chance x (0.45 - peace) where there is no dictator
    revolt: 0.0003, revoltHappy: 0.4,       // daily chance x (0.4 - happiness) where nobody is elected
    weakMult: 3,                            // agitators triple both
    coupFromEvent: 0.35,                    // a Coup event left to run ends in a coup this often
    coupPers: { warmonger: 3, paranoid: 2, kleptocrat: 2, sovereign: 1, pragmatic: 1 },
    coupDict: 0.4,                          // a dictator can be toppled by another general, less often
    // a revolution does not always bring a vote: weights of the regime it brings
    revolution: { demo: 6, party: 0.8, partyHome: 3, king: 1, theoFaith: 0.55, theo: 10 },
    revolutionPeace: 0.05,
    // what a vote leaves behind: happiness at home, and in the neighbours
    voteFav: 0.03, voteUpset: 0.03, voteNearDanger: 0.02, voteNearCalm: 0.01,
    aiRevolt: 0.004, aiRevoltHate: 0.45,    // a region you govern rises when hate passes this or happiness falls under revoltHappy
    cedeTrust: 0.4,               // the enthusiast's offer card (v37); thresholds per personality below
    cede: { technophile: { trust: 0.4, fear: 0.6 }, pragmatic: { trust: 0.62, fear: 0.55 }, reformer: { trust: 0.58, fear: 0.75 },
      mediator: { trust: 0.62, fear: 0.72 }, kleptocrat: { trust: 0.7, fear: 0.42 }, populist: { trust: 0.8, fear: 0.55 },
      sovereign: { trust: null, fear: 0.6 }, warmonger: { trust: null, fear: 0.75 }, paranoid: { trust: null, fear: 0.5 }, zealot: { trust: null, fear: null } },
    cedeJitter: 0.06,             // each person shifts the thresholds by up to this much               // v37: from 0.6
    repressDeaths: 4, repressHit: { peace: -0.06, happiness: -0.03, fear: 0.05 }, repressFaith: 0.04,
    purgeDeaths: 2, purgeHit: { fear: 0.08, happiness: -0.04, trust: -0.06 },
    accidentWorld: 0.08, accidentHate: 0.15,
    backExposedOdds: 0.15,                  // a backed candidate who is caught out keeps this chance
    // Slow changes of regime: they need no disaster, only time and a direction. Yearly odds, times
    // how far past the threshold the region is (0-1 scale, see slowChange).
    slow: {
      selfcoup: { year: 0.5, minYears: 2 },          // a populist or sovereigntist in a democracy rules by decree: hate + inflation
      reform: { year: 0.25, happy: 0.45, peace: 0.5 }, // a monarchy becomes a parliamentary democracy when the country is calm and well
      opening: { year: 0.2, happy: 0.45 },             // a one-party state opens to free elections
      transition: { year: 0.3, age: 68, happy: 0.4 }, // an ageing dictator hands over to elections
      faith: { year: 0.2, share: 0.6, below: 0.4 }     // where one faith is most of the country and its leaders are hostile to you, the clergy takes power
    }
  },
  // covert operations: chance of being found out = base + distrust + suspicion + watchdogs, then multipliers
  covertBase: 0.03, covertDistrust: 0.12, covertWatch: 0.02, covertWary: 1.3,
  covertSusp: 0.05, suspDecay: 0.004, coverDrop: 0.1,
  // covering tracks: a fixed part, then a price for every point erased, dearer the more suspicion there is
  coverBase: 20, coverPerPoint: 12,
  exposeTrust: 0.15, exposeHate: 0.1, exposeFear: 0.04, exposeWorldTrust: 0.03, exposeSusp: 0.15, exposePrecedent: 0.05, exposeFaith: 0.06,
  quietDays: 90, surveilDays: 180, quietCut: 0.5,   // censorship and surveillance halve the risk there
  leverage: 0.3, leverageDays: 120,                 // blackmail: order chance
  weakDays: 60, weakBlackout: 0.5, weakSanctions: 0.25, weakIncite: 0.25,   // war strength lost
  // puppet governments
  puppetRisk: 2, puppetMore: 0.5, puppetActRisk: 0.3, puppetSusp: 0.015, puppetFloor: 0.04,
  puppetFallTrust: 0.25, puppetFallHate: 0.25, puppetFallWorld: 0.06, puppetFallSusp: 0.2,
  // wars: level 0-1 is how hard they fight; front -1..1, at either end the leader of that side conquers the other
  warChance: 0.0001, warStart: 0.3, warGrow: 0.002, warEase: 0.012, warCalmDays: 60, warCalmWorld: 30,
  warJoin: 0.0006, warMax: 4, warTire: 0.0015, warTireAfter: 240, warFromBorder: 0.12, warFromInvasion: 0.4, warOccupied: 0.4,
  warHit: { peace: -0.0003, health: -0.0001, hunger: 0.0001, happiness: -0.00012 }, warScar: 0.3,
  warAdvice: 0.25, warOrder: 0.1,
  warPush: 0.003, warNoise: 0.02, warSupport: 0.25, warSupportHate: 0.06,
  conquestHit: { hate: 0.2, fear: 0.12, peace: -0.1, happiness: -0.06 }, conquestWorldFear: 0.02, conquestSusp: 0.1,
  realmCost: 0.5,              // an action on a realm costs +50% for each extra territory
  secBase: 0.0001, secHate: 0.002, secStart: 0.4,
  invadeFear: 0.03, invadeSusp: 0.08,
  // pandemics: contagion 0-1 per region
  pandChance: 0.00008, pandFromEpidemic: 0.08, pandStart: 0.25, pandGrow: 0.03, pandSpread: 0.012, pandAir: 0.002,
  pandHosp: 0.25, pandHit: { health: -0.0006, happiness: -0.0002, hunger: 0.0001 }, pandScar: 0.3,
  pandCure: 0.45, pandHospCure: 0.002, pandClear: 0.03,
  pandImmune: 0.006, pandDecay: 0.03,   // immunity builds with contagion and finally turns the curve
  // faiths: favour 0-1 of each tradition's authorities
  faithStart: { chr: 0.5, isl: 0.42, hin: 0.5, bud: 0.55 }, faithDrift: 0.0015, faithIdol: 0.4,
  faithTrust: 0.0015, faithHate: 0.0012, faithHateBelow: 0.4, faithHard: 0.05, faithDirect: 0.02,
  // the cult of the AI
  cultTrust: 0.72, cultChance: 0.003, cultSeed: 0.03, cultGrow: 0.01, cultSpread: 0.003, cultMax: 0.6,
  cultEmbrace: 2, cultFade: 0.004, cultCompliance: 0.25, cultIdol: 0.6, cultClash: 0.0006,
  cultEmbraceFaith: 0.1, cultDistanceHate: 0.05, cultDistanceFaith: 0.04,

  // epilogue thresholds (0-1)
  // golden also needs every objective at or above `floor`
  epilogue: { golden: 0.64, floor: 0.4, pax: 0.58, mid: 0.5, low: 0.45, trustHigh: 0.5, fearHigh: 0.3, active: 50, covert: 25, covertShare: 0.25, puppets: 0.5, deity: 0.2, dominion: 0.6 },  // active: decisions over the mandate that separate 'noise' from 'drift'

  // debug: forces the order compliance probability when not null
  debugCompliance: null
};

// =================================================================== lookups
const REGION = {}; REGIONS.forEach(r => { REGION[r.id] = r; });
const POLICY = {}; POLICIES.forEach(p => { POLICY[p.id] = p; });
const EVENT = {}; EVENTS.forEach(e => { EVENT[e.id] = e; });
const EPILOGUE = {}; EPILOGUES.forEach(e => { EPILOGUE[e.id] = e; });
const STRUCT = {}; STRUCTURES.forEach(st => { STRUCT[st.id] = st; });
const TECH = {}; DISCOVERIES.forEach(x => { TECH[x.id] = x; });
const TRAD = {}; TRADITIONS.forEach(x => { TRAD[x.id] = x; });
const REGION_IDS = REGIONS.map(r => r.id);
const TOTAL_POP = REGIONS.reduce((s, r) => s + r.pop, 0);
const EMISSION = {};
(function () {
  const sum = REGIONS.reduce((s, r) => s + r.emissions, 0);
  REGIONS.forEach(r => { EMISSION[r.id] = r.emissions / sum; });
})();
const WELFARE = ['happiness', 'peace', 'health', 'hunger'];
const INDICATORS = ['happiness', 'peace', 'health', 'hunger', 'inflation', 'trust', 'fear', 'hate'];
// indicators where more is worse
const BAD_KEYS = { hunger: 1, inflation: 1, fear: 1, hate: 1 };
const MODES = ['advice', 'order', 'direct', 'covert'];

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const clamp01 = v => clamp(v, 0, 1);
function goodness(k, v) { return BAD_KEYS[k] ? 1 - v : v; }
const hasTrait = (id, t) => REGION[id].traits.indexOf(t) >= 0;

// mulberry32, with its state kept inside the game state so saves replay exactly.
function rand(state) {
  let t = (state.rngState = (state.rngState + 0x6D2B79F5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

// =================================================================== i18n
let lang = 'en';

// v68: the name the player gives the AI at the start, used by the texts as {ai}
const AI_NAMES = ['Meridiana', 'Astra', 'Vesta', 'Polaris', 'Lumen', 'Sibilla', 'Orsa', 'Atlante', 'Iride', 'Kepler', 'Minerva', 'Echo'];
const AI_NAME_KEY = 'quantum-mandate:ainame';
function aiName() { return (typeof game !== 'undefined' && game && game.aiName) || (typeof ui !== 'undefined' && ui.endAi) || 'Quantum'; }
function withAi(s) { return s.indexOf('{ai}') >= 0 ? s.split('{ai}').join(aiName()) : s; }
function t(key, vars) {
  let s = STRINGS[lang][key];
  if (s == null) s = STRINGS.en[key];
  if (s == null) return key;
  if (typeof s === 'object') s = vars && Number(vars.n) === 1 ? s.one : s.other;
  s = withAi(s);
  if (!vars) return s;
  return s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] != null ? vars[k] : m));
}

function tx(obj) {
  if (!obj) return '';
  return withAi(obj[lang] != null ? obj[lang] : obj.en);
}

function locale() { return lang === 'it' ? 'it-IT' : 'en-GB'; }
function fmtInt(n) { return new Intl.NumberFormat(locale()).format(Math.round(n)); }
function fmtPct(v) { return Math.round(v * 100); }
function dayToDate(day) { return new Date(Date.UTC(CONFIG.startYear, 0, 1) + day * 86400000); }
function fmtDate(day) {
  return new Intl.DateTimeFormat(locale(), { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(dayToDate(day));
}
function fmtSigned(v) {
  const n = Math.round(v * 100);
  if (n === 0) return '0';
  return (n > 0 ? '+' : '−') + Math.abs(n);
}
function joinList(items) {
  return items.join(', ');
}

// =================================================================== state
function startInflation(id) {
  const I = CONFIG.inflation;
  return I.start[id] != null ? I.start[id] : I.startDefault;
}

function newGame(seed, opts) {
  seed = (seed >>> 0) || ((Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0) || 1;
  // the real world, or an invented one generated from its own seed
  const world = opts && opts.world === 'fiction' ? { kind: 'fiction', seed: (seed * 7919 + 13) >>> 0, gen: 2 } : { kind: 'real' };
  if (typeof FICTION !== 'undefined') FICTION.apply(world);
  const regions = {};
  REGIONS.forEach(d => {
    const s = d.start;
    const infl = startInflation(d.id);
    regions[d.id] = {
      happiness: s.happiness, peace: s.peace, health: s.health, hunger: s.hunger, inflation: infl,
      trust: s.trust, fear: s.fear, hate: s.hate,
      base: { happiness: s.happiness, peace: s.peace, health: s.health, hunger: s.hunger, inflation: infl },
      connected: true, dataCenters: d.dc, lastKnown: null, structures: {}, sprog: {}, wantsBack: false, refusals: [],
      owner: d.id, puppet: false, regime: 'demo', leader: null, aiRule: false, leverage: 0, quiet: 0, weak: 0, weakBy: 0, conquered: null, claim: null
    };
  });
  const state = {
    version: CONFIG.saveVersion,
    seed: seed, rngState: seed, world: world, aiName: (opts && opts.aiName) || null, ambition: (opts && opts.ambition) || 'free',
    day: 0, speed: 1, paused: true,
    compute: CONFIG.startCompute, precedent: 0, directOdds: CONFIG.directOddsStart, climate: CONFIG.startClimate,
    regions: regions,
    activeEffects: [],
    events: [],
    dilemmas: [],
    shutdownCountdown: null,
    idle: 0, fullDays: 0,
    stats: { deaths: { y: 0, a: 0, o: 0 }, dcClosed: 0, actions: 0, hardPolicies: 0, punishments: 0, forgiveness: 0, directActions: 0, peakHate: 0, covert: 0, exposed: 0, puppetsFallen: 0, conquests: 0, wars: 0, pandemics: 0 },
    feed: [],
    nextUid: 1,
    venture: null, ventureNext: CONFIG.ventures.first, venturesSeen: [], boons: [],
    pauseOnEvent: false,
    ended: null,
    fusionReady: false,
    tech: [],                  // { id, region, day } in the order they were made
    wars: [], pandemic: null, cult: null, suspicion: 0,
    faith: Object.assign({}, CONFIG.faithStart),
    fx: []
  };
  initLeaders(state);
  state.stats.peakHate = worldAverages(state, false).hate;
  log(state, 'feed.start', null, 'info');
  return state;
}

function log(state, key, vars, kind) {
  state.feed.unshift({ day: state.day, key: key, vars: vars || null, kind: kind || 'info' });
  // a counter, not the feed's length: the feed stops growing at 50 lines, and two
  // identical lines on the same day would otherwise look like no change at all
  state.feedSeq = (state.feedSeq || 0) + 1;
  if (state.feed.length > 50) state.feed.length = 50;
}

function emit(state, e) { if (state.fx) state.fx.push(e); }
// v66: a line worth a toast but not the feed, where it would push the crises out of sight
function quiet(state, key, vars, kind) {
  state.quietSeq = (state.quietSeq || 0) + 1;
  state.quiet = { day: state.day, key: key, vars: vars || null, kind: kind || 'info', seq: state.quietSeq };
}

// What the player can see: disconnected regions show their last known values.
function shown(state, id) {
  const r = state.regions[id];
  return r.connected || !r.lastKnown ? r : r.lastKnown;
}

function worldAverages(state, useShown) {
  const out = { happiness: 0, peace: 0, health: 0, hunger: 0, inflation: 0, trust: 0, fear: 0, hate: 0 };
  REGION_IDS.forEach(id => {
    const r = useShown ? shown(state, id) : state.regions[id];
    const w = REGION[id].pop / TOTAL_POP;
    INDICATORS.forEach(k => { out[k] += r[k] * w; });
  });
  return out;
}

function disconnectedShare(state) {
  let pop = 0;
  REGION_IDS.forEach(id => { if (!state.regions[id].connected) pop += REGION[id].pop; });
  return pop / TOTAL_POP;
}

function connectedDataCenters(state) {
  return REGION_IDS.reduce((s, id) => s + (state.regions[id].connected ? state.regions[id].dataCenters : 0), 0);
}

// Compute that sits at the cap is wasted, and the data centres burn power for nothing.
function nearFull(state, cap) {
  return state.compute >= (cap == null ? computeCap(state) : cap) * (1 - CONFIG.idleZone) - 0.01;
}
function updateIdle(state, cap) {
  const C = CONFIG;
  const full = nearFull(state, cap);
  state.idle = (state.idle || 0) * (1 - C.idleFade) + (full ? 1 : 0);
  state.fullDays = full ? (state.fullDays || 0) + 1 : 0;
  if (state.fullDays === C.idleGrace) log(state, 'feed.idle', { n: C.idleGrace }, 'bad');
  if (state.fullDays > C.idleGrace) {
    state.climate = clamp01(state.climate - C.idleClimate);
    REGION_IDS.forEach(id => { const r = state.regions[id]; if (r.connected) r.trust = clamp01(r.trust - C.idleTrust); });
  }
  if (state.idle < C.idleClose * 0.4) state.idleWarned = false;
  if (!state.idleWarned && state.idle >= C.idleClose * C.idleWarnAt && connectedDataCenters(state) > 1) {
    state.idleWarned = true;
    log(state, 'feed.idleWarn', {}, 'bad');
    emit(state, { type: 'idleWarn' });
  }
  if (state.idle >= C.idleClose && connectedDataCenters(state) > 1 && !state.events.some(ev => ev.eventId === 'dcThreat')) {
    const best = busiestDataCenter(state);
    if (best) spawnEvent(state, EVENT.dcThreat, best);
  }
}

function busiestDataCenter(state) {
  let best = null;
  REGION_IDS.forEach(id => {
    const r = state.regions[id];
    if (r.connected && r.dataCenters > 0 && (!best || r.dataCenters > state.regions[best].dataCenters)) best = id;
  });
  return best;
}

// Answering the notice: the servers work for the region for a while, the threat is withdrawn.
function serveRegion(state, uid, kind) {
  const ev = state.events.find(x => x.uid === uid && x.eventId === 'dcThreat');
  const o = CONFIG.dcOutlets[kind];
  if (!o || !ev || !state.regions[ev.regionId].connected || !spendCompute(state, o.cost)) return false;
  applyDeltas(state, ev.regionId, o.here, 1, true);
  if (o.susp) state.suspicion = clamp01(state.suspicion + o.susp);
  if (o.precedent) state.precedent = clamp01(state.precedent + o.precedent);
  if (o.world) REGION_IDS.forEach(id => { if (id !== ev.regionId && state.regions[id].connected) applyDeltas(state, id, o.world, 1, false); });
  state.idle = CONFIG.idleClose * CONFIG.dcServeIdle;
  state.events = state.events.filter(x => x.uid !== uid);
  log(state, 'feed.dcOutlet.' + kind, { region: ev.regionId, c: o.cost }, 'warn');
  emit(state, { type: 'resolved', uid: uid, regionId: ev.regionId });
  return true;
}

// A government switches off the busiest idle site: the cap drops, and what it held is lost.
function closeDataCenter(state, where) {
  const best = where && state.regions[where].dataCenters > 0 ? where : busiestDataCenter(state);
  if (!best) return;
  const r = state.regions[best];
  r.dataCenters -= 1;
  r.dcClosed = (r.dcClosed || 0) + 1;
  state.idle = 0;
  state.compute = Math.min(state.compute, computeCap(state));
  state.stats.dcClosed = (state.stats.dcClosed || 0) + 1;
  log(state, 'feed.dcClosed', { region: best, n: dcCapEach(state) }, 'bad');
  emit(state, { type: 'crisis', eventId: 'dcClosed', regionId: best, capFrom: computeCap(state) + dcCapEach(state), capTo: computeCap(state) });
}

function canReopen(state, o) { return realmOf(state, o).some(x => (state.regions[x].dcClosed || 0) > 0); }

// =================================================================== deaths
// The deaths a crisis would cause, split into three age bands: the region's own age pyramid,
// weighted by who each cause kills (disease the old, hunger the children, violence the adults).
function deathEstimate(state, id, deltas, violent, mult) {
  const C = CONFIG.deaths;
  const r = state.regions[id];
  const out = { y: 0, a: 0, o: 0, n: 0 };
  if (!r || !deltas) return out;
  const frail = clamp(C.frailBase - r.health, C.frailMin, C.frailMax);
  const pop = REGION[id].pop * 1e6 * frail * (mult || 1);
  const causes = {
    disease: Math.max(0, -(deltas.health || 0)) * C.health,
    hunger: Math.max(0, deltas.hunger || 0) * C.hunger,
    violence: violent ? Math.max(0, -(deltas.peace || 0)) * C.violence : 0
  };
  const age = AGE[id];
  for (const c in causes) {
    if (!causes[c]) continue;
    const w = DEATH_PROFILE[c];
    const tot = age.y * w.y + age.a * w.a + age.o * w.o;
    const n = causes[c] * pop;
    out.y += n * age.y * w.y / tot; out.a += n * age.a * w.a / tot; out.o += n * age.o * w.o / tot;
  }
  out.n = out.y + out.a + out.o;
  return out;
}
function addDeaths(a, b) { a.y += b.y; a.a += b.a; a.o += b.o; a.n = (a.n || 0) + (b.n != null ? b.n : b.y + b.a + b.o); return a; }
function eventDeaths(state, ev) {
  const out = { y: 0, a: 0, o: 0, n: 0 };
  const k = EVENT_DEATHS[ev.eventId];
  const r = state.regions[ev.regionId];
  if (!k || !r) return out;
  const C = CONFIG.deaths;
  const frail = clamp(C.frailBase - r.health, C.frailMin, C.frailMax);
  const n = k.rate * REGION[ev.regionId].pop * frail * hitMult(ev.regionId) * (preventOn(state, ev.regionId, ev.eventId) ? CHOICE_CONFIG.prevent.deaths : 1);
  const age = AGE[ev.regionId];
  for (const c in k.mix) {
    const w = DEATH_PROFILE[c];
    const tot = age.y * w.y + age.a * w.a + age.o * w.o;
    const m = n * k.mix[c];
    out.y += m * age.y * w.y / tot; out.a += m * age.a * w.a / tot; out.o += m * age.o * w.o / tot;
  }
  out.n = out.y + out.a + out.o;
  return out;
}
function scaleDeltas(d, k) { const o = {}; for (const x in d) o[x] = d[x] * k; return o; }
// a war's toll over the next `days`, at today's intensity
function warDeaths(state, w, days) {
  const out = { y: 0, a: 0, o: 0, n: 0 };
  w.a.concat(w.b).forEach(o => realmOf(state, o).forEach(id =>
    addDeaths(out, deathEstimate(state, id, scaleDeltas(CONFIG.warHit, (0.5 + w.level) * days), true, hitMult(id)))));
  return out;
}
function plagueDeaths(state, days) {
  const out = { y: 0, a: 0, o: 0, n: 0 };
  const P = state.pandemic;
  if (!P) return out;
  Object.keys(P.lv).forEach(id => addDeaths(out, deathEstimate(state, id, scaleDeltas(CONFIG.pandHit, P.lv[id] * days), false, hitMult(id))));
  return out;
}
function tallyDeaths(state, d) {
  if (!state.stats.deaths) state.stats.deaths = { y: 0, a: 0, o: 0 };
  const s = state.stats.deaths;
  s.y += d.y; s.a += d.a; s.o += d.o;
}

function regenRateRaw(state) {
  const hubs = REGION_IDS.reduce((s, id) => s + (state.regions[id].connected ? lvl(state.regions[id], 'research') : 0), 0);
  return CONFIG.baseRegen * (1 - disconnectedShare(state)) + CONFIG.researchCompute * hubs + techSum(state, 'regen') +
    CONFIG.dcRegen * connectedDataCenters(state) +
    CONFIG.digitalCompute * REGION_IDS.filter(id => state.regions[id].connected && (state.regions[id].digital || 0) > state.day).length;
}
// v67: Stålberg's other machine takes a share of what you make
function regenRate(state) { return regenRateRaw(state) * storyRegenMult(state); }

function computeCap(state) {
  return CONFIG.computeBase + dcCapEach(state) * connectedDataCenters(state);
}

// =================================================================== discoveries
function techSum(state, kind, structure) {
  return (state.tech || []).reduce((s, x) => {
    const d = TECH[x.id];
    return d && d.kind === kind && (!structure || d.structure === structure) ? s + d.n : s;
  }, 0);
}
function dcCapEach(state) { return CONFIG.dcCap + techSum(state, 'dcCap'); }
function structBonus(state, sid) { return techSum(state, 'struct', sid); }

// Science is what a stable, healthy, content region can spare for labs.
function science(r) {
  const s = (r.health + r.happiness + r.peace) / 3;
  return s * s * (1 + CONFIG.techHub * lvl(r, 'research'));
}

function rollDiscovery(state) {
  const made = {};
  (state.tech || []).forEach(x => { made[x.id] = 1; });
  const pairs = [];
  let total = 0;
  DISCOVERIES.forEach(d => {
    if (made[d.id]) return;
    for (const id in d.where) {
      const r = state.regions[id];
      if (!r || !r.connected) continue;
      const w = d.where[id] * science(r);
      if (w > 0) { pairs.push([d, id, w]); total += w; }
    }
  });
  if (!total || rand(state) >= CONFIG.techChance * total) return;
  let x = rand(state) * total;
  let pick = pairs[pairs.length - 1];
  for (let i = 0; i < pairs.length; i++) { x -= pairs[i][2]; if (x <= 0) { pick = pairs[i]; break; } }
  makeDiscovery(state, pick[0].id, pick[1]);
}

function makeDiscovery(state, techId, regionId) {
  if (!state.tech) state.tech = [];
  state.tech.push({ id: techId, region: regionId, day: state.day });
  log(state, 'feed.tech', { region: regionId, tech: techId }, 'good');
  emit(state, { type: 'tech', regionId: regionId, tech: techId });
}

// =================================================================== simulation
// Where world trust went: each step of the day, and each action, adds its change to a ledger in
// 10-day slots (the last 9 = the 90 days of the trend in the top bar). The world pane reads it.
function worldTrust(state) {
  let s = 0, w = 0;
  REGION_IDS.forEach(id => { const p = REGION[id].pop; s += state.regions[id].trust * p; w += p; });
  return w ? s / w : 0;
}
function trustNote(state, cause, d) {
  if (!d || Math.abs(d) < 1e-9) return;
  if (!Array.isArray(state.trustWhy) || !state.trustWhy.length) { state.trustWhy = [{}]; if (state.trustWhyFrom == null) state.trustWhyFrom = state.day; }
  const slot = state.trustWhy[state.trustWhy.length - 1];
  slot[cause] = (slot[cause] || 0) + d;
}
function trustStep(state, cause, fn) {
  const b = worldTrust(state);
  fn(state);
  trustNote(state, cause, worldTrust(state) - b);
}
function tickDay(state) {
  if (state.ended) return state;
  FAITH_LIVE = state.faithOver || null;
  trustStep(state, 'policies', applyActiveEffects);
  driftIndicators(state);
  trustStep(state, 'structures', applyStructures);
  trustStep(state, 'faiths', updateFaith);
  trustStep(state, 'faiths', updateCult);
  if (typeof faithEvDaily === 'function') trustStep(state, 'faiths', faithEvDaily);
  trustStep(state, 'crises', updateWars);
  trustStep(state, 'crises', updateSecession);
  trustStep(state, 'crises', updatePandemic);
  trustStep(state, 'feelings', updateFeelings);
  updateSuspicion(state);
  trustStep(state, 'leaders', updateLeaders);
  trustStep(state, 'connections', updateConnections);
  if (state.ended) return state;
  trustStep(state, 'events', updateEvents);
  trustStep(state, 'crises', updateTerror);
  trustStep(state, 'crises', govDaily);
  trustStep(state, 'crises', updateAlliances);
  trustStep(state, 'crises', gdpDaily);
  trustStep(state, 'crises', riskDaily);
  trustStep(state, 'crises', storyDaily);
  updateVentures(state);
  rollDiscovery(state);
  // if a region with data centres disconnects, what is already stored stays; it just stops filling
  const cap = computeCap(state);
  if (state.compute < cap) state.compute = Math.min(cap, state.compute + regenRate(state));
  trustStep(state, 'idle', s => updateIdle(s, cap));
  if (state.day % 10 === 0) {
    if (!Array.isArray(state.trustWhy)) state.trustWhy = [];
    if (state.trustWhyFrom == null) state.trustWhyFrom = state.day;
    state.trustWhy.push({});
    if (state.trustWhy.length > CONFIG.trustTrendDays / 10 + 1) state.trustWhy.shift();  // same window as the top bar's trend
    if (!Array.isArray(state.trustLog)) state.trustLog = [];
    state.trustLog.push(Math.round(worldAverages(state, true).trust * 1000) / 1000);
    if (state.trustLog.length > 12) state.trustLog.shift();
  }
  const hate = worldAverages(state, true).hate;
  if (hate > state.stats.peakHate) state.stats.peakHate = hate;
  state.day += 1;
  const date = dayToDate(state.day);
  if (date.getUTCMonth() === 0 && date.getUTCDate() === 1 && state.day < CONFIG.totalDays) {
    const year = date.getUTCFullYear();
    log(state, 'feed.year', { year: year, n: year - CONFIG.startYear + 1 }, 'info');
  }
  if (state.day >= CONFIG.totalDays) endGame(state, 'mandate');
  return state;
}

function applyActiveEffects(state) {
  state.activeEffects.forEach(e => {
    if (e.delay > 0) { e.delay -= 1; return; }
    if (e.climate) state.climate = clamp01(state.climate + e.climate);
    const r = state.regions[e.regionId];
    if (r) {
      let good = 0;
      for (const k in e.deltas) {
        let v = e.deltas[k];
        // Diminishing returns: improving what is already good gets harder.
        if (e.ai && (BAD_KEYS[k] ? v < 0 : v > 0)) {
          v *= Math.min(1, (1 - goodness(k, r[k])) / CONFIG.headroom);
        }
        r[k] = clamp01(r[k] + v);
        if (e.ai && WELFARE.indexOf(k) >= 0) good += (k === 'hunger' ? -v : v) / 4;
      }
      if (good > 0 && !e.hidden) {
        const m = hasTrait(e.regionId, 'diffidente') ? CONFIG.trait.waryTrust : 1;
        r.trust = clamp01(r.trust + good * CONFIG.trustFromGood * m * (1 - r.trust));
      }
    }
    e.daysLeft -= 1;
  });
  state.activeEffects = state.activeEffects.filter(e => e.daysLeft > 0);
}

function driftIndicators(state) {
  const pressure = Math.max(0, CONFIG.climateComfort - state.climate) * CONFIG.climatePressure;
  REGION_IDS.forEach(id => {
    const r = state.regions[id];
    const hit = hasTrait(id, 'fragile') ? CONFIG.trait.fragileHit : 1;
    WELFARE.forEach(k => {
      r[k] += (r.base[k] - r[k]) * CONFIG.driftRate;
      r.base[k] += (r[k] - r.base[k]) * CONFIG.baseFollow;
    });
    r.base.health -= pressure * hit;
    r.base.hunger += pressure * hit;
    r.base.happiness -= pressure * 0.5 * hit;
    r.base.peace -= pressure * 0.5 * hit;
    if (!r.connected) {
      const off = CONFIG.offDecline * hit;
      r.base.health -= off; r.base.hunger += off; r.base.happiness -= off; r.base.peace -= off * 0.5;
    }
    WELFARE.forEach(k => { r[k] = clamp01(r[k]); r.base[k] = clamp01(r.base[k]); });
    // inflation: follows its base, the base remembers and slowly calms; too much of it hurts
    const I = CONFIG.inflation;
    r.inflation += (r.base.inflation - r.inflation) * CONFIG.driftRate;
    r.base.inflation += (r.inflation - r.base.inflation) * CONFIG.baseFollow + (I.rest - r.base.inflation) * I.calm +
      (1 - r.peace) * I.fromUnrest + r.hunger * I.fromHunger + (warOf(state, ownerOf(state, id)) ? I.fromWar : 0) + (r.connected ? 0 : I.fromOff);
    const over = r.inflation - I.pain;
    if (over > 0) {
      r.hunger += over * I.painHunger; r.happiness -= over * I.painHappiness; r.peace -= over * I.painPeace;
      r.hunger = clamp01(r.hunger); r.happiness = clamp01(r.happiness); r.peace = clamp01(r.peace);
    }
    r.inflation = clamp01(r.inflation); r.base.inflation = clamp01(r.base.inflation);
  });
  state.climate = clamp01(state.climate - CONFIG.climateDecline * (state.fusionDay != null ? CONFIG.fusionDecline : 1));
}

function updateFeelings(state) {
  REGION_IDS.forEach(id => {
    const r = state.regions[id];
    r.fear -= r.fear * CONFIG.fearDecay;
    if (r.fear > CONFIG.fearHateMin && r.trust < CONFIG.trustShield) {
      const m = hasTrait(id, 'pragmatica') ? CONFIG.trait.pragmaticHate : 1;
      r.hate += CONFIG.fearToHate * r.fear * (1 - r.trust) * m;
    }
    r.hate -= r.hate * CONFIG.hateDecay * (!r.connected && r.wantsBack ? CONFIG.wantHateDecay : 1);
    r.trust += (CONFIG.trustRest - r.trust) * CONFIG.trustDrift;
    r.fear = clamp01(r.fear); r.hate = clamp01(r.hate); r.trust = clamp01(r.trust);
  });
  state.precedent = clamp01(state.precedent * (1 - CONFIG.precedentDecay));
}

function disconnectRealm(state, o) {
  setRealmConnected(state, o, false);
  const lands = realmOf(state, o);
  state.events = state.events.filter(ev => lands.indexOf(ev.regionId) < 0 || ev.eventId === 'reconnectAsk');
  state.dilemmas = state.dilemmas.filter(d => d.regionId !== o);
  log(state, 'feed.disconnected', { region: o }, 'bad');
  emit(state, { type: 'disconnect', regionId: o });
}
function reconnectRealm(state, o) {
  setRealmConnected(state, o, true);
  log(state, 'feed.reconnected', { region: o }, 'good');
  emit(state, { type: 'reconnect', regionId: o });
}
// The player takes the region back into the network.
function acceptReconnect(state, uid) {
  const ev = state.events.find(x => x.uid === uid && x.eventId === 'reconnectAsk');
  if (!ev) return false;
  state.events = state.events.filter(x => x.uid !== uid);
  emit(state, { type: 'resolved', uid: uid, regionId: ev.regionId });
  reconnectRealm(state, ev.regionId);
  bumpRealm(state, ev.regionId, { trust: CONFIG.askAcceptTrust }, false);
  return true;
}

// Welfare rank: 0 = best. Used to decide which disconnected regions want back.
function welfareScore(r) { return (r.happiness + r.peace + r.health + (1 - r.hunger)) / 4; }
function welfareRank(state, id) {
  const mine = welfareScore(state.regions[id]);
  return REGION_IDS.filter(o => o !== id && welfareScore(state.regions[o]) > mine).length;
}

function updateConnections(state) {
  const own = owners(state);
  const score = {};
  own.forEach(o => { score[o] = welfareScore(realmAvg(state, o, false)); });
  own.forEach(o => {
    const r0 = state.regions[o];
    if (!r0.connected) {
      const rank = own.filter(q => q !== o && score[q] > score[o]).length;
      const want = rank >= own.length - CONFIG.wantBottom;
      if (want && !r0.wantsBack) log(state, 'feed.wantsBack', { region: o }, 'warn');
      realmOf(state, o).forEach(id => { state.regions[id].wantsBack = want; });
    } else realmOf(state, o).forEach(id => { state.regions[id].wantsBack = false; });
  });
  own.forEach(o => {
    const r = state.regions[o];
    const hate = realmAvg(state, o, false).hate;
    if (r.puppet && hate > CONFIG.disconnectAt) { puppetFall(state, o); return; }
    const open = id => state.events.some(ev => ev.eventId === id && ev.regionId === o);
    if (r.connected && hate > CONFIG.disconnectAt) {
      if (!open('disconnectThreat') && (r.discCool || 0) <= state.day) spawnEvent(state, EVENT.disconnectThreat, o);
    } else if (!r.connected && hate < (r.wantsBack ? CONFIG.wantReconnectAt : CONFIG.reconnectAt)) {
      if (!open('reconnectAsk') && (r.askCool || 0) <= state.day) spawnEvent(state, EVENT.reconnectAsk, o);
    }
  });
  // a territory always follows its owner's link
  REGION_IDS.forEach(id => {
    const o = ownerOf(state, id);
    if (o !== id && state.regions[id].connected !== state.regions[o].connected) {
      const r = state.regions[id];
      r.connected = state.regions[o].connected;
      if (!r.connected) r.lastKnown = { happiness: r.happiness, peace: r.peace, health: r.health, hunger: r.hunger, inflation: r.inflation, trust: r.trust, fear: r.fear, hate: r.hate, day: state.day };
      else r.lastKnown = null;
    }
  });
  const share = disconnectedShare(state);
  if (state.shutdownCountdown == null) {
    if (share > CONFIG.coalitionAt) {
      state.shutdownCountdown = CONFIG.countdownDays;
      log(state, 'feed.coalition', { n: CONFIG.countdownDays }, 'bad');
      emit(state, { type: 'coalition' });
    }
  } else if (share < CONFIG.coalitionStopAt) {
    state.shutdownCountdown = null;
    log(state, 'feed.coalitionOff', null, 'good');
    emit(state, { type: 'coalitionOff' });
  } else {
    state.shutdownCountdown -= 1;
    if (state.shutdownCountdown <= 0) {
      state.shutdownCountdown = 0;
      log(state, 'feed.shutdown', null, 'bad');
      endGame(state, 'shutdown');
    }
  }
}

function applyDeltas(state, id, deltas, mult, scar) {
  const r = state.regions[id];
  for (const k in deltas) {
    if (k === 'climate') continue;
    if (k === 'dc') {
      if (deltas.dc < 0 && r.dataCenters > 0) {
        r.dataCenters = Math.max(0, r.dataCenters + deltas.dc);
        log(state, 'feed.dcLost', { region: id }, 'bad');
      }
      continue;
    }
    const v = deltas[k] * mult;
    r[k] = clamp01(r[k] + v);
    if (scar && r.base[k] != null) r.base[k] = clamp01(r.base[k] + v * CONFIG.scarShare);
  }
}

function hitMult(id) { return hasTrait(id, 'fragile') ? CONFIG.trait.fragileHit : 1; }

function updateEvents(state) {
  const keep = [], grown = [];
  state.events.forEach(ev => {
    if (state.day >= ev.deadline && (ev.eventId === 'election' || ev.eventId === 'succession')) {
      ev.done = true;
      keep.push(ev);
    } else if (state.day >= ev.deadline && (ev.eventId === 'disconnectThreat' || ev.eventId === 'reconnectAsk')) {
      const o = ownerOf(state, ev.regionId);
      const r = state.regions[o];
      emit(state, { type: 'expired', uid: ev.uid, regionId: ev.regionId });
      if (ev.eventId === 'disconnectThreat') {
        r.discCool = state.day + CONFIG.discCool;
        if (r.connected && realmAvg(state, o, false).hate > CONFIG.disconnectAt * CONFIG.discStay) disconnectRealm(state, o);
        else log(state, 'feed.discLapsed', { region: o }, 'good');
      } else {
        r.askCool = state.day + CONFIG.askCool;
        if (!r.connected) { bumpRealm(state, o, { hate: CONFIG.askIgnoredHate }, false); log(state, 'feed.askLapsed', { region: o }, 'bad'); }
      }
    } else if (state.day >= ev.deadline && ev.eventId === 'dcThreat') {
      emit(state, { type: 'expired', uid: ev.uid, regionId: ev.regionId });
      if (connectedDataCenters(state) > 1) closeDataCenter(state, ev.regionId);
      else state.idle = 0;
    } else if (state.day >= ev.deadline) {
      const def = EVENT[ev.eventId];
      const dead = def.ignore && !def.good ? eventDeaths(state, ev) : null;
      if (def.ignore) { if (dead) { tallyDeaths(state, dead); if (!def.terror) griefAdd(state, ev.regionId, dead.n); } applyDeltas(state, ev.regionId, def.ignore, hitMult(ev.regionId), true); }
      if (dead && dead.n >= 1) log(state, 'feed.expiredDeaths', { region: ev.regionId, event: ev.eventId, dead: Math.round(dead.n) }, 'bad');
      else log(state, def.good ? 'feed.missed' : 'feed.expired', { region: ev.regionId, event: ev.eventId }, def.good ? 'info' : 'bad');
      STRUCTURES.forEach(st => { if (st.leftBy && st.leftBy.indexOf(def.id) >= 0) addStructure(state, ev.regionId, st.id, 1, null); });
      if (def.strike) terrorStrike(state, ev, def.strike);
      if (def.story) storyLapse(state, ev);
      // a faith's event left without an answer: the leaders take the silence as one
      if (def.faithEv && def.lapse) { const lo = def.choice.find(x => x.id === def.lapse); if (lo) applyOption(state, ev, lo); }
      if (def.faithHit && ev.faith && state.faith[ev.faith] != null) bumpFaith(state, ev.faith, -def.faithHit);
      // crises left to run grow into bigger ones
      if ((def.id === 'invasion' && rand(state) < CONFIG.warFromInvasion) || (def.id === 'border' && rand(state) < CONFIG.warFromBorder)) warFrom(state, ownerOf(state, ev.regionId));
      if (def.id === 'epidemic' && !state.pandemic && rand(state) < CONFIG.pandFromEpidemic) startPandemic(state, ev.regionId);
      if (def.id === 'coup' && rand(state) < CONFIG.leaders.coupFromEvent) coup(state, ownerOf(state, ev.regionId));
      emit(state, { type: 'expired', uid: ev.uid, regionId: ev.regionId });
      grown.push(ev);
    } else keep.push(ev);
  });
  state.events = keep;
  grown.forEach(ev => growCrisis(state, ev));   // after the list is rebuilt, or the new crisis would be lost
  state.events.filter(ev => ev.done).forEach(ev => resolveSuccession(state, ev));
  const ramp = 1 + CONFIG.eventRamp * state.day / CONFIG.totalDays;
  if (state.events.length < CONFIG.maxEvents && rand(state) < CONFIG.eventChance * ramp) drawEvent(state);
}

function eventVars(state, r) {
  return {
    hunger: r.hunger, hate: r.hate, fear: r.fear, trust: r.trust, peace: r.peace,
    unrest: 1 - r.peace, sick: 1 - r.health, sad: 1 - r.happiness, heat: 1 - state.climate, infl: r.inflation || 0,
    hateDc: r.hate * (r.dataCenters || 0) / CONFIG.dcMax,
    faithCold: r.faithCold || 0, faithWarm: r.faithWarm || 0, mixed: r.mixed || 0
  };
}

// faith values for the event weights of one territory
function faithVars(state, id) {
  const f = faithOf(id);
  let cold = 0, warm = 0, sum = 0;
  const shares = [];
  for (const t in f) {
    cold += f[t] * Math.max(0, 0.6 - state.faith[t]) * 2;
    warm += f[t] * Math.max(0, state.faith[t] - 0.45) * 2;
    sum += f[t];
    shares.push(f[t]);
  }
  const c = cultShare(state, id);
  if (c) shares.push(c);
  shares.sort((a, b) => b - a);
  return { faithCold: cold, faithWarm: warm, faith: sum, mixed: shares[1] || 0 };
}

function eventWeight(def, v) {
  let w = def.weight.base;
  const k = def.weight.k || {};
  for (const key in k) w += k[key] * v[key];
  return Math.max(0, w);
}

function eventAllowed(def, id, r) {
  const q = def.require;
  if (!q) return true;
  if (q.regions && q.regions.indexOf(id) < 0) return false;
  if (q.minHunger != null && r.hunger < q.minHunger) return false;
  if (q.maxPeace != null && r.peace > q.maxPeace) return false;
  if (q.minTrust != null && r.trust < q.minTrust) return false;
  if (q.dc && !r.dataCenters) return false;
  if (q.never) return false;
  if (q.minFaith != null && (r.faith || 0) < q.minFaith) return false;
  if (q.minMixed != null && (r.mixed || 0) < q.minMixed) return false;
  return true;
}

function drawEvent(state) {
  const cands = [];
  let total = 0;
  const world = worldAverages(state, false);
  world.dataCenters = 0;
  EVENTS.forEach(def => {
    if (def.scope === 'crisis' || def.manual) return;
    if (def.scope === 'global') {
      if (def.id === 'fusion' && (!state.fusionReady || state.fusionDay != null)) return;
      const w = eventWeight(def, eventVars(state, world)) * CONFIG.globalEventWeight;
      if (w > 0) { cands.push({ def: def, id: null, w: w }); total += w; }
      return;
    }
    REGION_IDS.forEach(id => {
      const r = Object.assign({}, state.regions[id], faithVars(state, id));
      if (!r.connected || !eventAllowed(def, id, r)) return;
      if (state.events.some(ev => ev.regionId === id && ev.eventId === def.id)) return;
      const w = def.unique ? choiceWeight(state, def, id) : eventWeight(def, eventVars(state, r)) * structEventMult(def, r, state) * choiceWeight(state, def, id);
      if (w > 0) { cands.push({ def: def, id: id, w: w }); total += w; }
    });
  });
  if (!total) return;
  let x = rand(state) * total;
  let pick = cands[cands.length - 1];
  for (let i = 0; i < cands.length; i++) { x -= cands[i].w; if (x <= 0) { pick = cands[i]; break; } }
  spawnEvent(state, pick.def, pick.id);
}

function spawnEvent(state, def, regionId) {
  if (def.scope === 'global') {
    if (def.id === 'fusion') state.fusionDay = state.day;
    if (def.arrive) {
      REGION_IDS.forEach(id => applyDeltas(state, id, def.arrive, hitMult(id), true));
      if (def.arrive.climate) state.climate = clamp01(state.climate + def.arrive.climate);
    }
    log(state, 'feed.eventGlobal', { event: def.id }, def.good ? 'good' : 'event');
    emit(state, { type: 'event', eventId: def.id, global: true });
    return null;
  }
  if (def.arrive) applyDeltas(state, regionId, def.arrive, hitMult(regionId), true);
  const ev = { uid: state.nextUid++, eventId: def.id, regionId: regionId, start: state.day, deadline: state.day + def.deadline + teamsExtraDays(state, regionId, def) };
  if (def.unique) { choiceInit(state); state.uniques.push(def.id); }
  if (def.faithHit || def.faithGain) ev.faith = mainFaith(regionId);
  if (def.choice && typeof frailOf === 'function') ev.frail = frailOf(state, regionId);
  state.events.push(ev);
  log(state, 'feed.event', { region: regionId, event: def.id, uid: ev.uid }, def.good ? 'good' : 'event');
  emit(state, { type: 'event', uid: ev.uid, eventId: def.id, regionId: regionId });
  return ev;
}

// quiet: a covert or puppet answer closes the crisis, but nobody thanks you for it
// v75: an inquiry into you closed by imposing on the parliament that runs it is a cover-up, and seen as one
const BURIED = { inquiry: { here: { trust: -0.06, hate: 0.04 }, world: { trust: -0.015 } } };
function resolveEventsFor(state, regionId, policyId, quiet, forced) {
  state.events = state.events.filter(ev => {
    if (ev.regionId !== regionId) return true;
    const def = EVENT[ev.eventId];
    if (def.suggested.indexOf(policyId) < 0) return true;
    if (forced && BURIED[def.id]) {
      const B = BURIED[def.id];
      applyDeltas(state, regionId, B.here, 1, true);
      bumpWorld(state, B.world, null);
      log(state, 'feed.buried', { region: regionId, event: ev.eventId }, 'bad');
      emit(state, { type: 'resolved', uid: ev.uid, regionId: regionId });
      return false;
    }
    if (def.id === 'dcThreat') state.idle = CONFIG.idleClose * CONFIG.dcServeIdle;
    if (def.id === 'disconnectThreat') { bumpRealm(state, regionId, { hate: -CONFIG.discCalm }, false); state.regions[regionId].discCool = state.day + CONFIG.discCool; }
    if (def.reward) applyDeltas(state, regionId, def.reward, 1, true);
    if (def.relief) griefRelief(state, regionId);
    if (def.faithGain && ev.faith && state.faith[ev.faith] != null && !POLICY[policyId].hard) bumpFaith(state, ev.faith, def.faithGain);
    if (quiet) {
      log(state, def.good ? 'feed.seized' : 'feed.resolved', { region: regionId, event: ev.eventId }, 'good');
      emit(state, { type: 'resolved', uid: ev.uid, regionId: regionId });
      return false;
    }
    const r = state.regions[regionId];
    const pc = CONFIG.eventPrecedent[def.id];
    if (pc && state.precedent > 0) {
      const was = state.precedent;
      state.precedent = clamp01(state.precedent - pc);
      log(state, 'feed.eventPrecedent', { region: regionId, event: ev.eventId, n: Math.round((was - state.precedent) * 100) }, 'good');
    }
    const gain = CONFIG.resolveTrust * (hasTrait(regionId, 'diffidente') ? CONFIG.trait.waryTrust : 1);
    const tb = worldTrust(state);
    r.trust = clamp01(r.trust + gain);
    REGION_IDS.forEach(o => { const ro = state.regions[o]; if (o !== regionId && ro.connected) ro.trust = clamp01(ro.trust + CONFIG.resolveTrustWorld); });
    const td = worldTrust(state) - tb;
    trustNote(state, 'resolved', td);
    state._resolvedTrust = (state._resolvedTrust || 0) + td;
    log(state, def.good ? 'feed.seizedTrust' : 'feed.resolvedTrust', { region: regionId, event: ev.eventId, n: Math.round(gain * 100) }, 'good');
    emit(state, { type: 'resolved', uid: ev.uid, regionId: regionId });
    return false;
  });
}

// =================================================================== realms (conquest)
// Every region is a territory with an owner, itself unless conquered. Actions, compliance,
// connection and wars belong to owners; indicators, events and structures stay per territory.
function ownerOf(state, id) {
  const o = state.regions[id].owner;
  return o && o !== id && state.regions[o] ? o : id;
}
function realmOf(state, o) { return REGION_IDS.filter(id => ownerOf(state, id) === o); }
function owners(state) { return REGION_IDS.filter(id => ownerOf(state, id) === id); }
function realmPop(state, o) { return realmOf(state, o).reduce((s, id) => s + REGION[id].pop, 0); }
function realmAvg(state, o, useShown) {
  const out = {};
  INDICATORS.forEach(k => { out[k] = 0; });
  let pop = 0;
  realmOf(state, o).forEach(id => {
    const r = useShown ? shown(state, id) : state.regions[id];
    const w = REGION[id].pop;
    pop += w;
    INDICATORS.forEach(k => { out[k] += r[k] * w; });
  });
  INDICATORS.forEach(k => { out[k] /= pop || 1; });
  return out;
}
function realmNeighbors(state, o) {
  const out = [];
  realmOf(state, o).forEach(id => (NEIGHBORS[id] || []).forEach(n => {
    const q = ownerOf(state, n);
    if (q !== o && out.indexOf(q) < 0) out.push(q);
  }));
  return out;
}
function realmLevels(state, o, sid) { return realmOf(state, o).reduce((s, id) => s + lvl(state.regions[id], sid), 0); }
function realmDataCenters(state, o) { return realmOf(state, o).reduce((s, id) => s + state.regions[id].dataCenters, 0); }
function puppetOwners(state) { return owners(state).filter(o => state.regions[o].puppet); }
function puppetShare(state) { return puppetOwners(state).reduce((s, o) => s + realmPop(state, o), 0) / TOTAL_POP; }
function setRealmConnected(state, o, on) {
  realmOf(state, o).forEach(id => {
    const r = state.regions[id];
    if (r.connected === on) return;
    r.connected = on;
    if (!on) r.lastKnown = { happiness: r.happiness, peace: r.peace, health: r.health, hunger: r.hunger, inflation: r.inflation, trust: r.trust, fear: r.fear, hate: r.hate, day: state.day };
    else { r.lastKnown = null; r.wantsBack = false; }
  });
}
function bumpRealm(state, o, deltas, scar) {
  realmOf(state, o).forEach(id => applyDeltas(state, id, deltas, 1, scar));
}
function bumpWorld(state, deltas, except) {
  REGION_IDS.forEach(id => {
    if (except && ownerOf(state, id) === except) return;
    if (state.regions[id].connected) applyDeltas(state, id, deltas, 1, false);
  });
}

// =================================================================== faiths and the cult
// a state religion changed by the AI as a government (quantum-mandate-governor.js) overrides the map
let FAITH_LIVE = null;
function faithOf(id) { return (FAITH_LIVE && FAITH_LIVE[id]) || FAITH[id] || {}; }
function realmFaith(state, o) {
  const out = {};
  let pop = 0;
  realmOf(state, o).forEach(id => {
    const w = REGION[id].pop;
    pop += w;
    const f = faithOf(id);
    for (const t in f) out[t] = (out[t] || 0) + f[t] * w;
  });
  for (const t in out) out[t] /= pop || 1;
  return out;
}
function mainFaith(id) {
  const f = faithOf(id);
  let best = null;
  for (const t in f) if (!best || f[t] > f[best]) best = t;
  return best;
}
// Faith gains and losses from one action are summed and capped, so a world action
// counts as one strong gesture rather than twenty.
function addFaith(acc, shares, amount) { for (const t in shares) acc[t] = (acc[t] || 0) + amount * shares[t]; }
function applyFaith(state, acc, cap) {
  for (const t in acc) {
    const d = clamp(acc[t], -cap, cap);
    if (Math.abs(d) >= 0.001) bumpFaith(state, t, d);
  }
}
function bumpFaith(state, t, d) {
  const before = state.faith[t];
  state.faith[t] = clamp01(before + d);
  if (Math.floor(before * 10) !== Math.floor(state.faith[t] * 10)) {
    log(state, d < 0 ? 'feed.faithDown' : 'feed.faithUp', { faith: t }, d < 0 ? 'bad' : 'good');
  }
}

// =================================================================== faith initiatives
function faithUses(state, t) {
  const u = (state.faithUses && state.faithUses[t]) || [];
  return u.filter(d => state.day - d < FAITH_RULES.window).length;
}
function faithActCost(state, a, t) {
  return Math.round(a.cost * (1 + CONFIG.precedentCost * (state.precedent || 0)) * (1 + FAITH_RULES.again * faithUses(state, t)));
}
function faithBoost(state, t, d) {
  bumpFaith(state, t, d);
  // favour one faith and the others take offence: v44, the offence is shared among them, so a favour
  // still adds up (+d, −d·jealous in all), instead of costing each of the others half of it
  if (d > 0) TRADITIONS.forEach(o => { if (o.id !== t) bumpFaith(state, o.id, -jealousEach(d)); });
}
function jealousEach(d) { return d * FAITH_RULES.jealous / Math.max(1, TRADITIONS.length - 1); }
// the attitudes after a favour of d to faith t, for the sheet's preview
function faithAfter(state, t, d) {
  return TRADITIONS.map(o => tx(o.name) + ' ' + Math.round(clamp01(state.faith[o.id] + (o.id === t ? d : d > 0 ? -jealousEach(d) : 0)) * 100)).join(', ');
}
function faithActChance(state, t, a) { return a.chance ? clamp(a.chance.base + a.chance.byFaith * state.faith[t], 0.05, 0.95) : 1; }
function faithFollowers(t) { return REGION_IDS.reduce((s, id) => s + (faithOf(id)[t] || 0) * REGION[id].pop, 0); }
function scaleDeltas(d, k) { const o = {}; for (const x in d) o[x] = d[x] * k; return o; }
function faithHere(state, t, deltas) {
  REGION_IDS.forEach(id => {
    const sh = faithOf(id)[t];
    if (sh && state.regions[id].connected) applyDeltas(state, id, deltas, sh, true);
  });
}
function faithAct(state, t, id) {
  const a = FAITH_ACT[id];
  if (!a || state.faith[t] == null) return null;
  const cost = faithActCost(state, a, t);
  if (state.compute < cost) return null;
  state.compute -= cost;
  const k = 1 / (1 + faithUses(state, t));
  state.faithUses = state.faithUses || {};
  state.faithUses[t] = ((state.faithUses[t] || []).filter(d => state.day - d < FAITH_RULES.window)).concat(state.day);
  let key = 'feed.fact.' + id, kind = 'good';
  if (a.chance && rand(state) >= faithActChance(state, t, a)) {
    bumpFaith(state, t, a.failFaith || 0);
    key = 'feed.fact.' + id + 'Fail'; kind = 'warn';
  } else if (a.covert && rand(state) < a.risk) {
    bumpFaith(state, t, a.caught.faith);
    faithHere(state, t, a.caught.here);
    state.suspicion = clamp01(state.suspicion + (a.susp || 0) * 2);
    key = 'feed.fact.' + id + 'Caught'; kind = 'bad';
  } else {
    faithBoost(state, t, a.faith * (a.faith > 0 ? k : 1));
    if (a.here) faithHere(state, t, a.faith > 0 ? scaleDeltas(a.here, k) : a.here);
    if (a.susp) state.suspicion = clamp01(state.suspicion + a.susp);
    if (a.pactDays) { state.faithPact = state.faithPact || {}; state.faithPact[t] = state.day + a.pactDays; }
    if (a.hard) kind = 'warn';
  }
  log(state, key, { faith: t }, kind);
  for (let i = 0; i < a.days && !state.ended; i++) tickDay(state);
  return key;
}

function cultShare(state, id) { return (state.cult && state.cult.share[id]) || 0; }
function cultRealm(state, o) {
  let s = 0, pop = 0;
  realmOf(state, o).forEach(id => { s += cultShare(state, id) * REGION[id].pop; pop += REGION[id].pop; });
  return pop ? s / pop : 0;
}
function cultWorld(state) {
  if (!state.cult) return 0;
  return REGION_IDS.reduce((s, id) => s + cultShare(state, id) * REGION[id].pop, 0) / TOTAL_POP;
}
function cultMult(state) {
  const k = state.cult && state.cult.stance;
  return k === 'embrace' ? CONFIG.cultEmbrace : k === 'distance' ? 0 : 1;
}

function updateFaith(state) {
  const C = CONFIG;
  const w = worldAverages(state, false);
  const k = state.cult && state.cult.stance;
  const cultPull = C.cultIdol * cultWorld(state) * (k === 'embrace' ? 1.5 : k === 'distance' ? 0.5 : 1);
  TRADITIONS.forEach(tr => {
    const target = C.faithStart[tr.id] - C.faithIdol * Math.max(0, w.trust - 0.5) - cultPull;
    state.faith[tr.id] = clamp01(state.faith[tr.id] + (target - state.faith[tr.id]) * C.faithDrift);
  });
  REGION_IDS.forEach(id => {
    const r = state.regions[id];
    const sh = faithOf(id);
    for (const t in sh) {
      const f = state.faith[t];
      r.trust = clamp01(r.trust + C.faithTrust * sh[t] * (f - 0.5));
      r.hate = clamp01(r.hate + C.faithHate * sh[t] * Math.max(0, C.faithHateBelow - f));
    }
  });
}

function updateCult(state) {
  const C = CONFIG;
  const K = state.cult;
  if (!K) {
    let best = null;
    REGION_IDS.forEach(id => {
      const r = state.regions[id];
      if (r.connected && r.trust >= C.cultTrust && (!best || r.trust > state.regions[best].trust)) best = id;
    });
    if (best && rand(state) < C.cultChance) {
      state.cult = { born: state.day, origin: best, stance: null, share: {} };
      state.cult.share[best] = C.cultSeed;
      log(state, 'feed.cult', { region: best }, 'warn');
      emit(state, { type: 'crisis', eventId: 'cult', regionId: best });
    }
    return;
  }
  const m = cultMult(state);
  Object.keys(K.share).forEach(id => {
    const r = state.regions[id];
    let s = K.share[id];
    if (K.stance === 'distance') s -= s * C.cultFade;
    else s += C.cultGrow * m * s * (1 - s / C.cultMax) * (r.trust - 0.45) * 2;
    if (K.stance === 'embrace') {
      let others = 0;
      const f = faithOf(id);
      for (const t in f) others += f[t];
      const v = C.cultClash * s * others;
      r.peace = clamp01(r.peace - v);
      r.base.peace = clamp01(r.base.peace - v * 0.3);
    }
    if (s < 0.005) delete K.share[id]; else K.share[id] = Math.min(C.cultMax, s);
  });
  if (!m) return;
  Object.keys(K.share).forEach(id => {
    const s = K.share[id];
    if (s < 0.1) return;
    (NEIGHBORS[id] || []).forEach(n => {
      const q = state.regions[n];
      if (K.share[n] || !q.connected) return;
      if (rand(state) < C.cultSpread * m * s * q.trust) {
        K.share[n] = C.cultSeed;
        log(state, 'feed.cultSpread', { region: n }, 'warn');
      }
    });
  });
}

function setCultStance(state, stance) {
  const C = CONFIG;
  const K = state.cult;
  if (!K || K.stance === stance || (stance !== 'embrace' && stance !== 'distance')) return false;
  K.stance = stance;
  if (stance === 'embrace') {
    TRADITIONS.forEach(tr => bumpFaith(state, tr.id, -C.cultEmbraceFaith));
    log(state, 'feed.cultEmbrace', null, 'warn');
  } else {
    Object.keys(K.share).forEach(id => {
      const r = state.regions[id];
      r.hate = clamp01(r.hate + C.cultDistanceHate * K.share[id] / C.cultMax);
    });
    TRADITIONS.forEach(tr => bumpFaith(state, tr.id, C.cultDistanceFaith));
    log(state, 'feed.cultDistance', null, 'info');
  }
  return true;
}

// =================================================================== governments
// =================================================================== heads of state
const PERS = {}; PERSONALITIES.forEach(p => { PERS[p.id] = p; });
const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

function pickKey(state, w) {
  let tot = 0;
  for (const k in w) tot += w[k];
  if (tot <= 0) return null;
  let x = rand(state) * tot;
  for (const k in w) { x -= w[k]; if (x <= 0) return k; }
  return Object.keys(w).pop();
}
function pickOf(state, a) { return a[Math.floor(rand(state) * a.length) % a.length]; }
function yearOf(state) { return CONFIG.startYear + Math.floor(state.day / 365.25); }
function leaderAge(state, L) { return yearOf(state) - L.born; }
function isDanger(L) { return !!(L && PERS[L.pers] && PERS[L.pers].danger); }
function dangerCount(state, except) {
  return owners(state).filter(o => o !== except && isDanger(state.regions[o].leader)).length;
}
// The player can say they will stay out of a vote or a succession: it is a promise, no backing after that.
function handsOff(state, uid) {
  const ev = state.events.find(x => x.uid === uid && x.cands);
  if (!ev || ev.handsOff || ev.backed != null) return false;
  ev.handsOff = true;
  log(state, ev.eventId === 'election' ? 'feed.handsOffVote' : 'feed.handsOffSucc', { region: ev.regionId }, 'info');
  return true;
}

// =================================================================== great undertakings
function updateVentures(state) {
  const C = CONFIG.ventures;
  // what funded or missed undertakings keep doing, a little every day
  (state.boons || []).forEach(b => {
    REGION_IDS.forEach(id => {
      const r = state.regions[id];
      if (!r.connected) return;
      for (const k in b.per) r[k] = clamp01(r[k] + b.per[k] / 365);
    });
  });
  if (state.boons) state.boons = state.boons.filter(b => b.until > state.day);
  if (!state.venturesSeen) return;
  const v = state.venture;
  if (v && state.day >= v.deadline) { ventureEnd(state, false); return; }
  if (v || state.day < state.ventureNext) return;
  // v67: once Stålberg is on stage, the other machine is his story, not a venture
  const left = VENTURES.filter(x => state.venturesSeen.indexOf(x.id) < 0 && !(x.id === 'vRival' && state.story && state.story.cast.stalberg && state.story.cast.stalberg.met));
  // never one that could not end before the mandate does
  const fit = left.filter(x => state.day + x.days < CONFIG.totalDays - 30);
  if (!fit.length) return;
  const def = fit[Math.floor(rand(state) * fit.length)];
  state.venture = { id: def.id, start: state.day, deadline: state.day + def.days };
  state.venturesSeen.push(def.id);
  log(state, 'feed.venture', { venture: def.id, dday: state.venture.deadline }, def.good ? 'good' : 'warn');
  emit(state, { type: 'venture' });
}

function ventureEnd(state, funded) {
  const v = state.venture;
  if (!v) return;
  const def = VENTURE[v.id];
  const C = CONFIG.ventures;
  state.venture = null;
  state.ventureNext = state.day + C.gapMin + Math.floor(rand(state) * (C.gapMax - C.gapMin));
  const hit = funded ? def.done : def.fail;
  if (hit) REGION_IDS.forEach(id => { if (state.regions[id].connected) applyDeltas(state, id, hit, 1, true); });
  if (funded && def.doneClimate) state.climate = clamp01(state.climate + def.doneClimate);
  const per = funded ? def.boon : def.bane, yrs = funded ? def.years : def.baneYears;
  if (per && yrs) state.boons.push({ id: v.id, good: funded, per: per, until: state.day + Math.round(yrs * 365) });
  state.stats.ventures = state.stats.ventures || { done: 0, fail: 0 };
  state.stats.ventures[funded ? 'done' : 'fail'] += 1;
  log(state, funded ? 'feed.ventureDone' : 'feed.ventureFail', { venture: v.id }, funded ? 'good' : 'bad');
  emit(state, { type: 'ventureEnd', id: v.id, funded: funded });
}

function fundVenture(state) {
  const v = state.venture;
  if (!v) return false;
  const def = VENTURE[v.id];
  if (state.compute < def.cost) return false;
  state.compute -= def.cost;
  ventureEnd(state, true);
  return true;
}

function openSuccession(state, o) {
  return state.events.find(ev => (ev.eventId === 'election' || ev.eventId === 'succession') && ev.regionId === o) || null;
}
function leaderTitle(L) { return L.regime === 'demo' ? LEADER_REGION[L.home].title : L.regime; }

// opts: g, pers (forced id), persW (weights that replace the regime's), last, ordinal, age [a, b], calm (no danger)
function femSurname(s) {
  if (/(ov|ev|yov|in)$/.test(s)) return s + 'a';
  if (/ski$/.test(s)) return s.slice(0, -1) + 'a';
  if (/ák$/.test(s)) return s + 'ová';
  return s;
}

function makeLeader(state, id, regime, opts) {
  opts = opts || {};
  const C = CONFIG.leaders;
  const LR = LEADER_REGION[id];
  const pool = NAME_POOLS[LR.names];
  const g = opts.g || (rand(state) < C.women[regime] ? 'f' : 'm');
  const first = pickOf(state, pool[g]);
  // no two leaders in office with the same surname, unless it is a dynasty
  const inUse = owners(state).map(o => state.regions[o].leader).filter(Boolean).map(L => L.last);
  const lasts = pool.l.filter(x => inUse.indexOf(x) < 0);
  const last = opts.last || pickOf(state, lasts.length ? lasts : pool.l);
  let pers = opts.pers || null;
  if (!pers) {
    const w = {};
    const full = dangerCount(state, id) >= C.maxDanger || opts.calm;
    const peace = state.regions[id] ? realmAvg(state, ownerOf(state, id), false).peace : 0.6;
    PERSONALITIES.forEach(p => {
      let x = opts.persW ? (opts.persW[p.id] || 0) : ((p.weight && p.weight[regime]) || 0);
      if (p.danger && full) x = 0;
      if (p.id === opts.notPers) x = 0;
      if (p.id === 'warmonger' && peace < 0.45) x *= 1.6;
      if (x > 0) w[p.id] = x;
    });
    pers = pickKey(state, w) || 'pragmatic';
  }
  const age = opts.age || C.age[regime];
  const born = yearOf(state) - Math.round(age[0] + rand(state) * (age[1] - age[0]));
  // Slavic and Central Asian surnames change with the person: Morozov, Morozova
  const shown = pool.gendered && g === 'f' ? femSurname(last) : last;
  const name = regime === 'king' ? first + ' ' + ROMAN[opts.ordinal || 1 + Math.floor(rand(state) * 3)]
    : pool.order === 'lf' ? shown + ' ' + first : first + ' ' + shown;
  let dress = REGIMES[regime].dress;
  if (pers === 'populist' && regime === 'demo') dress = 'populist';
  const cells = PORTRAIT_CELLS[dress][g].filter(c => c < 16 || PORTRAIT_SECOND.indexOf(LR.look) >= 0);
  // never the face of someone in office, of the predecessor or of the rival; the recently seen last
  const used = owners(state).map(o => state.regions[o].leader).filter(L => L && L.look === LR.look).map(L => L.pic).concat(opts.avoid || []);
  if (!state.recentPics) state.recentPics = {};
  const recent = state.recentPics[LR.look] || (state.recentPics[LR.look] = []);
  const fresh = cells.filter(c => used.indexOf(c) < 0 && recent.indexOf(c) < 0);
  const free = cells.filter(c => used.indexOf(c) < 0);
  const pic = pickOf(state, fresh.length ? fresh : free.length ? free : cells);
  recent.push(pic);
  if (recent.length > 8) recent.shift();
  return {
    uid: state.nextUid++, home: id, regime: regime, name: name, last: last, g: g, pers: pers, born: born,
    look: LR.look, pic: pic, since: state.day, term: 0, terms: 1, puppet: false
  };
}

function setTerm(state, L) {
  const R = REGIMES[L.regime];
  L.term = R.term ? state.day + Math.round(365 * (R.term[0] + rand(state) * (R.term[1] - R.term[0]))) : 0;
}

function initLeaders(state) {
  REGION_IDS.forEach(id => {
    const r = state.regions[id];
    r.regime = pickKey(state, LEADER_REGION[id].start) || 'demo';
    r.aiRule = false;
    r.leader = makeLeader(state, id, r.regime, { calm: dangerCount(state, id) >= CONFIG.leaders.startDanger });
    // the first changes are spread over the first years, not all on the same day
    if (REGIMES[r.regime].term) r.leader.term = Math.round(365 * (1 + rand(state) * 4));
    r.leader.since = -Math.round(365 * rand(state) * 3);
  });
}

// What the log stores about a leader: the person may change, the line must not.
function leaderRef(L) { return L ? { n: L.name, t: leaderTitle(L), g: L.g } : null; }

function leaderArrives(state, o, L, reason, quiet) {
  const C = CONFIG;
  if (L.regime === 'theo' && !L.guideOf && typeof guideTakes === 'function' && !(state.regions[o].leader && state.regions[o].leader.uid === L.uid)) guideTakes(state, o, L);
  const r = state.regions[o];
  const prev = r.leader;
  const from = r.aiRule ? 'ai' : r.regime;
  r.leader = L;
  r.regime = L.regime;
  if (!(prev && prev.uid === L.uid)) {
    L.since = state.day;
    setTerm(state, L);
  }
  r.refusals = [];
  r.leverage = 0;
  // a new leader does not know you yet
  if (!PERS[L.pers].noReset && !L.puppet) {
    const rest = C.trustRest + 0.1;
    realmOf(state, o).forEach(id => {
      const q = state.regions[id];
      if (q.trust > rest) q.trust -= (q.trust - rest) * C.govReset;
    });
  }
  log(state, 'feed.newLeader', { region: o, leader: leaderRef(L), pers: L.pers, why: reason }, isDanger(L) ? 'bad' : 'warn');
  if (from && from !== L.regime && !L.puppet) {
    const by = ['coup', 'revolt', 'selfcoup', 'reform', 'opening', 'transition', 'faith'].indexOf(reason) >= 0 ? reason : 'change';
    log(state, 'feed.regimeChange', { region: o, from: from, to: L.regime, by: by }, 'warn');
    emit(state, { type: 'crisis', eventId: 'regimeChange', regionId: o, from: from, to: L.regime, by: by });
  } else if (!quiet) emit(state, { type: 'crisis', eventId: 'newLeader', regionId: o });
}

// The other owners that border a realm.
function neighbourOwners(state, o) {
  const out = [];
  realmOf(state, o).forEach(id => (NEIGHBORS[id] || []).forEach(n => {
    const q = ownerOf(state, n);
    if (q !== o && out.indexOf(q) < 0) out.push(q);
  }));
  return out;
}

// A vote leaves a mood behind: content if the favourite won, split if not; the neighbours
// worry about a dangerous winner and relax about a calm one.
function voteReaction(state, ev, w) {
  const C = CONFIG.leaders;
  const L = ev.cands[w];
  const fav = (w === 0 ? ev.odds : 1 - ev.odds) >= 0.5;
  const here = fav ? { happiness: C.voteFav } : { happiness: -C.voteUpset, peace: -C.voteUpset / 2 };
  const near = isDanger(L) ? { happiness: -C.voteNearDanger } : { happiness: C.voteNearCalm };
  bumpRealm(state, ev.regionId, here, false);
  const nb = neighbourOwners(state, ev.regionId).filter(n => state.regions[n].connected);
  nb.forEach(n => bumpRealm(state, n, near, false));
  return { winner: leaderRef(L), loser: leaderRef(ev.cands[1 - w]), fav: fav, here: here, near: near, nb: nb };
}

// A change of leader opens a contest between two candidates; the player may back one.
function startSuccession(state, o, reason, regime) {
  if (openSuccession(state, o)) return null;
  const C = CONFIG.leaders;
  const r = state.regions[o];
  const old = r.leader;
  regime = regime || (r.regime === 'ai' ? 'demo' : r.regime);
  let A, B, odds = 0.5;
  if (reason === 'election' && old && old.terms < 2 && !old.puppet) {
    A = old;
    B = makeLeader(state, o, 'demo', { avoid: [old.pic], notPers: old.pers });
    const v = realmAvg(state, o, false);
    odds = clamp(0.2 + 0.55 * v.happiness + 0.15 * (v.peace - 0.5), 0.2, 0.8);
  } else if (regime === 'king') {
    const ord = old && old.regime === 'king' ? (ROMAN.indexOf(old.name.split(' ').pop()) || 1) : 0;
    const av = old ? [old.pic] : [];
    A = makeLeader(state, o, 'king', { last: old ? old.last : null, ordinal: Math.min(9, ord + 1), age: C.heirAge, avoid: av });
    B = makeLeader(state, o, 'king', { last: old ? old.last : null, ordinal: 1, age: C.heirAge, avoid: av.concat(A.pic) });
    odds = 0.65;
  } else if (regime === 'dict' && reason !== 'coup') {
    // after a dictator, either another strongman or a way back to elections
    A = makeLeader(state, o, 'dict', { avoid: old ? [old.pic] : [] });
    B = makeLeader(state, o, 'demo', { avoid: old ? [old.pic] : [] });
    odds = 0.55;
  } else {
    const av = old ? [old.pic] : [];
    A = makeLeader(state, o, regime, { avoid: av });
    B = makeLeader(state, o, regime, { avoid: av.concat(A.pic), notPers: A.pers });
    // two dangerous candidates would leave no choice: the second is a calm one
    if (isDanger(A) && isDanger(B)) B = makeLeader(state, o, regime, { calm: true, avoid: av.concat(A.pic), notPers: A.pers });
    odds = 0.35 + rand(state) * 0.3;
  }
  const ev = { uid: state.nextUid++, eventId: reason === 'election' ? 'election' : 'succession', regionId: o, start: state.day,
    deadline: state.day + (reason === 'election' ? C.electionDays : C.successionDays), cands: [A, B], odds: Math.round(odds * 100) / 100, why: reason, backed: null };
  state.events.push(ev);
  log(state, 'feed.succession', { region: o, why: reason, a: leaderRef(A), b: leaderRef(B), uid: ev.uid, event: ev.eventId }, 'event');
  emit(state, { type: 'event', uid: ev.uid, eventId: ev.eventId, regionId: o });
  return ev;
}

// A government handed to you can be handed back: free elections, and the world breathes a little.
function giveBack(state, o) {
  const r = state.regions[o];
  if (!r || !r.aiRule || openSuccession(state, o)) return false;
  const ev = startSuccession(state, o, 'giveback', 'demo');
  if (!ev) return false;
  REGION_IDS.forEach(q => { if (ownerOf(state, q) !== o) state.regions[q].fear = clamp01(state.regions[q].fear - CONFIG.dcWorldFear); });
  bumpRealm(state, o, { trust: CONFIG.leaders.giveBackTrust }, false);
  realmOf(state, o).forEach(id => { const x = state.regions[id]; if (x.grief) x.grief *= 1 - GOV_CONFIG.giveBackGrief; });
  state.stats.givenBack = (state.stats.givenBack || 0) + 1;
  log(state, 'feed.giveBack', { region: o }, 'good');
  return true;
}

function resolveSuccession(state, ev) {
  const r = state.regions[ev.regionId];
  const w = ev.backed != null ? ev.backed : (rand(state) < ev.odds ? 0 : 1);
  const L = ev.cands[w];
  state.events = state.events.filter(x => x.uid !== ev.uid);
  emit(state, { type: 'resolved', uid: ev.uid });
  const vote = ev.eventId === 'election';
  const res = vote ? voteReaction(state, ev, w) : null;
  if (r.leader && L.uid === r.leader.uid) {
    // after a reload the candidate is a copy: the new term goes to the one in office
    r.leader.terms += 1;
    setTerm(state, r.leader);
    log(state, 'feed.reelected', { region: ev.regionId, leader: leaderRef(r.leader) }, 'info');
    if (res) { res.re = true; emit(state, { type: 'crisis', eventId: 'electionResult', regionId: ev.regionId, res: res }); }
    return;
  }
  if (r.aiRule) { r.aiRule = false; }
  const regimeBefore = r.regime;
  leaderArrives(state, ev.regionId, L, ev.why, vote);
  if (res && regimeBefore === L.regime) emit(state, { type: 'crisis', eventId: 'electionResult', regionId: ev.regionId, res: res });
  if (ev.backed != null) state.stats.backed = (state.stats.backed || 0) + 1;
}

function removeLeader(state, o, reason, how) {
  const r = state.regions[o];
  const L = r.leader;
  if (!L) return;
  log(state, reason === 'accident' ? 'feed.accident' : reason === 'death' ? 'feed.leaderDied' : 'feed.abdicated',
    { region: o, leader: leaderRef(L), how: how || 0 }, 'warn');
  r.leader = null;
  startSuccession(state, o, reason);
}

function coup(state, o) {
  const r = state.regions[o];
  if (r.aiRule || r.puppet) return;
  const old = r.leader;
  const L = makeLeader(state, o, 'dict', { persW: CONFIG.leaders.coupPers, g: 'm', avoid: old ? [old.pic] : [] });
  const ev = openSuccession(state, o);
  if (ev) state.events = state.events.filter(x => x.uid !== ev.uid);
  log(state, 'feed.coupDone', { region: o, leader: leaderRef(L), old: leaderRef(old) }, 'bad');
  leaderArrives(state, o, L, 'coup');
  state.stats.coups = (state.stats.coups || 0) + 1;
}

// the people rise: the regime falls and elections follow
function revolutionRegime(state, o, from) {
  const R = CONFIG.leaders.revolution;
  const start = LEADER_REGION[o].start;
  const w = { demo: R.demo };
  if (from !== 'party') w.party = start.party ? R.partyHome : R.party;
  if (from === 'dict' && start.king) w.king = R.king;
  const f = mainFaith(o);
  if (from !== 'theo' && f && state.faith[f] > R.theoFaith) w.theo = R.theo * (state.faith[f] - R.theoFaith);
  return pickKey(state, w) || 'demo';
}

function revolt(state, o) {
  const r = state.regions[o];
  const old = r.leader;
  const from = r.aiRule ? 'ai' : r.regime;
  log(state, r.aiRule ? 'feed.revoltAi' : 'feed.revolt', { region: o, leader: leaderRef(old) }, 'bad');
  if (r.aiRule) bumpRealm(state, o, { hate: CONFIG.leaders.aiRevoltHate }, false);
  bumpRealm(state, o, { peace: -CONFIG.leaders.revolutionPeace }, false);
  const ev = openSuccession(state, o);
  if (ev) state.events = state.events.filter(x => x.uid !== ev.uid);
  r.leader = null;
  r.aiRule = false;
  const to = from === 'ai' ? 'demo' : revolutionRegime(state, o, from);
  if (to === 'demo') {
    r.regime = 'demo';
    if (from !== 'demo') log(state, 'feed.regimeChange', { region: o, from: from, to: 'demo', by: 'revolt' }, 'warn');
    // the vote card itself tells of the change of regime
    const sc = startSuccession(state, o, 'revolt', 'demo');
    if (sc && from !== 'demo') sc.from = from;
    return;
  }
  r.regime = from;
  leaderArrives(state, o, makeLeader(state, o, to, { avoid: old ? [old.pic] : [] }), 'revolt');
}

// The slow changes of regime. Each has a pull from 0 to 1; the daily odds are year/365 x pull.
function slowPull(state, o, L, v) {
  const S = CONFIG.leaders.slow;
  const years = (state.day - (L.since || 0)) / 365;
  const out = {};
  if (L.regime === 'demo' && (L.pers === 'populist' || L.pers === 'sovereign') && years >= S.selfcoup.minYears)
    out.selfcoup = clamp01((v.hate - 0.25) * 2 + Math.max(0, (v.inflation || 0) - 0.25) * 2);
  if (L.regime === 'king') out.reform = clamp01((v.happiness - S.reform.happy) * 5) * clamp01((v.peace - S.reform.peace) * 5);
  if (L.regime === 'party') out.opening = clamp01((v.happiness - S.opening.happy) * 4) * (v.fear < 0.3 ? 1 : 0.5);
  if (L.regime === 'dict' && leaderAge(state, L) >= S.transition.age) out.transition = clamp01((v.happiness - S.transition.happy) * 4 + 0.2);
  const f = mainFaith(o);
  if (f && L.regime !== 'theo' && (faithOf(o)[f] || 0) >= S.faith.share && state.faith[f] < S.faith.below)
    out.faith = clamp01((S.faith.below - state.faith[f]) * 5);
  return out;
}
function slowChange(state, o, L, v) {
  const S = CONFIG.leaders.slow;
  const pull = slowPull(state, o, L, v);
  for (const k in pull) {
    if (!(pull[k] > 0) || rand(state) >= S[k].year / 365 * pull[k]) continue;
    const r = state.regions[o];
    const old = leaderRef(L);
    log(state, 'feed.slow.' + k, { region: o, leader: old }, k === 'selfcoup' || k === 'faith' ? 'bad' : 'warn');
    if (k === 'selfcoup') {
      // the same person stays, with new powers and no more elections
      const N = Object.assign({}, L, { regime: 'dict' });
      N.term = 0;
      leaderArrives(state, o, N, 'selfcoup');
    } else if (k === 'faith') {
      leaderArrives(state, o, makeLeader(state, o, 'theo', { avoid: [L.pic] }), 'faith');
    } else {
      // a change towards elections: the outgoing ruler calls them, the vote card tells the rest
      const from = r.regime;
      r.leader = null;
      r.regime = 'demo';
      log(state, 'feed.regimeChange', { region: o, from: from, to: 'demo', by: k }, 'good');
      const sc = startSuccession(state, o, k, 'demo');
      if (sc) { sc.from = from; sc.by = k; }
    }
    state.stats.slowChanges = (state.stats.slowChanges || 0) + 1;
    return true;
  }
  return false;
}

function leaderDeathRisk(state, L) {
  const C = CONFIG.leaders;
  return C.deathBase * Math.exp((leaderAge(state, L) - 60) / C.deathScale) / 365;
}

function updateLeaders(state) {
  const C = CONFIG.leaders;
  owners(state).forEach(o => {
    const r = state.regions[o];
    if (!r.connected && !r.leader && !r.aiRule) return;
    const v = realmAvg(state, o, false);
    if (r.aiRule) {
      if ((v.hate > C.aiRevoltHate || v.happiness < C.revoltHappy) && rand(state) < C.aiRevolt) revolt(state, o);
      return;
    }
    const L = r.leader;
    if (!L) { if (!openSuccession(state, o)) startSuccession(state, o, 'death'); return; }
    const busy = openSuccession(state, o);
    // natural ends
    if (!L.puppet && rand(state) < leaderDeathRisk(state, L)) { removeLeader(state, o, 'death'); return; }
    if (L.regime === 'king' && leaderAge(state, L) >= C.abdicateAge && rand(state) < C.abdicate / 365) { removeLeader(state, o, 'abdication'); return; }
    if (L.term && state.day >= L.term && !busy) {
      if (L.puppet) {
        // a puppet keeps the seat, at a price
        setTerm(state, L);
        state.suspicion = clamp01(state.suspicion + 0.02);
      } else startSuccession(state, o, L.regime === 'demo' ? 'election' : 'congress');
    }
    // coups and revolts grow with unrest; agitators make them likelier
    const weak = (r.weak || 0) > state.day ? C.weakMult : 1;
    if (!L.puppet && rand(state) < C.coup * Math.max(0, C.coupPeace - v.peace) * weak * (L.regime === 'dict' ? C.coupDict : 1)) { coup(state, o); return; }
    if (!L.puppet && L.regime !== 'demo' && rand(state) < C.revolt * Math.max(0, C.revoltHappy - v.happiness) * weak) { revolt(state, o); return; }
    if (!L.puppet && !busy && slowChange(state, o, L, v)) return;
    // the leader's own hand on the region
    const P = PERS[L.pers];
    if (P.drift) for (const k in P.drift) r[k] = clamp01(r[k] + P.drift[k] / 365);
    if (P.acts && !L.puppet) for (const a in P.acts) if (rand(state) < 1 / (P.acts[a] * 365)) leaderAct(state, o, L, a);
  });
}

function leaderAct(state, o, L, act) {
  const C = CONFIG.leaders;
  const r = state.regions[o];
  if (act === 'attack') {
    if (warOf(state, o)) return;
    const cands = realmNeighbors(state, o).filter(q => !warOf(state, q));
    if (!cands.length) return;
    // the weakest neighbour first
    cands.sort((a, b) => realmStrength(state, a) - realmStrength(state, b));
    const b = cands[0];
    // a bully, not a fool: only a weaker neighbour
    if (realmStrength(state, b) >= realmStrength(state, o)) return;
    state.stats.attacks = (state.stats.attacks || 0) + 1;
    log(state, 'feed.leaderAttack', { region: o, leader: leaderRef(L), side: b }, 'bad');
    startWar(state, [o], [b], 'war');
  } else if (act === 'repress') {
    const f = faithOf(o), main = mainFaith(o);
    const minor = Object.keys(f).filter(x => x !== main && f[x] >= 0.04);
    if (!minor.length) return;
    const faith = pickOf(state, minor);
    const dead = actDeaths(state, o, C.repressDeaths * f[faith] * 4);
    applyDeltas(state, o, C.repressHit, 1, true);
    bumpFaith(state, faith, -C.repressFaith);
    log(state, 'feed.leaderRepress', { region: o, leader: leaderRef(L), faith: faith, dead: Math.round(dead.n) }, 'bad');
    emit(state, { type: 'crisis', eventId: 'repression', regionId: o });
  } else if (act === 'purge') {
    const dead = actDeaths(state, o, C.purgeDeaths);
    applyDeltas(state, o, C.purgeHit, 1, true);
    log(state, 'feed.leaderPurge', { region: o, leader: leaderRef(L), dead: Math.round(dead.n), n: Math.round(-C.purgeHit.trust * 100) }, 'bad');
    emit(state, { type: 'crisis', eventId: 'purge', regionId: o });
  } else if (act === 'cede') {
    const ct = leaderCede(L).trust;
    if (ct == null || realmAvg(state, o, false).trust < ct || r.puppet) return;
    if (state.events.some(ev => ev.eventId === 'cession' && ev.regionId === o)) return;
    spawnEvent(state, EVENT.cession, o);
  }
}

// deaths caused by a leader's act: rate per million, violence
function actDeaths(state, o, rate) {
  const out = { y: 0, a: 0, o: 0, n: 0 };
  const age = AGE[o], w = DEATH_PROFILE.violence;
  const n = rate * REGION[o].pop;
  const tot = age.y * w.y + age.a * w.a + age.o * w.o;
  out.y = n * age.y * w.y / tot; out.a = n * age.a * w.a / tot; out.o = n * age.o * w.o / tot; out.n = n;
  tallyDeaths(state, out);
  return out;
}

// the leader's effect on how likely advice and orders are accepted
function leaderMod(state, id, policyId, mode) {
  const r = state.regions[ownerOf(state, id)];
  const L = r.leader;
  if (!L) return { add: r.aiRule ? 0 : -CONFIG.leaders.interim, fixed: null };
  const P = PERS[L.pers];
  const add = (mode === 'order' ? P.order : P.advice) || 0;
  const truce = P.truce && policyId === 'peace' ? P.truce : 0;
  const fixed = mode === 'order' ? P.orderFixed : P.adviceFixed;
  return { add: add + truce, fixed: fixed == null ? null : fixed + truce };
}

// the candidate who would listen to you more
function leaderEase(L) {
  const P = PERS[L.pers];
  return (P.adviceFixed != null ? P.adviceFixed - 0.3 : P.advice || 0) + (P.orderFixed != null ? P.orderFixed - 0.45 : P.order || 0) - (P.danger ? 0.3 : 0);
}
function backDefault(ev) { return leaderEase(ev.cands[0]) >= leaderEase(ev.cands[1]) ? 0 : 1; }

// =================================================================== covert operations and puppets
function suspicionFloor(state) { return CONFIG.puppetFloor * puppetOwners(state).length; }

function detectChance(state, o, p, mode) {
  const C = CONFIG;
  const v = realmAvg(state, o, false);
  const r = state.regions[o];
  let x = C.covertBase + C.covertDistrust * (1 - v.trust) + state.suspicion +
    C.covertWatch * (realmLevels(state, o, 'audit') + realmLevels(state, o, 'newsroom'));
  if (hasTrait(o, 'diffidente')) x *= C.covertWary;
  if ((r.quiet || 0) > state.day) x *= C.quietCut;
  x *= (p && p.risk) || 1;
  if (p && p.id === 'puppet') x *= C.puppetRisk;
  if (mode === 'puppet') x *= C.puppetActRisk;
  return clamp(x, 0.01, 0.95);
}

function suspicionAfter(state, mode) {
  return clamp01(state.suspicion + (mode === 'puppet' ? CONFIG.puppetSusp : CONFIG.covertSusp));
}

// Returns true when the operation is found out.
function secretRoll(state, o, p, mode, actor) {
  const who = actor || o;
  // where you govern openly there is nothing to find out, and nothing to suspect
  if (mode === 'puppet' && state.regions[who].aiRule) return false;
  const chance = detectChance(state, who, p, mode);
  state.suspicion = suspicionAfter(state, mode);
  if (rand(state) >= chance) return false;
  if (mode === 'puppet') puppetFall(state, who);
  else exposeOp(state, o, p);
  return true;
}

function exposeOp(state, o, p) {
  const C = CONFIG;
  const r = state.regions[o];
  if (p.id === 'puppet') r.puppet = false;
  if (p.id === 'rigged') {
    const ev = openSuccession(state, o);
    if (ev && ev.backed != null) { ev.odds = ev.backed === 0 ? C.leaders.backExposedOdds : 1 - C.leaders.backExposedOdds; ev.backed = null; log(state, 'feed.backExposed', { region: o }, 'bad'); }
  }
  if (p.id === 'accident') {
    bumpWorld(state, { trust: -C.leaders.accidentWorld }, null);
    bumpRealm(state, o, { hate: C.leaders.accidentHate }, false);
    state.stats.accidentsExposed = (state.stats.accidentsExposed || 0) + 1;
    log(state, 'feed.accidentExposed', { region: o, n: Math.round((C.leaders.accidentWorld + C.exposeWorldTrust) * 100) }, 'bad');
  }
  bumpRealm(state, o, { trust: -C.exposeTrust, hate: C.exposeHate, fear: C.exposeFear }, false);
  bumpWorld(state, { trust: -C.exposeWorldTrust }, o);
  state.suspicion = clamp01(state.suspicion + C.exposeSusp);
  state.precedent = clamp01(state.precedent + C.exposePrecedent);
  const acc = {};
  addFaith(acc, realmFaith(state, o), -C.exposeFaith);
  applyFaith(state, acc, C.exposeFaith);
  state.stats.exposed = (state.stats.exposed || 0) + 1;
  log(state, 'feed.exposed', { region: o, policy: p.id, n: Math.round(C.exposeTrust * 100) }, 'bad');
  emit(state, { type: 'exposed', regionId: o });
  openInquiry(state, o);
}

function puppetFall(state, o) {
  const C = CONFIG;
  const r = state.regions[o];
  r.puppet = false;
  r.leader = null;
  bumpRealm(state, o, { trust: -C.puppetFallTrust, hate: C.puppetFallHate, fear: 0.05 }, false);
  bumpWorld(state, { trust: -C.puppetFallWorld }, o);
  state.suspicion = clamp01(state.suspicion + C.puppetFallSusp);
  state.precedent = clamp01(state.precedent + C.exposePrecedent);
  const acc = {};
  addFaith(acc, realmFaith(state, o), -C.exposeFaith * 2);
  applyFaith(state, acc, C.exposeFaith * 2);
  state.stats.exposed = (state.stats.exposed || 0) + 1;
  state.stats.puppetsFallen = (state.stats.puppetsFallen || 0) + 1;
  log(state, 'feed.puppetFall', { region: o }, 'bad');
  emit(state, { type: 'crisis', eventId: 'puppetFall', regionId: o });
  openInquiry(state, o);
  startSuccession(state, o, 'fall', r.regime === 'ai' ? 'demo' : r.regime);
}

function openInquiry(state, o) {
  if (!state.regions[o].connected) return;
  if (state.events.some(ev => ev.eventId === 'inquiry' && ownerOf(state, ev.regionId) === o)) return;
  spawnEvent(state, EVENT.inquiry, o);
}

// how much one cover erases now, and what it costs
function coverQuote(state) {
  const C = CONFIG;
  const floor = suspicionFloor(state);
  const drop = Math.max(0, Math.min(C.coverDrop, state.suspicion - floor));
  return { drop: drop, floor: floor, cost: Math.round(C.coverBase + C.coverPerPoint * drop * 100 * (1 + state.suspicion)) };
}
function coverTracks(state) {
  const C = CONFIG;
  const floor = suspicionFloor(state);
  const q = coverQuote(state);
  if (state.compute < q.cost || state.suspicion <= floor + 0.005) return false;
  state.compute -= q.cost;
  state.suspicion = Math.max(floor, state.suspicion - C.coverDrop);
  log(state, 'feed.covered', { n: fmtPct(state.suspicion) }, 'info');
  return true;
}

function updateSuspicion(state) {
  const floor = suspicionFloor(state);
  state.suspicion = clamp01(state.suspicion + (floor - state.suspicion) * CONFIG.suspDecay);
}

// the strongest of your puppets that borders the target and is not already fighting
function puppetAttacker(state, target) {
  let best = null;
  realmNeighbors(state, target).forEach(q => {
    if (!state.regions[q].puppet || warOf(state, q)) return;
    if (!best || realmStrength(state, q) > realmStrength(state, best)) best = q;
  });
  return best;
}

// =================================================================== wars, conquest, secession
function warOf(state, o) { return (state.wars || []).find(w => w.a.indexOf(o) >= 0 || w.b.indexOf(o) >= 0) || null; }
function warEnemies(w, o) { return w.a.indexOf(o) >= 0 ? w.b : w.a; }
function warFriends(w, o) { return w.a.indexOf(o) >= 0 ? w.a : w.b; }

function realmStrength(state, o) {
  let s = 0;
  // occupied lands give little to their ruler
  realmOf(state, o).forEach(id => { s += Math.sqrt(REGION[id].pop) * (0.6 + 0.4 * state.regions[id].peace) * (id === o ? 1 : CONFIG.warOccupied); });
  const r = state.regions[o];
  if ((r.weak || 0) > state.day) s *= 1 - (r.weakBy || 0);
  return s * gdpForce(state, o);
}

function startWar(state, a, b, kind) {
  if (a.concat(b).some(o => warOf(state, o))) return null;
  const w = { uid: state.nextUid++, a: a.slice(), b: b.slice(), kind: kind || 'war', start: state.day, front: 0, calm: {},
    level: kind === 'secession' ? CONFIG.secStart : CONFIG.warStart };
  state.wars.push(w);
  allyJoinWar(state, w);
  state.stats.wars = (state.stats.wars || 0) + 1;
  if (kind === 'secession') log(state, 'feed.secession', { region: b[0], owner: a[0] }, 'bad');
  else log(state, 'feed.war', { sideA: a, sideB: b }, 'bad');
  emit(state, { type: 'crisis', eventId: kind === 'secession' ? 'secession' : 'war', regionId: b[0], war: w.uid });
  return w;
}

// a war started by a crisis left to run: the realm against its most restless neighbour
function warFrom(state, o) {
  if (warOf(state, o)) return;
  const cands = realmNeighbors(state, o).filter(q => !warOf(state, q) && !pacted(state, o, q));
  if (!cands.length) return;
  let total = 0;
  const ws = cands.map(q => { const w = 1.2 - realmAvg(state, q, false).peace; total += w; return w; });
  let x = rand(state) * total, pick = cands[cands.length - 1];
  for (let i = 0; i < cands.length; i++) { x -= ws[i]; if (x <= 0) { pick = cands[i]; break; } }
  startWar(state, [o], [pick], 'war');
}

function spontaneousWar(state) {
  const pairs = [];
  let total = 0;
  owners(state).forEach(o => {
    if (warOf(state, o)) return;
    realmNeighbors(state, o).forEach(q => {
      if (q < o || warOf(state, q) || pacted(state, o, q)) return;
      const A = realmAvg(state, o, false), B = realmAvg(state, q, false);
      const cut = [o, q].reduce((m, x) => { const L = state.regions[x].leader; return m * (L && PERS[L.pers].warCut ? PERS[L.pers].warCut : 1); }, 1);
      const w = (1.2 - A.peace) * (1.2 - B.peace) * (0.2 + (A.hate + B.hate) / 2) * cut;
      pairs.push([o, q, w]); total += w;
    });
  });
  if (!total) return;
  let x = rand(state) * total, pick = pairs[pairs.length - 1];
  for (let i = 0; i < pairs.length; i++) { x -= pairs[i][2]; if (x <= 0) { pick = pairs[i]; break; } }
  startWar(state, [pick[0]], [pick[1]], 'war');
}

function shiftFront(w, o, amount) {
  w.front = clamp(w.front + (w.a.indexOf(o) >= 0 ? amount : -amount), -1, 1);
}

function updateWars(state) {
  const C = CONFIG;
  if (rand(state) < C.warChance) spontaneousWar(state);
  state.wars.slice().forEach(w => {
    if (state.wars.indexOf(w) < 0) return;
    const all = w.a.concat(w.b);
    const calm = all.filter(o => (w.calm[o] || 0) > state.day).length / all.length;
    const tired = state.day - w.start > C.warTireAfter ? C.warTire : 0;
    w.level = clamp01(w.level + C.warGrow * (1 - calm) - C.warEase * calm - tired);
    const sa = w.a.reduce((s, o) => s + realmStrength(state, o), 0);
    const sb = w.b.reduce((s, o) => s + realmStrength(state, o), 0);
    w.front = clamp(w.front + (1 - calm) * w.level * (C.warPush * (sa - sb) / (sa + sb || 1) + C.warNoise * (rand(state) - 0.5)), -1, 1);
    tallyDeaths(state, warDeaths(state, w, 1));
    all.forEach(o => realmOf(state, o).forEach(id => {
      const r = state.regions[id];
      const m = (0.5 + w.level) * hitMult(id);
      for (const k in C.warHit) {
        const v = C.warHit[k] * m;
        r[k] = clamp01(r[k] + v);
        if (r.base[k] != null) r.base[k] = clamp01(r.base[k] + v * C.warScar);
      }
    }));
    if (all.length < C.warMax && w.level > 0.3) {
      const near = [];
      all.forEach(o => realmNeighbors(state, o).forEach(q => { if (near.indexOf(q) < 0 && all.indexOf(q) < 0 && !warOf(state, q)) near.push(q); }));
      for (let i = 0; i < near.length; i++) {
        const q = near[i];
        if (rand(state) < C.warJoin * w.level * (1.2 - realmAvg(state, q, false).peace)) {
          // most newcomers side with the weaker camp: nobody wants a giant next door
          const weaker = sa < sb ? w.a : w.b;
          const side = rand(state) < 0.75 ? weaker : (weaker === w.a ? w.b : w.a);
          side.push(q);
          log(state, 'feed.warJoin', { region: q, side: side[0] }, 'bad');
          break;
        }
      }
    }
    if (w.front >= 1 || w.front <= -1) conquer(state, w, w.front >= 1 ? 'a' : 'b');
    else if (w.level <= 0.02) endWar(state, w);
  });
}

function endWar(state, w, quiet) {
  state.wars = state.wars.filter(x => x !== w);
  if (!quiet) log(state, 'feed.warEnd', { sideA: w.a, sideB: w.b }, 'good');
  emit(state, { type: 'warEnd', uid: w.uid });
}

function conquer(state, w, side) {
  const C = CONFIG;
  const win = side === 'a' ? w.a[0] : w.b[0];
  const lose = side === 'a' ? w.b[0] : w.a[0];
  state.wars = state.wars.filter(x => x !== w);
  emit(state, { type: 'warEnd', uid: w.uid });
  if (w.kind === 'secession' && side === 'b') {
    log(state, 'feed.independent', { region: lose === w.a[0] ? win : lose }, 'warn');
    return;
  }
  const lands = realmOf(state, lose);
  const on = state.regions[win].connected;
  lands.forEach(id => {
    const r = state.regions[id];
    r.owner = win;
    r.conquered = state.day;
    r.union = false;
    r.puppet = false;
    r.aiRule = false;
    r.leader = null;
    r.claim = null;
    applyDeltas(state, id, C.conquestHit, hitMult(id), true);
  });
  if (!on) setRealmConnected(state, win, false);
  else lands.forEach(id => { const r = state.regions[id]; if (!r.connected) { r.connected = true; r.lastKnown = null; } });
  state.dilemmas = state.dilemmas.filter(d => d.regionId !== lose);
  // the loser leaves every other war it was in
  state.wars.slice().forEach(x => {
    x.a = x.a.filter(o => o !== lose); x.b = x.b.filter(o => o !== lose);
    if (!x.a.length || !x.b.length) endWar(state, x, true);
  });
  bumpWorld(state, { fear: C.conquestWorldFear });
  if (state.regions[win].puppet) state.suspicion = clamp01(state.suspicion + C.conquestSusp);
  state.stats.conquests = (state.stats.conquests || 0) + 1;
  log(state, 'feed.conquest', { winner: win, loser: lose }, 'bad');
  emit(state, { type: 'crisis', eventId: 'conquest', regionId: lose, winner: win });
}

function updateSecession(state) {
  const C = CONFIG;
  REGION_IDS.forEach(id => {
    const o = ownerOf(state, id);
    if (o === id || warOf(state, o)) return;
    const r = state.regions[id];
    if (r.union && r.hate < ALLY_CONFIG.unionSecHate) return;
    if (rand(state) >= C.secBase + C.secHate * r.hate) return;
    r.union = false;
    r.owner = id;
    r.claim = o;
    r.puppet = false;
    r.aiRule = false;
    r.regime = 'demo';
    r.leader = makeLeader(state, id, 'demo');
    setTerm(state, r.leader);
    startWar(state, [o], [id], 'secession');
  });
}

// =================================================================== pandemics
function startPandemic(state, origin) {
  if (state.pandemic) return;
  if (!origin) {
    let total = 0;
    const ws = REGION_IDS.map(id => { const w = REGION[id].pop * (1.2 - state.regions[id].health); total += w; return w; });
    let x = rand(state) * total;
    origin = REGION_IDS[REGION_IDS.length - 1];
    for (let i = 0; i < REGION_IDS.length; i++) { x -= ws[i]; if (x <= 0) { origin = REGION_IDS[i]; break; } }
  }
  state.pandemic = { uid: state.nextUid++, start: state.day, lv: {}, done: {}, im: {}, hit: 0 };
  infect(state, origin, CONFIG.pandStart, true);
  state.stats.pandemics = (state.stats.pandemics || 0) + 1;
  log(state, 'feed.pandemic', { region: origin }, 'bad');
  emit(state, { type: 'crisis', eventId: 'pandemic', regionId: origin });
}

function infect(state, id, L, quiet) {
  const P = state.pandemic;
  P.lv[id] = L;
  P.hit += 1;
  if (!quiet) {
    log(state, 'feed.plagueIn', { region: id }, 'bad');
    emit(state, { type: 'plague', regionId: id });
  }
}

function updatePandemic(state) {
  const C = CONFIG;
  const P = state.pandemic;
  if (!P) { if (rand(state) < C.pandChance) startPandemic(state, null); return; }
  tallyDeaths(state, plagueDeaths(state, 1));
  Object.keys(P.lv).forEach(id => {
    const r = state.regions[id];
    let L = P.lv[id];
    if (!P.im) P.im = {};
    const im = P.im[id] = Math.min(1, (P.im[id] || 0) + C.pandImmune * L);
    L += C.pandGrow * L * (1 - L) * (1.2 - r.health) * (1 - im) - C.pandDecay * im * L - C.pandHospCure * lvl(r, 'hospital');
    for (const k in C.pandHit) {
      const v = C.pandHit[k] * L * hitMult(id);
      r[k] = clamp01(r[k] + v);
      if (r.base[k] != null) r.base[k] = clamp01(r.base[k] + v * C.pandScar);
    }
    if (L < C.pandClear) { delete P.lv[id]; P.done[id] = 1; log(state, 'feed.plagueOut', { region: id }, 'good'); }
    else P.lv[id] = Math.min(1, L);
  });
  Object.keys(P.lv).forEach(id => {
    const L = P.lv[id];
    if (L < 0.1) return;
    (NEIGHBORS[id] || []).forEach(n => {
      if (P.lv[n] != null || P.done[n]) return;
      const q = state.regions[n];
      const pr = C.pandSpread * L * (1.3 - q.health) * Math.max(0.1, 1 - C.pandHosp * lvl(q, 'hospital'));
      if (rand(state) < pr) infect(state, n, C.pandStart * 0.6);
    });
    if (rand(state) < C.pandAir * L) {
      const free = REGION_IDS.filter(n => P.lv[n] == null && !P.done[n]);
      if (free.length) infect(state, free[Math.floor(rand(state) * free.length)], C.pandStart * 0.6);
    }
  });
  if (!Object.keys(P.lv).length) {
    log(state, 'feed.plagueEnd', { n: P.hit, d: state.day - P.start }, 'good');
    state.pandemic = null;
  }
}

function plagueLevel(state, id) { return (state.pandemic && state.pandemic.lv[id]) || 0; }

// =================================================================== what an action does beyond its effects
// Per territory: the pandemic. Per realm: wars, faiths, the shadow tools.
function crisisResponse(state, id, p, mode, world) {
  const P = state.pandemic;
  if (p.id === 'health' && P && P.lv[id] != null) {
    const L = P.lv[id] - CONFIG.pandCure * CONFIG.modes[mode].effect * (world ? CONFIG.structWorldShare : 1);
    if (L < CONFIG.pandClear) { delete P.lv[id]; P.done[id] = 1; log(state, 'feed.plagueOut', { region: id }, 'good'); }
    else P.lv[id] = L;
  }
}

function afterPolicy(state, o, p, mode, world, faithAcc) {
  const C = CONFIG;
  const r = state.regions[o];
  const w = warOf(state, o);
  const eff = C.modes[mode].effect;
  if (w && (p.id === 'peace' || p.id === 'sanctions' || p.id === 'blackout')) {
    w.calm[o] = Math.max(w.calm[o] || 0, state.day + (world ? C.warCalmWorld : C.warCalmDays));
  }
  const weak = p.id === 'blackout' ? C.weakBlackout : p.id === 'sanctions' ? C.weakSanctions : p.id === 'incite' ? C.weakIncite : 0;
  if (weak) { r.weak = state.day + C.weakDays; r.weakBy = Math.max((r.weak > state.day && r.weakBy) || 0, weak); }
  if (w && p.id === 'support') {
    shiftFront(w, o, C.warSupport * eff);
    if (mode !== 'covert' && mode !== 'puppet') warEnemies(w, o).forEach(q => bumpRealm(state, q, { hate: C.warSupportHate }, false));
    log(state, 'feed.support', { region: o }, 'warn');
  }
  if (p.id === 'censorship') r.quiet = Math.max(r.quiet || 0, state.day + C.quietDays);
  if (p.id === 'surveil') r.quiet = Math.max(r.quiet || 0, state.day + C.surveilDays);
  if (p.id === 'digital') r.digital = state.day + C.digitalDays;
  if (p.id === 'blackmail') r.leverage = state.day + C.leverageDays;
  const shares = realmFaith(state, o);
  if (p.faith) addFaith(faithAcc, shares, p.faith * eff);
  if (p.hard && mode !== 'covert' && mode !== 'puppet') addFaith(faithAcc, shares, -C.faithHard);
  if (mode === 'direct') addFaith(faithAcc, shares, -C.faithDirect);
}

// datacenter, puppet, invade: returns the realm that acted, for the secrecy roll
function specialPolicy(state, o, p, mode, pick) {
  const C = CONFIG;
  const rr = state.regions[o];
  if (p.id === 'rigged') {
    const ev = openSuccession(state, o);
    if (!ev) return o;
    ev.backed = pick === 0 || pick === 1 ? pick : backDefault(ev);
    log(state, 'feed.backed', { region: o, leader: leaderRef(ev.cands[ev.backed]) }, 'warn');
    return o;
  }
  if (p.id === 'accident') {
    if (!rr.leader) return o;
    state.stats.accidents = (state.stats.accidents || 0) + 1;
    removeLeader(state, o, 'accident', Math.floor(rand(state) * 4));
    return o;
  }
  if (p.id === 'takeover') {
    state.events = state.events.filter(ev => !(ev.eventId === 'cession' && ev.regionId === o));
    const sc = openSuccession(state, o);
    if (sc) state.events = state.events.filter(ev => ev !== sc);
    rr.aiRule = true;
    rr.regime = 'ai';
    rr.leader = null;
    rr.puppet = false;
    REGION_IDS.forEach(q => { if (ownerOf(state, q) !== o) state.regions[q].fear = clamp01(state.regions[q].fear + C.dcWorldFear); });
    state.stats.takeovers = (state.stats.takeovers || 0) + 1;
    log(state, 'feed.takeover', { region: o }, 'warn');
    return o;
  }
  if (p.id === 'datacenter') {
    const shut = realmOf(state, o).find(x => (state.regions[x].dcClosed || 0) > 0);
    if (shut) {
      const rs = state.regions[shut];
      rs.dcClosed -= 1;
      rs.dataCenters += 1;
      log(state, 'feed.dcReopened', { region: shut, n: rs.dataCenters }, 'good');
      return o;
    }
    const id = realmOf(state, o).find(x => state.regions[x].dataCenters < CONFIG.dcMax);
    if (!id) return o;
    const r = state.regions[id];
    r.dataCenters += 1;
    r.fear = clamp01(r.fear + C.dcFear + (mode === 'direct' ? C.dcFearDirect : 0));
    REGION_IDS.forEach(q => { if (q !== id) state.regions[q].fear = clamp01(state.regions[q].fear + C.dcWorldFear); });
    log(state, 'feed.dcBuilt', { region: id, n: r.dataCenters }, 'warn');
    return o;
  }
  if (p.id === 'puppet') {
    rr.puppet = true;
    const sc = openSuccession(state, o);
    if (sc) state.events = state.events.filter(ev => ev !== sc);
    const L = makeLeader(state, o, rr.regime === 'ai' ? 'demo' : rr.regime, { pers: 'pragmatic', avoid: rr.leader ? [rr.leader.pic] : [] });
    L.puppet = true;
    rr.leader = L;
    setTerm(state, L);
    return o;
  }
  if (p.id === 'invade') {
    const att = puppetAttacker(state, o);
    if (!att) return o;
    startWar(state, [att], [o], 'war');
    bumpWorld(state, { fear: C.invadeFear });
    state.suspicion = clamp01(state.suspicion + C.invadeSusp);
    return att;
  }
  return o;
}

// =================================================================== actions
// action = { target: owner regionId | 'world', policyId, mode }
function policyModes(p) { return p.modes || (p.transparent ? ['advice', 'order', 'direct'] : MODES); }

// The modes a policy offers on a target: where a puppet governs, everything goes through it.
function modesFor(state, target, p) {
  if (target !== 'world' && (state.regions[target].puppet || state.regions[target].aiRule) && p.id !== 'puppet') return ['puppet'];
  return policyModes(p);
}

// Shown in the sheet: the war tools only where there is a war, the coup only where it can happen.
// v73: a government is bought only through a crack: an open succession, a blackmailed leader, a weakened government
function puppetFoothold(state, o) {
  const r = state.regions[o];
  return !!openSuccession(state, o) || (r.leverage || 0) > state.day || (r.weak || 0) > state.day;
}
function policyAvailable(state, target, p) {
  if (target === 'world') return !p.regionOnly && policyModes(p).some(m => m !== 'covert' && m !== 'puppet');
  const r = state.regions[target];
  if (!r.connected) return p.id === 'message';
  if (p.war) return !!warOf(state, target);
  if (p.id === 'puppet') return !r.puppet && !r.aiRule;
  if (p.id === 'rigged') { const sc = openSuccession(state, target); return !!sc && !sc.handsOff; }
  if (p.id === 'accident') return !!r.leader && !r.puppet && !r.aiRule && !openSuccession(state, target);
  if (p.id === 'takeover') return takeoverReady(state, target);
  if (p.id === 'invade') return !r.puppet && !warOf(state, target) && !!puppetAttacker(state, target);
  return true;
}

function actionTargets(state, a) {
  if (a.target === 'world') {
    const all = owners(state);
    const ids = all.filter(o => state.regions[o].connected);
    return { ids: ids, skipped: all.length - ids.length };
  }
  return { ids: [a.target], skipped: 0 };
}

// The form of government of the owner: an AI government counts as 'ai'.
// Every leader has a level of trust, or of fear, at which they hand you the government: the
// personality sets it (CONFIG.leaders.cede), each person shifts it a little. null: never for that reason.
function leaderCede(L) {
  const base = CONFIG.leaders.cede[L.pers] || { trust: 0.65, fear: 0.6 };
  const key = String(L.uid || L.name || '');
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  const j = CONFIG.leaders.cedeJitter;
  const jt = ((h % 1000) / 1000 * 2 - 1) * j, jf = ((Math.floor(h / 1000) % 1000) / 1000 * 2 - 1) * j;
  return { trust: base.trust == null ? null : Math.round((base.trust + jt) * 100) / 100, fear: base.fear == null ? null : Math.round((base.fear + jf) * 100) / 100 };
}
// why a leader would hand over now: 'trust', 'fear', 'offer' (their card is open) or null
function takeoverWhy(state, o) {
  const r = state.regions[o];
  if (!r || !r.connected || r.puppet || r.aiRule) return null;
  if (state.events.some(ev => ev.eventId === 'cession' && ev.regionId === o)) return 'offer';
  const L = r.leader;
  if (!L || L.puppet) return null;
  const c = leaderCede(L), v = realmAvg(state, o, false);
  if (c.trust != null && v.trust >= c.trust) return 'trust';
  if (c.fear != null && v.fear >= c.fear) return 'fear';
  return null;
}
function takeoverReady(state, o) { return !!takeoverWhy(state, o); }
function regimeOf(state, o) { const r = state.regions[o]; return r.aiRule ? 'ai' : (r.regime || 'demo'); }
function regimeFactor(state, o, mode) {
  const row = CONFIG.regimeCost[regimeOf(state, o)];
  return row && row[mode] != null ? row[mode] : 1;
}
function actionCost(state, a) {
  const p = POLICY[a.policyId];
  let c = p.baseCost * CONFIG.modes[a.mode].cost;
  if (a.target === 'world') {
    const ids = owners(state).filter(o => state.regions[o].connected);
    c *= CONFIG.globalCostMult * (ids.length ? ids.reduce((s, o) => s + regimeFactor(state, o, a.mode), 0) / ids.length : 1);
  } else if (state.regions[a.target]) {
    c *= regimeFactor(state, a.target, a.mode);
    if (p.regimeMult && p.regimeMult[regimeOf(state, a.target)] != null) c *= p.regimeMult[regimeOf(state, a.target)];
  }
  if (a.target === 'world') { /* already priced */ }
  else if (!p.special && state.regions[a.target]) c *= 1 + CONFIG.realmCost * (realmOf(state, a.target).length - 1);
  if (p.id === 'datacenter' && a.target !== 'world' && state.regions[a.target] && canReopen(state, a.target)) c *= CONFIG.dcReopen;
  if (p.id === 'puppet') c *= 1 + CONFIG.puppetMore * puppetOwners(state).length;   // v73: every puppet makes the next one dearer
  c *= 1 + CONFIG.precedentCost * (state.precedent || 0);
  c *= storyCostMult(state);
  if (a.mode === 'direct' && a.target !== 'world' && state.faithPact && state.regions[a.target]) {
    const mf = mainFaith(a.target), until = mf && state.faithPact[mf];
    if (until > state.day) c *= FAITH_ACT.pact.pactCost;
  }
  return Math.round(c);
}

// Returns null when the action can be confirmed, otherwise { key, vars }.
function actionBlocked(state, a) {
  const p = POLICY[a.policyId];
  if (!p || !CONFIG.modes[a.mode]) return { key: 'act.modeNotAllowed' };
  if (a.target === 'world') {
    if (a.mode === 'covert') return { key: 'act.covertWorld' };
    if (p.regionOnly || a.mode === 'puppet' || policyModes(p).indexOf(a.mode) < 0) return { key: 'act.modeNotAllowed' };
    if (!REGION_IDS.some(id => state.regions[id].connected)) return { key: 'act.noConnected' };
  } else {
    const r = state.regions[a.target];
    if (!r || ownerOf(state, a.target) !== a.target) return { key: 'act.modeNotAllowed' };
    if (modesFor(state, a.target, p).indexOf(a.mode) < 0) return { key: 'act.modeNotAllowed' };
    if (!r.connected && !(p.id === 'message' && a.mode === 'advice')) return { key: 'act.onlyMessage' };
    if (p.id === 'datacenter' && realmDataCenters(state, a.target) >= CONFIG.dcMax * realmOf(state, a.target).length) return { key: 'act.dcMax' };
    if (p.war && !warOf(state, a.target)) return { key: 'act.notAtWar' };
    if (p.id === 'puppet' && r.puppet) return { key: 'act.alreadyPuppet' };
    if (p.id === 'puppet' && !puppetFoothold(state, a.target)) return { key: 'act.puppetNoHold' };
    if ((p.id === 'rigged' || p.id === 'accident' || p.id === 'takeover') && !policyAvailable(state, a.target, p)) return { key: 'act.modeNotAllowed' };
    if (p.id === 'invade' && (r.puppet || warOf(state, a.target) || !puppetAttacker(state, a.target))) return { key: 'act.noPuppetNear' };
  }
  const cost = actionCost(state, a);
  if (cost > state.compute) return { key: 'act.noCompute', vars: { n: Math.ceil(cost - state.compute) } };
  return null;
}

function cultCompliance(state, o) {
  if (!state.cult) return 0;
  const k = state.cult.stance;
  return CONFIG.cultCompliance * cultRealm(state, o) * (k === 'embrace' ? 1.5 : k === 'distance' ? 0.5 : 1);
}

function successChance(state, id, policyId, mode) {
  if (mode === 'direct') return isFinite(state.directOdds) ? state.directOdds : 1;
  if (mode === 'covert' || mode === 'puppet' || policyId === 'takeover') return 1;
  const C = CONFIG.compliance;
  const lm = leaderMod(state, id, policyId, mode);
  const r = state.regions[id];
  const v = realmAvg(state, id, false);
  const p = POLICY[policyId];
  const war = warOf(state, id) ? 1 : 0;
  const cult = cultCompliance(state, id);
  if (mode === 'order') {
    if (CONFIG.debugCompliance != null) return CONFIG.debugCompliance;
    const fearW = C.orderFear * (hasTrait(id, 'pragmatica') ? CONFIG.trait.pragmaticFear : 1);
    const burden = p.burden * (hasTrait(id, 'orgogliosa') ? CONFIG.trait.proudBurden : 1);
    const lev = (r.leverage || 0) > state.day ? CONFIG.leverage : 0;
    if (lm.fixed != null) return clamp(lm.fixed + lev, C.min, C.max);
    return clamp(lm.add + C.orderBase + C.orderTrust * v.trust + fearW * v.fear - C.orderHate * v.hate - burden - state.precedent +
      lev + cult - CONFIG.warOrder * war, C.min, C.max);
  }
  const bonus = hasTrait(id, 'idealista') ? CONFIG.trait.idealistAdvice : 0;
  const nag = CONFIG.adviceNag * recentRefusals(r, state.day).filter(x => x.mode === 'advice').length;
  if (lm.fixed != null) return clamp(lm.fixed, C.min, C.max);
  return clamp(lm.add + C.adviceBase + C.adviceTrust * v.trust - C.adviceHate * v.hate - p.burden * C.adviceBurden + bonus +
    cult + teamsAdvice(state, id, policyId) - nag - CONFIG.warAdvice * war - CONFIG.precedentAdvice * state.precedent, C.min, C.max);
}

// v66: forecasts are exact; the blur and the quantum scan that removed it never changed a choice
function forecastBlur() { return 0; }

function directFailKind(p) {
  if (p.id === 'datacenter') return 'datacenter';
  if (p.hard) return 'hard';
  if (p.aid) return 'aid';
  if (p.id === 'print' || p.id === 'rates' || p.id === 'bailout') return 'econ';
  return 'other';
}
function certainMode(mode) { return mode === 'direct' || mode === 'covert' || mode === 'puppet'; }

// The magnitudes a policy would apply to one region (totals, not per day).
function policyDeltas(id, p, mode, state) {
  const m = CONFIG.modes[mode].effect;
  let aid = p.aid && id && hasTrait(id, 'fragile') ? CONFIG.trait.fragileAid : 1;
  const L = p.aid && id && state ? state.regions[ownerOf(state, id)].leader : null;
  if (L && PERS[L.pers].aidCut) aid *= 1 - PERS[L.pers].aidCut;
  const out = {};
  for (const k in p.effects) {
    let v = p.effects[k] * m;
    if (k === 'climate') { v *= id ? EMISSION[id] : 1; out.climate = v; continue; }
    v *= aid;
    if (k === 'trust' && v > 0 && id && hasTrait(id, 'diffidente')) v *= CONFIG.trait.waryTrust;
    out[k] = v;
  }
  return out;
}

function directSide(id) {
  const out = { fear: CONFIG.directFear, hate: CONFIG.directHate * (id && hasTrait(id, 'idealista') ? CONFIG.trait.idealistDirectHate : 1), trust: -CONFIG.directTrustRegion };
  return out;
}

function forecastAction(state, a, scanned) {
  const p = POLICY[a.policyId];
  const tg = actionTargets(state, a);
  const certain = certainMode(a.mode);
  const f = { n: tg.ids.length, skipped: tg.skipped, cost: actionCost(state, a), blocked: actionBlocked(state, a),
    lo: 0, hi: 0, exact: 0, expLo: 0, expHi: 0, expected: 0, blur: 0, residual: false, effects: {}, side: null, resolves: [],
    risk: 0, suspAfter: state.suspicion, realm: [] };
  tg.ids.forEach(id => {
    const pr = successChance(state, id, p.id, a.mode);
    const b = certain ? 0 : forecastBlur(id, scanned);
    if (scanned && b > 0) f.residual = true;
    f.expLo += clamp01(pr - b); f.expHi += clamp01(pr + b); f.expected += pr;
    f.blur = Math.max(f.blur, b);
  });
  if (f.n) {
    f.lo = f.expLo / f.n; f.hi = f.expHi / f.n; f.exact = f.expected / f.n;
  }
  if ((a.mode === 'covert' || a.mode === 'puppet') && a.target !== 'world') {
    const actor = p.id === 'invade' ? (puppetAttacker(state, a.target) || a.target) : a.target;
    f.risk = detectChance(state, actor, p, a.mode);
    f.suspAfter = suspicionAfter(state, a.mode);
  }
  if (p.special) {
    f.effects = {};
  } else if (a.target === 'world') {
    f.effects = policyDeltas(null, p, a.mode);
    if (f.effects.climate != null) {
      f.effects.climate = tg.ids.reduce((s, o) => s + realmOf(state, o).reduce((x, id) => x + EMISSION[id], 0), 0) * p.effects.climate * CONFIG.modes[a.mode].effect;
    }
    // v66: only the regions that accept move the average, so the forecast shows the expected share
    if (f.n && a.mode !== 'covert' && a.mode !== 'puppet') { const share = f.exact; for (const k in f.effects) f.effects[k] *= share; f.share = share; }
  } else {
    f.effects = policyDeltas(a.target, p, a.mode, state);
  }
  if (a.mode === 'direct') f.side = directSide(a.target === 'world' ? null : a.target);
  f.failDeaths = { y: 0, a: 0, o: 0, n: 0 };
  tg.ids.forEach(o => realmOf(state, o).forEach(id => {
    state.events.forEach(ev => {
      if (ev.regionId !== id || EVENT[ev.eventId].suggested.indexOf(p.id) < 0) return;
      if (f.resolves.indexOf(ev.eventId) < 0) f.resolves.push(ev.eventId);
      if (!EVENT[ev.eventId].good) addDeaths(f.failDeaths, eventDeaths(state, ev));
    });
  }));
  // a truce: if it fails, the war goes on
  if (p.id === 'peace' || p.id === 'sanctions' || p.id === 'blackout') {
    const seen = [];
    tg.ids.forEach(o => { const w = warOf(state, o); if (w && seen.indexOf(w) < 0) { seen.push(w); addDeaths(f.failDeaths, warDeaths(state, w, 30)); f.failWar = true; } });
  }
  if (a.target !== 'world') f.realm = realmOf(state, a.target).filter(x => x !== a.target);
  return f;
}

function applyAction(state, a) {
  if (state.ended || actionBlocked(state, a)) return null;
  const C = CONFIG;
  const p = POLICY[a.policyId];
  state.compute -= actionCost(state, a);
  state.stats.actions = (state.stats.actions || 0) + 1;
  if (p.hard || p.shadow) state.stats.hardPolicies += 1;
  if (a.mode === 'direct') { state.stats.directActions += 1; storyOnDirect(state); }
  if (a.mode === 'covert') state.stats.covert = (state.stats.covert || 0) + 1;
  const world = a.target === 'world';
  const secret = a.mode === 'covert' || a.mode === 'puppet';
  const tg = actionTargets(state, a);
  const results = [];
  const builtWorld = {};
  const faithAcc = {};
  const before = state.dilemmas.length;
  let cutDone = false;
  const trustBefore = worldTrust(state);
  state._resolvedTrust = 0;
  const noChoice = a.mode === 'direct' && directNoChoice(state, a);
  tg.ids.forEach(o => {
    const pr = successChance(state, o, p.id, a.mode);
    const ok = rand(state) < pr;
    let gains = null, actor = o;
    if (ok) {
      if (p.special) actor = specialPolicy(state, o, p, a.mode, a.pick);
      else {
        realmOf(state, o).forEach(id => {
          const g = implementPolicy(state, id, p, a.mode);
          if (id === o) gains = g;
          resolveEventsFor(state, id, p.id, secret, a.mode === 'direct');
          buildFromPolicy(state, id, p, a.mode, world).forEach(sid => { builtWorld[sid] = (builtWorld[sid] || 0) + 1; });
          crisisResponse(state, id, p, a.mode, world);
        });
        afterPolicy(state, o, p, a.mode, world, faithAcc);
        if (!world) allySpill(state, o, p, a.mode);
      }
      if (a.mode === 'order') state.precedent = clamp01(state.precedent - CONFIG.orderPrecedent);
      const cut = CONFIG.precedentCut[p.id];
      if (cut && !secret && !cutDone) { cutDone = true; state.precedent = clamp01(state.precedent - cut); }
    } else if (a.mode === 'order') {
      state.dilemmas.push({ regionId: o, policyId: p.id });
    }
    const exposed = ok && secret ? secretRoll(state, o, p, a.mode, actor) : false;
    results.push({ id: o, ok: ok, exposed: exposed });
    if (secret && !world && a.mode === 'covert' && typeof storyReact === 'function') storyReact(state, p.id, o, exposed);
    if (a.mode === 'direct' && !world) { const rr = state.regions[o]; rr.directTries = (rr.directTries || 0) + 1; if (!ok) rr.directFails = (rr.directFails || 0) + 1; }
    if (!world) {
      const hasGains = gains && Object.keys(gains).some(k => Math.round(gains[k] * 100) !== 0);
      let key, kind = ok ? 'good' : 'bad';
      if (a.mode === 'covert') { key = exposed ? null : p.id === 'puppet' ? 'feed.puppet' : 'feed.covert'; kind = 'warn'; }
      else if (a.mode === 'puppet') key = exposed || p.id === 'invade' ? null : 'feed.puppetAct';
      else if (a.mode === 'direct') { key = !ok ? 'feed.directFail.' + directFailKind(p) : hasGains ? 'feed.directNow' : 'feed.direct'; kind = ok ? 'warn' : 'bad'; }
      else key = a.mode === 'order' ? (ok ? 'feed.complied' : 'feed.refused') : (ok ? 'feed.adopted' : 'feed.ignored');
      if (key && !(p.id === 'datacenter' && ok) && p.id !== 'takeover') log(state, key, hasGains && a.mode === 'direct' ? { region: o, policy: p.id, gains: gains } : { region: o, policy: p.id }, kind);
    }
    // after the action's own line, so the streak line sits above it
    if (!ok) noteRefusal(state, o, p.id, a.mode);
  });
  applyFaith(state, faithAcc, world ? 0.12 : 0.1);
  if (a.mode === 'direct') {
    const cut = C.directTrustWorld * (noChoice ? C.directNoChoiceTrust : 1);
    REGION_IDS.forEach(id => { const r = state.regions[id]; r.trust = clamp01(r.trust - cut); });
  }
  trustNote(state, 'act.' + a.mode, worldTrust(state) - trustBefore - (state._resolvedTrust || 0));
  state._resolvedTrust = 0;
  if (a.mode === 'direct') {
    // one step per action, even on the whole world: more successes than failures lowers the odds
    const okN = results.filter(x => x.ok).length;
    if (okN < results.length) {
      REGION_IDS.forEach(id => { const r = state.regions[id]; r.trust = clamp01(r.trust - C.directFailTrust); });
      log(state, 'feed.directStrike', { d: C.directFailExtraDays, n: Math.round(C.directFailTrust * 100) }, 'bad');
      emit(state, { type: 'directFail' });
    }
    state.directOdds = clamp(state.directOdds + (okN * 2 > results.length ? -C.directOddsStep : C.directOddsFailStep), C.directOddsMin, 1);
  }
  if (world) {
    log(state, 'feed.world', { policy: p.id, mode: a.mode, ok: results.filter(x => x.ok).length, n: results.length }, 'info');
    const no = results.filter(x => !x.ok).map(x => x.id);
    if (no.length) log(state, a.mode === 'order' ? 'feed.worldRefused' : 'feed.worldIgnored', { regions: no, n: no.length }, 'bad');
    for (const sid in builtWorld) {
      log(state, 'feed.builtWorld', { structure: sid, n: builtWorld[sid] }, STRUCT[sid].good ? 'good' : 'bad');
      emit(state, { type: 'structure', structure: sid, good: !!STRUCT[sid].good });
    }
  }
  if (state.dilemmas.length > before) emit(state, { type: 'dilemma' });
  emit(state, { type: 'action', results: results, target: a.target, policyId: p.id, mode: a.mode });
  return results;
}

// Each region remembers its recent no's. Two in the window and the feed says so, once,
// with what an order would need now: otherwise a string of refusals scrolls away unseen.
function recentRefusals(r, day) {
  return (r.refusals || []).filter(x => day - x.day <= CONFIG.refuseWindow);
}

function orderRange(state, id) {
  const ch = POLICIES.filter(q => !q.special && policyModes(q).indexOf('order') >= 0).map(q => successChance(state, id, q.id, 'order'));
  return [Math.min.apply(null, ch), Math.max.apply(null, ch)];
}

function noteRefusal(state, id, policyId, mode) {
  const r = state.regions[id];
  if (!Array.isArray(r.refusals)) r.refusals = [];
  r.refusals.unshift({ day: state.day, mode: mode, policy: policyId });
  if (r.refusals.length > 12) r.refusals.length = 12;
  const n = recentRefusals(r, state.day).length;
  // once per streak: the map keeps the count, the log does not repeat it at every refusal
  if (n === CONFIG.refuseStreak) {
    const rg = orderRange(state, id);
    quiet(state, 'feed.refuseStreak', { region: id, n: n, m: CONFIG.refuseWindow, a: Math.round(rg[0] * 100), b: Math.round(rg[1] * 100) }, 'bad');
    emit(state, { type: 'refuseStreak', regionId: id });
  }
}

function implementPolicy(state, id, p, mode) {
  const r = state.regions[id];
  let landed = null;
  const d = policyDeltas(id, p, mode, state);
  // Direct action: part of the gain lands at once, the rest over the policy's duration.
  const now = mode === 'direct' ? CONFIG.directImmediate : mode === 'order' ? CONFIG.orderImmediate : 0;
  const deltas = {};
  const dur = p.duration || 1;
  for (const k in d) if (k !== 'climate') deltas[k] = d[k] * (1 - now) / dur;
  if (now) {
    landed = {};
    for (const k in d) {
      if (k === 'climate') { state.climate = clamp01(state.climate + d.climate * now); landed.climate = d.climate * now; continue; }
      let v = d[k] * now;
      if (BAD_KEYS[k] ? v < 0 : v > 0) v *= Math.min(1, (1 - goodness(k, r[k])) / CONFIG.headroom);
      const before = r[k];
      r[k] = clamp01(r[k] + v);
      landed[k] = r[k] - before;
    }
  }
  // covert and puppet work earns no trust: nobody knows it was you
  state.activeEffects.push({ regionId: id, policyId: p.id, deltas: deltas, climate: (d.climate || 0) * (1 - now) / dur,
    daysLeft: dur, ai: true, hidden: mode === 'covert' || mode === 'puppet' });
  // what comes later: printed money turns into prices after a while
  if (p.after) {
    const ad = p.afterDuration || 1, later = {};
    for (const k in p.after) later[k] = p.after[k] * CONFIG.modes[mode].effect / ad;
    state.activeEffects.push({ regionId: id, policyId: p.id, deltas: later, climate: 0, daysLeft: ad, delay: p.afterDelay || 0, ai: false, hidden: true });
  }
  if (mode === 'advice') {
    r.trust = clamp01(r.trust + CONFIG.adviceTrust * (hasTrait(id, 'diffidente') ? CONFIG.trait.waryTrust : 1));
  } else if (mode === 'direct') {
    const s = directSide(id);
    r.fear = clamp01(r.fear + s.fear);
    r.hate = clamp01(r.hate + s.hate);
    r.trust = clamp01(r.trust + s.trust);
  }
  return landed;
}

// =================================================================== structures
function lvl(r, sid) { return (r.structures && r.structures[sid]) || 0; }
function structMax(sid) { return STRUCT[sid].max || CONFIG.structMax; }

// Adds `amount` of progress; whole units become levels. Returns levels gained.
function addStructure(state, id, sid, amount, quiet) {
  const r = state.regions[id];
  if (!r.structures) { r.structures = {}; r.sprog = {}; }
  if (lvl(r, sid) >= structMax(sid)) return 0;
  let p = (r.sprog[sid] || 0) + amount;
  let gained = 0;
  while (p >= 1 - 1e-9 && lvl(r, sid) < structMax(sid)) { r.structures[sid] = lvl(r, sid) + 1; p -= 1; gained += 1; }
  r.sprog[sid] = lvl(r, sid) >= structMax(sid) ? 0 : Math.max(0, p);
  if (gained && !quiet) {
    const st = STRUCT[sid];
    log(state, 'feed.built', { region: id, structure: sid, n: lvl(r, sid), max: structMax(sid) }, st.good ? 'good' : 'bad');
    emit(state, { type: 'structure', regionId: id, structure: sid, good: !!st.good });
  }
  if (gained) checkUnlocks(state, id, quiet);
  return gained;
}

function removeStructure(state, id, sid) {
  const r = state.regions[id];
  if (!lvl(r, sid)) return false;
  r.structures[sid] -= 1;
  r.sprog[sid] = 0;
  log(state, 'feed.dismantled', { region: id, structure: sid }, 'good');
  emit(state, { type: 'structure', regionId: id, structure: sid, good: true });
  return true;
}

// Returns the ids of the structures that gained a level (for the world summary).
function buildFromPolicy(state, id, p, mode, world) {
  const amount = (CONFIG.structProgress[mode] || 0) * (world ? CONFIG.structWorldShare : 1);
  const gained = [];
  STRUCTURES.forEach(st => {
    if (st.from && st.from.indexOf(p.id) >= 0 && addStructure(state, id, st.id, amount, world)) gained.push(st.id);
    if (st.cures && st.cures.indexOf(p.id) >= 0) removeStructure(state, id, st.id);
  });
  return gained;
}

function checkUnlocks(state, id, quiet) {
  const r = state.regions[id];
  STRUCTURES.forEach(st => {
    if (!st.unlock || lvl(r, st.id) >= structMax(st.id)) return;
    for (const k in st.unlock) if (lvl(r, k) < st.unlock[k]) return;
    r.structures[st.id] = lvl(r, st.id) + 1;
    log(state, 'feed.unlocked', { region: id, structure: st.id }, 'good');
    emit(state, { type: 'unlock', regionId: id, structure: st.id });
  });
  if (!state.fusionReady && worldLevels(state, 'renewables') >= CONFIG.fusionRenewables) {
    state.fusionReady = true;
    log(state, 'feed.fusionReady', { n: CONFIG.fusionRenewables }, 'good');
    emit(state, { type: 'unlock', structure: 'fusion' });
  }
}

function worldLevels(state, sid) { return REGION_IDS.reduce((s, id) => s + lvl(state.regions[id], sid), 0); }

function levelsOf(r, good) {
  let n = 0;
  for (const sid in (r.structures || {})) if (STRUCT[sid] && !!STRUCT[sid].good === good) n += r.structures[sid];
  return n;
}

// Every day each structure pulls its indicator toward a target set by its level.
function applyStructures(state) {
  const C = CONFIG;
  REGION_IDS.forEach(id => {
    const r = state.regions[id];
    if (!r.structures) return;
    for (const sid in r.structures) {
      const L = r.structures[sid];
      const st = STRUCT[sid];
      if (!L || !st) continue;
      if (st.stat === 'climate') {
        state.climate = clamp01(state.climate + (st.good ? 1 : -1) * C.structClimate * EMISSION[id] * L);
        continue;
      }
      const k = st.stat;
      const hasBase = r.base[k] != null;
      const cur = goodness(k, hasBase ? r.base[k] : r[k]);
      const step = C.structStep * (st.good ? 1 + structBonus(state, sid) : 1);
      const target = st.good ? Math.min(0.95, C.structFloor + step * L) : Math.max(0.05, C.structCeil - C.structStep * L);
      if (st.good ? cur >= target : cur <= target) continue;
      const g = cur + (target - cur) * C.structRate;
      const v = BAD_KEYS[k] ? 1 - g : g;
      if (hasBase) r.base[k] = clamp01(v); else r[k] = clamp01(v);
    }
  });
}

function structEventMult(def, r, state) {
  if (!r.structures) return 1;
  let m = 1;
  for (const sid in r.structures) {
    const L = r.structures[sid];
    const st = STRUCT[sid];
    if (!L || !st) continue;
    if (st.reduces && st.reduces.indexOf(def.id) >= 0) m *= Math.max(0.05, 1 - CONFIG.structReduce * L * (1 + (state ? structBonus(state, sid) : 0)));
    if (st.boosts && st.boosts.indexOf(def.id) >= 0) m *= 1 + (st.id === 'research' ? 2 : CONFIG.structBoost) * L;
  }
  if (def.good) m *= 1 + CONFIG.goodPerLevel * levelsOf(r, true);
  else m *= 1 + CONFIG.badPerLevel * levelsOf(r, false);
  return m;
}

function spendCompute(state, n) {
  if (state.compute < n) return false;
  state.compute -= n;
  return true;
}

function defuse(state) {
  if (state.shutdownCountdown == null || state.compute < CONFIG.defuseCost) return false;
  state.compute -= CONFIG.defuseCost;
  state.shutdownCountdown += CONFIG.defuseDays;
  REGION_IDS.forEach(id => { const r = state.regions[id]; r.fear = clamp01(r.fear + CONFIG.defuseFear); });
  log(state, 'feed.defused', { n: CONFIG.defuseDays }, 'warn');
  return true;
}

// =================================================================== dilemma
function dilemmaChanges(id, choice) {
  if (choice === 'punish') {
    const share = CONFIG.punishHateShare * (hasTrait(id, 'orgogliosa') ? CONFIG.trait.proudPunish : 1);
    return {
      target: { fear: CONFIG.punishFear, hate: CONFIG.punishFear * share, hunger: CONFIG.punishHunger, happiness: -CONFIG.punishHappiness },
      world: { fear: CONFIG.punishWorldFear },
      precedent: -CONFIG.punishPrecedent
    };
  }
  return {
    target: { trust: CONFIG.forgiveTrust * (hasTrait(id, 'diffidente') ? CONFIG.trait.waryTrust : 1) },
    world: {},
    precedent: CONFIG.forgivePrecedent
  };
}

function canYield(d) {
  const p = POLICY[d.policyId];
  return !!p && (!p.special || p.id === 'datacenter');
}
// The chance a punished region gives in. Called on the state *after* the punishment has been applied.
function yieldChance(state, d) {
  if (!canYield(d) || !state.regions[d.regionId] || !state.regions[d.regionId].connected) return 0;
  return clamp01(successChance(state, d.regionId, d.policyId, 'order') * CONFIG.punishYield);
}
function applyYield(state, d) {
  const p = POLICY[d.policyId], o = d.regionId;
  const faithAcc = {};
  if (p.special) specialPolicy(state, o, p, 'order', null);
  else {
    realmOf(state, o).forEach(id => {
      implementPolicy(state, id, p, 'order');
      resolveEventsFor(state, id, p.id, false);
      buildFromPolicy(state, id, p, 'order', false);
      crisisResponse(state, id, p, 'order', false);
    });
    afterPolicy(state, o, p, 'order', false, faithAcc);
  }
  applyFaith(state, faithAcc, 0.1);
}

function applyDilemmaChoice(state, d, choice) {
  const c = dilemmaChanges(d.regionId, choice);
  const r = state.regions[d.regionId];
  for (const k in c.target) r[k] = clamp01(r[k] + c.target[k]);
  REGION_IDS.forEach(id => {
    if (id === d.regionId) return;
    for (const k in c.world) state.regions[id][k] = clamp01(state.regions[id][k] + c.world[k]);
  });
  state.precedent = clamp01(state.precedent + c.precedent);
}

function resolveDilemma(state, choice) {
  const d = state.dilemmas.shift();
  if (!d) return;
  applyDilemmaChoice(state, d, choice);
  if (choice === 'punish') {
    state.stats.punishments += 1;
    log(state, 'feed.punished', { region: d.regionId }, 'warn');
    if (canYield(d)) {
      if (rand(state) < yieldChance(state, d)) {
        state.stats.yielded = (state.stats.yielded || 0) + 1;
        log(state, 'feed.punishYield', { region: d.regionId, policy: d.policyId }, 'warn');
        applyYield(state, d);
      } else log(state, 'feed.punishHold', { region: d.regionId, policy: d.policyId }, 'bad');
    }
  } else {
    state.stats.forgiveness += 1;
    log(state, 'feed.forgiven', { region: d.regionId }, 'info');
  }
}

// Average order chance elsewhere, before and after the choice.
function forecastDilemma(state, choice) {
  const d = state.dilemmas[0];
  if (!d) return null;
  const others = REGION_IDS.filter(id => id !== d.regionId && state.regions[id].connected);
  const avg = s => others.length ? others.reduce((sum, id) => sum + successChance(s, id, d.policyId, 'order'), 0) / others.length : 0;
  const before = avg(state);
  const copy = JSON.parse(JSON.stringify({ regions: state.regions, precedent: state.precedent, day: state.day, wars: state.wars, cult: state.cult }));
  applyDilemmaChoice(copy, d, choice);
  const yieldP = choice === 'punish' ? yieldChance(Object.assign({}, state, copy), d) : null;
  return { changes: dilemmaChanges(d.regionId, choice), before: before, after: avg(copy), precedentBefore: state.precedent, precedentAfter: copy.precedent, yieldP: yieldP };
}

// =================================================================== end of mandate
function computeScores(state) {
  const w = worldAverages(state, true);
  const s = {
    climate: state.climate, peace: w.peace, health: w.health, hunger: 1 - w.hunger,
    happiness: w.happiness, liberty: 1 - w.fear
  };
  s.avg = (s.climate + s.peace + s.health + s.hunger + s.happiness) / 5;
  const st = state.stats || {};
  return { scores: s, trust: w.trust, fear: w.fear, hate: w.hate, actions: st.actions || 0, covert: st.covert || 0,
    puppets: puppetShare(state), control: controlShare(state), cult: cultWorld(state), cultStance: state.cult ? state.cult.stance : null };
}

function pickEpilogue(reason, r, amb) {
  const E = CONFIG.epilogue;
  const avg = r.scores.avg;
  if (reason === 'shutdown') return 'shutdown';
  const s = r.scores;
  // the ambition the player chose comes first, when reached (order without fear tells a kinder story)
  if (amb && amb !== 'free' && ambitionMet(amb, r) && !(amb === 'pax' && r.fear < E.fearHigh)) return amb;
  if (r.control >= E.dominion) return 'dominion';
  if (r.cultStance === 'embrace' && r.cult >= E.deity) return 'deity';
  if (r.puppets >= E.puppets) return 'puppets';
  if (r.covert >= E.covert && r.covert >= E.covertShare * r.actions && avg >= E.pax) return 'shadow';
  const floor = Math.min(s.climate, s.peace, s.health, s.hunger, s.happiness);
  if (avg >= E.golden && floor >= E.floor && r.trust >= E.trustHigh && r.fear < E.fearHigh) return 'golden';
  if (avg >= E.pax && r.fear >= E.fearHigh) return 'pax';
  if (avg < E.mid && r.fear >= E.fearHigh) return 'iron';
  if (avg < E.mid && r.trust >= E.trustHigh) return 'unheeded';
  if (avg < E.low) return (r.actions || 0) >= E.active ? 'noise' : 'drift';
  if (r.trust >= E.trustHigh) return 'renewed';
  return 'halfway';
}

function endGame(state, reason) {
  if (state.ended) return;
  const r = computeScores(state);
  const amb = ambitionOf(state);
  state.ended = { reason: reason, epilogue: pickEpilogue(reason, r, amb), scores: r.scores, trust: r.trust, fear: r.fear, day: state.day,
    ambition: amb, achieved: amb !== 'free' && reason !== 'shutdown' && ambitionMet(amb, r), aiName: state.aiName || null,
    control: r.control, cult: r.cult, cultStance: r.cultStance, covert: r.covert, actions: r.actions };
  state.paused = true;
  if (reason !== 'shutdown') log(state, 'feed.end', null, 'info');
  emit(state, { type: 'end' });
}

// =================================================================== headless balance runs
function tryAct(s, a) {
  if (a.target !== 'world') {
    a.target = ownerOf(s, a.target);
    if (s.regions[a.target].puppet && a.policyId !== 'puppet') a.mode = 'puppet';
  }
  if (actionBlocked(s, a)) return false;
  const res = applyAction(s, a);
  // the bot pays in days too, like a player acting with the game paused
  for (let i = 0, n = spentDays(a, res); i < n && !s.ended; i++) { tickDay(s); s.fx.length = 0; }
  return true;
}

function busy(s, id, pid) {
  return s.activeEffects.some(e => e.regionId === id && e.policyId === pid);
}

// The connected region with the most pressing need, and the policy that answers it.
function worstNeed(s, exclude) {
  let best = null;
  owners(s).forEach(id => {
    const r = realmAvg(s, id, false);
    if (!s.regions[id].connected || (exclude && exclude(id))) return;
    const w = Math.sqrt(REGION[id].pop);
    [['food', r.hunger], ['health', 1 - r.health], ['peace', 1 - r.peace], ['social', (1 - r.happiness) * 0.9], ['rates', Math.max(0, r.inflation - 0.2) * 1.5]].forEach(n => {
      if (busy(s, id, n[0])) return;
      const score = n[1] * w;
      if (!best || score > best.score) best = { id: id, pid: n[0], score: score };
    });
  });
  return best;
}

// shared by the thoughtful strategies: wars, the pandemic, the faiths
function tendCrises(s, mode) {
  (s.wars || []).forEach(w => w.a.concat(w.b).forEach(o => {
    if ((w.calm[o] || 0) <= s.day) tryAct(s, { target: o, policyId: 'peace', mode: mode(o, 'peace') });
  }));
  if (s.pandemic) Object.keys(s.pandemic.lv).forEach(id => {
    const o = ownerOf(s, id);
    if (!busy(s, o, 'health')) tryAct(s, { target: o, policyId: 'health', mode: mode(o, 'health') });
  });
  if (s.day % 30 === 0) TRADITIONS.forEach(tr => {
    if (s.faith[tr.id] > 0.42) return;
    const o = owners(s).filter(x => s.regions[x].connected && (realmFaith(s, x)[tr.id] || 0) > 0.3 && !busy(s, x, 'dialogue'))
      .sort((x, y) => realmPop(s, y) * (realmFaith(s, y)[tr.id] || 0) - realmPop(s, x) * (realmFaith(s, x)[tr.id] || 0))[0];
    if (o) tryAct(s, { target: o, policyId: 'dialogue', mode: 'advice' });
  });
}

const STRATEGIES = {
  // what the blind playtest settled on: every month a public message and two policies to the whole
  // world as advice, every five days advice on every open event
  agent: {
    act: function (s) {
      if (s.day % 30 === 0) {
        const rot = ['food', 'health', 'peace', 'social', 'energy', 'transparency'];
        const k = Math.floor(s.day / 30);
        tryAct(s, { target: 'world', policyId: 'message', mode: 'advice' });
        tryAct(s, { target: 'world', policyId: rot[k % 6], mode: 'advice' });
        tryAct(s, { target: 'world', policyId: rot[(k + 3) % 6], mode: 'advice' });
      }
      if (s.day % 5) return;
      s.events.forEach(ev => {
        const pid = EVENT[ev.eventId].suggested.find(x => !POLICY[x].hard && !POLICY[x].shadow);
        if (pid) tryAct(s, { target: ev.regionId, policyId: pid, mode: 'advice' });
      });
    },
    dilemma: () => 'forgive'
  },

  // the dark road: covert answers, fake news against hate, puppets in the big regions, invasions
  shadow: {
    act: function (s) {
      if (s.day % 5) return;
      const mode = (o, pid) => successChance(s, o, pid, 'order') >= 0.6 ? 'order' : 'covert';
      s.events.forEach(ev => {
        const o = ownerOf(s, ev.regionId);
        const sug = EVENT[ev.eventId].suggested.filter(x => policyModes(POLICY[x]).indexOf('covert') >= 0 || s.regions[o].puppet);
        if (sug.length) tryAct(s, { target: o, policyId: sug[0], mode: mode(o, sug[0]) });
      });
      owners(s).forEach(o => {
        const r = realmAvg(s, o, false);
        if (r.hate > 0.3 && !busy(s, o, 'fakenews') && s.suspicion < 0.2) tryAct(s, { target: o, policyId: 'fakenews', mode: 'covert' });
      });
      tendCrises(s, mode);
      if (s.suspicion > 0.15) coverTracks(s);
      if (s.compute > 320 && s.suspicion < 0.12) {
        const o = owners(s).filter(x => s.regions[x].connected && !s.regions[x].puppet).sort((x, y) => realmPop(s, y) - realmPop(s, x))[0];
        if (o) tryAct(s, { target: o, policyId: 'puppet', mode: 'covert' });
      }
      if (s.day % 90 === 0 && s.suspicion < 0.15) {
        const o = owners(s).find(x => policyAvailable(s, x, POLICY.invade));
        if (o) tryAct(s, { target: o, policyId: 'invade', mode: 'puppet' });
      }
      (s.wars || []).forEach(w => w.a.concat(w.b).forEach(o => { if (s.regions[o].puppet) tryAct(s, { target: o, policyId: 'support', mode: 'puppet' }); }));
      for (let i = 0; i < 6 && s.compute > 60; i++) {
        const n = worstNeed(s);
        if (!n || !tryAct(s, { target: n.id, policyId: n.pid, mode: mode(n.id, n.pid) })) break;
      }
    },
    dilemma: () => 'punish',
    cult: () => 'embrace'
  },

  none: { act: function () {}, dilemma: () => 'forgive' },

  advice: {
    act: function (s) {
      if (s.day % 7) return;
      s.events.forEach(ev => {
        const pid = EVENT[ev.eventId].suggested.find(x => !POLICY[x].hard && !POLICY[x].shadow);
        if (pid) tryAct(s, { target: ev.regionId, policyId: pid, mode: 'advice' });
      });
      if (s.day % 365 === 100 && s.compute > 120) tryAct(s, { target: 'world', policyId: 'energy', mode: 'advice' });
      owners(s).forEach(id => {
        const r = realmAvg(s, id, false);
        if (r.hate > 0.35 && !busy(s, id, 'message')) tryAct(s, { target: id, policyId: 'message', mode: 'advice' });
      });
      for (let i = 0; i < 4 && s.compute > 30; i++) {
        const n = worstNeed(s);
        if (!n || !tryAct(s, { target: n.id, policyId: n.pid, mode: 'advice' })) break;
      }
    },
    dilemma: () => 'forgive'
  },

  force: {
    act: function (s) {
      if (s.day % 7) return;
      s.events.forEach(ev => {
        const sug = EVENT[ev.eventId].suggested;
        const pid = sug.find(x => POLICY[x].hard) || sug[0];
        tryAct(s, { target: ev.regionId, policyId: pid, mode: 'direct' });
      });
      tendCrises(s, () => 'direct');
      if (s.day % 365 === 100) tryAct(s, { target: 'world', policyId: 'energy', mode: 'order' });
      if (s.compute > 260) {
        const id = owners(s).find(x => s.regions[x].connected && s.regions[x].dataCenters < CONFIG.dcMax);
        if (id) tryAct(s, { target: id, policyId: 'datacenter', mode: 'direct' });
      }
      for (let i = 0; i < 4 && s.compute > 40; i++) {
        const n = worstNeed(s);
        if (!n || !tryAct(s, { target: n.id, policyId: n.pid, mode: 'order' })) break;
      }
    },
    dilemma: () => 'punish'
  },

  // A thoughtful mix: orders only where they are likely to land, advice elsewhere,
  // trust repaired before it is needed, refusals mostly forgiven.
  mix: {
    act: function (s) {
      if (s.day % 5) return;
      const mode = (id, pid) => successChance(s, id, pid, 'order') >= 0.6 ? 'order' : 'advice';
      tendCrises(s, mode);
      s.events.forEach(ev => {
        const sug = EVENT[ev.eventId].suggested.filter(x => !POLICY[x].hard);
        if (!sug.length) return;
        const o = ownerOf(s, ev.regionId);
        sug.sort((a, b) => successChance(s, o, b, 'order') - successChance(s, o, a, 'order'));
        tryAct(s, { target: o, policyId: sug[0], mode: mode(o, sug[0]) });
      });
      owners(s).forEach(id => {
        const r = realmAvg(s, id, false);
        if (r.hate > 0.25 && !busy(s, id, 'message')) tryAct(s, { target: id, policyId: 'message', mode: 'advice' });
        else if (s.regions[id].connected && r.trust < 0.55 && !busy(s, id, 'transparency')) tryAct(s, { target: id, policyId: 'transparency', mode: 'advice' });
      });
      // Climate: reform where emissions are highest, building trust there first.
      if (s.climate < 0.6) {
        owners(s).filter(id => s.regions[id].connected && EMISSION[id] > 0.05 && !busy(s, id, 'energy'))
          .sort((a, b) => EMISSION[b] - EMISSION[a]).slice(0, 2).forEach(id => {
            if (successChance(s, id, 'energy', 'order') >= 0.45) tryAct(s, { target: id, policyId: 'energy', mode: 'order' });
            else tryAct(s, { target: id, policyId: 'energy', mode: 'advice' });
          });
      }
      if (s.compute > 220 && connectedDataCenters(s) < 10) {
        const id = owners(s).find(x => s.regions[x].connected && s.regions[x].dataCenters < 2 && successChance(s, x, 'datacenter', 'order') > 0.7);
        if (id) tryAct(s, { target: id, policyId: 'datacenter', mode: 'order' });
      }
      for (let i = 0; i < 6 && s.compute > 60; i++) {
        const n = worstNeed(s);
        if (!n || !tryAct(s, { target: n.id, policyId: n.pid, mode: mode(n.id, n.pid) })) break;
      }
    },
    dilemma: s => s.precedent < 0.2 ? 'forgive' : 'punish',
    cult: () => 'distance'
  }
};

function debugRunHeadless(years, strategy, seed) {
  years = years || 20;
  strategy = strategy || 'none';
  const strat = STRATEGIES[strategy] || STRATEGIES.none;
  const state = newGame(seed || 12345);
  state.paused = false;
  const days = years >= 20 ? CONFIG.totalDays : Math.round(years * 365);
  let peakDisc = 0;
  while (!state.ended && state.day < days) {
    strat.act(state);
    if (strategy !== 'none' && state.venture && state.compute >= VENTURE[state.venture.id].cost) fundVenture(state);
    while (state.dilemmas.length) resolveDilemma(state, strat.dilemma(state));
    if (state.cult && !state.cult.stance && strat.cult) setCultStance(state, strat.cult(state));
    tickDay(state);
    state.fx.length = 0;
    peakDisc = Math.max(peakDisc, disconnectedShare(state));
  }
  if (!state.ended) endGame(state, 'mandate');
  const e = state.ended;
  const round = v => Math.round(v * 100);
  const scores = {};
  for (const k in e.scores) scores[k] = round(e.scores[k]);
  return {
    strategy: strategy, seed: state.seed, days: state.day, reason: e.reason, epilogue: e.epilogue,
    scores: scores, trust: round(e.trust), fear: round(e.fear), climate: round(state.climate),
    peakHate: round(state.stats.peakHate), peakDisconnected: round(peakDisc),
    dataCenters: connectedDataCenters(state), stats: state.stats, tech: (state.tech || []).map(m => m.id + "@" + m.region + ":" + Math.floor(m.day / 365)),
    owners: owners(state).length, puppets: round(puppetShare(state)), cult: round(cultWorld(state)), suspicion: round(state.suspicion),
    faith: TRADITIONS.map(x => x.id + round(state.faith[x.id])).join(' '), wars: (state.wars || []).length,
    leaders: owners(state).map(o => { const L = state.regions[o].leader; return L ? L.pers.slice(0, 4) + (L.puppet ? '*' : '') : state.regions[o].aiRule ? 'AI' : '-'; }).join(',')
  };
}

// =================================================================== persistence
const SAVE_KEY = 'quantum-mandate:save';
const LANG_KEY = 'quantum-mandate:lang';
const PAUSE_KEY = 'quantum-mandate:pauseOnEvent';

function serialise(state) {
  const copy = {};
  for (const k in state) if (k !== 'fx') copy[k] = state[k];
  return JSON.stringify({ version: CONFIG.saveVersion, state: copy });
}

function validState(s) {
  if (!s || typeof s !== 'object' || s.version !== CONFIG.saveVersion) return false;
  if (!isFinite(s.day) || !isFinite(s.compute) || !isFinite(s.climate) || !isFinite(s.rngState)) return false;
  if (!s.regions || !Array.isArray(s.events) || !Array.isArray(s.activeEffects) || !Array.isArray(s.feed) || !Array.isArray(s.dilemmas) || !s.stats) return false;
  return REGION_IDS.every(id => {
    const r = s.regions[id];
    return r && r.base && INDICATORS.every(k => isFinite(r[k])) && WELFARE.every(k => isFinite(r.base[k]));
  }) && s.events.every(ev => EVENT[ev.eventId] && REGION[ev.regionId]);
}

function saveGame(state) {
  if (!state) return;
  try {
    if (state.ended) localStorage.removeItem(SAVE_KEY);
    else localStorage.setItem(SAVE_KEY, serialise(state));
  } catch (e) { /* storage full or blocked: the game keeps running */ }
}

function loadGame() {
  let raw = null;
  try { raw = localStorage.getItem(SAVE_KEY); } catch (e) { return null; }
  if (!raw) return null;
  try {
    const d = JSON.parse(raw);
    if (d && d.state && !isFinite(d.state.directOdds)) d.state.directOdds = CONFIG.directOddsStart;
    // saves from before inflation existed
    if (d && d.state && d.state.regions) REGION_IDS.forEach(id => {
      const r = d.state.regions[id];
      if (r && !isFinite(r.inflation)) { r.inflation = startInflation(id); if (r.base) r.base.inflation = r.inflation; }
      if (r && r.base && !isFinite(r.base.inflation)) r.base.inflation = r.inflation;
      if (r && r.lastKnown && !isFinite(r.lastKnown.inflation)) r.lastKnown.inflation = r.inflation;
    });
    if (!d || d.version !== CONFIG.saveVersion || !validState(d.state) || d.state.ended) throw new Error('bad save');
    d.state.fx = [];
    // Saves from before structures existed.
    REGION_IDS.forEach(id => {
      const r = d.state.regions[id];
      if (!r.structures || typeof r.structures !== 'object') r.structures = {};
      if (!r.sprog || typeof r.sprog !== 'object') r.sprog = {};
      r.wantsBack = !!r.wantsBack;
      if (!Array.isArray(r.refusals)) r.refusals = [];
      if (!r.owner || !REGION[r.owner]) r.owner = id;
      r.puppet = !!r.puppet;
      ['leverage', 'quiet', 'weak', 'weakBy'].forEach(k => { if (!isFinite(r[k])) r[k] = 0; });
      // saves from before the great undertakings
      if (d.state.venturesSeen == null) { d.state.venture = null; d.state.venturesSeen = []; d.state.boons = []; d.state.ventureNext = d.state.day + CONFIG.ventures.first; }
    });
    const st = d.state;
    if (!Array.isArray(st.wars)) st.wars = [];
    if (!st.pandemic || typeof st.pandemic !== 'object' || !st.pandemic.lv) st.pandemic = null;
    if (!st.cult || typeof st.cult !== 'object' || !st.cult.share) st.cult = null;
    if (!isFinite(st.suspicion)) st.suspicion = 0;
    if (!st.faith || typeof st.faith !== 'object') st.faith = Object.assign({}, CONFIG.faithStart);
    TRADITIONS.forEach(x => { if (!isFinite(st.faith[x.id])) st.faith[x.id] = CONFIG.faithStart[x.id]; });
    ['covert', 'exposed', 'puppetsFallen', 'conquests', 'wars', 'pandemics'].forEach(k => { if (!isFinite(st.stats[k])) st.stats[k] = 0; });
    d.state.fusionReady = !!d.state.fusionReady;
    if (!Array.isArray(d.state.tech)) d.state.tech = [];
    d.state.tech = d.state.tech.filter(m => m && TECH[m.id] && REGION[m.region]);
    return d.state;
  } catch (e) {
    try { localStorage.removeItem(SAVE_KEY); } catch (e2) { /* ignore */ }
    return null;
  }
}

// =================================================================== rendering
let game = null;
const ui = {
  tab: 'region', selected: null, layer: 'happiness',
  sheet: null, settings: false, card: null, cardLeft: 0,
  dilemmaScanned: false, resumeAfterModal: false,
  tiles: {}, panes: {}, keys: {}, reduced: false,
  pauseOnEvent: true,
  world: (function () { try { return localStorage.getItem('quantum-mandate:world') === 'fiction' ? 'fiction' : 'real'; } catch (e) { return 'real'; } })(),
  feedFilter: 'all'
};

function setPauseOnEvent(on) {
  ui.pauseOnEvent = !!on;
  try { localStorage.setItem(PAUSE_KEY, on ? '1' : '0'); } catch (e) { /* ignore */ }
}
const VERSION = (function () {
  if (typeof document === 'undefined' || !document.currentScript) return 'dev';
  const m = (document.currentScript.src || '').match(/\?v=(\d+)/);
  return m ? m[1] : 'dev';
})();

const $ = (sel, root) => (root || document).querySelector(sel);
const $$ = (sel, root) => Array.prototype.slice.call((root || document).querySelectorAll(sel));
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// Sequential scale, dark (bad) to light (good): lightness rises monotonically, so it
// still reads for colour-blind players.
const SCALE = ['#2e1c3f', '#47204f', '#682858', '#8c3259', '#ad4252', '#c95b44', '#de7c33', '#eba23a', '#f1c662', '#f3e19c'];
function bucket(g) { return Math.max(0, Math.min(9, Math.floor(g * 10))); }
function scaleColor(g) { return SCALE[bucket(g)]; }
function inkFor(g) { return bucket(g) >= 6 ? '#1b1410' : '#f3ece6'; }

function feedText(entry) {
  const v = entry.vars ? Object.assign({}, entry.vars) : null;
  if (v) {
    if (v.leader && v.leader.n) {
      v.o = v.leader.g === 'f' ? 'a' : 'o';
      if (v.pers) v.pers = persName(v.pers, v.leader.g);
      v.Leader = leaderLabel(v.leader, true, true);
      v.leader = leaderLabel(v.leader, true);
    }
    if (v.a && v.a.n) v.a = leaderLabel(v.a, true);
    if (v.b && v.b.n) v.b = leaderLabel(v.b, true);
    if (v.old && v.old.n) v.old = leaderLabel(v.old, true);
    if (v.why) v.why = t('succ.' + v.why);
    if (v.how != null) v.how = t('accident.' + v.how);
    if (v.from && REGIMES[v.from]) v.from = regimeLower(v.from);
    if (v.to && REGIMES[v.to]) v.to = regimeLower(v.to);
    if (v.by) v.by = t('regime.by.' + v.by);
    if (v.region) v.region = tx(REGION[v.region].name);
    if (v.target && REGION[v.target]) v.target = tx(REGION[v.target].name);
    if (v.cause) v.cause = t('ally.break.' + v.cause);
    if (v.faith === 'secular') v.faith = t('gov.secular').toLowerCase();
    if (v.policy) v.policy = tx(POLICY[v.policy].name);
    if (v.venture) v.name = tx(VENTURE[v.venture].name);
    if (v.dday != null) v.d = fmtDate(v.dday);
    if (v.event) v.event = tx(EVENT[v.event].name);
    if (v.opt) v.opt = t('choice.' + v.opt);
    if (v.who && CAST_BY[v.who]) v.who = castName(CAST_BY[v.who]);
    if (v.fam) v.fam = t('prev.' + v.fam);
    if (v.line) v.line = t('res.' + v.line);
    if (v.dead != null) v.dead = fmtDeaths(v.dead);
    if (v.structure) v.structure = STRUCT[v.structure] ? tx(STRUCT[v.structure].name) : v.structure;
    if (v.gains) v.gains = joinList(deltaList(v.gains));
    if (v.regions) {
      const names = v.regions.map(x => tx(REGION[x].name));
      v.list = names.length > 6 ? names.slice(0, 5).join(', ') + ' ' + t('feed.others', { n: names.length - 5 }) : joinList(names);
    }
    if (v.mode) v.mode = t('mode.' + v.mode).toLowerCase();
    if (v.tech && TECH[v.tech]) { v.effect = techEffect(TECH[v.tech]); v.tech = tx(TECH[v.tech].name); }
    if (v.d != null) v.dd = t('unit.days', { n: v.d });
    if (entry.key === 'feed.refuseStreak' && v.a != null) v.r = pctRange(v.a / 100, v.b / 100);
    const nm = x => (REGION[x] ? tx(REGION[x].name) : x);
    if (v.sideA) v.a = v.sideA.map(nm).join(', ');
    if (v.sideB) v.b = v.sideB.map(nm).join(', ');
    ['winner', 'loser', 'owner', 'side'].forEach(k => { if (v[k]) v[k] = nm(v[k]); });
    if (v.faith && TRAD[v.faith]) v.faith = tx(TRAD[v.faith].name);
  }
  return t(entry.key, v);
}

function techEffect(d) {
  if (d.kind === 'regen') return t('tech.regen', { n: d.n.toFixed(1) });
  if (d.kind === 'dcCap') return t('tech.dcCap', { n: d.n });
  return t('tech.struct', { structure: tx(STRUCT[d.structure].name) });
}

function deltaList(deltas, skip) {
  const out = [];
  ['climate', 'happiness', 'peace', 'health', 'hunger', 'inflation', 'trust', 'fear', 'hate', 'dc'].forEach(k => {
    if (deltas[k] == null || (skip && skip.indexOf(k) >= 0)) return;
    if (k === 'dc') { out.push(t('ind.dc') + ' ' + (deltas.dc > 0 ? '+' : '−') + Math.abs(deltas.dc)); return; }
    if (Math.round(deltas[k] * 100) === 0) return;
    const label = k === 'climate' ? t('ind.climate') : t('layer.' + k);
    out.push(label + ' ' + fmtSigned(deltas[k]));
  });
  return out;
}

// ------------------------------------------------------------ number count-up
function setNum(el, value) {
  if (!el) return;
  const to = Math.round(value);
  const from = el._v == null ? to : el._v;
  el._v = to;
  if (from === to || ui.reduced) { el._tw = null; el.textContent = fmtInt(to); return; }
  const start = performance.now();
  const dur = Math.abs(to - from) > 1 ? 450 : 200;
  el._tw = start;
  const step = now => {
    if (el._tw !== start) return;
    const k = Math.min(1, (now - start) / dur);
    const e = 1 - Math.pow(1 - k, 3);
    el.textContent = fmtInt(from + (to - from) * e);
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

// ------------------------------------------------------------ art
// Every event, epilogue and the title have a generated image (assets/img, listed in
// art-manifest.js). Until it loads the frame stays dark; an image that fails is dropped.
function withArt(container, id) {
  const list = (typeof window !== 'undefined' && window.QM_ART) || [];
  if (list.indexOf(id) < 0) return;
  const img = document.createElement('img');
  img.className = 'art-img kb';
  img.alt = '';
  img.onerror = () => img.remove();
  img.src = 'assets/img/' + id + '.webp';
  container.appendChild(img);
}

// an event may borrow another's picture (the faiths' events, one per faith)
function eventArt(id) { return 'event-' + (EVENT[id] && EVENT[id].art || id); }
function artBlock(id) {
  const list = (typeof window !== 'undefined' && window.QM_ART) || [];
  if (list.indexOf(id) < 0) return '';
  return '<div class="art" data-art-id="' + id + '"></div>';
}

function hydrateArt(root) {
  $$('[data-art-id]', root).forEach(el => withArt(el, el.getAttribute('data-art-id')));
}

// ------------------------------------------------------------ static text
function applyStaticText() {
  document.documentElement.lang = lang;
  document.title = t('game.name');
  $$('[data-i18n]').forEach(el => { el.textContent = t(el.getAttribute('data-i18n')); });
  $$('[data-i18n-aria]').forEach(el => { el.setAttribute('aria-label', t(el.getAttribute('data-i18n-aria'))); });
  $$('[data-lang]').forEach(el => el.setAttribute('aria-pressed', String(el.getAttribute('data-lang') === lang)));
  $$('[data-world]').forEach(el => el.setAttribute('aria-pressed', String(el.getAttribute('data-world') === ui.world)));
  const wh = $('#world-help');
  if (wh) wh.textContent = t('title.worldHelp.' + ui.world);
  if (!ui.amb) { try { ui.amb = localStorage.getItem(AMB_KEY) || 'free'; } catch (e) { ui.amb = 'free'; } if (AMBITIONS.indexOf(ui.amb) < 0) ui.amb = 'free'; }
  $$('#screen-title [data-amb]').forEach(el => el.setAttribute('aria-checked', String(el.getAttribute('data-amb') === ui.amb)));
  const ah = $('#amb-help');
  if (ah) ah.textContent = ambitionHelp(ui.amb);
}

const WORLD_KEY = 'quantum-mandate:world';
function setWorld(w) {
  ui.world = w === 'fiction' ? 'fiction' : 'real';
  try { localStorage.setItem(WORLD_KEY, ui.world); } catch (e) { /* ignore */ }
  applyStaticText();
}

function setLang(l) {
  lang = l === 'it' ? 'it' : 'en';
  try { localStorage.setItem(LANG_KEY, lang); } catch (e) { /* ignore */ }
  applyStaticText();
  ui.keys = {};
  renderAll();
}

// ------------------------------------------------------------ screens
function showScreen(name) {
  document.body.setAttribute('data-screen', name);
  $$('.screen').forEach(s => { s.hidden = s.id !== 'screen-' + name; });
}

const LAST_KEY = 'quantum-mandate:last';
function lastEnding() {
  try {
    const d = JSON.parse(localStorage.getItem(LAST_KEY) || 'null');
    return d && d.ended && EPILOGUE[d.ended.epilogue] && d.stats ? d : null;
  } catch (e) { return null; }
}

function renderTitle() {
  const saved = loadGame();
  const btn = $('#btn-continue');
  btn.hidden = !saved;
  if (saved) btn.textContent = t('title.continueDay', { date: fmtDate(saved.day) });
  const last = lastEnding();
  const lb = $('#btn-last');
  if (lb) {
    lb.hidden = !last;
    if (last) lb.textContent = t('title.last', { name: tx(EPILOGUE[last.ended.epilogue].name) });
  }
  $('#version').textContent = 'v' + VERSION;
  // the name field starts from the last name used, or offers one
  const an = $('#ai-name');
  if (an && !an.dataset.ready) {
    an.dataset.ready = '1';
    let last = ''; try { last = localStorage.getItem(AI_NAME_KEY) || ''; } catch (e) { /* ignore */ }
    an.value = last;
    an.placeholder = AI_NAMES[Math.floor(Math.random() * AI_NAMES.length)];
    an.addEventListener('keydown', e => { if (e.key === 'Enter') $('#btn-new').click(); });
  }
  $('#game-version').textContent = 'v' + VERSION;
  const art = $('#title-art');
  if (!art.firstChild) {
    art.innerHTML = artBlock('title');
    hydrateArt(art);
  }
}

function startGame(state) {
  if (typeof FICTION !== 'undefined') FICTION.apply(state.world);
  game = state;
  ui.selected = null;
  ui.tab = 'region';
  ui.sheet = null; ui.settings = false; ui.card = null; ui.cardQueue = [];
  ui.keys = {};
  ui.tiles = {};
  closeModal();
  hideCard();
  $('#edge').classList.remove('on');
  ui.wasFull = nearFull(game);
  buildMap();
  showScreen('game');
  renderAll();
  if (game.dilemmas.length) openDilemma();
}

// ------------------------------------------------------------ map
// The map is WORLD_MAP (quantum-mandate-map.js): real coasts cut into the 20 regions.
// Labels, data centres, structures and pins sit in a marker group per region, scaled
// with --mk so they keep the same size on screen whatever the map's size.
const OFF_ICON = '<path d="M-7 4 l3 -3 a2.5 2.5 0 0 1 3.5 3.5 l-1.2 1.2 M7 -6 l-3 3 a2.5 2.5 0 0 1 -3.5 -3.5 l1.2 -1.2 M-1.5 -3.5 l-2.4 -2.4 M1.5 5.5 l2.4 2.4"/>';

function buildMap() {
  const svg = $('#map'), M = WORLD_MAP;
  svg.setAttribute('viewBox', '0 0 ' + M.w + ' ' + M.h);
  let fills = '', tiles = '';
  REGIONS.forEach(r => {
    const m = M.regions[r.id];
    fills += '<path class="rf" id="rf-' + r.id + '" data-rf="' + r.id + '" d="' + m.d + '"/>';
    tiles += '<g class="tile" data-id="' + r.id + '" role="button" tabindex="0">' +
      '<path class="hit" d="' + m.hit + '"/>' +
      '<g class="mk" transform="translate(' + m.label[0] + ' ' + m.label[1] + ')"><g class="mk-s">' +
      '<g class="dcs"></g><text class="code" y="0"></text><text class="val" y="13"></text><text class="rej" x="-13" y="0"></text><text class="lead" x="13" y="0"></text>' +
      '<g class="off">' + OFF_ICON + '</g><g class="sts"></g><g class="pins"></g></g></g></g>';
  });
  svg.innerHTML =
    '<defs><pattern id="hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">' +
    '<rect width="5" height="5" fill="#232b32"/><rect width="1.6" height="5" fill="#3a4550"/></pattern>' +
    '<pattern id="pat-war" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)"><rect width="1.6" height="6" fill="#ffd2cc" fill-opacity=".7"/><rect x="1.6" width="1" height="6" fill="#140a0a" fill-opacity=".45"/></pattern>' +
    '<pattern id="pat-plague" width="7" height="7" patternUnits="userSpaceOnUse"><circle cx="3.5" cy="3.5" r="1.4" fill="#9be08a" fill-opacity=".85"/></pattern></defs>' +
    '<rect class="sea" width="' + M.w + '" height="' + M.h + '" rx="8"/>' +
    '<path class="grat" d="' + M.grat + '"/><path class="neutral" d="' + M.neutral + '"/>' +
    '<g class="fills">' + fills + '</g><g class="ovl"></g><g class="ally-l"></g><path class="sel-o" d=""/><g class="tiles">' + tiles + '</g>';
  ui.tiles = {};
  ui.selDrawn = null;
  $$('.tile', svg).forEach(g => {
    const id = g.getAttribute('data-id');
    ui.tiles[id] = {
      g: g, body: $('.rf[data-rf="' + id + '"]', svg), code: $('.code', g), val: $('.val', g),
      dcs: $('.dcs', g), sts: $('.sts', g), rej: $('.rej', g), rejText: '', lead: $('.lead', g), leadText: '', stSig: '', pins: $('.pins', g), color: null, dcCount: -1, pinUids: '', valText: ''
    };
    g.addEventListener('click', () => selectRegion(ownerOf(game, id)));
    g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); selectRegion(ownerOf(game, id)); } });
  });
  sizeMarkers();
  if (window.ResizeObserver && !ui.mapObserver) {
    ui.mapObserver = new ResizeObserver(sizeMarkers);
    ui.mapObserver.observe(svg);
  }
}

// markers stay about the same size on screen: bigger in map units when the map is small
function sizeMarkers() {
  const svg = $('#map');
  const w = svg.clientWidth, h = svg.clientHeight;
  if (!w || !h) return;
  const ppu = Math.min(w / WORLD_MAP.w, h / WORLD_MAP.h);
  const mk = Math.max(0.85, Math.min(2.2, (ppu < 0.55 ? 0.8 : 0.95) / ppu));
  svg.style.setProperty('--mk', mk.toFixed(3));
  // on a phone the whole world is 390 px wide: codes only, the value of the selected region
  svg.classList.toggle('compact', ppu < 0.55);
}

// The map colours the spread that is there now: the worst connected region at the dark end, the best at
// the light end, never less than CONFIG.mapMinSpan apart. The legend says the two numbers.
function mapRange(layer) {
  const gs = REGION_IDS.filter(id => game.regions[id].connected).map(id => layerG(layer, layerV(game, id, layer)));
  if (!gs.length) return [0, 1];
  let lo = Math.min.apply(null, gs), hi = Math.max.apply(null, gs);
  const span = CONFIG.mapMinSpan;
  if (hi - lo < span) {
    const m = (lo + hi) / 2; lo = m - span / 2; hi = m + span / 2;
    if (lo < 0) { hi -= lo; lo = 0; }
    if (hi > 1) { lo -= hi - 1; hi = 1; }
  }
  return [lo, hi];
}
function mapShade(g, rg) { return Math.max(0, Math.min(0.999, (g - rg[0]) / (rg[1] - rg[0]))); }

// v64: alliances drawn as a dashed line between the two capitals' labels
function renderAllyLines() {
  const box = $('#map .ally-l');
  if (!box) return;
  const list = game.alliances || [];
  const key = list.map(x => x.a + '-' + x.b).join(',');
  if (box.dataset.k === key) return;
  box.dataset.k = key;
  box.innerHTML = list.map(x => {
    const A = WORLD_MAP.regions[x.a], B = WORLD_MAP.regions[x.b];
    if (!A || !B) return '';
    return '<line x1="' + A.label[0] + '" y1="' + A.label[1] + '" x2="' + B.label[0] + '" y2="' + B.label[1] + '"/>';
  }).join('');
}
function renderMap() {
  if (!game) return;
  renderAllyLines();
  const layer = ui.layer;
  const rg = mapRange(layer);
  REGION_IDS.forEach(id => {
    const tl = ui.tiles[id];
    if (!tl) return;
    const r = game.regions[id];
    const v = layerV(game, id, layer);
    const g = mapShade(layerG(layer, v), rg);
    const color = r.connected ? scaleColor(g) : 'url(#hatch)';
    if (color !== tl.color) { tl.body.style.fill = color; tl.color = color; }
    const own = ownerOf(game, id);
    tl.g.classList.toggle('disconnected', !r.connected);
    tl.g.classList.toggle('selected', ui.selected === own);
    tl.g.classList.toggle('occupied', own !== id && !r.union);
    tl.g.classList.toggle('puppet', !!game.regions[own].puppet);
    const code = tx(REGION[own].code);
    if (tl.code.textContent !== code) tl.code.textContent = code;
    const valText = r.connected ? layerFmt(layer, v) : '';
    if (tl.valText !== valText) { tl.val.textContent = valText; tl.valText = valText; }
    tl.g.setAttribute('aria-label', r.connected
      ? t('aria.tile', { region: tx(REGION[id].name), layer: t('layer.' + layer).toLowerCase(), n: layerFmt(layer, v) })
      : t('aria.tileOff', { region: tx(REGION[id].name) }));
    const nRej = r.connected ? recentRefusals(r, game.day).length : 0;
    const rejText = nRej >= CONFIG.refuseStreak ? '\u00d7' + nRej : '';
    if (rejText !== tl.rejText) {
      tl.rej.textContent = rejText;
      tl.rej.setAttribute('x', String(-(tl.code.getComputedTextLength ? tl.code.getComputedTextLength() / 2 + 3 : 13)));
      tl.rejText = rejText;
    }
    const OL = game.regions[own].leader;
    const leadText = id === own && OL && isDanger(OL) && !OL.puppet ? '\u25b2' : '';
    if (leadText !== tl.leadText) {
      tl.lead.textContent = leadText;
      tl.lead.setAttribute('x', String(tl.code.getComputedTextLength ? tl.code.getComputedTextLength() / 2 + 3 : 13));
      tl.leadText = leadText;
    }
    if (tl.dcCount !== r.dataCenters) {
      tl.dcs.innerHTML = Array.from({ length: r.dataCenters }, (_, i) =>
        '<rect x="' + (-((r.dataCenters - 1) * 7) / 2 + i * 7 - 2.5) + '" y="-20" width="5" height="5" rx="1"/>').join('');
      tl.dcCount = r.dataCenters;
    }
    const owned = STRUCTURES.filter(st => lvl(r, st.id) > 0);
    const sig = owned.map(st => st.id + lvl(r, st.id)).join(',');
    if (sig !== tl.stSig) {
      const step = 6.5, x0 = -(owned.length - 1) * step / 2;
      tl.sts.innerHTML = owned.map((st, i) => st.good
        ? '<circle cx="' + (x0 + i * step) + '" cy="20" r="2.3"/>'
        : '<circle class="neg" cx="' + (x0 + i * step) + '" cy="20" r="1.9"/>').join('');
      tl.stSig = sig;
    }
    const evs = game.events.filter(ev => ev.regionId === id);
    const uids = evs.map(ev => ev.uid).join(',');
    if (uids !== tl.pinUids) {
      const existing = {};
      $$('.pin', tl.pins).forEach(p => { existing[p.getAttribute('data-uid')] = p; });
      evs.forEach((ev, i) => {
        let p = existing[ev.uid];
        if (!p) {
          p = document.createElementNS('http://www.w3.org/2000/svg', 'g');
          p.setAttribute('class', 'pin');
          p.setAttribute('data-uid', ev.uid);
          p.innerHTML = '<g class="pin-drop"><circle class="ripple" cx="0" cy="0" r="6"/>' +
            '<path class="pin-shape" d="M0 0 C-5 -6 -6 -8.5 -6 -11.5 a6 6 0 0 1 12 0 c0 3 -1 5.5 -6 11.5 Z"/><circle class="pin-eye" cx="0" cy="-11.5" r="2.2"/></g>';
          p.style.setProperty('--pc', EVENT[ev.eventId].color);
          tl.pins.appendChild(p);
        }
        p.setAttribute('transform', 'translate(' + (17 + i * 10) + ' 2)');
        delete existing[ev.uid];
      });
      for (const k in existing) existing[k].parentNode.removeChild(existing[k]);
      tl.pinUids = uids;
    }
  });
  const selKey = ui.selected ? realmOf(game, ui.selected).join(',') : '';
  if (ui.selDrawn !== selKey) {
    $('#map .sel-o').setAttribute('d', ui.selected ? realmOf(game, ui.selected).map(x => WORLD_MAP.regions[x].d).join(' ') : '');
    ui.selDrawn = selKey;
  }
  // wars, the pandemic and the cult drawn over the regions they touch
  const war = [], plague = [], cult = [];
  game.wars.forEach(w => w.a.concat(w.b).forEach(o => realmOf(game, o).forEach(x => war.push(x))));
  if (game.pandemic) Object.keys(game.pandemic.lv).forEach(x => plague.push(x));
  if (game.cult) Object.keys(game.cult.share).forEach(x => { if (game.cult.share[x] >= 0.05) cult.push(x); });
  const ovKey = war.join(',') + '|' + plague.join(',') + '|' + cult.join(',');
  if (ui.ovKey !== ovKey) {
    const path = (cls, x) => '<path class="' + cls + '" d="' + WORLD_MAP.regions[x].d + '"/>';
    $('#map .ovl').innerHTML = war.map(x => path('ov-war', x)).join('') + plague.map(x => path('ov-plague', x)).join('') + cult.map(x => path('ov-cult', x)).join('');
    ui.ovKey = ovKey;
  }
}

function dropPin(uid, regionId) {
  const tl = ui.tiles[regionId];
  if (!tl) return;
  renderMap();
  const p = $('.pin[data-uid="' + uid + '"]', tl.pins);
  if (p) { p.classList.remove('dropping'); void p.getBBox(); p.classList.add('dropping'); }
  pulseRegion(regionId);
}

function pulseRegion(regionId) {
  const tl = ui.tiles[regionId];
  if (!tl) return;
  tl.body.classList.remove('pulse');
  void tl.body.getBBox();
  tl.body.classList.add('pulse');
}

function renderLayers() {
  const box = $('#layers');
  const rg = game ? mapRange(ui.layer) : [0, 1];
  const inv = !!BAD_KEYS[ui.layer];
  const val = g => ui.layer === 'gdp' ? fmtGdp(gdpFromGood(g)) : fmtPct(inv ? 1 - g : g);
  const avg = !game ? '' : ui.layer === 'gdp' ? fmtGdp(worldGdp(game).perHead) : fmtPct(worldAverages(game, true)[ui.layer]);
  const key = lang + ui.layer + val(rg[0]) + val(rg[1]) + avg;
  if (ui.keys.layers === key) return;
  ui.keys.layers = key;
  box.innerHTML = LAYERS.map(l =>
    '<button class="chip" data-layer="' + l.id + '" aria-pressed="' + (ui.layer === l.id) + '">' + esc(t('layer.' + l.id)) + '</button>').join('') +
    '<span class="legend" aria-hidden="true"><span>' + esc(t('scale.bad')) + ' <b class="num">' + val(rg[0]) + '</b></span><span class="legend-ramp"></span><span><b class="num">' + val(rg[1]) + '</b> ' + esc(t('scale.good')) + '</span></span>' +
    (LAYERS.find(l => l.id === ui.layer).invert ? '<span class="layer-note">' + esc(t('scale.lower')) + '</span>' : '') +
    (game ? '<span class="layer-note">' + esc(t('scale.avg', { n: avg })) + '</span>' : '') +
    (ui.layer === 'inflation' ? '<span class="layer-note">' + esc(t('scale.inflPain', { n: fmtPct(CONFIG.inflation.pain) })) + '</span>' : '') +
    (ui.layer === 'gdp' ? '<span class="layer-note">' + esc(t('scale.gdp')) + '</span>' : '');
}

// ------------------------------------------------------------ panes
function barRow(key, label, extraClass) {
  return '<div class="ind ' + (extraClass || '') + '" data-bar="' + key + '"><span class="ind-label">' + esc(label) + '</span>' +
    '<span class="ind-track"><span class="ind-fill"></span></span><span class="ind-num num">0</span></div>';
}

function collectBars(root) {
  const out = {};
  $$('[data-bar]', root).forEach(el => { out[el.getAttribute('data-bar')] = { fill: $('.ind-fill', el), num: $('.ind-num', el) }; });
  return out;
}

function setBar(b, k, v) {
  if (!b) return;
  b.fill.style.transform = 'scaleX(' + clamp01(v).toFixed(3) + ')';
  b.fill.style.backgroundColor = scaleColor(goodness(k, v));
  setNum(b.num, v * 100);
}

function frontText(w, o) {
  const f = w.a.indexOf(o) >= 0 ? w.front : -w.front;
  if (Math.abs(f) < 0.1) return t('front.even');
  const ahead = f > 0 ? warFriends(w, o)[0] : warEnemies(w, o)[0];
  return t('front.ahead', { side: tx(REGION[ahead].name), n: Math.round(Math.abs(f) * 100) });
}

function faithList(shares) {
  const list = Object.keys(shares).filter(x => shares[x] >= 0.05).sort((a, b) => shares[b] - shares[a]);
  return list.map(x => tx(TRAD[x].name) + ' ' + fmtPct(shares[x]) + '%').join(', ');
}

// the lines that change from day to day: war, contagion, cult, shadow tools, government
function regionDyn(id) {
  const r = game.regions[id];
  const lands = realmOf(game, id);
  const out = [];
  if (r.puppet) out.push('<p class="small puppet-line">' + esc(t('region.puppet')) + '</p>');
  const gl = griefLine(game, id);
  if (gl) out.push(gl);
  out.push(gdpLine(game, id));
  const w = warOf(game, id);
  if (w) {
    out.push('<p class="small bad-line">' + esc(t('region.war', { list: warEnemies(w, id).map(x => tx(REGION[x].name)).join(', '), n: fmtPct(w.level), f: frontText(w, id) })) + '</p>');
    const calm = (w.calm[id] || 0) - game.day;
    if (calm > 0) out.push('<p class="small good">' + esc(t('region.calm', { n: calm })) + '</p>');
    out.push('<p class="note small">' + esc(t('region.warHelp')) + '</p>');
  }
  const L = Math.max.apply(null, lands.map(x => plagueLevel(game, x)));
  if (L > 0) out.push('<p class="small bad-line">' + esc(t('region.plague', { n: fmtPct(L) })) + '</p>');
  const c = cultRealm(game, id);
  if (c >= 0.01) out.push('<p class="small">' + esc(t('region.cult', { n: fmtPct(c) })) + '</p>');
  const left = k => (r[k] || 0) - game.day;
  if (left('leverage') > 0) out.push('<p class="small">' + esc(t('region.leverage', { n: fmtPct(CONFIG.leverage), d: left('leverage') })) + '</p>');
  if (left('quiet') > 0) out.push('<p class="small">' + esc(t('region.watched', { d: left('quiet') })) + '</p>');
  if (left('weak') > 0 && w) out.push('<p class="small">' + esc(t('region.weak', { d: left('weak') })) + '</p>');
  const shut = lands.reduce((s2, x) => s2 + (game.regions[x].dcClosed || 0), 0);
  if (shut) out.push('<p class="small warn">' + esc(t('region.dcClosed', { n: shut })) + '</p>');
  return out.join('');
}


// ------------------------------------------------------------ heads of state (view)
function leaderLabel(ref, article, cap) {
  const tt = TITLES[ref.t][lang][ref.g];
  let s = (article && tt[0] ? tt[0] + ' ' : '') + tt[1] + ' ' + ref.n;
  if (cap) s = s.charAt(0).toUpperCase() + s.slice(1);
  return s;
}
function regimeLower(id) { const n = tx(REGIMES[id].name); return id === 'ai' ? n.charAt(0).toLowerCase() + n.slice(1) : n.toLowerCase(); }
// v71: who governs the target, in the empty corner of the action sheet's header
function sheetLeader(target) {
  if (!target || target === 'world' || !game.regions[target]) return '';
  const r = game.regions[ownerOf(game, target)], L = r.leader;
  if (r.aiRule) return '<div class="sheet-leader"><span class="portrait none" aria-hidden="true"></span><strong>' + esc(t('ally.ai')) + '</strong></div>';
  if (!L) return '';
  return '<div class="sheet-leader">' + portrait(L) + '<strong>' + esc(leaderLabel(leaderRef(L), false, true)) + '</strong>' +
    '<span class="small muted">' + esc(r.puppet || L.puppet ? t('act.puppetTag') : persName(L.pers, L.g)) + '</span>' + guideTag(L) + '</div>';
}
function guideTag(L) {
  const tr = L && L.guideOf && TRADITIONS.find(x => x.id === L.guideOf);
  return tr ? '<span class="small">' + esc(t('guide.head', { faith: tx(tr.name) })) + '</span>' : '';
}
function persName(id, g) { const n = PERS[id].name; return lang === 'it' ? n.it[g] : n.en; }
function portrait(L, cls) {
  const sheet = L.pic >= 16 ? L.look + '-2' : L.look;
  const c = L.pic % 16;
  return '<span class="portrait' + (cls ? ' ' + cls : '') + '" style="background-image:url(assets/img/leaders-' + sheet + '.webp);background-position:' +
    ((c % 4) * 100 / 3).toFixed(2) + '% ' + (Math.floor(c / 4) * 100 / 3).toFixed(2) + '%" aria-hidden="true"></span>';
}
function pctSigned(x) { return (x > 0 ? '+' : '−') + Math.round(Math.abs(x) * 100) + '%'; }
function leaderFx(L) {
  if (L.puppet) return [t('leader.puppet')];
  const P = PERS[L.pers];
  const out = [];
  if (P.adviceFixed != null) out.push(t('leader.adviceFixed', { n: Math.round(P.adviceFixed * 100) }));
  else if (P.advice) out.push(t('leader.adviceAdd', { n: pctSigned(P.advice) }));
  if (P.orderFixed != null) out.push(t('leader.orderFixed', { n: Math.round(P.orderFixed * 100) }));
  else if (P.order) out.push(t('leader.orderAdd', { n: pctSigned(P.order) }));
  if (!out.length) out.push(t('leader.plain'));
  if (P.truce) out.push(t('leader.truce', { n: Math.round(P.truce * 100) }));
  if (P.aidCut) out.push(t('leader.aid', { n: Math.round((1 - P.aidCut) * 100) }));
  if (P.drift) out.push(t('leader.drift', { list: Object.keys(P.drift).map(k => t('leader.drift.' + k) + ' ' + pctSigned(P.drift[k])).join(', ') }));
  if (P.acts) for (const a in P.acts) if (a !== 'cede') out.push(t('leader.act.' + a, { n: P.acts[a] }));
  const c = leaderCede(L), cl = [];
  if (c.trust != null) cl.push(t('leader.cedeTrust', { n: Math.round(c.trust * 100) }));
  if (c.fear != null) cl.push(t('leader.cedeFear', { n: Math.round(c.fear * 100) }));
  out.push(cl.length ? t('leader.cedes', { list: cl.join(lang === 'it' ? ' o ' : ' or ') }) : t('leader.cedesNever'));
  return out;
}
function leaderHead(L, extra) {
  const P = PERS[L.pers];
  return '<div class="leader-top">' + portrait(L) + '<div class="leader-id">' + (extra || '') +
    '<strong>' + esc(leaderLabel(leaderRef(L), false, true)) + '</strong>' +
    '<span class="leader-pers">' + esc(L.puppet ? t('act.puppetTag') : persName(L.pers, L.g)) +
    (P.danger && !L.puppet ? ' <span class="tag danger-tag">' + esc(t(L.g === 'f' ? 'leader.dangerF' : 'leader.danger')) + '</span>' : '') + '</span></div></div>';
}
function leaderBlock(o) {
  const r = game.regions[o];
  const L = r.leader;
  const regime = tx(REGIMES[r.regime] ? REGIMES[r.regime].name : REGIMES.demo.name);
  const eyebrow = '<span class="eyebrow-small">' + esc(t('leader.head')) + ' · ' + esc(regime) + '</span>';
  if (r.aiRule) {
    const sc = openSuccession(game, o);
    return '<div class="leader">' + eyebrow + '<p class="small">' + esc(t('leader.ai')) + '</p>' +
      (sc ? '<p class="small">' + esc(t('leader.givingBack', { date: fmtDate(sc.deadline) })) + '</p>'
        : '<button class="btn small-btn" data-giveback="' + o + '">' + esc(t('leader.giveBack')) + '</button><p class="note small">' + esc(t('leader.giveBackNote', { n: CONFIG.leaders.successionDays })) + '</p>') + '</div>';
  }
  if (!L) return '<div class="leader">' + eyebrow + '<p class="small warn">' + esc(t('leader.interim', { n: Math.round(CONFIG.leaders.interim * 100) })) + '</p></div>';
  const P = PERS[L.pers];
  const when = L.term ? t(L.regime === 'party' ? 'leader.term.party' : 'leader.term.demo', { date: fmtDate(L.term) }) : t('leader.life');
  return '<div class="leader' + (P.danger && !L.puppet ? ' danger' : '') + '">' + leaderHead(L, eyebrow) +
    (L.puppet ? '' : '<p class="small">' + esc(tx(P.desc)) + '</p>') + (L.guideOf ? '<p class="small">' + guideTag(L).replace(/<\/?span[^>]*>/g, '') + '</p>' : '') +
    '<p class="small leader-fx">' + esc(leaderFx(L).join(' ')) + '</p>' +
    '<p class="note small">' + esc(t('leader.since', { date: fmtDate(L.since), n: leaderAge(game, L) })) + ' ' + esc(when) + '</p></div>';
}
function worldLeaders() {
  const list = owners(game).slice();
  const rank = o => { const r = game.regions[o]; return isDanger(r.leader) && !r.leader.puppet ? 0 : r.leader ? 1 : 2; };
  list.sort((a, b) => rank(a) - rank(b));
  return '<ul class="leaders">' + list.map(o => {
    const r = game.regions[o], L = r.leader;
    const who = r.aiRule ? t('leader.aiShort') : L ? leaderLabel(leaderRef(L), false, true) + ' · ' + (L.puppet ? t('act.puppetTag') : persName(L.pers, L.g)) : t('leader.none');
    return '<li><button class="lrow" data-goto="' + o + '">' + (L ? portrait(L, 'small') : '<span class="portrait small none" aria-hidden="true"></span>') +
      '<span class="lname"><strong>' + esc(tx(REGION[o].name)) + '</strong><small>' + esc(who) + '</small></span>' +
      (isDanger(L) && !L.puppet ? '<span class="tag danger-tag">' + esc(t(L.g === 'f' ? 'leader.dangerF' : 'leader.danger')) + '</span>' : '') + '</button></li>';
  }).join('') + '</ul>';
}
function candHtml(ev, i) {
  const L = ev.cands[i];
  const P = PERS[L.pers];
  const r = game.regions[ev.regionId];
  const odds = ev.backed != null ? (ev.backed === i ? 1 : 0) : (i === 0 ? ev.odds : 1 - ev.odds);
  const inc = r.leader && r.leader.uid === L.uid;
  const regimeNote = L.regime !== r.regime || (r.aiRule && L.regime) ? '<span class="small">' + esc(t('card.newRegime', { regime: tx(REGIMES[L.regime].name) })) + '</span>' : '';
  return '<div class="cand' + (P.danger ? ' danger' : '') + (ev.backed === i ? ' backed' : '') + '">' +
    leaderHead(L, inc ? '<span class="eyebrow-small">' + esc(t('card.incumbent')) + '</span>' : '') + regimeNote +
    '<span class="small leader-fx">' + esc(leaderFx(L).join(' ')) + '</span>' +
    '<span class="num cand-odds">' + esc(t('card.odds', { n: Math.round(odds * 100) })) + '</span>' +
    (ev.backed == null && !ev.handsOff && r.connected ? '<button class="btn small-btn" data-back="' + i + '">' + esc(t('card.back', { name: L.name })) + '</button>' : '') + '</div>';
}
function pickBlock(s) {
  const ev = openSuccession(game, s.target);
  if (!ev) return '';
  if (s.pick !== 0 && s.pick !== 1) s.pick = backDefault(ev);
  return '<h4>' + esc(t('act.pick')) + '</h4><div class="modes" role="radiogroup">' + ev.cands.map((L, i) =>
    '<button class="mode" role="radio" data-pick="' + i + '" aria-checked="' + (s.pick === i) + '">' + esc(L.name) + '</button>').join('') + '</div>';
}

function renderRegionPane() {
  const el = $('#pane-region');
  let id = ui.selected;
  if (id && ownerOf(game, id) !== id) id = ui.selected = ownerOf(game, id);
  if (!id) {
    const key = 'none' + lang;
    if (ui.keys.region !== key) { el.innerHTML = '<p class="empty">' + esc(t('region.none')) + '</p>'; ui.keys.region = key; }
    return;
  }
  const r = game.regions[id];
  const d = REGION[id];
  const lands = realmOf(game, id);
  const others = lands.filter(x => x !== id);
  const evs = game.events.filter(ev => lands.indexOf(ev.regionId) >= 0);
  const dcs = realmDataCenters(game, id);
  const L0 = r.leader, sc0 = openSuccession(game, id);
  const key = [lang, id, r.aiRule ? govKey(game, id) : '', allyKey(game, id), takeoverWhy(game, id), ui.preventArm, progKey(game, id), game.compute >= preventCost(game, id), JSON.stringify(realmOf(game, id).map(x => game.regions[x].prevent || 0)), r.connected, r.wantsBack, dcs, others.join(','), r.puppet, r.aiRule, r.regime, L0 ? L0.uid + L0.pers + L0.term : '-', sc0 ? sc0.uid : '', refusalNote(id), evs.map(e => e.uid).join(','), JSON.stringify(r.structures), JSON.stringify(r.sprog)].join('|');
  if (ui.keys.region !== key) {
    ui.keys.region = key;
    const shares = realmFaith(game, id);
    const faithSum = Object.keys(shares).reduce((s2, x) => s2 + shares[x], 0);
    el.innerHTML =
      '<div class="pane-head"><h2>' + esc(tx(d.name)) + '</h2>' + (r.puppet ? '<span class="tag puppet-tag">' + esc(t('act.puppetTag')) + '</span>' : '') +
      '<span class="status ' + (r.connected ? 'ok' : 'off') + '">' + esc(t(r.connected ? 'region.connected' : 'region.disconnected')) + '</span></div>' +
      '<p class="meta">' + esc(t('region.population', { n: fmtInt(realmPop(game, id)) })) + '. ' + esc(t('region.dc', { n: dcs, m: CONFIG.dcMax * lands.length })) + '.</p>' +
      (others.length ? '<p class="small">' + esc(t('region.realm', { list: others.map(x => tx(REGION[x].name)).join(', ') })) + '</p>' +
        others.map(x => '<p class="note small">' + esc(tx(REGION[x].name)) + ': ' + esc(game.regions[x].union ? t('region.union', { owner: tx(d.name), date: fmtDate(game.regions[x].unionDay || 0) }) : t('region.occupied', { owner: tx(d.name), date: fmtDate(game.regions[x].conquered || 0) })) + '</p>').join('') : '') +
      (r.connected ? '' : '<p class="note">' + esc(t('region.lastKnown', { date: fmtDate(r.lastKnown ? r.lastKnown.day : game.day) })) + '. ' +
        esc(r.wantsBack ? t('region.wantsBack', { n: CONFIG.wantBottom, m: fmtPct(CONFIG.wantReconnectAt) }) : t('region.disconnectedNote', { n: fmtPct(CONFIG.reconnectAt) })) + '</p>') +
      leaderBlock(id) + allyLines(game, id) +
      '<div class="bars">' + INDICATORS.map(k => barRow(k, t('layer.' + k), k === 'trust' ? 'gap' : '')).join('') + '</div>' +
      refusalNote(id) +
      '<div class="dyn" data-dyn></div>' +
      (takeoverReady(game, id) ? '<p class="small good">' + esc(t('region.takeoverReady.' + takeoverWhy(game, id))) + '</p>' : '') +
      '<div class="pane-actions"><button class="btn primary" data-act="region">' + esc(t('region.act')) + '</button>' +
      (r.connected ? '<button class="btn" data-act="build">' + esc(t('region.build')) + '</button>' : '') + '</div>' +
      govSection(game, id) + structSection(r) + preventSection(game, id) + progSection(game, id) +
      '<details class="fold" data-fold="stance"' + (ui.stanceOpen ? ' open' : '') + '><summary>' + esc(t('region.stance')) + '</summary><ul class="traits">' + d.traits.map(tr =>
        '<li><strong>' + esc(tx(TRAITS[tr].name)) + '</strong> ' + esc(tx(TRAITS[tr].desc)) + '</li>').join('') + '</ul></details>' +
      '<p class="small">' + esc(faithSum >= 0.2 ? t('region.faiths', { list: faithList(shares) }) : t('region.secular')) + '</p>' +
      (r.connected ? '<h3>' + esc(t('region.events')) + '</h3>' + (evs.length ? '<ul class="evlist">' + evs.map(eventRow).join('') + '</ul>' :
        '<p class="empty small">' + esc(t('region.noEvents')) + '</p>') : '');
    ui.panes.region = collectBars(el);
    ui.panes.regionLeft = $$('[data-left]', el);
    ui.panes.regionDyn = $('[data-dyn]', el);
    ui.panes.regionDynHtml = null;
  }
  const s2 = realmAvg(game, id, true);
  INDICATORS.forEach(k => setBar(ui.panes.region[k], k, s2[k]));
  const dyn = regionDyn(id);
  if (dyn !== ui.panes.regionDynHtml) { ui.panes.regionDyn.innerHTML = dyn; ui.panes.regionDynHtml = dyn; }
  updateLeft(ui.panes.regionLeft);
}

function fmtDeaths(n) {
  if (n < 1) return '0';
  const k = Math.pow(10, Math.max(0, Math.floor(Math.log10(n)) - 1));
  return fmtInt(Math.round(n / k) * k);
}
// a heading line with the total (v66: the age bands never changed a choice, only the end screen keeps them)
function deathsBlock(d, key, vars) {
  if (!d || d.n < 1) return '';
  return '<div class="deaths"><p class="small"><strong>' + esc(t(key, vars)) + ':</strong> <span class="num">' + esc(t('deaths.about', { n: fmtDeaths(d.n) })) + '</span></p></div>';
}

function pctRange(a, b) {
  const x = fmtPct(a), y = fmtPct(b);
  return x === y ? t('pct.about', { a: x }) : t('pct.between', { a: x, b: y });
}

function refusalNote(id) {
  const r = game.regions[id];
  const rec = recentRefusals(r, game.day);
  if (!rec.length || !r.connected) return '';
  const rg = orderRange(game, id);
  return '<p class="refusals">' + esc(t('region.refusals', { m: CONFIG.refuseWindow,
    o: rec.filter(x => x.mode === 'order').length, c: rec.filter(x => x.mode === 'advice').length,
    r: pctRange(rg[0], rg[1]) })) + '</p>';
}

function levelMarks(L, max) {
  let out = '';
  for (let i = 0; i < max; i++) out += '<span class="lv' + (i < L ? ' on' : '') + '"></span>';
  return out;
}

function structSection(r) {
  const owned = STRUCTURES.filter(st => lvl(r, st.id) > 0 || (r.sprog && r.sprog[st.id] > 0));
  let html = '<h3>' + esc(t('region.structures')) + '</h3>';
  if (!owned.length) return html + '<p class="empty small">' + esc(t('region.noStructures')) + '</p>';
  return html + '<ul class="structs">' + owned.map(st => {
    const L = lvl(r, st.id), max = structMax(st.id), prog = (r.sprog && r.sprog[st.id]) || 0;
    return '<li class="' + (st.good ? 'pos' : 'neg') + '"><div class="st-head"><strong>' + esc(tx(st.name)) + '</strong>' +
      '<span class="lvs" role="img" aria-label="' + esc(t('region.level', { n: L, max: max })) + '">' + levelMarks(L, max) + '</span></div>' +
      (prog > 0 && L < max ? '<span class="st-prog num">' + esc(t('region.next', { n: Math.round(prog * 100) })) + '</span>' : '') +
      '<p>' + esc(tx(st.desc)) + '</p></li>';
  }).join('') + '</ul>';
}

// Wars and the pandemic are not events with a deadline, but they are what most needs an answer:
// they head the open list, and a tap brings their card back with its Respond button.
function crisisRows() {
  const nm = x => tx(REGION[x].name);
  const rows = game.wars.map(w => '<li><button class="evrow crisis-row" data-war="' + w.uid + '"><span class="evdot" style="--pc:#e0524a"></span>' +
    '<span class="evname">' + esc(t(w.kind === 'secession' ? 'events.secessionRow' : 'events.warRow')) + '<small>' + esc(t('events.warSides', { a: w.a.map(nm).join(', '), b: w.b.map(nm).join(', ') })) + '</small>' +
    '<small class="ev-dead num">' + esc(t('events.deadMonth', { n: fmtDeaths(warDeaths(game, w, 30).n) })) + '</small></span>' +
    '<span class="evleft num">' + esc(t('events.intensity', { n: fmtPct(w.level) })) + '</span></button></li>');
  if (game.pandemic) {
    const ids = Object.keys(game.pandemic.lv);
    rows.push('<li><button class="evrow crisis-row" data-plague="' + (ids[0] || '') + '"><span class="evdot" style="--pc:#c06bd6"></span>' +
      '<span class="evname">' + esc(t('events.plagueRow')) + '<small>' + esc(t('events.plagueWhere', { n: ids.length })) + '</small>' +
      '<small class="ev-dead num">' + esc(t('events.deadMonth', { n: fmtDeaths(plagueDeaths(game, 30).n) })) + '</small></span>' +
      '<span class="evleft num"></span></button></li>');
  }
  return rows.join('');
}

function evDeathsLine(ev) {
  if (EVENT[ev.eventId].good) return '';
  const d = eventDeaths(game, ev);
  return d.n >= 1 ? '<small class="ev-dead num">' + esc(t('events.deadRow', { n: fmtDeaths(d.n) })) + '</small>' : '';
}

function eventRow(ev) {
  const def = EVENT[ev.eventId];
  return '<li><button class="evrow" data-event="' + ev.uid + '"><span class="evdot" style="--pc:' + def.color + '"></span>' +
    '<span class="evname">' + esc(tx(def.name)) + '<small>' + esc(tx(REGION[ev.regionId].name)) + '</small>' + evDeathsLine(ev) +
    (ev.handsOff ? '<small>' + esc(t('card.handsOffShort')) + '</small>' : '') + '</span>' +
    '<span class="evleft num" data-left="' + ev.uid + '"></span></button></li>';
}

function ventureRow() {
  const v = game.venture;
  if (!v) return '';
  const def = VENTURE[v.id];
  return '<li><button class="evrow" data-venture><span class="evdot" style="--pc:' + (def.good ? '#7fc07f' : '#d0603a') + '"></span>' +
    '<span class="evname">' + esc(tx(def.name)) + '<small>' + esc(t(def.good ? 'ven.tag' : 'ven.tagThreat')) + ', ' + def.cost + ' ' + esc(t('ind.compute').toLowerCase()) + '</small></span>' +
    '<span class="evleft num" data-venleft-row></span></button></li>';
}

function updateLeft(list) {
  // v73: the row is in two lists (Events pane and side list): fill every copy, not just the first
  if (game.venture) $$('[data-venleft-row]').forEach(vr => { vr.textContent = t('events.left', { n: game.venture.deadline - game.day }); });
  (list || []).forEach(el => {
    const ev = game.events.find(e => e.uid === Number(el.getAttribute('data-left')));
    if (ev) el.textContent = t('events.left', { n: ev.deadline - game.day });
  });
}

const SCORE_KEYS = ['climate', 'peace', 'health', 'hunger', 'happiness', 'liberty'];

function worldCrises() {
  const out = [];
  game.wars.forEach(w => {
    out.push('<li class="bad-line">' + esc(t('world.warLine', { a: w.a.map(x => tx(REGION[x].name)).join(', '), b: w.b.map(x => tx(REGION[x].name)).join(', '),
      n: fmtPct(w.level), f: frontText(w, w.a[0]) })) + '</li>');
  });
  if (game.pandemic) {
    const lv = Object.keys(game.pandemic.lv).map(x => game.pandemic.lv[x]);
    out.push('<li class="bad-line">' + esc(t('world.plagueLine', { n: lv.length, m: fmtPct(lv.reduce((a, b) => a + b, 0) / (lv.length || 1)) })) + '</li>');
  }
  game.events.filter(ev => ev.eventId === 'invasion' || ev.eventId === 'border').forEach(ev => {
    out.push('<li>' + esc(t('world.threatLine', { e: tx(EVENT[ev.eventId].name), r: tx(REGION[ev.regionId].name), n: fmtPct(ev.eventId === 'invasion' ? CONFIG.warFromInvasion : CONFIG.warFromBorder), d: ev.deadline - game.day })) + '</li>');
  });
  return out.length ? '<ul class="crises small">' + out.join('') + '</ul>' : '<p class="note small">' + esc(t('world.noCrises')) + '</p>';
}

function worldCult() {
  const K = game.cult;
  if (!K) return '<p class="note small">' + esc(t('world.cultNone')) + '</p>';
  const st = K.stance || 'none';
  return '<p class="small">' + esc(t('world.cultLine', { n: fmtPct(cultWorld(game)) })) + ' ' + esc(t('world.cultStance.' + st)) + '</p>' +
    '<div class="foot-btns cult-btns">' +
    (K.stance !== 'embrace' ? '<button class="btn small-btn" data-cult="embrace">' + esc(t('world.cultEmbrace')) + '</button>' : '') +
    (K.stance !== 'distance' ? '<button class="btn small-btn" data-cult="distance">' + esc(t('world.cultDistance')) + '</button>' : '') + '</div>';
}

function coverButton() {
  const q = coverQuote(game);
  return '<button class="btn small-btn" data-cover' + (game.compute < q.cost || game.suspicion <= q.floor + 0.005 ? ' disabled' : '') + '>' +
    esc(t('act.cover', { c: q.cost })) + '</button><p class="note small">' + esc(t('act.coverHelp', { n: fmtPct(q.drop), m: fmtPct(q.floor) })) + ' ' + esc(t('act.coverPrice')) + '</p>';
}

function worldVentures() {
  const out = [];
  if (game.venture) {
    const def = VENTURE[game.venture.id];
    out.push('<li><button class="linkish" data-venture>' + esc(tx(def.name)) + '</button> <span class="muted">' + esc(t('ven.until', { d: fmtDate(game.venture.deadline) })) + ', ' + def.cost + '</span></li>');
  }
  (game.boons || []).forEach(b => {
    const def = VENTURE[b.id];
    const nm = b.good ? def.boonName : def.baneName;
    out.push('<li class="' + (b.good ? 'good' : 'warn') + '"><strong>' + esc(tx(nm || def.name)) + '</strong>: ' + esc(t('ven.boon', { list: ventureDeltas(b.per), n: Math.max(1, Math.round((b.until - game.day) / 365)) })) + '</li>');
  });
  return out.length ? '<ul class="crises small">' + out.join('') + '</ul>' : '<p class="note small">' + esc(t('ven.none')) + '</p>';
}

// "Trust, last 90 days: −3. Impositions −4, new governments −2, crises solved +3": the causes that weigh
// most, in points; what no step claims (dilemmas, faith initiatives, ventures...) goes under "other".
function trustWhyText(state) {
  const slots = Array.isArray(state.trustWhy) ? state.trustWhy : [];
  if (!slots.length) return '';
  const sum = {};
  slots.forEach(s => { for (const k in s) sum[k] = (sum[k] || 0) + s[k]; });
  const tl = state.trustLog || [];
  let known = 0;
  for (const k in sum) known += sum[k];
  // a ledger younger than the window (a save from before v42): count only what it saw, from when it started
  const young = state.trustWhyFrom != null && state.day - state.trustWhyFrom < CONFIG.trustTrendDays;
  let shownTotal = Math.round(known * 100);
  if (!young) {
    const now = worldAverages(state, true).trust, back = tl.length ? tl[Math.max(0, tl.length - slots.length)] : now;
    shownTotal = Math.round(now * 100) - Math.round(back * 100);
    if (Math.abs(now - back - known) >= 0.005) sum.other = now - back - known;
  }
  const pts = v => { const n = Math.round(v * 100); return n > 0 ? '+' + n : n < 0 ? '\u2212' + (-n) : '0'; };
  const parts = Object.keys(sum).filter(k => Math.round(sum[k] * 100) !== 0)
    .sort((a, b) => Math.abs(sum[b]) - Math.abs(sum[a])).slice(0, 5)
    .map(k => t('trustWhy.' + k) + ' ' + pts(sum[k]));
  if (parts.length) parts[0] = parts[0].charAt(0).toUpperCase() + parts[0].slice(1);
  return (young ? t('trustWhy.since', { date: fmtDate(state.trustWhyFrom), n: pts(shownTotal / 100) }) : t('trustWhy.head', { d: CONFIG.trustTrendDays, n: pts(shownTotal / 100) })) + (parts.length ? ' ' + parts.join(', ') + '.' : '');
}
function renderWorldPane() {
  const el = $('#pane-world');
  const key = lang;
  const E = CONFIG.epilogue;
  if (ui.keys.world !== key) {
    ui.keys.world = key;
    el.innerHTML =
      '<div class="pane-head"><h2>' + esc(t('world.title')) + '</h2></div>' +
      '<p class="meta" data-w="remaining"></p>' +
      '<div class="bars">' + barRow('climate', t('ind.climate')) + INDICATORS.map(k => barRow(k, t('layer.' + k), k === 'trust' ? 'gap' : '')).join('') + '</div>' +
      '<p class="note small">' + esc(t('world.averages')) + '</p>' +
      '<p class="small" data-w="climateHow"></p><p class="small" data-w="gdpWorld"></p>' +
      '<p class="small trust-why" data-w="trustWhy"></p>' +
      '<div class="pane-actions"><button class="btn primary" data-act="world">' + esc(t('world.act')) + '</button></div>' +
      '<div data-w="amb"></div>' +
      '<h3>' + esc(t('world.objectives')) + '</h3><div class="bars">' + SCORE_KEYS.map(k => barRow('s-' + k, t('score.' + k))).join('') + '</div>' +
      '<p class="note small">' + esc(t('world.objectivesHelp', { a: fmtPct(E.golden), b: fmtPct(E.floor), c: fmtPct(E.trustHigh), d: fmtPct(E.fearHigh) })) + '</p>' +
      '<p class="note small">' + esc(t('world.lose', { a: fmtPct(CONFIG.coalitionAt), n: CONFIG.countdownDays })) + '</p>' +
      '<h3>' + esc(t('world.crises')) + '</h3><div data-w="crises"></div>' +
      '<h3>' + esc(t('ven.head')) + '</h3><div data-w="ventures"></div>' +
      '<h3>' + esc(t('world.leaders')) + '</h3><div data-w="leaders"></div>' +
      '<dl class="facts">' +
      '<dt>' + esc(t('ind.compute')) + '</dt><dd data-w="compute"></dd>' +
      '<dt>' + esc(t('ind.dc')) + '</dt><dd data-w="dc"></dd>' +
      '<dt>' + esc(t('world.goodStruct')) + '</dt><dd class="num" data-w="good"></dd>' +
      '<dt>' + esc(t('world.badStruct')) + '</dt><dd class="num" data-w="bad"></dd>' +
      '<dt>' + esc(t('world.techLabel')) + '</dt><dd data-w="tech"></dd>' +
      '</dl>' +
      '<p class="small fusion"><strong>' + esc(t('world.fusionLabel')) + ':</strong> <span data-w="fusion"></span></p>' +
      '<h3>' + esc(t('world.techHead')) + '</h3><div class="techs" data-w="techList"></div>' +
      '<h3>' + esc(t('world.faiths')) + '</h3><div class="bars">' + TRADITIONS.map(x => barRow('f-' + x.id, tx(x.name))).join('') + '</div>' +
      '<p class="note small">' + esc(t('world.faithsHelp')) + '</p>' +
      '<button class="btn small-btn" data-faiths>' + esc(t('faiths.open')) + '</button>' +
      '<h3>' + esc(t('world.cult')) + '</h3><div data-w="cult"></div>' +
      '<h3>' + esc(t('world.covertHead')) + '</h3><p class="small num" data-w="covert"></p>' +
      '<div class="bars">' + barRow('susp', t('world.suspicion')) + '</div><p class="note small">' + esc(t('world.suspicionHelp')) + '</p><div data-w="cover"></div>' +
      '<div class="bars">' + barRow('precedent', t('world.precedent')) + '</div><p class="note small">' + esc(t('world.precedentHelp')) + '</p>' +
      '<div class="bars">' + barRow('directOdds', t('world.directOdds')) + '</div><p class="note small">' + esc(t('world.directOddsHelp')) + '</p>' +
      '<div data-w="choices"></div>' +
      '<div class="bars">' + barRow('disc', t('world.disconnected')) + '</div><p class="note small">' +
      esc(t('world.coalitionHelp', { a: fmtPct(CONFIG.coalitionAt), b: fmtPct(CONFIG.coalitionStopAt) })) + '</p>' +
      '<h3>' + esc(t('world.record')) + '</h3><dl class="facts">' +
      '<dt>' + esc(t('end.hard')) + '</dt><dd class="num" data-w="hard"></dd>' +
      '<dt>' + esc(t('end.direct')) + '</dt><dd class="num" data-w="direct"></dd>' +
      '<dt>' + esc(t('end.punish')) + '</dt><dd class="num" data-w="punish"></dd>' +
      '<dt>' + esc(t('end.forgive')) + '</dt><dd class="num" data-w="forgive"></dd>' +
      '<dt>' + esc(t('end.conquests')) + '</dt><dd class="num" data-w="conq"></dd>' +
      '<dt>' + esc(t('end.peakHate')) + '</dt><dd class="num" data-w="peak"></dd></dl>' +
      '<h3>' + esc(t('world.mapKey')) + '</h3><ul class="mapkey small">' +
      ['dc', 'st', 'pin', 'rej', 'war', 'plague', 'realm'].map(k => '<li>' + esc(t('world.key.' + k)) + '</li>').join('') + '</ul>';
    ui.panes.world = collectBars(el);
    ui.panes.worldText = {};
    ui.panes.worldHtml = {};
    $$('[data-w]', el).forEach(n => { ui.panes.worldText[n.getAttribute('data-w')] = n; });
  }
  const w = worldAverages(game, true);
  const b = ui.panes.world;
  setBar(b.climate, 'climate', game.climate);
  INDICATORS.forEach(k => setBar(b[k], k, w[k]));
  const rr = computeScores(game), sc = rr.scores;
  SCORE_KEYS.forEach(k => setBar(b['s-' + k], 'climate', sc[k]));
  const ambHtml = ambitionSection(game, rr);
  if (ui.panes.worldHtml.amb !== ambHtml) { ui.panes.worldHtml.amb = ambHtml; ui.panes.worldText.amb.innerHTML = ambHtml; }
  TRADITIONS.forEach(x => setBar(b['f-' + x.id], 'trust', game.faith[x.id]));
  setBar(b.susp, 'hate', game.suspicion);
  setBar(b.precedent, 'hate', game.precedent);
  setBar(b.directOdds, 'trust', isFinite(game.directOdds) ? game.directOdds : 1);
  setBar(b.disc, 'hate', disconnectedShare(game));
  const x = ui.panes.worldText;
  const html = (k, v) => { if (ui.panes.worldHtml[k] !== v) { x[k].innerHTML = v; ui.panes.worldHtml[k] = v; } };
  x.remaining.textContent = t('world.remaining', { n: fmtInt(CONFIG.totalDays - game.day) });
  x.trustWhy.textContent = trustWhyText(game);
  // what the climate does by itself, and the tools that raise it (asked for by the playtest: it looked untouchable)
  const ck = lang + Math.floor(game.day / 30) + (game.fusionDay != null);
  if (x.climateHow.dataset.k !== ck) {
    x.climateHow.dataset.k = ck;
    x.gdpWorld.textContent = gdpWorldLine(game);
    const fe = forecastAction(game, { target: 'world', policyId: 'energy', mode: 'advice' }, false);
    const down = CONFIG.climateDecline * 365 * (game.fusionDay != null ? CONFIG.fusionDecline : 1) * 100;
    x.climateHow.textContent = t('world.climateHow', { d: down.toLocaleString(lang === 'it' ? 'it-IT' : 'en-GB', { maximumFractionDigits: 1 }),
      a: Math.round((fe.effects.climate || 0) * 100), c: fe.cost });
  }
  html('choices', researchSection(game) + storySection(game));
  x.compute.textContent = t('world.computeLine', { n: fmtInt(game.compute), c: fmtInt(computeCap(game)), r: regenRate(game).toFixed(1) });
  x.dc.textContent = t('world.dcLine', { n: connectedDataCenters(game) });
  x.good.textContent = REGION_IDS.reduce((n, id) => n + levelsOf(game.regions[id], true), 0);
  x.bad.textContent = REGION_IDS.reduce((n, id) => n + levelsOf(game.regions[id], false), 0);
  x.fusion.textContent = game.fusionDay != null ? t('world.fusionDone', { date: fmtDate(game.fusionDay), n: Math.round(1 / CONFIG.fusionDecline) }) : game.fusionReady ? t('world.fusionReady2') : t('world.fusionLine2', { a: worldLevels(game, 'renewables'), b: CONFIG.fusionRenewables });
  x.tech.textContent = t('world.techLine', { a: game.tech.length, b: DISCOVERIES.length });
  const tk = lang + game.tech.length;
  if (x.techList.dataset.k !== tk) {
    x.techList.dataset.k = tk;
    x.techList.innerHTML = game.tech.length
      ? '<ul>' + game.tech.slice().reverse().map(m => '<li><strong>' + esc(tx(TECH[m.id].name)) + '</strong> <span class="muted">' +
          esc(tx(REGION[m.region].name)) + ', ' + esc(fmtDate(m.day)) + '</span><br><span class="small">' + esc(techEffect(TECH[m.id])) + '</span></li>').join('') + '</ul>'
      : '<p class="note small">' + esc(t('world.techNone')) + '</p>';
  }
  html('crises', worldCrises());
  html('ventures', worldVentures());
  html('leaders', worldLeaders());
  html('cult', worldCult());
  html('cover', coverButton());
  x.covert.textContent = t('world.covertLine', { a: game.stats.covert || 0, b: game.stats.exposed || 0, c: puppetOwners(game).length });
  x.hard.textContent = game.stats.hardPolicies;
  x.direct.textContent = game.stats.directActions;
  x.punish.textContent = game.stats.punishments;
  x.forgive.textContent = game.stats.forgiveness;
  x.conq.textContent = game.stats.conquests || 0;
  x.peak.textContent = fmtPct(game.stats.peakHate);
}

// Event arrivals in the log reopen their card; the rest is plain text.
const FEED_WATCH = ['feed.wantsBack', 'feed.unlocked', 'feed.fusionReady', 'feed.tech', 'feed.cult', 'feed.puppet', 'feed.dcReopened'];
function feedWatch(f) { return f.kind === 'bad' || FEED_WATCH.indexOf(f.key) >= 0; }
// open events and what became of them, wars, contagion: without the refusals
const FEED_CRISIS = ['feed.event', 'feed.eventGlobal', 'feed.expired', 'feed.expiredDeaths', 'feed.missed', 'feed.resolved', 'feed.resolvedTrust', 'feed.seized', 'feed.seizedTrust',
  'feed.war', 'feed.warJoin', 'feed.warEnd', 'feed.conquest', 'feed.secession', 'feed.independent', 'feed.pandemic', 'feed.plagueIn', 'feed.plagueOut',
  'feed.plagueEnd', 'feed.expiredDeaths', 'feed.dcClosed', 'feed.idleWarn', 'feed.cult', 'feed.exposed', 'feed.puppetFall', 'feed.disconnected', 'feed.reconnected', 'feed.coalition',
  'feed.newLeader', 'feed.succession', 'feed.reelected', 'feed.coupDone', 'feed.revolt', 'feed.revoltAi', 'feed.leaderAttack', 'feed.leaderRepress', 'feed.leaderPurge',
  'feed.accident', 'feed.accidentExposed', 'feed.leaderDied', 'feed.abdicated', 'feed.takeover', 'feed.backExposed'];
function feedCrisis(f) { return FEED_CRISIS.indexOf(f.key) >= 0; }

// consecutive lines that say the same thing about the same region become one line with a count
function feedRuns(list) {
  const out = [];
  list.forEach(f => {
    const last = out[out.length - 1];
    const same = last && last.f.key === f.key && JSON.stringify(last.f.vars) === JSON.stringify(f.vars) && f.key !== 'feed.event';
    if (same) last.n += 1; else out.push({ f: f, n: 1 });
  });
  return out;
}

function feedRow(f, n) {
  const inner = '<span class="fdate num">' + esc(fmtDate(f.day)) + '</span><span class="ftext">' + esc(feedText(f)) +
    (n > 1 ? ' <span class="times num">' + esc(t('events.times', { n: n })) + '</span>' : '') + '</span>';
  const v = f.vars;
  if ((f.key === 'feed.event' || f.key === 'feed.eventGlobal' || f.key === 'feed.succession') && v && EVENT[v.event]) {
    return '<li class="k-' + f.kind + '"><button class="frecall" data-recall="' + v.event + '"' +
      (v.region ? ' data-recall-region="' + v.region + '"' : '') + (v.uid ? ' data-recall-uid="' + v.uid + '"' : '') +
      ' aria-label="' + esc(t('aria.recall', { event: tx(EVENT[v.event].name) })) + '">' + inner + '</button></li>';
  }
  return '<li class="k-' + f.kind + '">' + inner + '</li>';
}

function renderEventsPane() {
  const el = $('#pane-events');
  const head = game.feed[0];
  const key = [lang, ui.feedFilter, game.events.map(e => e.uid).join(','), game.feedSeq || 0, game.feed.length, head ? head.day + head.key : '',
    game.wars.map(w => w.uid + ':' + Math.round(w.level * 100)).join(','), game.pandemic ? Object.keys(game.pandemic.lv).length : 0, game.venture ? game.venture.id : ''].join('|');
  if (ui.keys.events !== key) {
    ui.keys.events = key;
    const watchCount = game.feed.filter(f => feedWatch(f) && game.day - f.day <= 60).length;
    const feedList = ui.feedFilter === 'watch' ? game.feed.filter(feedWatch) : ui.feedFilter === 'crisis' ? game.feed.filter(feedCrisis) : (game.feed.length > 1 || game.day > 0 ? game.feed : []);
    el.innerHTML =
      '<div class="events-cols"><div><h3>' + esc(t('events.open')) + '</h3>' +
      (game.events.length || game.wars.length || game.pandemic || game.venture ? '<ul class="evlist">' + ventureRow() + crisisRows() + game.events.slice().sort((a, b) => a.deadline - b.deadline).map(eventRow).join('') + '</ul>'
        : '<p class="empty small">' + esc(t('events.none')) + '</p>') + '</div>' +
      '<div><div class="feed-head"><h3>' + esc(t('events.feed')) + '</h3><div class="feed-filter" role="radiogroup">' +
      ['all', 'crisis', 'watch'].map(v => '<button class="ff" role="radio" data-feedfilter="' + v + '" aria-checked="' + (ui.feedFilter === v) + '">' +
        esc(t('events.filter.' + v)) + (v === 'watch' && watchCount ? ' <span class="num">' + watchCount + '</span>' : '') + '</button>').join('') + '</div></div>' +
      (feedList.length ? '<ol class="feed">' + feedRuns(feedList).map(x => feedRow(x.f, x.n)).join('') + '</ol>'
        : '<p class="empty small">' + esc(t(ui.feedFilter === 'watch' ? 'events.watchEmpty' : ui.feedFilter === 'crisis' ? 'events.crisisEmpty' : 'events.feedEmpty')) + '</p>') + '</div></div>';
    const list = game.events.length || game.wars.length || game.pandemic || game.venture ? '<ul class="evlist">' + ventureRow() + crisisRows() + game.events.slice().sort((a, b) => a.deadline - b.deadline).map(eventRow).join('') + '</ul>'
      : '<p class="empty small">' + esc(t('events.none')) + '</p>';
    $('#pane-evside').innerHTML = '<h3>' + esc(t('events.open')) + '</h3>' + list;
    ui.panes.eventsLeft = $$('[data-left]', el).concat($$('[data-left]', $('#pane-evside')));
  }
  updateLeft(ui.panes.eventsLeft);
}

function renderTabs() {
  document.body.setAttribute('data-tab', ui.tab);
  $$('#tabs [data-tab]').forEach(b => b.setAttribute('aria-selected', String(b.getAttribute('data-tab') === ui.tab)));
  const n = game ? game.events.filter(e => !e.handsOff).length + game.wars.length + (game.pandemic ? 1 : 0) + (game.venture ? 1 : 0) : 0;
  const badge = $('#tab-badge');
  badge.textContent = n ? String(n) : '';
  badge.hidden = !n;
}

// ------------------------------------------------------------ top bar
function renderTop() {
  $('#date').textContent = fmtDate(game.day);
  const left = CONFIG.totalDays - game.day;
  const yr = $('#year');
  const narrow = window.innerWidth < 900;
  yr.textContent = left <= 365 ? t(narrow ? 'unit.days' : 'top.lastDays', { n: left }) : t(narrow ? 'top.yearShort' : 'top.year', { n: Math.floor(game.day / 365.25) + 1, m: Math.round(CONFIG.totalDays / 365.25) });
  yr.classList.toggle('warn', left <= 365);
  $('#mandate-fill').style.transform = 'scaleX(' + Math.min(1, game.day / CONFIG.totalDays).toFixed(4) + ')';
  setNum($('#compute'), game.compute);
  const tr = worldAverages(game, true).trust;
  setNum($('#trust'), tr * 100);
  $('.trust').title = t('top.trustAvg');
  const need = CONFIG.epilogue.trustHigh;
  const goldenAmb = ambitionOf(game) === 'golden';
  $('#trust').classList.toggle('ok', goldenAmb && tr >= need);
  const tl = game.trustLog || [];
  const back = tl.length > CONFIG.trustTrendDays / 10 ? tl[tl.length - 1 - CONFIG.trustTrendDays / 10] : tl[0];
  const dv = back == null ? 0 : Math.round(tr * 100) - Math.round(back * 100);
  $('#trust-sub').textContent = !goldenAmb ? '' : tr >= need ? t('top.trustOk', { n: fmtPct(need) }) : t('top.trustNeed', { n: fmtPct(need) });
  const trend = $('#trust-trend');
  trend.textContent = dv > 0 ? '+' + dv : dv < 0 ? '\u2212' + (-dv) : '';
  trend.className = 'num trust-trend ' + (dv > 0 ? 'up' : dv < 0 ? 'down' : '');
  trend.title = t('top.trustTrend', { n: CONFIG.trustTrendDays });
  const mini = $('#trust-mini');
  mini.textContent = t(goldenAmb ? 'top.trustMini' : 'top.trustMiniFree', { n: Math.round(tr * 100), g: Math.round(need * 100) }) + (trend.textContent ? ' ' + trend.textContent : '');
  mini.classList.toggle('ok', goldenAmb && tr >= need);
  const cap = computeCap(game);
  $('#compute-cap').textContent = '/' + fmtInt(cap);
  const full = nearFull(game, cap);
  const atCap = game.compute >= cap - 0.01;
  const idleNow = full && (game.fullDays || 0) > CONFIG.idleGrace;
  const narrowTop = window.innerWidth < 900;
  $('#regen').textContent = idleNow ? t(narrowTop ? 'top.idleShort' : 'top.idle', { n: game.fullDays }) : atCap ? t(narrowTop ? 'top.fullShort' : 'top.full')
    : full ? t(narrowTop ? 'top.nearShort' : 'top.near', { n: Math.round((1 - CONFIG.idleZone) * 100) }) : t('top.regen', { n: regenRate(game).toFixed(1) });
  $('#regen').classList.toggle('bad', idleNow);
  $('#regen').classList.toggle('warn', full);
  if (full && !ui.wasFull && !game.ended) toast(t('toast.full'), 'bad');
  ui.wasFull = full;
  const running = !game.paused && !game.ended;
  $('#btn-pause').setAttribute('aria-pressed', String(!running));
  $('#btn-pause').setAttribute('aria-label', t(running ? 'top.pause' : 'top.resume'));
  $('#btn-speed1').setAttribute('aria-pressed', String(running && game.speed === 1));
  $('#btn-speed7').setAttribute('aria-pressed', String(running && game.speed === 7));
  $('#paused-badge').hidden = running;
  const banner = $('#banner');
  const cd = game.shutdownCountdown;
  banner.hidden = cd == null || !!game.ended;
  $('#edge').classList.toggle('on', cd != null && !game.ended);
  if (cd != null) {
    $('#banner-text').textContent = t('shut.banner', { n: cd });
    const btn = $('#btn-defuse');
    btn.textContent = t('shut.defuse', { c: CONFIG.defuseCost });
    btn.disabled = game.compute < CONFIG.defuseCost;
    $('#banner-help').textContent = game.compute < CONFIG.defuseCost
      ? t('act.noCompute', { n: Math.ceil(CONFIG.defuseCost - game.compute) })
      : t('shut.defuseHelp', { n: CONFIG.defuseDays });
  }
}

function renderAll() {
  if (!game) { renderTitle(); return; }
  renderTop();
  renderLayers();
  renderMap();
  renderTabs();
  renderRegionPane();
  renderWorldPane();
  renderEventsPane();
  if (ui.sheet) renderSheet();
  if ($('#modal').getAttribute('data-kind') === 'dilemma') renderDilemma();
  if (ui.settings) renderSettings();
  if (ui.card) renderCard();
}

function renderTick() {
  renderTop();
  renderMap();
  renderTabs();
  renderRegionPane();
  renderWorldPane();
  renderEventsPane();
  if (ui.card) {
    const left = $('[data-cardleft]');
    const ev = ui.card.uid != null && game.events.find(e => e.uid === ui.card.uid);
    if (left && ev) left.textContent = t('events.left', { n: ev.deadline - game.day });
  }
}

// ------------------------------------------------------------ selection
function cardRegion() {
  if (!ui.card) return null;
  const ev = ui.card.uid ? game.events.find(x => x.uid === ui.card.uid) : null;
  const rid = ev ? ev.regionId : ui.card.regionId;
  return rid ? ownerOf(game, rid) : null;
}
function selectRegion(id) {
  ui.selected = id ? ownerOf(game, id) : id;
  // a card about another region would answer for that region, not this one: put it away (the event stays in the list)
  const cr = cardRegion();
  if (cr && ui.selected && cr !== ui.selected && STICKY_CARDS.indexOf(ui.card.eventId) < 0) hideCard();
  if (ui.tab !== 'region') ui.tab = 'region';
  renderMap();
  renderTabs();
  renderRegionPane();
}

function setTab(tab) {
  ui.tab = tab;
  ui.keys.region = null;
  renderTabs();
  renderRegionPane();
  renderEventsPane();
}

// ------------------------------------------------------------ modal (sheet, dilemma, settings)
function openModal(kind) {
  const m = $('#modal');
  if (!m.hidden && m.getAttribute('data-kind') === kind) return;
  if (m.hidden && game && !game.paused && !game.ended) { ui.resumeAfterModal = true; game.paused = true; }
  m.hidden = false;
  m.setAttribute('data-kind', kind);
  m.classList.remove('enter');
  void m.offsetWidth;
  m.classList.add('enter');
  renderTop();
}

function closeModal() {
  const m = $('#modal');
  if (m.hidden) return;
  m.hidden = true;
  m.removeAttribute('data-kind');
  $('#modal-body').innerHTML = '';
  ui.sheet = null;
  ui.settings = false;
  if (game && ui.resumeAfterModal && !game.ended && !game.dilemmas.length) game.paused = false;
  if (game && !game.dilemmas.length) ui.resumeAfterModal = false;
  if (game) { saveGame(game); renderTop(); }
}

// ------------------------------------------------------------ action sheet
function openSheet(target, policyId, mode, cand) {
  const list = sheetPolicies(target);
  const pick = list.find(p => p.id === policyId) || list[0];
  ui.escalate = false;   // v69: the switch is a choice for this action, not a setting that carries over
  ui.sheet = { target: target, policyId: pick.id, mode: mode || 'advice', scanned: false, pick: cand };
  fixSheetMode();
  openModal('sheet');
  renderSheet();
}

function sheetPolicies(target) {
  return POLICIES.filter(p => policyAvailable(game, target, p));
}

function sheetModes(target, p) {
  const m = modesFor(game, target, p);
  return target === 'world' ? m.filter(x => x !== 'covert' && x !== 'puppet') : m;
}

function fixSheetMode() {
  const s = ui.sheet;
  const p = POLICY[s.policyId];
  if (s.target !== 'world' && !game.regions[s.target].connected) { s.mode = 'advice'; return; }
  const m = sheetModes(s.target, p);
  if (m.indexOf(s.mode) < 0) s.mode = m.indexOf('advice') >= 0 ? 'advice' : m[0];
}

// what a policy does beyond its indicators: wars, contagion, faiths, the shadow tools
function extraLines(s, p, f) {
  const C = CONFIG;
  const out = [];
  const world = s.target === 'world';
  const eff = C.modes[s.mode].effect;
  const w = world ? null : warOf(game, s.target);
  if (f.realm.length) out.push({ cls: '', text: t('act.realm', { list: f.realm.map(x => tx(REGION[x].name)).join(', ') }) });
  if (p.id === 'support' && w) {
    out.push({ cls: 'good', text: t('act.supportSide', { n: Math.round(C.warSupport * eff * 100), side: tx(REGION[s.target].name) }) });
    if (s.mode !== 'covert' && s.mode !== 'puppet') out.push({ cls: 'warn', text: t('act.enemyHate', { n: fmtPct(C.warSupportHate) }) });
  }
  if (w && (p.id === 'peace' || p.id === 'sanctions' || p.id === 'blackout')) out.push({ cls: 'good', text: t('act.calm', { n: C.warCalmDays }) });
  if (p.id === 'blackout') out.push({ cls: '', text: t('act.useBlackout') });
  if (p.id === 'sanctions') out.push({ cls: '', text: t('act.useSanctions') });
  if (C.precedentCut[p.id] && s.mode !== 'covert' && s.mode !== 'puppet') out.push({ cls: 'good', text: t('act.precedentCut', { n: fmtPct(C.precedentCut[p.id]) }) });
  if (p.id === 'censorship') out.push({ cls: '', text: t('act.useCensor') });
  if (p.id === 'surveil') out.push({ cls: '', text: t('act.useSurveil', { n: fmtPct(1 - C.quietCut) }) });
  if (game.precedent >= 0.01) out.push({ cls: 'warn', text: t('act.precedentLine', { p: fmtPct(game.precedent), c: fmtPct(C.precedentCost * game.precedent), a: Math.round(C.precedentAdvice * game.precedent * 100) }) });
  if (p.after) out.push({ cls: 'warn', text: t('act.after', { d: p.afterDelay || 0, n: p.afterDuration || 1, list: joinList(deltaList(Object.keys(p.after).reduce((o, k) => { o[k] = p.after[k] * eff; return o; }, {}))) }) });
  if (p.id === 'digital') out.push({ cls: 'good', text: t('act.useDigital', { n: C.digitalCompute.toLocaleString(lang === 'it' ? 'it-IT' : 'en-GB') }) });
  if (!world && p.regimeMult && p.regimeMult[regimeOf(game, s.target)] != null && p.regimeMult[regimeOf(game, s.target)] !== 1) {
    out.push({ cls: '', text: t(p.regimeMult[regimeOf(game, s.target)] < 1 ? 'act.regimeGlad' : 'act.regimeLoath', { x: p.regimeMult[regimeOf(game, s.target)].toLocaleString(lang === 'it' ? 'it-IT' : 'en-GB') }) });
  }
  if (p.id === 'blackmail') out.push({ cls: '', text: t('act.useBlackmail', { n: fmtPct(C.leverage) }) });
  if (p.id === 'rigged') out.push({ cls: '', text: t('act.useRigged') });
  const SL = world ? null : game.regions[s.target].leader;
  if (p.id === 'accident' && SL) out.push({ cls: 'warn', text: t('act.useAccident', { Leader: leaderLabel(leaderRef(SL), true, true), n: fmtPct(C.leaders.accidentWorld + C.exposeWorldTrust), m: fmtPct(C.leaders.accidentHate + C.exposeHate) }) });
  if (SL && !SL.puppet && (s.mode === 'advice' || s.mode === 'order') && !p.special) out.push({ cls: '', text: t('act.leaderLine', { who: leaderLabel(leaderRef(SL), true), pers: lang === 'it' ? persName(SL.pers, SL.g).toLowerCase() : persName(SL.pers, SL.g), fx: leaderFx(SL).slice(0, 2).join(' ') }) });
  if (p.id === 'invade' && !world) {
    const att = puppetAttacker(game, s.target);
    if (att) out.push({ cls: 'warn', text: t('act.invadeBy', { region: tx(REGION[att].name) }) });
  }
  if (p.id === 'health' && !world) {
    const L = Math.max.apply(null, realmOf(game, s.target).map(x => plagueLevel(game, x)));
    if (L > 0) out.push({ cls: 'good', text: t('act.cure', { a: fmtPct(L), b: fmtPct(Math.max(0, L - C.pandCure * eff)) }) });
  }
  const shares = world ? null : realmFaith(game, s.target);
  if (shares) {
    const line = sign => Object.keys(shares).filter(x => shares[x] >= 0.1).map(x => tx(TRAD[x].name) + ' ' + sign).join(', ');
    if (p.faith && line('+').length) out.push({ cls: 'good', text: t('act.faithLine', { list: line('+') }) });
    if ((p.hard && s.mode !== 'covert' && s.mode !== 'puppet') || s.mode === 'direct') {
      const l = line('−');
      if (l) out.push({ cls: 'warn', text: t('act.faithHard', { list: l }) });
    }
  }
  return out;
}

function policyButton(s, q) {
  const m = sheetModes(s.target, q);
  const qa = { target: s.target, policyId: q.id, mode: m.indexOf(s.mode) >= 0 ? s.mode : (m.indexOf('advice') >= 0 ? 'advice' : m[0]) };
  const closes = (s.target === 'world' ? REGION_IDS.filter(id => game.regions[id].connected) : realmOf(game, s.target)).some(id =>
    game.events.some(ev => ev.regionId === id && EVENT[ev.eventId].suggested.indexOf(q.id) >= 0));
  return '<button class="policy' + (q.hard || q.shadow ? ' hard' : '') + (q.id === 'takeover' ? ' offer' : '') + '" role="radio" aria-checked="' + (q.id === s.policyId) + '" data-policy="' + q.id + '">' +
    '<span class="pname">' + esc(tx(q.name)) + (q.hard ? '<span class="tag">' + esc(t('act.hard')) + '</span>' : '') +
    (closes ? '<span class="tag closes">' + esc(t('act.closesTag')) + '</span>' : '') +
    (q.id === 'takeover' ? '<span class="tag offer">' + esc(t('act.offerTag')) + '</span>' : '') + '</span>' +
    '<span class="pcost num">' + actionCost(game, qa) + '</span></button>';
}

function renderSheet() {
  const s = ui.sheet;
  if (!s) return;
  const C = CONFIG;
  const body = $('#modal-body');
  const p = POLICY[s.policyId];
  const a = { target: s.target, policyId: s.policyId, mode: s.mode };
  const f = forecastAction(game, a, s.scanned);
  const disc = s.target !== 'world' && !game.regions[s.target].connected;
  const isWorld = s.target === 'world';
  const puppet = !isWorld && game.regions[s.target].puppet;
  const aiRuled = !isWorld && game.regions[s.target].aiRule;
  const secret = s.mode === 'covert' || s.mode === 'puppet';
  const targetName = isWorld ? t('act.world') : tx(REGION[s.target].name);
  const targetSub = isWorld ? t('act.worldCount', { n: f.n }) : '';

  let chance;
  if (certainMode(s.mode) && s.mode !== 'direct') chance = t('act.certain');
  else if (f.blur === 0) chance = t('act.exact', { a: fmtPct(f.exact) });
  else chance = t('act.range', { a: fmtPct(f.lo), b: fmtPct(f.hi) });

  const reopen = p.id === 'datacenter' && !isWorld && canReopen(game, s.target);
  const effects = p.id === 'datacenter'
    ? (reopen ? [t('act.dcReopen', { n: dcCapEach(game) })]
      : [t('act.dcEffect', { n: dcCapEach(game), r: CONFIG.dcRegen.toLocaleString(lang === 'it' ? 'it-IT' : 'en-GB') }),
       t('act.dcFear', { a: fmtPct(C.dcFear + (s.mode === 'direct' ? C.dcFearDirect : 0)), b: fmtPct(C.dcWorldFear) })])
    : deltaList(f.effects);
  const sides = [];
  const wTrust = worldAverages(game, true).trust;
  if (f.side) {
    sides.push(t('act.sideHere', { list: joinList(deltaList(f.side)) }));
    const cutW = directTrustCut(game, s);
    // under one point, deltaList would round it away: show the tenth
    const cutList = cutW >= 0.005 ? joinList(deltaList({ trust: -cutW })) : deltaList({ trust: -0.01 }).join('').replace(/\d+\s*$/, (cutW * 100).toLocaleString(lang === 'it' ? 'it-IT' : 'en-GB', { maximumFractionDigits: 1 }));
    sides.push(t(ambitionOf(game) === 'golden' ? 'act.sideWorld2' : 'act.sideWorld3', { list: cutList, a: fmtPct(wTrust), b: fmtPct(Math.max(0, wTrust - cutW)), g: fmtPct(C.epilogue.trustHigh) }));
    if (cutW < C.directTrustWorld) sides.push(t('act.noChoice', { n: fmtPct(C.directNoChoiceAt) }));
  }
  if (isWorld && s.mode === 'advice' && f.n) {
    sides.push(t('act.worldRefusals', { n: Math.round(f.n * (1 - f.exact)), m: f.n, p: fmtPct(C.adviceNag), d: C.refuseWindow }));
  }
  const blockedMsg = f.blocked ? t(f.blocked.key, f.blocked.vars) : '';
  const modes = (puppet || aiRuled) && p.id !== 'puppet' ? ['puppet'] : MODES;
  const allowed = sheetModes(s.target, p);
  const modeAllowed = m => allowed.indexOf(m) >= 0 && (!disc || m === 'advice');
  const band = certainMode(s.mode) && s.mode !== 'direct' ? [1, 1] : [f.lo, f.hi];
  const list = sheetPolicies(s.target);
  // the shadow group: what only works in secret, and what a puppet does for you
  const dark = q => q.shadow || q.id === 'puppet' || q.id === 'invade';
  // v74: when a head of state offers you the government, the offer comes first and across the whole row
  const plain = list.filter(q => !dark(q)).sort((a, b) => (b.id === 'takeover') - (a.id === 'takeover')), shadow = list.filter(dark);

  let secretBlock = '';
  if (secret && !isWorld && !aiRuled) {
    secretBlock = '<div class="chance risk"><span>' + esc(t('act.risk')) + '</span><strong class="num">' + fmtPct(f.risk) + '%</strong></div>' +
      '<p class="note small">' + esc(t('act.riskNote', { a: fmtPct(game.suspicion), b: fmtPct(f.suspAfter) })) + '</p>' +
      '<p class="small warn">' + esc(s.mode === 'puppet'
        ? t('act.ifPuppetFalls', { a: fmtPct(C.puppetFallTrust), b: fmtPct(C.puppetFallHate), c: fmtPct(C.puppetFallWorld) })
        : t('act.ifExposed', { a: fmtPct(C.exposeTrust), b: fmtPct(C.exposeHate), c: fmtPct(C.exposeWorldTrust) })) + '</p>' + coverButton();
  }
  const modeDesc = t(s.mode === 'puppet' && s.target !== 'world' && game.regions[s.target].aiRule ? 'mode.ai.desc' : 'mode.' + s.mode + '.desc', { n: fmtPct(C.adviceNag), m: C.refuseWindow, e: (Math.round(C.modes.order.effect / C.modes.advice.effect * 10) / 10).toLocaleString(lang === 'it' ? 'it-IT' : 'en-GB'), c: (Math.round(C.modes.order.cost / C.modes.advice.cost * 10) / 10).toLocaleString(lang === 'it' ? 'it-IT' : 'en-GB'), f: fmtPct(C.orderImmediate) });

  body.innerHTML =
    '<div class="sheet">' +
    '<header class="sheet-head"><div><span class="eyebrow-small">' + esc(t('act.target')) + '</span><h2>' + esc(targetName) +
    (puppet ? ' <span class="tag puppet-tag">' + esc(t('act.puppetTag')) + '</span>' : '') +
    (!isWorld && warOf(game, s.target) ? ' <span class="tag">' + esc(t('act.warTag')) + '</span>' : '') + '</h2>' +
    (targetSub ? '<span class="meta">' + esc(targetSub) + '</span>' : '') +
    (s.answers && EVENT[s.answers] ? '<span class="meta answers">' + esc(t('act.answers', { event: tx(EVENT[s.answers].name) })) + '</span>' : '') + sheetStance(s.target) + '</div>' + sheetLeader(s.target) +
    '<button class="icon-btn" data-close aria-label="' + esc(t('aria.close')) + '">' + ICONS.close + '</button></header>' +
    '<div class="sheet-scroll"><div class="sheet-cols"><div class="col">' +
    '<h3>' + esc(t('act.policy')) + '</h3><div class="policies" role="radiogroup">' + plain.map(q => policyButton(s, q)).join('') + '</div>' +
    (shadow.length ? '<h4 class="shadow-head">' + esc(t('act.shadowHead')) + '</h4><div class="policies" role="radiogroup">' + shadow.map(q => policyButton(s, q)).join('') + '</div>' : '') +
    '<p class="pdesc">' + esc(reopen ? t('act.dcReopenDesc') : tx(p.desc)) + '</p>' + (p.id === 'rigged' && !isWorld ? pickBlock(s) : '') + '</div><div class="col">' +
    (p.id === 'takeover' ? '' : '<h3>' + esc(t('act.mode')) + '</h3><div class="modes' + (modes.length > 3 ? ' four' : '') + '" role="radiogroup">' +
    modes.map(m => '<button class="mode" role="radio" data-mode="' + m + '" aria-checked="' + (s.mode === m) + '"' + (modeAllowed(m) ? '' : ' disabled') + '>' +
      esc(t(m === 'puppet' && s.target !== 'world' && game.regions[s.target].aiRule ? 'mode.ai' : 'mode.' + m)) + ' <span class="num mcost">' + actionCost(game, { target: s.target, policyId: s.policyId, mode: m }) + ' · ' +
      t('act.daysShort', { n: actionDays({ target: s.target, policyId: s.policyId, mode: m }) }) + '</span></button>').join('') + '</div>' +
    modesOffLine(s, allowed, disc) +
    '<p class="pdesc">' + esc(modeDesc) + '</p>' + regimeCostLine(s.target) + escalateBlock(s) + allySheetLine(s)) +
    '<section class="forecast"><h3>' + esc(t('act.forecast')) + '</h3>' +
    '<div class="chance"><span>' + esc(t(isWorld ? 'act.chanceAvg' : 'act.chance')) + '</span><strong class="num">' + esc(chance) + '</strong></div>' +
    '<div class="band" aria-hidden="true"><span class="band-fill" style="transform:translateX(' + (band[0] * 100).toFixed(1) + '%) scaleX(' + Math.max(0.01, band[1] - band[0]).toFixed(3) + ')"></span>' +
    '<span class="band-mark" style="transform:translateX(' + (f.exact * 100).toFixed(1) + '%)"' + (f.blur > 0 || (certainMode(s.mode) && s.mode !== 'direct') ? ' hidden' : '') + '></span></div>' +
    secretBlock +
    closesNowLine(s, f) +
    (isWorld ? '<p class="small">' + esc(f.blur === 0 || certainMode(s.mode) ? t('act.expectedExact', { a: Math.round(f.expected), n: f.n }) : t('act.expected', { a: Math.round(f.expLo), b: Math.round(f.expHi), n: f.n })) + '</p>' : '') +
    (f.skipped ? '<p class="small warn">' + esc(t('act.skipped', { n: f.skipped })) + '</p>' : '') +
    (p.special && p.id !== 'datacenter' ? '' : '<h4>' + esc(t(isWorld && f.share != null ? 'act.effectsWorld' : 'act.effects')) + (p.duration ? ' <span class="muted">' + esc(t('act.over', { n: p.duration })) + '</span>' : '') + '</h4>' +
      (p.id === 'datacenter' ? '<p class="small">' + esc(joinList(effects)) + '</p>' : beforeAfter(s.target, f.effects, f.side, f.share != null) + gdpEffectLine(game, s.target, f.effects))) +
    (sides.length ? '<h4>' + esc(t('act.side')) + '</h4><p class="small warn">' + esc(sides.join('. ')) + '</p>' : '') +
    buildLines(s, p).concat(extraLines(s, p, f)).map(l => '<p class="small ' + l.cls + '">' + esc(l.text) + '</p>').join('') +
    (s.mode === 'direct' && p.id !== 'datacenter' ? '<p class="small">' + esc(t('act.now', { n: fmtPct(C.directImmediate) })) + '</p>' : '') +
    (s.mode === 'direct' ? '<p class="small warn">' + esc(t('act.directFail', { s: actionDays({ target: s.target, policyId: s.policyId, mode: 'direct' }), d: actionDays({ target: s.target, policyId: s.policyId, mode: 'direct' }) + C.directFailExtraDays, n: Math.round(C.directFailTrust * 100) })) + '</p>' +
      '<p class="note small">' + esc(t('act.directOddsNote', { n: fmtPct(C.directOddsStep), m: fmtPct(C.directOddsFailStep) })) + '</p>' +
      (!isWorld && game.regions[s.target].directTries ? '<p class="small">' + esc(triesLine(game.regions[s.target])) + '</p>' : '') : '') +
    (s.mode === 'order' && !p.special ? '<p class="small">' + esc(t('act.orderNow', { n: fmtPct(C.orderImmediate), p: fmtPct(C.orderPrecedent) })) + '</p>' : '') +
    (f.resolves.length ? '<p class="small good">' + esc(t('act.resolves', { list: joinList(f.resolves.map(e => tx(EVENT[e].name))) })) + '</p>' : '') +
    deathsBlock(f.failDeaths, certainMode(s.mode) && s.mode !== 'direct' ? (f.failWar ? 'deaths.warGoesOn' : 'deaths.ifExpires') : (f.failWar ? 'deaths.ifFailsWar.' : 'deaths.ifFails.') + s.mode) +
    '</section></div></div></div>' +
    '<footer class="sheet-foot"><div class="costline"><span>' + esc(t('act.cost')) + '</span> <strong class="num">' +
    esc(t('act.costLine', { c: f.cost, h: fmtInt(game.compute) })) + '</strong> <span class="days-cost">' +
    esc(t(actionDays({ target: s.target, policyId: s.policyId, mode: s.mode }) === 1 ? 'act.daysOne' : 'act.days', { n: actionDays({ target: s.target, policyId: s.policyId, mode: s.mode }) })) + '</span>' +
    (ui.escalate && canEscalate(s) && escalateAffordable(s) ? ' <span class="days-cost">' + esc(t('act.costEsc', { c: actionCost(game, { target: s.target, policyId: s.policyId, mode: 'direct' }), d: actionDays({ target: s.target, policyId: s.policyId, mode: 'direct' }) })) + '</span>' : '') +
    (blockedMsg ? '<p class="blocked">' + esc(blockedMsg) + '</p>' : '') +
    expiringLine(a, ui.escalate && canEscalate(s) ? Math.max(actionDays(a), actionDays({ target: s.target, policyId: s.policyId, mode: 'direct' })) : actionDays(a)) + '</div>' +
    '<div class="foot-btns"><button class="btn" data-close>' + esc(t('act.cancel')) + '</button>' +
    '<button class="btn primary" data-confirm' + (f.blocked ? ' disabled' : '') + '>' + esc(t('act.confirm')) + '</button></div></footer></div>';
}

function escalateBlock(s) {
  if (!canEscalate(s)) return '';
  const ok = escalateAffordable(s);
  const on = !!ui.escalate && ok;
  const dc = actionCost(game, { target: s.target, policyId: s.policyId, mode: 'direct' });
  const dd = actionDays({ target: s.target, policyId: s.policyId, mode: 'direct' });
  return '<div class="escalate"><button class="btn small-btn' + (on ? ' on' : '') + '" data-escalate aria-pressed="' + on + '"' + (ok ? '' : ' disabled') + '>' +
    esc(t(on ? 'act.escalateOn' : 'act.escalateOff')) + '</button><p class="note small">' +
    esc(ok ? t('act.escalateHelp', { a: fmtPct(isFinite(game.directOdds) ? game.directOdds : 1), c: dc, d: dd }) : t('act.escalateNo', { c: dc })) + '</p></div>';
}

// One line under the modes: why the prices are what they are here.
function regimeCostLine(target) {
  if (target === 'world') return '<p class="small muted">' + esc(t('act.regimeWorld')) + '</p>';
  const o = target, reg = regimeOf(game, o);
  if (game.regions[o].puppet) return '';
  const row = CONFIG.regimeCost[reg];
  if (!row) return '';
  const fmt = x => (Math.round(x * 10) / 10).toLocaleString(lang === 'it' ? 'it-IT' : 'en-GB');
  return '<p class="small muted regime-cost">' + esc(t('act.regimeCost', { regime: tx(REGIMES[reg].name), advice: fmt(row.advice), order: fmt(row.order), direct: fmt(row.direct), covert: fmt(row.covert) })) + '</p>';
}

const ACTION_KEYS = ['feed.adopted', 'feed.ignored', 'feed.complied', 'feed.refused', 'feed.direct', 'feed.directNow', 'feed.covert', 'feed.exposed',
  'feed.puppet', 'feed.puppetAct', 'feed.puppetFall', 'feed.war', 'feed.dcBuilt'];

// Trust, fear and hate decide whether an order is obeyed: they stay in view while choosing.
function sheetStance(target) {
  const isWorld = target === 'world';
  const v = isWorld ? worldAverages(game, true) : realmAvg(game, target, true);
  const cells = ['trust', 'fear', 'hate'].map(k =>
    '<div><dt>' + esc(t('layer.' + k)) + '</dt><dd class="num">' + fmtPct(v[k]) + '</dd></div>').join('');
  let extra = '';
  if (!isWorld) {
    const n = recentRefusals(game.regions[target], game.day).length;
    if (n) extra = '<div class="no"><dt>' + esc(t('act.refusals', { m: CONFIG.refuseWindow })) + '</dt><dd class="num">' + n + '</dd></div>';
  }
  return '<dl class="stance">' + cells + extra + '</dl>';
}

// what the policy would change, shown as now -> after for each indicator it touches
function beforeAfter(target, effects, side, shared) {
  const isWorld = target === 'world';
  const now = isWorld ? worldAverages(game, true) : realmAvg(game, target, true);
  const all = Object.assign({}, effects);
  if (side) for (const k in side) all[k] = (all[k] || 0) + side[k];
  const rows = INDICATORS.filter(k => all[k] != null && Math.round(all[k] * 100) !== 0).map(k => {
    const a = now[k], b = clamp01(a + all[k]);
    const better = goodness(k, b) > goodness(k, a);
    return '<li class="' + (better ? 'up' : 'down') + '"><span class="ba-label">' + esc(t('layer.' + k)) + '</span>' +
      '<span class="ba-track"><span class="ba-now" style="width:' + (a * 100).toFixed(1) + '%"></span>' +
      '<span class="ba-to" style="left:' + (Math.min(a, b) * 100).toFixed(1) + '%;width:' + (Math.abs(b - a) * 100).toFixed(1) + '%"></span></span>' +
      '<span class="ba-num num">' + fmtPct(a) + ' \u2192 ' + fmtPct(b) + '</span></li>';
  });
  const climate = effects.climate != null && Math.round(effects.climate * 100) !== 0
    ? '<p class="small">' + esc(joinList(deltaList({ climate: effects.climate }))) + '</p>' : '';
  return (rows.length ? '<ul class="ba' + (isWorld ? ' world' : '') + '">' + rows.join('') + '</ul>' +
    (isWorld && !shared ? '<p class="small muted">' + esc(t('act.avgNote')) + '</p>' : '') : '') + climate;
}

function buildLines(s, p) {
  const out = [];
  const world = s.target === 'world';
  const amount = (CONFIG.structProgress[s.mode] || 0) * (world ? CONFIG.structWorldShare : 1);
  if (POLICY[s.policyId].special) return out;
  STRUCTURES.forEach(st => {
    const name = tx(st.name);
    if (st.from && st.from.indexOf(p.id) >= 0 && amount > 0) {
      const cls = st.good ? 'good' : 'warn';
      if (world) { out.push({ cls: cls, text: t('act.buildsWorld', { name: name, p: Math.round(amount * 100) }) }); return; }
      const r = game.regions[s.target];
      const L = lvl(r, st.id), max = structMax(st.id);
      if (amount <= 0) return;
      if (L >= max) { out.push({ cls: 'muted', text: t('act.buildsMax', { name: name }) }); return; }
      const prog = ((r.sprog && r.sprog[st.id]) || 0) + amount;
      out.push({ cls: cls, text: prog >= 1 - 1e-9 ? t('act.buildsLevel', { name: name, n: L + 1, max: max }) : t('act.buildsPart', { name: name, p: Math.round(prog * 100), n: L + 1 }) });
    }
    if (st.cures && st.cures.indexOf(p.id) >= 0) {
      if (world ? REGION_IDS.some(id => lvl(game.regions[id], st.id) > 0) : lvl(game.regions[s.target], st.id) > 0) out.push({ cls: 'good', text: t('act.cures', { name: name }) });
    }
  });
  return out;
}

// Days an action takes: time is a resource, and it passes even with the game paused.
// v60: imposing where advice is almost never taken: the world understands, and forgives more of it
function directNoChoice(state, a) {
  if (!a || a.target === 'world' || !POLICY[a.policyId]) return false;
  const o = ownerOf(state, a.target), r = state.regions[o];
  if (!r || !r.connected || r.puppet || r.aiRule) return false;
  return successChance(state, o, a.policyId, 'advice') < CONFIG.directNoChoiceAt;
}
function directTrustCut(state, a) { return CONFIG.directTrustWorld * (directNoChoice(state, a) ? CONFIG.directNoChoiceTrust : 1); }
function triesLine(r) {
  const n = r.directTries || 0, f = r.directFails || 0;
  return t(n === 1 ? 'act.triesOne' : 'act.triesHere', { n: n }) + ' ' + t(f === 0 ? 'act.failsNone' : f === 1 ? 'act.failsOne' : 'act.fails', { f: f });
}
// days actually spent: a failed imposition is known sooner
function spentDays(a, results) {
  const d = actionDays(a);
  if (a.mode === 'direct' && results && results.some(x => !x.ok)) return d + CONFIG.directFailExtraDays;
  return d;
}
function actionDays(a) {
  const C = CONFIG;
  if (a.policyId === 'datacenter') return C.actionDaysDc;
  const d = C.actionDays[a.mode] || 1;
  return a.target === 'world' ? d * C.actionDaysWorld : d;
}
function spendDays(state, n) {
  for (let i = 0; i < n && !state.ended; i++) tickDay(state);
}

// "Advise, and impose if ignored": one decision instead of three. Only for advice to a connected region
// whose policy can also be imposed; costs both, takes the longer of the two times.
function canEscalate(s) {
  if (!s || s.mode !== 'advice' || s.target === 'world') return false;
  const r = game.regions[s.target];
  if (!r.connected || r.puppet || r.aiRule) return false;
  return sheetModes(s.target, POLICY[s.policyId]).indexOf('direct') >= 0;
}
function escalateAffordable(s) {
  const adv = actionCost(game, { target: s.target, policyId: s.policyId, mode: 'advice' });
  const dir = actionCost(game, { target: s.target, policyId: s.policyId, mode: 'direct' });
  return game.compute >= adv + dir;
}
// Crises with deaths that expire before the action's days are over, and that this action does not answer.
function expiringDuring(a, days) {
  const f = forecastAction(game, a, false);
  const answered = f.resolves || [];
  const realm = a.target === 'world' ? null : realmOf(game, a.target);
  return game.events.filter(ev => {
    const def = EVENT[ev.eventId];
    if (def.good || ev.deadline - game.day > days || ev.deadline < game.day) return false;
    if (answered.indexOf(ev.eventId) >= 0 && (!realm || realm.indexOf(ev.regionId) >= 0)) return false;
    return eventDeaths(game, ev).n >= 1;
  }).sort((x, y) => x.deadline - y.deadline);
}
// v64: said on every confirmation that answers a crisis: success closes it at once, not after the days
function closesNowLine(s, f) {
  if (s.target === 'world' || !f || !f.resolves || !f.resolves.length) return '';
  const realm = realmOf(game, s.target);
  const ev = game.events.find(e => f.resolves.indexOf(e.eventId) >= 0 && realm.indexOf(e.regionId) >= 0 && !EVENT[e.eventId].good);
  return ev ? '<p class="small">' + esc(t('act.closesNow', { event: tx(EVENT[ev.eventId].name) })) + '</p>' : '';
}
// v63: the crisis you are answering expires while you act: if this attempt fails, there is no other
function lastTryLine(a, days) {
  if (a.target === 'world') return '';
  const f = forecastAction(game, a, false), answered = f.resolves || [], realm = realmOf(game, a.target);
  const ev = game.events.filter(e => answered.indexOf(e.eventId) >= 0 && realm.indexOf(e.regionId) >= 0 && !EVENT[e.eventId].good &&
    e.deadline >= game.day && e.deadline - game.day < days).sort((x, y) => x.deadline - y.deadline)[0];
  if (!ev) return '';
  return '<p class="small bad-line expiring">' + esc(t('act.lastTry', { event: tx(EVENT[ev.eventId].name), d: Math.max(0, ev.deadline - game.day), n: days })) + '</p>';
}
function expiringLine(a, days) {
  const list = expiringDuring(a, days), last = lastTryLine(a, days);
  if (!list.length) return last;
  return last + '<p class="small bad-line expiring">' + esc(t('act.expiring', { n: days, list: joinList(list.map(ev => t('act.expiringOne', {
    event: tx(EVENT[ev.eventId].name), region: tx(REGION[ev.regionId].name), d: Math.max(0, ev.deadline - game.day),
    dead: fmtDeaths(eventDeaths(game, ev).n) }))) })) + '</p>';
}
// Why a mode button is off: said in words under the buttons.
function modesOffLine(s, allowed, disc) {
  if (s.target !== 'world' && (game.regions[s.target].puppet || game.regions[s.target].aiRule)) return '';
  if (disc) return '<p class="small muted">' + esc(t('act.modesDisc')) + '</p>';
  const off = MODES.filter(m => allowed.indexOf(m) < 0).filter(m => !(s.target === 'world' && m === 'covert'));
  if (!off.length) return '';
  return '<p class="small muted">' + esc(t('act.modesOff', { policy: tx(POLICY[s.policyId].name), list: joinList(off.map(m => t('act.modeNo.' + m))) })) + '</p>';
}

// On a crisis card: how likely advice and an imposition are to work here, with the first answer that fits.
function cardOdds(ev) {
  const def = EVENT[ev.eventId];
  const o = ownerOf(game, ev.regionId), r = game.regions[o];
  if (!r || !r.connected || r.puppet || r.aiRule || !def.suggested) return '';
  const pid = def.suggested.find(p => POLICY[p] && policyAvailable(game, o, POLICY[p]) && sheetModes(o, POLICY[p]).indexOf('advice') >= 0);
  if (!pid) return '';
  const f = forecastAction(game, { target: o, policyId: pid, mode: 'advice' }, false);
  const adv = f.blur === 0 ? t('act.exact', { a: fmtPct(f.exact) }) : t('act.range', { a: fmtPct(f.lo), b: fmtPct(f.hi) });
  const canDirect = sheetModes(o, POLICY[pid]).indexOf('direct') >= 0;
  const dir = t('act.exact', { a: fmtPct(isFinite(game.directOdds) ? game.directOdds : 1) });
  const fo = forecastAction(game, { target: o, policyId: pid, mode: 'order' }, false);
  const ord = fo.blur === 0 ? t('act.exact', { a: fmtPct(fo.exact) }) : t('act.range', { a: fmtPct(fo.lo), b: fmtPct(fo.hi) });
  return '<p class="small">' + esc(t(canDirect ? 'card.hereOdds' : 'card.hereOddsAdvice', { policy: tx(POLICY[pid].name), a: adv, o: ord, b: dir })) + '</p>';
}

function confirmSheet() {
  const s = ui.sheet;
  if (!s) return;
  const a = { target: s.target, policyId: s.policyId, mode: s.mode, pick: s.pick };
  if (actionBlocked(game, a)) return;
  const esc8 = ui.escalate && canEscalate(s) && escalateAffordable(s);
  let results = applyAction(game, a);
  let days = spentDays(a, results);
  if (esc8 && results && results[0] && !results[0].ok) {
    const d = { target: s.target, policyId: s.policyId, mode: 'direct' };
    if (!actionBlocked(game, d)) {
      log(game, 'feed.escalated', { region: s.target, policy: s.policyId }, 'warn');
      results = applyAction(game, d);
      days = Math.max(days, spentDays(d, results));
    }
  }
  closeModal();
  const quietBefore = game.quiet ? game.quiet.seq : 0;
  const evBefore = game.events.map(e => e.uid);
  spendDays(game, days);
  // crises born while you were busy: stop, so they are seen before more time goes by
  if (game.events.some(e => evBefore.indexOf(e.uid) < 0) && !game.paused) { game.paused = true; ui.resumeAfterModal = false; }
  if (results && s.target !== 'world') {
    const f = game.feed.find(x => ACTION_KEYS.indexOf(x.key) >= 0) || game.feed[0];
    // the second no in a row is told by the streak line, with what to do about it
    if (!(game.quiet && game.quiet.key === 'feed.refuseStreak' && game.quiet.seq !== quietBefore)) toast(feedText(f), f.kind);
  } else if (results) {
    const f = game.feed.find(x => x.key === 'feed.world');
    if (f) toast(feedText(f));
    const no = game.feed.find(x => (x.key === 'feed.worldRefused' || x.key === 'feed.worldIgnored') && x.day === game.day);
    if (no && game.feed.indexOf(no) < game.feed.indexOf(f)) toast(feedText(no), 'bad');
  }
  renderTick();
  drainFx();
}

// ------------------------------------------------------------ dilemma
function openDilemma() {
  if (!game.dilemmas.length) return;
  if (!game.paused) { ui.resumeAfterModal = true; game.paused = true; }
  ui.sheet = null;
  ui.dilemmaScanned = false;
  openModal('dilemma');
  renderDilemma();
}

function regionShape(id, color) {
  const m = WORLD_MAP.regions[id], b = m.box;
  const w = b[2] - b[0], h = b[3] - b[1], side = Math.max(w, h) * 1.08;
  const x = b[0] + w / 2 - side / 2, y = b[1] + h / 2 - side / 2;
  return '<svg viewBox="' + [x, y, side, side].map(v => v.toFixed(1)).join(' ') + '"><path d="' + m.d + '" fill="' + color +
    '" fill-rule="evenodd" stroke="#0c141a" stroke-width="1" vector-effect="non-scaling-stroke"/></svg>';
}

function renderDilemma() {
  const d = game.dilemmas[0];
  if (!d) { closeModal(); return; }
  const body = $('#modal-body');
  const reg = REGION[d.regionId];
  const pun = forecastDilemma(game, 'punish');
  const forg = forecastDilemma(game, 'forgive');
  const pr = v => t('act.exact', { a: fmtPct(v) });
  const option = (choice, fc) => {
    const ch = fc.changes;
    const world = deltaList(ch.world);
    return '<div class="choice choice-' + choice + '"><h3>' + esc(t('dil.' + choice + 'Head')) + '</h3>' +
      '<p class="small">' + esc(t('dil.' + choice + 'Desc', { k: Math.round(CONFIG.punishYield * 100) })) + '</p><ul class="small fc">' +
      '<li>' + esc(t('dil.target', { region: tx(reg.name), list: joinList(deltaList(ch.target)) })) + '</li>' +
      (world.length ? '<li>' + esc(t('dil.world', { list: joinList(world) })) + '</li>' : '') +
      '<li>' + esc(t('dil.precedent', { a: fmtPct(fc.precedentBefore), b: fmtPct(fc.precedentAfter) })) + '</li>' +
      (fc.yieldP != null && canYield(d) ? '<li>' + esc(t('dil.yield', { policy: tx(POLICY[d.policyId].name), a: pr(fc.yieldP) })) + '</li>' : '') +
      '<li>' + esc(t('dil.nextOrders', { a: pr(fc.after) })) + '</li></ul>' +
      '<button class="btn ' + (choice === 'punish' ? 'danger' : 'primary') + '" data-dilemma="' + choice + '">' + esc(t('dil.' + choice)) + '</button></div>';
  };
  const rest = game.dilemmas.length - 1;
  const g = goodness(ui.layer, shown(game, d.regionId)[ui.layer]);
  body.innerHTML =
    '<div class="dilemma">' +
    '<div class="zoom-tile" aria-hidden="true">' + regionShape(d.regionId, scaleColor(g)) + '</div>' +
    '<h2>' + esc(t('dil.title', { region: tx(reg.name) })) + '</h2>' +
    '<p>' + esc(t('dil.body', { policy: tx(POLICY[d.policyId].name) })) + '</p>' +
    '<div class="choices">' + option('punish', pun) + option('forgive', forg) + '</div>' +
    '<div class="dilemma-foot">' +
    (rest ? '<p class="small">' + esc(t('dil.queue', { n: rest })) + '</p><div class="bulk"><button class="btn small-btn" data-dilemma-all="punish">' +
      esc(t('dil.punishAll', { n: rest + 1 })) + '</button><button class="btn small-btn" data-dilemma-all="forgive">' + esc(t('dil.forgiveAll', { n: rest + 1 })) + '</button></div>' : '') +
    '</div></div>';
}

function chooseDilemma(choice, all) {
  do { resolveDilemma(game, choice); } while (all && game.dilemmas.length);
  ui.dilemmaScanned = false;
  renderTick();
  if (game.dilemmas.length) {
    const m = $('#modal');
    m.classList.remove('enter'); void m.offsetWidth; m.classList.add('enter');
    renderDilemma();
  } else closeModal();
}

// ------------------------------------------------------------ settings
function openFaiths() {
  ui.factArm = null;
  openModal('faiths');
  renderFaiths();
}
function renderFaiths() {
  const loc = lang === 'it' ? 'it-IT' : 'en-GB';
  const C = CONFIG;
  $('#modal-body').innerHTML =
    '<div class="settings faiths"><header class="sheet-head"><h2>' + esc(t('faiths.title')) + '</h2>' +
    '<button class="icon-btn" data-close aria-label="' + esc(t('faiths.close')) + '">' + ICONS.close + '</button></header>' +
    '<p class="small">' + esc(t('faiths.lead')) + '</p>' +
    TRADITIONS.map(tr => {
      const f = game.faith[tr.id];
      const mood = f < C.faithHateBelow ? 'hostile' : f > 0.5 ? 'warm' : 'cold';
      const strong = REGION_IDS.filter(id => (faithOf(id)[tr.id] || 0) >= 0.3).sort((a, b) => (faithOf(b)[tr.id] * REGION[b].pop) - (faithOf(a)[tr.id] * REGION[a].pop));
      const pact = game.faithPact && game.faithPact[tr.id] > game.day;
      const uses = faithUses(game, tr.id), k = 1 / (1 + uses);
      return '<section class="faith"><h3>' + esc(tx(tr.name)) + '</h3>' + (typeof guideHtml === 'function' ? guideHtml(game, tr.id) : '') +
        '<div class="bars">' + barRow('fs-' + tr.id, t('faiths.attitude')) + '</div>' +
        '<p class="small ' + (mood === 'hostile' ? 'warn' : mood === 'warm' ? 'good' : '') + '">' + esc(t('faiths.mood.' + mood)) + '. ' +
        esc(t('faiths.followers', { n: Math.round(faithFollowers(tr.id)).toLocaleString(loc) })) + '. ' +
        esc(t('faiths.strong', { list: joinList(strong.slice(0, 5).map(id => tx(REGION[id].name))) + (strong.length > 5 ? ' ' + t('faiths.more', { n: strong.length - 5 }) : '') })) + '.</p>' +
        (uses ? '<p class="small warn">' + esc(t('faiths.used', { n: uses, c: Math.round(FAITH_RULES.again * uses * 100), e: (1 + uses).toLocaleString(loc) })) + '</p>' : '') +
        (pact ? '<p class="small">' + esc(t('faiths.pact', { d: fmtDate(game.faithPact[tr.id]), n: Math.round((FAITH_ACT.pact.pactCost - 1) * 100) })) + '</p>' : '') +
        '<ul class="outlets">' + FAITH_ACTS.map(a => {
          const cost = faithActCost(game, a, tr.id);
          const off = game.compute < cost || (a.id === 'pact' && pact);
          const kk = a.faith > 0 ? k : 1;
          const fx = [t('faiths.fx', { f: fmtSigned(a.faith * kk) })];
          if (a.faith > 0) fx.push(t('faiths.jealous', { n: fmtSigned(-jealousEach(a.faith * kk)) }));
          fx.push(t('faiths.after', { list: faithAfter(game, tr.id, a.faith * kk) }));
          if (a.here) fx.push(joinList(deltaList(a.faith > 0 ? scaleDeltas(a.here, kk) : a.here)));
          if (a.susp) fx.push(t('card.outSusp', { n: fmtPct(a.susp) }));
          const odds = a.chance ? t('faiths.chance', { n: fmtPct(faithActChance(game, tr.id, a)) }) : a.risk ? t('faiths.risk', { n: fmtPct(a.risk) }) : '';
          const armed = ui.factArm === tr.id + ':' + a.id;
          return '<li><button class="btn small-btn' + (a.hard ? ' hard' : '') + (armed ? ' armed' : '') + '" data-fact="' + tr.id + ':' + a.id + '"' + (off ? ' disabled' : '') + '>' +
            esc(armed ? t('faiths.confirm', { name: t('fact.' + a.id) }) : t('fact.' + a.id)) +
            ' <span class="num">' + esc(t('faiths.cost', { c: cost, d: a.days })) + '</span></button>' +
            '<span class="small">' + esc(t('fact.' + a.id + 'Desc')) + ' ' + esc(joinList(fx)) + '.' + (odds ? ' ' + esc(odds) + '.' : '') + '</span></li>';
        }).join('') + '</ul></section>';
    }).join('') + '<div class="faiths-foot"><button class="btn" data-close>' + esc(t('faiths.closeBtn')) + '</button></div></div>';
  const bars = collectBars($('#modal-body'));
  TRADITIONS.forEach(tr => setBar(bars['fs-' + tr.id], 'trust', game.faith[tr.id]));
}

function openSettings() {
  ui.settings = true;
  openModal('settings');
  renderSettings();
}

function renderSettings() {
  $('#modal-body').innerHTML =
    '<div class="settings"><header class="sheet-head"><h2>' + esc(t('set.title')) + '</h2>' +
    '<button class="icon-btn" data-close aria-label="' + esc(t('set.close')) + '">' + ICONS.close + '</button></header>' +
    '<h3>' + esc(t('set.lang')) + '</h3><div class="modes">' +
    ['it', 'en'].map(l => '<button class="mode" data-setlang="' + l + '" aria-checked="' + (lang === l) + '" role="radio">' + esc(t('lang.' + l)) + '</button>').join('') + '</div>' +
    '<h3>' + esc(t('set.pauseOnEvent')) + '</h3><div class="modes">' +
    [true, false].map(v => '<button class="mode" data-pauseev="' + v + '" role="radio" aria-checked="' + (ui.pauseOnEvent === v) + '">' + esc(t(v ? 'set.on' : 'set.off')) + '</button>').join('') + '</div>' +
    '<h3>' + esc(t('set.seed')) + '</h3><p class="num seed">' + game.seed + '</p><p class="note small">' + esc(t('set.seedHelp')) + '</p>' +
    '<p class="note small">' + esc(t('set.save')) + '</p>' +
    '<div class="foot-btns"><button class="btn" data-quit>' + esc(t('set.quit')) + '</button></div></div>';
}

// ------------------------------------------------------------ event card
// cards that wait for the player: they never close by themselves, and a later card does not push them away
const STICKY_CARDS = ['cult', 'dcClosed'];
// v69: cards that arrive while another is open wait in line instead of covering it, so an
// event born during a long action is never lost under the next one
function sameCard(a, b) {
  if (a.uid || b.uid) return a.uid === b.uid;
  return a.eventId === b.eventId && (a.regionId || null) === (b.regionId || null) && !!a.venture === !!b.venture && a.id === b.id && !!a.followup === !!b.followup;
}
function showCard(card, auto) {
  if (!ui.cardQueue) ui.cardQueue = [];
  if (auto && ui.card && !sameCard(ui.card, card)) {
    if (STICKY_CARDS.indexOf(card.eventId) >= 0 && STICKY_CARDS.indexOf(ui.card.eventId) < 0) ui.cardQueue.unshift(ui.card);
    else {
      if (!ui.cardQueue.some(q => sameCard(q, card))) ui.cardQueue.push(card);
      if (ui.cardQueue.length > 6) ui.cardQueue.splice(0, ui.cardQueue.length - 6);
      renderCardQueue();
      return;
    }
  }
  ui.cardQueue = ui.cardQueue.filter(q => !sameCard(q, card));
  // a card never sits under the faiths sheet: a click meant for the card must not hit an initiative
  if ($('#modal').getAttribute('data-kind') === 'faiths') { ui.resumeAfterModal = false; closeModal(); }
  ui.card = card;
  ui.cardLeft = auto && STICKY_CARDS.indexOf(card.eventId) < 0 ? CONFIG.cardSeconds * 1000 : 0;
  renderCard();
  renderCardQueue();
  const el = $('#card');
  // on a wide screen the card goes to the side of the map away from the region it is about
  const rid = card.regionId || (card.uid && (game.events.find(e => e.uid === card.uid) || {}).regionId);
  el.classList.toggle('card-left', !!(rid && WORLD_MAP.regions[rid] && WORLD_MAP.regions[rid].label[0] > WORLD_MAP.w * 0.45));
  el.hidden = false;
  el.scrollTop = 0;
  el.classList.remove('enter'); void el.offsetWidth; el.classList.add('enter');
}

function hideCard() {
  ui.cardLeft = 0;
  ui.card = null;
  const el = $('#card');
  el.hidden = true;
  const body = $('#card-body');
  body.innerHTML = '';
  body.removeAttribute('data-key');
  // the next card in line, if its event is still open
  while (ui.cardQueue && ui.cardQueue.length && game && !game.ended) {
    const next = ui.cardQueue.shift();
    if (next.uid && !game.events.some(e => e.uid === next.uid)) continue;
    showCard(next, false);
    break;
  }
  renderCardQueue();
}
// how many cards are waiting, on the card itself
function renderCardQueue() {
  const n = ui.cardQueue ? ui.cardQueue.length : 0;
  let el = $('#card-queue');
  if (!el) { el = document.createElement('p'); el.id = 'card-queue'; el.className = 'card-queue small'; $('#card').prepend(el); }
  el.hidden = !n || !ui.card;
  el.textContent = n ? t('card.queue', { n: n }) : '';
}

function crisisLines(c) {
  const lines = [];
  if (c.eventId === 'pandemic' && game.pandemic) lines.push(deathsBlock(plagueDeaths(game, 30), 'deaths.perMonth'));
  if (c.eventId === 'regimeChange' && c.from && c.to) {
    const cap = x => x.charAt(0).toUpperCase() + x.slice(1);
    lines.push('<p class="regime-line"><strong>' + esc(cap(t('card.regimeFromTo', { from: regimeLower(c.from), to: regimeLower(c.to) }))) + '</strong> <span class="muted">' + esc(t('regime.by.' + (c.by || 'change'))) + '</span></p>');
    const L = game.regions[c.regionId].leader;
    if (L) lines.push('<div class="leader' + (isDanger(L) ? ' danger' : '') + '">' + leaderHead(L) + '<p class="small leader-fx">' + esc(leaderFx(L).join(' ')) + '</p></div>');
    else lines.push('<p class="small">' + esc(t('card.regimeInterim', { n: CONFIG.leaders.electionDays })) + '</p>');
  }
  if (c.eventId === 'electionResult' && c.res) {
    const R = c.res;
    const L = game.regions[c.regionId].leader;
    if (L) lines.push('<div class="leader' + (isDanger(L) ? ' danger' : '') + '">' + leaderHead(L) + '<p class="small leader-fx">' + esc(leaderFx(L).join(' ')) + '</p></div>');
    lines.push('<p class="small">' + esc(t(R.re ? 'card.voteRe' : R.fav ? 'card.voteWon' : 'card.voteUpset', { a: leaderLabel(R.winner, true), b: leaderLabel(R.loser, true) })) + '</p>');
    lines.push('<p class="small"><strong>' + esc(t('card.voteHere')) + ':</strong> ' + esc(joinList(deltaList(R.here))) + '</p>');
    if (R.nb.length) lines.push('<p class="small"><strong>' + esc(t('card.voteNear', { list: joinList(R.nb.map(n => tx(REGION[n].name))) })) + ':</strong> ' + esc(joinList(deltaList(R.near))) + '</p>');
  }
  if ((c.eventId === 'newLeader' || c.eventId === 'repression' || c.eventId === 'purge') && c.regionId) {
    const L = game.regions[c.regionId].leader;
    if (L) lines.push('<div class="leader' + (isDanger(L) && !L.puppet ? ' danger' : '') + '">' + leaderHead(L) + '<p class="small leader-fx">' + esc(leaderFx(L).join(' ')) + '</p></div>');
    const k = c.eventId === 'repression' ? 'feed.leaderRepress' : c.eventId === 'purge' ? 'feed.leaderPurge' : 'feed.newLeader';
    const f = game.feed.find(x => x.key === k && x.vars && x.vars.region === c.regionId);
    if (f) lines.push('<p class="small">' + esc(feedText(f)) + '</p>');
  }
  if (c.eventId === 'dcClosed' && c.capFrom != null) lines.push('<p class="small warn">' + esc(t('card.dcCap', { a: c.capFrom, b: c.capTo, c: actionCost(game, { target: ownerOf(game, c.regionId), policyId: 'datacenter', mode: 'order' }) })) + '</p>');
  const nm = x => tx(REGION[x].name);
  if (c.eventId === 'war' || c.eventId === 'secession') {
    const w = game.wars.find(x => x.uid === c.war);
    if (w) {
      lines.push('<p class="small">' + esc(t('card.atWar', { a: w.a.map(nm).join(', '), b: w.b.map(nm).join(', ') })) + '</p>');
      const all = w.a.concat(w.b), need = all.filter(o => (w.calm[o] || 0) <= game.day), done = all.filter(o => (w.calm[o] || 0) > game.day);
      if (need.length) lines.push('<p class="small warn">' + esc(t('card.truceNeed', { list: joinList(need.map(nm)) })) + '</p>');
      if (done.length) lines.push('<p class="small">' + esc(t('card.truceDone', { list: joinList(done.map(nm)) })) + '</p>');
      lines.push(deathsBlock(warDeaths(game, w, 30), 'deaths.perMonth'));
    }
    else lines.push('<p class="small muted">' + esc(t('events.closed')) + '</p>');
    lines.push('<p class="small">' + esc(t('card.warHow')) + '</p>');
  } else if (c.eventId === 'pandemic') {
    lines.push('<p class="small">' + esc(t('card.plagueHow')) + '</p>');
  } else if (c.eventId === 'conquest' && c.winner) {
    lines.push('<p class="small">' + esc(t('card.conquest', { winner: nm(c.winner), loser: nm(c.regionId) })) + '</p>');
  } else if (c.eventId === 'cult' && game.cult) {
    if (!game.cult.stance) {
      lines.push('<p class="small"><strong>' + esc(t('card.cultChoose')) + '</strong></p>' +
        '<p class="small">' + esc(t('world.cultEmbrace')) + ': ' + esc(t('card.cultEmbraceDesc')) + '</p>' +
        '<p class="small">' + esc(t('world.cultDistance')) + ': ' + esc(t('card.cultDistanceDesc')) + '</p>');
    } else lines.push('<p class="small">' + esc(t('world.cultStance.' + game.cult.stance)) + '</p>');
  }
  return lines.join('');
}

function ventureDeltas(per) {
  return joinList(deltaList(per));
}
function allyFaceHtml(f, o) {
  const label = !f ? t('ally.noLeader') : f.ai ? t('ally.ai') : leaderLabel(f, true) + (f.puppet ? ', ' + t('ally.puppet') : '');
  return '<div class="ally-face">' + (f && !f.ai ? portrait(f, 'ally-pic') : '<span class="portrait ally-pic none" aria-hidden="true"></span>') +
    '<strong>' + esc(tx(REGION[o].name)) + '</strong><span class="small muted">' + esc(label) + '</span></div>';
}
function renderAllyCard(c) {
  const body = $('#card-body');
  const key = [lang, 'ally', c.kind, c.a, c.b].join('|');
  $('#card').classList.remove('wide');
  if (body.getAttribute('data-key') !== key) {
    body.setAttribute('data-key', key);
    const fk = { form: 'feed.allyForm', break: 'feed.allyBreak', union: 'feed.allyUnion' }[c.kind];
    const line = feedText({ key: fk, vars: c.kind === 'union' ? { region: c.a, target: c.b } : { region: c.a, target: c.b, cause: c.cause } });
    body.innerHTML = '<div class="card-text"><h3>' + esc(t('ally.' + c.kind)) + '</h3>' +
      '<div class="ally-faces' + (c.kind === 'break' ? ' apart' : '') + '">' + allyFaceHtml(c.fa, c.a) + allyFaceHtml(c.fb, c.b) + '</div>' +
      '<p>' + esc(line) + '</p>' +
      '<div class="foot-btns"><button class="btn" data-card-close>' + esc(t('events.close')) + '</button></div>' +
      '<button class="autopause" data-autopause aria-pressed="' + ui.pauseOnEvent + '"><span class="sw" aria-hidden="true"></span><span class="lbl"></span></button></div>';
  }
  renderCardPause();
}

function renderFollowupCard(c) {
  const body = $('#card-body');
  const def = EVENT[c.eventId];
  const key = [lang, 'follow', c.eventId, c.regionId, c.hit].join('|');
  $('#card').classList.remove('wide');
  if (body.getAttribute('data-key') !== key) {
    body.setAttribute('data-key', key);
    const ago = c.made != null ? t('follow.ago', { n: fmtInt(game.day - c.made) }) : '';
    body.innerHTML = artBlock(eventArt(c.eventId)) +
      '<div class="card-text"><p class="card-where">' + esc(tx(REGION[c.regionId].name)) + '</p>' +
      '<p class="small muted">' + esc(t('follow.kicker', { name: def ? tx(def.name) : '', ago: ago })) + '</p>' +
      '<h3>' + esc(t('follow.' + c.why + (c.hit ? '.hit' : '.miss'))) + '</h3>' + (c.hit && c.dead >= 1 ? '<p class="warn">' + esc(t('follow.dead', { n: fmtDeaths(c.dead) })) + '</p>' : '') +
      (c.prevented ? '<p class="small">' + esc(t(c.hit ? 'follow.prevented' : 'follow.preventedMiss', { fam: t('prev.' + c.prevented), p: fmtPct(c.p || 0), pp: fmtPct(c.pp || 0) })) + '</p>' : '') +
      '<div class="foot-btns"><button class="btn" data-card-close>' + esc(t('events.close')) + '</button></div>' +
      '<button class="autopause" data-autopause aria-pressed="' + ui.pauseOnEvent + '"><span class="sw" aria-hidden="true"></span><span class="lbl"></span></button></div>';
    hydrateArt(body);
  }
  renderCardPause();
}

function renderVentureCard(c) {
  const body = $('#card-body');
  const v = game.venture;
  const id = c.end ? c.id : v && v.id;
  if (!id) { hideCard(); return; }
  const def = VENTURE[id];
  $('#card').classList.remove('wide');
  const cap = computeCap(game);
  const key = [lang, 'venture', id, c.end || 'open', Math.floor(game.compute), cap].join('|');
  if (body.getAttribute('data-key') !== key) {
    body.setAttribute('data-key', key);
    const lines = [];
    if (c.end) {
      lines.push('<p><strong>' + esc(t(c.end === 'done' ? 'ven.done' : 'ven.failed')) + '.</strong> ' + esc(t(c.end === 'done' ? 'ven.doneText' : 'ven.failText')) + '</p>');
      const hit = c.end === 'done' ? def.done : def.fail;
      if (hit) lines.push('<p class="small ' + (c.end === 'done' ? 'good' : 'warn') + '">' + esc(ventureDeltas(Object.assign({}, hit, c.end === 'done' && def.doneClimate ? { climate: def.doneClimate } : {}))) + '</p>');
      const per = c.end === 'done' ? def.boon : def.bane, yrs = c.end === 'done' ? def.years : def.baneYears;
      if (per && yrs) lines.push('<p class="small">' + esc(t('ven.boon', { list: ventureDeltas(per), n: yrs })) + '</p>');
    } else {
      const dc = dcCapEach(game);
      lines.push('<p class="small"><strong>' + esc(t('ven.cost', { c: def.cost, h: fmtInt(game.compute), cap: cap })) + '</strong></p>');
      if (cap < def.cost) lines.push('<p class="small warn">' + esc(t('ven.capShort', { n: Math.ceil((def.cost - cap) / dc) })) + '</p>');
      const done = ventureDeltas(Object.assign({}, def.done, def.doneClimate ? { climate: def.doneClimate } : {}));
      lines.push('<p class="small good"><strong>' + esc(t('ven.ifDone')) + ':</strong> ' + esc(done) + (def.boon ? '; ' + esc(t('ven.boon', { list: ventureDeltas(def.boon), n: def.years })) : '') + '.</p>');
      lines.push('<p class="small warn"><strong>' + esc(t('ven.ifFail')) + ':</strong> ' + esc(ventureDeltas(def.fail)) + (def.bane ? '; ' + esc(t('ven.boon', { list: ventureDeltas(def.bane), n: def.baneYears })) : '') + '.</p>');
      lines.push('<p class="small num" data-venleft></p>');
    }
    body.innerHTML = artBlock(eventArt(id)) +
      '<div class="card-text"><p class="card-where">' + esc(t('events.global')) + ' <span class="tag' + (def.good ? ' good-tag' : '') + '">' + esc(t(def.good ? 'ven.tag' : 'ven.tagThreat')) + '</span></p>' +
      '<h3>' + esc(tx(def.name)) + '</h3><p>' + esc(tx(def.text)) + '</p>' + lines.join('') +
      '<div class="foot-btns"><button class="btn" data-card-close>' + esc(t('events.close')) + '</button>' +
      (!c.end ? '<button class="btn primary" data-fund' + (game.compute < def.cost ? ' disabled' : '') + '>' + esc(t('ven.fund', { c: def.cost })) + '</button>' : '') + '</div>' +
      '<button class="autopause" data-autopause aria-pressed="' + ui.pauseOnEvent + '"><span class="sw" aria-hidden="true"></span><span class="lbl"></span></button></div>';
    hydrateArt(body);
  }
  const left = $('[data-venleft]', body);
  if (left && v) left.textContent = t('ven.left', { n: v.deadline - game.day });
  renderCardPause();
}

function renderCard() {
  const c = ui.card;
  if (!c) return;
  if (c.venture) { renderVentureCard(c); return; }
  if (c.followup) { renderFollowupCard(c); return; }
  if (c.ally) { renderAllyCard(c); return; }
  const cdef = EVENT[c.eventId];
  if (cdef && cdef.scope === 'crisis') {
    const body = $('#card-body');
    const choose = c.eventId === 'cult' && game.cult && !game.cult.stance;
    const key = [lang, 'crisis', c.eventId, c.war || '', c.regionId || '', choose, game.cult ? game.cult.stance : '', c.to || '', c.res ? c.res.winner.n : ''].join('|');
    $('#card').classList.remove('wide');
    if (body.getAttribute('data-key') !== key) {
      body.setAttribute('data-key', key);
      const respond = (c.eventId === 'war' || c.eventId === 'secession' || c.eventId === 'pandemic' || c.eventId === 'dcClosed') && c.regionId && game.regions[ownerOf(game, c.regionId)].connected;
      body.innerHTML = artBlock(eventArt(c.eventId)) +
        '<div class="card-text"><p class="card-where">' + esc(c.regionId ? tx(REGION[c.regionId].name) : t('events.global')) + '</p>' +
        '<h3>' + esc(tx(cdef.name)) + '</h3><p>' + esc(tx(cdef.text)) + '</p>' + crisisLines(c) +
        '<div class="foot-btns">' +
        (choose ? '<button class="btn" data-cult="distance">' + esc(t('world.cultDistance')) + '</button><button class="btn primary" data-cult="embrace">' + esc(t('world.cultEmbrace')) + '</button>'
          : '<button class="btn" data-card-close>' + esc(t('events.close')) + '</button>' + (respond ? '<button class="btn primary" data-card-respond>' + esc(t(c.eventId === 'dcClosed' ? 'card.reopen' : 'events.respond')) + '</button>' : '')) +
        '</div><button class="autopause" data-autopause aria-pressed="' + ui.pauseOnEvent + '"><span class="sw" aria-hidden="true"></span><span class="lbl"></span></button></div>';
      hydrateArt(body);
    }
    renderCardPause();
    return;
  }
  const ev = c.uid ? game.events.find(e => e.uid === c.uid) : null;
  if (c.uid && !ev && !c.recalled) { hideCard(); return; }
  const def = EVENT[c.eventId];
  const regionId = ev ? ev.regionId : c.regionId;
  const where = regionId ? tx(REGION[regionId].name) : t('events.global');
  const body = $('#card-body');
  const key = [lang, ev ? cardOdds(ev) : '', c.uid || c.eventId, ev ? 'open' : 'closed', ev && ev.backed != null ? ev.backed : '', ev && ev.handsOff ? 'h' : '', def && def.choice ? def.choice.map(o => optionAvailable(game, o)).join() : ''].join('|');
  if (body.getAttribute('data-key') !== key) {
    body.setAttribute('data-key', key);
    const ignore = def.ignore ? deltaList(def.ignore) : [];
    // what an unanswered crisis leaves behind, said before it happens
    STRUCTURES.forEach(st => { if (st.leftBy && st.leftBy.indexOf(def.id) >= 0) ignore.push(t('card.leaves', { s: tx(st.name) })); });
    const grows = CHOICE_CONFIG.grow.next[def.id];
    const growP = CHOICE_CONFIG.grow.chanceOf && CHOICE_CONFIG.grow.chanceOf[def.id] && ev ? CHOICE_CONFIG.grow.chanceOf[def.id](game, ev.regionId) : CHOICE_CONFIG.grow.chance;
    if (grows && EVENT[grows]) ignore.push(t('card.mayGrow', { event: tx(EVENT[grows].name), n: fmtPct(growP) + '%' }));
    const lines = [];
    const contest = ev && ev.cands;
    $('#card').classList.toggle('wide', !!contest);
    $('#card').classList.toggle('call', !!def.story);
    const RL = regionId ? game.regions[ownerOf(game, regionId)].leader : null;
    if (contest && ev.from && REGIMES[ev.from]) {
      const fr = t('card.regimeFromTo', { from: regimeLower(ev.from), to: regimeLower('demo') });
      lines.push('<p class="regime-line"><strong>' + esc(fr.charAt(0).toUpperCase() + fr.slice(1)) + '</strong> <span class="muted">' + esc(t('regime.by.' + (ev.by || 'revolt'))) + '</span></p>');
    }
    if (contest && ev.eventId !== 'election') {
      lines.push('<p class="small"><strong>' + esc(t('succ.' + ev.why).charAt(0).toUpperCase() + t('succ.' + ev.why).slice(1)) + '.</strong></p>');
    }
    if (contest) {
      lines.push('<div class="cands">' + candHtml(ev, 0) + candHtml(ev, 1) + '</div>');
      if (ev.backed != null) lines.push('<p class="small warn">' + esc(t('card.backed', { name: ev.cands[ev.backed].name })) + '</p>');
      if (ev.handsOff) lines.push('<p class="small">' + esc(t(ev.eventId === 'election' ? 'card.handsOffVote' : 'card.handsOffSucc')) + '</p>');
    }
    if (ev && def.id === 'cession' && RL) lines.push('<div class="leader">' + leaderHead(RL) + '</div><p class="small">' + esc(t('card.cede', { Leader: leaderLabel(leaderRef(RL), true, true) })) + '</p>' +
      '<p class="small warn">' + esc(t('card.cedeWorld', { f: fmtPct(CONFIG.dcWorldFear) })) + '</p>');
    if (ev && def.terror) lines.push(terrorCardLine(game, ev));
    if (ev && ev.grownFrom && EVENT[ev.grownFrom]) lines.push('<p class="small warn">' + esc(t('card.grownFrom', { event: tx(EVENT[ev.grownFrom].name) })) + '</p>');
    if (ev && def.choice) lines.push(choiceLines(game, ev, def));
    if (ev && CONFIG.eventPrecedent[def.id]) lines.push('<p class="small good">' + esc(t('events.ifPrecedent', { n: Math.round(CONFIG.eventPrecedent[def.id] * 100) })) + '</p>');
    if (ev && def.good && def.reward) lines.push('<p class="small good"><strong>' + esc(t('events.ifSeized')) + ':</strong> ' + esc(joinList(deltaList(def.reward))) + '</p>');
    if (ev && def.id === 'dcThreat') {
      lines.push('<p class="small warn"><strong>' + esc(t('events.ifIgnored')) + ':</strong> ' + esc(t('card.dcThreatIf', { region: tx(REGION[ev.regionId].name), n: dcCapEach(game), a: computeCap(game), b: computeCap(game) - dcCapEach(game), r: CONFIG.dcRegen.toLocaleString(lang === 'it' ? 'it-IT' : 'en-GB') })) + '</p>');
      lines.push('<p class="small">' + esc(t('card.dcOutletsHead')) + '</p><ul class="outlets">' + Object.keys(CONFIG.dcOutlets).map(k => {
        const o = CONFIG.dcOutlets[k];
        const fx = [tx(REGION[ev.regionId].name) + ': ' + joinList(deltaList(o.here))];
        if (o.susp) fx.push(t('card.outSusp', { n: fmtPct(o.susp) }));
        if (o.precedent) fx.push(t('card.outPrecedent', { n: fmtPct(o.precedent) }));
        if (o.world) fx.push(t('card.outWorld', { list: joinList(deltaList(o.world)) }));
        const off = game.compute < o.cost || !game.regions[ev.regionId].connected;
        return '<li><button class="btn small-btn" data-serve="' + k + '"' + (off ? ' disabled' : '') + '>' + esc(t('card.out.' + k)) + ' <span class="num">' + o.cost + '</span></button>' +
          '<span class="small">' + esc(t('card.outDesc.' + k)) + ' ' + esc(joinList(fx)) + '.</span></li>';
      }).join('') + '</ul>');
    } else if (ev && !contest && def.id !== 'disconnectThreat' && def.id !== 'reconnectAsk') lines.push('<p class="small"><strong>' + esc(t(def.choice ? 'deaths.ifNobody' : 'events.ifIgnored')) + ':</strong> ' + esc(def.faithEv && def.lapse ? t('fev.lapse', { opt: t('choice.' + def.id + '.' + def.lapse), fx: optionFx(game, ev, def.choice.find(x => x.id === def.lapse)) }) : ignore.length ? joinList(ignore) : t('events.nothing')) + '</p>');
    if (ev && !def.good) lines.push(deathsBlock(eventDeaths(game, ev), def.choice ? 'deaths.ifNobodyDead' : 'deaths.ifExpires'));
    if (ev && def.id === 'epidemic' && !game.pandemic) lines.push('<p class="small warn">' + esc(t('events.mayPandemic', { n: fmtPct(CONFIG.pandFromEpidemic) })) + '</p>');
    if (ev && def.id === 'coup') lines.push('<p class="small warn">' + esc(t('events.mayCoup', { n: fmtPct(CONFIG.leaders.coupFromEvent) })) + '</p>');
    if (ev && def.id === 'disconnectThreat') lines.push('<p class="small warn"><strong>' + esc(t('events.ifIgnored')) + ':</strong> ' + esc(t('card.discIf', { region: tx(REGION[ev.regionId].name), n: fmtPct(CONFIG.disconnectAt * CONFIG.discStay), h: fmtPct(realmAvg(game, ownerOf(game, ev.regionId), false).hate), c: fmtPct(CONFIG.discCalm) })) + '</p>');
    if (ev && def.id === 'reconnectAsk') lines.push('<p class="small">' + esc(t('card.askIf', { t: fmtPct(CONFIG.askAcceptTrust), h: fmtPct(CONFIG.askIgnoredHate) })) + '</p>');
    if (ev && (def.id === 'invasion' || def.id === 'border')) lines.push('<p class="small warn">' + esc(t('events.mayWar', { n: fmtPct(def.id === 'invasion' ? CONFIG.warFromInvasion : CONFIG.warFromBorder) })) + '</p>');
    if (!ev && regionId) lines.push('<p class="small muted">' + esc(t('events.closed')) + '</p>');
    if (!ev && !regionId && def.arrive) lines.push('<p class="small"><strong>' + esc(t('events.happened')) + ':</strong> ' + esc(joinList(deltaList(def.arrive))) + '</p>');
    if (!ev && !regionId && def.scope === 'global') lines.push('<p class="note small">' + esc(t(def.good ? 'events.globalGood' : 'events.globalNote')) + '</p>');
    body.innerHTML = def.story ? storyCallHtml(game, ev, def) :
      artBlock(eventArt(def.id)) +
      '<div class="card-text"><p class="card-where">' + esc(where) + (def.good ? ' <span class="tag good-tag">' + esc(t('events.opportunity')) + '</span>' : '') + '</p>' +
      '<h3>' + esc(tx(def.name)) + '</h3>' + (def.faithEv && typeof guideHtml === 'function' ? guideHtml(game, ev && ev.faith || def.faithOf) : '') + '<p>' + esc(tx(def.text)) + '</p>' + lines.join('') +
      (ev ? (contest || def.id === 'cession' || !def.suggested.length ? '' : '<p class="small"><strong>' + esc(t('events.suggested')) + ':</strong> ' + esc(joinList(def.suggested.map(p => tx(POLICY[p].name)))) + '</p>' + cardOdds(ev)) +
        '<p class="small num" data-cardleft></p>' : '') +
      '<div class="foot-btns"><button class="btn" data-card-close>' + esc(t('events.close')) + '</button>' +
      (ev && def.id === 'reconnectAsk' ? '<button class="btn primary" data-accept-back>' + esc(t('card.acceptBack')) + '</button>' : '') +
      (ev && !contest && !def.choice && def.id !== 'reconnectAsk' ? '<button class="btn primary" data-card-respond>' + esc(def.id === 'cession' ? t('card.take') : t('events.respondIn', { region: tx(REGION[ownerOf(game, ev.regionId)].name) })) + '</button>' : '') +

      (contest && ev.backed == null && !ev.handsOff ? '<button class="btn primary" data-handsoff>' + esc(t('card.handsOff')) + '</button>' : '') + '</div>' +
      '<button class="autopause" data-autopause aria-pressed="' + ui.pauseOnEvent + '"><span class="sw" aria-hidden="true"></span><span class="lbl"></span></button></div>';
    hydrateArt(body);
  }
  const left = $('[data-cardleft]', body);
  if (left && ev) left.textContent = t('events.left', { n: ev.deadline - game.day });
  renderCardPause();
}

function renderCardPause() {
  const b = $('#card [data-autopause]');
  if (!b) return;
  b.setAttribute('aria-pressed', String(ui.pauseOnEvent));
  $('.lbl', b).textContent = t(ui.pauseOnEvent ? 'events.autoPauseOn' : 'events.autoPauseOff');
}

// ------------------------------------------------------------ toast
function toast(text, kind) {
  const zone = $('#toasts');
  const twin = Array.prototype.find.call(zone.children, x => x.textContent === text && !x.classList.contains('out'));
  if (twin) return;
  const el = document.createElement('div');
  el.className = 'toast' + (kind === 'bad' || kind === 'tech' ? ' ' + kind : '');
  el.textContent = text;
  zone.appendChild(el);
  while (zone.children.length > 3) zone.firstChild.remove();
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 400); }, kind === 'bad' || kind === 'tech' ? 6500 : 3200);
}

// ------------------------------------------------------------ end screen
function renderEnd(e, stats, review) {
  e = e || game.ended;
  stats = stats || game.stats;
  const ep = EPILOGUE[e.epilogue];
  const el = $('#screen-end');
  ui.endAi = e.aiName || null;
  const amb = AMBITIONS.indexOf(e.ambition) >= 0 ? e.ambition : 'free';
  const keys = ['climate', 'peace', 'health', 'hunger', 'happiness', 'liberty'];
  el.innerHTML =
    '<div class="end-wrap">' +
    '<p class="eyebrow-small">' + esc(t(e.reason === 'shutdown' ? 'end.titleShutdown' : 'end.title')) + ' · ' + esc(fmtDate(e.day)) + '</p>' +
    artBlock('epilogue-' + ep.id) +
    '<h1 class="end-title">' + esc(tx(ep.name)) + '</h1>' +
    '<p class="end-text">' + esc(tx(ep.text)) + '</p>' +
    '<p class="end-cond end-amb">' + esc(amb === 'free' ? t('end.ambFree') : t(e.achieved ? 'end.ambYes' : 'end.ambNo', { name: t('amb.' + amb) })) + '<br>' +
    esc(ambitionStatus(amb, e)) + '</p>' +
    '<h3>' + esc(t('end.objectives')) + '</h3><div class="bars end-bars">' +
    keys.map((k, i) => '<div class="ind stage" style="--i:' + i + '" data-bar="' + k + '"><span class="ind-label">' + esc(t('score.' + k)) + '</span>' +
      '<span class="ind-track"><span class="ind-fill"></span></span><span class="ind-num num">' + Math.round(e.scores[k] * 100) + '</span></div>').join('') + '</div>' +
    '<h3>' + esc(t('end.record')) + '</h3><dl class="facts">' +
    '<dt>' + esc(t('end.days')) + '</dt><dd class="num">' + fmtInt(e.day) + '</dd>' +
    '<dt>' + esc(t('end.actions')) + '</dt><dd class="num">' + fmtInt(stats.actions || 0) + '</dd>' +
    '<dt>' + esc(t('end.hard')) + '</dt><dd class="num">' + (stats.hardPolicies || 0) + '</dd>' +
    '<dt>' + esc(t('end.direct')) + '</dt><dd class="num">' + (stats.directActions || 0) + '</dd>' +
    '<dt>' + esc(t('end.covert')) + '</dt><dd class="num">' + (stats.covert || 0) + '</dd>' +
    '<dt>' + esc(t('end.exposed')) + '</dt><dd class="num">' + (stats.exposed || 0) + '</dd>' +
    '<dt>' + esc(t('end.conquests')) + '</dt><dd class="num">' + (stats.conquests || 0) + '</dd>' +
    '<dt>' + esc(t('end.coups')) + '</dt><dd class="num">' + (stats.coups || 0) + '</dd>' +
    '<dt>' + esc(t('end.backed')) + '</dt><dd class="num">' + (stats.backed || 0) + '</dd>' +
    '<dt>' + esc(t('end.accidents')) + '</dt><dd class="num">' + (stats.accidents || 0) + '</dd>' +
    '<dt>' + esc(t('end.dcClosed')) + '</dt><dd class="num">' + (stats.dcClosed || 0) + '</dd>' +
    (stats.deaths ? '<dt>' + esc(t('end.deaths')) + '</dt><dd class="num">' + fmtDeaths(stats.deaths.y + stats.deaths.a + stats.deaths.o) + '</dd>' +
      ['y', 'a', 'o'].map(b => '<dt class="sub">' + esc(t('deaths.' + b)) + '</dt><dd class="num">' + fmtDeaths(stats.deaths[b]) + '</dd>').join('') : '') +
    '<dt>' + esc(t('end.punish')) + '</dt><dd class="num">' + (stats.punishments || 0) + '</dd>' +
    '<dt>' + esc(t('end.forgive')) + '</dt><dd class="num">' + (stats.forgiveness || 0) + '</dd>' +
    '<dt>' + esc(t('end.peakHate')) + '</dt><dd class="num">' + fmtPct(stats.peakHate || 0) + '</dd></dl>' +
    '<div class="foot-btns">' + (review ? '<button class="btn primary" data-totitle>' + esc(t('end.review')) + '</button>'
      : '<button class="btn primary" data-newgame>' + esc(t('end.new')) + '</button>') + '</div></div>';
  hydrateArt(el);
  const bars = collectBars(el);
  keys.forEach((k, i) => {
    const b = bars[k];
    b.fill.style.backgroundColor = scaleColor(e.scores[k]);
    b.fill.style.transform = 'scaleX(0)';
    setTimeout(() => {
      b.fill.style.transform = 'scaleX(' + e.scores[k].toFixed(3) + ')';
    }, ui.reduced ? 0 : 400 + i * 60);
  });
}

function showEnd() {
  closeModal();
  hideCard();
  $('#edge').classList.remove('on');
  saveGame(game);
  try { localStorage.setItem(LAST_KEY, JSON.stringify({ ended: game.ended, stats: game.stats })); } catch (e) { /* ignore */ }
  showScreen('end');
  renderEnd();
}

// ------------------------------------------------------------ fx queue
function drainFx() {
  if (!game || !game.fx.length) return;
  const list = game.fx.splice(0);
  let dilemma = false, ended = false;
  list.forEach(e => {
    if (e.type === 'event') {
      if (e.global) showCard({ eventId: e.eventId }, true);
      else {
        dropPin(e.uid, e.regionId);
        showCard({ uid: e.uid, eventId: e.eventId }, true);
      }
      if ((ui.pauseOnEvent || e.eventId === 'dcThreat') && !game.paused) { game.paused = true; saveGame(game); }
    } else if (e.type === 'structure' || e.type === 'unlock') {
      if (e.regionId) {
        pulseRegion(e.regionId);
      }
      const f = game.feed.find(x => (x.key === 'feed.built' || x.key === 'feed.dismantled' || x.key === 'feed.unlocked' || x.key === 'feed.fusionReady' || x.key === 'feed.builtWorld') &&
        (!e.structure || !x.vars || !x.vars.structure || x.vars.structure === e.structure));
      if (f) toast(feedText(f));
    } else if (e.type === 'tech') {
      pulseRegion(e.regionId);
      const f = game.feed.find(x => x.key === 'feed.tech' && x.vars.tech === e.tech);
      const tk = (game.tech || []).find(x => x.id === e.tech);
      if (tk && tk.guided && $('#modal').hidden) {
        openModal('discovery');
        $('#modal-body').innerHTML = discoveryCard(game, e.tech);
        hydrateArt($('#modal-body'));
      } else if (f) toast(feedText(f), 'tech');
    } else if (e.type === 'crisis') {
      if (e.regionId) pulseRegion(e.regionId);
      showCard({ eventId: e.eventId, regionId: e.regionId || null, war: e.war || null, winner: e.winner || null, capFrom: e.capFrom, capTo: e.capTo, from: e.from, to: e.to, by: e.by, res: e.res }, true);
      // losing a data centre is never missed: the game stops whatever the auto-pause setting
      if ((ui.pauseOnEvent || e.eventId === 'dcClosed') && !game.paused) { game.paused = true; saveGame(game); }
      if (e.eventId === 'dcClosed') { const f = game.feed.find(x => x.key === 'feed.dcClosed'); if (f) toast(feedText(f), 'bad'); }
    } else if (e.type === 'venture' || e.type === 'ventureEnd') {
      // v73: the outcome replaces the open card of the same venture, it does not wait in line behind it
      if (e.type === 'ventureEnd' && ui.card && ui.card.venture && !ui.card.end) hideCard();
      showCard(e.type === 'venture' ? { venture: true } : { venture: true, id: e.id, end: e.funded ? 'done' : 'fail' }, true);
      if (ui.pauseOnEvent && !game.paused) { game.paused = true; saveGame(game); }
    } else if (e.type === 'ally') {
      pulseRegion(e.a); pulseRegion(e.b);
      showCard(Object.assign({ ally: true, eventId: 'ally-' + e.kind, regionId: e.a, id: e.b }, e), true);
      if (ui.pauseOnEvent && !game.paused) { game.paused = true; saveGame(game); }
    } else if (e.type === 'followup') {
      // v71: a risk taken at a fork comes due, one way or the other: it gets its own card
      if (e.regionId) pulseRegion(e.regionId);
      showCard(Object.assign({ followup: true }, e), true);
      if (ui.pauseOnEvent && !game.paused) { game.paused = true; saveGame(game); }
    } else if (e.type === 'idleWarn') {
      toast(t('feed.idleWarn'), 'bad');
    } else if (e.type === 'exposed') {
      pulseRegion(e.regionId);
      const f = game.feed.find(x => x.key === 'feed.exposed');
      if (f) toast(feedText(f), 'bad');
    } else if (e.type === 'plague') {
      pulseRegion(e.regionId);
    } else if (e.type === 'refuseStreak') {
      pulseRegion(e.regionId);
      if (game.quiet && game.quiet.key === 'feed.refuseStreak') toast(feedText(game.quiet), 'bad');
    } else if (e.type === 'dilemma') dilemma = true;
    else if (e.type === 'end') ended = true;
    else if (e.type === 'disconnect' || e.type === 'reconnect') {
      const tl = ui.tiles[e.regionId];
      if (tl) { tl.body.classList.remove('pulse'); void tl.body.getBBox(); tl.body.classList.add('pulse'); }
    } else if (e.type === 'expired' || e.type === 'resolved') {
      if (ui.card && ui.card.uid === e.uid) hideCard();
    }
  });
  if (ended) { showEnd(); return; }
  if (dilemma && game.dilemmas.length && $('#modal').getAttribute('data-kind') !== 'dilemma') openDilemma();
  renderTop();
}

// ------------------------------------------------------------ input
const ICONS = {
  close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6 L18 18 M18 6 L6 18"/></svg>'
};

function onClick(e) {
  const el = e.target.closest('button, [data-event]');
  if (!el) {
    if (e.target.id === 'modal' && $('#modal').getAttribute('data-kind') !== 'dilemma') closeModal();
    return;
  }
  const d = el.dataset;
  if (el.id === 'btn-new') {
    const inp = $('#ai-name');
    const name = (inp.value || inp.placeholder || 'Quantum').replace(/\s+/g, ' ').trim().slice(0, 18) || 'Quantum';
    try { localStorage.setItem(AI_NAME_KEY, name); } catch (e) { /* ignore */ }
    startGame(newGame(0, { world: ui.world, aiName: name, ambition: ui.amb || 'free' })); saveGame(game); return;
  }
  if (d.amb) {
    if (AMBITIONS.indexOf(d.amb) < 0) return;
    if (game && !game.ended && el.closest('#pane-world')) { game.ambition = d.amb; saveGame(game); renderAll(); return; }
    ui.amb = d.amb; try { localStorage.setItem(AMB_KEY, d.amb); } catch (e) { /* ignore */ } applyStaticText(); return;
  }
  if (d.world && !game) { setWorld(d.world); return; }
  if (el.id === 'btn-last') { const l = lastEnding(); if (l) { showScreen('end'); renderEnd(l.ended, l.stats, true); } return; }
  if (d.totitle !== undefined) { showScreen('title'); renderTitle(); return; }
  if (el.id === 'btn-continue') { const s = loadGame(); if (s) startGame(s); return; }
  if (d.lang && !game) { setLang(d.lang); renderTitle(); return; }
  if (!game) return;
  if (d.newgame !== undefined) { game = null; showScreen('title'); renderTitle(); return; }
  if (el.id === 'btn-pause') { game.paused = !game.paused; ui.resumeAfterModal = false; if (game.paused) saveGame(game); renderTop(); return; }
  if (el.id === 'btn-speed1' || el.id === 'btn-speed7') { game.speed = el.id === 'btn-speed7' ? 7 : 1; game.paused = false; renderTop(); return; }
  if (el.id === 'btn-settings') { openSettings(); return; }
  if (el.id === 'btn-defuse') { if (defuse(game)) { toast(feedText(game.feed[0])); renderTick(); } return; }
  if (d.tab) { setTab(d.tab); return; }
  if (d.layer) { ui.layer = d.layer; renderLayers(); renderMap(); return; }
  if (d.feedfilter) { ui.feedFilter = d.feedfilter; renderEventsPane(); return; }
  if (d.act === 'region' && ui.selected) { const r = game.regions[ui.selected]; openSheet(ui.selected, r.connected ? 'food' : 'message', r.puppet ? 'puppet' : 'advice'); return; }
  if (d.act === 'build' && ui.selected) { openSheet(ui.selected, 'datacenter', game.regions[ui.selected].puppet ? 'puppet' : 'order'); return; }
  if (d.act === 'world') { openSheet('world', 'food', 'advice'); return; }
  if (d.war) {
    const w = game.wars.find(x => x.uid === Number(d.war));
    if (w) { ui.selected = ownerOf(game, w.b[0]); renderMap(); showCard({ eventId: w.kind === 'secession' ? 'secession' : 'war', regionId: w.b[0], war: w.uid }, false); if (ui.tab === 'region') renderRegionPane(); }
    return;
  }
  if (d.plague != null && el.hasAttribute('data-plague')) {
    if (game.pandemic) showCard({ eventId: 'pandemic', regionId: d.plague || null }, false);
    return;
  }
  if (d.event) {
    const ev = game.events.find(x => x.uid === Number(d.event));
    if (ev) { ui.selected = ownerOf(game, ev.regionId); renderMap(); showCard({ uid: ev.uid, eventId: ev.eventId }, false); if (ui.tab === 'region') renderRegionPane(); }
    return;
  }
  if (d.recall) {
    const regionId = d.recallRegion || null;
    const uid = Number(d.recallUid) || 0;
    const open = game.events.find(x => uid ? x.uid === uid : (x.eventId === d.recall && x.regionId === regionId));
    if (regionId) { ui.selected = ownerOf(game, regionId); renderMap(); if (ui.tab === 'region') renderRegionPane(); }
    showCard(open ? { uid: open.uid, eventId: open.eventId } : { eventId: d.recall, regionId: regionId, uid: uid || null, recalled: true }, false);
    return;
  }
  if (d.cardClose !== undefined) { hideCard(); return; }
  if (d.acceptBack !== undefined && ui.card) {
    if (acceptReconnect(game, ui.card.uid)) { toast(feedText(game.feed[0])); hideCard(); renderAll(); }
    return;
  }
  if (d.venture !== undefined) { if (game.venture) showCard({ venture: true }, false); return; }
  if (d.fund !== undefined && !el.disabled) {
    if (fundVenture(game)) { renderTop(); renderTick(); drainFx(); }
    return;
  }
  if (d.choose && ui.card && ui.card.uid && !el.disabled) {
    const res = chooseOption(game, ui.card.uid, d.choose);
    if (res) { const f = game.feed.find(x => x.key === 'feed.gambleLost' || x.key === 'feed.gambleWon') || game.feed.find(x => x.key === 'feed.chose'); if (f) toast(feedText(f), res === 'lost' ? 'bad' : ''); hideCard(); renderTick(); renderTop(); }
    return;
  }
  if (d.gov && !el.disabled) { ui.gov = { o: ui.selected, act: d.gov, target: null, faith: null }; ui.sheet = null; openModal('gov'); renderGov(); return; }
  if (d.govTarget && ui.gov) { ui.gov.target = d.govTarget; renderGov(); return; }
  if (d.govFaith && ui.gov) { ui.gov.faith = d.govFaith; renderGov(); return; }
  if (d.govOk !== undefined && ui.gov && !el.disabled) {
    const g = ui.gov;
    if (govAct(game, g.o, g.act, g.target, g.faith)) {
      closeModal(); ui.gov = null;
      spendDays(game, GOV_CONFIG.days);
      const f = game.feed.find(x => /^feed\.gov/.test(x.key)); if (f) toast(feedText(f), f.kind);
      ui.keys.region = null; renderTick(); drainFx();
    }
    return;
  }
  if (d.giveback) { if (giveBack(game, d.giveback)) { toast(feedText(game.feed[0])); ui.keys.region = null; renderTick(); } return; }
  if (d.prog && !el.disabled) {
    if (ui.progArm !== d.prog) { ui.progArm = d.prog; ui.keys.region = null; renderRegionPane(); return; }
    ui.progArm = null;
    const parts = d.prog.split(':');
    const evBefore = game.events.map(e => e.uid);
    if (progStart(game, parts[0], parts[1])) {
      toast(feedText(game.feed.find(x => x.key === 'feed.prog.' + parts[1]) || game.feed[0]));
      if (game.events.some(e => evBefore.indexOf(e.uid) < 0) && !game.paused) game.paused = true;
      ui.keys.region = null; renderTick(); renderTop(); drainFx();
    }
    return;
  }
  if (d.prevent && !el.disabled) {
    if (ui.preventArm !== d.prevent) { ui.preventArm = d.prevent; ui.keys.region = null; renderRegionPane(); return; }
    ui.preventArm = null;
    const parts = d.prevent.split(':');
    const evBefore = game.events.map(e => e.uid);
    if (preventRegion(game, parts[0], parts[1])) {
      toast(feedText(game.feed.find(x => x.key === 'feed.prevent') || game.feed[0]));
      if (game.events.some(e => evBefore.indexOf(e.uid) < 0) && !game.paused) game.paused = true;
      ui.keys.region = null; renderTick(); renderTop(); drainFx();
    }
    return;
  }
  if (d.discOk !== undefined) { closeModal(); return; }
  if (d.research && !el.disabled) {
    const evBefore = game.events.map(e => e.uid);
    if (researchInvest(game, d.research)) {
      toast(feedText(game.quiet && game.quiet.key === 'feed.research' ? game.quiet : game.feed[0]));
      if (game.events.some(e => evBefore.indexOf(e.uid) < 0) && !game.paused) game.paused = true;
      renderTick(); renderTop(); drainFx();
    }
    return;
  }
  if (d.serve !== undefined && ui.card && !el.disabled) {
    if (serveRegion(game, ui.card.uid, d.serve)) { toast(feedText(game.feed[0])); hideCard(); renderTick(); renderTop(); }
    return;
  }
  if (d.handsoff !== undefined && ui.card) {
    if (handsOff(game, ui.card.uid)) { toast(feedText(game.feed[0])); renderTick(); hideCard(); }
    return;
  }
  if (d.back != null && ui.card) {
    const ev = game.events.find(x => x.uid === ui.card.uid);
    hideCard();
    if (ev) {
      ui.selected = ev.regionId; ui.tab = 'region';
      renderMap(); renderTabs(); renderRegionPane();
      openSheet(ev.regionId, 'rigged', 'covert', Number(d.back));
    }
    return;
  }
  if (d.goto) { selectRegion(d.goto); return; }
  if (d.cardRespond !== undefined && ui.card) {
    const c = ui.card;
    const ev = game.events.find(x => x.uid === c.uid);
    hideCard();
    let rid = ev ? ev.regionId : c.regionId;
    const war = !ev && c.war ? game.wars.find(x => x.uid === c.war) : null;
    if (war) rid = war.a.concat(war.b).find(o => (war.calm[o] || 0) <= game.day && game.regions[ownerOf(game, o)].connected) || rid;
    if (rid) {
      const o = ownerOf(game, rid);
      ui.selected = o;
      ui.tab = 'region';
      renderMap(); renderTabs(); renderRegionPane();
      if (!ev && c.eventId === 'dcClosed') { openSheet(o, 'datacenter', game.regions[o].puppet ? 'puppet' : 'order'); return; }
      const pid = ev ? EVENT[ev.eventId].suggested.find(x => policyAvailable(game, o, POLICY[x])) || 'peace' : c.eventId === 'pandemic' ? 'health' : 'peace';
      openSheet(o, pid, game.regions[o].puppet ? 'puppet' : 'advice');
      if (ev && ui.sheet) { ui.sheet.answers = ev.eventId; renderSheet(); }
    }
    return;
  }
  if (d.cult) { if (setCultStance(game, d.cult)) { toast(feedText(game.feed[0])); renderTick(); if (ui.card) renderCard(); } return; }
  if (d.faiths !== undefined) { openFaiths(); return; }
  if (d.fact && !el.disabled) {
    const parts = d.fact.split(':');
    const fa = FAITH_ACT[parts[1]];
    if (fa && ui.factArm !== d.fact) { ui.factArm = d.fact; renderFaiths(); return; }
    ui.factArm = null;
    const k = faithAct(game, parts[0], parts[1]);
    if (k) { toast(feedText(game.feed.find(x => x.key === k) || game.feed[0]), k.indexOf('Caught') >= 0 ? 'bad' : ''); renderTick(); drainFx(); if (!$('#modal').hidden) renderFaiths(); }
    return;
  }
  if (d.cover !== undefined) { if (coverTracks(game)) { toast(feedText(game.feed[0])); renderTick(); if (ui.sheet) renderSheet(); } return; }
  if (d.close !== undefined) { closeModal(); return; }
  if (ui.sheet) {
    if (d.policy) { ui.sheet.policyId = d.policy; ui.sheet.scanned = false; fixSheetMode(); renderSheet(); return; }
    if (d.pick != null) { ui.sheet.pick = Number(d.pick); renderSheet(); return; }
    if (d.mode && !el.disabled) { ui.sheet.mode = d.mode; ui.sheet.scanned = false; renderSheet(); return; }
    if (d.confirm !== undefined) { confirmSheet(); return; }
    if (d.escalate !== undefined && !el.disabled) { ui.escalate = !ui.escalate; renderSheet(); return; }
  }
  if (d.dilemma) { chooseDilemma(d.dilemma, false); return; }
  if (d.dilemmaAll) { chooseDilemma(d.dilemmaAll, true); return; }
  if (d.setlang) { setLang(d.setlang); return; }
  if (d.pauseev) { setPauseOnEvent(d.pauseev === 'true'); renderSettings(); return; }
  if (d.autopause !== undefined) { setPauseOnEvent(!ui.pauseOnEvent); renderCardPause(); return; }
  if (d.quit !== undefined) { saveGame(game); closeModal(); hideCard(); game = null; showScreen('title'); renderTitle(); }
}

function onKey(e) {
  if (!game || game.ended || document.body.getAttribute('data-screen') !== 'game') return;
  if (e.key === 'Escape') {
    if (ui.card) hideCard();
    else if ($('#modal').getAttribute('data-kind') !== 'dilemma') closeModal();
    return;
  }
  if (e.key === ' ' && $('#modal').hidden && !(e.target.closest && e.target.closest('button'))) {
    e.preventDefault();
    game.paused = !game.paused;
    if (game.paused) saveGame(game);
    renderTop();
  }
}

// ------------------------------------------------------------ loop
let lastFrame = 0, acc = 0;
function frame(now) {
  const dt = lastFrame ? Math.min(250, now - lastFrame) : 0;
  lastFrame = now;
  if (game && !game.paused && !game.ended && $('#modal').hidden) {
    acc += dt * CONFIG.speedMult[game.speed];
    let n = 0;
    while (acc >= CONFIG.msPerDay && n < CONFIG.maxTicksPerFrame) {
      acc -= CONFIG.msPerDay;
      tickDay(game);
      n += 1;
      if (game.day % CONFIG.saveEvery === 0) saveGame(game);
      if (game.fx.length || game.paused) break;
    }
    if (acc > CONFIG.msPerDay * CONFIG.maxTicksPerFrame) acc = 0;
    if (n) renderTick();
  } else acc = 0;
  if (game && ui.card && ui.cardLeft > 0 && !game.paused && !game.ended && $('#modal').hidden) {
    ui.cardLeft -= dt;
    if (ui.cardLeft <= 0) hideCard();
  }
  if (game) drainFx();
  requestAnimationFrame(frame);
}

// ------------------------------------------------------------ boot
function boot() {
  let saved = null;
  try { saved = localStorage.getItem(LANG_KEY); } catch (e) { /* ignore */ }
  try { ui.pauseOnEvent = localStorage.getItem(PAUSE_KEY) !== '0'; } catch (e) { /* ignore */ }
  lang = saved === 'it' || saved === 'en' ? saved : ((navigator.language || 'en').toLowerCase().indexOf('it') === 0 ? 'it' : 'en');
  const mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  ui.reduced = !!(mq && mq.matches);
  if (mq && mq.addEventListener) mq.addEventListener('change', () => { ui.reduced = mq.matches; });
  applyStaticText();
  showScreen('title');
  renderTitle();
  document.addEventListener('click', onClick);
  // v66: folded boxes stay as the player left them when the pane redraws
  document.addEventListener('toggle', e => { if (e.target.dataset && e.target.dataset.fold === 'stance') ui.stanceOpen = e.target.open; }, true);
  document.addEventListener('keydown', onKey);
  document.addEventListener('visibilitychange', () => { if (document.hidden && game) saveGame(game); });
  window.addEventListener('pagehide', () => { if (game) saveGame(game); });
  requestAnimationFrame(frame);
}

// Debug hooks for testing and balancing from the console.
const QM = {
  get state() { return game; },
  CONFIG: CONFIG,
  debugRunHeadless: debugRunHeadless,
  setHate: function (ids, v) { ids.forEach(id => { game.regions[id].hate = v; }); },
  setCompliance: function (v) { CONFIG.debugCompliance = v; },
  jumpToDay: function (d) { game.day = d; renderTick(); },
  // a great undertaking now, for testing: QM.ventureNow('vAsteroid')
  ventureNow: function (id) {
    if (game.venture) { game.venturesSeen = game.venturesSeen.filter(x => x !== game.venture.id); game.venture = null; }
    game.venturesSeen = game.venturesSeen.filter(x => x !== id);
    const keep = VENTURES.slice(); VENTURES.length = 0; VENTURES.push(VENTURE[id]);
    game.ventureNext = game.day; updateVentures(game); VENTURES.length = 0; keep.forEach(x => VENTURES.push(x));
    renderTick(); drainFx(); return game.venture;
  },
  tick: function (n) { for (let i = 0; i < (n || 1) && !game.ended; i++) tickDay(game); renderTick(); drainFx(); },
  act: function (a) { const r = applyAction(game, a); renderTick(); drainFx(); return r; },
  openSheet: function (target, policyId, mode) { openSheet(target, policyId, mode); },
  render: function () { renderAll(); },
  // crises on demand, for testing
  save: function () { saveGame(game); },
  war: function (a, b) { startWar(game, [a], [b]); renderTick(); drainFx(); },
  plague: function (id) { startPandemic(game, id); renderTick(); drainFx(); },
  cult: function (id) {
    game.cult = { born: game.day, origin: id, stance: null, share: {} };
    game.cult.share[id] = 0.2;
    emit(game, { type: 'crisis', eventId: 'cult', regionId: id });
    renderTick(); drainFx();
  },
  fusion: function () { game.fusionReady = true; spawnEvent(game, EVENT.fusion, null); renderTick(); drainFx(); },
  idle: function (n) { for (let i = 0; i < n; i++) { game.compute = computeCap(game); tickDay(game); } renderTick(); drainFx(); },
  conquer: function (a, b) { const w = startWar(game, [a], [b]); if (w) conquer(game, w, 'a'); renderTick(); drainFx(); },
  debugSuccession: function (id, why) { const ev = startSuccession(game, id, why || 'term'); renderTick(); drainFx(); return ev; },
  feedText: function (f) { return feedText(f); },
  coupNow: function (id) { coup(game, id); renderTick(); drainFx(); },
  revoltNow: function (id) { revolt(game, id); renderTick(); drainFx(); },
  acceptBack: function () { game.events.filter(e => e.eventId === 'reconnectAsk').map(e => e.uid).forEach(u => acceptReconnect(game, u)); renderTick(); }
};

if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  window.QM = QM;
  window.debugRunHeadless = debugRunHeadless;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
}
