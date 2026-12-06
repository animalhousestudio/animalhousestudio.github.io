# Organizzare e ampliare il mondo

Obiettivo: un asteroide esplorabile, una grande casa centrale e molte attrazioni.
Il costo del dettaglio deve dipendere da ciò che serve nella vista corrente.
Questa guida descrive il contratto corrente, ricontrollato il 20 ottobre 2026.
Prima leggere [stato del progetto](docs/PROJECT_STATE.md) e
[regole di prestazione](PERFORMANCE.md). Consultare il
[registro asset](docs/ASSET_REGISTER.md) per riutilizzare ciò che esiste già.
Ogni inserimento, rimozione o variazione di costo si chiude con una voce nel
[diario di bordo](docs/DIARIO_DI_BORDO.md), usando il modello in fondo al diario.

## Tre cataloghi, tre responsabilità

| Catalogo | Contiene | Esempio |
| --- | --- | --- |
| `src/world/catalog.mjs` | Zone con ID stabile e punto di riferimento | `outdoor:arrival`, `house:living` |
| `src/world/content.mjs` | Oggetti collocati, zona proprietaria e politica di visibilità | `landing-beehive` appartiene all'arrivo |
| `src/world/assetCatalog.mjs` | Modelli riutilizzabili, URL dei livelli e soglie | `beehive`: far, medium, near |

L'asset è il modello; il contenuto è una sua collocazione nel mondo. Due copie
dello stesso modello devono avere ID di contenuto e radici distinti. Le funzioni
di costruzione restano in `src/rooms/`; la nuova cartella `src/world/` si occupa
di classificazione, visibilità e caricamento del dettaglio.

Le zone esterne sono arrivo, giardino, sport e asteroide. La casa distingue la
struttura condivisa e i cinque piani. Gli anchor descrivono posizioni locali del
modello, prima di `WORLD_SCALE = 5`: sono riferimenti organizzativi, non muri,
confini di collisione o volumi di occultamento. Una zona può contenere più
gruppi con ingombri e visibilità indipendenti.

## Cosa è già operativo

- Il catalogo registra 33 contenuti in 10 zone, di cui sei per gli interni
  della casa d'archivio. I cataloghi sono la fonte del conteggio corrente.
- Solo le radici dichiarate `kind: 'decoration'` possono essere nascoste dal
  registro quando il loro ingombro è fuori dall'inquadratura. I figli nascosti
  dall'autore restano nascosti. I bounds sono calcolati alla registrazione,
  maggiorati di un margine e conservati; non si ricalcolano tutte le mesh a ogni frame.
- Pavimenti, terreno, struttura della casa, ascensore, percorso, campo e laghetto
  restano residenti. Le collisioni catturate non dipendono dalla visibilità.
- Fontana, alveare e tempietto caricano inizialmente il solo livello `far`. Il dettaglio
  maggiore arriva progressivamente quando occupano abbastanza spazio sullo schermo.
- I confini `streamingBoundary` proteggono ogni contenuto dal raggruppamento del
  genitore. È possibile ottimizzare **dentro** una radice passando quella radice
  a `instanceStaticMeshes` / `batchStaticArchitecture`.

Non c'è ancora occultamento per portali tra stanze: l'asset della casa mescola
superfici interne ed esterne. Non nascondere un piano solo perché il giocatore
si trova su un altro: finestre, torri e vano ascensore possono mostrarlo.
La casa, il terreno e gli altri asset senza livelli separati si caricano ancora
all'avvio. Lo streaming attuale riguarda il dettaglio visivo di fontana, alveare
e tempietto della lince.

## Caricamento e livelli di dettaglio

`visualLod.mjs` offre un controller indipendente dal GLTFLoader, verificabile con
caricamenti simulati. `createAssetVisual` collega il controller al catalogo GLB.

