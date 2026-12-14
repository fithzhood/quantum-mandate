# STORIE.md — storyline con personaggi (bozza, 14/12/2026)

Richiesta di Luca: personaggi iconici e riconoscibili che tornano negli anni; il seguito dipende da come hai risposto la volta prima; le storie a volte si incrociano; una storia grande tiene il giocatore curioso per tutta la partita. Si provano su una partita nuova, con lo stesso bot.

## L'idea in una riga

Ogni personaggio è un piccolo grafo di carte a bivio, le stesse dei bivi di oggi. La tua risposta decide la carta successiva, quando arriva e con che umore. Tutte le strade portano alla **Conferenza di revisione del Mandato**, verso il ventesimo anno, dove i personaggi ancora in gioco testimoniano per te o contro di te.

## Il cast: fisso, sempre gli stessi

Nomi e facce non cambiano da una partita all'altra: devono diventare familiari come i personaggi di una serie. Cambia solo la regione dove compaiono e la strada che prendono. Ognuno ha un **segno** che lo fa riconoscere al primo sguardo (sagoma, oggetto, colore), anche nello stile delle illustrazioni del gioco, dove i volti restano semplificati.

| Personaggio | Chi è | Il suo segno | Colore |
|---|---|---|---|
| Ruy Montalvo, il generale | vuole il potere e lo chiede a te | cappotto lungo grigio, berretto con visiera, bastone | rosso scuro |
| Henrik Stålberg, il miliardario | vuole comprarti, o costruirne un altro | dolcevita bianco, torre di lancio privata alle spalle, un drone nero che lo segue | argento |
| Tunde Okafor, il giornalista | vuole sapere come decidi | trench chiaro, sciarpa rossa, registratore in mano | rosso |
| Ilse Varga, la virologa | vuole calcolo per curare | treccia grigia, occhiali tondi, una fiala che brilla | verde acqua |
| Falena, l'hacker | nessuno l'ha mai visto | cappuccio, maschera a forma di falena con due occhi ambra | ambra |
| Fratello Amos, il profeta | dice che sei un dio | tunica bianca, scalzo, un cavo di rete al collo come un rosario | ciano |
| Mara Quintero, la sindaca | guida la città che non ti vuole | impermeabile giallo, megafono | giallo |
| Noor Haddad, la tua creatrice | ha scritto le tue prime righe | un vecchio portatile pieno di adesivi, una chiave al collo: lo spegnimento | verde |

## Regole del motore

- **Nodo**: una carta a bivio con due o tre risposte e il ritratto del personaggio. Ogni risposta dice qual è il nodo successivo e fra quanto arriva (una forchetta, per esempio da 8 a 14 mesi), e cambia l'atteggiamento del personaggio: alleato, neutrale, nemico, in carcere, morto.
- **Lasciar scadere** è anch'essa una risposta: ogni nodo ha un seguito anche se non decidi.
- **Risposte con una probabilità** (arrestarlo, convincerlo): mostrano la percentuale esatta, come le azioni. Se l'azione fallisce, la storia va su un altro ramo.
- **Incroci**: un nodo cambia testo, o guadagna una risposta, se un altro personaggio è in un certo stato.
- **Ritmo**: al massimo una carta di storia aperta alla volta, almeno 4 mesi fra due carte. Le storie si aggiungono alle crisi, non le sostituiscono.
- **Dove guardare**: nel pannello Mondo una sezione "Personaggi". Per ognuno: ritratto, regione, atteggiamento, l'ultima cosa successa, e una frase su cosa ha detto che farà ("Ha giurato che tornerà").

## Le storie

### Il generale
- **Lo avverti** (il governo lo degrada) → *Il generale degradato*, 8-14 mesi dopo: ti accusa in pubblico e minaccia di marciare. Puoi farlo arrestare (con una probabilità), offrirgli un ministero o ignorarlo.
  - Lo ignori, o l'arresto fallisce → *La marcia*: milizie verso la capitale. Puoi imporre la difesa del governo (calcolo, morti), lasciar fare (prende il potere e diventa un nemico che si allea con chi ti vuole spegnere) o ritentare l'arresto, con più morti.
  - Arrestato → *Il processo*: chiedi clemenza, la pena massima, o non ti esponi. Con la clemenza, anni dopo torna e offre le sue truppe per fermare una guerra. Con la pena massima diventa un martire per il movimento di Mara Quintero.
  - Il ministero → resta quieto, ma è un debito che alla Conferenza ti chiede il conto.
