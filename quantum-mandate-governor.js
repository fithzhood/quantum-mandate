// Quantum Mandate (v56): the governor's desk.
// Where a head of state has handed you the government (aiRule), you are no longer only the AI that advises
// the world: you are also the government of that country, with what a government can do to its neighbours
// and to itself. Five acts, each open and on the record: invade a neighbour, sign a pact with one, send it
// aid, put it under embargo, and change the state religion. They cost compute and days like any action.
// Loaded after quantum-mandate-terror.js, before the engine (hooks in quantum-mandate.js).

const GOV_CONFIG = {
  days: 3,                 // days that pass for each act
  cool: 180,               // the same act from the same country, at most once in this many days
  faithCool: 1095,         // the state religion, at most once in three years
  // an AI that attacks a country: the world does not shrug (v59, after the playtest found 3 and 2 too mild)
  invade: { cost: 60, worldFear: 0.06, worldTrust: -0.06, targetHate: 0.15, faithHit: -0.04, faithAll: -0.03, allyHate: 0.08, susp: 0.1 },
  pact: { cost: 25, years: 5, peace: 0.03, targetTrust: 0.04 },
  aid: { cost: 15, here: { happiness: -0.02, hunger: 0.01 }, there: { hunger: -0.05, health: 0.02, trust: 0.05, hate: -0.03 } },
  embargo: { cost: 12, there: { happiness: -0.04, inflation: 0.05, hate: 0.05 }, here: { inflation: 0.02 }, weak: 0.15, weakDays: 180 },
  faith: { cost: 40, shift: 0.5, here: { hate: 0.08, peace: -0.05, happiness: -0.03 }, gain: 0.08, loss: 0.1 },
  // governing too long: after `grace` days part of the country sees an occupier, and its grudge feeds
  // the same grief that breeds armed cells (quantum-mandate-terror.js). Per million inhabitants a day.
  chance: { min: 0.05, max: 0.95, pactBonus: 0.1, pactAffinity: 0.3, aidBonus: 0.2, embargoBase: 0.6, embargoForce: 0.5, leak: 0.4,
    breakthrough: 0.15, repelled: -0.12 },
  rule: { grace: 730, grief: 0.6, perYear: 0.6, max: 2.4 },
  giveBackGrief: 0.4     // handing the government back takes away this share of the grief
};

const GOV_ACTS = ['invade', 'pact', 'aid', 'embargo', 'faith'];

// the religion of a country can change: the engine reads faith shares through faithOf(), which looks here first
function govFaithShares(state, id) { return (state.faithOver && state.faithOver[id]) || FAITH[id] || {}; }

function pacted(state, a, b) {
  return (state.pacts || []).some(p => p.until > state.day && ((p.a === a && p.b === b) || (p.a === b && p.b === a)));
}

function govCoolLeft(state, o, act) {
  const r = state.regions[o];
  const last = r.gov && r.gov[act];
  if (last == null) return 0;
  return Math.max(0, last + (act === 'faith' ? GOV_CONFIG.faithCool : GOV_CONFIG.cool) - state.day);
}

// the neighbours an act can be aimed at; faith has no target
function govTargets(state, o, act) {
  if (act === 'faith') return [];
  const w = warOf(state, o);
  return realmNeighbors(state, o).filter(q => {
    if (act === 'invade') return !warOf(state, q) && !w && !pacted(state, o, q);
    if (act === 'pact') return !pacted(state, o, q) && !(w && warEnemies(w, o).indexOf(q) >= 0);
    return true;
  });
}

function govBlocked(state, o, act, target, faithPick) {
  const r = state.regions[o];
  if (!r || !r.aiRule) return 'gov.noRule';
  const cl = govCoolLeft(state, o, act);
  if (cl > 0) return 'gov.cool';
  if (state.compute < GOV_CONFIG[act].cost) return 'gov.noCompute';
  if (act === 'faith') return faithPick ? null : 'gov.pickFaith';
  if (!target || govTargets(state, o, act).indexOf(target) < 0) return 'gov.pickTarget';
  return null;
}

