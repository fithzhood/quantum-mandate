# DECISIONS.md — Quantum Mandate

Scelte che la spec non copre, o che la interpretano. Ogni numero citato vive in `CONFIG` (quantum-mandate.js).

## Simulazione
- **Indicatori con baseline per regione.** Ogni indicatore deriva verso una base propria della regione, e la base segue lentamente il valore (`driftRate`, `baseFollow`). Così un miglioramento ottenuto resta, ma senza manutenzione si sgonfia.
- **Rendimenti decrescenti** (`headroom`): l'effetto di una politica si riduce man mano che l'indicatore si avvicina a 100. Senza, il solo consiglio saturava tutto a 100.
- **Cicatrici degli eventi** (`scarShare`): una parte del danno di un evento ignorato abbassa anche la base, non solo il valore.
- **Pressione del clima** (`climatePressure`, `climateDecline`): il clima peggiora da solo e, sotto la soglia `climateComfort`, trascina giù salute e fame.
- **Fiducia dai buoni esiti** (`trustFromGood`), moltiplicata per `(1 − fiducia)`: la fiducia cresce in fretta all'inizio e poi rallenta.
- **La punizione non applica la politica.** Punire una regione che ha rifiutato alza paura, odio e precedente; la politica rifiutata resta non applicata.
- **Coda dei dilemmi** (`state.dilemmas`) al posto di un solo dilemma in sospeso: più regioni possono rifiutare lo stesso ordine globale. Il modale ha un pulsante per decidere tutta la coda in una volta.
- **Data center come pseudo-politica** di sola regione, con le modalità Ordine e Azione diretta, costo base 150 e massimo 3 per regione.
- **Rifiuti a pagamento per la disconnessione:** sotto la soglia di riconnessione la coalizione si scioglie da sola (`coalitionStopAt`); Disinnesca costa 250 e dà 60 giorni.
- **26 eventi** (23 regionali, 3 globali: ondata di calore globale, crollo dei mercati, fusione stabile). Gli eventi globali hanno un peso proprio (`globalEventWeight`).

## Tempo
- **1× = 2 giorni al secondo** (`msPerDay` 500), 7× = 14 giorni al secondo. Una partita a 7× dura circa 11 minuti.
- **Il tempo si ferma con un modale aperto** (azione, dilemma, impostazioni), così una decisione non costa giorni.
- **Opzione "Pausa sui nuovi eventi"**, spenta di serie, nelle impostazioni.
- **Card degli eventi:** quella che si apre da sola si chiude dopo 20 secondi di tempo che scorre (`cardSeconds`); col gioco in pausa resta aperta. Ogni arrivo di evento nella cronaca è un pulsante che riapre la sua card: con Rispondi se l'evento è ancora aperto, con la nota "non è più aperto" se è chiuso, con l'effetto immediato se è globale. Una card riaperta a mano non si chiude da sola.

## Fine partita
- **Epiloghi in più rispetto alla spec:** oltre a Età dell'oro, Pax quantistica, Spenta e Il consigliere inascoltato ci sono Rinnovamento, Mezzo mondo, Pugno vuoto, Deriva e Rumore di fondo, per coprire i casi intermedi (vedi `pickEpilogue`).
- **Deriva e Rumore di fondo si separano con il numero di decisioni** (`stats.actions`, soglia `epilogue.active` = 50). La partita completa guidata dall'interfaccia, con oltre mille decisioni quasi tutte ignorate o rifiutate, finiva nella Deriva, il cui testo parla di un'IA rimasta a guardare. Il registro finale mostra ora anche le decisioni prese.
- **Età dell'oro richiede una soglia minima su ogni obiettivo** (`epilogue.floor`), non solo la media: altrimenti si vinceva sacrificando il clima.

## Prove headless
- **Quarta strategia `mix`**: consiglio sulle regioni fiduciose, ordine sulle diffidenti, riforma energetica sui grandi inquinatori, perdono nei dilemmi. Serve a dimostrare che l'Età dell'oro è raggiungibile.
- Risultati con i semi 1-6: none → Deriva, advice → Mezzo mondo, force → Spenta (giorni 257-635), mix → Età dell'oro.

## Dati e lingua
- **La cronaca salva chiavi e id, non testo:** il cambio lingua ritraduce anche le voci vecchie.
- **Codici delle regioni sulle caselle** (USA, UE, AOR…): il nome intero non ci sta a 48 px.
- **In italiano l'IA è al femminile** ("Spenta", "arrivata"), come "l'intelligenza".
- **La coda degli effetti visivi (`state.fx`) non si salva.**

## Immagini
- **Manifesto `assets/img/art-manifest.js`**: il gioco chiede solo le immagini elencate lì, così una figura mancante non produce mai un errore di caricamento in console (anche da file://). Lo rigenera `node tools/generate-images.mjs --manifest`.
- **Modello API:** `gemini-3.1-flash-image`, sovrascrivibile con `GEMINI_IMAGE_MODEL`. La chiave si legge solo da `GEMINI_API_KEY`.
- **Le 26 immagini presenti sono state generate con Gemini dal browser** (stesso prefisso di stile di `image-prompts.json`), perché la chiave non era impostata. Gli originali sono in `tools/art-src/`. Le 10 mancanti (epilogue-noise e gli eventi invasion, breadRiot, flood, wildfire, bankRun, gridCollapse, globalHeat, marketCrash, fusion; Gemini ha esaurito il limite giornaliero) usano il ripiego animato; si completano con `node tools/generate-images.mjs` quando c'è la chiave, o di nuovo dal browser.