Il `far` è necessario all'avvio e rimane come fallback; `medium` e `near`
arrivano su richiesta. I valori di riferimento per soglie, isteresi, concorrenza,
evizione e retry sono raccolti in un solo
[contratto numerico](PERFORMANCE.md#dettaglio-progressivo-contratto-attuale).
Aggiornare quel contratto e il diario quando cambia la politica.

La misura è il diametro proiettato della sfera dell'asset, in pixel del buffer
di rendering; considera trasformazioni, FOV e dimensioni della vista. L'isteresi
usa soglie diverse all'avvicinamento e all'allontanamento.

La coda condivisa limita i caricamenti LOD contemporanei; per ogni
oggetto si carica un livello alla volta. Durante l'attesa resta visibile il
miglior livello disponibile non superiore a quello richiesto. I materiali dei
livelli opzionali vengono compilati prima di mostrarli. Fuori campo, sott'acqua,
durante lo splash o a pagina nascosta non si richiede nuovo dettaglio.

Dopo il periodo previsto sul livello far o inattivo, i livelli opzionali caricati vengono
rimossi e le loro risorse GPU rilasciate; al ritorno possono essere caricati di
nuovo. Una risposta tardiva non può mostrare un livello non più richiesto.
Il fallimento di un livello opzionale conserva il fallback: retry limitato e
ritardato, senza bloccare l'esplorazione. Un errore del
livello far richiesto segue invece la schermata di errore iniziale.

Ogni tier mantiene le coordinate del sorgente. Per normalizzare scala e appoggio
si usano sempre i bounds **originali** di `src/assets/models/lod/metadata.json`,
mai quelli della variante appena caricata. Questo evita salti di posizione o
dimensione. La pipeline riproducibile e gli hash sono in `art/world-lod/`.

Il tempietto conserva i propri bounds in `src/assets/models/lod/lynx-temple-metadata.json`
e la pipeline in `art/lynx-temple-v01/`. Il suo sorgente è già in metri: sotto
`garden` usa scala `LYNX_TEMPLE_SCALE / WORLD_SCALE`, pari a cinque volte il
modello in metri nel mondo. Il riferimento di posa è il terreno a
quota zero, **non** il minimo dei bounds: questi includono il pozzo sotto il
pavimento. Spostarlo in base al minimo solleverebbe l'intero edificio.

## Banco dei laghetti

La collocazione `pond-fish-school`, radice `PondFishSchool`, appartiene a
`outdoor:garden`. Il banco usa metri mondo nella scena subacquea condivisa dalla
giostra. Il GLB viene richiesto in prossimità del percorso, indipendentemente
dal caricamento iniziale. I 36 pesci avanzano sfalsati e si muovono lungo ciascun
asse. Il banco prosegue il giro anche fuori inquadratura.

Nel corridoio le corsie sono su lati opposti; all’andata il banco si trova
davanti al carrello durante l’avvicinamento. Sale e gira in entrambi i laghetti.
I tratti incrociati usano quote e zone distinte dal giro dello squalo. I test
confrontano gli inviluppi sull’intero percorso, anche con attori fuori fase.

In locale, `?review&view=fish` segue il giro. Le viste `fish-outbound` e
`fish-return` riprendono la scena dal carrello; `fish-pond-near` e
`fish-pond-far` mostrano i due laghetti. [Sorgente, export e prove](art/banco-acquario-v01/README.md).

## Tempietto della lince

La collocazione `lynx-temple`, radice `LynxTemple`, appartiene a `outdoor:garden`
ed è `structure`: rampa, gradini, pavimento e pareti mantengono la fisica anche
quando cambia il dettaglio visivo. Il layout è in `src/rooms/lynxTempleLayout.mjs`;
la posizione locale `(1, 0, -20)` corrisponde a `(5, 0, -100)` metri mondo,
con l'ingresso rivolto alla casa. Il terreno si raccorda al basamento e la rampa
in pietra supera il dislivello dei gradini ingranditi.

Il GLB fisico viene caricato insieme al tier `far`, prima di catturare le
collisioni. I tier visivi hanno `collisionDisabled`; il confine della radice
impedisce al batching del giardino di assorbirli. Il cambio LOD non sostituisce
il supporto del personaggio. Il modello conserva la forma e i materiali
dell'originale Blender, fermo al frame 1: la botola è chiusa, le profezie e
l'animazione dell'oracolo restano disattivate.

`?review&view=temple` apre l'esterno, `?review&view=temple-entry` apre la rampa.
Il pannello `?review&panel` consente anche il controllo di interno, dettaglio
vicino/medio/lontano e uscita dal campo.
Originale, script, hash e riscontri della verifica sono in `art/lynx-temple-v01/`.

La fontana di cioccolata è nella radura posteriore a `(-65, -140)` sul piano XZ,
appoggiata alla quota del terreno. `?review&view=fountain` apre la vista dedicata.

## Monolite musicale e oggetti all'arrivo

Il monolite `music-monolith`, radice `MusicMonolith`, è residente in
`outdoor:arrival`. Si trova 3,10 m a sinistra e 8,80 m avanti rispetto al
punto di atterraggio. Il display verticale è centrato alla quota occhi del
personaggio e rivolto verso l'arrivo. Il GLB contiene corpo e cornice. Un piano
con la grafica tratta da Blender mostra il player di Animale Artificiale.
Il collider è un parallelepipedo indipendente. Il pulsante verde sul display
e il tasto **E**, da davanti ed entro 3,25 m, alternano Play e Pausa.
Alla destra dei tre puntini si trovano Casuale, Precedente, Successivo e
Ripeti. Ripeti alterna album, brano singolo e spento. Saltare un brano
conserva lo stato Play o Pausa.
Il piccolo schermo sotto ANIMALE ARTIFICIALE mostra il brano selezionato e
lo stato Play o Pausa. Il graffito rosso CAMBIA, sotto i quattro graffi in
basso a destra, alterna i due dischi e avvia il primo brano del disco scelto. Copertina, titolo
ed elenco cambiano insieme. Il primo disco è `animale-artificiale`.
Un clic sul logo o su **ATTERRA** avvia il volo e la musica.
Una nuova sessione parte da `03.112`, passa a `03.113` e poi al disco da
nove tracce, dalla `01.101`. Con Ripeti attivo i dischi si alternano.
Allontanarsi dal
monolite lascia l'audio in riproduzione. Sala informazioni e ritorno
riprendono disco, traccia, posizione, modalità e stato dalla sessione.
`?review&view=monolith` porta di fronte al pannello.

A circa 1,35 m sul lato del monolite, fuori dallo scafo e dalla zona del
pulsante Play, sta un uomo con testa di capra bianca, corna ad anelli,
maglietta scura e pantaloni lunghi da yoga con una fascia ocra alla caviglia.
La radice `ArrivalGoatMan` (`arrival-goat-man`) è residente in
`outdoor:arrival` e tenuta fuori dal batch del giardino. Il collider è un
parallelepipedo invisibile creato subito. L'aspetto è il GLB facoltativo
`goat-man` ([sorgente Blender](art/goat-man-v01/README.md)), richiesto dopo il
caricamento del mondo; se manca resta solo il collider. La clip `Idle` di
3,2 s respira, sposta il peso e muove capo e orecchie. Con
`prefers-reduced-motion` resta ferma. Non cammina e non ha interazioni.

Dopo **ATTERRA**, il volo di 14 secondi attraversa banchi densi blu, turchesi, magenta e gialli. Cinque bengala bianchi e oro accompagnano la discesa. Il getto più alto è verticale al centro, con due coppie che si aprono ai lati. Ciascun getto parte dal bordo inferiore e conserva una base rossa con scintille dello stesso colore. I riccioli del fumo cambiano forma lungo il percorso. I bengala perdono pressione, scoppiettano e lasciano cadere le ultime braci mentre il fumo si dirada. Dietro la casa si aprono 32 scoppi di scintille e scie che si spengono prima della frenata sopra il vialetto.
Ogni gruppo di effetti libera le proprie risorse al termine della sua fase.
Nel pannello locale `?review&panel`, **Rivedi atterraggio** ripete il volo.
Il mondo e la sala informazioni usano di nuovo i colori precedenti al trattamento cartoon. [Verifica del volo](art/arrivo-basi-rosse-v07/README.md).
I fuochi ripartono dal primo avvicinamento alla casa in giostra e seguono il
viaggio fino al rientro. Sott'acqua vengono sospesi. `?review&view=coaster-fireworks`
apre l'inquadratura di prova.
Il video di caricamento con il logo precede il volo.

### Cesto e raccolta

`lollipop-basket`, radice `LollipopBasket`, è un contenuto residente della zona
`outdoor:asteroid`. Il GLB in metri usa scala `1 / WORLD_SCALE`. Cesto,
alveare e tazza occupano radure separate, rispettivamente a `(40, 0, -90)`,
`(70, 0, 80)` e `(-75, 0, -100)` metri mondo. Il jetpack resta presso
l'atterraggio. Le posizioni sono in `arrivalLayout.mjs`.

Il protagonista atterra con il leccalecca originale nella mano destra. Il cesto resta pieno. La tazza raccoglibile occupa la sinistra. Senza tazza, il braccio sinistro scende al fianco e si piega durante il movimento. Le braccia compiono un ciclo ogni due cicli delle gambe, con oscillazione ridotta sul lato del leccalecca.  Durante lo sprint il busto si inclina, la visuale si abbassa e le zampe anteriori toccano il terreno. Il busto resta intero e la testa è esclusa dalla visuale in prima persona. Le prese tornano visibili al rallentamento. Si corre con Maiusc, R1 o spingendo il joystick touch al bordo. In giostra gli oggetti vengono temporaneamente nascosti per appoggiare entrambe le zampe alla barra.

La geometria intrecciata è solo visiva; un cilindro stabile descrive l'ingombro
fisico. Il batching rimane all'interno della radice. Sorgente modificabile,
generatore, hash e render del GLB reimportato sono in `art/lollipop-basket-v01/`.
Le viste **Cesto · raccolta** e **Leccalecca · in mano** nel pannello `?review`
posizionano la camera, mantenendo lo stato dell’inventario. `world-diagnostics`
riporta stato del leccalecca e posizione del personaggio per il controllo browser.

## Scimmia all'arrivo

`arrival-scimmia` è una radice animata della zona di arrivo. Il GLB è
facoltativo e viene richiesto al clic su ATTERRA. Il percorso parte al termine
del volo e usa le posizioni e le sezioni dei montanti istanziati della giostra.
Segue 25 montanti del tratto continuo davanti all'atterraggio, alternando un
salto al sostegno successivo e uno laterale. Mantiene le pause casuali da
due a sette secondi. Prima dell'interruzione verso il lago inverte il giro,
ripassa per gli stessi pali e riparte dal primo. Gli archi si allargano dove serve spazio per il corpo e la coda,
con avvicinamento allineato allo spigolo di ogni palo.
Ogni presa tiene la mesh sopra metà altezza del montante. L'arco verticale
si riduce sui pali più corti per dare spazio alle traverse.

La mesh con scheletro è esclusa dal batching e dal mondo fisico. I bounds
coprono il percorso. Le pose sono aggiornate fino a 30 Hz solo in campo e
entro 65 m. Durante le pause sui pali testa, bacino e coda si muovono fino
a 12 Hz entro 12 m dalla camera. Più lontano la presa resta ferma.
Pagina nascosta, immersione e giro
sospendono la scimmia. Il pannello locale `?review&view=monkey` ha una camera
che inquadra il muso durante l'avvicinamento e segue tutto il percorso.
[Sorgente e prove](art/scimmia-npc-v03/README.md).

## Gatti sull’asteroide

La radice `AsteroidCatColony` ospita 24 gatti in nove radure. Un gatto
passeggia vicino all’atterraggio, altri tre vivono in radure distinte a
sud-ovest, sud-est e nord. Gli altri si distribuiscono tra alveare, giardino,
sponde, tempietto e retro della casa. Ogni individuo ha un mantello e una
corporatura propri. Percorre un anello breve, si ferma a leccarsi una zampa,
riparte e si accuccia. Le fasi sono sfalsate. La generazione dei percorsi
campiona il terreno e controlla pendenze, sponde e geometria fisica al bootstrap.
I gatti possono essere attraversati.
La dimensione di ciascun gatto è 1,44 volte quella iniziale, pari a un ulteriore
20% rispetto alla taglia precedente.

`?review&view=cats` inquadra la prima radura. Le altre sono nel pannello
`&panel`, insieme ai primi piani `cats-groom` e `cats-rest`.
[Modello e prove](art/cat-colony-v01/README.md).

## Pinguini sull'asteroide

La radice `AsteroidPenguinColony` copre sei radure. Quattro file di cinque
pinguini seguono il terreno per circa 29 secondi prima di allargarsi e
ricomporsi. Sei individui girano da soli, dieci osservano, battono le pinne
o provano a prendere il volo, ricadono e restano nella propria radura.
Le posizioni vengono validate contro sponde, pendenze e volumi fisici.
I pinguini si possono attraversare. Le viste locali sono
`?review&view=penguins`, `penguins-roam` e `penguins-hop`.
[Modello e conteggi](art/penguin-colony-v01/README.md).

Le attribuzioni sono nel pannello **CREDITS** della schermata iniziale.
Per aggiungerne una, inserire una voce nella lista `arrival-credits__list`
in `src/main.js`, con autore e licenza.

## Atmosfera dell'asteroide

Una foschia colorata scorre sopra il terreno, a partire dalle sorgenti
dei fumogeni. Sfuma al salire di quota e lascia libera l'area di arrivo.
Per confrontare il rilievo v05 da lontano e presso l'UFO si usano
`?review&view=terrain` e `?review&view=terrain-ufo`.
Nella vista vicina il terreno carica il microrilievo e i detriti dei settori
Blender che circondano il giocatore.

La radice `AsteroidAtmosphere` raccoglie fari e fumogeni in metri mondo.
I fari in quota sono sui sostegni più alti della giostra e puntano sempre verso
la casa. Le accensioni sono casuali con due fasci simultanei al massimo.
Quattro fari a terra, uno per lato della casa, la illuminano dal basso in
sequenza. Il primo parte dieci secondi dopo l'atterraggio e il turno cambia
ogni quattro secondi. I banchi di fumo colorato si allargano e derivano anche
sul retro e ai bordi, con una zona libera da emissione e deriva all'atterraggio.
L'erba 3D è temporaneamente disattivata.
`?review&view=atmosphere` e `?review&view=atmosphere-house`
mostrano due istanti della composizione.

## Ascensore

L'ascensore viene creato nella casa percorribile d'archivio, disponibile in
locale con `?review&mansion=v10`. Il richiamo compare entro tre metri dal punto di imbarco del piano corrente,
controllando separatamente la quota dei piedi. **Usa l’ascensore** è un pulsante
per mouse e touch; **E** e il clic sulla pulsantiera aprono la stessa scelta.
Menu, viaggio e altre interazioni bloccanti disattivano il richiamo. La cabina
ha 3,20 metri di altezza libera, con vetri, montanti e cancello della stessa altezza.
`?review&mansion=v10&view=elevator` apre un punto di prova percorribile davanti alla cabina;
la diagnostica riporta disponibilità, piano, viaggio e quota della cabina.

## Porta e videocitofono

`entry-intercom`, radice `EntryVideoIntercom`, è un contenuto residente di
`house:shell`, fissato allo stipite destro della porta, separato dalle ante.
La geometria è costruita da `videoIntercom.mjs`; ingombri e sequenza sono in
`intercomLayout.mjs`. Le misure del pannello sono in metri e la scala sotto
la casa è `1 / WORLD_SCALE`. La lente si trova 2,735 m sopra il pianerottolo.

La camera alla lente punta agli occhi del personaggio. Il display riflette
una copia del personaggio e dello scenario con un render 256², a massimo
12 Hz quando è inquadrato entro 4,5 m. Le UV del display ribaltano
orizzontalmente l'immagine. Il riflesso funziona anche con la casa chiusa.

Entro 3 m, dalla parte esterna e senza ostacoli, E/clic/tocco o il pulsante
**Suona il videocitofono** iniziano una chiamata di 0,7 secondi. La risposta
«La casa è chiusa per ora. Ripassa più avanti.» compare come testo silenzioso
accanto al ritratto fisso di un gatto arancione. Rimane visibile tre secondi
con i comandi già riattivati. Le due ante restano chiuse e sono solidi statici.
La casa percorribile d'archivio conserva la chiamata da due secondi e le
ante dinamiche.

La vista **Ingresso · videocitofono** in `?review` posiziona il personaggio sul
pianerottolo alla corretta altezza. La diagnostica riporta quota della lente,
posizione del giocatore, render eseguiti, fase della chiamata e angoli delle ante.
Le viste `house`, `house-entry`, `house-back` e `house-roof` mostrano la
variante esterna. [Dettagli e prove](art/mansion-exterior-v01/README.md).

## Giostra e laghetti collegati

`asteroid-coaster` è residente nella zona arrivo; la partenza è a destra
dell'atterraggio, `(9, 0.8, 207)` metri mondo. `coasterLayout.mjs` conserva il
percorso chiuso e i frame comuni a binari, carrelli e camera. Il giro dura 105 s:
Il tasto **E** vicino ai vagoni oppure un clic o tocco su un vagone entro 7 m
aprono la conferma di partenza. Il viaggio si conclude automaticamente sulla pedana
laterale; non si può scendere prima. Il corpo ritorna verticale alla discesa.
  Durante il viaggio la visuale non mostra indicazioni di percorso o
  avanzamento. La colonna sonora mantiene il suo stato di riproduzione.
Il posto centrale del primo carrello mantiene il punto di vista; altri tre carrelli
vuoti seguono i binari a distanza costante. Il rettilineo della pedana di 24 metri
allinea tutti i vagoni parcheggiati. Le zampe usano temporaneamente una posa
con palmi in basso sulla barra. Durante il giro gli oggetti in mano sono nascosti;
inventario e posa originale tornano alla discesa. Tasto destro/trascinamento touch
e frecce laterali ruotano la visuale di massimo 60° per lato. I sostegni sono esterni
al corridoio del personaggio, verificato sull'intero percorso.
Il tratto nello spazio è intenzionalmente sospeso.
Stelle e nebulose condividono una camera che segue solo l'orientamento del
visitatore: nessuna parallasse durante il viaggio. Le nebulose sono superfici
fisse sulla sfera celeste, non sprite rivolti alla camera; nelle curve e nelle
inclinazioni restano ancorate alle stelle. Verifiche in `test/spaceSky.test.mjs`.
`coasterQuality.mjs` limita gli asset progressivi al far nei passaggi vicini alla
casa e al lago, al medium negli altri tratti. Non cambia la geometria fisica della
casa. Durante il giro l'erba è spenta in quota e al massimo al 3% vicino al suolo,
solo nelle celle locali; dopo la discesa tornano dettaglio e densità normali.

`landing-mug` è una tazza minimale in una radura dell'asteroide. Riutilizza
`createLollipopEquipment` e `createLollipopPickup` con i nodi della mano destra:
all'inizio è assente dalla mano; E/clic/tocco/pulsante la raccolgono una sola volta.

`garden-pond-exit` usa lo stesso profilo organico del primo lago a `(-120, 80)`
metri mondo. Entrambi i fori sono sottratti alla superficie reale dell'asteroide.
`basinPortal.mjs` apre le sponde; il corridoio allagato ha pareti, pavimento,
soffitto e luci e si può attraversare anche nuotando. La camera subacquea
condivide geometrie dei due laghetti e della giostra, senza disegnare la roccia
esterna. Pavimenti e soffitto del corridoio fanno parte dei vincoli del nuoto.
I binari sono visivi; la piattaforma di partenza ha supporti fisici separati.
I quattro carrelli hanno una scocca rossa sagomata, abitacoli aperti, fari
a filo e sedili scuri. La pedana ha bordi luminosi e un pulsante di
partenza. Il [confronto dei carrelli](art/coaster-cart-red-v01/README.md)
mostra anche la vista dal sedile centrale e il passaggio sott’acqua.

`?review&view=coaster` apre direttamente la partenza. Le viste di spazio,
tunnel e secondo lago servono alla verifica; la diagnostica riporta progresso,
stato subacqueo e lunghezza con `&panel`. Test dedicati in `test/coaster.test.mjs`.

Lo squalo attraversa il corridoio sotto i binari e rallenta per nuotare in curva
per almeno dieci secondi a filo d'acqua in ciascun laghetto. Da fuori affiora
solo la dorsale. `?review&view=shark` segue l'intero giro e
`test/shark.test.mjs` verifica la durata e gli ingombri.

Nel mondo il pulsante `?` apre l'avviso rosso a schermo intero su scena visibile.
L'avviso si chiude dopo tre secondi. Un clic sul messaggio o Escape lo chiude prima.

## Comandi

Dopo il volo si può guardare intorno trascinando con il tasto destro del mouse,
con un dito nella parte destra dello schermo o con la levetta destra.
Dopo 3,5 secondi si sblocca il passo a 6 m/s. Dopo altri 3,5 secondi si può
correre a 13,68 m/s. Il suggerimento segue il dispositivo usato e il tempo
si ferma aprendo gli obiettivi. Il rientro dalla cabina e le viste di verifica
dirette permettono subito tutti i movimenti.

Nell'asteroide si corre a quattro zampe in prima persona. La visuale scende
progressivamente fino a circa 72 cm dal terreno e segue la direzione dello
sguardo. Le zampe anteriori entrano nel bordo inferiore a turno. Il leccalecca
scende insieme alla zampa e torna in mano quando l'orso si rialza.

Su touch la leva di movimento e il trascinamento restano disponibili. Il tasto
di azione compare quando c'è un'interazione contestuale. L'ascensore mantiene
il proprio pulsante vicino alla cabina.

Su desktop i gamepad riconosciuti dal browser con mappatura standard usano lo
stick sinistro per muoversi in modo proporzionale e il destro per guardare.
La rotazione con lo stick è progressiva, con accelerazione e frenata brevi.
R1 (RB su Xbox) è il solo tasto di corsa o boost. Gli altri pulsanti eseguono
Azione alla pressione, tranne quelli dedicati al jetpack: L1 (LB) lo accende
o spegne dopo la raccolta, R2 (RT) sale e L2 (LT) scende in volo e in acqua.
Nelle scelte della giostra e dell'ascensore, lo stick sinistro seleziona e
Azione conferma.

## Cabina contatti e sala separata

`contact-booth`, radice `ContactBooth`, è una struttura di `outdoor:garden`.
L'esterno è modellato in Blender e caricato da `contact-booth.glb` (6.684
triangoli, 428 kB); sorgente, generatore e hash sono in `art/contact-booth-v01/`.
Il layout usa la posizione `(-100, 0, 42.5)` in metri mondo, scala
`2 / WORLD_SCALE` sotto il giardino e fronte rivolto alla casa. La cabina
è ingrandita uniformemente al doppio: base 3,28 × 3,28 m e altezza 6,30 m.
Gli ingombri fisici e lo spazio libero seguono la stessa scala; i punti di
ingresso e ritorno mantengono la quota degli occhi del personaggio.
Gli ingombri fisici semplici rimangono separati dalle mesh visive. L'erba libera
la zona. `?review&view=booth` apre il punto di verifica davanti all'ingresso.

