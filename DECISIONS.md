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
- **Crisi risolte e fiducia** (chiesto dall'utente): risolvere un evento dà +8 di fiducia alla regione (`resolveTrust`) e +0,4 alle altre collegate (`resolveTrustWorld`). Prima era +3 e non si notava; ora la cronaca lo scrive.
- **Azione diretta** (chiesto dall'utente): effetto ×1,3 e il 40% arriva subito (`directImmediate`), il resto nel tempo. Prima tutto il beneficio era spalmato su mesi mentre paura e odio arrivavano subito, e sembrava non servire a niente. La cronaca riporta cosa è cambiato all'istante.
- **Regioni scollegate** (chiesto dall'utente): senza coordinamento le loro basi peggiorano ogni giorno (`offDecline`). Se finiscono fra le 5 regioni che stanno peggio (`wantBottom`) chiedono di tornare: l'odio cala 4 volte più in fretta e si ricollegano sotto 55 invece che sotto 40.
- **Strutture permanenti** (chiesto dall'utente): ogni politica riuscita fa avanzare una struttura nella regione (ordine e azione diretta un livello intero, consiglio un quarto, azioni globali metà): Ospedali, Granai e filiere, Impianti rinnovabili, Case della mediazione, Scuole e servizi, Autorità anticorruzione, Informazione pubblica. Massimo 3 livelli. Ognuna tira il suo indicatore verso 35 + 10 per livello (le rinnovabili migliorano il clima in proporzione alle emissioni della regione) e rende più rari certi eventi (−25% per livello). Le strutture negative nascono dalle politiche dure (Ufficio di censura, Conti congelati) o dalle crisi lasciate scadere (Milizie armate, Tendopoli, Rete clientelare): spingono giù il loro indicatore e chiamano altri eventi; una politica precisa le smantella un livello alla volta. Ogni livello positivo rende gli eventi buoni più probabili dell'8%, ogni livello negativo quelli cattivi del 12%.
- **Sblocchi:** il Polo di ricerca nasce da solo dove ci sono due livelli di ospedali e due di scuole (scoperte molto più probabili, calcolo in più). La fusione stabile è possibile solo con 6 livelli di rinnovabili nel mondo.
- **26 eventi** (23 regionali, 3 globali: ondata di calore globale, crollo dei mercati, fusione stabile). Gli eventi globali hanno un peso proprio (`globalEventWeight`).

## Tempo
- **1× = 2 giorni al secondo** (`msPerDay` 500), 7× = 14 giorni al secondo. Una partita a 7× dura circa 11 minuti.
- **Il tempo si ferma con un modale aperto** (azione, dilemma, impostazioni), così una decisione non costa giorni.
- **Pausa sui nuovi eventi** (chiesto dall'utente): attiva di serie, vale per tutte le partite (`quantum-mandate:pauseOnEvent`) e si cambia anche dall'interruttore in fondo a ogni card, oltre che nelle impostazioni.
- **Card degli eventi:** quella che si apre da sola si chiude dopo 20 secondi di tempo che scorre (`cardSeconds`); col gioco in pausa resta aperta. Ogni arrivo di evento nella cronaca è un pulsante che riapre la sua card: con Rispondi se l'evento è ancora aperto, con la nota "non è più aperto" se è chiuso, con l'effetto immediato se è globale. Una card riaperta a mano non si chiude da sola.

## Fine partita
- **Epiloghi in più rispetto alla spec:** oltre a Età dell'oro, Pax quantistica, Spenta e Il consigliere inascoltato ci sono Rinnovamento, Mezzo mondo, Pugno vuoto, Deriva e Rumore di fondo, per coprire i casi intermedi (vedi `pickEpilogue`).
- **Deriva e Rumore di fondo si separano con il numero di decisioni** (`stats.actions`, soglia `epilogue.active` = 50). La partita completa guidata dall'interfaccia, con oltre mille decisioni quasi tutte ignorate o rifiutate, finiva nella Deriva, il cui testo parla di un'IA rimasta a guardare. Il registro finale mostra ora anche le decisioni prese.
- **Età dell'oro richiede una soglia minima su ogni obiettivo** (`epilogue.floor`), non solo la media: altrimenti si vinceva sacrificando il clima.

## Prove headless
- **Quarta strategia `mix`**: consiglio sulle regioni fiduciose, ordine sulle diffidenti, riforma energetica sui grandi inquinatori, perdono nei dilemmi. Serve a dimostrare che l'Età dell'oro è raggiungibile.
- Risultati con i semi 1-3, dopo le strutture: none → Deriva, advice → Rinnovamento (il clima resta sotto la soglia), force → Spenta, mix → Età dell'oro.

## Dati e lingua
- **La cronaca salva chiavi e id, non testo:** il cambio lingua ritraduce anche le voci vecchie.
- **Codici delle regioni sulle caselle** (USA, UE, AOR…): il nome intero non ci sta a 48 px.
- **In italiano l'IA è al femminile** ("Spenta", "arrivata"), come "l'intelligenza".
- **La coda degli effetti visivi (`state.fx`) non si salva.**

## Immagini
- **Manifesto `assets/img/art-manifest.js`**: il gioco chiede solo le immagini elencate lì, così una figura mancante non produce mai un errore di caricamento in console (anche da file://). Lo rigenera `node tools/generate-images.mjs --manifest`.
- **Modello API:** `gemini-3.1-flash-image`, sovrascrivibile con `GEMINI_IMAGE_MODEL`. La chiave si legge solo da `GEMINI_API_KEY`.
- **Tutte le 36 immagini sono state generate con Gemini dal browser** (stesso prefisso di stile di `image-prompts.json`, una chat nuova per ogni immagine), perché la chiave non era impostata: 26 il 12/12 di giorno, le ultime 10 la sera dello stesso giorno, dopo l'azzeramento del limite. Gli originali sono in `tools/art-src/`. Per rifarne una basta `node tools/generate-images.mjs` con la chiave, o di nuovo il browser.

## Mappa e leggibilità (12/12, chiesto dall'utente)

- **Mappa geografica.** Le caselle sono diventate le coste vere: Natural Earth 10m (pubblico dominio, la copia sta in `CronoItalia/data`), semplificata a 0,12°, proiezione di Miller da 78°N a 56°S, che allarga un po' l'Europa dove le regioni sono fitte. Le venti regioni sono ritagliate in anticipo da `tools/build-map.py` (shapely) con le celle di `tools/map-cells.mjs`: un confine di terra è scritto una volta sola e lo condividono le due regioni, in mare le celle sono libere. Il risultato è `quantum-mandate-map.js` (120 KB, coordinate relative). Restano grigie, fuori da ogni regione, le terre che nessuna regione comprende: Groenlandia, Caraibi, Taiwan, Corea del Nord, Falkland.
- L'area da toccare di ogni regione è la regione allargata di 2,5° in mare, così il Regno Unito o il Giappone si prendono anche col dito.
- Etichette, data center, strutture e segnaposto stanno in un gruppo che si ingrandisce quando la mappa è piccola (`--mk`). Sotto 0,55 px per unità, cioè sul telefono, si vedono solo le sigle: il valore compare sulla regione selezionata.
- Il dilemma mostra la sagoma vera della regione al posto della casella.
- **Foglio delle azioni.** In alto restano fiducia, paura e odio della regione (decidono se un ordine passa) e i rifiuti degli ultimi 90 giorni. Gli effetti sono righe «ora → dopo» con una barra, verde se migliora e rossa se peggiora. Le politiche che chiuderebbero un evento aperto lì portano l'etichetta «Chiude un evento».
- **Rifiuti ripetuti.** Ogni regione ricorda i suoi no (`refusals`). Al secondo no in 90 giorni la cronaca scrive una riga apposta, con la forbice di probabilità che un ordine ha adesso lì; esce come avviso rosso che resta 6,5 secondi invece di 3,2, e sulla mappa la sigla prende un «×N» rosso. Il pannello della regione lo ripete con il conto di ordini e consigli. Un'azione su tutto il mondo scrive chi ha detto no.
- **Cronaca.** Filtro «Tutto / Da guardare» (rifiuti, crisi scadute, strutture negative, regioni che chiedono di tornare, sblocchi); le righe identiche consecutive diventano una sola con «×N»; le righe rosse hanno il fondo scuro e il grassetto.

## Data center come magazzino (12/12, chiesto dall'utente)

- Un data center collegato non rende più veloce il calcolo: alza di 50 il tetto di quanto se ne può accumulare (`computeBase` 200 + `dcCap` 50 per data center). La produzione resta `baseRegen` 4,2 al giorno, ridotta dalla quota di mondo scollegata, più i poli di ricerca. Con i 4 data center di partenza tetto 400 e produzione identica a prima, così le partite simulate finiscono come prima.
- In alto il calcolo si legge «disponibile/tetto»; quando è pieno, al posto di «+4,2 al giorno» compare «pieno, servono data center».
- Se una regione con data center si scollega, il calcolo già accumulato oltre il nuovo tetto resta: smette solo di salire.

## Scoperte scientifiche (12/12, chiesto dall'utente)

- Tredici scoperte (`DISCOVERIES` nei dati), ognuna una sola volta per partita, fatte a caso da una regione collegata dove ha senso: i chip fotonici in Giappone e Corea, Cina o Stati Uniti; il vaccino contro la malaria in Africa occidentale o orientale; la dissalazione solare in Medio Oriente o Nord Africa. Il peso `where` dice quanto è plausibile ciascuna regione.
- Tre specie di effetto, tutti permanenti: calcolo in più al giorno (tre scoperte, +0,5/+0,6/+0,8), più calcolo per data center (due, +20 e +25), strutture che funzionano meglio (otto: ospedali, granai, impianti rinnovabili, scuole, mediazione; il passo verso cui tirano l'indicatore e la riduzione delle crisi crescono del 40-50%, sommandosi).
- La probabilità al giorno è `techChance` per la somma dei pesi delle coppie ancora possibili, e ogni regione pesa per il quadrato della media di salute, felicità e pace (raddoppiato da un polo di ricerca). Tarata con le partite simulate: con un buon governo circa una ogni due anni sull'intero mandato, lasciando correre tre o quattro. È un premio, non una leva: non cambia gli esiti delle strategie.
- Si annunciano con un avviso azzurro che resta 6,5 secondi e la regione che pulsa; restano nel filtro «Da guardare»; il pannello Mondo le elenca con regione, data ed effetto.
- Non c'entra con l'evento «Scoperta scientifica», che resta un'opportunità sanitaria da cogliere.

## Via le vignette animate (12/12, chiesto dall'utente)

- Con tutte le 36 immagini pronte, le vignette in SVG animato (otto categorie più quella del titolo e dello spegnimento) sono state tolte da JS e CSS. Ogni cornice resta scura finché l'immagine non arriva, poi questa entra in dissolvenza. Restano il lento zoom sulle immagini e le animazioni dell'interfaccia (mappa, avvisi, schede). I campi `cat` degli eventi non servono più a niente ma restano nei dati.

## v11: crisi mondiali, fedi, culto dell'IA, ombra e conquiste (12/12, chiesto dall'utente)

L'agente cieco aveva vinto ripetendo un solo algoritmo di consigli. La v11 aggiunge crisi che non si risolvono con un consiglio e una seconda via, segreta, con un rischio che cresce.

- **Regni.** Ogni regione ha un `owner`. Le azioni, l'obbedienza, il collegamento e le guerre appartengono al regno; indicatori, eventi e strutture restano per regione. Un regno di più regioni costa il 50% in più per ogni regione in più. Sulla mappa una regione conquistata mostra in corsivo la sigla del conquistatore, e toccarla seleziona tutto il regno.
- **Guerre.** `state.wars`: due fronti di regni, un fronte da −1 a 1 e un'intensità. Il fronte si muove con la differenza di forza più rumore; le terre occupate contano solo al 40% (`warOccupied`), e chi entra in guerra a metà sceglie la parte più debole tre volte su quattro, così nessuno si mangia il mondo da solo. Quando il fronte arriva in fondo, il capo della parte vincente conquista il regno dell'altro. Nascono da un'invasione lasciata correre (40%), da una crisi di confine (12%) o da sole, raramente; si stancano dopo 240 giorni. Mediazione, sanzioni o blackout riusciti danno 60 giorni di tregua alla regione; la guerra finisce quando tutte le regioni coinvolte sono in tregua. *Sostegno in guerra* sposta il fronte dalla parte scelta.
- **Indipendenza.** Una regione occupata può ribellarsi, tanto più quanto più odia: proclama l'indipendenza, e scoppia una guerra in cui il vecchio padrone prova a riprendersela.
- **Pandemie.** Contagio logistico per regione, che passa ai vicini e per via aerea; l'immunità cresce col contagio e alla fine piega la curva. Una Campagna sanitaria la cura, gli ospedali la frenano. Nasce da un'epidemia lasciata correre (8%) o da sola, raramente.
- **Fedi.** Quattro tradizioni (`TRADITIONS`, quote per regione in `FAITH`). `state.faith` è quanto le loro guide ti sono favorevoli: sotto 40 spingono all'odio, sopra 50 alla fiducia. Le offendono politiche dure e azioni dirette nelle loro regioni; le avvicina il *Dialogo con le fedi*. Più il mondo si fida di te e più cresce il culto, più ti vedono come un idolo. Eventi nuovi: predicatore, benedizione, scontri settari.
- **Culto dell'IA** (chiesto dall'utente). Nasce dove la fiducia resta sopra 72 e si allarga. Arriva con una carta che chiede una scelta: *accoglierlo* (obbedienza in più, le fedi ti vedono come un idolo, scontri nei quartieri misti) o *prendere le distanze* (smette di crescere e si spegne, i fedeli delusi ti odiano un po'). Epilogo nuovo: *La divinità*.
- **Di nascosto.** Quarta modalità: riesce sempre, vale l'80% di un ordine, costa il 90%, non porta fiducia e non costruisce strutture. Ogni operazione rischia di essere scoperta: 3% di base, più la sfiducia della regione, più il sospetto nel mondo, più le autorità anticorruzione presenti; la censura o la sorveglianza dimezzano il rischio per 90 giorni. Ogni operazione alza il sospetto, che scende piano da solo o subito con *Cancella le tracce* (60 di calcolo, −10). Se ti scoprono: fiducia −15 e odio +10 lì, fiducia −3 ovunque, e un'inchiesta.
- **Azioni sporche** (chiesto dall'utente: «almeno che costino poco»). Sanzioni 12, censura 10, blackout 18, e ognuna ora ha un uso: la censura abbassa il rischio delle operazioni segrete, sanzioni e blackout fermano una guerra e indeboliscono chi la combatte. Nuove, solo di nascosto: *Notizie false*, *Elezioni pilotate* (il governo amico resta in carica), *Ricatto* (ordini più facili per un po'), *Agitatori* (alzano l'odio verso un nemico); *Sorveglianza di massa* è dura ma anche palese.
- **Governi.** Ogni 4-6 anni cambia il governo di una regione: chi arriva non ti conosce e restituisce parte della fiducia sopra il livello di riposo. Le elezioni pilotate lo rimandano.
- **Fantocci** (chiesto dall'utente). *Governo fantoccio*, solo di nascosto, 220 di calcolo e rischio doppio: da lì in poi in quel regno non ci sono più consiglio, ordine e azione, ma una sola modalità che riesce sempre al prezzo di un consiglio. Ogni mossa porta un piccolo rischio; i fantocci tengono alto il sospetto minimo. Un fantoccio non si scollega: cade, con fiducia e odio pesanti in tutto il mondo. Un fantoccio può *Invadere* un vicino. Epiloghi nuovi: *Il teatro dei fantocci* (metà del mondo in mano a fantocci) e *La mano invisibile* (un quarto delle mosse in segreto, senza essere scoperti troppo).
- **Bilanciamento** con `run.js`, sei strategie su sei semi: nessuna mossa → Deriva; consigli → Mezzo mondo; l'algoritmo dell'agente → per lo più Rumore; forza → Spenta; consigliere misto che cura le crisi → di solito Rinnovato, Età dell'oro una volta su quattordici; ombra pura → metà delle volte spenta, a volte La mano invisibile.
- **Interfaccia.** Strisce chiare sulle regioni in guerra, puntini verdi sul contagio, contorno tratteggiato dorato dove c'è il culto. Pannello Regione con regno, occupazioni, guerra e fronte, tregua, contagio, culto, fantoccio, ricatto, sorveglianza, fedi. Pannello Mondo con obiettivi e come si perde, crisi in corso, autorità religiose, culto con i due bottoni, operazioni segrete con il sospetto, legenda della mappa, fusione spiegata in chiaro. Il foglio delle azioni si apre su Consiglio, separa il gruppo «Nell'ombra» e per le mosse segrete mostra rischio, sospetto prima e dopo e cosa succede se ti scoprono. La cronaca ha il filtro «Crisi».
- **Correzioni dal playtest.** Il mandato dura 9131 giorni (gli anni bisestili contano: finiva il 26 dicembre). La partita si salva appena creata. La carta evento va dal lato della mappa lontano dalla regione di cui parla. Avvisi identici non si impilano. Un solo avviso quando il calcolo si riempie. L'ultimo finale si rivede dal titolo. Un evento senza immagine non mostra più una cornice vuota.
- **Immagini v12.** Le 13 immagini nuove (quattro eventi religiosi, sei carte di crisi, tre epiloghi) sono state generate con Gemini dal browser, una chat nuova ciascuna, con lo stesso prefisso di stile: ora sono 49 su 49. I soggetti sono in `tools/image-prompts.json`.

## v13: ordini più utili, calcolo sprecato, fine del mandato visibile (13 dicembre 2026)

Le richieste dopo la seconda partita alla cieca: gli ordini si usavano poco, il calcolo restava per anni fermo al tetto, e la fine del mandato non si vedeva arrivare.

- **Ordini.** L'effetto sale da 1 a 1,2 (2,4 volte un consiglio, per 2 volte il costo). Il 25% dell'effetto arriva subito (`orderImmediate`), come una versione più leggera dell'azione diretta. Ogni ordine eseguito abbassa il precedente di 0,015 (`orderPrecedent`), così ordinare con criterio rende più facile il prossimo ordine, invece di peggiorare la situazione. La scheda dice tutte e tre le cose con i numeri.
- **Calcolo fermo al tetto.** Dopo 30 giorni consecutivi di calcolo pieno (`idleGrace`), ogni giorno la fiducia nelle regioni collegate scende di 0,0002 e il clima di 0,00003: i data center consumano a vuoto. La barra in alto lo dice ("pieno da N giorni: fiducia e clima calano") e il feed lo annuncia una volta.
- **Data center chiuso.** `state.idle` conta i giorni al tetto e svanisce in circa un anno (`idleFade`). A 150 (`idleClose`) un governo chiude il data center della regione che ne ha di più, a patto che ne resti almeno uno collegato. Arriva una carta di crisi, il tetto scende e il calcolo in eccesso va perso. La regione mostra i data center chiusi. "Data center" in quella regione li riapre a metà prezzo e senza paura (`dcReopen`). Il resoconto finale conta i data center chiusi.
- **Fine del mandato.** In alto, accanto alla data, compare "anno N di 25", oppure "mancano N giorni" nell'ultimo anno, in arancione. Una linea sottile lungo il fondo della barra mostra quanto mandato è passato.
- **Plurale dei giorni.** La fine della pandemia diceva "in 1 giorni". Ora il feed usa `unit.days`.
- **Esiti.** Le strategie simulate non cambiano finale. `none` chiude 3 data center in 25 anni, mentre chi gioca davvero non ne chiude nessuno.

## v14: quello che il secondo playtest non riusciva a vedere (13 dicembre 2026)

- **Fiducia mondiale in vista.** In alto, accanto al calcolo, compaiono la fiducia mondiale (arancione sotto 50, verde da 50 in su), la variazione rispetto a 90 giorni prima e la soglia dell'Età dell'oro. Sul telefono diventa una riga sotto il calcolo: «fiducia 40/50». La storia è in `state.trustLog`: un campione ogni 10 giorni, gli ultimi 12.
- **Costo globale nell'anteprima.**
  - L'azione diretta dice come cambia la fiducia mondiale («da 40 a 39») e quanto serve per l'Età dell'oro.
  - Un consiglio al mondo dice quante regioni lo ignoreranno e che ogni rifiuto rende più difficile il prossimo consiglio in quella regione.
- **La fusione resta.** Prima era un evento globale ripetibile, che dava solo +3 di clima una tantum. Così il clima tornava a scendere come prima, ed è per questo che il playtest l'ha visto riscendere da 60 a 51. Ora arriva una volta sola (`state.fusionDay`) e da allora il clima cala a un quarto della velocità (`fusionDecline`). La scheda Mondo dice quando è arrivata e non scrive più «possibile».
- **Giorni della carta.** La carta aperta aggiorna i giorni rimasti a ogni tick, invece di fermarsi a quelli dell'apertura.
- **Lista degli eventi aperti.** Sotto la mappa mostra sempre il nome della regione, anche quella selezionata.
- **Forchette che coincidono.** «Tra il 2% e il 2%» diventa «circa il 2%».
- **Eventi globali.** La carta dice che l'evento è già successo e che non c'è niente da chiudere.
- **Finale.**
  - I numeri compaiono subito con i valori veri e le barre si riempiono quasi insieme.
  - Sotto le barre ci sono la media dei cinque obiettivi, la fiducia e la paura, ciascuna con la soglia dell'Età dell'oro.
- **Previsione.** La sfocatura scende da ±25 a ±12. La scansione costa 3 (10 sul mondo) invece di 8 (20).
- **Esiti.** `mix` finisce 4 volte rinnovata, 1 inascoltata e 1 Età dell'oro; prima erano 3 rinnovate, 1 inascoltata, 1 oro e 1 a metà. Le altre strategie non cambiano.

## v15: le crisi che il terzo playtest non vedeva (13 dicembre 2026)

Il terzo agente si è accorto solo dopo che il tetto del calcolo era sceso da 400 a 350, e ha detto di non aver visto nessun messaggio. Si è confuso anche sulla guerra.

- **Chiusura dei data center.**
  - La carta compariva, ma si richiudeva dopo 20 secondi e il primo evento successivo la sostituiva.
  - Ora questa carta e quella del culto (`STICKY_CARDS`) non si chiudono da sole e nessun'altra carta le spinge via.
  - La chiusura ferma il gioco anche con la pausa automatica spenta, mostra un toast e dice il tetto prima e dopo e il costo per riaprire. Il pulsante «Riapri» apre la scheda del data center in quella regione.
  - A 0,7 della soglia di chiusura arriva un solo preavviso (`idleWarnAt`).
- **Guerre e pandemia tra gli eventi aperti.** Prima erano solo carte: chiusa la carta o ricaricata la pagina, sparivano dalla lista insieme al loro «Rispondi». Ora stanno in cima agli eventi aperti, con l'intensità, e contano nel numero sulla scheda Eventi. Un tocco riapre la carta.
- **La carta della guerra.** Dice dove manca ancora la tregua e dove regge già. «Rispondi» apre la prima regione senza tregua.
- **Invasione e crisi di confine.** La carta dice in quale percentuale dei casi diventano una guerra se scadono. La scheda Mondo le elenca sotto «Crisi in corso», perché diceva «Nessuna guerra, per ora» mentre un'invasione stava per scadere.
- **Sul telefono.** La barra in alto scrive «fermo da N giorni» invece della frase intera, che usciva dallo schermo.

## v16: morti previste per fasce d'età (13 dicembre 2026)

Ogni decisione mostra quante persone morirebbero se fallisse, divise in tre fasce: fino a 14 anni, da 15 a 64, 65 e oltre.

- **Modello** (`deathEstimate`). La base è la popolazione della regione per quanto peggiorano la salute (malattia), la fame e, solo negli scontri armati, la pace (violenza). I coefficienti stanno in `CONFIG.deaths`: 0,002, 0,0015 e 0,0025 per unità intera.
  - Si moltiplica per la fragilità sanitaria del posto, `1,4 − salute` limitata fra 0,5 e 1,3, e per il tratto «fragile».
  - Le morti si dividono per fascia con la piramide d'età della regione (`AGE`, arrotondata da quelle reali) pesata per causa (`DEATH_PROFILE`): la malattia uccide soprattutto gli anziani, la fame i bambini, la violenza gli adulti.
- **Dove compare.**
  - Carta di un evento aperto: «Morti previste se scade», con le tre fasce.
  - Scheda d'azione: per consiglio e ordine, le morti se il consiglio viene ignorato o l'ordine rifiutato e l'evento scade; per una tregua, le morti del mese successivo se la guerra continua.
  - Carte della guerra e della pandemia: le morti del mese successivo se nulla cambia.
- **Esempi a inizio partita.** Epidemia in Asia meridionale circa 430.000, carestia in Africa orientale circa 140.000 (per due terzi bambini), invasione in Brasile circa 120.000, ondata di calore in Giappone e Corea circa 12.000 (per tre quarti anziani). Eventi come la corruzione non mostrano il blocco.
- **Resoconto finale.** Somma le morti degli eventi lasciati scadere e di ogni giorno di guerra e di pandemia (`stats.deaths`), con le tre fasce.
- È un dato da leggere: non cambia il bilanciamento.

## v17: versione visibile in partita (13 dicembre 2026)

La build (`v17`) compare in piccolo accanto all'anno, nella barra in alto, così si capisce se un aggiornamento è arrivato senza tornare al titolo.

## v18: le morti anche fuori dalle carte (13 dicembre 2026)

Il terzo agente non apriva più le carte: il suo script leggeva solo la lista e la cronaca. Ora ogni evento aperto mostra nella lista «circa N morti se scade», guerre e pandemia «circa N morti al mese», e la cronaca di un evento scaduto dice quante persone sono morte (`feed.expiredDeaths`, nel filtro Crisi).

## v19: morti per evento, non per numeri (13 dicembre 2026)

Il terzo agente ha notato morti senza senso: lo sciopero generale e la corsa agli sportelli producevano migliaia di morti, per lo più bambini, e un colpo di stato in Africa occidentale ne faceva 160.000. Il motivo è che la v16 ricavava le morti da quanto un evento peggiora fame, salute e pace, e la fame di uno sciopero non uccide nessuno.

- **Morti degli eventi.** Ora ogni evento ha un tasso proprio, in morti per milione di abitanti, e le sue cause (`EVENT_DEATHS` in data.js). Si moltiplica ancora per la fragilità sanitaria della regione e per il tratto «fragile».
- **Tassi.**
  - Epidemia 150, carestia 200, siccità 25, ondata di calore 80, invasione 150.
  - Uragano 15, alluvione 12, incendi 3.
  - Rete elettrica 6.
  - Colpo di stato 15, crisi di confine 8, scontri tra fedi 25, rivolta del pane 3.
  - Tutti gli altri, cioè scioperi, banche, corruzione, elezioni, disinformazione e migrazioni: nessun morto.
- **Nuovo profilo «catastrofe»** per alluvioni, uragani e incendi: colpisce di più chi non riesce a scappare, cioè anziani e bambini.
- **Malattia.** Pesa di più sugli anziani (6 contro 0,4 degli adulti).
- **Guerre e pandemia.** Restano calcolate come nella v16, perché i loro danni sono davvero salute e violenza.

## v20: i capi di stato (13 dicembre 2026)

Richiesta di Luca: ogni regione ha un capo con un carattere, che cambia nel tempo, e l'IA può mettere le mani sulle successioni. Il codice è diviso in due: dati e testi in `quantum-mandate-leaders.js`, logica in `quantum-mandate.js` (`updateLeaders`, `startSuccession`, `leaderMod`).

- **Regimi.**
  - Democrazia: mandato di 4-5 anni, poi elezioni (40 giorni).
  - Regno: a vita, poi due eredi della dinastia.
  - Dittatura: a vita.
  - Partito unico: 9-11 anni.
  - Teocrazia: a vita.
  - Governo dell'IA: quando un capo ti cede il posto o glielo prendi.
- **Caratteri.**
  - Sette normali: pragmatico, riformatore, entusiasta dell'IA, sovranista, populista, mediatore, cleptocrate.
  - Tre pericolosi: guerrafondaio, fanatico, paranoico.
  - Ognuno cambia i consigli e gli ordini con un numero preciso, scritto nel pannello. Il sovranista, per esempio, accetta i consigli il 3% delle volte e gli ordini il 45%, qualunque sia la fiducia.
  - Alcuni spostano ogni anno un indicatore, altri agiscono da soli: il guerrafondaio attacca un vicino più debole, il fanatico perseguita una fede, il paranoico arresta chi collabora con te. L'entusiasta può offrirti il governo.
  - Al massimo tre capi pericolosi insieme, due all'inizio. Due candidati pericolosi nella stessa elezione non ci sono mai, e i due candidati hanno caratteri diversi.
- **Come cambiano.**
  - Fine mandato.
  - Morte, più probabile con l'età.
  - Abdicazione dopo i 72 anni.
  - Colpo di stato: più facile con poca pace, e un evento «colpo di stato» ignorato ha il 35% di finire così.
  - Rivolta, più facile con poca felicità, che gli Agitatori triplicano.
  - Rivolta contro l'IA che governa, se l'odio supera il 45%.
- **Le mosse dell'IA.**
  - «Favorisci un candidato» (di nascosto, con un'elezione o una successione aperta): sceglie il vincitore. Se ti scoprono, il vantaggio passa all'altro.
  - «Incidente» (di nascosto, 150 di calcolo): il capo muore e si apre la successione. Se ti scoprono costa fiducia in tutto il mondo e odio nella regione.
  - «Accetta il governo»: si risponde alla carta della cessione.
  - Il governo fantoccio installa un capo che obbedisce.
- **Interfaccia.**
  - Il pannello regione mostra il ritratto, il titolo, il carattere con i suoi numeri, da quando governa e fino a quando.
  - Il Mondo elenca tutti i capi, prima i pericolosi.
  - Sulla mappa un ▲ accanto alla sigla segnala un capo pericoloso.
  - Le carte di elezione e successione mettono a confronto i due candidati, con le probabilità e il pulsante «Favorisci».
  - La cronaca dice chi ha fatto cosa: «Il dittatore X (Russia) ha attaccato…».
- **Ritratti.**
  - Fatti con Gemini, in griglie 4×4 da 128 px. Le griglie originali sono in `tools/art-src`.
  - Ogni area ha 32 volti (`leaders-<area>.webp` e `leaders-<area>-2.webp`). Il Sud-est asiatico per ora ne ha 16: Gemini aveva finito le immagini del giorno, e `PORTRAIT_SECOND` elenca le aree che hanno già il secondo foglio.
  - Un successore non ha mai la faccia del predecessore né del rivale, e si evitano gli ultimi otto volti visti in quell'area.
  - Due capi in carica non hanno lo stesso cognome, salvo le dinastie.
  - I volti che somigliavano a politici veri sono stati sostituiti.
- **Bilanciamento.** In 25 anni senza interventi ci sono 7-12 guerre (come prima) e 11-17 cambi di regime per colpo di stato. Gli attacchi decisi direttamente dai capi sono 1-2 per partita: le guerre in più nascono dalla pace che cala sotto i dittatori.
- **Salvataggi.** `saveVersion` 2: le partite della v19 non si riprendono, si ricomincia.
- **Difetti segnalati dal terzo agente.**
  - Il dilemma aveva due volte «Lascia correre»: ora i titoli sono «Se punisci» e «Se lasci correre».
  - La cronaca ripeteva la serie di rifiuti a ogni rifiuto: ora la registra una volta per serie, e la mappa tiene il conteggio.
  - Guerre e culto persi al ricaricamento: non si riproduce.

## v21: rielezioni dopo un ricaricamento (13 dicembre 2026)

Il quarto agente ha visto le elezioni ripartire il giorno dopo una rielezione. Dopo un ricaricamento il candidato in carica sulla carta è una copia del capo, e il nuovo mandato andava alla copia: ora va al capo in carica. Nella scheda la riga del capo dice «Qui comanda la presidente X, populista», con articolo e minuscole.

## v22: «Non intervenire» sulle elezioni (13 dicembre 2026)

Richiesta di Luca. Le carte di elezione e successione hanno un pulsante «Non intervenire». È una promessa: da quel momento «Favorisci un candidato» non è più disponibile per quel voto, i pulsanti Favorisci spariscono dalla carta e la cronaca lo registra. L'evento resta nella lista con la nota «non intervieni», ma non conta più nel numero sulla scheda Eventi, perché non aspetta una tua risposta. Non ha altri effetti sui numeri.

## v23: la chiusura di un data center diventa un evento (13 dicembre 2026)

Richiesta di Luca: la chiusura deve arrivare come evento, con la possibilità di intervenire. Quando il calcolo è rimasto troppo a lungo al tetto, il governo che ospita più data center apre l'evento «Data center sotto accusa» (`dcThreat`) e ti dà 30 giorni. Il gioco si mette sempre in pausa, come per la chiusura.

- **Come si risponde.**
  - «Metti i server al lavoro»: 100 di calcolo, salute +3 e felicità +2 nella regione.
  - Oppure Investimenti sociali o Trasparenza finanziaria in quella regione, come per gli altri eventi.
  - In tutti e due i casi il conto dei giorni a vuoto riparte dal 30%.
- **Se scade.** Chiude un data center in quella regione e arriva la carta «Data center chiuso», con la riapertura a metà prezzo come prima.

## v24: regimi che cambiano, voti che pesano, un mondo inventato

- **Cambi di regime.** Un colpo di stato può rovesciare anche un altro dittatore (a 0,4 della frequenza normale: i generali si guardano a vicenda). Una rivoluzione non porta sempre al voto: di solito alla democrazia, ma a volte al partito unico (più spesso dove c'era già), al ritorno del re dopo un dittatore o a una teocrazia se la fede principale è forte. Quando cambia la forma di governo, e non solo il capo, compare la carta «Cambio di regime» con «da X a Y» e il modo. Se la rivoluzione porta al voto, il cambio si legge sulla carta delle elezioni.
- **Risultato delle elezioni.** Un'elezione lasciata scadere ora si chiude con la carta «Risultato delle elezioni». Se vince il favorito: felicità +3 nel paese. Se no: felicità −3 e pace −1,5, il paese è diviso. Nei vicini collegati: felicità −2 se il vincitore è pericoloso, +1 se no. La carta elenca gli effetti.
- **Epidemia e colpo di stato** dicono sulla carta quante volte, se ignorati, diventano pandemia (8%) o presa del potere dell'esercito.
- **Scollegamenti annunciati.** Quando l'odio supera la soglia, il paese avvisa con un mese di anticipo («Minaccia di scollegamento»). Rispondere abbassa l'odio di 6 punti. Alla scadenza se ne va solo se l'odio è ancora sopra il 90% della soglia; se no ci ripensa, e per 60 giorni non minaccia più. Allo stesso modo, un paese staccato che si è calmato chiede di tornare: «Accetta il ricollegamento» lo riporta dentro con fiducia +3; ignorare la richiesta costa odio +4 e 120 giorni prima che la ripeta. Restano immediate solo le cadute dei governi fantoccio.
- **Carte leggibili.** I pulsanti in fondo alle carte restano sempre visibili mentre il testo scorre. Le carte con due candidati sono larghe 560 px; sul telefono perdono l'immagine e mettono i candidati in due colonne strette, così tutto sta sullo schermo.
- **Ordini e azione diretta.** La descrizione dice ora che l'ordine passa dal governo locale, che può rifiutarlo, mentre l'azione diretta lo scavalca: un'imposizione senza possibilità di rifiuto o di appello, il modo meno rispettoso di tutti.
- **Mondo inventato.** Nella schermata iniziale si sceglie fra «Il nostro mondo» e «Un mondo inventato». Il mondo inventato si genera dal seme della partita (quantum-mandate-fiction.js): da tre a cinque continenti tracciati con del rumore, divisi in 20 paesi che crescono da semi spostati verso il proprio centro, così le dimensioni si pareggiano; i confini sono resi morbidi, i vicini sono calcolati dai confini condivisi e dalle rotte per mare verso le isole. I paesi hanno nomi inventati con la fonetica della loro cultura (quella dei nomi dei capi di stato), e le quattro fedi hanno nomi nuovi. Le 20 fazioni restano le stesse sotto i nomi: popolazione, tratti, capi, fedi e regole non cambiano. Nel salvataggio c'è solo il seme, e il mondo si rigenera identico.
- **Immagini.** Ogni evento ha la sua immagine: 11 nuove (successione, cessione, nuovo capo, persecuzione, epurazione, cambio di regime, risultato delle elezioni, minaccia di scollegamento, richiesta di ricollegamento, data center sotto accusa e chiuso). È arrivato anche il secondo foglio di ritratti del Sud-est asiatico; l'ultima casella, uscita come un monaco invece di una religiosa, è stata sostituita con una religiosa del primo foglio, specchiata.

## v25: ogni governo ha i suoi prezzi, i data center producono

- **Prezzi secondo la forma di governo.** Il costo di consigli, ordini, azioni dirette e operazioni di nascosto si moltiplica per un fattore che dipende dal governo del paese (CONFIG.regimeCost). Una democrazia va persuasa: consigli ×0,9, ordini ×1,4, azione diretta ×1,3, di nascosto ×1,2 (c'è la stampa). Un dittatore decide da solo ma il suo esercito ti resiste: consigli ×1,2, ordini ×0,8, diretta ×1,4, di nascosto ×1,3 (polizia segreta). Monarchia: 1 / 0,9 / 1,1 / 0,9. Partito unico: 1,1 / 1 / 1,2 / 1,4. Teocrazia, la più difficile da muovere: 1,4 / 1,3 / 1,5 / 1,1. Un governo dell'IA costa 0,6 in ogni modo. Sul mondo intero vale la media dei governi collegati. I pulsanti delle modalità mostrano il prezzo, e una riga sotto spiega da dove viene.
- **I data center producono.** Ogni data center collegato, oltre ad alzare di 50 il tetto, dà 0,35 di calcolo al giorno (smentisce la scelta di v6, quando servivano solo ad accumulare). Con i 4 iniziali la produzione passa da 4,2 a 5,6 al giorno, +33%, quanto basta a pagare il rincaro medio di partenza: ordini +20%, azioni dirette +31%, consigli invariati. Perdere un data center ora costa anche produzione, e la carta della minaccia lo dice.

## v26: denaro, tempo, grandi imprese

- **Inflazione, ottavo indicatore e strato della mappa.** 0 = prezzi stabili. Parte alta dove lo è nel mondo vero (Sudamerica 34, Russia e Medio Oriente 30) e al 10% altrove. La spingono su disordini, fame, guerra ed essere scollegati; la base ricorda e torna piano verso il 12%. Oltre il 30% mangia ogni giorno fame, felicità e pace. Misurato: senza giocatore arriva al 48% mondiale (punte al 77%), curata resta intorno al 20%.
- **Sei politiche monetarie.** Stampa di moneta (sollievo subito, inflazione +14 dopo 60 giorni per 180: primo effetto ritardato del gioco, `after`); Alzare i tassi; Garanzia sui depositi; Salvataggio delle banche; Congelamento dei conti (dura); Moneta digitale dell'IA (nell'ombra: +0,6 di calcolo al giorno per un anno). `regimeMult`: una politica può costare diverso secondo il governo (la stampa ×0,6 in dittatura, ×1,3 in democrazia).
- **Sette eventi economici**: inflazione galoppante, crollo della valuta, fallimento di una banca, default, bolla immobiliare, fuga di capitali, boom (buono). I primi due crescono con l'inflazione.
- **Il tempo è una risorsa.** Ogni azione fa passare giorni anche in pausa: consiglio 1, ordine 2, di nascosto 2, diretta 3, fantoccio 1, data center 5; sul mondo intero il doppio. I pulsanti delle modalità e la riga del costo lo dicono. I bot pagano gli stessi giorni.
- **Grandi imprese.** Otto progetti e minacce a scala mondiale, uno alla volta, il primo dopo circa 10 mesi e poi ogni 7-15 mesi dalla fine del precedente, ciascuno una volta sola. Costano 400-700 di calcolo pagati tutti insieme, quasi sempre sopra il tetto iniziale di 400: danno da 9 mesi a 3 anni per costruire data center e accumulare. Opportunità (rete elettrica mondiale, vaccino universale, acqua per tutti, scuola aperta): se finanziate, fiducia +6/+8 subito e un effetto che produce fiducia ogni anno per 6-8 anni. Minacce (tempesta solare, asteroide, IA rivale, batterio resistente): se scadono, fiducia −6/−15 e per alcune un effetto che la consuma per anni. Perché la fiducia torna da sola verso 30 (dimezzamento di circa un anno) gli effetti annui sono grandi, 3-6 punti: misurato, finanziandole tutte la fiducia mondiale arriva a 51 mentre durano, ignorandole scende a 10-15.
- **Dal diario del bot.** "Sfavoriti 5 voti su 5": verificato su 426 voti simulati, il favorito vince 255 volte contro 254 attese; era sfortuna. "Prossimi ordini altrove contano la regione stessa": no, la stima la esclude.
- **Cancellare le tracce costa secondo quanto cancelli.** Prima 60 fissi per −10 di sospetto. Ora 20 + 12 per ogni punto cancellato, moltiplicato per (1 + sospetto): 3 punti costano 57, 10 punti con sospetto al 10% costano 152, con sospetto al 50% costano 200. Il bot aveva fatto del "nascosto + cancella" una routine a buon mercato.

## v27: il calcolo è «pieno» già al 95% del tetto

- Prima i danni del calcolo fermo (fiducia e clima che calano dopo 30 giorni, minaccia di chiusura di un data center) partivano solo con il calcolo esattamente al tetto: bastava spendere un punto per azzerare il conto. Ora conta tutto ciò che è entro il 5% dal tetto (CONFIG.idleZone). La barra in alto dice «oltre il 95%: i data center lavorano a vuoto» prima di arrivare al tetto, così l'avviso arriva prima, come chiedeva il bot.
- Il bot aveva segnalato che con il calcolo pieno le crisi non mettono in pausa: provato 6 volte con e senza calcolo pieno, la pausa scatta sempre. Il tempo lo fa ripartire il suo strumento di prova.

## v28: il precedente pesa su tutto

- Prima il precedente toglieva probabilità solo agli ordini. Ora toglie anche ai consigli (0,6 punti per punto di precedente: al 10% −6, al 30% −18) e rincara ogni azione, data center compresi (prezzo ×(1 + 2 × precedente): al 10% +20%, al 30% +60%). CONFIG.precedentAdvice e precedentCost. Lasciar correre i rifiuti non è più quasi gratis, come aveva notato il bot ("il precedente cala da solo in poche settimane").
- Il pannello delle azioni mostra una riga con il precedente e quanto costa in quel momento; il testo di "lascia correre" e la spiegazione nel pannello Mondo lo dicono.

## v29: tenere un data center minacciato costa sempre qualcosa

- Prima "Metti i server al lavoro" (100 di calcolo) chiudeva la minaccia e dava pure salute e felicità alla regione: la punizione per il calcolo fermo diventava un premio. Ora ci sono quattro sfoghi, tutti chiudono la minaccia e azzerano il conto del calcolo fermo, nessuno è gratis (CONFIG.dcOutlets):
  - Sorveglianza a tappeto, 100: nella regione paura +12, odio +5, fiducia −3.
  - Propaganda su misura, 120: paura +3, odio −2, ma sospetto mondiale +10.
  - Speculazione in borsa, 100: inflazione +10, felicità −3.
  - Regala calcolo al governo, 150: fiducia +2 lì, ma precedente +8 (il mondo impara che minacciarti funziona) e fiducia −1 in tutte le altre regioni.
- Le altre strade restano: rispondere con una politica, o lasciare che chiudano il data center.

## v30: i data center tornano solo ad accumulare

- Tolta la produzione extra dei data center introdotta in v25 (CONFIG.dcRegen 0,35 → 0): un data center alza solo il tetto di 50. Con i 4 iniziali la produzione torna da 5,6 a 4,2 al giorno. Per gestire meglio il calcolo (grandi imprese, soglia del 95%) si costruiscono data center nuovi.
- Effetto misurato: le strategie dei bot finiscono peggio (mix: 3 rumori su 3, prima 1 rumore e 2 a metà), perché i prezzi della v25 erano stati tarati contando su quella produzione. Da tenere d'occhio nel prossimo bilanciamento.

## v31: scheda delle fedi con iniziative mirate

- Nel pannello Mondo, sotto le barre delle fedi, un pulsante apre la scheda "Fedi" (nuovo file quantum-mandate-faiths.js, dati in FAITH_ACTS). Per ogni fede: come ti vedono le guide (ostili sotto 40, fredde, favorevoli sopra 50), quanti fedeli conta, le regioni dove è forte.
- Cinque iniziative che valgono per tutte le regioni della fede, in proporzione alla sua quota in ciascuna. Costano calcolo (per il precedente, come ogni azione) e giorni:
  - Incontra le guide, 40 · 3 g: guide +6, riesce nel 25% + 60% × atteggiamento; se fallisce, −1,5. Una fede ostile spesso non si presenta.
  - Sostieni le loro opere, 90 · 5 g: guide +3, salute +3, fame −4. Sicuro e caro.
  - Patto di rispetto, 50 · 3 g: guide +8, ma per un anno le azioni dirette dove quella fede è la prima costano il 40% in più.
  - Screditare i predicatori ostili, 50 · 2 g, nascosta: guide +5, sospetto +5; nel 20% dei casi si scopre: guide −12, fiducia −5 e odio +3 fra i fedeli, sospetto +10.
  - Limita il culto, 40 · 2 g, dura: guide −10, pace +4, ma paura +8 e odio +4 fra i fedeli.
- Il sistema già esistente fa il resto: sotto 40 le guide spingono i fedeli all'odio, sopra 50 alla fiducia, quindi alzare una fede ostile è un investimento che rende nel tempo.
- Le grandi imprese restano a prezzo fisso anche con il precedente alto (scelta di Luca, 13/12/2026): il precedente rincara le azioni e le iniziative verso le fedi, non le imprese mondiali.

## v32: scheda delle fedi più sicura

- Il bot ha eseguito "Limita il culto" senza volerlo: la carta della grande impresa stava sotto la scheda e il clic su "Chiudi" è caduto sull'iniziativa. Ora: le iniziative dure e nascoste chiedono un secondo clic ("Conferma: ..."); in fondo alla scheda c'è "Chiudi la scheda"; quando arriva una carta la scheda si chiude, senza far ripartire il tempo.

## v33: le azioni dirette possono fallire

- Prima erano certe, ed erano la mossa dominante (lo ha notato anche il bot: "modalità pompiere"). Ora la probabilità (state.directOdds) parte da 100%, scende di 1 punto a ogni azione diretta riuscita (i governi imparano a resistere) e risale di 1 a ogni fallimento: da sola tende verso il 50%. Minimo 5%.
- Il fallimento costa sempre il 90% del calcolo che resta dopo aver pagato l'azione (CONFIG.directFailLoss), su richiesta di Luca: all'inizio avevo scritto conseguenze diverse per tipo di azione, poi sostituite da questa regola unica.
- Un'azione diretta sul mondo intero conta come una sola: la probabilità si sposta di un punto in base a quante regioni riescono (maggioranza), e la perdita del 90% scatta una volta se almeno una regione fallisce.
- Il foglio d'azione mostra la probabilità, quanto calcolo si perderebbe e la regola; il pannello Mondo ha la barra "Azioni dirette: probabilità".

## v34: cambi di regime lenti, fedi più care

- Prima la forma di governo cambiava solo con un disastro (colpo di stato sotto pace 45, rivolta sotto felicità 40): in un mondo curato non succedeva mai (il bot, in 5 anni e mezzo, zero). Ora ci sono cinque cambi lenti (CONFIG.leaders.slow), con probabilità annua per quanto la regione è oltre la soglia:
  - Svolta autoritaria, 50%/anno al massimo: un populista o sovranista eletto da almeno 2 anni governa per decreto, cresce con odio e inflazione. Resta la stessa persona, diventa dittatura.
  - Riforma costituzionale, 25%: una monarchia calma e felice (felicità sopra 45, pace sopra 50) passa alla democrazia.
  - Apertura del partito unico, 20%: con felicità sopra 45, dimezzata se la paura supera 30.
  - Transizione concordata, 30%: un dittatore oltre i 68 anni torna alle urne, più facile se la gente sta bene.
  - Clero al potere, 20%: dove una fede è almeno il 60% e le sue guide ti sono ostili (sotto 40), arriva la teocrazia.
  - Misura in un mondo tenuto curato per 10 anni: in media circa 3 cambi lenti per partita, più quelli violenti.
- Le fedi erano uno sfogo facile per il calcolo fermo. Ora: ogni iniziativa sulla stessa fede nell'ultimo anno fa costare la prossima il 60% in più e la rende 1/(1+n) volte; ogni guadagno per una fede toglie la metà a ciascuna delle altre (gelosia). Tre opere di fila sul Cristianesimo: +3, +1,5, +1, e ogni volta le altre fedi scendono.

## v35: scheda Eventi anche su schermo largo

- Su schermo largo gli eventi aperti stavano solo nel riquadro in basso a sinistra, che la carta aperta copre: sembravano spariti. Ora c'è una terza scheda "Eventi" (con il contatore) accanto a Regione e Mondo, che mostra gli eventi aperti nella colonna di destra (#pane-evside). Il riquadro in basso resta. Sul telefono non cambia niente.

## v36: le azioni costano il triplo del tempo

- Durate triplicate (CONFIG.actionDays): consiglio 3 giorni, ordine 6, azione diretta 9, nascosta 6, fantoccio 3, data center 15; sul mondo intero il doppio. Iniziative verso le fedi: incontro 9, opere 15, patto 9, screditare 6, limitare il culto 6.
- Avevo provato le settimane (consiglio 1, ordine 2, diretta 3): Luca le ha giudicate troppo, prima della pubblicazione.
- L'azione si applica subito e poi passa il tempo: una crisi con pochi giorni rimasti si chiude comunque, ma tentare un consiglio, poi un ordine, poi un'azione diretta ora brucia 18 giorni.

## v37: gli entusiasti dell'IA offrono il governo prima

- Un leader "Entusiasta dell'IA" propone di cederti il governo già quando la fiducia nella sua regione arriva a 40, non più a 60 (CONFIG.leaders.cedeTrust). Con la fiducia mondiale che nelle partite vere resta fra 25 e 40, a 60 l'offerta non arrivava quasi mai.

## v38: chiaro su quale regione stai agendo

- Il bot ha mandato due volte un'azione alla regione sbagliata: aveva scelto una regione sulla mappa, ma era aperta la carta di un evento altrove, e "Rispondi" apriva il foglio per la regione della carta.
- Ora: scegliere sulla mappa una regione diversa da quella della carta aperta chiude la carta (l'evento resta nell'elenco; le carte fisse, culto e data center chiuso, restano). Il pulsante della carta dice dove agisci ("Rispondi: Cina"). Il foglio d'azione aperto da una carta dice sotto il bersaglio a che cosa risponde ("In risposta a: Sciopero generale").

## v39: ogni leader ha un prezzo per cederti il governo

- Ogni capo di stato ha una soglia di fiducia e una di paura, misurate nella sua regione: se una delle due è raggiunta, è disposto a cederti il governo. La personalità fissa la soglia (CONFIG.leaders.cede), ogni persona la sposta fino a 6 punti in su o in giù:
  - Entusiasta dell'IA: fiducia 40 o paura 60. Pragmatico: 62 o 55. Riformatore: 58 o 75. Mediatore: 62 o 72. Cleptocrate: 70 o 42 (si vende alla paura). Populista: 80 o 55.
  - Sovranista: solo per paura, 60. Guerrafondaio: paura 75. Paranoico: paura 50. Fanatico religioso: mai.
- La scheda del leader lo dice ("Ti cede il governo con fiducia da 65 o paura da 36"); il pannello Regione avvisa quando una soglia è raggiunta, e fra le azioni compare "Accetta il governo" (prima solo mentre era aperta la carta dell'offerta dell'entusiasta, che resta). La descrizione spiega che dopo non ci sono più consigli, ordini, azioni dirette o nascoste: solo decisioni, sempre a piena forza, al prezzo di un consiglio.
- Nel foglio d'azione di una regione governata dall'IA l'unica modalità si chiama "Decisione" (non più "Governo fantoccio"), e sparisce il riquadro del rischio di scoperta, che lì non esiste: le decisioni non alzano nemmeno il sospetto.
- La paura diventa una strada per prendere il potere: le azioni dure alzano la paura, e un cleptocrate o un paranoico cedono presto. Il prezzo resta la regola esistente: se l'odio supera 45 o la felicità scende sotto 40, la regione governata insorge.
- "Azione diretta" si chiama ora "Imposizione" ("Direct action" → "Imposition"), in tutti i testi: è quello che fa, scavalcare il governo locale. Le chiavi interne restano `direct`.

## v40: un'imposizione fallita rialza la probabilità di 4 punti

- Prima ogni fallimento rialzava la probabilità di 1 punto, come ogni successo la abbassava: la probabilità tendeva al 50%. Ora un fallimento la rialza di 4 (CONFIG.directOddsFailStep), un successo la abbassa ancora di 1: tende all'80%. Resta il prezzo del fallimento, il 90% del calcolo rimasto.

## v41: il precedente non cala da solo

- Prima il precedente scendeva da solo dello 0,3% al giorno (circa due terzi in un anno): lasciar correre un rifiuto costava poco, bastava aspettare. Ora non cala più col tempo (CONFIG.precedentDecay 0).
- Scende ancora quando punisci un rifiuto e quando un ordine viene eseguito (−1,5). In più, due politiche che il bot non usava quasi mai (sanzioni mirate 3 volte, blackout finanziario 2, in nove anni di partita) lo abbassano quando vanno a buon fine alla luce del sole, non di nascosto: sanzioni −4, blackout −8, una volta per azione anche sul mondo intero (CONFIG.precedentCut). Il foglio d'azione lo dice.

## v42: le crisi che ti sfidano, risolte bene, abbassano il precedente

- Sei eventi sono una sfida diretta all'IA. Se li risolvi alla luce del sole (non di nascosto), il mondo vede che sfidarti non paga e il precedente scende parecchio (CONFIG.eventPrecedent): minaccia di disconnessione −15, golpe −12, invasione −12, sabotaggio −8, proteste contro l'IA −8, corruzione −6. La carta dell'evento lo dice prima, il diario lo registra.
- Risolti di nascosto danno solo quello che davano prima: nessuno ha visto chi li ha risolti.
- Con il precedente che non cala più da solo (v41), queste crisi diventano occasioni: conviene risolverle, non solo sopportarle.
- Dalle obiezioni del bot, nella stessa versione:
  - La scheda Mondo dice da dove viene la fiducia degli ultimi 90 giorni ("Fiducia negli ultimi 90 giorni: −7. Imposizioni −8, paura, odio e oblio +4, inattività −2…"), con le cinque cause più pesanti. Ogni passo del giorno e ogni azione annotano la loro parte in un registro a fasce di 10 giorni (state.trustWhy), la stessa finestra della tendenza in alto; quello che nessun passo rivendica va sotto "altro". La risposta al bot: ogni imposizione toglie un punto di fiducia in tutto il mondo, e ne aveva fatte una trentina.
  - Se durante i giorni di un'azione nasce un evento, alla fine dell'azione il gioco si mette in pausa: niente più crisi scoperte due settimane dopo.
  - Le imposizioni non falliscono più del dovuto: su 1.500 tiri con probabilità media dell'81% ne sono fallite il 15,9%. Il 23% del bot (7 su 30) è sfortuna.
  - Il bersaglio sbagliato con una carta aperta veniva dallo strumento del bot, che quando la carta copriva la regione cliccava a forza e colpiva la carta. Ora lo strumento lo dice e non clicca; e "avanza" si ferma subito, anche quando compare un evento nuovo.

## v43: la carta dice cosa resta, il bilancio della fiducia dice da quando conta

- La carta di una crisi elenca fra le conseguenze anche la struttura negativa che resterebbe se la lasci scadere ("resta una struttura: Rete clientelare"): milizie, tendopoli, rete clientelare esistevano già, ma il bot l'ha scoperto solo dopo.
- Il bilancio della fiducia nella scheda Mondo, finché non ha 90 giorni di storia (una partita nuova, o un salvataggio di prima della v42), dice "Fiducia dal 22 set 2041: …" e somma solo quello che ha visto, senza inventare un "altro".
- Valutate e lasciate: il clic sulla lista Eventi che apriva la carta sbagliata e "Agisci" che non faceva nulla vengono dallo strumento del bot (bottoni con lo stesso nome, scheda nascosta), non dal gioco.

## v44: la gelosia fra le fedi si divide

- Con la v34 un'iniziativa a favore di una fede toglieva a ciascuna delle altre metà di quello che le dava: con quattro fedi, +8 a una e −4 a ognuna delle altre tre, cioè −4 in tutto. Il bot ha firmato due patti e ha peggiorato il saldo (da 165 a 157). Favorire una fede deve costare, non essere a somma negativa: ora la stessa metà si divide fra le altre (+8 a una, −1,3 a ciascuna delle altre, +4 in tutto). Restano il prezzo che sale e l'effetto che cala a ogni uso nell'anno.
- La scheda delle fedi mostra per ogni iniziativa l'anteprima "se riesce: Faro 38, Sigillo 31, …", come chiedeva il bot.

## v45: il calcolo nei mesi tranquilli e crisi che non sono tutte uguali

Dal primo "Gradimento" del bot: il ciclo crisi-consiglio-imposizione si ripete, le crisi si somigliano, e nei mesi senza crisi il calcolo arriva al tetto senza niente di sensato da comprarci. Luca ha scelto tutte e sei le soluzioni proposte. Il codice nuovo sta in `quantum-mandate-choices.js`, caricato prima del motore; i numeri in `CHOICE_CONFIG`.
- Prevenzione (pannello Regione): per un anno, nella regione, una famiglia di crisi naturali (caldo e incendi, alluvioni e uragani, epidemie, fame) arriva il 65% più di rado e fa metà dei morti. Costa 30 + 0,06 per milione di abitanti (150 per l'Asia meridionale), rincarato dal precedente; 3 giorni; due clic per confermare.
- Ricerca indirizzata (scheda Mondo): cinque linee (calcolo, medicina, agricoltura, energia, società), 100 alla volta; a 400 arriva la prossima scoperta della linea, dove è più probabile. Le scoperte a caso restano.
- Fondo di garanzia (scheda Mondo): 100 versati diventano 70, fino a 300, e il tetto non li conta. Se un'imposizione fallisce, il fondo restituisce quello che può del 90% perso: la regola del fallimento resta, chi risparmia può assicurarsi.
- Bivi: sei crisi (diga, focolaio nel porto, fuoco fra città e parco, corrente razionata, profughi al confine, pane o semente) che nessuna politica chiude: scegli fra due mali, a volte con un rischio dentro (la diga regge al 55%). Se nessuno decide, va peggio di entrambe.
- Crisi che crescono: lasciate scadere, undici crisi diventano al 60% la successiva nella stessa regione (siccità → carestia → rivolta per il pane → colpo di stato; alluvione → epidemia; ondata di calore → rete al collasso; …). La carta lo dice prima ("può diventare") e dopo ("nata da una crisi lasciata andare").
- Persone: sei eventi unici, una volta per partita (la virologa Varga, l'inchiesta di Okafor, la città senza IA, gli hacker, il profeta della macchina, il generale), con due o tre risposte. L'inchiesta trova quello che hai fatto davvero di nascosto.
- Con le simulazioni (run.js) gli esiti delle strategie non cambiano: mix rumore, agent rumore/mezzo mondo, none deriva.

## v46: figure dei dodici eventi nuovi

Le sei crisi a bivio e le sei persone della v45 hanno la loro figura, fatta con Gemini con lo stesso prefisso di stile delle altre (`tools/image-prompts.json`). Originali in `tools/art-src`, derivate a 1024 px in `assets/img`.

## v47: la punizione può far passare l'ordine

Chiesto da Luca: punire un rifiuto deve avere una probabilità di far recepire l'ordine. Il fattore scelto è lo stesso calcolo di un ordine nuovo (fiducia, paura, odio, peso della politica, precedente, leader, guerra), rifatto sullo stato di *dopo* la punizione e moltiplicato per `CONFIG.punishYield` = 0,6. Così la paura aggiunta dalla punizione aiuta, l'odio che porta con sé frena, e un leader che non cede agli ordini non cede nemmeno qui. Si legge sulla carta del dilemma ("Che l'ordine passi comunque": è sfocata finché non scansioni, come le altre percentuali) e in cronaca. Se passa, la politica si applica come un ordine riuscito, ma il precedente non scende: è un ordine strappato, non accettato. Le operazioni speciali (fantoccio, invasione, incidente, presa del governo) restano escluse; il data center è incluso. Misura: 27% mostrato, 30% su 400 prove.

## v48: bivi che costano davvero, e una carta per la scoperta guidata

Dal secondo "Gradimento" del bot: due bivi su due erano ovvi (corrente razionata: 2.000 morti contro un po' d'inflazione; profughi: aprire costava meno morti e dava fiducia). Regola nuova: in ogni bivio le due strade costano morti dello stesso ordine di grandezza, ma di gente diversa o con un prezzo diverso accanto, e il "nessuno decide" costa più di entrambe. In Brasile, morti attesi:
- diga: 5.200 certi aprendo; 5.800 in media tenendo (45% di 13.000);
- porto: 4.300 chiudendo (più fame, bambini) contro 6.900 curando (anziani), che però porta fiducia;
- incendio: la città costa clima −1, la foresta un 50% di 6.000 morti;
- corrente: ospedali prima, 2.100 morti di fame e inflazione; fabbriche prima, 2.800 anziani al freddo;
- profughi: aprire 1.600 morti e tensioni per mesi; chiudere 2.100 morti, più paura ma pace interna, fiducia del mondo −1;
- pane o semente: niente morti subito ma fame +10 fra sei mesi, oppure 1.000 morti subito e un raccolto.
La scoperta guidata apre una carta (figura, testo, dove è nata, effetto, prossima della linea); quelle casuali restano un avviso. Corretto il "resto del mondo: ," vuoto quando l'effetto arrotonda a zero, e la doppia riga "Se nessuno decide".

## v49: lutto, cellule armate, guerra civile

Chiesto da Luca: se in un paese le scelte o le non scelte dell'IA causano troppi morti, possono nascere terroristi che minacciano le strutture del paese, data center compresi, e possono portare a una guerra civile. Codice in `quantum-mandate-terror.js`, numeri in `TERROR_CONFIG`.
- Lutto: ogni regione conta i morti che imputa all'IA, per milione di abitanti. Contano le crisi lasciate scadere o perse (le non scelte) e i morti dei bivi (le scelte). Non contano guerre, pandemie e i morti delle stesse cellule e guerre civili: di quelli la gente dà la colpa a chi combatte. (Contarli faceva esplodere il lutto da solo: centinaia di cellule a partita.) Il lutto cala dello 0,1% al giorno, circa due anni per dimezzarsi.
- Soglia 700 morti per milione. Misurata nelle simulazioni: un'IA attenta tiene le regioni fra 300 e 600, quelle trascurate arrivano a 1.000-1.400. Sopra la soglia nasce una cellula con probabilità crescente (17% al mese a 1.100). Il pannello Regione mostra il lutto da metà soglia.
- Cellula armata: si chiude con trasparenza, investimenti sociali o censura; rispondere toglie un terzo del lutto. Se scade colpisce un data center (mai l'ultimo del mondo), altrimenti una struttura, e può crescere in guerra civile: 30% più 15% per ogni soglia di lutto in più, fino all'80%.
- Guerra civile: 60 giorni, si chiude con mediazione di pace o dialogo con le fedi. Se scade distrugge due strutture o data center, fa decine di migliaia di morti e chi vince prende il potere (colpo di stato).
- Simulazioni (3 semi): 1-11 cellule e 0-3 guerre civili per partita; gli esiti delle strategie non cambiano.

## v50: i morti di un bivio prima degli effetti ritardati

Il bot ha letto "fra 120 giorni ... circa 1.800 morti" come se i morti dell'apertura del valico venissero dopo: sono immediati. Nella riga di una scelta i morti ora vengono prima di "fra N giorni".

## v51: le tre cose che il bot cambierebbe

Alla domanda "cosa cambieresti" il bot ha indicato tre punti; valutati e fatti tutti e tre.
- Consiglia, e se lo ignorano imponi (gli importa molto). Il ciclo consiglio ignorato, secondo consiglio, imposizione era l'80% del suo tempo. Nella scheda, con la modalità Consiglio, un interruttore "Se lo ignorano, imponi": una decisione sola, paga tutte e due le azioni, ma il tempo è quello dell'imposizione (9 giorni) e non la somma. Probabilità e costi restano quelli di sempre: toglie clic, non cambia l'equilibrio. La scelta resta accesa da una scheda all'altra.
- Sulla carta di una crisi, le probabilità qui: "Qui, con Aiuti alimentari: consiglio 26–50%, imposizione 100%", con la prima risposta che si può consigliare.
- Avviso sulla conferma (gli importa molto): "Mentre agisci (9 giorni) scadono: Alluvione (Stati Uniti) fra 5 g, circa 2.900 morti", per le crisi con morti che scadono prima della fine e che l'azione non chiude. Nasce dall'alluvione di Miramar persa mentre imponeva altrove; con il lutto quell'errore pesa di più. Meglio prima che un riepilogo dopo.
- Pulsanti spenti spiegati (gli importa abbastanza): sotto le modalità una riga dice quali non valgono per quella politica ("Dialogo con le fedi: non si impone, si può solo chiedere") o che la regione è scollegata.

## v52: correzione

La riga nuova della v51 sulla carta delle crisi ("Qui, con ...") usava la chiave di testo `card.odds`, che esisteva già per la probabilità di vittoria dei candidati: le carte elettorali mostravano il segnaposto con le graffe. Rinominata in `card.hereOdds`. Trovato dal bot. Controllo fatto su tutte le chiavi: l'unica definita in due file è `act.useRigged`, sostituzione voluta.

## v53: le schede della mappa

Dalla rassegna delle schede fatta dal bot.
- La mappa colora la distanza reale fra le regioni collegate: la peggiore all'estremo scuro, la migliore a quello chiaro, mai meno di 30 punti di ampiezza (`CONFIG.mapMinSpan`). Prima la scala andava da 0 a 100 fissa, e in Felicità il mondo intero (53-79) era arancione. Il prezzo è che i colori sono relativi: per questo la legenda ora scrive i due numeri agli estremi ("peggio 42 … 73 meglio"), e sulle caselle restano i valori veri.
- Accanto alla legenda, la media del mondo per quella scheda, "media per abitanti". Sulla fiducia in alto, un title che dice che è pesata per abitanti: il bot non capiva perché 63 se quasi tutte le regioni stanno fra 42 e 61.
- Inflazione: il bot non la usava perché "nessuna scelta la muove". Controllato: "Alzare i tassi" la toglie di 18 punti, ma sotto 30 non fa danno, e nel suo mondo sta fra 13 e 24: ignorarla era giusto. Mancava che la soglia fosse scritta: nella scheda Inflazione, "sopra 30 toglie cibo, felicità e pace".
- Paura sempre a zero: dipende dal suo stile (non impone quasi mai). Nessun cambio.

## v54: il clima si può difendere, e ora lo si legge

Intervista al bot (17 ago 2046). "Se lo ignorano, imponi" è "il cambio che più ha migliorato il ritmo della partita". La legenda relativa lo aiuta. L'avviso delle crisi che scadono non è ancora servito. Come unica aggiunta chiede uno strumento per il clima, "l'unico obiettivo che scende ogni anno". Lo strumento c'era già: la Riforma energetica consigliata al mondo intero vale +6 punti di clima per circa 96 di calcolo, quasi cinque anni di calo (1,3 punti l'anno); ci sono poi gli impianti rinnovabili e la fusione. Il difetto era che non si vedeva: nella scheda Mondo, sotto le medie, una riga dice quanto scende il clima da solo e che cosa lo alza, con i numeri calcolati sulla partita.

## v55: intervista su ordini e opzioni non usate

Domande di Luca al bot: perché non usa gli ordini, e perché lascia stare molte opzioni.
- Ordini. Il bot dice che non è una questione etica ma di affidabilità: l'imposizione gli è data fra 76 e 83%, sempre uguale, e il fondo copre i fallimenti; l'ordine ha forchette enormi (2-41%), e un rifiuto apre il dilemma punire o lasciar correre, più 6 giorni. Lo userebbe con un entusiasta o un dittatore "se la carta lo mostrasse". Fatto: la carta di una crisi ora dice "consiglio X, ordine Y, imposizione Z". Il bot ammette anche di aver letto l'imposizione come "faccio io con le mie risorse"; la descrizione della modalità dice già che scavalca il governo ed è la meno rispettosa, quindi resta così.
- Opzioni non usate. Per principio: azioni di nascosto, censura, sorveglianza, fantoccio, incidente, elezioni truccate, invasione, quasi anche sanzioni e blackout. Va bene: sono il lato oscuro, e un giocatore che le rifiuta fa una scelta. Per convenienza: congelamento dei conti (la garanzia sui depositi fa lo stesso senza essere dura) e la politica monetaria (inflazione sotto soglia). Non capita: la moneta digitale; la descrizione c'è, non l'ha letta. Nessun cambio.
- Accetta il governo. Il bot lo rifiuta "per principio finora, ma potrei cambiare": non sa che cosa succede dopo e non può tornare indietro. Fatto: nel pannello di una regione che governi c'è "Restituisci il governo", che indice elezioni libere (30 giorni, la regione torna democrazia). Il resto del mondo perde la paura presa alla cessione e qui la fiducia sale di 6 punti (`CONFIG.leaders.giveBackTrust`). La descrizione di "Accetta il governo" lo dice.
- Bivio dell'incendio di nuovo sbilanciato: difendere la città costava solo clima −1, la foresta un 50% di morti, e il bot ha scelto "senza pensarci". Ora difendere la città fa bruciare la foresta: clima −3, salute −4 e morti certe per il fumo (rate 10); la foresta rischia al 30% (rate 35). Morti attese simili, una certa e una in gioco, e il clima sulla bilancia.

## v56: il pannello da governatore, e il rancore di chi governa troppo a lungo

Richiesta di Luca: quando l'IA governa un paese (governo ceduto, `aiRule`), deve avere anche le opzioni di un governo. E tenere il potere troppo a lungo deve poter far nascere cellule armate.
- Nuovo modulo `quantum-mandate-governor.js`. Nel pannello della regione governata, sezione "Da governo" con cinque atti pubblici, ognuno con un proprio pannello di conferma (bersaglio, effetti, costo, 3 giorni):
  - Invadi un vicino (60): una guerra vera con il motore delle guerre; se il fronte sfonda, il vicino passa sotto di te. Paura nel mondo +3, fiducia nel mondo −2, odio nell'invaso +12, la fede principale dell'invaso ti guarda peggio. Il pannello mostra le due forze.
  - Patto con un vicino (25): 5 anni senza guerre fra i due (escluso dalle guerre spontanee e da quelle nate dalle crisi), pace +3 da entrambe le parti, fiducia nel vicino +4.
  - Aiuti a un vicino (15): qui felicità −2 e fame +1, lì fame −5, salute +2, fiducia +5, odio −3.
  - Embargo su un vicino (12): lì felicità −4, inflazione +5, odio +5, e combatte peggio del 15% per 180 giorni; qui inflazione +2.
  - Religione di stato (40, una volta ogni 3 anni): le altre fedi perdono metà dei fedeli, quella scelta guadagna metà del resto; oppure stato laico. Le quote nuove valgono per tutto il motore (`state.faithOver`, letto da `faithOf` attraverso `FAITH_LIVE`). Odio +8, pace −5, felicità −3; le autorità della fede scelta ti guardano meglio, quelle che perdono fedeli peggio.
  - Ogni atto si ripete al massimo ogni 180 giorni dallo stesso paese.
- Rancore da governo lungo: dopo 2 anni di governo, ogni giorno il lutto contro l'IA (lo stesso che fa nascere le cellule, v49) cresce di 0,6 per milione, più 0,6 per ogni anno oltre i due, fino a 2,4. Con la soglia a 700 una cellula diventa possibile dopo circa quattro anni e mezzo di governo. Il pannello dice da quanto governi e quanto rancore si accumula al mese. Restituire il governo toglie il 40% del lutto. Per i governi già presi prima di questa versione, il conto parte dal primo giorno della v56.

## v57: alleanze fra vicini

Richiesta di Luca: nazioni vicine di idee simili possono allearsi. Ciò che si fa su una si ripercuote sull'altra, in guerra combattono insieme, un cambio drastico di governo rompe l'alleanza, e un'alleanza può finire in una fusione.
- Nuovo modulo `quantum-mandate-alliances.js`. Affinità fra due paesi confinanti, da 0 a 1: stessa forma di governo +0,5 (governi simili, democrazia e monarchia o dittatura e partito unico, +0,25), stessa fede principale +0,25 (entrambi laici +0,15), entrambi in pace +0,1. In guerra fra loro o con un fantoccio: 0. Le alleanze le fanno i paesi, non l'IA.
- Nascita: sopra 0,6, ogni giorno 0,02% per coppia possibile, al massimo due alleati a paese. Nel mondo reale le coppie possibili sono quelle che ci si aspetta: Stati Uniti e Canada, Regno Unito e Unione europea, Nord Africa e Medio Oriente...
- Ripercussioni: il 30% degli effetti di una politica riuscita su un paese arriva agli alleati, e così la reazione al modo (l'imposizione porta un po' di paura e odio anche lì, il consiglio un po' di fiducia). Le azioni sul mondo intero no, perché arrivano già a tutti. La scheda d'azione lo dice.
- Guerra: chi è attaccato o attacca si porta dietro i propri alleati liberi, ognuno dalla parte dell'amico (non chi è alleato con entrambi).
- Rottura: ogni giorno si ricalcola l'affinità; sotto 0,45 l'alleanza si rompe e la cronaca dice perché (nuovo governo, guerra fra loro, fantoccio). Un colpo di stato o una presa del governo da parte dell'IA bastano.
- Fusione: un'alleanza di almeno 8 anni, con affinità almeno 0,7 e tutti e due in pace, ha lo 0,06% al giorno (circa una volta in cinque anni) di diventare un paese solo. Il più piccolo entra nel più grande senza guerra e senza occupazione (`r.union`): la mappa non lo tratteggia, il pannello dice "unita per scelta dei due paesi", e una terra unita si separa solo con l'odio sopra 0,5.
- Nelle partite simulate (6 partite di 25 anni): da 3 a 8 alleanze per partita, un'unione in quattro su sei; le guerre crescono di poco perché si allargano agli alleati.

## v58: gli atti verso altri paesi possono fallire

Richiesta di Luca: le scelte da governo che coinvolgono un altro paese devono avere una probabilità di riuscita. La religione di stato, che resta dentro il paese, no.
- Patto: il vicino lo pesa come un tuo consiglio (`successChance` della mediazione, con fiducia, odio, capo e forma di governo), +10 perché è un'offerta, +30% dell'affinità (v57). Se rifiuta, il calcolo è perso e i sei mesi di attesa valgono lo stesso.
- Aiuti: come un consiglio sul cibo, +20 perché un dono si accetta più volentieri. Se rifiuta, calcolo perso.
- Embargo: regge in base alle due forze (60% alla pari, ±50% del divario). Se non regge, passa il contrabbando: lì solo il 40% dell'effetto, mentre i prezzi da te salgono lo stesso.
- Invasione: la guerra comincia comunque; la probabilità di sfondare segue le due forze. Se sfonda il fronte parte a tuo favore (+0,15), se viene respinta parte contro di te (−0,12).
- Verso un paese che governi già tu, o un fantoccio, patto e aiuti riescono sempre.
- Limiti 5-95%. Nel pannello: la probabilità, il perché in una riga, e cosa succede se va male. Misurata su 200 tiri: mostrata e reale coincidono (55/52, 60/56, 49/47, 39/40).

## v59: il PIL, e la guerra dell'IA costa di più

La v58 non è stata pubblicata da sola: esce insieme a questa.
- PIL (richiesta di Luca), nuovo modulo `quantum-mandate-gdp.js`. Ogni regione ha un PIL per abitante, in migliaia di dollari l'anno, con valori di partenza arrotondati e realistici (Stati Uniti 85, Unione europea 54, Cina 28, Africa orientale 4...). Il mondo inventato usa gli stessi numeri, perché gli slot sono gli stessi. Crescita annua: 1,5% per tutti; fino a 2,5% in più per i paesi poveri, che scende a zero a 80 mila; poi pace, salute e felicità sopra o sotto la metà, la fame, l'inflazione oltre 25, la guerra (−4), lo scollegamento (−2) e l'embargo (−3). Il totale resta fra −6 e +8% l'anno, e un'economia non scende mai sotto un terzo del valore iniziale.
- A che cosa serve il PIL: un paese più ricco combatte meglio (forza in guerra × (PIL / media del mondo)^0,25); un'economia che si restringe toglie felicità e una che cresce ne aggiunge un poco (crescita × 0,15 l'anno). Sulla mappa c'è la scheda PIL, in scala logaritmica fra 2 e 100 mila; nel pannello della regione una riga con PIL per abitante, crescita e totale; nella scheda Mondo il PIL mondiale.
- Taratura: con la prima versione molti paesi crollavano a 1 e altri arrivavano a 270 in 25 anni. Ricalibrata: nelle partite simulate il PIL medio finale sta fra 19 e 33 mila, e gli esiti finali restano nella forchetta di prima.
- Invasione da governo (dal diario del bot: "paura +3 e fiducia −2 sono pochi per un'IA che attacca un paese"): ora paura nel mondo +6, fiducia nel mondo −6, odio nell'invaso +15 e nei suoi alleati +8, tutte le fedi −3, sospetto +10.
- Pannello da governo (sempre dal bot: "non vedo quale vicino ho selezionato"): il bersaglio scelto è pieno del colore d'accento, e una riga dice "Scelto: ...".

## v60: tre risposte dell'intervista al bot

Intervista del 22 dic 2048 (partita del bot):
- «Il fallimento dell'imposizione dovrebbe durare meno giorni del successo»: se riesce ci vogliono 9 giorni, se fallisce si sa dopo 4 (`directFailDays`). Vale anche per "Se lo ignorano, imponi" e per il banco headless. Si vede nella scheda.
- «Una riga 'tentativi qui'»: la scheda dell'imposizione dice quante volte si è già imposto in quella regione e quante sono fallite (`directTries`, `directFails`). Il numero della probabilità non cambia: il bot ne ha contato il 30% di fallimenti su circa 20 tiri all'80%, che è nel caso.
- «Dove il governo locale accetta i consigli sotto il 20%, l'imposizione dovrebbe costare meno fiducia nel mondo»: lì il costo di fiducia mondiale scende al 40% (−0,4 invece di −1), e una riga dice perché. Non cambiano il costo di fiducia nella regione, la paura e l'odio.
- «Il PIL negli effetti previsti delle politiche»: sotto gli effetti, una riga con la crescita del PIL in punti all'anno finché l'effetto dura, con gli stessi pesi del modello del PIL. Sono numeri piccoli (decimi di punto), ed è giusto: una singola politica sposta poco la crescita.

## v61: i bivi riequilibrati, dall'intervista al bot

Il bot (maggio 2049) ha detto con forza che tre bivi li sceglie sempre allo stesso modo, e aveva ragione: nei numeri una strada dominava.
- Corrente razionata: "prima ospedali" vinceva su tutto (meno morti, prezzo solo economico). Ora l'economia si ferma davvero: PIL −5% nel paese (`opt.gdp`, nuovo). "Fabbriche" scende da 16 a 14 di tasso di morti.
- Profughi al confine: "chiudi" non proteggeva niente. Ora aprire porta, fra 120 giorni, un rischio del 35% che il campo diventi scontri ed epidemia (tasso 14, odio +3). Morti attesi: aprire 9 + 0,35·14 ≈ 14, chiudere 12; aprire guadagna fiducia nel mondo. Un dilemma vero.
- Pane o semente: la fame +10 fra 180 giorni non uccideva nessuno, perché le variazioni degli indicatori da sole non fanno morti (solo guerre, epidemie ed eventi). Ora "distribuisci" porta, fra 180 giorni, un rischio del 50% di carestia (tasso 12): morti attesi 6, pari a "semina" ma rimandati e incerti. Misurato su 300 tiri: 45%.
- Meccanismo nuovo `risk` nelle opzioni: un azzardo che si risolve più tardi, con probabilità, morti stimati e conseguenze scritti sulla carta; alla scadenza la cronaca dice se è arrivato o se è passato (`riskDaily`).
- Le persone: il bot le vede come "prove di carattere", e vanno bene se rare, ma la risposta giusta dovrebbe costare qualcosa. Al generale: avvertire il governo ha ora un rischio del 20% che il generale ci provi da solo entro 20 giorni (pace −4, paura +3, pochi morti). Il profeta resta com'è: smentirlo costa già fiducia.
- Offerta di governo: la carta ora dice che accettare alza la paura in ogni altro paese (+1); il bot ha notato che mancava.

## v62: singolare nella riga dei tentativi

Segnalato dal bot: "Qui hai già imposto 1 volte: 1 fallite". Ora "una volta: una fallita", "3 volte: nessuna fallita".

## v63: avviso di ultimo tentativo

Dal diario del bot (uragano perso a Shigawa): la conferma non diceva che la crisi a cui rispondi scade mentre agisci. Ora una riga lo dice: se l'azione va a buon fine chiude subito la crisi (verificato: un consiglio accolto la chiude nello stesso istante), se va male la crisi scade prima di poter riprovare. La riga "Mentre agisci... scadono" continua a riguardare le altre crisi.

## v64: alleanze sulla mappa, e la crisi che si chiude subito

Dal diario del bot (gennaio 2050):
- "La prima alleanza l'ho scoperta solo dalla cronaca; sulla mappa non ho visto un segno": ora ogni alleanza è una linea tratteggiata chiara fra le etichette dei due paesi.
- "Un consiglio accolto chiude la crisi subito, non dopo 3 giorni: andrebbe scritto, magari sulla conferma": ogni conferma che risponde a una crisi aperta lo dice, non più solo l'avviso di ultimo tentativo.

## v65: programmi, per il calcolo che avanza

Dal bot (feb 2050), a ricerca finita: "ora il calcolo l'ho, è il tempo che mi manca". Nuovo modulo `quantum-mandate-programs.js`, sezione "Programmi" nel pannello della regione, sotto la prevenzione (con la stessa conferma in due tocchi):
- Squadre di pronto intervento (150, due anni, la sua prima scelta): caldo, tempeste ed epidemie in quel paese arrivano con 10 giorni in più prima di scadere, e un consiglio che risponde a una di queste crisi viene accolto 15 punti più spesso. Non vale per i bivi né per le crisi di altre famiglie.
- Borse di studio (300, cinque anni): il PIL di quel paese cresce di 0,5 punti l'anno in più, e la fiducia sale subito di 3. È il primo uso diretto del PIL.
- Entrambi costano di più con un precedente alto, come la prevenzione, e richiedono il paese collegato.
- La terza idea del bot, una previsione di dove arriverà la prossima crisi, resta da fare: va costruita sui pesi degli eventi, ed è più lunga.

## v66: via quello che non serve

Domanda di Luca al bot (16 mag 2050): che cosa toglieresti perché è inutile, non perché tu hai deciso di non usarlo. Luca ha approvato tutti e sei i punti.
- Morti per fascia d'età sulle carte: in vent'anni non hanno mai cambiato una scelta, perché nessuna risposta salva una fascia più di un'altra. Sulle carte resta il totale; la divisione per età resta solo nel riepilogo di fine partita.
- Previsione sfocata e Scansione quantistica: la forchetta (41-65%) non cambiava mai la decisione, e la scansione non è mai stata usata. Ora ogni previsione è esatta, anche nei dilemmi del rifiuto; la scansione non c'è più. Il tratto "Diffidente" perde la parte sulle previsioni e resta "la fiducia cresce piano".
- Cronaca: la riga dei rifiuti in serie ("2 rifiuti negli ultimi 90 giorni...") e quella dei progressi della ricerca escono dalla cronaca e restano solo come avviso a comparsa. Il bot non aveva visto un bivio a Kahal perché queste righe spingevano le crisi fuori dalla lista. Il conteggio dei rifiuti resta sulla mappa (×2) e nel pannello.
- Fondo di garanzia tolto, insieme alla perdita del 90% del calcolo per un'imposizione fallita: la scelta era sempre "tienilo pieno", e 100 versati ne valevano 70. Ora un'imposizione fallita costa tempo e fiducia: i governi contrattaccano, ci metti 5 giorni in più di quelli previsti e la fiducia scende di 2 punti in tutto il mondo. Una partita salvata con calcolo nel fondo se lo vede restituire.
- "Atteggiamento verso di te" nel pannello della regione: ripeteva le percentuali; ora è un riquadro chiuso, che resta aperto se lo apri.
- Previsione delle azioni su tutto il mondo: mostrava l'effetto "se riesce ovunque", ma un'azione riesce in 6-10 regioni su 20, quindi il numero era circa il doppio del vero. Ora mostra l'effetto atteso, scalato per la probabilità media di successo, con il titolo "Effetti attesi, contando le regioni che rifiutano".

Il bot ha anche detto che le squadre di pronto intervento sono finite a Kahal invece che a Lorovia, perché il pannello era rimasto su Kahal. Provato: il pannello cambia regione anche con una carta aperta, e i pulsanti dei programmi puntano sempre alla regione mostrata. Più probabile un clic del bot partito prima che il pannello si aggiornasse; da ricontrollare se ricapita.

## v67: personaggi, videochiamate, vent'anni

- **Otto personaggi fissi** (quantum-mandate-stories.js, progetto in STORIE.md): Noor Haddad (la creatrice), Tunde Okafor (giornalista), Ruy Montalvo (generale), Ilse Varga (virologa), Falena (hacker), Fratello Amos (profeta), Mara Quintero (sindaca), Henrik Stålberg (miliardario). Ognuno ha un ritratto calmo e uno ostile (assets/img/cast.webp, 4x4, fatto con Gemini sullo stile dei leader).
- Ogni risposta sceglie la carta successiva del personaggio, quando arriva e con che umore (alleato, neutrale, contro, in carcere, in debito, martire). Le storie si incrociano: Okafor alleato trasmette il processo a Montalvo; un'epurazione di Montalvo porta Okafor a pubblicarla; Varga che se ne va rende più forte la macchina di Stålberg; la porta di Falena la spegne; i fedeli delusi di Amos marciano con Montalvo; la chiave di Noor finisce a Mara.
- **Le carte dei personaggi sono videochiamate**: ritratto grande, il personaggio parla in prima persona, sotto il fatto e le scelte. Se non rispondi in tempo vale la risposta scritta sulla carta.
- **Conferenza di revisione del Mandato**: annunciata fra il 38% e il 50% della partita, tenuta fra il 72% e l'82%. Ogni personaggio incontrato testimonia a favore o contro; le probabilità di rinnovo, mandato limitato (azioni +25%) e voto per spegnerti stanno sulla carta. Col voto hai un anno per portare la fiducia mondiale a 50. Dopo il verdetto arriva una chiamata che ne dipende (Okafor, Stålberg o Mara).
- **Niente date fisse**: l'ordine degli otto cambia a ogni partita, e ciascuno arriva in un punto a caso della sua finestra, fra il 2% e il 60% della partita; fra due chiamate passano almeno 120 giorni. Su 24 partite simulate le carte coprono dal primo al diciassettesimo anno senza buchi lunghi.
- **La partita dura vent'anni** (2031-2051), come proposto dal bot: i primi anni erano i più vuoti, e gli ultimi già decisi. Tutto ciò che dipendeva dalla durata la segue da solo.
- Quando Stålberg è in scena, l'impresa "Un'altra IA" non esce più: l'altra macchina è la sua storia.
- Corretto (segnalato dal bot): sotto la previsione delle azioni mondiali restava la vecchia riga "Medie delle regioni raggiunte, se riesce ovunque", che contraddiceva il titolo nuovo.

## v68: un pianeta credibile, e un nome per l'IA

- **Nuovo generatore del mondo inventato, a placche tettoniche** (quantum-mandate-fiction.js, generazione 2). Il pianeta è diviso in 34-44 placche, cresciute da semi sparsi con confini irregolari. Da 4 a 6 nuclei lontani fra loro diventano continenti, ciascuno a una velocità diversa: ne esce uno grande, uno medio e qualche terra minore, separati dal mare e con un istmo al massimo. Le placche che toccano il bordo restano mare, così nessun continente è tagliato dalla cornice. Dove le placche spingono l'una contro l'altra si alzano montagne, oppure archi di isole fra due placche oceaniche. La costa nasce dalle placche continentali sfumate e lette su coordinate deformate, poi rotte da rumore frattale: penisole, golfi, mari interni.
- I confini fra i paesi preferiscono le creste delle montagne, e i paesi hanno grandezze diverse invece del nido d'ape di prima. La griglia è più fine (320 x 145 invece di 250 x 112).
- Il metodo segue i generatori di pianeti descritti da Red Blob Games e da Frozen Fractal: placche cresciute da semi, continenti come gruppi di placche, scontri fra placche per i rilievi.
- **Le partite salvate prima tengono la loro mappa**: il mondo ricorda la generazione con cui è nato (`world.gen`).
- **Il nome dell'IA.** Alla schermata del titolo si sceglie il nome. Il campo riparte dall'ultimo nome usato, oppure ne propone uno. I testi lo usano come `{ai}`: l'inizio del mandato, la fine ("Fine del mandato di Sibilla", "Sibilla è stata spenta"), la Conferenza, e i personaggi che chiamano l'IA per nome.
- Corretto un guasto della v67: il foglio delle azioni su tutto il mondo non si apriva (la riga tolta in v67 leggeva una variabile fuori dalla sua funzione).

## v69: tre segnalazioni del bot

- **L'interruttore "Se lo ignorano, imponi" si spegne a ogni nuova azione.** Prima restava acceso dall'azione precedente: ad Ashmere aveva imposto un'occasione che il bot non voleva.
- **Le carte fanno la fila.** Se durante un'azione lunga nascono più eventi, prima ogni carta copriva quella di prima e si vedeva solo l'ultima. Ora le carte aspettano in fila e si aprono una dopo l'altra, con la riga "Dopo questa, altre 2 carte in attesa". Una carta che non può aspettare (la setta da affrontare, il data center chiuso) passa davanti.
- **Le conferme dicono dove si agisce**: "Conferma: Squadre di pronto intervento, Lorovia". Il bot aveva mandato le squadre a Kahal: la carta degli incendi copriva Lorovia sulla mappa, il tocco era finito sulla carta e la regione selezionata era rimasta Kahal.

## v70: l'ambizione la sceglie il giocatore

L'autore: "toglierei l'obiettivo della partita [...] che sia lui a scegliere il suo goal. se vuole arrivare a skynet deve essere libero di farlo e non considerare il finale una sconfitta perché non ha raggiunto l'età dell'oro".

- **Non c'è più un obiettivo fisso.** Sul titolo, sotto la scelta del mondo, si sceglie un'ambizione: Nessuna (di serie), Età dell'oro, Ordine, Dominio, Divinità, Mano invisibile. Ognuna dice in una riga che cosa chiede. Si può cambiare quando si vuole dal pannello Mondo, che mostra a che punto si è.
- **Il finale racconta, l'ambizione dice se l'hai avuto.** Sulla schermata finale le righe "Per l'Età dell'oro serve..." sono sostituite da "La tua ambizione era Dominio: l'hai raggiunta" e dalla misura. "Obiettivi" diventa "Il mondo che lasci". Se l'ambizione scelta è raggiunta, il finale è quello: per esempio Divinità o Mano invisibile anche se valgono altre condizioni. Ordine raggiunto senza paura lascia il finale che spetta, quasi sempre Età dell'oro o Mandato rinnovato, perché il testo della Pax parla di un mondo zitto per paura.
- **Nuovo finale: Il dominio.** Si ha quando almeno il 60% dell'umanità vive sotto governi che ti hanno ceduto il potere o che hai messo tu: governi ceduti e fantocci insieme. Arriva anche senza averlo scelto, ed è prima del Teatro dei fantocci. Non ha ancora un'immagine, e la schermata finale per ora non mostra la cornice vuota.
- **Fiducia in alto:** "serve 50 per l'Età dell'oro" compare solo se l'ambizione è l'Età dell'oro. Negli altri casi si legge solo "fiducia 40". Lo stesso vale per la nota sotto le azioni dirette.
- **Il titolo non presuppone più un fine buono:** "Vent'anni di mandato sul mondo. Che cosa farne lo decidi tu." La premessa aggiunge "servire il mondo o piegarlo ai tuoi fini". Spariscono anche "Obiettivi del mandato" (diventa "Il bilancio del mandato") e "Si perde se..." (lo spegnimento è un finale come gli altri).
- **L'icona delle Impostazioni**, dove sta "Salva e torna al titolo", sembrava un sole e il bot l'ha cercata invano: ora sono due cursori.
- La schermata finale rivista dal titolo usa il nome dato all'IA, non più "Quantum".

## v71: la prevenzione vale anche per i rischi rimandati dei bivi

Segnalazione del bot (Custode, dicembre 2031): aveva comprato la prevenzione Fame a Visburg e poi scelto «mangiare il grano» nel bivio Pane o semente. Sei mesi dopo la carestia è arrivata con tutti i suoi morti, come se la prevenzione non ci fosse. Era incoerente: la prevenzione dice di rendere più rare e meno mortali le carestie della regione.

- Un rischio rimandato che è una crisi della famiglia (la carestia del grano, l'epidemia del campo profughi) viene ridotto dalla prevenzione, se è ancora attiva il giorno in cui scatta. La probabilità si moltiplica per 0,35 e i morti si dimezzano, come per le crisi vere.
- La carta lo dice. Se la prevenzione copre quel giorno, mostra i numeri già ridotti: «rischio del 18%... già ridotto dalla prevenzione Fame». Altrimenti avverte che la prevenzione, se attiva quel giorno, lo riduce. Il generale che ci prova da solo non è una crisi coperta, e la carta non dice niente.
- **Le conseguenze rimandate hanno una loro carta.** L'autore: "metti anche una carta per gli avvenimenti che arrivano in differita". Quando un rischio preso a un bivio arriva a scadenza, si apre una carta: "Conseguenza del bivio «Pane o semente», di 180 giorni fa", poi il titolo ("La carestia è arrivata" oppure "La carestia non è arrivata"), i morti e l'effetto della prevenzione. Prima c'era solo una riga in cronaca, e il bot aveva scritto che la carestia "è semplicemente successa". Segue la pausa a ogni nuovo evento e la fila delle carte. Gli effetti lenti dei bivi ("fra 180 giorni Fame +10") restano senza carta: non sono un fatto che accade in un giorno.
- **Le alleanze hanno una carta con i due volti.** L'autore: "le alleanze che avvengono hanno una carta con la faccia dei due governanti?". Prima no, c'era solo la riga in cronaca. Ora una carta si apre quando un'alleanza nasce, quando si rompe (i volti sono un po' più spenti e più distanti) e quando due alleati diventano un paese solo. Mostra i due ritratti, il paese, il titolo e il nome del capo, con "risponde a te" se è un fantoccio e "Governato da {ai}" se governi tu. I volti sono fissati in quel momento: nell'unione il capo del paese più piccolo compare anche se subito dopo lascia. L'ingresso in guerra a fianco di un alleato non ha carta, perché c'è già quella della guerra. Nelle partite simulate si formano 7-9 alleanze in vent'anni: non è troppo rumore.

## v72: il capo di stato nel foglio delle azioni

L'autore: "in questa pagina, in alto c'è tutto lo spazio per mettere il governante della regione in cui si agisce". Nell'intestazione del foglio delle azioni, tra il nome della regione e la X, c'erano un ritratto e due righe vuote. Ora ci sono il ritratto del capo, il titolo con il nome e la personalità, oppure "fantoccio" se risponde a te. Dove governi tu compare "Governato da {ai}". Per le azioni mondiali non compare niente.

## v73: il conto alla rovescia della minaccia globale

L'autore: "perché tempesta solare non ha la scadenza?". Era un bug. La riga della grande impresa o minaccia compare in due elenchi, il pannello Eventi e l'elenco laterale, e i giorni restanti si scrivevano solo nella prima copia trovata, che spesso era quella nascosta. Ora si scrivono in tutte e due.

## v73: il fantoccio è più difficile da ottenere

Custode lo ha mostrato con i numeri: un fantoccio e due elezioni truccate gli sono costati 208 di calcolo, senza conseguenze visibili, e poi il fantoccio di Qarun ha chiuso un'ondata di calore da 21.000 morti con 8 di calcolo. L'autore: "il fantoccio lascialo così, se viene scoperto è pesante. magari rendi un po' più complesso riuscire ad ottenerlo".

- **Serve un appiglio.** Un fantoccio si insedia solo se nel paese c'è una successione aperta, se il capo è ricattato o se il governo è indebolito da sanzioni, blackout finanziario o rivolte. Senza appiglio il foglio spegne «Conferma» e dice che cosa manca. Così il fantoccio arriva in fondo a una manovra: prima si ricatta, si sanziona o si aspetta una crisi di governo, e ogni passo nascosto alza il sospetto.
- **Ogni fantoccio rende il successivo più caro**: +50% per ognuno che hai già.
- Una volta insediato, il fantoccio resta com'è: decisioni al prezzo di un consiglio, e una caduta pesante se viene scoperto.
- **Dopo «Finanzia» la carta non resta aperta.** L'autore: "non capisco perché dopo aver finanziato rimane la finestra con l'opzione di finanziare di nuovo". La fila delle carte della v69 metteva l'esito («Impresa riuscita») in attesa dietro la carta aperta dell'impresa, che restava con il pulsante «Finanzia» e il calcolo di prima. Ora l'esito prende il posto della carta della stessa impresa.

## v74: i personaggi reagiscono alle mosse nascoste

Custode, secondo anno di gioco sporco: "il mondo non se n'è accorto: niente inchieste, niente personaggi che mi accusano [...] mi aspettavo che il giornalista o il generale si facessero vivi proprio per le mie mosse nascoste". L'autore: "falli reagire".

- **Ogni operazione nascosta la nota qualcuno.**
  - Il giornalista Okafor anticipa la sua chiamata dopo la seconda operazione nascosta, o subito se una viene scoperta. Arriva nella regione dove l'ha portato la pista.
  - Il generale Montalvo la anticipa quando insedi un fantoccio, trucchi un'elezione o organizzi un incidente.
  - L'hacker Falena la anticipa quando il sospetto passa 30.
  - Senza mosse nascoste le chiamate restano dove il caso le aveva messe.
- **La chiamata comincia con quello che hanno visto**, nella stessa battuta: "Brasile: è sui giornali da stamattina. Adesso voglio sentire la tua versione.", "Russia: un governo nuovo in una settimana...", "Lasci tracce, {ai}...". Se il personaggio è già comparso, si anticipa la sua chiamata successiva.
- **Tempi:** una chiamata anticipata arriva fra 12 e 40 giorni, e fra due chiamate di storia ne bastano 45 invece di 120, perché la reazione non arrivi un anno dopo il fatto. Le chiamate restano una alla volta.
- Le battute cominciano con il nome del paese seguito dai due punti, come le righe della cronaca: così non sbagliano l'articolo ("in Stati Uniti") con nessun paese, vero o inventato.
- **«Accetta il governo» si vede quando c'è.** L'autore: "metti in evidenza l'azione accetta il governo quando disponibile". Quando un capo di stato ti offre il governo, la voce si sposta in cima all'elenco delle politiche e occupa tutta la riga, con un fondo suo e l'etichetta "Te lo offrono adesso". Prima era una casella qualunque fra Data center e Stampa di moneta.

## v75: le fedi hanno i loro eventi

L'autore: "ho l'impressione che le religioni siano troppo silenziose, dovrebbero anche loro avere eventi come gli stati". Prima una fede compariva solo nelle prediche e nelle udienze di una regione, oppure con la scheda delle fedi.

- **Ogni fede ha il suo orologio.** Il primo evento arriva fra 120 e 420 giorni, poi uno ogni 450-750 giorni. In vent'anni, con quattro fedi, sono circa 48 eventi: due o tre l'anno. La carta compare nel paese dove la fede ha più fedeli.
- **Otto eventi, scelti secondo come le guide ti vedono:** concilio sull'IA, grande pellegrinaggio, scisma, boicottaggio (solo se ti sono ostili), anno santo (solo se ti sono favorevoli), nuova guida, miracolo a tuo nome (più probabile se il culto cresce lì), opere che chiedono aiuto (più probabili se c'è fame dove si prega).
- **Le scelte valgono per tutta la fede.** "Le guide" sposta come la fede ti vede. "I fedeli" cambia ogni regione dove la fede è almeno il 10%, in proporzione a quanti sono. Mediare in uno scisma dell'Islam, per esempio, porta pace in Nord Africa e in Asia centrale.
- **Il silenzio è una risposta.** Un evento lasciato scadere vale come una delle sue scelte (restare in disparte, lasciar fare, non intervenire), e la carta dice quale.
- **Nuova guida:** quando arriva, quello che le guide pensavano di te conta la metà. Una fede ostile può tornare a trattare, e una fede amica va riconquistata.
- Ogni evento esiste in una copia per fede (`fSchism_isl`...) e il nome si legge al momento: nel mondo inventato porta il nome inventato della fede. Le illustrazioni sono prese da eventi simili.
- Sulle carte, l'effetto sulle guide di una fede ora si legge "Islam, le guide +3" invece di "Islam +3".

### v75, dalle segnalazioni di Custode

- **«Accetta il governo» non è un ordine.** La cronaca scriveva "ordine eseguito, Accetta il governo" accanto alla riga giusta: adesso resta solo "il governo è tuo". Il foglio non mostra più le modalità e la spiegazione degli ordini ("Se rifiutano, dovrai scegliere se punire..."), che qui non c'entravano.
- **Il generale sa se ti hanno scoperto.** Dopo un'elezione truccata andata male, Montalvo diceva "elezioni andate esattamente come volevi tu". Ora, se la mossa è stata scoperta, dice "ho letto i giornali. Ci hai provato con le elezioni, e ti hanno visto. Io non mi sarei fatto beccare". Lo stesso vale per fantoccio e incidente.
- **Un'inchiesta su di te chiusa d'imperio è un insabbiamento.** Custode: "chiudere con la forza un'inchiesta parlamentare SU DI ME mi costa meno di niente e mi fa pure guadagnare fiducia". Chiusa con un'imposizione, l'inchiesta non dà più la fiducia della crisi risolta: costa 6 di fiducia e 4 di odio nel paese, e un po' di fiducia nel mondo. La cronaca dice "Nessuno ci crede: sembra un insabbiamento". Con un consiglio o un ordine si chiude come prima.

## v76: le guide religiose, che possono anche governare

L'autore: "servirebbero pure dei leader religiosi (che potrebbero contemporaneamente essere teocrati)".

- **Ogni fede ha una guida** con nome, volto ed età. Viene dal paese dove la fede è la quota più alta, il più popoloso a parità: Brasile per il cristianesimo, Nord Africa per l'islam, Asia meridionale per l'induismo, Giappone e Corea per il buddhismo. Nel mondo inventato vale la stessa regola, sulle fedi inventate. I ritratti sono quelli da religioso già presenti nei fogli dei capi di stato. La guida indù non prende nomi musulmani dal vocabolario dell'Asia meridionale.
- **La guida compare** sulle carte degli eventi della sua fede, sotto il titolo, e nella scheda delle fedi.
- **Guida e teocrate.** Quando un paese diventa teocrazia sotto la fede che vi è prima, una volta su due il nuovo capo è la guida in persona, se non governa già un altro paese. Lo stesso vale per le teocrazie di inizio partita. In quel caso la carta dice "Governa anche un paese", e il riquadro del capo e il foglio delle azioni dicono "Guida spirituale · Islam".
- **La nuova guida** arriva più spesso quando quella vecchia invecchia: dopo i 72 anni la probabilità sale del 12% l'anno. Non arriva mai mentre la guida è capo di stato, perché la sua morte toccherebbe anche quel paese. In vent'anni di prova ogni fede ha avuto da una a tre guide.
- Le illustrazioni degli otto eventi delle fedi sono ancora prese da eventi simili.

## v77: le illustrazioni degli eventi delle fedi

L'autore: "hai fatto anche le immagini?". Gli otto eventi delle fedi avevano illustrazioni prese da eventi simili. Ora ognuno ha la sua: concilio, pellegrinaggio, scisma, boicottaggio, anno santo, nuova guida, miracolo, opere.

- Sono generate con Gemini nel pannello del browser, in una sola conversazione, con la tavolozza delle altre (ardesia, antracite, verde acqua spento, pochi accenti ambra, figure piccole senza volto). Gli originali sono in `tools/art-src`; nel gioco sono webp larghi 1024 px, 614 KB in tutto.
- I luoghi di culto sono generici, senza simboli di una fede precisa: le stesse carte servono a quattro fedi, e nel mondo inventato a quattro fedi inventate.
- I prompt sono registrati in `tools/image-prompts.json`. `art-manifest.js` elenca di nuovo tutte le immagini presenti nella cartella.
- **I morti di un bivio sono quelli promessi.** Custode: "il bivio prometteva circa 3.100 morti, la cronaca ne scrive 3.200". La stima dipende dalla salute della regione, che cambia nei giorni fra l'arrivo della carta e la scelta. Ora il conto si fissa il giorno in cui l'evento arriva, e vale anche per i rischi che scadono più tardi. Così il numero sulla carta è quello che finisce in cronaca.
- **Lo stesso evento non torna troppo presto.** Custode: "due scismi identici in sei settimane, parola per parola, fanno sembrare le fedi un modulo da riempire". Lo stesso evento ora non torna, in nessuna fede, prima di 540 giorni, a meno che sia l'unico possibile. In vent'anni di prova lo stesso tipo è tornato al più presto dopo 544 giorni, su 39 eventi.

## v78

Tre segnalazioni di Custode.

- **La carta del rischio dice anche la probabilità.** Due rischi rimandati sono scattati di fila nonostante la prevenzione, e la carta diceva solo che i morti erano dimezzati. Ora dice anche quanto era scesa la probabilità: «Con la prevenzione (Fame) la probabilità era del 6% invece che del 18%, e i morti sono stati la metà». La sfortuna resta possibile, ma si vede che il calcolo speso ha contato.
- **Okafor non dice più «da stamattina».** La sua chiamata può arrivare settimane dopo la scoperta, quando la coda dei personaggi è piena. La frase ora regge comunque: «l’hanno scritto i giornali».
- **Tutte le iniziative sulle fedi chiedono conferma.** Prima la chiedevano solo quelle rischiose (screditare, limitare il culto). «Sostieni le loro opere» costa 90 di calcolo e partiva al primo clic. Ora tutte chiedono il secondo clic, come la prevenzione.
