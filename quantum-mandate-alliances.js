// Quantum Mandate (v57): alliances between neighbours.
// Two neighbouring countries with similar ideas (the same kind of government, the same faith, at peace)
// can ally. An alliance binds them: part of what you do to one reaches the other, and in a war they fight
// together. A drastic change of government can break it; an old, close alliance can end in a union, the
// two countries becoming one. Alliances are made and broken by the countries, not by the AI.
// Loaded after quantum-mandate-governor.js, before the engine (hooks in quantum-mandate.js).

const ALLY_CONFIG = {
  formAt: 0.6,            // affinity needed to ally
  breakAt: 0.45,          // below this, an alliance breaks
  form: 0.0002,           // daily chance for each pair of neighbours that could ally
  maxAllies: 2,
  spill: 0.3,             // share of a policy's effects that reaches the allies
  mergeYears: 8,          // an alliance must be this old before a union
  mergeAt: 0.7,           // and this close
  mergePeace: 0.5,        // and both at peace
  merge: 0.0006,          // daily chance once all of the above hold (about one in five years)
  unionSecHate: 0.5       // a united land secedes only if hate goes past this
};

// how close two countries' ideas are, 0 to 1, and why
function affinity(state, a, b) {
  const ra = state.regions[a], rb = state.regions[b];
  const why = [];
  let v = 0;
  const ga = regimeOf(state, a), gb = regimeOf(state, b);
  if (ra.puppet || rb.puppet) return { v: 0, why: ['puppet'] };
  if (ga === gb) { v += 0.5; why.push('regime'); }
  else if ((ga === 'dict' && gb === 'party') || (ga === 'party' && gb === 'dict') || (ga === 'demo' && gb === 'king') || (ga === 'king' && gb === 'demo')) { v += 0.25; why.push('regimeNear'); }
  const fa = mainFaithShare(a), fb = mainFaithShare(b);
  if (fa.f && fa.f === fb.f) { v += 0.25; why.push('faith'); }
  else if (!fa.f && !fb.f) { v += 0.15; why.push('secular'); }
  const pa = realmAvg(state, a, false).peace, pb = realmAvg(state, b, false).peace;
  if (pa > 0.5 && pb > 0.5) { v += 0.1; why.push('peace'); }
  const w = warOf(state, a);
  if (w && warEnemies(w, a).indexOf(b) >= 0) return { v: 0, why: ['war'] };
  return { v: Math.min(1, v), why: why };
}
// the main faith only if it shapes at least 30% of the country
function mainFaithShare(id) {
  const f = mainFaith(id);
  return { f: f && (faithOf(id)[f] || 0) >= 0.3 ? f : null };
}

function alliesOf(state, o) {
  return (state.alliances || []).filter(x => x.a === o || x.b === o).map(x => x.a === o ? x.b : x.a);
}
function allied(state, a, b) { return alliesOf(state, a).indexOf(b) >= 0; }

// v71: who signs (or tears up) an alliance, frozen at that moment for the card with the two faces
function allyFace(state, o) {
  const r = state.regions[o], L = r.leader;
  if (r.aiRule) return { ai: true };
  return L ? Object.assign(leaderRef(L), { pic: L.pic, look: L.look, puppet: !!r.puppet }) : null;
}
function allyCard(state, kind, a, b, cause) {
  state.fx.push({ type: 'ally', kind: kind, a: a, b: b, cause: cause || null, fa: allyFace(state, a), fb: allyFace(state, b) });
}
function breakAlliance(state, al, why) {
  state.alliances = state.alliances.filter(x => x !== al);
  if (why) { log(state, 'feed.allyBreak', { region: al.a, target: al.b, cause: why }, 'warn'); allyCard(state, 'break', al.a, al.b, why); }
}

