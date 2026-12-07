# Stato del progetto e passaggio di consegne

Aggiornato il **7 dicembre 2026**, dopo l'arrivo dell'uomo orso accanto alla capra.

Per lavorare: [indice](../README.md), [prestazioni](../PERFORMANCE.md),
[inserimento contenuti](../WORLD_CONTENT.md), [registro asset](ASSET_REGISTER.md),
[diario](DIARIO_DI_BORDO.md). I percorsi in codice sono relativi a `casa3d/`.

## Soluzione raggiunta

La [casa Lince](../art/mansion-exterior-v01/README.md#prova-lince-in-blender)
è l'esterno predefinito nei sorgenti del gioco.

Il mondo principale è l'asteroide con `mansion-exterior-v01`, paesaggio, casa
chiusa, giostra, due laghetti collegati, tempietto, palco e oggetti all'arrivo.
Il prototipo greybox, il suo modello, i sorgenti, i test e i pacchetti dedicati
sono rimossi. I vecchi URL `?scene=greybox` aprono il mondo principale;
le versioni eliminate restano recuperabili nella cronologia Git.

| Area | Stato corrente e riferimento |
| --- | --- |
| Organizzazione | 10 zone e 37 collocazioni a catalogo, di cui sei riservate alla casa percorribile d'archivio. `src/world/catalog.mjs` e `content.mjs`. |
| Arrivo | Monolite e jetpack presso il vialetto, stazione della giostra a destra. Cesto, alveare, tazza e cabina occupano radure separate. Il logo e ATTERRA avviano il [volo nel fumo colorato](../art/arrivo-basi-rosse-v07/README.md) con cinque getti dritti a ventaglio, basi rosse e braci fino alla dissolvenza del fumo e 32 scoppi di particelle con scia. La musica parte da 03.112. Le raffiche della giostra accompagnano il giro fuori dai tunnel subacquei. |
| Colore | I materiali del mondo, del percorso subacqueo e delle esperienze autonome condividono una curva tonale illustrata. Il cielo ha pennellate malva e turchesi, la casa riceve luce calda e conserva i vetri trasparenti. |
| Atmosfera esterna | Dopo l'atterraggio si attivano il fumo, i fari in quota con cadenza casuale e la sequenza dei quattro fari a terra. Tutti i fasci puntano sulla casa. L'area di atterraggio resta libera dal fumo. In volo la casa è in penombra. `?review&view=atmosphere`, `?review&view=atmosphere-house` e `?review&view=atmosphere-back`. |
| Casa | Casa Lince con persiane, orecchie intarsiate, aggetto in laterizio, veranda provenzale, tettoie in mattoni blu e cupola più alta con feritoia aperta. I passaggi laterali sono chiusi. Il videocitofono riflette il personaggio e, dopo 0,7 s dalla chiamata, mostra la risposta scritta con il ritratto del gatto. Cantina, ascensore e luci interne disponibili in locale con `?review&mansion=v10`. [Sorgente e prove](../art/mansion-exterior-v01/README.md). |
| Terreno | [Base v05](../art/asteroid-v05/README.md) con bordo e aperture preservati. Nelle radure, [conche e dossi raccordati](../art/asteroid-sculpt-v01/README.md) condividono la griglia di quote con la camminata. La [regolite ocra](../art/asteroid-regolith-v01/README.md) e i [settori di pietrisco v06](../art/asteroid-v06/README.md) si caricano vicino al suolo. `?review&view=terrain`, `terrain-ufo` e `terrain-regolith`. |
| Protagonista e goat | L'orso misura 1,80 m. Nella falcata in piedi, a sguardo orizzontale, la zampa sinistra libera oscilla nella metà inferiore dello schermo. Gli occhi della capra sono a circa 1,71 m dal suolo. Il goat animato si trova 1,35 m a destra del monolite. Durante la corsa a quattro zampe gli occhi scendono a circa 72 cm e le zampe anteriori entrano a turno nel campo visivo. Sul terreno la camminata è a 6 m/s e la corsa raggiunge 13,68 m/s. Il leccalecca nella destra si ritira mentre la zampa si abbassa e ricompare quando l'orso si rialza. Vista locale `?review&view=goat`. Accanto alla capra, 0,75 m più in là rispetto al monolite e 1 m indietro, fuori dal vialetto di pietre, c'è l'[uomo orso](../art/bear-man-v01/README.md) (`arrival-bear-man`, circa 1,67 m), collocato da `BEAR_MAN_PLACEMENT` in `src/rooms/arrivalLayout.mjs`. Vista locale `?review&view=bear`. |
| NPC all'arrivo | La [scimmia v03](../art/scimmia-npc-v03/README.md) porta la maschera illustrata, gli occhi ambra e il ghigno dorato del riferimento. Cammina sulle nocche, raccoglie le gambe in volo e si guarda intorno durante le soste. Parte alle spalle a sinistra e percorre 25 montanti della giostra in entrambe le direzioni. Vista locale `?review&view=monkey`. |
| Gatti sull'asteroide | 24 gatti in nove radure, di cui uno presso l'atterraggio. Taglia aumentata di un ulteriore 20%, corporature e livree individuali, camminata, lavaggio di una zampa e riposo. Il modello condiviso si carica in prossimità. Viste locali `?review&view=cats`, `cats-groom` e `cats-rest`. [Sorgente e prove](../art/cat-colony-v01/README.md). |
| Pinguini sull'asteroide | 36 posti in sei radure, con file che si allargano e si ricompongono, solitari in giro e pose da fermi con battito delle pinne e tentativo di volo. Viste locali `?review&view=penguins`, `penguins-roam` e `penguins-hop`. [Sorgente e budget](../art/penguin-colony-v01/README.md). |
| NPC nei laghetti | Lo squalo gira in circa 112 s. Passa sotto i binari e nuota in curva per oltre 10 s con la dorsale a filo d'acqua in ciascun laghetto. Viste locali `?review&view=shark`, `?review&view=shark-tunnel` e `?review&view=shark-surface`. |
| Banco nei laghetti | 36 pesci in 83,77 s, con movimenti sui tre assi. Corsie opposte a fianco del carrello e due curve nei laghetti. Uno spazio di nuoto distinto dallo squalo. Viste locali `?review&view=fish`, `fish-outbound`, `fish-return`, `fish-pond-near` e `fish-pond-far`. [Prove e conteggi](../art/banco-acquario-v01/README.md). |
| Dettaglio progressivo | Fontana, alveare e tempietto partono far e richiedono medium/near secondo dimensione proiettata; fallback, isteresi, coda limitata e rilascio degli opzionali. |
| Radure posteriori | Il tempietto della lince è a scala ×5, con una rampa d'accesso, e la fontana di cioccolata occupa una radura separata. `?review&view=temple` e `?review&view=fountain`. |
| Visibilità | Il registro nasconde solo decorazioni dichiarate sicure; bounds conservativi e fisica indipendente. Casa e superfici percorribili restano residenti. |
| Carrelli | Quattro [carrelli rossi](../art/coaster-cart-red-v01/README.md) a scocca affusolata e abitacolo aperto. Imbarco dal vagone o con E e ritorno automatico alla pedana. |
| Effetti | Fontana e acqua hanno limiti locali. Erba 3D temporaneamente disattivata. Giostra con profilo ridotto e scene dedicate sott'acqua. Le regole precise sono in `PERFORMANCE.md`. |
| Interazioni | Input e capsule condivisi; pickup, porte, ascensore, citofono e cabina mantengono controller propri. Le funzioni sono descritte in `WORLD_CONTENT.md`. |
| Sala informazioni | Il pulsante nella cabina lascia il mondo per discesa/sala autonoma. La sala riusa moduli leggeri senza caricare asset del mondo. Messaggio ancora bozza locale con invio disattivato. |
| Interfaccia del mondo | ATTERRA e CREDITS sono bianchi su fondo trasparente. CREDITS apre le attribuzioni. Dopo il volo si abilitano in sequenza visuale, camminata e corsa. Il menu ! mostra i tre obiettivi e segna il primo con una riga al centro della parola. Nel gioco il pulsante `?` apre per tre secondi un avviso rosso a schermo intero. |
| Comandi | Su touch, azioni contestuali. Su desktop, gamepad con mappatura standard, movimento analogico, visuale progressiva e comandi dedicati al jetpack. Vedi `WORLD_CONTENT.md`. |
| Diagnostica | `?review` locale apre viste ripetibili, con pannello esplicito tramite `&panel` per FPS/render CPU, draw/triangoli, richieste LOD, risorse e collisioni. |

## Cosa non è ancora risolto

- **Nessun occultamento per stanza/portali.** Durante la chiusura si usa un
  export dedicato. I solai strutturali e gli elementi leggibili da veranda,
  voliera e cupola sono mantenuti. La riapertura richiederà riprendere il
  modello completo e conciliare i lavori sugli interni e sull'esterno.
- **Nessuno streaming integrale del mondo.** Casa, terreno, asset residenti e
  collisioni si caricano all'avvio; oggi si scarica il dettaglio opzionale dei
  tre modelli progressivi. Le richieste di rete già partite non vengono abortite.
- **Lifecycle completo dei minigiochi da progettare.** Il registro non gestisce
  da solo aggiunta/rimozione a caldo di collider, input, timer e risorse.
  `unregister` ripristina metadati/visibilità, non esegue queste operazioni.
- **Visibilità dell'acqua profonda da allineare.** `deepPond.mjs` omette la
  superficie oltre 24 m nella propria scena subacquea; il mondo attuale usa la
  scena combinata di `asteroidCoaster.mjs`, che ne sincronizza la geometria
  ma non quel flag di visibilità. Non considerare già applicato quel risparmio
  nella scena combinata. La discrepanza è emersa dall'audit dei sorgenti;
  impatto visivo/prestazionale e correzione restano da verificare.
- **Budget su dispositivi target da fissare.** Mancano una matrice concordata
  desktop/mobile e misure aggiornate comparabili di frame time/GPU/memoria.
  Le misure UHD 630 di settembre e quelle della giostra sono storiche.
- **Giostra: confronto finale prestazionale ancora da registrare.** I rapporti
  attestano le riduzioni introdotte; il prima locale di circa 20,5 FPS al 3%
  non attesta il risultato finale né prestazioni online.
- **Tempietto e cesto: QA finale browser ancora aperta nei rapporti.** I
  [rapporti tempietto](../art/lynx-temple-v01/final-report.json) e
  [cesto](../art/lollipop-basket-v01/final-report.json) indicano prove automatiche
  e build riuscite ma verifica finale combinata pending. Le immagini parziali
  non chiudono quel lavoro; il touch reale del cesto resta da provare.
- **Build:** permane l'avviso Vite sul chunk condiviso oltre 500 kB. Non è un
  errore di compilazione e non prova da solo un problema di FPS.

## Test e debito tecnico

Il 7 dicembre la suite completa supera 302 test, inclusi i sette nuovi di `test/bearMan.test.mjs` sulla collocazione, sulla distanza da capra, monolite e vialetto, sul manifest, sugli ingombri, sul collider e sul caricamento di riserva dell'uomo orso.

Il 6 dicembre la suite completa supera 295 test, inclusi lo sblocco progressivo dei comandi con movimento e corsa tenuti premuti, il limite in altezza della zampa sinistra nella falcata in piedi, la proiezione delle zampe su schermi orizzontali e verticali e il controllo del busto durante la transizione con lo sguardo fino a 85° verso il basso.

Il 5 dicembre la suite completa supera 293 test. In `?review&view=goat`
sono stati verificati la visuale da dietro durante la corsa e il ritorno alla
prima persona con il leccalecca. Fin dall'atterraggio sono disponibili gli
obiettivi. Durante il gioco sono attivi il puntino e i suggerimenti per
camminare e correre.

Il 2 dicembre 2026 `node --test --test-reporter dot casa3d/test/*.test.mjs`
supera **276 test** con il GLB della Casa Lince. Resta la prova visiva locale.

Il 1 dicembre 2026 `node --test casa3d/test/*.test.mjs` supera **276 test**.
I controlli coprono percorsi, colori ai vertici, salto e budget dei pinguini,
taglia dei gatti, appoggio sulla scala Blender e collisioni delle ante. La
prova di gioco nel browser è a cura dell'utente.

La variante con casa chiusa supera **273 test** con
`node --test casa3d/test/*.test.mjs`. I casi nuovi coprono la risposta breve e
il collider delle ante fisse anche se un controller ne richiede l'apertura.

Il 20 novembre 2026 la suite conta **271 test superati**. Per l'arrivo
sono coperti il moto del volume a camera ferma, il cambio di prospettiva,
i tre livelli di dettaglio e il rilascio a fine fase o durante un'interruzione.
Le [prove della build locale](../art/arrivo-vortice-v02/README.md) comprendono
due voli consecutivi in orizzontale e verticale e un volo con movimento ridotto.

Il 19 novembre 2026 la suite conta **271 test superati**. Per l'arrivo
illustrato sono coperti anche la decodifica tardiva dopo un'interruzione e
il percorso di riserva su tre livelli di dettaglio.
Le [prove nel browser](../art/arrivo-illustrato-v01/README.md) comprendono
due voli consecutivi, inquadratura verticale e movimento ridotto.

Il 17 novembre 2026 la suite rieseguita dopo il materiale della regolite dà
**269 test, tutti superati**. I quattro nuovi test coprono quote, pendenze,
zone protette, camminata e accordo con la mesh visibile.
La build locale è riuscita con il consueto avviso Vite sul chunk maggiore.

Esecuzione del 12 novembre 2026 dalla radice:

```powershell
node --test casa3d/test/*.test.mjs
```

**Esito del 12 novembre: 253 test, 253 superati, zero fallimenti**, nessuno saltato
o cancellato. Il 20 ottobre erano 237. Il [pacchetto di allineamento](../art/player-test-alignment-2026-10-20/README.md)
conserva log, diagnosi e confronto degli hash dei sorgenti runtime.
Tre test dell'NPC coprono l'ordine dei 25 montanti, le prese, la coda animata
e gli ingombri durante i salti.

I quattro fallimenti rimasti dopo il ritiro greybox sono risolti nelle fixture:

| Test | Causa e correzione |
| --- | --- |
| `test/arrival.test.mjs` | Spawn e quota attesa erano ancora a 1,65 m. Ora usano `EYE_HEIGHT`, mantenendo avanzamento e caduta oltre il bordo. |
| `test/scale.test.mjs` | L'asserzione finale pretendeva 1,65 m. Ora verifica i 2 m attuali, conserva supporto/quote dei piani e usa il v10 attivo. |
| `test/collision.test.mjs` | Posizioni calcolate per occhi a 2 m ma capsula del solver a 1,65 m: scarto di 35 cm. Ora passa le dimensioni del vero `Player` e verifica sia v09 sia v10, con gli stessi controlli di muri, pavimenti e porta. |
| `test/towerFloors.test.mjs` | Stessa incoerenza della capsula: la breve discesa terminava 15 cm sopra il fondo. Ora usa le dimensioni attuali e verifica sia appoggio sia quota finale, oltre a fori e palo. |

Visuale, personaggio, fisica del runtime e default generici del solver sono
invariati. Le tolleranze non sono state allargate. Il test aggiuntivo sul v10
porta il totale da 236 a 237. Quando si simula il personaggio con chiamate
dirette al solver, passare esplicitamente le sue dimensioni: il default
generico `eyeHeight = 1.65` non rappresenta il personaggio corrente.

Per confronto storico: prima del ritiro greybox **240/232/8**
(totali/superati/falliti), subito dopo **236/232/4**. Il
[pacchetto di ritiro](../art/handoff-2026-10-20/README.md) conserva quella fase;
non è più l'esito corrente. Sono stati eliminati solo i test del prototipo,
mentre i quattro test del mondo principale sono stati corretti e mantenuti.

Build locale rigenerata con `deploy.ps1` senza `-Push`; nessuna pubblicazione
eseguita da questo intervento. La rimozione del prototipo richiede nuova build:
non basta cancellarne il ramo nei sorgenti e lasciare l'HTML pubblicabile vecchio.
L'allineamento successivo modifica soltanto test e documentazione, quindi
non richiede una nuova build o una variazione della visuale.

## Prima del refactoring e delle prossime attrazioni

1. Ripartire da una revisione identificabile, registrare lo stato locale e
   completare le prove aperte sopra e rieseguire la suite dalla baseline verde.
2. Concordare dispositivi/viewport e budget di frame time, memoria e caricamento;
   acquisire il prima con il protocollo di [PERFORMANCE.md](../PERFORMANCE.md).
3. Mappare dipendenze e proprietà: bootstrap, fisica, cataloghi, rendering,
   interazioni e risorse. Preservare il contratto condiviso invece di copiare
   il ciclo principale per ogni attrazione.
4. Procedere per interventi circoscritti, confrontabili e reversibili;
   verificare avvio, LOD, attraversamenti, pickup/porte, immersione e ritorno
   dalle esperienze autonome dopo ogni cambiamento rilevante.
5. Prima di contenuti caricati/rimossi a caldo, definire esplicitamente chi
   monta/smonta collider, input e risorse. Una zona catalogata non è già uno
   streaming manager per minigiochi.
6. Registrare per ogni passo decisione, risultato e prossimo lavoro nel diario.
   Aggiornare questa fotografia quando cambia la soluzione effettiva.

Questa è una sequenza di preparazione; il refactoring non è stato eseguito
durante il riordino documentale.