Entrare nella cabina mantiene attivi ambiente, camera e personaggio del mondo.
La porta parte chiusa sia nel sorgente Blender sia nel gioco. E/clic/tocco su
**Apri la porta della cabina** la aprono verso l'esterno; il suo ingombro segue
la cerniera tramite collisione dinamica. L'ingresso guidato attende che la porta
sia aperta. La zona conserva bounds comprensivi dell'intera apertura dell'anta.
Quando il visitatore esce, la porta si richiude automaticamente dopo che l'intera
capsula ha liberato la traiettoria dell'anta. Non si richiude subito dopo la
sola apertura dall'esterno; attende una visita effettiva all'interno.
Si può camminare liberamente attraverso la porta oppure usare E/clic/tocco sul
comando **Entra nella cabina** per posizionarsi davanti ai controlli. Non avviene
alcuna navigazione all'ingresso. I vetri dell'asset Blender hanno alpha 0,10 e
il runtime mantiene la trasparenza senza scrivere profondità o proiettare ombre
opache: dall'interno si vede realmente il mondo esterno.

`contactBoothControls.mjs` monta due veri pulsanti Three.js rossi su basi gialle
sulla parete interna posteriore, fuori dai batch statici. Sotto hanno soltanto
due piccole targhette nel mondo: **MESSAGGIO** e **SALA INFORMAZIONI**, senza
titoli o spiegazioni sovrapposti. Controlli HTML trasparenti seguono la proiezione
dei pulsanti per tastiera e touch; clic sulla mesh, E guardando il comando e
tocco attivano la medesima azione. Si attivano soltanto dall'interno, entro tre
metri e con linea di vista libera. Le targhette non alterano le collisioni.

