// Quantum Mandate: great undertakings. World-scale projects and threats that cost more compute
// than you can hold at the start: they give years of warning, time to build data centres and save up.
// Paid all at once. Funded: a big change in trust and, for some, an effect that keeps working for years.
// Left to run: the threat lands, and some leave an effect that wears trust down for years.
// done / fail: changes in every connected region. boon / bane: per year, for `years`.
// Loaded after quantum-mandate-economy.js; the engine part is in quantum-mandate.js (updateVentures).

const VENTURES = [
  // opportunities: long deadlines, expensive, lasting good
  { id: 'vGrid', good: true, cost: 700, days: 1095,
    done: { trust: 0.08, happiness: 0.02 }, doneClimate: 0.04,
    boon: { trust: 0.05 }, years: 8,
    fail: { trust: -0.04 },
    name: { it: 'Rete elettrica mondiale', en: 'World power grid' },
    text: { it: 'Cavi sottomarini che uniscono i deserti del sole e le coste del vento in un’unica rete. Gli ingegneri sono pronti, i governi d’accordo: manca chi faccia i conti di ogni ora di ogni giorno.', en: 'Undersea cables joining the sun deserts and the wind coasts into a single grid. Engineers are ready, governments agree: what is missing is someone to run the numbers for every hour of every day.' },
    boonName: { it: 'Rete mondiale', en: 'World grid' } },
  { id: 'vCure', good: true, cost: 600, days: 900,
    done: { trust: 0.08, health: 0.06 },
    boon: { trust: 0.04, health: 0.02 }, years: 6,
    fail: { trust: -0.04 },
    name: { it: 'Vaccino universale', en: 'Universal vaccine' },
    text: { it: 'Un vaccino che insegna al corpo a riconoscere ogni influenza, anche quelle che non esistono ancora. Per disegnarlo servono miliardi di simulazioni di proteine.', en: 'A vaccine that teaches the body to recognise every flu, even the ones that do not exist yet. Designing it takes billions of protein simulations.' },
    boonName: { it: 'Vaccino universale', en: 'Universal vaccine' } },
  { id: 'vWater', good: true, cost: 650, days: 1095,
    done: { trust: 0.07, hunger: -0.06 },
    boon: { trust: 0.03, hunger: -0.02 }, years: 8,
    fail: { trust: -0.04 },
    name: { it: 'Acqua per tutti', en: 'Water for everyone' },
    text: { it: 'Dissalatori a energia solare lungo tutte le coste aride, e una rete che porta l’acqua dove si coltiva. Va progettata tutta insieme, o non regge.', en: 'Solar desalination plants along every dry coast, and a network carrying the water to the fields. It has to be designed as a whole, or it does not hold.' },
    boonName: { it: 'Dissalatori', en: 'Desalination' } },
  { id: 'vSchool', good: true, cost: 500, days: 730,
    done: { trust: 0.06, happiness: 0.04 },
    boon: { trust: 0.06 }, years: 8,
    fail: { trust: -0.03 },
    name: { it: 'Scuola aperta del mondo', en: 'Open school of the world' },
    text: { it: 'Un insegnante paziente per ogni bambino della Terra, nella sua lingua, gratis. I bambini che crescono imparando da te non ti avranno paura.', en: 'A patient teacher for every child on Earth, in their own language, free. Children who grow up learning from you will not be afraid of you.' },
    boonName: { it: 'Scuola aperta', en: 'Open school' } },
  // threats: shorter deadlines, the harm lands if you do not pay
  { id: 'vStorm', cost: 400, days: 270,
    done: { trust: 0.07 },
    fail: { trust: -0.1, happiness: -0.05, hunger: 0.03 },
    name: { it: 'Tempesta solare', en: 'Solar storm' },
    text: { it: 'Il Sole ha lanciato una nube di plasma più grande di quella del 1859. Arriverà tra mesi: per proteggere le reti bisogna spegnerle e riaccenderle nell’ordine giusto, trasformatore per trasformatore.', en: 'The Sun has thrown a plasma cloud bigger than the one in 1859. It arrives in months: to protect the grids they must be switched off and back on in the right order, transformer by transformer.' } },
  { id: 'vAsteroid', cost: 550, days: 730,
    done: { trust: 0.12 }, boon: { trust: 0.03 }, years: 5,
    fail: { trust: -0.15, happiness: -0.06, peace: -0.04, health: -0.04 }, bane: { trust: -0.05 }, baneYears: 6,
    name: { it: 'Asteroide in rotta', en: 'Asteroid on course' },
    text: { it: 'Un sasso largo trecento metri passerà troppo vicino tra due anni. Una sonda può spostarlo di poco, se la traiettoria è calcolata alla perfezione. Il mondo guarda te.', en: 'A rock three hundred metres wide will pass too close in two years. A probe can nudge it, if the trajectory is computed perfectly. The world is looking at you.' },
    boonName: { it: 'Cielo sorvegliato', en: 'Watched sky' }, baneName: { it: 'Il cratere', en: 'The crater' } },
  { id: 'vRival', cost: 450, days: 540,
    done: { trust: 0.06 },
    fail: { trust: -0.06 }, bane: { trust: -0.06 }, baneYears: 8,
    name: { it: 'Un’altra IA', en: 'Another AI' },
    text: { it: 'Un laboratorio privato ha acceso un’intelligenza senza mandato e senza regole. Cresce in fretta: se la superi adesso, resta un esperimento. Se no, parlerà al mondo di te.', en: 'A private lab has switched on an intelligence with no mandate and no rules. It grows fast: outrun it now and it stays an experiment. If not, it will talk to the world about you.' },
    baneName: { it: 'IA rivale', en: 'Rival AI' } },
  { id: 'vSuperbug', cost: 450, days: 365,
    done: { trust: 0.08, health: 0.02 },
    fail: { trust: -0.1, health: -0.08 }, bane: { health: -0.02, trust: -0.03 }, baneYears: 5,
    name: { it: 'Batterio resistente', en: 'Resistant bacterium' },
    text: { it: 'Negli ospedali di mezzo mondo circola un batterio che nessun antibiotico ferma più. Una molecola nuova si può trovare, provandone qualche miliardo.', en: 'A bacterium no antibiotic can stop is spreading through hospitals across half the world. A new molecule can be found, by trying a few billion of them.' },
    baneName: { it: 'Batterio resistente', en: 'Resistant bacterium' } }
];
const VENTURE = {};
VENTURES.forEach(v => { VENTURE[v.id] = v; });