function updateAlliances(state) {
  const C = ALLY_CONFIG;
  state.alliances = state.alliances || [];
  // gone: one side was conquered or united; changed: the ideas are no longer close
  state.alliances.slice().forEach(al => {
    if (ownerOf(state, al.a) !== al.a || ownerOf(state, al.b) !== al.b) { breakAlliance(state, al, null); return; }
    const af = affinity(state, al.a, al.b);
    if (af.v < C.breakAt) breakAlliance(state, al, af.why.indexOf('war') >= 0 ? 'war' : af.why.indexOf('puppet') >= 0 ? 'puppet' : 'regime');
  });
  // a union: old, close, at peace
  state.alliances.slice().forEach(al => {
    if (state.day - al.since < C.mergeYears * 365 || warOf(state, al.a) || warOf(state, al.b)) return;
    if (affinity(state, al.a, al.b).v < C.mergeAt) return;
    if (realmAvg(state, al.a, false).peace < C.mergePeace || realmAvg(state, al.b, false).peace < C.mergePeace) return;
    if (rand(state) < C.merge) unite(state, al);
  });
  // new alliances
  const pairs = [];
  owners(state).forEach(o => {
    if (alliesOf(state, o).length >= C.maxAllies) return;
    realmNeighbors(state, o).forEach(q => {
      if (q < o || allied(state, o, q) || alliesOf(state, q).length >= C.maxAllies) return;
      if (affinity(state, o, q).v >= C.formAt) pairs.push([o, q]);
    });
  });
  pairs.forEach(pq => {
    if (rand(state) >= C.form) return;
    state.alliances.push({ a: pq[0], b: pq[1], since: state.day });
    state.stats.alliances = (state.stats.alliances || 0) + 1;
    log(state, 'feed.allyForm', { region: pq[0], target: pq[1] }, 'info');
    allyCard(state, 'form', pq[0], pq[1]);
  });
}

// two allies become one country: the smaller joins the larger, without a war and without occupation
function unite(state, al) {
  const big = realmPop(state, al.a) >= realmPop(state, al.b) ? al.a : al.b;
  const small = big === al.a ? al.b : al.a;
  allyCard(state, 'union', big, small);   // before the smaller country's leader steps down
  state.alliances = state.alliances.filter(x => x !== al);
  realmOf(state, small).forEach(id => {
    const r = state.regions[id];
    r.owner = big;
    r.union = true;
    r.unionDay = state.day;
    r.conquered = null;
    r.puppet = false;
    r.aiRule = false;
    r.leader = null;
    r.claim = null;
  });
  if (!state.regions[big].connected) setRealmConnected(state, big, false);
  state.dilemmas = state.dilemmas.filter(d => d.regionId !== small);
  // the smaller country's other alliances pass to the union when they still make sense
  state.alliances.slice().forEach(x => {
    if (x.a !== small && x.b !== small) return;
    const other = x.a === small ? x.b : x.a;
    state.alliances = state.alliances.filter(y => y !== x);
    if (other !== big && !allied(state, big, other) && alliesOf(state, big).length < ALLY_CONFIG.maxAllies)
      state.alliances.push({ a: big, b: other, since: x.since });
  });
  state.stats.unions = (state.stats.unions || 0) + 1;
  log(state, 'feed.allyUnion', { region: big, target: small }, 'warn');
}

// a war drags the allies in, each on its friend's side
function allyJoinWar(state, w) {
  if (w.kind !== 'war') return;
  [[w.a, w.b], [w.b, w.a]].forEach(sides => {
    const mine = sides[0], theirs = sides[1];
    mine.slice().forEach(o => alliesOf(state, o).forEach(q => {
      if (mine.indexOf(q) >= 0 || theirs.indexOf(q) >= 0 || warOf(state, q)) return;
      if (theirs.some(x => allied(state, q, x))) return;
      mine.push(q);
      log(state, 'feed.allyJoin', { region: q, target: o }, 'bad');
    }));
  });
}

// part of a policy done on a country reaches its allies: the good of it, and the reaction to how it was done
function allySpill(state, o, p, mode) {
  const C = ALLY_CONFIG;
  const allies = alliesOf(state, o);
  if (!allies.length || p.special) return;
  allies.forEach(q => realmOf(state, q).forEach(id => {
    if (!state.regions[id].connected) return;
    const d = policyDeltas(id, p, mode, state);
    const deltas = {};
    const dur = p.duration || 1;
    for (const k in d) if (k !== 'climate') deltas[k] = d[k] * C.spill / dur;
    state.activeEffects.push({ regionId: id, policyId: p.id, deltas: deltas, climate: 0, daysLeft: dur, ai: true, hidden: mode === 'covert' || mode === 'puppet' });
    if (mode === 'direct') {
      const s = directSide(id), r = state.regions[id];
      r.fear = clamp01(r.fear + s.fear * C.spill);
      r.hate = clamp01(r.hate + s.hate * C.spill);
      r.trust = clamp01(r.trust + s.trust * C.spill);
    } else if (mode === 'advice') {
      const r = state.regions[id];
      r.trust = clamp01(r.trust + CONFIG.adviceTrust * C.spill);
    }
  }));
}