**MESSAGGIO** apre una piccola bozza HTML senza lasciare il mondo. Il testo resta
in memoria, destinato in futuro a `mail@animalhouselab.art`; invio disattivato
su richiesta dell'utente. Nessun servizio esterno riceve il messaggio.

Solo **SALA INFORMAZIONI** lascia il mondo: salva posizione e inventario, scarica
il renderer, mostra la discesa (`?experience=contact&travel=down`) e apre
`?experience=chamber`, un ingresso
autonomo per il futuro minigioco. Carica soltanto Three.js, navigazione e stanza
vuota; neppure la geometria della cabina viene importata. La stanza 8 × 8 m ha
lo stesso `Player`, `setupInput`, velocità e indicazioni del mondo principale:
WASD/frecce, Shift per correre, tasto destro per guardare; su touch la stessa
leva a sinistra e trascinamento a destra. La stessa capsula fisica collide con
pavimento e pareti. Esc apre il menu standard. La sala non contiene ancora
arredi o elementi di gioco. Sono condivisi soltanto questi moduli leggeri,
senza importare modelli, corpo del personaggio o mondo esterno.

La sala conserva il suo menu e il pulsante **?** delle istruzioni. Si può
risalire con **E**, con Azione sul gamepad o con il pulsante a schermo.

