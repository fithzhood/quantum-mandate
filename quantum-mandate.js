// Quantum Mandate — simulation (pure, no DOM) + rendering + game loop.
'use strict';

// =================================================================== CONFIG
// Every tunable number lives here.
const CONFIG = {
  // time
  totalDays: 25 * 365,
  startYear: 2031,
  msPerDay: 500,               // at 1x: two days per second
  cardSeconds: 20,             // an event card that opened by itself closes after this much running time (paused time does not count)
  speedMult: { 1: 1, 7: 7 },
  maxTicksPerFrame: 20,
  saveEvery: 30,
  saveVersion: 1,

  // compute
  startCompute: 120,
  baseRegen: 4.2,     // a day, scaled by the share of the world still connected
  // Data centres store compute, they do not make it faster: each connected one raises the cap.
  computeBase: 200,
  dcCap: 50,
  dcMax: 3,
  globalCostMult: 8,
  modes: {
    advice: { cost: 0.3, effect: 0.5 },
    order: { cost: 0.6, effect: 1 },
    direct: { cost: 1.5, effect: 1.3 }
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
  directImmediate: 0.4,        // share of a direct action's gains that lands at once
  directFear: 0.08,
  directHate: 0.02,
  directTrustRegion: 0.04,
  directTrustWorld: 0.01,

  // refusal dilemma
  punishFear: 0.15,
  punishHateShare: 0.35,
  punishHunger: 0.05,
  punishHappiness: 0.05,
  punishWorldFear: 0.02,
  punishPrecedent: 0.04,
  forgiveTrust: 0.03,
  forgivePrecedent: 0.05,
  precedentDecay: 0.003,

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

  // forecast
  forecastBlur: 0.25,
  waryBlur: 1.4,
  scanResidual: 0.05,
  scanCost: 8,
  scanCostGlobal: 20,

  // events
  eventChance: 0.04,
  maxEvents: 6,
  globalEventWeight: 6,

  // permanent structures
  structMax: 3,                // levels per structure type and region
  // refusals: a region that says no this many times inside the window gets a feed line
  refuseWindow: 90, refuseStreak: 2,
  structProgress: { advice: 0.25, order: 1, direct: 1 },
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

  // epilogue thresholds (0-1)
  // golden also needs every objective at or above `floor`
  epilogue: { golden: 0.64, floor: 0.4, pax: 0.58, mid: 0.5, low: 0.45, trustHigh: 0.5, fearHigh: 0.3, active: 50 },  // active: decisions over the mandate that separate 'noise' from 'drift'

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
const REGION_IDS = REGIONS.map(r => r.id);
const TOTAL_POP = REGIONS.reduce((s, r) => s + r.pop, 0);
const EMISSION = {};
(function () {
  const sum = REGIONS.reduce((s, r) => s + r.emissions, 0);
  REGIONS.forEach(r => { EMISSION[r.id] = r.emissions / sum; });
})();
const WELFARE = ['happiness', 'peace', 'health', 'hunger'];
const INDICATORS = ['happiness', 'peace', 'health', 'hunger', 'trust', 'fear', 'hate'];
const MODES = ['advice', 'order', 'direct'];

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const clamp01 = v => clamp(v, 0, 1);
function goodness(k, v) { return k === 'hunger' || k === 'fear' || k === 'hate' ? 1 - v : v; }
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

function t(key, vars) {
  let s = STRINGS[lang][key];
  if (s == null) s = STRINGS.en[key];
  if (s == null) return key;
  if (typeof s === 'object') s = vars && Number(vars.n) === 1 ? s.one : s.other;
  if (!vars) return s;
  return s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] != null ? vars[k] : m));
}

