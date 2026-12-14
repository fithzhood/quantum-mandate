// Quantum Mandate (v65): programmes, what to do with the compute left over late in the mandate.
// Proposed by the playtest bot once its research was complete: "now I have the compute; it is time I lack".
// - Response teams in a country: for two years its natural crises (heat, storms, epidemics) arrive with
//   more days before they expire, and advice that answers one of them is heeded more often.
// - Scholarships in a country: for five years its GDP grows faster, and it trusts you a little more at once.
// Loaded after quantum-mandate-gdp.js, before the engine (hooks in spawnEvent, successChance, gdpGrowth).

const PROG_CONFIG = {
  teams: { cost: 150, days: 730, cats: ['heat', 'storm', 'outbreak'], extra: 10, advice: 0.15, actDays: 3 },
  school: { cost: 300, days: 1825, growth: 0.005, trust: 0.03, actDays: 3 }
};

function progCost(state, kind) {
  return Math.round(PROG_CONFIG[kind].cost * (1 + CONFIG.precedentCost * (state.precedent || 0)));
}
function progUntil(state, o, kind) {
  return Math.min.apply(null, realmOf(state, o).map(id => (state.regions[id].prog || {})[kind] || 0));
}
function progOn(state, id, kind) {
  const r = state.regions[id];
  return !!(r && r.prog && r.prog[kind] > state.day);
}
// a natural crisis under the response teams: more days before it expires
function teamsExtraDays(state, regionId, def) {
  if (!def || def.fork || def.good || PROG_CONFIG.teams.cats.indexOf(def.cat) < 0) return 0;
  return progOn(state, regionId, 'teams') ? PROG_CONFIG.teams.extra : 0;
}
// advice that answers an open natural crisis in a country with teams is heeded more often
function teamsAdvice(state, o, policyId) {
  const T = PROG_CONFIG.teams;
  return realmOf(state, o).some(id => progOn(state, id, 'teams') && state.events.some(ev => {
    const def = EVENT[ev.eventId];
    return ev.regionId === id && !def.fork && !def.good && T.cats.indexOf(def.cat) >= 0 && def.suggested.indexOf(policyId) >= 0;
  })) ? T.advice : 0;
}
function schoolGrowth(state, id) { return progOn(state, id, 'school') ? PROG_CONFIG.school.growth : 0; }

function progStart(state, o, kind) {
  const c = progCost(state, kind);
  if (state.compute < c || progUntil(state, o, kind) > state.day || !state.regions[o].connected) return false;
  state.compute -= c;
  const P = PROG_CONFIG[kind];
  realmOf(state, o).forEach(id => { const r = state.regions[id]; if (!r.prog) r.prog = {}; r.prog[kind] = state.day + P.days; });
  if (kind === 'school') bumpRealm(state, o, { trust: P.trust }, false);
  state.stats.programs = (state.stats.programs || 0) + 1;
  log(state, 'feed.prog.' + kind, { region: o, c: c }, 'good');
  spendDays(state, P.actDays);
  return true;
}

function progKey(state, o) {
  return [ui.progArm, state.compute >= progCost(state, 'teams'), state.compute >= progCost(state, 'school'), progUntil(state, o, 'teams'), progUntil(state, o, 'school')].join('/');
}
function progSection(state, o) {
  if (!state.regions[o].connected) return '';
  const T = PROG_CONFIG.teams, S = PROG_CONFIG.school;
  return '<h3>' + esc(t('prog.head')) + '</h3><p class="note small">' + esc(t('prog.help')) + '</p><ul class="outlets">' +
    ['teams', 'school'].map(kind => {
      const until = progUntil(state, o, kind), on = until > state.day, c = progCost(state, kind), key = o + ':' + kind, armed = ui.progArm === key;
      const what = kind === 'teams'
        ? t('prog.teamsWhat', { d: T.extra, a: fmtPct(T.advice), y: Math.round(T.days / 365) })
        : t('prog.schoolWhat', { g: fmtGrowth(S.growth).replace('+', ''), y: Math.round(S.days / 365), tr: fmtPct(S.trust) });
      return '<li><button class="btn small-btn' + (armed ? ' armed' : '') + '" data-prog="' + key + '"' + (on || state.compute < c ? ' disabled' : '') + '>' +
        esc(armed ? t('prog.confirm', { what: t('prog.' + kind), region: tx(REGION[o].name) }) : t('prog.' + kind)) + ' <span class="num">' + esc(t('faiths.cost', { c: c, d: PROG_CONFIG[kind].actDays })) + '</span></button>' +
        '<span class="small">' + esc(on ? t('prog.until', { date: fmtDate(until) }) : what) + '</span></li>';
    }).join('') + '</ul>';
}

Object.assign(STRINGS.it, {
  'prog.head': 'Programmi',
  'prog.help': 'Lavori lunghi pagati col tuo calcolo, per quando ne avanza.',
  'prog.teams': 'Squadre di pronto intervento', 'prog.school': 'Borse di studio',
  'prog.teamsWhat': 'Per {y} anni, qui, caldo, tempeste ed epidemie arrivano con {d} giorni in più prima di scadere, e un consiglio che risponde a una di queste crisi viene accolto {a} punti più spesso.',
  'prog.schoolWhat': 'Per {y} anni il PIL qui cresce di {g} punti l’anno in più; la fiducia sale subito di {tr}.',
  'prog.confirm': 'Conferma: {what}, {region}',
  'prog.until': 'Attivo fino al {date}.',
  'feed.prog.teams': '{region}: squadre di pronto intervento per due anni, {c} di calcolo.',
  'feed.prog.school': '{region}: borse di studio per cinque anni, {c} di calcolo.'
});
Object.assign(STRINGS.en, {
  'prog.head': 'Programmes',
  'prog.help': 'Long work paid with your compute, for when you have some to spare.',
  'prog.teams': 'Response teams', 'prog.school': 'Scholarships',
  'prog.teamsWhat': 'For {y} years, here, heat, storms and epidemics arrive with {d} more days before they expire, and advice that answers one of those crises is heeded {a} points more often.',
  'prog.schoolWhat': 'For {y} years GDP here grows {g} points a year faster; trust rises by {tr} at once.',
  'prog.confirm': 'Confirm: {what}, {region}',
  'prog.until': 'Active until {date}.',
  'feed.prog.teams': '{region}: response teams for two years, {c} compute.',
  'feed.prog.school': '{region}: scholarships for five years, {c} compute.'
});