**Risali nella cabina** ricarica il mondo e ripristina
posizione, orientamento, leccalecca, tazza e jetpack precedenti usando una voce
temporanea di sessione consumata al ritorno. Lo stato del viaggio non include
testi privati. Il ritorno al mondo ne richiede il caricamento; la sala separata
non mantiene il mondo attivo. Movimento ridotto abbrevia il viaggio. Il vecchio
URL `?experience=contact` rimanda alla cabina integrata. `?review&view=booth-controls`
apre la verifica dei pulsanti dalla vera camera di gioco.

Verifiche: `test/contactBooth.test.mjs`, script browser e riscontri in
`art/contact-booth-v01/runtime/`. I controlli di rete sulla discesa e sulla sala
devono continuare a escludere il bootstrap del mondo, GLB e video. Il controller,
gli input, le costanti di layout e le collisioni condivise sono ammessi.

## Inserire un nuovo contenuto

1. Aprire una voce nel diario: obiettivo, ID previsto, sorgente/licenza,
   costo iniziale e strategia di caricamento. Scegliere una zona esistente.
   Aggiungerne una al catalogo soltanto se ha una
   responsabilità distinta; usare un ID stabile, non il nome di una versione GLB.
2. Dare all'oggetto una radice con nome univoco. Definire posizione e dimensioni
   nel modulo di costruzione. Sotto `world`/`garden` una misura reale di un metro
   corrisponde a `1 / WORLD_SCALE`; distanze e margini del registro sono invece
   in metri mondo. Non duplicare coordinate già definite nei layout condivisi.