// Acts towards another country can fail. A pact and aid must be accepted: the neighbour weighs them like
// advice from you (its trust, hate, leader, government), a little more willingly because they are offers.
// An embargo must hold: it depends on how strong you are next to it. An invasion always starts a war,
// but the first blow can break through or be thrown back: the chance follows the two strengths.
function govChance(state, o, act, target) {
  if (act === 'faith' || !target) return 1;
  const tr = state.regions[target];
  if (tr.aiRule || tr.puppet) return act === 'invade' ? govForce(state, o, target) : 1;
  const G = GOV_CONFIG.chance;
  if (act === 'pact') return clamp(successChance(state, target, 'peace', 'advice') + G.pactBonus + (typeof affinity === 'function' ? G.pactAffinity * affinity(state, o, target).v : 0), G.min, G.max);
  if (act === 'aid') return clamp(successChance(state, target, 'food', 'advice') + G.aidBonus, G.min, G.max);
  if (act === 'embargo') { const a = realmStrength(state, o), b = realmStrength(state, target); return clamp(G.embargoBase + G.embargoForce * (a - b) / (a + b || 1), G.min, G.max); }
  if (act === 'invade') return govForce(state, o, target);
  return 1;
}
function govForce(state, o, target) {
  const a = realmStrength(state, o), b = realmStrength(state, target), G = GOV_CONFIG.chance;
  return clamp(a / (a + b || 1), G.min, G.max);
}

function bumpRealmFaith(state, o, gain, loss, toward) {
  const shares = realmFaith(state, o);
  for (const t in shares) if (t !== toward && shares[t] > 0.05) bumpFaith(state, t, -loss * shares[t]);
  if (toward && toward !== 'secular' && state.faith[toward] != null) bumpFaith(state, toward, gain);
}

function govAct(state, o, act, target, faithPick) {
  if (govBlocked(state, o, act, target, faithPick)) return false;
  const G = GOV_CONFIG, g = G[act];
  if (!spendCompute(state, g.cost)) return false;
  const r = state.regions[o];
  r.gov = r.gov || {};
  r.gov[act] = state.day;
  state.stats.govActs = (state.stats.govActs || 0) + 1;
  const ok = rand(state) < govChance(state, o, act, target);
  if (!ok && (act === 'pact' || act === 'aid')) {
    log(state, act === 'pact' ? 'feed.govRefusedPact' : 'feed.govRefusedAid', { region: target, target: o }, 'warn');
    return 'refused';
  }
  if (act === 'invade') {
    const w = startWar(state, [o], [target], 'war');
    if (w) w.front = clamp(w.front + (ok ? G.chance.breakthrough : G.chance.repelled), -1, 1);
    bumpWorld(state, { fear: g.worldFear, trust: g.worldTrust });
    bumpRealm(state, target, { hate: g.targetHate }, false);
    if (typeof alliesOf === 'function') alliesOf(state, target).forEach(q => bumpRealm(state, q, { hate: g.allyHate }, false));
    TRADITIONS.forEach(tr => { if (state.faith[tr.id] != null) bumpFaith(state, tr.id, g.faithAll); });
    state.suspicion = clamp01(state.suspicion + g.susp);
    const mf = mainFaith(target);
    if (mf && state.faith[mf] != null) bumpFaith(state, mf, g.faithHit);
    log(state, ok ? 'feed.govInvade' : 'feed.govRepelled', { region: o, target: target }, 'bad');
  } else if (act === 'pact') {
    state.pacts = (state.pacts || []).filter(p => p.until > state.day);
    state.pacts.push({ a: o, b: target, until: state.day + Math.round(365 * g.years) });
    bumpRealm(state, o, { peace: g.peace }, false);
    bumpRealm(state, target, { peace: g.peace, trust: g.targetTrust }, false);
    log(state, 'feed.govPact', { region: o, target: target, n: g.years }, 'good');
  } else if (act === 'aid') {
    bumpRealm(state, o, g.here, false);
    bumpRealm(state, target, g.there, false);
    log(state, 'feed.govAid', { region: o, target: target }, 'good');
  } else if (act === 'embargo') {
    // a leaky embargo still costs you at home, and bites the neighbour less
    const m = ok ? 1 : G.chance.leak, there = {};
    for (const k in g.there) there[k] = g.there[k] * m;
    bumpRealm(state, target, there, false);
    bumpRealm(state, o, g.here, false);
    const tr = state.regions[target];
    tr.weak = Math.max(tr.weak || 0, state.day + g.weakDays);
    tr.weakBy = Math.max(tr.weakBy || 0, g.weak * m);
    log(state, ok ? 'feed.govEmbargo' : 'feed.govLeaky', { region: o, target: target }, 'warn');
  } else if (act === 'faith') {
    state.faithOver = state.faithOver || {};
    realmOf(state, o).forEach(id => {
      const now = Object.assign({}, govFaithShares(state, id));
      const next = {};
      // the others lose half their faithful; the chosen faith gains half of everyone else
      for (const t in now) if (t !== faithPick) next[t] = now[t] * (1 - g.shift);
      if (faithPick !== 'secular') next[faithPick] = (now[faithPick] || 0) + g.shift * (1 - (now[faithPick] || 0));
      for (const t in next) next[t] = Math.round(Math.min(0.95, next[t]) * 100) / 100;
      state.faithOver[id] = next;
    });
    FAITH_LIVE = state.faithOver;
    bumpRealm(state, o, g.here, false);
    bumpRealmFaith(state, o, g.gain, g.loss, faithPick);
    log(state, 'feed.govFaith', { region: o, faith: faithPick }, 'warn');
  }
  return true;
}