// ---------------------------------------------------------------- views
function allyKey(state, o) {
  return alliesOf(state, o).join(',') + '|' + realmOf(state, o).filter(id => state.regions[id].union).join(',');
}
function allyLines(state, o) {
  const allies = alliesOf(state, o);
  const out = [];
  if (allies.length) {
    out.push('<p class="small">' + esc(t('ally.line', { list: joinList(allies.map(q => tx(REGION[q].name))), n: fmtPct(ALLY_CONFIG.spill) })) + '</p>');
    allies.forEach(q => {
      const al = state.alliances.find(x => (x.a === o && x.b === q) || (x.a === q && x.b === o));
      const af = affinity(state, o, q);
      out.push('<p class="note small">' + esc(t('ally.why', { region: tx(REGION[q].name), date: fmtDate(al.since), list: joinList(af.why.map(w => t('ally.why.' + w))) })) + '</p>');
    });
  }
  return out.join('');
}
function allySheetLine(s) {
  if (s.target === 'world') return '';
  const allies = alliesOf(game, s.target);
  if (!allies.length) return '';
  return '<p class="small muted">' + esc(t('ally.sheet', { list: joinList(allies.map(q => tx(REGION[q].name))), n: fmtPct(ALLY_CONFIG.spill) })) + '</p>';
}

Object.assign(STRINGS.it, {
  'ally.line': 'Alleata con {list}: il {n}% di ciò che fai qui arriva anche lì, nel bene e nel male, e in guerra combattono insieme.',
  'ally.why': '{region}, dal {date}: {list}. Un cambio di governo drastico può rompere l’alleanza; un’alleanza lunga e stretta può finire in un paese solo.',
  'ally.why.regime': 'stessa forma di governo', 'ally.why.regimeNear': 'governi simili', 'ally.why.faith': 'stessa fede',
  'ally.why.secular': 'entrambi in gran parte laici', 'ally.why.peace': 'entrambi in pace', 'ally.why.war': 'in guerra fra loro', 'ally.why.puppet': 'un governo fantoccio',
  'ally.sheet': 'Alleata con {list}: il {n}% degli effetti arriva anche lì, e così la reazione al modo in cui agisci.',
  'region.union': 'unita a {owner} dal {date}, per scelta dei due paesi',
  'ally.form': 'Nuova alleanza', 'ally.break': 'Alleanza rotta', 'ally.union': 'Due paesi diventano uno',
  'ally.ai': 'Governato da {ai}', 'ally.noLeader': 'Nessun capo di stato', 'ally.puppet': 'risponde a te',
  'feed.allyForm': '{region} e {target} si alleano.',
  'feed.allyBreak': '{region} e {target} rompono l’alleanza: {cause}.',
  'ally.break.regime': 'il nuovo governo non la vuole', 'ally.break.war': 'sono in guerra fra loro', 'ally.break.puppet': 'uno dei due ha un governo fantoccio',
  'feed.allyJoin': '{region} entra in guerra al fianco di {target}, sua alleata.',
  'feed.allyUnion': '{target} si unisce a {region}: due alleati diventano un paese solo.'
});
Object.assign(STRINGS.en, {
  'ally.line': 'Allied with {list}: {n}% of what you do here reaches them too, for better or worse, and in a war they fight together.',
  'ally.why': '{region}, since {date}: {list}. A drastic change of government can break the alliance; a long, close alliance can end in a single country.',
  'ally.why.regime': 'the same form of government', 'ally.why.regimeNear': 'similar governments', 'ally.why.faith': 'the same faith',
  'ally.why.secular': 'both largely secular', 'ally.why.peace': 'both at peace', 'ally.why.war': 'at war with each other', 'ally.why.puppet': 'a puppet government',
  'ally.sheet': 'Allied with {list}: {n}% of the effects reach them too, and so does the reaction to how you act.',
  'region.union': 'united with {owner} since {date}, by choice of both countries',
  'ally.form': 'A new alliance', 'ally.break': 'Alliance broken', 'ally.union': 'Two countries become one',
  'ally.ai': 'Governed by {ai}', 'ally.noLeader': 'No head of state', 'ally.puppet': 'answers to you',
  'feed.allyForm': '{region} and {target} form an alliance.',
  'feed.allyBreak': '{region} and {target} break their alliance: {cause}.',
  'ally.break.regime': 'the new government does not want it', 'ally.break.war': 'they are at war with each other', 'ally.break.puppet': 'one of them has a puppet government',
  'feed.allyJoin': '{region} goes to war beside its ally {target}.',
  'feed.allyUnion': '{target} joins {region}: two allies become one country.'
});