3. Registrare in `WORLD_CONTENT` ID, nome radice, zona, `kind` ed eventuale asset.
   Usare `structure` per superfici percorribili, elementi mobili necessari al
   gioco e contenuti la cui visibilità è già gestita da un sistema dedicato.
   Usare `decoration` solo quando spegnere l'intera radice è visivamente sicuro.
4. Prima dell'export eliminare helper, pavimenti da esposizione e luci di studio;
   condividere geometrie, materiali e texture delle parti ripetute. Conservare
   attribuzioni/licenze, sorgente modificabile e script di esportazione in `art/`.
   Per un modello costoso, conservare il sorgente e generare varianti medium/far
   con materiali, UV, origine e trasformazioni coerenti. Aggiungere gli URL e i
   metadati all'asset catalog. Come prima misura, puntare a medium sotto il 30%
   e far sotto il 12% dei triangoli originali, verificando il risultato alla
   dimensione reale sullo schermo. Questi rapporti non sono un budget FPS.
5. Creare un gruppo visivo separato dagli ingombri di collisione. Le collisioni
   necessarie al gioco devono essere pronte all'avvio e restare valide per tutti
   i livelli. Attendere `visual.ready` nel caricamento richiesto; registrare il
   controller in `garden.userData.visualLods` per l'aggiornamento centrale.