// each day: how long you have governed, and the grudge that grows after the grace years
function govRuleGrief(state, id) {
  const r = state.regions[id], R = GOV_CONFIG.rule;
  const over = state.day - r.aiSince - R.grace;
  return over > 0 ? Math.min(R.max, R.grief + R.perYear * over / 365) : 0;
}
function govDaily(state) {
  owners(state).forEach(o => {
    const r = state.regions[o];
    if (!r.aiRule) { if (r.aiSince != null) r.aiSince = null; return; }
    if (r.aiSince == null) r.aiSince = state.day;
    const add = govRuleGrief(state, o);
    if (add > 0 && r.connected) realmOf(state, o).forEach(id => { const x = state.regions[id]; x.grief = (x.grief || 0) + add; });
  });
}

// ---------------------------------------------------------------- views
function fmtYears(days) { return (Math.round(days / 365 * 10) / 10).toLocaleString(lang === 'it' ? 'it-IT' : 'en-GB'); }
function govKey(state, o) {
  return (state.regions[o].aiSince != null ? Math.floor((state.day - state.regions[o].aiSince) / 30) : '') + GOV_ACTS.map(a => govCoolLeft(state, o, a) > 0 ? 'c' : state.compute >= GOV_CONFIG[a].cost ? 'y' : 'n').join('') + (warOf(state, o) ? 'w' : '');
}

// the section in the region pane of a country you govern
function govSection(state, o) {
  const r = state.regions[o];
  if (!r.aiRule) return '';
  const since = r.aiSince != null ? state.day - r.aiSince : 0, R = GOV_CONFIG.rule;
  const ruleLine = '<p class="small ' + (since > R.grace ? 'warn' : 'muted') + '">' + esc(since > R.grace
    ? t('gov.ruleOver', { y: fmtYears(since), n: fmtInt(Math.round(govRuleGrief(state, o) * 30)) })
    : t('gov.ruleUnder', { y: fmtYears(since), g: Math.round(R.grace / 365) })) + '</p>';
  return '<h3>' + esc(t('gov.head')) + '</h3><p class="note small">' + esc(t('gov.intro')) + '</p>' + ruleLine + '<div class="gov-acts">' +
    GOV_ACTS.map(a => {
      const cl = govCoolLeft(state, o, a);
      const off = cl > 0 || state.compute < GOV_CONFIG[a].cost || (a !== 'faith' && !govTargets(state, o, a).length);
      return '<button class="btn small-btn" data-gov="' + a + '"' + (off ? ' disabled' : '') + '>' + esc(t('gov.' + a)) +
        ' <span class="num mcost">' + GOV_CONFIG[a].cost + '</span></button>';
    }).join('') + '</div>' +
    GOV_ACTS.filter(a => govCoolLeft(state, o, a) > 0).map(a => '<p class="small muted">' + esc(t('gov.coolLine', { act: t('gov.' + a), n: govCoolLeft(state, o, a) })) + '</p>').join('');
}