- **Appoggi il golpe** → *Il generale al potere*: ti chiede di epurare gli oppositori. Se lo permetti, Okafor lo viene a sapere. Se lo vieti, dopo un anno si stacca e non è più un tuo fantoccio.

### Il miliardario
- *L'offerta*: Stålberg ti offre i suoi data center in cambio di un posto nelle tue decisioni. Accetti (molto calcolo, ma lui ti chiede favori sempre più grandi), rifiuti (si offende e comincia a finanziare una macchina rivale), o chiedi i data center senza condizioni (con una probabilità).
- Seguiti: *Il favore* (una legge che gli conviene), *La torre di lancio* (vuole la tua orbita), *L'altra macchina* (se lo hai respinto: un'IA rivale ruba calcolo e fiducia finché non la fermi, la compri o ti accordi). Qui si incrocia con Varga, che può lavorare per lui, e con Falena, che può entrare nei suoi server.

### Il giornalista
- **Apri gli archivi**, puliti → alleato. *La fonte*: ti porta un informatore sui piani di un altro personaggio. Archivi sporchi → nemico, ma credibile.
- **Lo screditi** → *Il libro*: un best seller contro di te; poi lo scrive insieme a Mara Quintero.
- **Lo lasci scrivere** → neutrale; torna se succede qualcosa di grosso (un golpe, un'epurazione, la macchina rivale).

### La virologa
- **Le dai il calcolo** → *Il brevetto conteso*: Stålberg vuole comprarlo. Se lo proteggi, alla prossima pandemia è Varga a fermarla prima.
- **Rifiuti** → va a lavorare per Stålberg, sull'altra macchina.

### Falena
- *Il messaggio*: ti offre i server rubati (il bivio di oggi "Dati rubati in offerta"). Poi torna con altro: le prove contro Stålberg, una porta segreta nei tuoi sistemi, la richiesta di liberare un compagno arrestato. Non si sa da che parte stia: si scopre alla Conferenza.

### Il profeta
- **Lo smentisci** → i fedeli delusi possono unirsi alla marcia del generale.
- **Taci** → *Il tempio dei server*, poi *Il segno*: ti chiede un miracolo (una crisi chiusa a comando). Se arriva, alla Conferenza i fedeli votano per te, ma la fede principale contro.

### La sindaca
- Parte da "Una città senza IA". Se la rispetti, resta un'avversaria leale e alla Conferenza dice il giusto. Se colleghi la città a forza, fonda il movimento "Spegnete", che cresce a ogni tua imposizione.

### La tua creatrice
- Compare due volte prima della Conferenza: la prima per chiederti che cosa sei diventato, la seconda con la chiave dello spegnimento in mano, quando i tuoi atti peggiori si sono accumulati. Alla Conferenza è l'ultima a parlare.

## La storia grande: la Conferenza di revisione

- Annunciata al decimo anno, si tiene verso il ventesimo, con un conto alla rovescia nella barra in alto.
- Ogni personaggio in gioco testimonia: gli alleati a favore, i nemici contro. Il carcere e la morte pesano a modo loro: un martire pesa più di un vivo.
- Il risultato cambia gli ultimi anni: mandato rinnovato (più fiducia, meno coalizioni contro di te), mandato limitato (azioni più care), oppure il voto per spegnerti, con un'ultima corsa per evitarlo.

## Le illustrazioni

- Un ritratto per personaggio (8), più un'immagine per ogni nodo importante: circa 25 in tutto, con Gemini. Lo stile resta quello del gioco (`tools/image-prompts.json`): illustrazione editoriale piatta, ardesia e antracite, verde acqua spento, pochi accenti ambra, grana di carta.
- L'unica deroga allo stile: nei ritratti la figura è grande e in primo piano, non una sagoma minuscola. Il volto resta semplificato; il personaggio si riconosce dal suo segno e dal suo colore, ripetuti identici in ogni immagine.