6. Conservare il confine prima di qualsiasi ottimizzazione del genitore. Prima
   catturare collisioni e riferimenti alle interazioni, poi raggruppare le mesh
   statiche **dentro** il contenuto. Non fondere tier, oggetti mobili o oggetti
   appartenenti a stanze diverse. Il campo da calcio mostra questo ordine.
7. Chiamare `worldZones.refreshBounds(root)` dopo spostamenti o aggiunte che
   cambiano l'ingombro. Per istanze con densità variabile conservare i bounds
   della popolazione completa prima di ridurne `count`; includere il movimento
   massimo delle animazioni e le varianti geometriche. Per asset con tier diversi
   impostare `root.userData.worldLocalBounds` con un `Box3` completo nello spazio
   locale della radice. Il registro lo copia con `localBounds` e applica la
   trasformazione mondo anche durante `refreshBounds`: l'evizione del dettaglio
   non può così restringere l'ingombro registrato.
8. Se ci sono animazioni, video, luci, render target o richieste aggiuntive,
   definire frequenza, distanza/frustum di attivazione, sospensione a pagina
   nascosta e modalità economica. Non legare la quantità di lavoro al refresh
   del monitor. Dichiarare chi aggiorna e chi libera risorse, listener e timer.
9. Eseguire test pertinenti, verifica in gioco e confronto del costo totale
   prima/dopo secondo [PERFORMANCE.md](PERFORMANCE.md). Per una rimozione
   verificare anche import, URL, cataloghi, test e output dedicati rimasti.