function tx(obj) {
  if (!obj) return '';
  return obj[lang] != null ? obj[lang] : obj.en;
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
function newGame(seed) {
  seed = (seed >>> 0) || ((Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0) || 1;
  const regions = {};
  REGIONS.forEach(d => {
    const s = d.start;
    regions[d.id] = {
      happiness: s.happiness, peace: s.peace, health: s.health, hunger: s.hunger,
      trust: s.trust, fear: s.fear, hate: s.hate,
      base: { happiness: s.happiness, peace: s.peace, health: s.health, hunger: s.hunger },
      connected: true, dataCenters: d.dc, lastKnown: null, structures: {}, sprog: {}, wantsBack: false, refusals: []
    };
  });
  const state = {
    version: CONFIG.saveVersion,
    seed: seed, rngState: seed,
    day: 0, speed: 1, paused: true,
    compute: CONFIG.startCompute, precedent: 0, climate: CONFIG.startClimate,
    regions: regions,
    activeEffects: [],
    events: [],
    dilemmas: [],
    shutdownCountdown: null,
    stats: { actions: 0, hardPolicies: 0, punishments: 0, forgiveness: 0, directActions: 0, peakHate: 0 },
    feed: [],
    nextUid: 1,
    pauseOnEvent: false,
    ended: null,
    fusionReady: false,
    tech: [],                  // { id, region, day } in the order they were made
    fx: []
  };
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

// What the player can see: disconnected regions show their last known values.
function shown(state, id) {
  const r = state.regions[id];
  return r.connected || !r.lastKnown ? r : r.lastKnown;
}

function worldAverages(state, useShown) {
  const out = { happiness: 0, peace: 0, health: 0, hunger: 0, trust: 0, fear: 0, hate: 0 };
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

function regenRate(state) {
  const hubs = REGION_IDS.reduce((s, id) => s + (state.regions[id].connected ? lvl(state.regions[id], 'research') : 0), 0);
  return CONFIG.baseRegen * (1 - disconnectedShare(state)) + CONFIG.researchCompute * hubs + techSum(state, 'regen');
}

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
function tickDay(state) {
  if (state.ended) return state;
  applyActiveEffects(state);
  driftIndicators(state);
  applyStructures(state);
  updateFeelings(state);
  updateConnections(state);
  if (state.ended) return state;
  updateEvents(state);
  rollDiscovery(state);
  // if a region with data centres disconnects, what is already stored stays; it just stops filling
  const cap = computeCap(state);
  if (state.compute < cap) state.compute = Math.min(cap, state.compute + regenRate(state));
  const hate = worldAverages(state, true).hate;
  if (hate > state.stats.peakHate) state.stats.peakHate = hate;
  state.day += 1;
  if (state.day % 365 === 0 && state.day < CONFIG.totalDays) {
    log(state, 'feed.year', { year: CONFIG.startYear + state.day / 365, n: state.day / 365 + 1 }, 'info');
  }
  if (state.day >= CONFIG.totalDays) endGame(state, 'mandate');
  return state;
}

function applyActiveEffects(state) {
  state.activeEffects.forEach(e => {
    if (e.climate) state.climate = clamp01(state.climate + e.climate);
    const r = state.regions[e.regionId];
    if (r) {
      let good = 0;
      for (const k in e.deltas) {
        let v = e.deltas[k];
        // Diminishing returns: improving what is already good gets harder.
        if (e.ai && (k === 'hunger' || k === 'fear' || k === 'hate' ? v < 0 : v > 0)) {
          v *= Math.min(1, (1 - goodness(k, r[k])) / CONFIG.headroom);
        }
        r[k] = clamp01(r[k] + v);
        if (e.ai && WELFARE.indexOf(k) >= 0) good += (k === 'hunger' ? -v : v) / 4;
      }
      if (good > 0) {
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
  });
  state.climate = clamp01(state.climate - CONFIG.climateDecline);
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

// Welfare rank: 0 = best. Used to decide which disconnected regions want back.
function welfareScore(r) { return (r.happiness + r.peace + r.health + (1 - r.hunger)) / 4; }
function welfareRank(state, id) {
  const mine = welfareScore(state.regions[id]);
  return REGION_IDS.filter(o => o !== id && welfareScore(state.regions[o]) > mine).length;
}

function updateConnections(state) {
  REGION_IDS.forEach(id => {
    const r0 = state.regions[id];
    if (!r0.connected) {
      const want = welfareRank(state, id) >= REGION_IDS.length - CONFIG.wantBottom;
      if (want && !r0.wantsBack) log(state, 'feed.wantsBack', { region: id }, 'warn');
      r0.wantsBack = want;
    } else r0.wantsBack = false;
  });
  REGION_IDS.forEach(id => {
    const r = state.regions[id];
    if (r.connected && r.hate > CONFIG.disconnectAt) {
      r.connected = false;
      r.lastKnown = { happiness: r.happiness, peace: r.peace, health: r.health, hunger: r.hunger,
        trust: r.trust, fear: r.fear, hate: r.hate, day: state.day };
      state.events = state.events.filter(ev => ev.regionId !== id);
      state.dilemmas = state.dilemmas.filter(d => d.regionId !== id);
      log(state, 'feed.disconnected', { region: id }, 'bad');
      emit(state, { type: 'disconnect', regionId: id });
    } else if (!r.connected && r.hate < (r.wantsBack ? CONFIG.wantReconnectAt : CONFIG.reconnectAt)) {
      r.connected = true;
      r.lastKnown = null;
      r.wantsBack = false;
      log(state, 'feed.reconnected', { region: id }, 'good');
      emit(state, { type: 'reconnect', regionId: id });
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
  const keep = [];
  state.events.forEach(ev => {
    if (state.day >= ev.deadline) {
      const def = EVENT[ev.eventId];
      if (def.ignore) applyDeltas(state, ev.regionId, def.ignore, hitMult(ev.regionId), true);
      log(state, def.good ? 'feed.missed' : 'feed.expired', { region: ev.regionId, event: ev.eventId }, def.good ? 'info' : 'bad');
      STRUCTURES.forEach(st => { if (st.leftBy && st.leftBy.indexOf(def.id) >= 0) addStructure(state, ev.regionId, st.id, 1, null); });
      emit(state, { type: 'expired', uid: ev.uid, regionId: ev.regionId });
    } else keep.push(ev);
  });
  state.events = keep;
  if (state.events.length < CONFIG.maxEvents && rand(state) < CONFIG.eventChance) drawEvent(state);
}

function eventVars(state, r) {
  return {
    hunger: r.hunger, hate: r.hate, fear: r.fear, trust: r.trust, peace: r.peace,
    unrest: 1 - r.peace, sick: 1 - r.health, sad: 1 - r.happiness, heat: 1 - state.climate,
    hateDc: r.hate * (r.dataCenters || 0) / CONFIG.dcMax
  };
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
  return true;
}

function drawEvent(state) {
  const cands = [];
  let total = 0;
  const world = worldAverages(state, false);
  world.dataCenters = 0;
  EVENTS.forEach(def => {
    if (def.scope === 'global') {
      if (def.id === 'fusion' && !state.fusionReady) return;
      const w = eventWeight(def, eventVars(state, world)) * CONFIG.globalEventWeight;
      if (w > 0) { cands.push({ def: def, id: null, w: w }); total += w; }
      return;
    }
    REGION_IDS.forEach(id => {
      const r = state.regions[id];
      if (!r.connected || !eventAllowed(def, id, r)) return;
      if (state.events.some(ev => ev.regionId === id && ev.eventId === def.id)) return;
      const w = eventWeight(def, eventVars(state, r)) * structEventMult(def, r, state);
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
    if (def.arrive) {
      REGION_IDS.forEach(id => applyDeltas(state, id, def.arrive, hitMult(id), true));
      if (def.arrive.climate) state.climate = clamp01(state.climate + def.arrive.climate);
    }
    log(state, 'feed.eventGlobal', { event: def.id }, def.good ? 'good' : 'event');
    emit(state, { type: 'event', eventId: def.id, global: true });
    return null;
  }
  if (def.arrive) applyDeltas(state, regionId, def.arrive, hitMult(regionId), true);
  const ev = { uid: state.nextUid++, eventId: def.id, regionId: regionId, start: state.day, deadline: state.day + def.deadline };
  state.events.push(ev);
  log(state, 'feed.event', { region: regionId, event: def.id, uid: ev.uid }, def.good ? 'good' : 'event');
  emit(state, { type: 'event', uid: ev.uid, eventId: def.id, regionId: regionId });
  return ev;
}

function resolveEventsFor(state, regionId, policyId) {
  state.events = state.events.filter(ev => {
    if (ev.regionId !== regionId) return true;
    const def = EVENT[ev.eventId];
    if (def.suggested.indexOf(policyId) < 0) return true;
    if (def.reward) applyDeltas(state, regionId, def.reward, 1, true);
    const r = state.regions[regionId];
    const gain = CONFIG.resolveTrust * (hasTrait(regionId, 'diffidente') ? CONFIG.trait.waryTrust : 1);
    r.trust = clamp01(r.trust + gain);
    REGION_IDS.forEach(o => { const ro = state.regions[o]; if (o !== regionId && ro.connected) ro.trust = clamp01(ro.trust + CONFIG.resolveTrustWorld); });
    log(state, def.good ? 'feed.seizedTrust' : 'feed.resolvedTrust', { region: regionId, event: ev.eventId, n: Math.round(gain * 100) }, 'good');
    emit(state, { type: 'resolved', uid: ev.uid, regionId: regionId });
    return false;
  });
}

// =================================================================== actions
// action = { target: regionId | 'world', policyId, mode }
function policyModes(p) { return p.modes || MODES; }

function actionTargets(state, a) {
  if (a.target === 'world') {
    const ids = REGION_IDS.filter(id => state.regions[id].connected);
    return { ids: ids, skipped: REGION_IDS.length - ids.length };
  }
  return { ids: [a.target], skipped: 0 };
}

function actionCost(state, a) {
  const p = POLICY[a.policyId];
  let c = p.baseCost * CONFIG.modes[a.mode].cost;
  if (a.target === 'world') c *= CONFIG.globalCostMult;
  return Math.round(c);
}

// Returns null when the action can be confirmed, otherwise { key, vars }.
function actionBlocked(state, a) {
  const p = POLICY[a.policyId];
  if (policyModes(p).indexOf(a.mode) < 0) return { key: 'act.modeNotAllowed' };
  if (a.target === 'world') {
    if (p.regionOnly) return { key: 'act.modeNotAllowed' };
    if (!REGION_IDS.some(id => state.regions[id].connected)) return { key: 'act.noConnected' };
  } else {
    const r = state.regions[a.target];
    if (!r.connected && !(p.id === 'message' && a.mode === 'advice')) return { key: 'act.onlyMessage' };
    if (p.id === 'datacenter' && r.dataCenters >= CONFIG.dcMax) return { key: 'act.dcMax' };
  }
  const cost = actionCost(state, a);
  if (cost > state.compute) return { key: 'act.noCompute', vars: { n: Math.ceil(cost - state.compute) } };
  return null;
}

function successChance(state, id, policyId, mode) {
  if (mode === 'direct') return 1;
  const C = CONFIG.compliance;
  const r = state.regions[id];
  const p = POLICY[policyId];
  if (mode === 'order') {
    if (CONFIG.debugCompliance != null) return CONFIG.debugCompliance;
    const fearW = C.orderFear * (hasTrait(id, 'pragmatica') ? CONFIG.trait.pragmaticFear : 1);
    const burden = p.burden * (hasTrait(id, 'orgogliosa') ? CONFIG.trait.proudBurden : 1);
    return clamp(C.orderBase + C.orderTrust * r.trust + fearW * r.fear - C.orderHate * r.hate - burden - state.precedent, C.min, C.max);
  }
  const bonus = hasTrait(id, 'idealista') ? CONFIG.trait.idealistAdvice : 0;
  return clamp(C.adviceBase + C.adviceTrust * r.trust - C.adviceHate * r.hate - p.burden * C.adviceBurden + bonus, C.min, C.max);
}

function forecastBlur(id, scanned) {
  const wary = id && hasTrait(id, 'diffidente');
  if (scanned) return wary ? CONFIG.scanResidual : 0;
  return CONFIG.forecastBlur * (wary ? CONFIG.waryBlur : 1);
}

// The magnitudes a policy would apply to one region (totals, not per day).
function policyDeltas(id, p, mode) {
  const m = CONFIG.modes[mode].effect;
  const aid = p.aid && id && hasTrait(id, 'fragile') ? CONFIG.trait.fragileAid : 1;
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
  const f = { n: tg.ids.length, skipped: tg.skipped, cost: actionCost(state, a), blocked: actionBlocked(state, a),
    lo: 0, hi: 0, exact: 0, expLo: 0, expHi: 0, expected: 0, blur: 0, residual: false, effects: {}, side: null, resolves: [] };
  tg.ids.forEach(id => {
    const pr = successChance(state, id, p.id, a.mode);
    const b = a.mode === 'direct' ? 0 : forecastBlur(id, scanned);
    if (scanned && b > 0) f.residual = true;
    f.expLo += clamp01(pr - b); f.expHi += clamp01(pr + b); f.expected += pr;
    f.blur = Math.max(f.blur, b);
  });
  if (f.n) {
    f.lo = f.expLo / f.n; f.hi = f.expHi / f.n; f.exact = f.expected / f.n;
  }
  if (p.id === 'datacenter') {
    f.effects = {};
  } else if (a.target === 'world') {
    f.effects = policyDeltas(null, p, a.mode);
    if (f.effects.climate != null) {
      f.effects.climate = tg.ids.reduce((s, id) => s + EMISSION[id], 0) * p.effects.climate * CONFIG.modes[a.mode].effect;
    }
  } else {
    f.effects = policyDeltas(a.target, p, a.mode);
  }
  if (a.mode === 'direct') f.side = directSide(a.target === 'world' ? null : a.target);
  tg.ids.forEach(id => {
    state.events.forEach(ev => {
      if (ev.regionId === id && EVENT[ev.eventId].suggested.indexOf(p.id) >= 0 && f.resolves.indexOf(ev.eventId) < 0) f.resolves.push(ev.eventId);
    });
  });
  return f;
}

function applyAction(state, a) {
  if (state.ended || actionBlocked(state, a)) return null;
  const p = POLICY[a.policyId];
  state.compute -= actionCost(state, a);
  state.stats.actions = (state.stats.actions || 0) + 1;
  if (p.hard) state.stats.hardPolicies += 1;
  if (a.mode === 'direct') state.stats.directActions += 1;
  const tg = actionTargets(state, a);
  const results = [];
  const builtWorld = {};
  const before = state.dilemmas.length;
  tg.ids.forEach(id => {
    const pr = successChance(state, id, p.id, a.mode);
    const ok = rand(state) < pr;
    let gains = null;
    if (ok) {
      gains = implementPolicy(state, id, p, a.mode);
      resolveEventsFor(state, id, p.id);
      buildFromPolicy(state, id, p, a.mode, a.target === 'world').forEach(sid => { builtWorld[sid] = (builtWorld[sid] || 0) + 1; });
    } else if (a.mode === 'order') {
      state.dilemmas.push({ regionId: id, policyId: p.id });
    }
    results.push({ id: id, ok: ok });
    if (a.target !== 'world') {
      const hasGains = gains && Object.keys(gains).some(k => Math.round(gains[k] * 100) !== 0);
      const key = a.mode === 'direct' ? (hasGains ? 'feed.directNow' : 'feed.direct') : a.mode === 'order' ? (ok ? 'feed.complied' : 'feed.refused') : (ok ? 'feed.adopted' : 'feed.ignored');
      log(state, key, hasGains && a.mode === 'direct' ? { region: id, policy: p.id, gains: gains } : { region: id, policy: p.id }, ok ? (a.mode === 'direct' ? 'warn' : 'good') : 'bad');
    }
    // after the action's own line, so the streak line sits above it
    if (!ok) noteRefusal(state, id, p.id, a.mode);
  });
  if (a.mode === 'direct') {
    REGION_IDS.forEach(id => { const r = state.regions[id]; r.trust = clamp01(r.trust - CONFIG.directTrustWorld); });
  }
  if (a.target === 'world') {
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
  const ch = POLICIES.filter(q => q.id !== 'datacenter' && policyModes(q).indexOf('order') >= 0).map(q => successChance(state, id, q.id, 'order'));
  return [Math.min.apply(null, ch), Math.max.apply(null, ch)];
}

function noteRefusal(state, id, policyId, mode) {
  const r = state.regions[id];
  if (!Array.isArray(r.refusals)) r.refusals = [];
  r.refusals.unshift({ day: state.day, mode: mode, policy: policyId });
  if (r.refusals.length > 12) r.refusals.length = 12;
  const n = recentRefusals(r, state.day).length;
  if (n >= CONFIG.refuseStreak) {
    const rg = orderRange(state, id);
    log(state, 'feed.refuseStreak', { region: id, n: n, m: CONFIG.refuseWindow, a: Math.round(rg[0] * 100), b: Math.round(rg[1] * 100) }, 'bad');
    emit(state, { type: 'refuseStreak', regionId: id });
  }
}

function implementPolicy(state, id, p, mode) {
  const r = state.regions[id];
  let landed = null;
  if (p.id === 'datacenter') {
    r.dataCenters = Math.min(CONFIG.dcMax, r.dataCenters + 1);
    r.fear = clamp01(r.fear + CONFIG.dcFear + (mode === 'direct' ? CONFIG.dcFearDirect : 0));
    REGION_IDS.forEach(o => { if (o !== id) state.regions[o].fear = clamp01(state.regions[o].fear + CONFIG.dcWorldFear); });
    log(state, 'feed.dcBuilt', { region: id, n: r.dataCenters }, 'warn');
  } else {
    const d = policyDeltas(id, p, mode);
    // Direct action: part of the gain lands at once, the rest over the policy's duration.
    const now = mode === 'direct' ? CONFIG.directImmediate : 0;
    const deltas = {};
    for (const k in d) if (k !== 'climate') deltas[k] = d[k] * (1 - now) / p.duration;
    if (now) {
      landed = {};
      for (const k in d) {
        if (k === 'climate') { state.climate = clamp01(state.climate + d.climate * now); landed.climate = d.climate * now; continue; }
        let v = d[k] * now;
        if (k === 'hunger' || k === 'fear' || k === 'hate' ? v < 0 : v > 0) v *= Math.min(1, (1 - goodness(k, r[k])) / CONFIG.headroom);
        const before = r[k];
        r[k] = clamp01(r[k] + v);
        landed[k] = r[k] - before;
      }
    }
    state.activeEffects.push({ regionId: id, policyId: p.id, deltas: deltas, climate: (d.climate || 0) * (1 - now) / p.duration, daysLeft: p.duration, ai: true });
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
      const v = k === 'hunger' || k === 'fear' || k === 'hate' ? 1 - g : g;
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
  const copy = JSON.parse(JSON.stringify({ regions: state.regions, precedent: state.precedent }));
  applyDilemmaChoice(copy, d, choice);
  return { changes: dilemmaChanges(d.regionId, choice), before: before, after: avg(copy), precedentBefore: state.precedent, precedentAfter: copy.precedent };
}

// =================================================================== end of mandate
function computeScores(state) {
  const w = worldAverages(state, true);
  const s = {
    climate: state.climate, peace: w.peace, health: w.health, hunger: 1 - w.hunger,
    happiness: w.happiness, liberty: 1 - w.fear
  };
  s.avg = (s.climate + s.peace + s.health + s.hunger + s.happiness) / 5;
  return { scores: s, trust: w.trust, fear: w.fear, hate: w.hate, actions: (state.stats && state.stats.actions) || 0 };
}

function pickEpilogue(reason, r) {
  const E = CONFIG.epilogue;
  const avg = r.scores.avg;
  if (reason === 'shutdown') return 'shutdown';
  const s = r.scores;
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
  state.ended = { reason: reason, epilogue: pickEpilogue(reason, r), scores: r.scores, trust: r.trust, fear: r.fear, day: state.day };
  state.paused = true;
  if (reason !== 'shutdown') log(state, 'feed.end', null, 'info');
  emit(state, { type: 'end' });
}

// =================================================================== headless balance runs
function tryAct(s, a) {
  if (actionBlocked(s, a)) return false;
  applyAction(s, a);
  return true;
}

function busy(s, id, pid) {
  return s.activeEffects.some(e => e.regionId === id && e.policyId === pid);
}

// The connected region with the most pressing need, and the policy that answers it.
function worstNeed(s, exclude) {
  let best = null;
  REGION_IDS.forEach(id => {
    const r = s.regions[id];
    if (!r.connected || (exclude && exclude(id))) return;
    const w = Math.sqrt(REGION[id].pop);
    [['food', r.hunger], ['health', 1 - r.health], ['peace', 1 - r.peace], ['social', (1 - r.happiness) * 0.9]].forEach(n => {
      if (busy(s, id, n[0])) return;
      const score = n[1] * w;
      if (!best || score > best.score) best = { id: id, pid: n[0], score: score };
    });
  });
  return best;
}

const STRATEGIES = {
  none: { act: function () {}, dilemma: () => 'forgive' },

  advice: {
    act: function (s) {
      if (s.day % 7) return;
      s.events.forEach(ev => {
        const pid = EVENT[ev.eventId].suggested.find(x => !POLICY[x].hard);
        if (pid) tryAct(s, { target: ev.regionId, policyId: pid, mode: 'advice' });
      });
      if (s.day % 365 === 100 && s.compute > 120) tryAct(s, { target: 'world', policyId: 'energy', mode: 'advice' });
      REGION_IDS.forEach(id => {
        const r = s.regions[id];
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
      if (s.day % 365 === 100) tryAct(s, { target: 'world', policyId: 'energy', mode: 'order' });
      if (s.compute > 260) {
        const id = REGION_IDS.find(x => s.regions[x].connected && s.regions[x].dataCenters < CONFIG.dcMax);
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
      s.events.forEach(ev => {
        const sug = EVENT[ev.eventId].suggested.filter(x => !POLICY[x].hard);
        if (!sug.length) return;
        sug.sort((a, b) => successChance(s, ev.regionId, b, 'order') - successChance(s, ev.regionId, a, 'order'));
        tryAct(s, { target: ev.regionId, policyId: sug[0], mode: mode(ev.regionId, sug[0]) });
      });
      REGION_IDS.forEach(id => {
        const r = s.regions[id];
        if (r.hate > 0.25 && !busy(s, id, 'message')) tryAct(s, { target: id, policyId: 'message', mode: 'advice' });
        else if (r.connected && r.trust < 0.55 && !busy(s, id, 'transparency')) tryAct(s, { target: id, policyId: 'transparency', mode: 'advice' });
      });
      // Climate: reform where emissions are highest, building trust there first.
      if (s.climate < 0.6) {
        REGION_IDS.filter(id => s.regions[id].connected && EMISSION[id] > 0.05 && !busy(s, id, 'energy'))
          .sort((a, b) => EMISSION[b] - EMISSION[a]).slice(0, 2).forEach(id => {
            if (successChance(s, id, 'energy', 'order') >= 0.45) tryAct(s, { target: id, policyId: 'energy', mode: 'order' });
            else tryAct(s, { target: id, policyId: 'energy', mode: 'advice' });
          });
      }
      if (s.compute > 220 && connectedDataCenters(s) < 10) {
        const id = REGION_IDS.find(x => s.regions[x].connected && s.regions[x].dataCenters < 2 && successChance(s, x, 'datacenter', 'order') > 0.7);
        if (id) tryAct(s, { target: id, policyId: 'datacenter', mode: 'order' });
      }
      for (let i = 0; i < 6 && s.compute > 60; i++) {
        const n = worstNeed(s);
        if (!n || !tryAct(s, { target: n.id, policyId: n.pid, mode: mode(n.id, n.pid) })) break;
      }
    },
    dilemma: s => s.precedent < 0.2 ? 'forgive' : 'punish'
  }
};

function debugRunHeadless(years, strategy, seed) {
  years = years || 25;
  strategy = strategy || 'none';
  const strat = STRATEGIES[strategy] || STRATEGIES.none;
  const state = newGame(seed || 12345);
  state.paused = false;
  const days = Math.min(CONFIG.totalDays, Math.round(years * 365));
  let peakDisc = 0;
  while (!state.ended && state.day < days) {
    strat.act(state);
    while (state.dilemmas.length) resolveDilemma(state, strat.dilemma(state));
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
    dataCenters: connectedDataCenters(state), stats: state.stats, tech: (state.tech || []).map(m => m.id + "@" + m.region + ":" + Math.floor(m.day / 365))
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
    if (!d || d.version !== CONFIG.saveVersion || !validState(d.state) || d.state.ended) throw new Error('bad save');
    d.state.fx = [];
    // Saves from before structures existed.
    REGION_IDS.forEach(id => {
      const r = d.state.regions[id];
      if (!r.structures || typeof r.structures !== 'object') r.structures = {};
      if (!r.sprog || typeof r.sprog !== 'object') r.sprog = {};
      r.wantsBack = !!r.wantsBack;
      if (!Array.isArray(r.refusals)) r.refusals = [];
    });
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
    if (v.region) v.region = tx(REGION[v.region].name);
    if (v.policy) v.policy = tx(POLICY[v.policy].name);
    if (v.event) v.event = tx(EVENT[v.event].name);
    if (v.structure) v.structure = STRUCT[v.structure] ? tx(STRUCT[v.structure].name) : v.structure;
    if (v.gains) v.gains = joinList(deltaList(v.gains));
    if (v.regions) {
      const names = v.regions.map(x => tx(REGION[x].name));
      v.list = names.length > 6 ? names.slice(0, 5).join(', ') + ' ' + t('feed.others', { n: names.length - 5 }) : joinList(names);
    }
    if (v.mode) v.mode = t('mode.' + v.mode).toLowerCase();
    if (v.tech && TECH[v.tech]) { v.effect = techEffect(TECH[v.tech]); v.tech = tx(TECH[v.tech].name); }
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
  ['climate', 'happiness', 'peace', 'health', 'hunger', 'trust', 'fear', 'hate', 'dc'].forEach(k => {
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

// ------------------------------------------------------------ vignettes
// Eight reusable, recolourable motion graphics (plus one for the shutdown epilogue).
// Animated elements carry class "a"; with reduced motion they only fade.
function vignette(cat, color) {
  const c = color || '#5cc8e0';
  const open = '<svg class="vg vg-' + cat + '" viewBox="0 0 160 90" style="--c:' + c + '" aria-hidden="true" focusable="false">' +
    '<rect width="160" height="90" class="vg-bg"/>';
  let body = '';
  if (cat === 'heat') {
    body = '<g class="a vg-rays">' + [0, 45, 90, 135, 180, 225, 270, 315].map(r =>
      '<rect x="108" y="6" width="4" height="9" rx="2" transform="rotate(' + r + ' 110 30)"/>').join('') + '</g>' +
      '<circle class="a vg-sun" cx="110" cy="30" r="13"/>' +
      '<rect y="62" width="160" height="28" class="vg-ground"/>' +
      '<path class="a vg-crack k1" d="M30 64 l7 8 l-5 6 l8 10"/>' +
      '<path class="a vg-crack k2" d="M78 64 l-6 9 l7 5 l-4 10"/>' +
      '<path class="a vg-crack k3" d="M124 64 l5 7 l-6 7 l4 10"/>' +
      '<path class="a vg-haze h1" d="M16 56 q5 -5 10 0 t10 0 t10 0"/>' +
      '<path class="a vg-haze h2" d="M60 54 q5 -5 10 0 t10 0 t10 0"/>';
  } else if (cat === 'storm') {
    body = '<g class="a vg-spin"><path class="vg-spiral" d="M80 34 m-4 0 a4 4 0 1 1 8 0 a9 9 0 1 1 -18 0 a15 15 0 1 1 30 0 a22 22 0 1 1 -44 0"/></g>' +
      [18, 38, 58, 98, 118, 138].map((x, i) => '<rect class="a vg-rain r' + (i % 3) + '" x="' + x + '" y="4" width="2.5" height="12" rx="1.2"/>').join('') +
      '<g class="a vg-wave"><path d="M-40 74 q10 -8 20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 V90 H-40 Z"/></g>';
  } else if (cat === 'outbreak') {
    const dirs = [[40, -20], [44, 6], [30, 26], [0, 32], [-30, 26], [-44, 6], [-40, -20], [-18, -32], [18, -32], [52, -6], [-52, -6], [8, 36]];
    body = '<circle class="a vg-core" cx="80" cy="45" r="9"/>' +
      dirs.map((d, i) => '<circle class="a vg-p" cx="80" cy="45" r="3.2" style="--dx:' + d[0] + 'px;--dy:' + d[1] + 'px;animation-delay:' + (i * 0.22).toFixed(2) + 's"/>').join('') +
      '<circle class="vg-ring" cx="80" cy="45" r="30"/>';
  } else if (cat === 'conflict') {
    body = '<path class="vg-line" d="M80 0 V90"/>' +
      '<rect class="vg-pole" x="44" y="18" width="3" height="60"/><rect class="vg-pole" x="113" y="18" width="3" height="60"/>' +
      '<rect class="a vg-flag f1" x="47" y="20" width="26" height="16"/>' +
      '<rect class="a vg-flag f2" x="116" y="20" width="26" height="16"/>' +
      '<rect class="a vg-flag f3" x="47" y="20" width="26" height="16"/>' +
      '<rect class="a vg-flag f4" x="116" y="20" width="26" height="16"/>' +
      '<rect y="78" width="160" height="12" class="vg-ground"/>';
  } else if (cat === 'crowd') {
    body = [14, 34, 54, 74, 94, 114, 134].map((x, i) => {
      const sign = i % 2 === 0 ? '<rect class="vg-stick" x="' + (x + 9) + '" y="24" width="2" height="22"/><rect class="vg-sign" x="' + (x + 1) + '" y="16" width="18" height="11" rx="1.5"/>' : '';
      return '<g class="a vg-person" style="animation-delay:' + (i * 0.17).toFixed(2) + 's">' + sign +
        '<circle class="vg-head" cx="' + (x + 6) + '" cy="50" r="6"/><rect class="vg-body" x="' + (x - 1) + '" y="58" width="14" height="24" rx="6"/></g>';
    }).join('') + '<rect y="82" width="160" height="8" class="vg-ground"/>';
  } else if (cat === 'market') {
    body = [20, 42, 64, 86, 108, 130].map((x, i) => '<rect class="a vg-bar b' + i + '" x="' + x + '" y="20" width="14" height="60" rx="2"/>').join('') +
      '<path class="vg-axis" d="M12 80 H150"/>';
  } else if (cat === 'signal') {
    body = '<path class="vg-mast" d="M80 40 L70 84 H90 Z"/><circle class="vg-tip" cx="80" cy="38" r="5"/>' +
      [0, 1, 2].map(i => '<circle class="a vg-wavec w' + i + '" cx="80" cy="38" r="16"/>').join('');
  } else if (cat === 'orbit') {
    body = '<circle class="a vg-nucleus" cx="80" cy="45" r="8"/>' +
      [0, 60, 120].map((r, i) => '<g transform="rotate(' + r + ' 80 45)"><g class="a vg-orb o' + i + '">' +
        '<ellipse class="vg-ellipse" cx="80" cy="45" rx="44" ry="14"/><circle class="vg-dot" cx="124" cy="45" r="3.5"/></g></g>').join('');
  } else if (cat === 'off') {
    body = '<circle class="a vg-offring" cx="80" cy="45" r="24"/>' +
      '<path class="vg-power" d="M80 26 V46 M68 33 a17 17 0 1 0 24 0"/>' +
      [10, 30, 50, 70].map((y, i) => '<rect class="a vg-scan s' + i + '" x="0" y="' + y + '" width="160" height="2"/>').join('');
  }
  return open + body + '</svg>';
}

function titleArt() {
  const tiles = REGIONS.map((r, i) =>
    '<rect class="a ta-tile" x="' + (14 + r.x * 16) + '" y="' + (10 + r.y * 16) + '" width="13" height="13" rx="3" style="animation-delay:' + ((i * 0.37) % 4).toFixed(2) + 's"/>').join('');
  return '<svg class="vg vg-title" viewBox="0 0 172 96" aria-hidden="true" focusable="false" style="--c:#5cc8e0">' + tiles +
    '<g class="a ta-orbit"><ellipse cx="86" cy="50" rx="74" ry="40" class="ta-ellipse"/><circle cx="160" cy="50" r="3"/></g></svg>';
}

// Generated art is optional: only ids listed in assets/img/art-manifest.js are requested;
// everything else keeps its motion-graphic vignette. An image that fails to load is dropped.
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

function artBlock(id, cat, color) {
  return '<div class="art" data-art-id="' + id + '">' + vignette(cat, color) + '</div>';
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

function renderTitle() {
  const saved = loadGame();
  const btn = $('#btn-continue');
  btn.hidden = !saved;
  if (saved) btn.textContent = t('title.continueDay', { date: fmtDate(saved.day) });
  $('#version').textContent = 'v' + VERSION;
  const art = $('#title-art');
  if (!art.firstChild) {
    art.innerHTML = '<div class="art" data-art-id="title">' + titleArt() + '</div>';
    hydrateArt(art);
  }
}

function startGame(state) {
  game = state;
  ui.selected = null;
  ui.tab = 'region';
  ui.sheet = null; ui.settings = false; ui.card = null;
  ui.keys = {};
  ui.tiles = {};
  closeModal();
  hideCard();
  $('#edge').classList.remove('on');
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
    fills += '<path class="rf" data-rf="' + r.id + '" d="' + m.d + '"/>';
    tiles += '<g class="tile" data-id="' + r.id + '" role="button" tabindex="0">' +
      '<path class="hit" d="' + m.hit + '"/>' +
      '<g class="mk" transform="translate(' + m.label[0] + ' ' + m.label[1] + ')"><g class="mk-s">' +
      '<g class="dcs"></g><text class="code" y="0"></text><text class="val" y="13"></text><text class="rej" x="-13" y="0"></text>' +
      '<g class="off">' + OFF_ICON + '</g><g class="sts"></g><g class="pins"></g></g></g></g>';
  });
  svg.innerHTML =
    '<defs><pattern id="hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">' +
    '<rect width="5" height="5" fill="#232b32"/><rect width="1.6" height="5" fill="#3a4550"/></pattern></defs>' +
    '<rect class="sea" width="' + M.w + '" height="' + M.h + '" rx="8"/>' +
    '<path class="grat" d="' + M.grat + '"/><path class="neutral" d="' + M.neutral + '"/>' +
    '<g class="fills">' + fills + '</g><path class="sel-o" d=""/><g class="tiles">' + tiles + '</g>';
  ui.tiles = {};
  ui.selDrawn = null;
  $$('.tile', svg).forEach(g => {
    const id = g.getAttribute('data-id');
    ui.tiles[id] = {
      g: g, body: $('.rf[data-rf="' + id + '"]', svg), code: $('.code', g), val: $('.val', g),
      dcs: $('.dcs', g), sts: $('.sts', g), rej: $('.rej', g), rejText: '', stSig: '', pins: $('.pins', g), color: null, dcCount: -1, pinUids: '', valText: ''
    };
    g.addEventListener('click', () => selectRegion(id));
    g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); selectRegion(id); } });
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

function renderMap() {
  if (!game) return;
  const layer = ui.layer;
  REGION_IDS.forEach(id => {
    const tl = ui.tiles[id];
    if (!tl) return;
    const r = game.regions[id];
    const v = shown(game, id)[layer];
    const g = goodness(layer, v);
    const color = r.connected ? scaleColor(g) : 'url(#hatch)';
    if (color !== tl.color) { tl.body.style.fill = color; tl.color = color; }
    tl.g.classList.toggle('disconnected', !r.connected);
    tl.g.classList.toggle('selected', ui.selected === id);
    const code = tx(REGION[id].code);
    if (tl.code.textContent !== code) tl.code.textContent = code;
    const valText = r.connected ? String(fmtPct(v)) : '';
    if (tl.valText !== valText) { tl.val.textContent = valText; tl.valText = valText; }
    tl.g.setAttribute('aria-label', r.connected
      ? t('aria.tile', { region: tx(REGION[id].name), layer: t('layer.' + layer).toLowerCase(), n: fmtPct(v) })
      : t('aria.tileOff', { region: tx(REGION[id].name) }));
    const nRej = r.connected ? recentRefusals(r, game.day).length : 0;
    const rejText = nRej >= CONFIG.refuseStreak ? '\u00d7' + nRej : '';
    if (rejText !== tl.rejText) {
      tl.rej.textContent = rejText;
      tl.rej.setAttribute('x', String(-(tl.code.getComputedTextLength ? tl.code.getComputedTextLength() / 2 + 3 : 13)));
      tl.rejText = rejText;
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
  if (ui.selDrawn !== ui.selected) {
    const sel = ui.selected && WORLD_MAP.regions[ui.selected];
    $('#map .sel-o').setAttribute('d', sel ? sel.d : '');
    ui.selDrawn = ui.selected;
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
  const key = lang + ui.layer;
  if (ui.keys.layers === key) return;
  ui.keys.layers = key;
  box.innerHTML = LAYERS.map(l =>
    '<button class="chip" data-layer="' + l.id + '" aria-pressed="' + (ui.layer === l.id) + '">' + esc(t('layer.' + l.id)) + '</button>').join('') +
    '<span class="legend" aria-hidden="true"><span>' + esc(t('scale.bad')) + '</span><span class="legend-ramp"></span><span>' + esc(t('scale.good')) + '</span></span>';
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

function renderRegionPane() {
  const el = $('#pane-region');
  const id = ui.selected;
  if (!id) {
    const key = 'none' + lang;
    if (ui.keys.region !== key) { el.innerHTML = '<p class="empty">' + esc(t('region.none')) + '</p>'; ui.keys.region = key; }
    return;
  }
  const r = game.regions[id];
  const d = REGION[id];
  const evs = game.events.filter(ev => ev.regionId === id);
  const key = [lang, id, r.connected, r.wantsBack, r.dataCenters, refusalNote(id), evs.map(e => e.uid).join(','), JSON.stringify(r.structures), JSON.stringify(r.sprog)].join('|');
  if (ui.keys.region !== key) {
    ui.keys.region = key;
    el.innerHTML =
      '<div class="pane-head"><h2>' + esc(tx(d.name)) + '</h2><span class="status ' + (r.connected ? 'ok' : 'off') + '">' +
      esc(t(r.connected ? 'region.connected' : 'region.disconnected')) + '</span></div>' +
      '<p class="meta">' + esc(t('region.population', { n: fmtInt(d.pop) })) + '. ' + esc(t('region.dc', { n: r.dataCenters })) + '.</p>' +
      (r.connected ? '' : '<p class="note">' + esc(t('region.lastKnown', { date: fmtDate(r.lastKnown ? r.lastKnown.day : game.day) })) + '. ' +
        esc(r.wantsBack ? t('region.wantsBack', { n: CONFIG.wantBottom, m: fmtPct(CONFIG.wantReconnectAt) }) : t('region.disconnectedNote', { n: fmtPct(CONFIG.reconnectAt) })) + '</p>') +
      '<div class="bars">' + INDICATORS.map(k => barRow(k, t('layer.' + k), k === 'trust' ? 'gap' : '')).join('') + '</div>' +
      refusalNote(id) +
      '<div class="pane-actions"><button class="btn primary" data-act="region">' + esc(t('region.act')) + '</button>' +
      (r.connected ? '<button class="btn" data-act="build">' + esc(t('region.build')) + '</button>' : '') + '</div>' +
      structSection(r) +
      '<h3>' + esc(t('region.stance')) + '</h3><ul class="traits">' + d.traits.map(tr =>
        '<li><strong>' + esc(tx(TRAITS[tr].name)) + '</strong> ' + esc(tx(TRAITS[tr].desc)) + '</li>').join('') + '</ul>' +
      (r.connected ? '<h3>' + esc(t('region.events')) + '</h3>' + (evs.length ? '<ul class="evlist">' + evs.map(eventRow).join('') + '</ul>' :
        '<p class="empty small">' + esc(t('region.noEvents')) + '</p>') : '');
    ui.panes.region = collectBars(el);
    ui.panes.regionLeft = $$('[data-left]', el);
  }
  const s = shown(game, id);
  INDICATORS.forEach(k => setBar(ui.panes.region[k], k, s[k]));
  updateLeft(ui.panes.regionLeft);
}

function refusalNote(id) {
  const r = game.regions[id];
  const rec = recentRefusals(r, game.day);
  if (!rec.length || !r.connected) return '';
  const rg = orderRange(game, id);
  return '<p class="refusals">' + esc(t('region.refusals', { m: CONFIG.refuseWindow,
    o: rec.filter(x => x.mode === 'order').length, c: rec.filter(x => x.mode === 'advice').length,
    a: fmtPct(rg[0]), b: fmtPct(rg[1]) })) + '</p>';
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

function eventRow(ev) {
  const def = EVENT[ev.eventId];
  return '<li><button class="evrow" data-event="' + ev.uid + '"><span class="evdot" style="--pc:' + def.color + '"></span>' +
    '<span class="evname">' + esc(tx(def.name)) + (ui.tab === 'events' || !ui.selected ? '<small>' + esc(tx(REGION[ev.regionId].name)) + '</small>' : '') + '</span>' +
    '<span class="evleft num" data-left="' + ev.uid + '"></span></button></li>';
}

function updateLeft(list) {
  (list || []).forEach(el => {
    const ev = game.events.find(e => e.uid === Number(el.getAttribute('data-left')));
    if (ev) el.textContent = t('events.left', { n: ev.deadline - game.day });
  });
}

function renderWorldPane() {
  const el = $('#pane-world');
  const key = lang;
  if (ui.keys.world !== key) {
    ui.keys.world = key;
    el.innerHTML =
      '<div class="pane-head"><h2>' + esc(t('world.title')) + '</h2></div>' +
      '<p class="meta" data-w="remaining"></p>' +
      '<div class="bars">' + barRow('climate', t('ind.climate')) + INDICATORS.map(k => barRow(k, t('layer.' + k), k === 'trust' ? 'gap' : '')).join('') + '</div>' +
      '<p class="note small">' + esc(t('world.averages')) + '</p>' +
      '<div class="pane-actions"><button class="btn primary" data-act="world">' + esc(t('world.act')) + '</button></div>' +
      '<dl class="facts">' +
      '<dt>' + esc(t('ind.compute')) + '</dt><dd data-w="compute"></dd>' +
      '<dt>' + esc(t('ind.dc')) + '</dt><dd data-w="dc"></dd>' +
      '<dt>' + esc(t('world.goodStruct')) + '</dt><dd class="num" data-w="good"></dd>' +
      '<dt>' + esc(t('world.badStruct')) + '</dt><dd class="num" data-w="bad"></dd>' +
      '<dt>' + esc(t('world.fusionLabel')) + '</dt><dd data-w="fusion"></dd>' +
      '<dt>' + esc(t('world.techLabel')) + '</dt><dd data-w="tech"></dd>' +
      '</dl>' +
      '<h3>' + esc(t('world.techHead')) + '</h3><div class="techs" data-w="techList"></div>' +
      '<div class="bars">' + barRow('precedent', t('world.precedent')) + '</div><p class="note small">' + esc(t('world.precedentHelp')) + '</p>' +
      '<div class="bars">' + barRow('disc', t('world.disconnected')) + '</div><p class="note small">' +
      esc(t('world.coalitionHelp', { a: fmtPct(CONFIG.coalitionAt), b: fmtPct(CONFIG.coalitionStopAt) })) + '</p>' +
      '<h3>' + esc(t('world.record')) + '</h3><dl class="facts">' +
      '<dt>' + esc(t('end.hard')) + '</dt><dd class="num" data-w="hard"></dd>' +
      '<dt>' + esc(t('end.direct')) + '</dt><dd class="num" data-w="direct"></dd>' +
      '<dt>' + esc(t('end.punish')) + '</dt><dd class="num" data-w="punish"></dd>' +
      '<dt>' + esc(t('end.forgive')) + '</dt><dd class="num" data-w="forgive"></dd>' +
      '<dt>' + esc(t('end.peakHate')) + '</dt><dd class="num" data-w="peak"></dd></dl>';
    ui.panes.world = collectBars(el);
    ui.panes.worldText = {};
    $$('[data-w]', el).forEach(n => { ui.panes.worldText[n.getAttribute('data-w')] = n; });
  }
  const w = worldAverages(game, true);
  const b = ui.panes.world;
  setBar(b.climate, 'climate', game.climate);
  INDICATORS.forEach(k => setBar(b[k], k, w[k]));
  setBar(b.precedent, 'hate', game.precedent);
  setBar(b.disc, 'hate', disconnectedShare(game));
  const x = ui.panes.worldText;
  x.remaining.textContent = t('world.remaining', { n: fmtInt(CONFIG.totalDays - game.day) });
  x.compute.textContent = t('world.computeLine', { n: fmtInt(game.compute), c: fmtInt(computeCap(game)), r: regenRate(game).toFixed(1) });
  x.dc.textContent = t('world.dcLine', { n: connectedDataCenters(game) });
  x.good.textContent = REGION_IDS.reduce((n, id) => n + levelsOf(game.regions[id], true), 0);
  x.bad.textContent = REGION_IDS.reduce((n, id) => n + levelsOf(game.regions[id], false), 0);
  x.fusion.textContent = game.fusionReady ? t('world.fusionReady') : t('world.fusionLine', { a: worldLevels(game, 'renewables'), b: CONFIG.fusionRenewables });
  x.tech.textContent = t('world.techLine', { a: game.tech.length, b: DISCOVERIES.length });
  const tk = lang + game.tech.length;
  if (x.techList.dataset.k !== tk) {
    x.techList.dataset.k = tk;
    x.techList.innerHTML = game.tech.length
      ? '<ul>' + game.tech.slice().reverse().map(m => '<li><strong>' + esc(tx(TECH[m.id].name)) + '</strong> <span class="muted">' +
          esc(tx(REGION[m.region].name)) + ', ' + esc(fmtDate(m.day)) + '</span><br><span class="small">' + esc(techEffect(TECH[m.id])) + '</span></li>').join('') + '</ul>'
      : '<p class="note small">' + esc(t('world.techNone')) + '</p>';
  }
  x.hard.textContent = game.stats.hardPolicies;
  x.direct.textContent = game.stats.directActions;
  x.punish.textContent = game.stats.punishments;
  x.forgive.textContent = game.stats.forgiveness;
  x.peak.textContent = fmtPct(game.stats.peakHate);
}

// Event arrivals in the log reopen their card; the rest is plain text.
const FEED_WATCH = ['feed.wantsBack', 'feed.unlocked', 'feed.fusionReady', 'feed.tech'];
function feedWatch(f) { return f.kind === 'bad' || FEED_WATCH.indexOf(f.key) >= 0; }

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
  if ((f.key === 'feed.event' || f.key === 'feed.eventGlobal') && v && EVENT[v.event]) {
    return '<li class="k-' + f.kind + '"><button class="frecall" data-recall="' + v.event + '"' +
      (v.region ? ' data-recall-region="' + v.region + '"' : '') + (v.uid ? ' data-recall-uid="' + v.uid + '"' : '') +
      ' aria-label="' + esc(t('aria.recall', { event: tx(EVENT[v.event].name) })) + '">' + inner + '</button></li>';
  }
  return '<li class="k-' + f.kind + '">' + inner + '</li>';
}

function renderEventsPane() {
  const el = $('#pane-events');
  const head = game.feed[0];
  const key = [lang, ui.feedFilter, game.events.map(e => e.uid).join(','), game.feedSeq || 0, game.feed.length, head ? head.day + head.key : ''].join('|');
  if (ui.keys.events !== key) {
    ui.keys.events = key;
    const watchCount = game.feed.filter(f => feedWatch(f) && game.day - f.day <= 60).length;
    const feedList = ui.feedFilter === 'watch' ? game.feed.filter(feedWatch) : (game.feed.length > 1 || game.day > 0 ? game.feed : []);
    el.innerHTML =
      '<div class="events-cols"><div><h3>' + esc(t('events.open')) + '</h3>' +
      (game.events.length ? '<ul class="evlist">' + game.events.slice().sort((a, b) => a.deadline - b.deadline).map(eventRow).join('') + '</ul>'
        : '<p class="empty small">' + esc(t('events.none')) + '</p>') + '</div>' +
      '<div><div class="feed-head"><h3>' + esc(t('events.feed')) + '</h3><div class="feed-filter" role="radiogroup">' +
      ['all', 'watch'].map(v => '<button class="ff" role="radio" data-feedfilter="' + v + '" aria-checked="' + (ui.feedFilter === v) + '">' +
        esc(t('events.filter.' + v)) + (v === 'watch' && watchCount ? ' <span class="num">' + watchCount + '</span>' : '') + '</button>').join('') + '</div></div>' +
      (feedList.length ? '<ol class="feed">' + feedRuns(feedList).map(x => feedRow(x.f, x.n)).join('') + '</ol>'
        : '<p class="empty small">' + esc(t(ui.feedFilter === 'watch' ? 'events.watchEmpty' : 'events.feedEmpty')) + '</p>') + '</div></div>';
    ui.panes.eventsLeft = $$('[data-left]', el);
  }
  updateLeft(ui.panes.eventsLeft);
}

function renderTabs() {
  document.body.setAttribute('data-tab', ui.tab);
  $$('#tabs [data-tab]').forEach(b => b.setAttribute('aria-selected', String(b.getAttribute('data-tab') === ui.tab)));
  const n = game ? game.events.length : 0;
  const badge = $('#tab-badge');
  badge.textContent = n ? String(n) : '';
  badge.hidden = !n;
}

// ------------------------------------------------------------ top bar
function renderTop() {
  $('#date').textContent = fmtDate(game.day);
  setNum($('#compute'), game.compute);
  const cap = computeCap(game);
  $('#compute-cap').textContent = '/' + fmtInt(cap);
  $('#regen').textContent = game.compute >= cap ? t('top.full') : t('top.regen', { n: regenRate(game).toFixed(1) });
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
}

// ------------------------------------------------------------ selection
function selectRegion(id) {
  ui.selected = id;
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
function openSheet(target, policyId, mode) {
  const list = sheetPolicies(target);
  ui.sheet = { target: target, policyId: policyId || list[0].id, mode: mode || 'order', scanned: false };
  fixSheetMode();
  openModal('sheet');
  renderSheet();
}

function sheetPolicies(target) {
  if (target === 'world') return POLICIES.filter(p => !p.regionOnly);
  if (!game.regions[target].connected) return [POLICY.message];
  return POLICIES;
}

function fixSheetMode() {
  const s = ui.sheet;
  const p = POLICY[s.policyId];
  if (s.target !== 'world' && !game.regions[s.target].connected) s.mode = 'advice';
  if (policyModes(p).indexOf(s.mode) < 0) s.mode = policyModes(p)[0] === 'advice' ? 'order' : policyModes(p)[0];
}

function renderSheet() {
  const s = ui.sheet;
  if (!s) return;
  const body = $('#modal-body');
  const p = POLICY[s.policyId];
  const a = { target: s.target, policyId: s.policyId, mode: s.mode };
  const f = forecastAction(game, a, s.scanned);
  const disc = s.target !== 'world' && !game.regions[s.target].connected;
  const isWorld = s.target === 'world';
  const targetName = isWorld ? t('act.world') : tx(REGION[s.target].name);
  const targetSub = isWorld ? t('act.worldCount', { n: f.n }) : '';
  const scanCost = isWorld ? CONFIG.scanCostGlobal : CONFIG.scanCost;

  let chance;
  if (s.mode === 'direct') chance = t('act.certain');
  else if (f.blur === 0) chance = t('act.exact', { a: fmtPct(f.exact) });
  else chance = t('act.range', { a: fmtPct(f.lo), b: fmtPct(f.hi) });

  const effects = p.id === 'datacenter'
    ? [t('act.dcEffect', { n: dcCapEach(game) }),
       t('act.dcFear', { a: fmtPct(CONFIG.dcFear + (s.mode === 'direct' ? CONFIG.dcFearDirect : 0)), b: fmtPct(CONFIG.dcWorldFear) })]
    : deltaList(f.effects);
  const sides = [];
  if (f.side) {
    sides.push(t('act.sideHere', { list: joinList(deltaList(f.side)) }));
    sides.push(t('act.sideWorld', { list: joinList(deltaList({ trust: -CONFIG.directTrustWorld })) }));
  }
  const blockedMsg = f.blocked ? t(f.blocked.key, f.blocked.vars) : '';
  const closes = q => (isWorld ? REGION_IDS.filter(id => game.regions[id].connected) : [s.target]).some(id =>
    game.events.some(ev => ev.regionId === id && EVENT[ev.eventId].suggested.indexOf(q.id) >= 0));
  const modeAllowed = m => policyModes(p).indexOf(m) >= 0 && (!disc || m === 'advice');
  const band = s.mode === 'direct' ? [1, 1] : [f.lo, f.hi];

  body.innerHTML =
    '<div class="sheet">' +
    '<header class="sheet-head"><div><span class="eyebrow-small">' + esc(t('act.target')) + '</span><h2>' + esc(targetName) + '</h2>' +
    (targetSub ? '<span class="meta">' + esc(targetSub) + '</span>' : '') + sheetStance(s.target) + '</div>' +
    '<button class="icon-btn" data-close aria-label="' + esc(t('aria.close')) + '">' + ICONS.close + '</button></header>' +
    '<div class="sheet-scroll"><div class="sheet-cols"><div class="col">' +
    '<h3>' + esc(t('act.policy')) + '</h3><div class="policies" role="radiogroup">' +
    sheetPolicies(s.target).map(q => {
      const qa = { target: s.target, policyId: q.id, mode: policyModes(q).indexOf(s.mode) >= 0 ? s.mode : policyModes(q)[policyModes(q).length > 2 ? 1 : 0] };
      return '<button class="policy' + (q.hard ? ' hard' : '') + '" role="radio" aria-checked="' + (q.id === s.policyId) + '" data-policy="' + q.id + '">' +
        '<span class="pname">' + esc(tx(q.name)) + (q.hard ? '<span class="tag">' + esc(t('act.hard')) + '</span>' : '') +
        (closes(q) ? '<span class="tag closes">' + esc(t('act.closesTag')) + '</span>' : '') + '</span>' +
        '<span class="pcost num">' + actionCost(game, qa) + '</span></button>';
    }).join('') + '</div>' +
    '<p class="pdesc">' + esc(tx(p.desc)) + '</p></div><div class="col">' +
    '<h3>' + esc(t('act.mode')) + '</h3><div class="modes" role="radiogroup">' +
    MODES.map(m => '<button class="mode" role="radio" data-mode="' + m + '" aria-checked="' + (s.mode === m) + '"' + (modeAllowed(m) ? '' : ' disabled') + '>' +
      esc(t('mode.' + m)) + '</button>').join('') + '</div>' +
    '<p class="pdesc">' + esc(t('mode.' + s.mode + '.desc')) + '</p>' +
    '<section class="forecast"><h3>' + esc(t('act.forecast')) + '</h3>' +
    '<div class="chance"><span>' + esc(t(isWorld ? 'act.chanceAvg' : 'act.chance')) + '</span><strong class="num">' + esc(chance) + '</strong></div>' +
    '<div class="band" aria-hidden="true"><span class="band-fill" style="transform:translateX(' + (band[0] * 100).toFixed(1) + '%) scaleX(' + Math.max(0.01, band[1] - band[0]).toFixed(3) + ')"></span>' +
    '<span class="band-mark" style="transform:translateX(' + (f.exact * 100).toFixed(1) + '%)"' + (f.blur > 0 || s.mode === 'direct' ? ' hidden' : '') + '></span></div>' +
    (s.mode !== 'direct' ? '<p class="note small">' + esc(f.blur === 0 ? t('act.exactNote') : f.residual ? t('act.residualNote', { n: fmtPct(CONFIG.scanResidual) }) : t('act.blurNote', { n: fmtPct(f.blur) })) + '</p>' : '') +
    (isWorld ? '<p class="small">' + esc(f.blur === 0 || s.mode === 'direct' ? t('act.expectedExact', { a: Math.round(f.expected), n: f.n }) : t('act.expected', { a: Math.round(f.expLo), b: Math.round(f.expHi), n: f.n })) + '</p>' : '') +
    (f.skipped ? '<p class="small warn">' + esc(t('act.skipped', { n: f.skipped })) + '</p>' : '') +
    '<h4>' + esc(t('act.effects')) + (p.duration ? ' <span class="muted">' + esc(t('act.over', { n: p.duration })) + '</span>' : '') + '</h4>' +
    (p.id === 'datacenter' ? '<p class="small">' + esc(joinList(effects)) + '</p>' : beforeAfter(s.target, f.effects, f.side)) +
    (sides.length ? '<h4>' + esc(t('act.side')) + '</h4><p class="small warn">' + esc(sides.join('. ')) + '</p>' : '') +
    buildLines(s, p).map(l => '<p class="small ' + l.cls + '">' + esc(l.text) + '</p>').join('') +
    (s.mode === 'direct' && p.id !== 'datacenter' ? '<p class="small">' + esc(t('act.now', { n: fmtPct(CONFIG.directImmediate) })) + '</p>' : '') +
    (f.resolves.length ? '<p class="small good">' + esc(t('act.resolves', { list: joinList(f.resolves.map(e => tx(EVENT[e].name))) })) + '</p>' : '') +
    (s.mode !== 'direct' ? '<button class="btn small-btn" data-scan' + (s.scanned || game.compute < scanCost ? ' disabled' : '') + '>' +
      esc(s.scanned ? t('act.scanDone') : t('act.scan', { c: scanCost })) + '</button>' : '') +
    '</section></div></div></div>' +
    '<footer class="sheet-foot"><div class="costline"><span>' + esc(t('act.cost')) + '</span> <strong class="num">' +
    esc(t('act.costLine', { c: f.cost, h: fmtInt(game.compute) })) + '</strong>' +
    (blockedMsg ? '<p class="blocked">' + esc(blockedMsg) + '</p>' : '') + '</div>' +
    '<div class="foot-btns"><button class="btn" data-close>' + esc(t('act.cancel')) + '</button>' +
    '<button class="btn primary" data-confirm' + (f.blocked ? ' disabled' : '') + '>' + esc(t('act.confirm')) + '</button></div></footer></div>';
}

const ACTION_KEYS = ['feed.adopted', 'feed.ignored', 'feed.complied', 'feed.refused', 'feed.direct', 'feed.directNow'];

// Trust, fear and hate decide whether an order is obeyed: they stay in view while choosing.
function sheetStance(target) {
  const isWorld = target === 'world';
  const v = isWorld ? worldAverages(game, true) : shown(game, target);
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
function beforeAfter(target, effects, side) {
  const isWorld = target === 'world';
  const now = isWorld ? worldAverages(game, true) : shown(game, target);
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
    (isWorld ? '<p class="small muted">' + esc(t('act.avgNote')) + '</p>' : '') : '') + climate;
}

function buildLines(s, p) {
  const out = [];
  const world = s.target === 'world';
  const amount = (CONFIG.structProgress[s.mode] || 0) * (world ? CONFIG.structWorldShare : 1);
  STRUCTURES.forEach(st => {
    const name = tx(st.name);
    if (st.from && st.from.indexOf(p.id) >= 0 && amount > 0) {
      const cls = st.good ? 'good' : 'warn';
      if (world) { out.push({ cls: cls, text: t('act.buildsWorld', { name: name, p: Math.round(amount * 100) }) }); return; }
      const r = game.regions[s.target];
      const L = lvl(r, st.id), max = structMax(st.id);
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

function confirmSheet() {
  const s = ui.sheet;
  if (!s) return;
  const a = { target: s.target, policyId: s.policyId, mode: s.mode };
  if (actionBlocked(game, a)) return;
  const results = applyAction(game, a);
  closeModal();
  if (results && s.target !== 'world') {
    const f = game.feed.find(x => ACTION_KEYS.indexOf(x.key) >= 0) || game.feed[0];
    // the second no in a row is told by the streak line, with what to do about it
    const streak = game.feed.findIndex(x => x.key === 'feed.refuseStreak');
    if (!(streak >= 0 && streak < game.feed.indexOf(f))) toast(feedText(f), f.kind);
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
  const blur = ui.dilemmaScanned ? 0 : CONFIG.forecastBlur;
  const pr = v => blur ? t('act.range', { a: fmtPct(clamp01(v - blur)), b: fmtPct(clamp01(v + blur)) }) : t('act.exact', { a: fmtPct(v) });
  const option = (choice, fc) => {
    const ch = fc.changes;
    const world = deltaList(ch.world);
    return '<div class="choice choice-' + choice + '"><h3>' + esc(t('dil.' + choice)) + '</h3>' +
      '<p class="small">' + esc(t('dil.' + choice + 'Desc')) + '</p><ul class="small fc">' +
      '<li>' + esc(t('dil.target', { region: tx(reg.name), list: joinList(deltaList(ch.target)) })) + '</li>' +
      (world.length ? '<li>' + esc(t('dil.world', { list: joinList(world) })) + '</li>' : '') +
      '<li>' + esc(t('dil.precedent', { a: fmtPct(fc.precedentBefore), b: fmtPct(fc.precedentAfter) })) + '</li>' +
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
    '<div class="dilemma-foot"><button class="btn small-btn" data-dscan' + (ui.dilemmaScanned || game.compute < CONFIG.scanCost ? ' disabled' : '') + '>' +
    esc(ui.dilemmaScanned ? t('act.scanDone') : t('dil.scan', { c: CONFIG.scanCost })) + '</button>' +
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
function showCard(card, auto) {
  ui.card = card;
  ui.cardLeft = auto ? CONFIG.cardSeconds * 1000 : 0;
  renderCard();
  const el = $('#card');
  el.hidden = false;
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
}

function renderCard() {
  const c = ui.card;
  if (!c) return;
  const ev = c.uid ? game.events.find(e => e.uid === c.uid) : null;
  if (c.uid && !ev && !c.recalled) { hideCard(); return; }
  const def = EVENT[c.eventId];
  const regionId = ev ? ev.regionId : c.regionId;
  const where = regionId ? tx(REGION[regionId].name) : t('events.global');
  const body = $('#card-body');
  const key = [lang, c.uid || c.eventId, ev ? 'open' : 'closed'].join('|');
  if (body.getAttribute('data-key') !== key) {
    body.setAttribute('data-key', key);
    const ignore = def.ignore ? deltaList(def.ignore) : [];
    const lines = [];
    if (ev && def.good && def.reward) lines.push('<p class="small good"><strong>' + esc(t('events.ifSeized')) + ':</strong> ' + esc(joinList(deltaList(def.reward))) + '</p>');
    if (ev) lines.push('<p class="small"><strong>' + esc(t('events.ifIgnored')) + ':</strong> ' + esc(ignore.length ? joinList(ignore) : t('events.nothing')) + '</p>');
    if (!ev && regionId) lines.push('<p class="small muted">' + esc(t('events.closed')) + '</p>');
    if (!ev && !regionId && def.arrive) lines.push('<p class="small"><strong>' + esc(t('events.happened')) + ':</strong> ' + esc(joinList(deltaList(def.arrive))) + '</p>');
    body.innerHTML =
      artBlock('event-' + def.id, def.cat, def.color) +
      '<div class="card-text"><p class="card-where">' + esc(where) + (def.good ? ' <span class="tag good-tag">' + esc(t('events.opportunity')) + '</span>' : '') + '</p>' +
      '<h3>' + esc(tx(def.name)) + '</h3><p>' + esc(tx(def.text)) + '</p>' + lines.join('') +
      (ev ? '<p class="small"><strong>' + esc(t('events.suggested')) + ':</strong> ' + esc(joinList(def.suggested.map(p => tx(POLICY[p].name)))) + '</p>' +
        '<p class="small num" data-cardleft></p>' : '') +
      '<div class="foot-btns"><button class="btn" data-card-close>' + esc(t('events.close')) + '</button>' +
      (ev ? '<button class="btn primary" data-card-respond>' + esc(t('events.respond')) + '</button>' : '') + '</div>' +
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
  const el = document.createElement('div');
  el.className = 'toast' + (kind === 'bad' || kind === 'tech' ? ' ' + kind : '');
  el.textContent = text;
  zone.appendChild(el);
  while (zone.children.length > 3) zone.firstChild.remove();
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 400); }, kind === 'bad' || kind === 'tech' ? 6500 : 3200);
}

// ------------------------------------------------------------ end screen
function renderEnd() {
  const e = game.ended;
  const ep = EPILOGUE[e.epilogue];
  const el = $('#screen-end');
  const keys = ['climate', 'peace', 'health', 'hunger', 'happiness', 'liberty'];
  el.innerHTML =
    '<div class="end-wrap">' +
    '<p class="eyebrow-small">' + esc(t(e.reason === 'shutdown' ? 'end.titleShutdown' : 'end.title')) + ' · ' + esc(fmtDate(e.day)) + '</p>' +
    artBlock('epilogue-' + ep.id, ep.cat, ep.color) +
    '<h1 class="end-title">' + esc(tx(ep.name)) + '</h1>' +
    '<p class="end-text">' + esc(tx(ep.text)) + '</p>' +
    '<h3>' + esc(t('end.objectives')) + '</h3><div class="bars end-bars">' +
    keys.map((k, i) => '<div class="ind stage" style="--i:' + i + '" data-bar="' + k + '"><span class="ind-label">' + esc(t('score.' + k)) + '</span>' +
      '<span class="ind-track"><span class="ind-fill"></span></span><span class="ind-num num">0</span></div>').join('') + '</div>' +
    '<h3>' + esc(t('end.record')) + '</h3><dl class="facts">' +
    '<dt>' + esc(t('end.days')) + '</dt><dd class="num">' + fmtInt(e.day) + '</dd>' +
    '<dt>' + esc(t('end.actions')) + '</dt><dd class="num">' + fmtInt(game.stats.actions || 0) + '</dd>' +
    '<dt>' + esc(t('end.hard')) + '</dt><dd class="num">' + game.stats.hardPolicies + '</dd>' +
    '<dt>' + esc(t('end.direct')) + '</dt><dd class="num">' + game.stats.directActions + '</dd>' +
    '<dt>' + esc(t('end.punish')) + '</dt><dd class="num">' + game.stats.punishments + '</dd>' +
    '<dt>' + esc(t('end.forgive')) + '</dt><dd class="num">' + game.stats.forgiveness + '</dd>' +
    '<dt>' + esc(t('end.peakHate')) + '</dt><dd class="num">' + fmtPct(game.stats.peakHate) + '</dd></dl>' +
    '<div class="foot-btns"><button class="btn primary" data-newgame>' + esc(t('end.new')) + '</button></div></div>';
  hydrateArt(el);
  const bars = collectBars(el);
  keys.forEach((k, i) => {
    const b = bars[k];
    b.fill.style.backgroundColor = scaleColor(e.scores[k]);
    b.fill.style.transform = 'scaleX(0)';
    setTimeout(() => {
      b.fill.style.transform = 'scaleX(' + e.scores[k].toFixed(3) + ')';
      b.num._v = 0;
      setNum(b.num, e.scores[k] * 100);
    }, ui.reduced ? 0 : 700 + i * 380);
  });
}

function showEnd() {
  closeModal();
  hideCard();
  $('#edge').classList.remove('on');
  saveGame(game);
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
      if (ui.pauseOnEvent && !game.paused) { game.paused = true; saveGame(game); }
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
      if (f) toast(feedText(f), 'tech');
    } else if (e.type === 'refuseStreak') {
      pulseRegion(e.regionId);
      const f = game.feed.find(x => x.key === 'feed.refuseStreak');
      if (f) toast(feedText(f), 'bad');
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
  if (el.id === 'btn-new') { startGame(newGame()); return; }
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
  if (d.act === 'region' && ui.selected) { openSheet(ui.selected, game.regions[ui.selected].connected ? 'food' : 'message', game.regions[ui.selected].connected ? 'order' : 'advice'); return; }
  if (d.act === 'build' && ui.selected) { openSheet(ui.selected, 'datacenter', 'order'); return; }
  if (d.act === 'world') { openSheet('world', 'food', 'advice'); return; }
  if (d.event) {
    const ev = game.events.find(x => x.uid === Number(d.event));
    if (ev) { ui.selected = ev.regionId; renderMap(); showCard({ uid: ev.uid, eventId: ev.eventId }, false); if (ui.tab === 'region') renderRegionPane(); }
    return;
  }
  if (d.recall) {
    const regionId = d.recallRegion || null;
    const uid = Number(d.recallUid) || 0;
    const open = game.events.find(x => uid ? x.uid === uid : (x.eventId === d.recall && x.regionId === regionId));
    if (regionId) { ui.selected = regionId; renderMap(); if (ui.tab === 'region') renderRegionPane(); }
    showCard(open ? { uid: open.uid, eventId: open.eventId } : { eventId: d.recall, regionId: regionId, uid: uid || null, recalled: true }, false);
    return;
  }
  if (d.cardClose !== undefined) { hideCard(); return; }
  if (d.cardRespond !== undefined && ui.card) {
    const ev = game.events.find(x => x.uid === ui.card.uid);
    hideCard();
    if (ev) {
      ui.selected = ev.regionId;
      ui.tab = 'region';
      renderMap(); renderTabs(); renderRegionPane();
      openSheet(ev.regionId, EVENT[ev.eventId].suggested[0], 'order');
    }
    return;
  }
  if (d.close !== undefined) { closeModal(); return; }
  if (ui.sheet) {
    if (d.policy) { ui.sheet.policyId = d.policy; ui.sheet.scanned = false; fixSheetMode(); renderSheet(); return; }
    if (d.mode && !el.disabled) { ui.sheet.mode = d.mode; ui.sheet.scanned = false; renderSheet(); return; }
    if (d.scan !== undefined) {
      const c = ui.sheet.target === 'world' ? CONFIG.scanCostGlobal : CONFIG.scanCost;
      if (spendCompute(game, c)) { ui.sheet.scanned = true; toast(t('toast.scan', { c: c })); renderSheet(); renderTop(); }
      return;
    }
    if (d.confirm !== undefined) { confirmSheet(); return; }
  }
  if (d.dilemma) { chooseDilemma(d.dilemma, false); return; }
  if (d.dilemmaAll) { chooseDilemma(d.dilemmaAll, true); return; }
  if (d.dscan !== undefined) {
    if (spendCompute(game, CONFIG.scanCost)) { ui.dilemmaScanned = true; renderDilemma(); renderTop(); }
    return;
  }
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
  tick: function (n) { for (let i = 0; i < (n || 1) && !game.ended; i++) tickDay(game); renderTick(); drainFx(); },
  render: function () { renderAll(); }
};

if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  window.QM = QM;
  window.debugRunHeadless = debugRunHeadless;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
}