function govEffectLines(state, o, act, target, faithPick) {
  const g = GOV_CONFIG[act];
  const out = [];
  const name = id => tx(REGION[id].name);
  if (act === 'invade') {
    if (target) {
      const a = realmStrength(state, o), b = realmStrength(state, target);
      out.push(t('gov.invadeForce', { a: Math.round(a), b: Math.round(b), target: name(target) }));
    }
    out.push(t('gov.invadeFx', { f: fmtPct(g.worldFear), tr: fmtPct(-g.worldTrust), h: fmtPct(g.targetHate), a: fmtPct(g.allyHate), fa: fmtPct(-g.faithAll), s: fmtPct(g.susp) }));
  } else if (act === 'pact') out.push(t('gov.pactFx', { n: g.years, p: fmtPct(g.peace), tr: fmtPct(g.targetTrust) }));
  else if (act === 'aid') out.push(t('gov.aidFx', { here: joinList(deltaList(g.here)), there: joinList(deltaList(g.there)) }));
  else if (act === 'embargo') out.push(t('gov.embargoFx', { there: joinList(deltaList(g.there)), here: joinList(deltaList(g.here)), w: fmtPct(g.weak), d: g.weakDays }));
  else if (act === 'faith') {
    const now = realmFaith(state, o);
    out.push(Object.keys(now).some(k => now[k] >= 0.05) ? t('gov.faithNow', { list: faithList(now) }) : t('gov.faithNowSecular'));
    out.push(t('gov.faithFx', { here: joinList(deltaList(g.here)), n: Math.round(GOV_CONFIG.faithCool / 365) }));
  }
  return out;
}

