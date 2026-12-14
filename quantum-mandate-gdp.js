// Quantum Mandate (v59): the wealth of countries.
// Every region has a GDP per inhabitant, in thousands of dollars a year. It grows by itself (poorer
// countries catch up), and the indicators push it: peace, health and happiness help; hunger, prices out of
// control, war, an embargo and being cut off from you hold it back. It matters in three places: a richer
// country fights better (war strength), a shrinking economy makes people unhappy and a growing one a
// little happier, and the map has a layer for it. Same numbers in the invented world: the slots are the same.
// Loaded after quantum-mandate-alliances.js, before the engine (hooks in quantum-mandate.js).

const GDP_CONFIG = {
  // GDP per inhabitant at the start, thousands of dollars a year (rounded, purchasing power, about 2030)
  start: { canada: 60, usa: 85, mexico: 22, southam: 20, brazil: 19, uk: 56, eu: 54, easteu: 38, russia: 33,
    northafrica: 14, mideast: 30, westafrica: 6, eastafrica: 4, southafrica: 10, centralasia: 15, southasia: 10,
    china: 28, japankorea: 50, seasia: 17, oceania: 58 },
  base: 0.015,           // yearly growth everyone has
  catchUp: 0.025,         // extra yearly growth of the poorest, falling to 0 at `rich`
  rich: 80,
  peace: 0.03,           // per point of peace above (or below) `mid`
  health: 0.02,
  happiness: 0.015,
  mid: 0.5,
  hunger: 0.04,          // per point of hunger
  inflation: 0.08,       // per point of inflation above `inflPain`
  inflPain: 0.25,
  war: 0.04,             // yearly loss while at war
  off: 0.02,             // yearly loss while cut off from you
  embargo: 0.03,         // yearly loss while weakened by an embargo
  min: -0.06, max: 0.08,  // yearly growth stays within these
  mood: 0.15,            // happiness per day = growth per year x mood / 365
  force: 0.25,           // war strength x (GDP / world average) ^ force
  low: 2, high: 100      // the map layer runs on a log scale between these
};

function gdpStart(id) { return GDP_CONFIG.start[id] || 15; }

// yearly growth of a territory today
function gdpGrowth(state, id) {
  const G = GDP_CONFIG, r = state.regions[id];
  const o = ownerOf(state, id);
  let g = G.base + G.catchUp * Math.max(0, 1 - r.gdp / G.rich);
  g += G.peace * (r.peace - G.mid) + G.health * (r.health - G.mid) + G.happiness * (r.happiness - G.mid);
  g -= G.hunger * r.hunger + G.inflation * Math.max(0, (r.inflation || 0) - G.inflPain);
  if (warOf(state, o)) g -= G.war;
  if (!r.connected) g -= G.off;
  if ((r.weak || 0) > state.day) g -= G.embargo;
  if (typeof schoolGrowth === 'function') g += schoolGrowth(state, id);
  return clamp(g, G.min, G.max);
}

function gdpDaily(state) {
  const G = GDP_CONFIG;
  REGION_IDS.forEach(id => {
    const r = state.regions[id];
    if (!isFinite(r.gdp)) r.gdp = gdpStart(id);
    const g = gdpGrowth(state, id);
    r.gdpG = g;
    // an economy can shrink a lot, not vanish: never below a third of where it started
    r.gdp = Math.max(gdpStart(id) / 3, r.gdp * (1 + g / 365));
    if (r.connected) r.happiness = clamp01(r.happiness + g * G.mood / 365);
  });
}

function worldGdp(state) {
  let tot = 0, pop = 0, grow = 0;
  REGION_IDS.forEach(id => { const r = state.regions[id], v = (isFinite(r.gdp) ? r.gdp : gdpStart(id)) * REGION[id].pop; tot += v; pop += REGION[id].pop; grow += v * (r.gdpG || 0); });
  return { total: tot, perHead: tot / (pop || 1), growth: tot ? grow / tot : 0 };
}
function realmGdp(state, o) {
  let tot = 0, pop = 0;
  realmOf(state, o).forEach(id => { const r = state.regions[id]; tot += (isFinite(r.gdp) ? r.gdp : gdpStart(id)) * REGION[id].pop; pop += REGION[id].pop; });
  return { total: tot, perHead: tot / (pop || 1) };
}
// how much richer than the world average a realm is, for war strength
function gdpForce(state, o) {
  return Math.pow(Math.max(0.05, realmGdp(state, o).perHead / (worldGdp(state).perHead || 1)), GDP_CONFIG.force);
}