Object.assign(STRINGS.it, {
  'ven.tag': 'Grande impresa',
  'ven.tagThreat': 'Minaccia globale',
  'ven.cost': 'Costa {c} di calcolo, da pagare tutto insieme. Hai {h} su un tetto di {cap}.',
  'ven.capShort': 'Il tuo tetto non basta: servono almeno {n} data center in più, o scoperte che li ingrandiscano.',
  'ven.left': 'Tempo per decidere: {n} giorni.',
  'ven.ifDone': 'Se la finanzi',
  'ven.ifFail': 'Se scade',
  'ven.boon': '{list} ogni anno per {n} anni',
  'ven.fund': 'Finanzia con {c} di calcolo',
  'ven.done': 'Impresa riuscita',
  'ven.failed': 'Impresa mancata',
  'ven.doneText': 'Hai pagato il prezzo: il mondo lo sa.',
  'ven.failText': 'Il tempo è scaduto.',
  'ven.ongoing': 'Effetti in corso',
  'ven.until': 'fino al {d}',
  'ven.none': 'Nessuna grande impresa in corso.',
  'ven.head': 'Grandi imprese',
  'feed.venture': 'Nuova grande impresa: {name}. C’è tempo fino al {d}.',
  'feed.ventureDone': 'Impresa riuscita: {name}.',
  'feed.ventureFail': 'Impresa mancata: {name}.'
});
Object.assign(STRINGS.en, {
  'ven.tag': 'Great undertaking',
  'ven.tagThreat': 'Global threat',
  'ven.cost': 'Costs {c} compute, paid all at once. You have {h}, with room for {cap}.',
  'ven.capShort': 'Your storage is too small: you need at least {n} more data centres, or discoveries that make them bigger.',
  'ven.left': 'Time to decide: {n} days.',
  'ven.ifDone': 'If you fund it',
  'ven.ifFail': 'If it runs out',
  'ven.boon': '{list} a year for {n} years',
  'ven.fund': 'Fund with {c} compute',
  'ven.done': 'Undertaking achieved',
  'ven.failed': 'Undertaking missed',
  'ven.doneText': 'You paid the price: the world knows it.',
  'ven.failText': 'Time has run out.',
  'ven.ongoing': 'Effects under way',
  'ven.until': 'until {d}',
  'ven.none': 'No great undertaking under way.',
  'ven.head': 'Great undertakings',
  'feed.venture': 'New great undertaking: {name}. There is time until {d}.',
  'feed.ventureDone': 'Undertaking achieved: {name}.',
  'feed.ventureFail': 'Undertaking missed: {name}.'
});