// the modal: one act, its target, what it does, the price
function renderGov() {
  const s = ui.gov;
  if (!s) return;
  const o = s.o, act = s.act;
  const targets = govTargets(game, o, act);
  if (act !== 'faith' && targets.indexOf(s.target) < 0) s.target = targets[0] || null;
  const blocked = govBlocked(game, o, act, s.target, s.faith);
  const pick = act === 'faith'
    ? '<h4>' + esc(t('gov.pickFaithHead')) + '</h4><div class="modes four" role="radiogroup">' + TRADITIONS.map(tr => tr.id).concat('secular').map(f =>
      '<button class="mode" role="radio" data-gov-faith="' + f + '" aria-checked="' + (s.faith === f) + '">' + esc(f === 'secular' ? t('gov.secular') : tx(TRADITIONS.find(x => x.id === f).name)) + '</button>').join('') + '</div>'
    : '<h4>' + esc(t('gov.pickTargetHead')) + '</h4><div class="modes" role="radiogroup">' + (targets.length ? targets.map(q =>
      '<button class="mode" role="radio" data-gov-target="' + q + '" aria-checked="' + (s.target === q) + '">' + esc(tx(REGION[q].name)) +
      (pacted(game, o, q) ? ' <span class="muted small">' + esc(t('gov.pactTag')) + '</span>' : '') + '</button>').join('') : '<p class="small muted">' + esc(t('gov.noTargets')) + '</p>') + '</div>';
  $('#modal-body').innerHTML =
    '<div class="sheet gov"><header class="sheet-head"><div><span class="eyebrow-small">' + esc(t('gov.head')) + ' · ' + esc(tx(REGION[o].name)) + '</span>' +
    '<h2>' + esc(t('gov.' + act)) + '</h2></div><button class="icon-btn" data-close aria-label="' + esc(t('aria.close')) + '">' + ICONS.close + '</button></header>' +
    '<div class="sheet-scroll"><p class="pdesc">' + esc(t('gov.' + act + 'Desc')) + '</p>' + pick +
    (act !== 'faith' && s.target ? '<div class="chance"><span>' + esc(t('gov.chance.' + act)) + '</span><strong class="num">' + fmtPct(govChance(game, o, act, s.target)) + '%</strong></div>' +
      '<p class="note small">' + esc(t('gov.chanceWhy.' + act)) + '</p>' : '') +
    (act !== 'faith' && s.target ? '<p class="small gov-picked">' + esc(t('gov.picked', { region: tx(REGION[s.target].name) })) + '</p>' : '') +
    govEffectLines(game, o, act, s.target, s.faith).map(l => '<p class="small">' + esc(l) + '</p>').join('') + '</div>' +
    '<footer class="sheet-foot"><div class="costline"><span>' + esc(t('act.cost')) + '</span> <strong class="num">' +
    esc(t('act.costLine', { c: GOV_CONFIG[act].cost, h: fmtInt(game.compute) })) + '</strong> <span class="days-cost">' + esc(t('act.days', { n: GOV_CONFIG.days })) + '</span>' +
    (blocked && blocked !== 'gov.pickFaith' && blocked !== 'gov.pickTarget' ? '<p class="blocked">' + esc(t(blocked, { n: govCoolLeft(game, o, act) })) + '</p>' : '') + '</div>' +
    '<div class="foot-btns"><button class="btn" data-close>' + esc(t('act.cancel')) + '</button>' +
    '<button class="btn primary" data-gov-ok' + (blocked ? ' disabled' : '') + '>' + esc(t('act.confirm')) + '</button></div></footer></div>';
}