10. Chiudere la voce nel diario con esito, costi, evidenze e prove mancanti;
    aggiornare registro asset e stato del progetto. Aggiornare questa guida
    se cambia il contratto. Conservare script, SHA-256, conteggi e immagini
    di confronto nella cartella `art/` dell'asset.

Esempio di voce, dopo aver costruito una radice chiamata `GardenKiosk`:

```js
{ id: 'garden-kiosk', root: 'GardenKiosk', zone: Z.GARDEN,
  kind: 'decoration', asset: 'kiosk' }
```

Per contenuti registrati fuori dal bootstrap, il registro espone anche:

```js
worldZones.register('outdoor:garden', root, {
  contentId: 'garden-kiosk', decorative: true, margin: 3,
});
// Al momento della rimozione, chi possiede il contenuto ne libera le risorse:
worldZones.unregister(root);
visual.dispose();
root.removeFromParent();
```

`unregister` ripristina i metadati e la visibilità; non distrugge risorse o
collisioni. L'aggiunta/rimozione a caldo di collider e il ciclo completo dei
minigiochi sono le priorità successive, non funzioni già fornite dal registro.
Non collegare nuovi controlli o timer globali al gestore dei livelli visivi.

## Verifica prima di integrare

Eseguire dalla radice del repository:

```powershell
node --test casa3d/test/worldAssets.test.mjs casa3d/test/worldZones.test.mjs casa3d/test/visualLod.test.mjs casa3d/test/optimization.test.mjs casa3d/test/lynxTemple.test.mjs casa3d/test/lollipopPickup.test.mjs casa3d/test/lollipopBasket.test.mjs
```

I test coprono i GLB reali, conservazione di coordinate/materiali, bounds, confini
dei raggruppamenti, fallback, caricamenti tardivi, isteresi e rilascio condiviso.
Aggiungere i test della famiglia modificata:

| Modifica | Test in `casa3d/test/` |
| --- | --- |
| Geometria e raggruppamenti | `optimization.test.mjs`, `geometryCleanup.test.mjs` |
| Effetti fontana | `chocolateAnimation.test.mjs` |
| Acqua e nuoto | `pondQuality.test.mjs`, `pondWater.test.mjs`, `pondSwimming.test.mjs` |
| Giostra e cielo | `coasterQuality.test.mjs`, `coaster.test.mjs`, `spaceSky.test.mjs` |
| Cabina e sala autonoma | `contactBooth.test.mjs`, `chamberPlayer.test.mjs` |
| Citofono e ascensore | `intercom.test.mjs`, `elevator.test.mjs` |

La suite completa resta `node --test casa3d/test/*.test.mjs`; l'esito e la
baseline corrente sono in
[PROJECT_STATE.md](docs/PROJECT_STATE.md#test-e-debito-tecnico).
Non nasconderli e non confondere risultati storici con una nuova esecuzione.

Nei test che simulano il personaggio, le posizioni degli occhi e la capsula
devono usare le stesse dimensioni di `Player`. Quando si chiama direttamente
`CollisionWorld.move`, passare `eyeHeight: EYE_HEIGHT`, raggio e margine testa
del personaggio. Il default generico del solver è ancora 1,65 m: non mescolarlo
con posizioni calcolate per la visuale attuale a 2 m. I test specifici del
solver possono invece scegliere dimensioni proprie esplicite o predefinite.

Nel server sorgenti aprire `/index.template.html?review`. Attendere ATTERRA e
verificare che i tre modelli siano ancora far; provare le viste di fontana,
alveare e tempietto vicino/media distanza/lontano/fuori campo, attendere lo
scaricamento e tornare vicino.
Verificare poi atterraggio con mano vuota, rifiuto della raccolta da lontano,
raccolta vicino al cesto con E/clic/pulsante, mano equipaggiata e tazza invariata.
Ricaricare e ripetere a viewport stretta; sul dispositivo touch verificare anche
tocco sul modello, trascinamento per guardare e uso simultaneo della leva.
Il pannello mostra livelli e contenuti visibili; `data-state` dell'elemento
`world-diagnostics` riporta anche richieste, errori, memoria e triangoli fisici.
Controllare passaggi, finestre, ascensore e vista subacquea. Ripetere con viewport
stretta; questo controlla la proiezione, non simula le prestazioni di un telefono.

Per valutare FPS o tempo GPU serve una misura separata sui dispositivi target.
Conteggi di triangoli, file scaricati e test funzionali non sostituiscono quella misura.