// ---------------------------------------------------------------- the map layer and the lines
LAYERS.push({ id: 'gdp' });
function layerV(state, id, layer) {
  if (layer === 'gdp') { const r = state.regions[id]; return isFinite(r.gdp) ? r.gdp : gdpStart(id); }
  return shown(state, id)[layer];
}
function layerG(layer, v) { return layer === 'gdp' ? gdpGood(v) : goodness(layer, v); }
function layerFmt(layer, v) { return layer === 'gdp' ? fmtGdp(v) : String(fmtPct(v)); }
function gdpFromGood(g) { const G = GDP_CONFIG; return Math.exp(Math.log(G.low) + g * (Math.log(G.high) - Math.log(G.low))); }
function gdpGood(v) { const G = GDP_CONFIG; return clamp01((Math.log(v) - Math.log(G.low)) / (Math.log(G.high) - Math.log(G.low))); }
function fmtGdp(v) { return String(Math.round(v)); }
function fmtGrowth(g) {
  const v = Math.round(g * 1000) / 10;
  return (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toLocaleString(lang === 'it' ? 'it-IT' : 'en-GB');
}
// thousands of billions of dollars: 1 = one trillion
function fmtTrillions(v) { return (Math.round(v / 100) / 10).toLocaleString(lang === 'it' ? 'it-IT' : 'en-GB'); }

// what a policy does to growth while its effect lasts, in points a year (the same weights as gdpGrowth)
function gdpEffectLine(state, target, d) {
  if (!d) return '';
  const G = GDP_CONFIG;
  let infl = 0;
  if (d.inflation) {
    const now = target === 'world' ? worldAverages(state, true).inflation : (shown(state, target).inflation || 0);
    infl = Math.max(0, now + d.inflation - G.inflPain) - Math.max(0, now - G.inflPain);
  }
  const dg = G.peace * (d.peace || 0) + G.health * (d.health || 0) + G.happiness * (d.happiness || 0) - G.hunger * (d.hunger || 0) - G.inflation * infl;
  if (Math.abs(dg) < 0.0005) return '';
  return '<p class="small' + (dg < 0 ? ' warn' : '') + '">' + esc(t('gdp.effect', { g: fmtGrowth(dg) })) + '</p>';
}

function gdpLine(state, o) {
  const rg = realmGdp(state, o), r = state.regions[o];
  return '<p class="small' + ((r.gdpG || 0) < 0 ? ' warn' : '') + '">' + esc(t('gdp.region', { n: fmtGdp(rg.perHead), g: fmtGrowth(r.gdpG || 0), t: fmtTrillions(rg.total) })) + '</p>';
}
function gdpWorldLine(state) {
  const w = worldGdp(state);
  return t('gdp.world', { n: fmtGdp(w.perHead), g: fmtGrowth(w.growth), t: fmtTrillions(w.total) });
}

Object.assign(STRINGS.it, {
  'layer.gdp': 'PIL',
  'gdp.region': 'PIL per abitante: {n} mila dollari l’anno, {g}% l’anno. In tutto {t} mila miliardi.',
  'gdp.world': 'PIL del mondo: {t} mila miliardi di dollari, {n} mila per abitante, {g}% l’anno. Crescono di più i paesi poveri, in pace e in salute; fame, prezzi fuori controllo, guerre, embarghi e scollegamenti lo frenano. Un paese più ricco combatte meglio, e un’economia che si restringe rende la gente infelice.',
  'scale.gdp': 'mila dollari per abitante',
  'gdp.effect': 'Crescita del PIL: {g} punti l’anno, finché l’effetto dura.',
  'aria.tileGdp': '{region}, PIL per abitante {n} mila dollari'
});
Object.assign(STRINGS.en, {
  'layer.gdp': 'GDP',
  'gdp.region': 'GDP per inhabitant: {n} thousand dollars a year, {g}% a year. {t} trillion in all.',
  'gdp.world': 'World GDP: {t} trillion dollars, {n} thousand per inhabitant, {g}% a year. Poor countries at peace and in good health grow faster; hunger, prices out of control, wars, embargoes and being cut off hold it back. A richer country fights better, and a shrinking economy makes people unhappy.',
  'scale.gdp': 'thousand dollars per inhabitant',
  'gdp.effect': 'GDP growth: {g} points a year, while the effect lasts.',
  'aria.tileGdp': '{region}, GDP per inhabitant {n} thousand dollars'
});