Object.assign(STRINGS.it, {
  'gov.head': 'Da governo', 'gov.intro': 'Qui sei il governo del paese: oltre alle politiche di sempre, puoi agire verso i vicini e sulla religione di stato. Sono atti pubblici: il mondo li vede.',
  'gov.invade': 'Invadi un vicino', 'gov.pact': 'Patto con un vicino', 'gov.aid': 'Aiuti a un vicino', 'gov.embargo': 'Embargo su un vicino', 'gov.faith': 'Religione di stato',
  'gov.invadeDesc': 'L’esercito del paese che governi attacca un vicino. Comincia una guerra vera: se il fronte sfonda, il vicino passa sotto di te. Il mondo vede un’IA che fa guerra.',
  'gov.pactDesc': 'Un patto di non aggressione, firmato alla luce del sole: fra voi due non scoppiano guerre per il tempo del patto, e la pace sale da entrambe le parti.',
  'gov.aidDesc': 'Il paese che governi manda grano, medici e soldi al vicino. Lì ti ringraziano; qui qualcuno brontola.',
  'gov.embargoDesc': 'Chiudi le frontiere al commercio con il vicino. Si indebolisce, e in guerra combatte peggio; i prezzi salgono anche da te, e lì ti odiano un po’ di più.',
  'gov.faithDesc': 'Cambi la religione riconosciuta dallo stato, o lo dichiari laico. Metà dei fedeli segue la legge, l’altra metà no. Le autorità della fede scelta ti guardano meglio, quelle che perdono fedeli peggio, e il paese si divide.',
  'gov.invadeForce': 'Forza: la tua {a}, {target} {b}. Il fronte si sposta verso chi è più forte.',
  'gov.invadeFx': 'Paura nel mondo +{f}, fiducia nel mondo −{tr}, odio nel paese invaso +{h} e nei suoi alleati +{a}, tutte le fedi −{fa}, sospetto +{s}. La guerra porta morti e fame da entrambe le parti, ogni giorno.',
  'gov.pactFx': 'Per {n} anni niente guerre fra voi. Pace +{p} da entrambe le parti, fiducia nel vicino +{tr}.',
  'gov.aidFx': 'Qui: {here}. Nel vicino: {there}.',
  'gov.embargoFx': 'Nel vicino: {there}, e combatte {w}% peggio per {d} giorni. Qui: {here}.',
  'gov.faithNow': 'Oggi: {list}.', 'gov.faithNowSecular': 'Oggi il paese è in gran parte laico.',
  'gov.faithFx': 'Nel paese: {here}. Si può cambiare una volta ogni {n} anni.',
  'gov.pickTargetHead': 'Verso chi', 'gov.pickFaithHead': 'Quale religione', 'gov.secular': 'Stato laico',
  'gov.pactTag': 'patto', 'gov.picked': 'Scelto: {region}.', 'gov.noTargets': 'Nessun vicino possibile adesso.',
  'gov.coolLine': '{act}: di nuovo fra {n} giorni.',
  'gov.chance.pact': 'Probabilità che accetti', 'gov.chance.aid': 'Probabilità che accetti', 'gov.chance.embargo': 'Probabilità che regga', 'gov.chance.invade': 'Probabilità di sfondare',
  'gov.chanceWhy.pact': 'Il vicino pesa la proposta come un tuo consiglio (fiducia, odio, il suo capo, la sua forma di governo), un po’ più volentieri perché è un’offerta, e di più se le vostre idee sono vicine. Se rifiuta, il calcolo è perso e per sei mesi non puoi riproporlo.',
  'gov.chanceWhy.aid': 'Il vicino pesa gli aiuti come un tuo consiglio, ma un dono si accetta più volentieri. Se li rifiuta, il calcolo è perso.',
  'gov.chanceWhy.embargo': 'Dipende da quanto sei forte rispetto al vicino. Se non regge, il contrabbando passa: lì l’effetto è meno della metà, mentre i prezzi da te salgono lo stesso.',
  'gov.chanceWhy.invade': 'Segue le due forze. La guerra comincia comunque; se il primo colpo sfonda, il fronte parte a tuo favore, se viene respinto parte contro di te.',
  'feed.govRefusedPact': '{region} rifiuta il patto proposto da {target}.', 'feed.govRefusedAid': '{region} rifiuta gli aiuti di {target}.', 'feed.govRepelled': '{region} invade {target}, ma il primo attacco viene respinto.',
  'feed.govLeaky': '{region} mette {target} sotto embargo, ma il contrabbando passa.',
  'gov.ruleUnder': 'Governi da {y} anni. Dopo {g} anni una parte del paese comincia a vederti come un occupante, e il rancore può far nascere cellule armate.',
  'gov.ruleOver': 'Governi da {y} anni: una parte del paese ti vede come un occupante. Il rancore contro di te sale di circa {n} per milione al mese, e può far nascere cellule armate. Restituire il governo ne toglie buona parte.',
  'gov.cool': 'Di nuovo fra {n} giorni.', 'gov.noCompute': 'Calcolo insufficiente.', 'gov.noRule': 'Non governi questo paese.',
  'feed.govInvade': '{region} invade {target}: l’IA che governa fa la guerra.',
  'feed.govPact': '{region} e {target} firmano un patto di non aggressione per {n} anni.',
  'feed.govAid': '{region} manda aiuti a {target}.',
  'feed.govEmbargo': '{region} mette {target} sotto embargo.',
  'feed.govFaith': '{region} cambia la religione di stato: {faith}.'
});
Object.assign(STRINGS.en, {
  'gov.head': 'As the government', 'gov.intro': 'Here you are the country’s government: besides the usual policies, you can act towards the neighbours and on the state religion. These are public acts: the world sees them.',
  'gov.invade': 'Invade a neighbour', 'gov.pact': 'Pact with a neighbour', 'gov.aid': 'Aid to a neighbour', 'gov.embargo': 'Embargo on a neighbour', 'gov.faith': 'State religion',
  'gov.invadeDesc': 'The army of the country you govern attacks a neighbour. A real war begins: if the front breaks, the neighbour falls under you. The world sees an AI waging war.',
  'gov.pactDesc': 'A non-aggression pact, signed in the open: no war breaks out between the two of you while it lasts, and peace rises on both sides.',
  'gov.aidDesc': 'The country you govern sends grain, doctors and money to the neighbour. They thank you there; here some grumble.',
  'gov.embargoDesc': 'You close the borders to trade with the neighbour. It weakens, and fights worse in a war; prices rise at home too, and over there they hate you a little more.',
  'gov.faithDesc': 'You change the religion the state recognises, or declare it secular. Half the faithful follow the law, half do not. The authorities of the chosen faith look on you better, those who lose followers worse, and the country splits.',
  'gov.invadeForce': 'Strength: yours {a}, {target} {b}. The front moves towards the stronger side.',
  'gov.invadeFx': 'Fear in the world +{f}, trust in the world −{tr}, hate in the invaded country +{h} and in its allies +{a}, every faith −{fa}, suspicion +{s}. War brings deaths and hunger on both sides, every day.',
  'gov.pactFx': 'For {n} years no war between you. Peace +{p} on both sides, trust in the neighbour +{tr}.',
  'gov.aidFx': 'Here: {here}. In the neighbour: {there}.',
  'gov.embargoFx': 'In the neighbour: {there}, and it fights {w}% worse for {d} days. Here: {here}.',
  'gov.faithNow': 'Today: {list}.', 'gov.faithNowSecular': 'Today the country is largely secular.',
  'gov.faithFx': 'In the country: {here}. It can change once every {n} years.',
  'gov.pickTargetHead': 'Towards whom', 'gov.pickFaithHead': 'Which religion', 'gov.secular': 'Secular state',
  'gov.pactTag': 'pact', 'gov.picked': 'Chosen: {region}.', 'gov.noTargets': 'No possible neighbour right now.',
  'gov.coolLine': '{act}: again in {n} days.',
  'gov.chance.pact': 'Chance it accepts', 'gov.chance.aid': 'Chance it accepts', 'gov.chance.embargo': 'Chance it holds', 'gov.chance.invade': 'Chance to break through',
  'gov.chanceWhy.pact': 'The neighbour weighs the offer like advice from you (trust, hate, its leader, its government), a little more willingly because it is an offer, and more if your ideas are close. If it refuses, the compute is lost and you cannot offer again for six months.',
  'gov.chanceWhy.aid': 'The neighbour weighs the aid like advice from you, but a gift is easier to accept. If it refuses, the compute is lost.',
  'gov.chanceWhy.embargo': 'It depends on how strong you are next to the neighbour. If it does not hold, smuggling gets through: there the effect is less than half, while prices at home rise all the same.',
  'gov.chanceWhy.invade': 'It follows the two strengths. The war starts either way; if the first blow breaks through, the front starts in your favour, if it is thrown back, against you.',
  'feed.govRefusedPact': '{region} turns down the pact offered by {target}.', 'feed.govRefusedAid': '{region} turns down the aid from {target}.', 'feed.govRepelled': '{region} invades {target}, but the first attack is thrown back.',
  'feed.govLeaky': '{region} puts {target} under embargo, but smuggling gets through.',
  'gov.ruleUnder': 'You have governed for {y} years. After {g} years part of the country starts to see you as an occupier, and the grudge can breed armed cells.',
  'gov.ruleOver': 'You have governed for {y} years: part of the country sees you as an occupier. The grudge against you grows by about {n} per million a month, and can breed armed cells. Handing the government back takes much of it away.',
  'gov.cool': 'Again in {n} days.', 'gov.noCompute': 'Not enough compute.', 'gov.noRule': 'You do not govern this country.',
  'feed.govInvade': '{region} invades {target}: the AI in government goes to war.',
  'feed.govPact': '{region} and {target} sign a non-aggression pact for {n} years.',
  'feed.govAid': '{region} sends aid to {target}.',
  'feed.govEmbargo': '{region} puts {target} under embargo.',
  'feed.govFaith': '{region} changes the state religion: {faith}.'
});
