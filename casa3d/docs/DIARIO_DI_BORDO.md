# Diario di bordo Casa3D

Registro delle decisioni che cambiano contenuti, comportamento, caricamento o
costo del gioco. Le regole correnti restano in [PERFORMANCE.md](../PERFORMANCE.md)
e [WORLD_CONTENT.md](../WORLD_CONTENT.md); l'inventario in
[ASSET_REGISTER.md](ASSET_REGISTER.md), i lavori aperti in
[PROJECT_STATE.md](PROJECT_STATE.md).

## Come mantenerlo

- Aprire una voce per ogni asset aggiunto, sostituito o rimosso, attrazione,
  modifica di rendering/caricamento e refactoring. Chiudere la voce nello stesso
  intervento, anche quando alcune prove restano da fare.
- Usare data ISO e ID stabile; nuove voci sopra le precedenti. Indicare autore
  o AI/collaboratore quando noto, revisione di partenza e risultato finale.
- Separare **implementato**, **verificato** e **da verificare**. Un test passato,
  un render Blender e una misura GPU attestano cose diverse.
- Compilare i campi pertinenti; scrivere «non misurato» o «non applicabile»
  invece di inventare numeri. Collegare evidenze riproducibili in `art/`.
- Aggiornare registro/stato/guide se cambiano. Non riscrivere risultati storici
  come nuove misure: aggiungere una voce che li supera e rimandare ad essa.

## 2026-12-07 · Uomo orso accanto alla capra (`arrival-bear-man`)

**Implementato.** Nuovo ospite [bear-man v01](../art/bear-man-v01/README.md), fork del generatore della capra. È più basso e grasso, con maglietta nera, pantaloncini da basket rossi a banda bianca, calzettoni e scarpe bianche e una testa d'orso minacciosa con ringhio e canini. Il contenuto ha ID `arrival-bear-man` e radice `ArrivalBearMan`, nella zona `outdoor:arrival`, con asset `bear-man`. La collocazione fissa è `BEAR_MAN_PLACEMENT` in `src/rooms/arrivalLayout.mjs`, espressa in metri rispetto alla capra (`bearSideMetres = .75`, `bearForwardMetres = -1`). Non serve alcun parametro nell'URL. La prima prova a 1,1 m di lato finiva sul vialetto di pietre ed è stata arretrata. Caricamento, culling, animazione e collider della capra sono passati in `src/rooms/idleGuest.mjs`, condiviso dai due ospiti. Le esportazioni di `goatHeadMan.mjs` restano invariate.

**Costo.** Un GLB opzionale da 625.868 byte, con 11.060 triangoli, una mesh, un materiale, una texture JPEG 1024 e 22 ossa. Si carica entro 90 m dopo l'atterraggio e si anima in vista entro 40 m, al massimo a 30 Hz. Si aggiungono un collider a scatola residente e una voce nel catalogo. Draw call e tempi GPU in gioco non sono misurati.

**Verificato.** `node --test casa3d/test/*.test.mjs` supera 302 test, prima erano 295, tutti superati. Build Vite con `--base=/casa3d/`: i passaggi di `deploy.ps1` sono stati eseguiti a mano perché PowerShell non è installato. In `casa3d/assets/` sono stati copiati solo i file nuovi, poi `index.html`. Nella build locale servita in preview, aprendo `/casa3d/` senza parametri e premendo ATTERRA, entrambi i modelli si caricano e l'orso appare accanto alla capra, fuori dalle pietre ([fotogramma](../art/bear-man-v01/dopo/arrivo.jpg)). Provata anche `?review&view=bear`.

**Da verificare.** Resa e costo su dispositivo reale, prova touch, pubblicazione su main.

## 2026-12-06 · Primo movimento e comandi progressivi

**Implementato.** Logo e ATTERRA avviano la discesa. ATTERRA e CREDITS sono bianchi su sfondo trasparente. Il menu ! usa tre righe senza caselle, con atterra in grigio chiaro e barrato. Gli obiettivi e le indicazioni usano il carattere di sistema.

All'arrivo si può ruotare la visuale. Il passo si sblocca dopo 3,5 secondi e la corsa dopo altri 3,5. Il suggerimento si adatta a mouse, touch o gamepad. Sul terreno si cammina a 6 m/s invece di 7,6 e si corre a 13,68 m/s. La discesa raccorda la quota di arrivo con l'appoggio fisico sul vialetto.

**Costo.** Nel primo rendering già previsto dietro il video si preparano la presa e le zampe aperte. Le rotazioni di riposo sono allocate alla creazione. Una posa di prova viene applicata e ripristinata prima dello sblocco di ciascuna andatura. Una verifica di collisione per atterraggio. Nessuna nuova risorsa esterna.

**Verificato.** Build locale con deploy.ps1 e 295 test superati. Controllato in ?review il clic sul logo da desktop e il tocco su ATTERRA in emulazione mobile, con apertura dei crediti, obiettivi, suggerimenti e comparsa della leva alla seconda fase. Verificato il blocco degli spostamenti con rotazione libera e lo sblocco con i tasti già premuti. Al termine del caricamento WebGL aveva ricevuto tutti e sei i buffer delle posizioni delle zampe aperte.

**Da verificare.** Tempi GPU e fluidità percepita sul computer di gioco, telefono fisico e gamepad.

## 2026-12-06 · Zampa sinistra nella falcata in piedi

**Implementato.** La spalla sinistra libera si solleva meno e il gomito segue con un leggero ritardo. Il ciclo delle braccia dura ancora due cicli delle gambe. La modifica interessa le rotazioni di due ossa del modello esistente.

**Verificato.** Build locale e 294 test superati. Il test di proiezione controlla la zampa aperta a sguardo orizzontale in 16:9 e a 360 × 800. Nella build giocabile, su 60 fotogrammi di falcata presso la capra, la punta più alta campionata raggiunge il 58% dell'altezza partendo dall'alto.

**Da verificare.** Resa su telefono fisico.

## 2026-12-06 · Corsa a quattro zampe in prima persona

**Implementato.** Nella copia locale basata su `0f17598` gli occhi passano da 1,63 m a 0,72 m, sulla verticale della capsula. Le spalle si abbassano prima che lo sguardo raggiunga la quota finale. Le zampe anteriori avanzano a turno nel bordo basso dell'inquadratura. La testa è esclusa dalla visuale del giocatore lungo tutta la transizione. Il videocitofono usa ancora il ritratto con la testa completa.

**Costo.** Riusati il modello e le 16 pose precalcolate. Eliminati il raggio di collisione per la camera esterna e la copia dei materiali per la dissolvenza della testa.

**Verificato.** Build con `deploy.ps1` e 293 test superati. Sul rig sono state controllate la proiezione delle zampe a 16:9 e 360 × 800 e la distanza del busto dal piano di taglio durante la transizione. Nella build locale, partendo da `?review&view=goat`, provati l'ingresso in corsa da tastiera, lo sguardo orizzontale, lo sguardo a 85° verso il terreno e il ritorno alla posa con il leccalecca.

**Da verificare.** Sensazione dei comandi su gamepad e telefono fisico. Tempi GPU non misurati.

## 2026-12-05 · Visuale in terza persona durante la corsa

L'orso passa alla corsa a quattro zampe in 1,7 s e torna alla posa ferma in
1,5 s dopo uno sprint completo. Camera, posa e velocità seguono la stessa
progressione. La corsa raggiunge 13,68 m/s, il 20% in più. Il leccalecca e
l'eventuale tazza si ritirano insieme alle zampe. I suggerimenti di movimento
sono in tondo.

La camera arretra di 2,45 m, si alza e si sposta un po' di lato. Una ricerca
nel mondo delle collisioni accorcia l'inquadratura davanti ai muri. La testa
compare gradualmente quando la camera si è allontanata. Il rendering usa lo
stesso modello e un solo passaggio principale. I tempi GPU restano da misurare.

Build locale completata e 293 test superati, inclusi velocità, inquadratura
delle zampe in orizzontale e verticale, distanza della camera dagli ostacoli
e ripristino degli oggetti impugnati. In `?review&view=goat` sono stati
verificati la corsa da dietro e il ritorno alla prima persona con il
leccalecca. Da provare su dispositivo touch fisico.

## 2026-12-05 · Corpo completo in corsa

Ripristinata la geometria integrale del busto. La testa torna visibile quando il collo si abbassa e la camera arretra di 15 cm durante la transizione. In posa di sprint verificata la proiezione di vertici di testa e busto nella metà inferiore dello schermo a 16:9. Build locale e 289 test superati. Resta la prova visiva in movimento.

## 2026-12-05 · Ritmo delle braccia e vista in corsa

Le braccia completano un ciclo ogni due cicli delle gambe. Durante la corsa la geometria del busto viene esclusa dalla vista mantenendo gli arti animati. Le due icone compaiono insieme all’atterraggio. Checklist e suggerimenti hanno sfondo trasparente, il puntino sfuma quando il movimento è disponibile.

Build locale completata e 289 test superati. Resta la prova visiva della transizione in corsa.

## 2026-12-05 · Corsa a quattro zampe e obiettivi

La corsa abbassa busto e visuale. Le zampe anteriori completano un ciclo ogni quattro delle posteriori. Le pose sono precalcolate sullo scheletro. Il lecca lecca torna in mano dopo la corsa.

Il puntino centrale e due brevi suggerimenti accompagnano il movimento. A sipario aperto il menu mostra tre obiettivi con il primo completato.

Verificati build locale, 289 test e apertura del menu nel browser. Restano da valutare la fluidità percepita e i comandi su dispositivi fisici touch e gamepad.

## 2026-12-05 · Artigli e cadenza della corsa

Riprese le ampiezze di spalla e gomito del progetto sulla scrivania. Il braccio libero si piega in movimento, la destra accompagna il leccalecca con ampiezza ridotta. Un ciclo delle braccia ogni due delle gambe. Artigli aperti ricurvi con punta avorio e base scura, artigli della presa allungati e sfumati. Geometria preparata al caricamento. Build locale e 288 test superati, inclusa la cadenza sul rig. Provato il movimento nella vista della capra. Tempi GPU non misurati.

## 2026-12-05 · Leccalecca nella destra e braccio sinistro al fianco

La destra impugna il leccalecca dall’atterraggio. La tazza raccolta passa nella sinistra. Le zampe aperte riusano il materiale del pelo delle braccia. La posa al fianco viene calcolata una volta su tre ossa, senza aggiornare tutta la gerarchia per ogni passo. Verificati presa e logo nella vista frontale, materiale condiviso e movimento del polso sul modello. Build locale e 289 test superati. Tempi dei fotogrammi durante il percorso da misurare.

## 2026-12-05 · Confronto frontale con la capra e gomiti dell’orso

L’orso misura 1,80 m. La capra misura circa 1,92 m fino alle corna, con gli occhi a 1,71 m dal terreno. La posa delle braccia conserva la rotazione longitudinale del rig. Eliminati i 64 ciuffi conici per zampa e ridotta l’oscillazione delle mani libere. Build locale riuscita, 288 test superati e confronto frontale verificato nel browser in `?review&view=goat`. La vista verso i piedi resta da verificare visivamente.

## 2026-12-05 · Altezza dei personaggi e zampe in verticale

Orso e capra a 1,80 m, con camera dell’orso a circa 1,63 m e collisione fino alla sommità. Scala applicata nel gioco. La posa usa il rig esistente e avvicina le zampe al centro sugli schermi stretti. Oscillazione delle braccia ridotta, ciclo del passo più lento, palmi più affusolati e artigli più corti. Velocità di spostamento invariata. Il test di proiezione controlla entrambe le zampe su 60 fotogrammi a 360 × 800. Build locale riuscita e suite completa con 287 test superati. Verificata la vista verticale nel browser. Da provare su telefono fisico.

## 2026-12-05 · Camminata e goat del monolite

Integrati dalla copia alternativa sul Desktop il ciclo di camminata dell’orso e il [personaggio goat](../art/goat-man-v01/README.md). Il passo segue la velocità orizzontale a terra e muove le braccia libere. Il goat poggia sul terreno accanto al monolite, con modello opzionale e collider residente. Posizione e costi sono nel registro asset.

Verificati 286 test con `node --test casa3d/test/*.test.mjs`, build locale con `deploy.ps1` e presenza del goat a destra del pannello in `?review&view=monolith`. Camminata e gestione delle mani verificate dai test. Restano da provare la resa in movimento su dispositivo reale e il costo GPU.

## 2026-12-02 · Casa Lince nel gioco

**Implementato.** Esportato l'ultimo salvataggio di
`casa-esterno-veranda-blu.blend` nel modello residente `mansion-exterior-v01`.
La revisione include finestre con persiane, orecchie intarsiate, aggetto,
tettoie in laterizio blu e cupola più alta. Lo script seleziona la geometria
visibile e omette il citofono montato dal runtime.

**Verificato.** Blender 5.2 ha completato l'export. Il GLB passa da
14.314.588 a 17.395.732 byte e da 337.967 a 331.626 triangoli prima del
batching. `node --test --test-reporter dot casa3d/test/*.test.mjs` supera
tutti i 276 test. [Manifest](../art/mansion-exterior-v01/manifest.json).

**Da verificare.** Resa nell'anteprima locale e tempi GPU.

## 2026-12-02 · Tettoie in mattoni blu e cupola più alta

Undici coperture usano un materiale condiviso e una texture 512 × 384.
Ventitré mesh di tegole escono dalla geometria visibile. La calotta passa
da 2,366 a 3,431 m di altezza con imposta e pianta originali.
Confronto del master riaperto con il backup su calotta, 23 costole e due
bordi della feritoia. Verificati anche i materiali delle falde, le UV e
l'immagine incorporata. I triangoli visibili renderizzabili passano da
341.693 a 332.906. La revisione riguarda Blender.
[Procedura e render](../art/mansion-exterior-v01/README.md#prova-lince-in-blender).

## 2026-12-02 · Aggetto tra piano terra e primo piano

La muratura si restringe in sommità al piano terra e avanza per corsi
successivi. Due mesh riusano il laterizio di fornace e la finitura in cotto.
La fascia sostituisce le quattro cornici lineari. Nel master riaperto si
contano 341.693 triangoli visibili contro i precedenti 343.959. Confrontati
i vertici di portale, ponte, torrette, veranda provenzale, orecchie e persiane.
La revisione riguarda Blender. [Procedura e render](../art/mansion-exterior-v01/README.md#prova-lince-in-blender).

## 2026-12-02 · Finestre e persiane della Casa Lince

Il master Blender ha due finestre frontali e due orecchie intarsiate.
Quattro ante rigide fissate agli stipiti sostituiscono i due pannelli esterni.
Ogni anta copre circa metà della luce della sua finestra. Verificati quattro
oggetti visibili dopo la riapertura, con render frontale e dal basso.
343.959 triangoli visibili renderizzabili, contro 343.127 con i pannelli larghi.
La revisione usa i materiali esistenti e resta in Blender.
[Sorgente, hash e viste](../art/mansion-exterior-v01/README.md#prova-lince-in-blender).

## 2026-12-01 · Casa Lince in Blender

**Implementato.** Il master dell'esterno ha una pancia progressiva al piano
inferiore, un cornicione in aggetto, la facciata alta in laterizio e due
abbaini con ciuffi metallici. La revisione riguarda il modello di lavoro.

**Verificato.** Riapertura del file in Blender 5.2 e due render Cycles.
350.587 triangoli visibili renderizzabili, contro 339.045 prima della prova.
Confronto con il backup su 516 mesh delle torrette tramite nomi, posizioni
dei vertici in coordinate mondo e materiali. Stessi otto datablock immagine
e stessi 93 materiali in uso. [Sorgente, hash e immagini](../art/mansion-exterior-v01/README.md#prova-lince-in-blender).

**Da verificare.** Resa nell'illuminazione dell'asteroide e costo in gioco
dopo un eventuale export. Il GLB e la build sono quelli precedenti.

## 2026-12-01 · Colonia di pinguini, taglia dei gatti ed esterno di Blender

**Implementato** a partire da `0f17598` con le revisioni locali.
`asteroid-penguin-colony` dispone quattro file da cinque, sei solitari in
movimento e dieci pinguini fermi in sei radure. Dopo circa 29 secondi in fila
il gruppo si allarga, poi si ricompone. Da fermi battono le pinne o si
sollevano, ricadono e rimangono a terra. I 24 gatti sono del 20% più grandi
rispetto alla taglia precedente. L'esterno residente viene da
`casa-esterno-veranda-blu.blend`, con veranda provenzale, mattoni, quattro
aperture coordinate e feritoia aperta. Si usano scala, corrimano e ante
già in Blender. Il citofono interattivo è inserito dal gioco.

**Verificato.** `node --test casa3d/test/*.test.mjs`: 276 superati,
zero fallimenti. Verificati appoggio e formazione sul terreno, salto e
battito, geometria e costo dei pinguini, gradini e ante della casa chiusa.
Asset dei pinguini 148.804 byte, 2.748 triangoli per individuo, massimo
32.976 triangoli animati più 24 per le ombre, due draw con il gruppo in vista.
L'esterno passa da 11.171.480 a 14.314.588 byte e da 328.290 a 337.967
triangoli pre-batching. [Pinguini](../art/penguin-colony-v01/README.md) e
[manifest della casa](../art/mansion-exterior-v01/manifest.json).
Build locale completata con `casa3d/deploy.ps1`.

**Da verificare.** Resa nell'anteprima locale e tempi GPU, lasciati all'utente.

## 2026-12-01 · Prototipo Blender dei pinguini psichedelici

**Implementato** a partire da `0f17598`. Quattro livree a sfumatura, mesh e
scheletro condivisi, camminata di 18 secondi con passaggi in fila e apertura
del gruppo. Due scene Blender per confronto statico e animazione.

**Verificato.** Render Cycles delle livree e della fila. La prova sul sorgente
riaperto verifica appoggi, distanza tra gli individui e continuità del ciclo.
[Sorgente, render e conteggi](../art/penguin-colony-v01/README.md).

**Da fare.** Export, resa dei colori sul terreno reale e percorsi nelle
radure. Costo aggiunto al gioco pari a zero in questa fase di Blender.

## 2026-11-27 · Mattoni di fornace e quattro aperture sul balcone

**Implementato.** Muratura a corsi sfalsati sui due piani curvi e tre archi
in rilievo. Al piano alto, salvia caldo, due portefinestre centrali e due
finestre laterali con arco comune. Fioriere riallineate alla ringhiera
e seduta del gatto raccordata al davanzale.

**Verificato.** Quattro inquadrature Cycles prima e dopo. File salvato
riaperto con geometria e UV corrispondenti ai render, immagine incorporata
e continuità delle campate verificata con 7.752 raggi. Una mesh visibile
e 492 triangoli aggiunti, un materiale e un PNG da 225.615 byte.
[Vista, confronto e script](../art/mansion-exterior-v01/README.md#mattoni-di-fornace-e-balcone).
La prova riguarda Blender. Export e verifica nel gioco restano da fare.

## 2026-11-27 · Veranda provenzale e rimozione della tettoia anteriore

**Implementato.** Nel modello Blender degli esterni, veranda con sette archi
a ventaglio, muretto e spalle in mattoni, coppi in terracotta, tende e
arredi. Rimossi gli otto pezzi della tettoia sopra la finestra indicata.

**Verificato.** Quattro viste Cycles prima e dopo, riapertura del file e
confronto di geometria e colori ai vertici con il modello usato per i render.
Verificate la scala di sette gradini e la tettoia posteriore. L'intervento
porta la scena da 2.025 a 1.953 mesh visibili e da 335.633 a 338.553
triangoli. La collezione della veranda passa da 71 a 7 mesh. Un materiale
aggiunto, zero texture aggiunte. [Sorgente e immagini](../art/mansion-exterior-v01/README.md#veranda-provenzale).
Il modello di gioco è ancora quello precedente. Prestazioni in gioco da misurare dopo l'export.

## 2026-11-25 · Davanzali, bovindo, sostegni delle torri e feritoia aperta

**Implementato.** Nel sorgente di revisione, corretti i sei davanzali, il
bovindo, gli attacchi est e ovest, la soglia e tre duplicati della balaustra.
Rimossa la lamiera e rifilati vetri e costole lungo due guide curve. Il giro
delle facciate ha rivelato due aperture residue, sopra la voliera e sotto
la finestra est superiore. Richiuse seguendo le doghe, con le UV del legno.

**Verificato.** Otto inquadrature attorno al modello e dettagli in Cycles.
Riapertura del file salvato, stessa geometria visibile usata per i render,
35 raggi liberi nella feritoia e 24 punti coperti dai due raccordi delle
facciate. Da 2.033 a 2.025 oggetti mesh visibili, da 334.315 a 335.633
triangoli di base, da 91 a 89 materiali in uso sulle mesh visibili.
[Render, sorgente e script](../art/mansion-exterior-v01/README.md#raccordi-esterni-e-cupola-aperta).
La revisione è in Blender. Export e verifica in gioco restano da fare.

## 2026-11-25 · Controllo dell'intero esterno in Blender

Esaminata la scena aperta `casa-esterno-veranda-blu.blend` con otto viste
attorno alla casa, una dall'alto e [sei dettagli in Cycles](../art/mansion-exterior-v01/review/controllo-esterni-blender.jpg).
I centri delle estremità basse delle due saette del ponte ovest distano
0,42 e 0,99 m dalla geometria circostante più vicina. Sul ponte est i
due tiranti terminano 0,58 m sotto le rispettive travi longitudinali.
La soglia e il pianerottolo condividono la superficie superiore a quota
1,59 m con materiali diversi. Due balaustri e un palo del balcone
anteriore sono duplicati esatti. Sulle sei pensiline delle finestre il
bordo e il supporto presentano porzioni esposte a meno di 1 mm fra loro.
Nel render della cupola il profilo della lamiera appare seghettato
vicino alla sommità. Ispezione del sorgente, senza interventi sul
modello. Lo sfarfallio in movimento nel gioco resta da verificare.

## 2026-11-25 - TETTOIE-BLU - Ardesia su ingresso e ponte est

**Implementato.** Nello stesso file `casa-esterno-veranda-blu.blend`,
tegole sfalsate su entrambe le falde della tettoia d'ingresso e del ponte
est. Le tegole seguono i ritagli contro le pareti e riusano i cinque
materiali esistenti. Le coperture originali fanno da supporto.

**Verificato.** Salvataggio nella scena aperta, riapertura e due render
Cycles. Due mesh aggiunte e zero nuovi materiali o texture. Modifica
limitata a Blender. [Scena e script](../art/mansion-exterior-v01/README.md#revisione-veranda-e-tegole).

## 2026-11-25 - VERANDA-BLU - Revisione in Blender

**Implementato.** Codex, da `casa-esterno-revisione.blend`. Cinque toni
di ardesia blu sostituiscono i materiali delle tegole delle pensiline e del
bovindo. La veranda ha sei archi con traverse alla stessa altezza, due
falde vetrate con puntoni regolari, un colmo continuo e un timpano vetrato.
La veranda precedente è conservata in una collezione nascosta.

**Verificato.** Riapertura con Blender 5.2, controllo di materiali e
geometria e render Cycles della veranda. [Scena e script](../art/mansion-exterior-v01/README.md#revisione-veranda-e-tegole).

**Da verificare.** Revisione visiva dell'autore in Blender. L'intervento
è limitato alla copia di revisione, senza export del modello di gioco.

## 2026-11-25 - CITOFONO-RIFLESSO - Riflesso ripristinato e targa rimossa

**Implementato.** Codex, base `0f17598` con l'esterno già modificato in
locale. Lo schermo riflette di nuovo il personaggio e lo scenario. La
risposta del gatto resta visibile come testo con ritratto per tre secondi.
Rimossi targa, cornice e texture della scritta sulla facciata.

**Costo.** Il riflesso riprende il limite di 12 Hz entro 4,5 m in campo,
con target 256². Nelle viste esterne campionate si riscontrano fino a un
draw e 14 triangoli disegnati in meno a frame con il citofono fuori campo.
L'indice fisico scende da 688.492 a 688.480 triangoli.

**Verificato.** Build locale e 273 test superati. Lo script
`art/mansion-exterior-v01/verify-browser.cjs` sulla build in Edge con
SwiftShader conferma riflesso e risposta nella stessa inquadratura, due
chiamate, porta chiusa, targa assente e apertura nella v10. Restano da
misurare i tempi GPU su hardware reale.

## 2026-11-20 - CITOFONO-RISPOSTA - Messaggio scritto e ritratto

**Implementato.** Codex, base `0f17598` con l'esterno già modificato in
locale. Il citofono della casa chiusa mostra la risposta scritta per tre
secondi accanto al gatto arancione, senza audio. Il pannello 3D mostra la
scritta fissa «ANIMAL HOUSE». La v10 locale conserva la videocamera e
l'apertura della porta.

**Costo.** Il ritratto DOM misura 44 px. Vite incorpora il JPEG da 3.996
byte nel bundle. Nella casa chiusa vengono eliminati il clone del personaggio,
il target 256² e i passaggi di rendering del videocitofono.
[Provenienza e riproduzione](../art/mansion-exterior-v01/README.md#ritratto-del-citofono).

**Verificato.** Build locale e `node --test casa3d/test/*.test.mjs`, 273
test superati. Nella build locale con `?review&view=intercom&panel` provati
clic, tasto E, ritratto caricato, scomparsa della risposta, zero render del
videocitofono e porta chiusa. Con `&mansion=v10` verificati il video e
l'apertura delle due ante.

## 2026-11-20 - CASA-ESTERNO - Finiture e chiusura temporanea

**Implementato.** Codex, base `0f17598`. Facciata di legno avorio satinato,
vetri con riflessi ambrati e azzurri, ardesia più scura, lanterne più tenui,
corrimano e targa ANIMAL HOUSE. L'ingresso, i passaggi di veranda e voliera,
i ponti e le torri hanno ante fisse. La cupola mantiene vetri e telescopio
e chiude la feritoia in rame. Al citofono compare la risposta dopo 0,7 s.
La casa v10 rimane percorribile solo nella verifica locale d'archivio.

**Costo.** Il GLB residente passa da 11.632.948 a 11.171.480 byte e da
347.992 a 328.290 triangoli. L'export omette le parti interne selezionate e
ripulisce i costoloni. Il runtime della casa chiusa evita cantina, ascensore
e luci interne e genera tre piccole texture per le finiture. Il conteggio
dei collider del mondo passa da 712.086 a 688.492 triangoli.

**Verificato.** Build locale e 273 test superati. Su Edge verificati
atterraggio, citofono, collisioni dei sette passaggi e copertura della
feritoia. Nella v10 locale il citofono apre ancora le ante. Nelle quattro
inquadrature campionate la variante chiusa riduce da 89 a 216 draw per
frame. [Sorgente, schermate e confronto](../art/mansion-exterior-v01/README.md).

**Da verificare.** Frame time GPU su hardware reale e uso su telefono.

## 2026-12-05 - CAPRA-ARRIVO-V02 - Uomo capra modellato in Blender

**Implementato.** Subagente Opus 5.5 per il modello, integrazione nel runtime
a parte. Le primitive di `CAPRA-ARRIVO` (22 mesh, 7 materiali, 1.672
triangoli) sembravano un giocattolo. Sono sostituite da
[goat-man-v01](../art/goat-man-v01/README.md): una mesh scuoiata su 22 ossa,
un materiale, un atlante JPEG 1024 × 1024 e la sola clip `Idle` di 3,2 s,
generati da script con Blender 5.2.5 LTS. Il GLB ha 11.914 triangoli e pesa
698.332 byte. `ArrivalGoatMan` conserva collocazione, quota, scala,
`streamingBoundary` e lo scafo invisibile, che viene creato subito e resta
l'unico collider. Il modello è facoltativo:
- ha un proprio `LoadingManager`;
- viene richiesto entro 90 m solo dopo il caricamento del mondo;
- viene compilato con `prepareVisual` prima di comparire;
- se il caricamento fallisce resta solo lo scafo.

Il mixer avanza a massimo 30 Hz solo in campo entro 40 m. Si ferma in volo,
sott'acqua e a pagina nascosta, e con movimento ridotto tiene il primo
fotogramma. I bounds locali coprono l'ingombro animato. Registrato come asset
`goat-man`.

**Verificato.**
- `node --test test/*.test.mjs`: 281 test superati, sette per l'uomo capra.
- `node casa3d/art/goat-man-v01/measure.mjs` riproduce hash e conteggi del
  manifest. L'ingombro animato arriva a 0,9728 m dal centro di culling, entro
  il raggio di 1,05 m.
- In `?review&view=monolith` il modello si carica e la clip avanza. Con il
  modello presente la scena passa da 914 a 915 chiamate e da 1.173.274 a
  1.185.188 triangoli. [Prima](../art/goat-man-v01/prima/monolith.png) ·
  [dopo](../art/goat-man-v01/dopo/monolith.png) ·
  [da vicino](../art/goat-man-v01/dopo/in-gioco.png).

**Da verificare.** Tempi CPU/GPU e costo delle ombre su dispositivi reali.
Comparsa del modello durante il primo atterraggio su rete lenta. Limiti
visivi annotati nel pacchetto: dita semplici, cucitura tra torso e gambe
visibile da dietro, spalle un po' imbottite.

## 2026-11-20 - CAPRA-ARRIVO - Uomo con testa di capra accanto al monolite

**Implementato.** Nessun modello di capra nel progetto: `ArrivalGoatMan` è
costruito in metri in `src/rooms/goatHeadMan.mjs` e posato 1,35 m sul fianco
del monolite, piedi sulla quota del terreno, scala `1 / WORLD_SCALE`. Testa
bianca, maglietta scura, pantaloni lunghi con fascia ocra. Ondeggia in circa
3,2 s e si ferma con il resto degli arrivi (avvio, atterraggio, sott'acqua,
scheda nascosta) e con `prefers-reduced-motion`. Collider solo lo scafo
invisibile. `streamingBoundary` lo tiene fuori dal batch del giardino.
Registrato come `arrival-goat-man` in `outdoor:arrival`.

**Verificato.** `node --test test/goatHeadMan.test.mjs`: due test superati
(fianco a 1,35 m, piedi sulla quota, solo lo scafo collide, l'idle muove la
testa e `prefers-reduced-motion` la ferma). In `?review&view=monolith` la
radice è in scena, davanti alla camera, e l'idle ha già inclinato la testa.

**Da verificare.** Aspetto a occhio nella stessa vista: il fotogramma non è
uscito perché la pagina rilascia il contesto GL su `pagehide`.

## 2026-11-20 - ORSO-CARICAMENTO - Orso visibile solo a modello pronto

**Implementato.** `FirstPersonBear` resta nascosto finché il GLB, il respiro,
le zampe e il passo sono pronti. Lo splash lo attende già insieme al mondo.
Durante la compilazione GPU, dietro il video, il corpo viene incluso e poi
nascosto di nuovo fino all'atterraggio.

**Verificato.** Controllo sul sorgente. La suite del passo non copre questa
visibilità.

**Da verificare.** Nessun lampo dell'orso prima di ATTERRA e nessun scatto
quando compare a fine volo.

## 2026-11-20 - ORSO-PASSO - Piedi alternati in cammino

**Implementato.** Il clip dell'orso è solo il respiro `Idle_Hold_Review`.
Durante il passo a terra, `src/player/bearWalk.mjs` piega coscia, stinco e
piede, con sinistra e destra a mezzo ciclo di distanza. La zampa libera
oscilla in fase opposta; lecca-lecca e tazza restano fermi. Il ciclo dura
3,45 m, circa mezzo secondo a 7,6 m/s. Giostra, nuoto e jetpack non usano
questo passo.

**Verificato.** `node --test test/bearWalk.test.mjs`: tre test superati
(piedi opposti, zampa occupata ferma, ritorno all'idle da fermo).

**Da verificare.** Passo sul telefono e con lo sguardo verso i piedi.

## 2026-11-20 - GIOSTRA-CARRELLI-ROSSI - Carrozzeria e stazione

**Implementato.** Codex. Scocca affusolata rosso laccato, abitacoli aperti,
sedili scuri, fari curvi e dettagli del sottoscocca. I quattro carrelli
usano la stessa geometria. Rimossi cartello «Giro dell’asteroide», supporti
decorativi e texture. Il punto di vista centrale, la barra per le zampe,
la conferma di partenza e l’uscita restano agganciati al percorso esistente.

**Verificato.** Build locale, 271 test superati e [prova in Edge](../art/coaster-cart-red-v01/README.md)
con E, clic, imbarco, immersione e ritorno alla pedana. A parità di sette
draw per carrello, i triangoli passano da 13.264 a 11.252.

**Da verificare.** Prestazioni su dispositivo mobile fisico.

## 2026-11-20 - ARRIVO-BASI-ROSSE - Getti dritti e basi rosse

**Implementato.** Codex, dalla discesa v06. Rimossi la stella in
movimento, la sua scia e i tre punti a forma di stella nel finale.
Il fumo passa a illuminazione direzionale. La parte bassa dei getti
e le scintille vicine mantengono il rosso durante il volo. La sezione
incandescente è centrata sui cinque assi dritti e le scintille in
punta si allargano meno. Rimossi due draw temporanei.

**Verificato.** Build locale e 271 test superati. [Filmato, rapporti
Edge e confronto GPU](../art/arrivo-basi-rosse-v07/README.md).

**Da verificare.** Prestazioni su telefono fisico.

## 2026-11-20 - ARRIVO-ACCENSIONE - Fiammata rossa e braci

**Implementato.** Codex, dalla discesa v05. Dopo il passaggio dalla
schermata iniziale, le basi dei cinque bengala si accendono al centro e
poi a coppie. Una fiammata rossa risale ciascun getto fino alla lunghezza
della v05. La pressione scende, il getto scoppietta e si ritira. Le ultime
scintille si raffreddano e cadono. Le risorse dei bengala e del fumo
vengono liberate insieme a 6,2 s. Le esplosioni dietro la casa continuano
la propria sequenza.

**Verificato.** Build locale e 271 test, inclusa la liberazione
sincronizzata. [Filmato, verifiche in Edge e confronto GPU](../art/arrivo-accensione-v06/README.md).

**Da verificare.** Prestazioni su telefono fisico.

## 2026-11-20 - ARRIVO-VENTAGLIO - Cinque getti simmetrici

**Implementato.** Codex, dalla discesa v04. Bengala con getto centrale
verticale, due interni e due esterni specchiati. Gli assi sono allineati
alla camera e tengono conto della proiezione. Il nucleo è più largo
di circa il 18% e le scintille sono leggermente più grandi. Il numero di
particelle e i tre draw dei bengala restano uguali.

**Verificato.** Build locale e 271 test. Il test dei bengala misura la
simmetria e l'apertura con tre rapporti d'aspetto. [Filmato, rapporti
nel browser e misure GPU](../art/arrivo-ventaglio-v05/README.md).

**Da verificare.** Prestazioni su telefono fisico.

## 2026-11-20 - ARRIVO-BENGALA - Getti più larghi e scintille alla base

**Implementato.** Codex, dalla discesa v03. Rimossi i 32 filamenti dal fumo.
Cinque getti bianco-oro più larghi con un alone irregolare e 384 scintille
ciascuno. Tre quarti delle particelle nascono vicino alla base e descrivono
traiettorie con frenata e caduta. Il fumo conserva la propria dinamica.

**Verificato.** Build locale e 271 test superati. Le prove in Edge coprono
due discese consecutive in orizzontale e verticale, movimento ridotto e
rilascio delle risorse. [Filmato, rapporti e misure](../art/arrivo-bengala-v04/README.md).

**Da verificare.** Prestazioni su telefono fisico.

## 2026-11-20 - ARRIVO-FUMOGENI - Discesa e colori del mondo

**Implementato.** Nel solo volume di arrivo, assorbimento più intenso e luce
del colore del banco. Cinque bengala riprendono i getti della prima discesa,
con scintille ambrate, deriva laterale e dissolvenza. Ripristinati cielo,
illuminazione, nebbia, vetri e resa della sala precedenti al filtro cartoon.

**Verificato.** Build locale e 271 test superati. I [rapporti della prova](../art/arrivo-fumogeni-v03/desktop/report.json)
registrano i bengala durante la discesa, il loro rilascio e il brano 03.112.
[Confronto dei tempi GPU](../art/arrivo-fumogeni-v03/tempi.json).
Da verificare su telefono fisico.

## 2026-11-20 - ARRIVO-VORTICE - Fumo in movimento e ritorno delle scie

**Implementato.** Codex, dalla versione illustrata v01 nel checkout locale.
Il volo attraversa un volume di densità animato nella scena. Il passaggio
della guida dorata illumina i riccioli. I primi scoppi illuminano anche il
fumo residuo. I fuochi riprendono il sistema di 32 salve con scintille e
scie della prima versione. La musica continua da 03.112. Il pigmento WebP
è conservato nel pacchetto storico v01. Il volume e i fuochi vengono
rilasciati prima dell'arrivo al suolo. I limiti sono in [PERFORMANCE.md](../PERFORMANCE.md).

**Verificato.** Build locale riuscita, 271 test superati. In Edge si è
controllata la variazione dei colori del fumo a camera e luci ferme.
Su due voli successivi il gioco ha rilasciato tutte le 15 risorse tracciate,
sia in orizzontale sia in verticale. Con movimento ridotto il volo ha
allocato zero risorse per l'effetto. [Filmato, rapporti e confronto GPU](../art/arrivo-vortice-v02/README.md).

**Da verificare.** Prestazioni e qualità su telefono fisico.

## 2026-11-19 - ARRIVO-ILLUSTRATO - Vortice, fuochi e colore di Casa3D

**Implementato.** Codex, base locale `63b009d` con gli interventi su terreno e
scimmia. Le pennellate del bozzetto approvato avvolgono un tunnel 3D. Una
scintilla gira intorno all'asteroide e raggiunge il primo degli undici scoppi.
Fumo colorato e cascate dorate accompagnano l'avvicinamento, tre braci gli
ultimi metri. La sequenza dura 14 secondi e la musica parte da 03.112.
Mondo e sala autonoma condividono una curva di colore illustrata.

**Costo.** Una texture WebP facoltativa da 211.038 byte. Fino a cinque
draw temporanee, materiali e buffer con proprietario unico, zero nuovi target
di rendering. Il profilo alto usa 105 pennellate per scoppio. Il trattamento
dei materiali avviene nel loro passaggio di disegno.

**Verificato.** Build locale riuscita, avviso Vite sul chunk maggiore e
271 test superati. Due voli consecutivi in orizzontale e verticale, con
rilascio di 11 risorse osservato dopo ogni volo e bitmap chiusa. Con movimento
ridotto la camera atterra senza richiedere il pigmento. Verificati anche
vialetto, veranda, tunnel subacqueo e sala separata. Nel campione a 960 × 580
su Intel UHD 630, frame mediano da 33,3 a 33,4 ms, 95º percentile da 34,9
a 43,3 ms e tempo GPU mediano da 19,94 a 23,66 ms.
[Bozzetto, filmato, confronto e misure](../art/arrivo-illustrato-v01/README.md).

**Da verificare.** Comportamento termico e fluidità su telefoni fisici.

## 2026-11-17 - NPC-006 - Muso illustrato, mantello e movimento

**Implementato.** Codex, base locale `63b009d`. Il disegno del volto avvolge
un muso scolpito con arcate, guance e naso in rilievo. Spalle larghe, dita
ripiegate, dorso argentato e coda a uncino ridisegnano la figura. Il passo
trasferisce il peso da una nocca all'altra. Nei salti la scimmia comprime il
bacino, raccoglie le gambe e anticipa la presa con una mano. Durante la sosta
gira la testa e bilancia il corpo con la coda. La camera di verifica mostra il
volto all'inizio della camminata.

**Costo.** Da 13.822 a 13.668 triangoli e da 569.620 a 730.424 byte, con
un atlante JPEG incorporato. Una draw per la scimmia. Il movimento durante
la presa costa fino a 12 valutazioni dello scheletro al secondo entro 12 m.

**Verificato.** 269 test superati, build locale riuscita con il consueto
avviso Vite sul chunk maggiore. Contatti di mani e piedi campionati in cinque
momenti su ogni palo, salti verificati in entrambe le direzioni. Verifica in
Edge della camminata, della presa e del salto. [Modello, schermate e misure](../art/scimmia-npc-v03/README.md).

**Da misurare.** Frame time e costo GPU su dispositivi fisici.

## 2026-11-17 - TERRAIN-002 - Materiale della regolite

**Implementato.** Codex, base locale `63b009d` con `TERRAIN-001`.
La superficie superiore mostra polvere ocra, granuli, chiazze minerali e
frammenti con ombreggiatura di contatto nel tono della texture. La risposta
alla luce usa le normali della mappa. Il dettaglio sfuma con distanza e quota.
La vista locale `?review&view=terrain-regolith` permette il confronto da
vicino. Profilo di camminata, mesh e settori di pietrisco conservano
geometrie e collocazioni.

**Costo.** Una mappa 512² da 403.681 byte sostituisce quella da 422.773
byte. Al massimo due campioni aggiuntivi per frammento della superficie
superiore vicino alla camera. Il materiale resta sulla draw call del
terreno e riusa la coda e il rilascio del dettaglio già attivi.
Zero nuovi collider, passaggi o luci.

**Verificato.** Suite completa da 269 test e build locale riuscita
con il consueto avviso Vite sul chunk maggiore. Le catture in Edge headless
con `?review` restituiscono gli stessi conteggi di draw call e triangoli
in quattro inquadrature. Il dettaglio viene caricato all’avvicinamento e
rilasciato tornando alla panoramica.
[Rapporti e schermate](../art/asteroid-regolith-v01/README.md).

**Da misurare.** Frame time e GPU su dispositivi fisici.

## 2026-11-17 - TERRAIN-001 - Conche e dossi nelle radure

**Implementato.** Codex, base `63b009d`. Conche poco profonde e creste
decentrate in terreno aperto, con raccordi dolci anche verso il giardino.
Il rilievo aggiunto va da −0,85 a +0,75 m in scala di gioco. Il vialetto, le
sponde, il bordo, i crateri e il piano del giardino conservano le quote di
partenza. Il pietrisco dei settori v06 viene adattato quando il settore si carica.

**Costo.** La scultura è incorporata all’avvio nella griglia di quote già
campionata da mesh e camminata. La griglia risultante aggiunge circa 79 KiB
residenti. La mesh superiore resta a 113.479 triangoli e una draw call.
Il raccordo del pietrisco avviene una volta per caricamento del settore.
Zero nuovi asset di rete, shader, collider o aggiornamenti per frame.

**Verificato.** 269 test, incluso l’attraversamento con il controller di gioco
in entrambi i sensi. Due transetti con 82 campioni sulla mesh v05 verificano
l’accordo fra superficie e appoggio con uno scarto massimo di circa 16,4 cm.
Tre viste in Edge headless via `?review` conservano i conteggi di draw call
e triangoli della scena. Rilascio del dettaglio verificato tornando alla
panoramica. Build locale riuscita con il consueto avviso Vite sul chunk maggiore.
[Rapporti e schermate](../art/asteroid-sculpt-v01/README.md).

**Da misurare.** Frame time e GPU su dispositivi fisici.

## 2026-11-17 - UI-001 - Crediti nella schermata iniziale

**Implementato.** La scritta CREDITS in basso a destra apre un pannello
con una lista di attribuzioni. La prima voce accredita *Toon Cat FREE*,
Omabuarts Studio e la licenza CC BY 4.0.

**Verificato.** In Edge headless con `?review`, a 960×580 e 390×844,
la scritta compare sotto ATTERRA. L’apertura, la chiusura con Esc o
Chiudi e il ritorno del focus sono verificati. ATTERRA avvia il volo
dopo la chiusura del pannello.

## 2026-11-17 - ASSET-011 - Gatti più grandi e più distribuiti

**Implementato.** I 24 gatti hanno dimensioni lineari maggiorate del 20%,
con falcata, ombre e margini dei percorsi adeguati alla nuova taglia.
Rimane un tigrato vicino all’atterraggio. I tre compagni si spostano in
radure distinte a sud-ovest, sud-est e nord, per nove radure complessive.

**Verificato.** 265 test superati. Edge headless con `?review` verifica un
solo gatto dopo l’atterraggio effettivo, 24 complessivi e i gruppi di
tutte le nove radure. Nella vista di arrivo un gatto e la sua ombra
aggiungono 2 draw e 2.638 triangoli. Nella prima distribuzione quattro
gatti e le ombre ne aggiungevano 5 e 10.552.
[Rapporto e schermate](../art/cat-colony-v01/README.md).
Build locale con `deploy.ps1` riuscita, con il consueto avviso Vite
sul chunk oltre 500 kB.

**Da misurare.** Frame time e GPU su dispositivi fisici.

## 2026-11-17 - ASSET-010 - Colonia di gatti sull’asteroide

**Implementato.** Codex, base `364a720` con modifiche locali in corso.
La colonia ha 24 esemplari nelle sei radure. Il primo gruppo si vede dopo
l’atterraggio. Ogni gatto ha un mantello e una corporatura distinti,
cammina su un percorso proprio, si lava una zampa e si accuccia. Durante
le pause muove la coda e, a riposo, respira e socchiude gli occhi.
I percorsi verificano terreno e ostacoli durante la preparazione.

**Costo.** Un download opzionale da 205.288 byte per *Toon Cat FREE* di
Omabuarts Studio, CC BY 4.0. Mesh da 2.636 triangoli e texture 64² condivise,
pose indipendenti e ombre di contatto in un batch. Zero nuovi collider.
Il controller limita disegno e animazione per prossimità e inquadratura.

**Verificato.** 265 test superati. In Edge headless il GLB viene richiesto
una sola volta dopo l’atterraggio. Tutti e quattro i gatti si vedono
nella visuale di arrivo e in ciascuna delle sei viste dedicate si inquadra
il gruppo della zona. Con quattro gatti inquadrati, nella stessa vista
si passa da 647 a 652 draw e da 1.114.461 a 1.125.013 triangoli.
[Rapporto e schermate](../art/cat-colony-v01/README.md).
Build locale con `deploy.ps1` riuscita, con il consueto avviso del chunk
Vite oltre 500 kB. La build è locale.

**Da misurare.** Frame time e GPU su desktop e mobile reali.

## 2026-11-17 - ASSET-009 - Banco più fitto e movimento tridimensionale

**Implementato.** Il banco passa da 19 a 36 pesci. Le sagome sono più grandi
del 29–48%, con distanze sfalsate, variazioni in altezza, deriva laterale,
accelerazioni relative e movimenti di beccheggio e rollio. Piccoli gruppi
seguono il percorso con anticipi e ritardi, inclinando il corpo nelle discese.
La curva nel secondo laghetto è più continua. Il giro dura 83,77 s.

**Costo.** Stesso GLB opzionale e una draw call. Le copie riusano le mesh
leggere. In vista, 25.072 triangoli invece di 22.641 e 72 ossa invece di 38.
I campioni del percorso sono condivisi da ogni gruppo.

**Verificato.** 263 test. I volumi di nuoto restano separati da squalo,
carrelli, rotaie, sostegni e sponde. La verifica fra pesci campiona tre giri.
Il browser headless conferma 36 pesci, il movimento, le due corsie, entrambi
i laghetti e una sola draw aggiuntiva.
[Rapporto browser](../art/banco-acquario-v01/runtime-v02/browser-report.json).

**Da misurare.** Frame time e GPU su dispositivi reali.

## 2026-11-17 - ASSET-008 - Banco animato nei laghetti

**Implementato.** Codex, base `364a720` con lavoro locale in corso. I 19 pesci
compiono un giro chiuso di 84,33 s a 2,05 m/s. Passano a 3,12 m dall’asse
del corridoio sul lato opposto a ogni traversata, all’altezza del carrello e
sopra il transito dello squalo. Ai laghetti il banco curva prima di rientrare.
All’imbarco la fase viene impostata in modo da incontrarlo all’andata.

**Costo.** Il [GLB](../art/banco-acquario-v01/runtime-export.json) aggiunge
537.768 byte su richiesta, 22.641 triangoli e una draw call in vista sott’acqua.
La mesh usa un materiale, zero texture, 38 ossa e nessun collider. Aggiorna le
code fino a 24 Hz in vista e rilascia la mesh dopo 30 s lontano.

**Verificato.** 262 test superati, compresi la chiusura del percorso, il volume
di nuoto, la separazione interna della formazione e l’inviluppo dell’intera
giostra, rotaie, sostegni e squalo animato. Edge in modalità headless ha
mostrato le due corsie, entrambi i laghetti e il banco durante la corsa dal
carrello. [Verifica browser](../art/banco-acquario-v01/runtime/browser-report.json).
Build locale con `deploy.ps1` senza pubblicazione. Rimane l’avviso Vite sul
chunk oltre 500 kB.

**Da misurare.** Frame time e GPU su dispositivi reali.

## 2026-11-17 - ASSET-007 - Banco d’acquario in Blender

**Implementato.** Codex, base `364a720` con lavoro locale in corso. Lo
[studio Blender](../art/banco-acquario-v01/README.md) comprende tre pagliacci,
tre chirurghi blu e due farfalla fra i 19 pesci. Il secondo farfalla sostituisce
il sarago giallo nel suo percorso. Le sei acciughe mantengono la livrea
semplice. Il conteggio di authoring passa da 15.722 a 44.985 triangoli, con
un materiale visibile condiviso e zero texture raster.

**Verificato.** Due render di confronto a parità di fotogramma, dettaglio del
farfalla giallo e apertura della copia in Blender 5.2. Il controllo BVH delle
mesh deformate rileva zero intersezioni fra coppie di pesci ai 240 fotogrammi
interi del ciclo. [Script, hash e dati](../art/banco-acquario-v01/verification.json).

**Da fare.** Prima dell’integrazione fissare budget, livelli di dettaglio,
bounds, caricamento e strategia di aggiornamento. Export, verifica in
`?review` e misure su dispositivi restano da fare. Il costo aggiunto nel
runtime attuale è zero.

## 2026-11-14 - ASSET-006 - Nuoto in superficie nei laghetti

**Implementato.** Codex, base `364a720` con ASSET-005 nel checkout. Lo squalo
descrive una curva in ciascun laghetto e rallenta gradualmente a circa 0,95 m/s
quando è vicino alla superficie. Il percorso completo dura circa 112 s.
La maggiore permanenza in vista aumenta il tempo di rendering dello squalo
lungo il giro. Il costo massimo per fotogramma resta quello di ASSET-005.

**Verificato.** `node --test casa3d/test/shark.test.mjs` registra 16,48 s
continui alla quota di emersione nel primo laghetto e 11,62 s nel secondo,
in movimento. Le prove con la mesh animata confermano lo spazio libero da
sponde, rotaie, sostegni e carrelli e almeno 22,7 cm di immersione della coda
e del corpo rispetto al livello nominale.
La suite completa passa con 259 test e la build locale è riuscita. In Chromium
senza finestra, `?review&view=shark` conferma lo squalo visibile vicino alla
superficie in due istanti distanti dieci secondi in ciascun laghetto.

## 2026-11-14 - ASSET-005 - Squalo nei laghetti collegati

**Implementato.** Codex, base `364a720`. L'NPC `pond-shark` percorre un giro di
circa 80 s a 2,55 m/s. Attraversa il corridoio sotto i binari con due corsie e
risale lateralmente in entrambi i laghetti, facendo affiorare la dorsale.
Il modello originale è lungo circa 2,88 m alla scala del gioco e non ha collider.
Il [GLB](../art/squalo-v01/runtime-export.json) aggiunge 337.244 byte, 9.128
triangoli e al massimo una draw call quando in vista. Ha otto ossa e zero texture.
Il caricamento è differito in prossimità del percorso e la posa è campionata fino
a 30 Hz soltanto in vista. Riusa la scena subacquea della giostra e il rendering
dell'acqua esistente. Nessun passaggio di rendering aggiuntivo.

**Verificato.** `node --test casa3d/test/shark.test.mjs` controlla la chiusura
del giro e le due emersioni. (1.600 campioni del percorso, 64 fasi di nuoto per
l'inviluppo contro rotaie, sostegni, scocca e sedili.) Il margine minimo da
pareti, pavimento e soffitto del corridoio è 13,8 cm. Coda e corpo sono almeno
22,7 cm sotto il livello nominale dove l'NPC è visibile dalla superficie,
oltre il limite di 21,5 cm di abbassamento del livello per le onde.
La build locale e tutti i 259 test passano. In Chromium senza finestra ho
verificato lo squalo sotto i binari e la sola dorsale sopra il secondo lago.
La punta della dorsale è più alta nell'export di gioco per restare leggibile
fra le onde.

**Da misurare.** Costo GPU e frame time su dispositivi reali.

## 2026-11-13 - ASSET-004 - Nuoto dello squalo in Blender

**Implementato:** Codex, base `364a720` e sorgente `Squalo.blend` della
voce ASSET-003. [Squalo animato](../art/squalo-v01/README.md) con otto ossa,
ciclo di nuoto sul posto di 32 fotogrammi e dimostrazione di 12 secondi
con traiettoria e quota separate. Il costo nel gioco resta zero in questa fase.

**Verificato:** generazione in Blender 5.2, apertura nella sessione attiva
e tre render di prova. [Rapporto](../art/squalo-v01/animation-verification.json):
576 campioni della mesh deformata, chiusura del ciclo e almeno 7,55 cm
di immersione per tutte le parti diverse dalla dorsale.

**Da fare:** export e verifica del percorso effettivo, delle onde e delle
camere del gioco. Nessuna misura di prestazioni del runtime in questa fase.

## 2026-11-13 - ASSET-003 - Modello Blender dello squalo

**Implementato:** Codex, base `364a720`. [Squalo v01](../art/squalo-v01/README.md)
modellato da zero in Blender, lungo 3,43 m, con pinna dorsale principale
alta rispetto alla coda. Studio con vista dell'animale intero e piano
d'acqua di prova. Modello di authoring con 9.128 triangoli, un materiale
opaco e nessuna texture. Costo aggiuntivo nel gioco pari a zero in questa fase.

**Verificato:** generazione in Blender 5.2 e apertura nella sessione attiva.
Controllo di mesh, triangoli e quote delle parti. Esaminati entrambi i render:
emergono 29,2 cm di dorsale a riposo e la coda resta sotto il piano.
Conteggi e hash nel [rapporto](../art/squalo-v01/verification.json).

**Da fare:** rig e nuoto, export e percorso nel corridoio allagato. Verificare
ingombri in movimento e leggibilità della pinna con le onde, dalla riva
e dalla scena subacquea. Nessun test o benchmark del gioco per questa fase.

## 2026-11-13 - INPUT-002 - Rotazione della visuale con lo stick

**Implementato:** Codex, base `6b1d643` con l'input gamepad locale. Curva
progressiva per lo stick destro, velocità orizzontale massima ridotta di circa
il 24%, risposta verticale più lenta, accelerazione e frenata brevi. Il
contributo di un singolo frame alla rotazione è limitato a 33 ms di input.
Il filtro si azzera quando la visuale viene bloccata o si perde il focus.
Nessun passaggio di rendering o ciclo di aggiornamento aggiunto.

**Verificato:** `node --test casa3d/test/*.test.mjs`, 257 test superati, e
build locale da `index.template.html`. I test confrontano l'angolo a 30, 60
e 120 FPS, lo scatto con un frame lento e l'arresto dello stick. In Chrome,
con stick simulato alla stazione della giostra, misurati meno di 3° per frame
in orizzontale e nessuna rotazione residua dopo il reset dell'input.

**Da verificare:** sensazione con il controller fisico e prestazioni su GPU reale.

## 2026-11-13 - INPUT-001 - Comandi touch e gamepad

**Implementato:** Codex, base `6b1d643`. Su touch rimangono movimento e azioni
contestuali. Su desktop lettura del gamepad standard dal ciclo esistente,
due stick analogici, Azione, R1 per corsa e boost, comandi per il jetpack.
Nessun asset o ciclo di aggiornamento aggiunto.

**Verificato:** `node --test casa3d/test/*.test.mjs`, 255 test superati, e
build locale da `index.template.html`. Gamepad simulato in Chrome su giostra
e jetpack, inclusi selezione, conferma e arresto alla disconnessione. In viewport
touch, leva visibile e nessun suggerimento o pulsante generico a riposo.

**Da verificare:** mappatura del controller fisico e prova su telefono reale.

## 2026-11-13 - SCENA-014 - Chiusura automatica dell'avviso

**Implementato:** Codex, base `b020a2c`. L'avviso del pulsante `?` si chiude
dopo tre secondi e restituisce i comandi. Clic ed Escape chiudono in anticipo
e annullano il timer della singola apertura.

**Verificato:** `node --test casa3d/test/*.test.mjs`, 253 test superati,
e build Vite locale da `index.template.html`. In Chrome, nella scena del
tempietto, chiusura dopo 3.001 ms, ripristino dei comandi, clic, Escape e
riapertura.

## 2026-11-13 — SCENA-013 — Tempietto, fontana, carrelli e avviso

**Implementato:** Codex, base `fdf1ac8`. Tempietto ×5 nella radura dietro
la casa, con raccordo del terreno e rampa. Fontana spostata in una seconda
radura posteriore, fuori dalla zona del palco. Le barre dei carrelli ora hanno
bracci e perni sui sedili. Aggiunti dettagli a sedute, fiancate e assali.
Il pulsante `?` apre il solo messaggio rosso su tutta la finestra.

**Costo:** rampa da 18 triangoli. Carrello da 10.096 a 13.264 triangoli,
sempre con 7 mesh per copia, geometrie condivise e nessun nuovo GLB.

**Verificato:** `node --test test/*.test.mjs`, 253 test superati, e build Vite
da `index.template.html` con l'avviso esistente sui chunk sopra 500 kB. In Chrome
controllati ingombri rispetto a oggetti, alberi, rocce, binari e montanti,
carrelli alla stazione e avviso a schermo intero.
[Catture della prova](../art/lynx-temple-v01/runtime/scene-adjustments/).

**Da verificare:** prestazioni su dispositivi reali e sul sito pubblico.

## 2026-11-13 · ARRIVO-013 · Ventaglio dei bengala e accesso alla giostra

I cinque getti partono sotto l'inquadratura, con angoli laterali distinti
attorno alla direzione tridimensionale della casa e la stessa inclinazione
verticale di quella direzione. Rimosso il richiamo a schermo della giostra.
Restano il cartello della stazione, il tasto E, clic o tocco sul vagone e
la conferma della partenza. Nessun asset aggiunto.

**Verificato:** 253 test superati, build locale da template e prova Chrome
del volo e dell'apertura della conferma con E senza il richiamo.

## 2026-11-13 · ASTEROIDE-007 · Superficie continua e dettaglio per settori

**Implementato:** i bengala convergono verso la casa partendo sotto il
bordo inferiore della visuale. Foschia colorata rialzata, ancorata ai
fumogeni con maschera libera all'atterraggio. Il terreno condivide
vertici e normali tra facce adiacenti e conserva le aperture previste.
La [v06 di Blender](../art/asteroid-v06/README.md) aggiunge microrilievo,
fratture e pietrisco distribuito, soprattutto vicino al cratere.

**Costo:** una texture 512² e fino a tre settori opzionali residenti.
Due richieste simultanee globali, rilascio dopo dieci secondi fuori
portata. I 22 GLB pesano 2,38 MB complessivi e vengono richiesti a zone.
Il terreno principale ha 113.479 triangoli e 57.071 vertici indicizzati.
I buffer degli attributi e degli indici occupano circa 3,42 MB, contro
13,87 MB della superficie v05 senza indici. Sono conteggi del terreno,
non misure complessive della GPU.

**Verificato:** 253 test e build locale. In Chrome confronto tra
panoramica, cratere e risorse liberate, con controllo dell'origine dei
bengala e della coincidenza tra sorgenti di foschia e fumogeni.

## 2026-11-12 · ASTEROIDE-006 · Prima prova v05 nel gioco

**Implementato:** materiali di colore cotti in Blender, fianco v05 e
rilievo campionato ogni 0,5 unità locali. La griglia integra la differenza
rispetto al profilo di gioco e aggiorna il terreno e la quota di appoggio
dell'UFO insieme. Restano i ritagli di casa e laghetti e i raccordi piatti
del bordo, del tempietto e della cabina. Foschia bassa neutra dopo l'arrivo.

**Costo:** [export v05](../art/asteroid-v05/runtime-export.json) da
1.568.284 byte contro 1.050.448 byte del GLB precedente. La griglia occupa
40.401 byte decodificata. Foschia in un batch senza altre texture o passaggi
a schermo intero. Frammenti e caricamento per settori rinviati.

**Verificato:** 253 test superati e build dal template. Le
[viste Chrome](../art/asteroid-v05/runtime/report.json) confrontano
superficie, supporto, UFO, ritagli e punto d'atterraggio.

## 2026-11-12 · ASTEROIDE-005 · Roccia bruna, rilievo e impatto dell'UFO

**Implementato in Blender:** palette marrone scuro con polvere centrale più
chiara. Rilievo a partire dalle quote di gioco, attenuato su fondazione,
arrivo, campo, rive e palco. Cratere UFO con conca asimmetrica e bordo di
detriti irregolare. Posizione e posa del modello di riferimento lette dal
gioco. La grana è nel materiale; i 123 frammenti semisepolti sono in una
collezione separata, per 1.476 triangoli di dettaglio ravvicinato.

**Verificato:** volume a bordo saldato chiuso, 160 vertici del bordo
conservati e 18.846 triangoli di terreno nella scena di studio.
La [scena v05](../art/asteroid-v05/Asteroide_v05.blend) e i
[render](../art/asteroid-v05/README.md) documentano la composizione.
L'integrazione dovrà sincronizzare rilievo, collisioni e appoggi per evitare
di sommare il cratere di Blender a quello procedurale.

## 2026-11-12 · ASTEROIDE-004 · Prima revisione di superficie e fianco

**Implementato in Blender:** copia della v03 con due materiali procedurali,
basalto scuro, polvere calda attorno alla casa e sul lato d'arrivo, strati
inclinati e frattura scolpita nel fianco sudorientale. Casa v10 in una
collezione di riferimento e tre camere per la revisione.

**Verificato:** piano e bordo comune identici alla v03 vertice per vertice.
Volume chiuso nella verifica a bordo saldato. Due mesh e 10.560 triangoli.
Render Cycles della panoramica, della superficie e della frattura.

**Stato:** prima revisione in [Asteroide_v04.blend](../art/asteroid-v04/Asteroide_v04.blend).
Il [pacchetto](../art/asteroid-v04/README.md) comprende script e verifiche.
Bake, settori e prestazioni in gioco da verificare dopo la revisione della forma.

## 2026-11-12 · ARRIVO-012 · Puntamento dei bengala e giro dei fari

**Implementato:** i cinque getti seguono direzioni tridimensionali verso la
facciata e sono già spenti a 11,9 s su 14. Quattordici postazioni sui montanti
ad almeno 85 m di quota puntano verso la casa e si alternano casualmente.
Quattro fari a terra ruotano in senso orario, uno per lato, dal decimo secondo
dopo l'atterraggio e con turni di quattro secondi. Cinquantadue sorgenti
coprono anche retro e margini, con dissolvenza fino a 68 s. L'ellisse
dell'atterraggio esclude sia le sorgenti sia il fumo che vi deriva.

**Costo:** bengala ancora in due draw. Rispetto alla versione precedente,
al massimo un cono e uno SpotLight in più, senza ombre. Il fumo resta in
un draw con la stessa texture. I 544 quad aggiunti valgono 1.088 triangoli
e 23.936 byte di attributi istanziati. La prova Chrome registra circa
16–23 fps nelle tre inquadrature. Il costo GPU del fumo non è stato isolato.

**Verificato:** 253 test superati, build dal template, volo e spegnimento
prima del suolo in Chrome. Verificati il passaggio tra i primi due turni
durante l'arrivo reale e la sequenza completa nel test automatico. Inquadrati
i banchi sul retro e l'arrivo libero.

**Evidenze:** [volo](../art/animale-artificiale-v01/runtime/house-light-sequence/flight.png),
[atterraggio](../art/animale-artificiale-v01/runtime/house-light-sequence/atmosphere.png),
[retro](../art/animale-artificiale-v01/runtime/house-light-sequence/atmosphere-back.png)
e [report](../art/animale-artificiale-v01/runtime/house-light-sequence/report.json).

## 2026-11-12 · ARRIVO-011 · Bengala a fontana e fari sulla giostra

**Implementato:** cinque getti a nucleo bianco e base dorata con scintille
ramificate. La luce ambiente e direzionale calano durante il volo. Al suolo
tornano gradualmente e partono le sequenze dei fari e del fumo da tempo zero.
Dieci fari sono fissati sotto la traversa di altrettanti montanti della giostra
e puntano a zone della casa o del terreno. Ventotto sorgenti emettono banchi
con deriva orizzontale e dissolvenza fino a 42 s per particella.

**Costo:** due draw per i cinque bengala, con 10 triangoli e 650 segmenti.
Due SpotLight senza ombre, due coni e un batch per il fumo. Il passaggio da
180 a 392 quad aggiunge 9.328 byte di attributi delle istanze e 424 triangoli
al batch. La texture procedurale resta 64×64. Il costo GPU della trasparenza
non è stato misurato separatamente.

**Verificato:** suite 253/253 e build dal template. In Chrome i cinque
bengala sono visibili durante il volo con fari e fumo spenti. Il primo faro
sale di intensità al contatto col suolo. Le inquadrature esterne mostrano
fasci sul terreno e sulla casa, con un faro a circa 122 m in quota.

**Evidenze:** [volo](../art/animale-artificiale-v01/runtime/coaster-lighting/flight.png),
[terreno](../art/animale-artificiale-v01/runtime/coaster-lighting/atmosphere.png),
[casa](../art/animale-artificiale-v01/runtime/coaster-lighting/atmosphere-house.png)
e [report](../art/animale-artificiale-v01/runtime/coaster-lighting/report.json).

## 2026-11-12 · ARRIVO-010 · Cinque bengala, atmosfera e pausa del prato

**Implementato:** cinque getti più grandi, aperti a ventaglio dalla visuale.
Venti sorgenti di fumo distribuite sull'asteroide con dissolvenza fino a 13,8 s
per particella. Fasci più ampi con lo stesso limite di due fari. Ultima modifica:
erba 3D disattivata al caricamento tramite `MEADOW_ENABLED`.

**Verificato:** 253 test, build locale e arrivo in Chrome con cinque getti e
spegnimento al suolo. A 1100×720 nella stessa vista esterna si passa da 26.000
matrici dell'erba a zero (1.664.000 byte di buffer JS rimossi). Modello e
texture dell'erba non vengono richiesti. Il contatore scende da circa 949 a
867 draw e da 1,237 a 1,174 milioni di triangoli, senza variazione delle
collisioni. Il confronto non misura la memoria GPU complessiva.

**Evidenze:** [Volo](../art/animale-artificiale-v01/runtime/palm-flare-meadow/five-bengals.png),
[prato attivo](../art/animale-artificiale-v01/runtime/palm-flare-meadow/meadow-on.json)
e [prato disattivato](../art/animale-artificiale-v01/runtime/palm-flare-meadow/meadow-off.json).

## 2026-11-12 · NPC-005 · Prese sopra metà palo

**Implementato:** prese rialzate su tutti i 25 montanti. L'arco del primo
salto dura 1,30 s. Sui montanti più bassi la salita nei salti si riduce
per tenere spazio sotto le traverse.

**Verificato:** ogni vertice della mesh in posa di presa resta sopra metà
montante. Campioni a 60 Hz per andata e ritorno, inclusi pali, traverse e rocce.

## 2026-11-12 · ARRIVO-009 · Bengala, fuochi lungo la giostra e atmosfera

**Implementato:** 19 lanci di bengala dalla visuale durante il volo, con
direzioni diverse. Le raffiche della giostra iniziano al primo avvicinamento
alla casa, dal 10% al 98,5% del giro, con coppie di scoppi ogni 0,51 s.
Sott'acqua si sospendono. Otto postazioni per i fari e otto sorgenti di fumo
rosa, giallo, blu e rosso attivano i loro effetti a intervalli.

**Costo:** 1.368 punti e 2.052 segmenti dei bengala aggiungono due chiamate
e 306.432 byte di attributi durante il volo. In giostra due chiamate e
finestre di cinque secondi, con fino a 32 raffiche per buffer incluse
le code. Per l'atmosfera fino a quattro chiamate, due SpotLight senza
ombre, 72 quad di fumo e una texture RGBA 64×64.

**Verificato:** suite 253/253, build dal template e verifica Chrome di
bengala, fari, fumo e raffiche lungo la giostra.
[Misure e immagini](../art/animale-artificiale-v01/runtime/asteroid-atmosphere/).

## 2026-11-12 · NPC-004 · Ritorno sui montanti

**Implementato:** approvata la scimmia con coda. Ai due estremi del tratto
inverte il verso dopo la sosta. Il ritorno usa gli stessi archi e gli stessi
punti di presa in ordine inverso. Il GLB resta da 13.822 triangoli.

**Verificato:** campionamento a 60 Hz delle 48 tratte in entrambe le direzioni
e controllo di montanti, traverse e rocce. Chrome conferma l'inversione al lago
e il ritorno al primo palo con la [prova accelerata](../art/scimmia-npc-v01/runtime/return-verification.json).

## 2026-11-12 · ARRIVO-008 · Radure, fuochi dietro l'asteroide e ordine dei dischi

**Implementato:** alveare, cesto, tazza e cabina distribuiti in quattro radure.
Le collocazioni fisse lasciano libero lo spazio davanti al palco. Fuochi
più grandi in coordinate mondo, oltre il piano posteriore di casa e asteroide.
Nella giostra ripartono fra il 57,5% e il 65% del giro. La musica parte da
`03.112`, prosegue su `03.113` e passa al disco da nove tracce dalla `01.101`.

**Costo:** due chiamate di disegno durante ciascuna sequenza. In arrivo
3.840 punti e 5.760 segmenti, 860.160 byte di attributi. In giostra metà
dei punti, segmenti e byte. I buffer vengono liberati al termine.

**Verificato:** suite 251/251 e build Vite dal template. Chrome conferma
le radure, l'avvicinamento alla cabina, la raccolta di tazza e leccalecca,
il dettaglio vicino dell'alveare, il passaggio reale tra i dischi e il ciclo
dei fuochi dall'avvio al rilascio dei buffer.
[Prova browser](../art/animale-artificiale-v01/runtime/rear-fireworks/browser-report.json).

## 2026-11-12 · NPC-003 · Coda animata e percorso in avanti

**Implementato:** torso più affusolato, spalle raccordate e coda a quattro
ossa animata durante la camminata e i salti. Dopo il primo palo, la scimmia
alterna salti in avanti e laterali su 25 montanti esistenti (campate 176–164).
Si ferma sull'ultimo palo prima del tratto del lago senza montanti consecutivi.
Accanto al masso, la quota delle prese deriva dagli ingombri delle rocce
istanziate. I salti tengono conto dello spazio sotto le traverse.

**Costo:** 13.822 triangoli (+212), 21 ossa (+4), 569.620 byte (+20.724),
un materiale opaco e zero texture. Calcolo delle traiettorie a inizializzazione,
con pose visibili valutate fino a 30 Hz come nella versione precedente.

**Verificato:** suite 250/250 e build Vite dal template. Gli appoggi sono
verificati sulle sezioni dei montanti. L'intero percorso è campionato a 60 Hz
per gli ingombri rispetto a montanti, traverse, rocce e cabina.
Chrome su UHD 630 ha completato il percorso e l'atterraggio normale. A
1080 × 720, con camera ferma sulla prima presa, 588 → 589 chiamate di
disegno e 922.315 → 936.137 triangoli per frame, circa 30 FPS in entrambi
i campioni. [Rapporto browser](../art/scimmia-npc-v01/runtime/v02/browser-report.json).

## 2026-11-12 · NPC-002 · Prima scimmia sui montanti della giostra

**Implementato:** la scimmia parte dietro a sinistra al termine del volo.
Cammina a terra, salta sul primo montante e percorre un circuito di quattro
montanti esistenti. La presa è adattata alle due facce adiacenti dello
spigolo da 32 cm. Resta attaccata da due a sette secondi a ogni sosta.

**Costo:** GLB opzionale richiesto al clic su ATTERRA, 548.896 byte,
13.610 triangoli, una mesh skinnata con un materiale, zero texture e nessun
collider. Posa fissa nelle soste e aggiornamento delle azioni fino a 30 Hz
in campo entro 65 m. Niente passaggi d'ombra aggiunti.

**Verificato:** prova delle prese sulla geometria reale, campioni a 60 Hz
della salita e dei quattro salti, partenza nel punto cieco e intervallo delle
soste. Suite 250/250 e build Vite dal template. In Chrome su UHD 630 a
1080 × 720, prova a camera fissa con scimmia in presa: 588 → 589 chiamate e
922.315 → 935.925 triangoli per frame, circa 30 FPS in entrambi i campioni.
[Rapporto browser](../art/scimmia-npc-v01/runtime/browser-report.json).

**Da verificare:** prestazioni su hardware mobile e GPU target. La seconda
scimmia e il percorso sui tetti restano per un intervento successivo.

## 2026-11-12 · NPC-001 · Scimmia in Blender

**Implementato:** primo NPC in una scena Blender autonoma, con volto ispirato
alla reference allegata. Camminata sulle nocche, arrampicata sul primo palo,
salto tra due pali e salto sul tetto di prova, con assestamento finale.
[Sorgente, procedura e render](../art/scimmia-npc-v01/README.md).
Baseline locale `fdf1ac8`.

**Costo in authoring:** 13.610 triangoli, 17 ossa, un materiale opaco con
colori ai vertici e zero texture. Costo residente aggiunto al gioco zero.
La soluzione delle prese avviene durante la generazione delle azioni.

**Verificato in Blender:** sequenza di 337 fotogrammi a 24 fps, controllo dei
pesi, bounds campionati e scarti dei punti di controllo durante camminata
e atterraggi. [Conteggi e hash](../art/scimmia-npc-v01/verification.json).

**Da verificare:** approvazione della forma e delle animazioni, appoggi e
traiettoria sul mondo effettivo, esportazione e prestazioni nel browser.

## 2026-11-12 · ARRIVO-007 · Proporzioni del graffito

**Implementato:** scritta CAMBIA ridotta del 28%, graffi ingranditi del
40% e gruppo abbassato di 5,5 cm sul monolite. L'area cliccabile segue il gruppo.

**Costo:** un piano di due triangoli, con la stessa texture statica da
272 × 144.

**Verificato:** build locale, suite 247/247 e [prova in Chrome](../art/animale-artificiale-v01/runtime/change-tag-tuning/)
con il cambio disco in entrambe le direzioni dalla nuova posizione.

## 2026-11-12 · ARRIVO-006 · Graffi e scritta CAMBIA

**Implementato:** CAMBIA dimezzata e spostata a destra sotto l'elenco.
Quattro incisioni irregolari con bordi chiari sostituiscono il punto.
L'area cliccabile segue la nuova posizione.

**Costo:** un piano di due triangoli con CanvasTexture statica da
272 × 144, contro 544 × 232. Il disegno si esegue una volta all'avvio.

**Verificato:** build locale e suite 247/247. La [prova in Chrome](../art/animale-artificiale-v01/runtime/change-tag/)
mostra la scritta a destra e verifica il cambio disco in entrambe le direzioni.

## 2026-11-12 · ARRIVO-005 · Indicatore traccia e cambio disco

**Implementato:** il piccolo schermo mostra codice, glifi e stato del brano.
Il graffito CAMBIA alterna i dischi e avvia il primo brano. `animaleartificale01`
è il disco iniziale, con nove MP3 e copertina ritagliata dallo screenshot
del video del lago a 34:51.

**Costo:** due piani e due CanvasTexture per indicatore e graffito. La
seconda grafica JPEG occupa 86.418 byte. I 74.642.275 byte dei nove MP3
restano su disco e il browser carica il brano richiesto.

**Verificato:** hash identici ai nove file sorgenti, build locale e suite
247/247. I test coprono cambio disco, scelta predefinita e ripresa tra
mondo e sala informazioni. [Prova in Chrome](../art/animale-artificiale-v01/runtime/albums/)
con clic su CAMBIA in entrambe le direzioni, cambio copertina, Play/Pausa
sull'indicatore e avvio di `ANIMALOUD 1.mp3` durante il volo da ATTERRA.

## 2026-11-12 · ARRIVO-004 · Comandi del monolite

**Implementato:** Play/Pausa verde mantiene posizione e misura.
Dopo i tre puntini, Casuale, Precedente, Successivo e Ripeti operano sulla
stessa colonna sonora. Lo stato di ripetizione e l'ordine casuale passano
tra mondo e sala informazioni.

**Costo:** la riga usa un piano di due triangoli e un CanvasTexture RGBA
720 × 120, aggiornato solo quando cambia lo stato visivo.

**Verificato:** build locale e suite 245/245. I test coprono pausa durante
il cambio brano, ripetizione, fine album e ordine casuale tra documenti.
La [prova nel browser](../art/animale-artificiale-v01/runtime/transport/)
verifica i cinque comandi, la posizione dei puntini e la riga in scena.

## 2026-11-12 · ARRIVO-003 · Bengala in volo e giostra

**Implementato:** 12 lanci bianco oro partono vicino alla visuale e
puntano verso la casa. 20 fontane distribuite sull'asteroide accendono
scintille in sequenza, con orientamento variabile nel tempo. Gli effetti
si liberano al termine dell'intro. Sulla giostra sono stati rimossi il
pannello di avanzamento, le etichette del percorso e il messaggio finale.

**Costo:** i bengala condividono le due chiamate di rendering dei fuochi.
Totale temporaneo di 7.844 punti e 11.544 segmenti, 1.855.920 byte di
attributi statici. Zero geometrie delle scintille residenti dopo il volo.

**Verificato:** colonna sonora in riproduzione prima, durante e dopo il
giro, con lo stesso elemento audio e passaggio naturale alla traccia
successiva. Il test è entrato dalla conferma di partenza e ha accelerato
il percorso per verificare il ritorno automatico. [Prova giostra](../art/animale-artificiale-v01/runtime/coaster-soundtrack/).
La [prova bengala](../art/animale-artificiale-v01/runtime/arrival-sparks/)
acquisisce tre momenti del volo nella build locale e verifica la rimozione
dei fuochi e del canvas all'atterraggio. Nessun errore di shader registrato.
Suite 243/243. Prestazioni GPU e dispositivi mobili da misurare.

## 2026-11-12 · ARRIVO-002 · Volo e colonna sonora

**Implementato:** il video con il logo precede ATTERRA. Il logo sparisce
al clic, mentre il video termina la dissolvenza. Il volo usa nastri
curvi fin dall'inizio, pianeti e 32 raffiche di scintille tridimensionali,
con una raffica finale prima dell'atterraggio. All'atterraggio canvas,
geometrie e materiali del volo vengono rimossi. Il monolite alterna Play
e Pausa sul pannello, senza dialogo o pulsanti a schermo. La musica parte
con ATTERRA e prosegue durante il gioco. La sala informazioni riprende
traccia e tempo nel documento successivo.

**Costo:** due draw per 3.840 punti e 5.760 segmenti durante il volo,
860.160 byte di attributi statici. Nessuna seconda scena, luce o texture
per i fuochi. A terra resta soltanto il costo del comando sul monolite.
Il budget del Canvas 2D è in [PERFORMANCE.md](../PERFORMANCE.md).

**Verificato:** build locale con `.\casa3d\deploy.ps1` e
`node --test casa3d/test/*.test.mjs` con 243/243 test. Il controllo dei
buffer verifica anche lo smontaggio delle geometrie e dei materiali.
La [prova del primo volo](../art/animale-artificiale-v01/runtime/flight/browser-verification.json)
attesta avvio dell'audio, continuità dopo l'atterraggio, Play/Pausa e
ripresa in sala informazioni e al ritorno.
La [prova dei fuochi](../art/animale-artificiale-v01/runtime/flight-fireworks/)
mostra il volo e l'atterraggio nella build locale a 1100 × 660. Le
acquisizioni Chrome con rendering software verificano l'aspetto e il
ciclo di vita, senza misurare le prestazioni su hardware.

**Da misurare:** prestazioni GPU e prova su telefono fisico.

## 2026-11-12 · ARRIVO-001 · Monolite musicale in Casa3D

**Base:** `7c58fec` con modifiche locali preesistenti. Il monolite si trova
3,10 m a sinistra e 8,80 m avanti rispetto al punto di atterraggio, rivolto
verso chi arriva. Cesto, alveare, jetpack e tazza sono più a sinistra. I clic
generici nel mondo non producono più etichette di ambiente. I messaggi delle
interazioni restano disponibili.

**Audio:** il pannello apre il player con 13 brani da Drive. L'ordine segue
la numerazione dei file sorgenti. Una copia MP3 per brano, 12.491.749 byte in
`casa3d/audio/animale-artificiale/`. I WAV restano fuori dal repository.
Una sola sorgente audio nel browser, caricata su richiesta. Il dialogo
mette in pausa alla chiusura e restituisce i comandi al giocatore.

**Costo residente:** GLB 17.500 byte e JPG 113.738 byte, 378 triangoli
visivi e 12 di collisione. Il player aggiunge un'interfaccia DOM, senza
animazione della texture o render pass dedicati. Nei campioni desktop
1280 × 720 all'arrivo, le chiamate passano da 1.021 a 1.025, i triangoli
disegnati da 1.283.192 a 1.283.650 e quelli di collisione da 712.058 a
712.070. I due campioni sono presi da server sorgenti e build locale con
gli stessi tier attivi. Sono istantanee di scena, non un confronto GPU.

**Verificato:** `node --test casa3d/test/*.test.mjs` 240/240.
`.\casa3d\deploy.ps1` riuscito con l'avviso Vite già noto sul chunk
condiviso. Nel browser, atterraggio normale, vista ravvicinata e prova
camminando contro il collider. Play e riga del display avviano il brano
corretto, tutti i 13 MP3 avanzano, il primo passa al secondo, Esc mette
in pausa, E apre il player. La tazza è indisponibile davanti al monolite
e raccoglibile nella nuova posizione. Un clic sul terreno non genera
etichette di stanza. [Evidenze](../art/animale-artificiale-v01/runtime/).

**Da verificare:** input touch su dispositivo fisico e prestazioni GPU.
Build locale, senza pubblicazione.

## 2026-11-12 · ART-001 · Monolite di Animale Artificiale

**Contesto:** prototipo visivo per il collettivo, su base `7c58fec` con
modifiche locali preesistenti.

**Implementato in Blender:** [pacchetto del monolite](../art/animale-artificiale-v01/README.md).
Corpo nero verticale, schermo a quota occhi, tredici tracce e copertina tratta
dall'anteprima del filmato al tempo sorteggiato di 00:53:50.142.

**Verificato in authoring:** file aperto in Blender 5.2, geometria dei cinque
glifi, immagine e font incorporati, appoggio a pavimento. Render Cycles
[del monolite](../art/animale-artificiale-v01/monolite.jpg) e
[del display](../art/animale-artificiale-v01/player.jpg).

**Da fare:** eventuale approvazione visiva e integrazione successiva in Casa3D.
Costo runtime non misurato. Nessun asset di gioco introdotto.


## 2026-10-20 · TEST-001 · Test allineati al personaggio attuale

**Contesto:** richiesta di risolvere i quattro fallimenti mantenendo visuale
e personaggio già corretti. Base `7c58fec` con il precedente lavoro locale;
nessun nuovo commit o push. La fase DOC-001 sotto resta lo storico precedente.

**Diagnosi:** arrivo e scala attendevano ancora 1,65 m. I test di casa e torri
calcolavano posizioni con `EYE_HEIGHT = 2` ma chiamavano `CollisionWorld.move`
senza le opzioni che il vero `Player` già passa. Il solver generico usava
quindi 1,65 m: nella casa quota finale inferiore di 35 cm; nella torre, dopo
la breve discesa, piedi ancora 15 cm sopra il fondo e `grounded = false`.

**Implementato:** corrette le quattro fixture, con dimensioni esplicite del
personaggio e aspettative attuali. Il test di scala usa il v10; le verifiche
di collisione coprono sia v09 ancora selezionabile sia v10 attivo. Conservati
controlli di terreno, bordi, piani, muri, porte dinamiche, fori e pali;
aggiunto il controllo della quota finale sul pianerottolo. Nessuna tolleranza
allargata e nessun test escluso. I test generici del solver restano a sé.

**Verificato:** test mirati di arrivo/scala 5/5 e collisioni/torri 18/18;
suite completa finale **237/237**, zero falliti, saltati o cancellati.
Il caso aggiuntivo della casa v10 spiega l'aumento da 236 a 237.
Gli hash dei 153 file in `src/` e dell'HTML pubblicabile sono identici prima
e dopo: visuale, altezza occhi a 2 m, movimento, collisioni runtime e asset
non sono stati modificati. Non occorre rigenerare il gioco per questi test.

**Evidenze:** [pacchetto di verifica](../art/player-test-alignment-2026-10-20/README.md).
**Prestazioni:** costo runtime invariato; nessuna nuova misura FPS/GPU.
**Documenti aggiornati:** stato corrente, guida per usare la capsula nei test,
questo diario e riferimenti all'esito della suite.
**Lavoro aperto:** restano le QA browser e i limiti riportati nello stato;
la suite verde non li chiude automaticamente.

## 2026-10-20 · DOC-001 · Consegna documentale e ritiro greybox

**Contesto:** richiesta di rendere il progetto continuabile da collaboratori
con le loro AI e di eliminare il prototipo superato. Base `7c58fec`, checkout
con modifiche locali già presenti; nessun commit/push eseguito dall'intervento.

**Implementato:** indice dalla radice e in Casa3D, istruzioni AI, regole di
prestazione separate dallo storico, fotografia dello stato, registro asset e
questo diario con modello riutilizzabile. Corrette indicazioni superate su
conteggi, scena attiva e stato di alcune produzioni.
Rimosso il prototipo greybox: ramo di avvio, sorgenti, GLB, test, pacchetto
di produzione e output esclusivi. I vecchi URL ricadono sul mondo principale.

**Decisione:** conservare soluzioni funzionanti e storia delle misure;
documentare le verifiche mancanti. La rimozione del prototipo è esplicita,
non un'esclusione di test del gioco ancora attivo. Recupero dalla cronologia Git.

**Verificato:** suite completa prima **240/232/8** (totali/passati/falliti),
dopo **236/232/4**, con i quattro fallimenti principali invariati e nessun test
saltato. Build locale senza push riuscita; warning chunk >500 kB persistente.
Controllo dei riferimenti documentali e degli import/output del prototipo.
Log, riepilogo e inventario delle rimozioni sono nel
[pacchetto di verifica](../art/handoff-2026-10-20/README.md).

**Prestazioni:** nessuna modifica alle strategie del mondo principale e nessuna
nuova misura FPS/GPU. Il ritiro elimina i pacchetti del prototipo dalla nuova
build; non si attribuisce un guadagno FPS alla sola riduzione dei file.

**Riscontro dell'audit:** la soglia di visibilità acqua oltre 24 m del singolo
lago non viene propagata alla scena subacquea combinata; registrata come
limite da verificare/allineare, senza cambiare il runtime in questo intervento.

**Da fare:** quattro test principali, QA finale tempietto/cesto, baseline su
dispositivi target e confronto finale giostra: vedere lo stato del progetto.
Le modifiche locali preesistenti della cabina e gli altri asset estranei
non sono parte del riordino.
**Seguito:** i quattro test sono stati risolti nella successiva voce TEST-001;
gli altri lavori aperti restano nello stato corrente.

## Interventi precedenti ricostruiti dalle evidenze

Le voci seguenti rendono rintracciabile la soluzione iniziale del diario.
Non sono nuove esecuzioni delle prove né una ricostruzione completa di tutta
la storia del repository. La data del rapporto non equivale sempre alla data
del primo inserimento; per byte/hash/tier usare il registro e i manifest.

### 2026-10-20 · REC-004 · Cielo e giostra

- **Implementato:** stelle e nebulose ancorate a una camera con sola rotazione;
  nebulose sulla sfera celeste durante curve e inclinazioni.
- **Fonti:** commit `7c58fec`, [spaceSky.mjs](../src/spaceSky.mjs),
  [test del cielo](../test/spaceSky.test.mjs).
- **Verifica:** test del cielo compresi nella suite attuale; nessun benchmark
  prestazionale separato attribuito a questa voce.

### 2026-10-20 · REC-003 · Cabina contatti e sala informazioni

- **Implementato:** cabina residente nell'arrivo, modello Blender a scala 2,
  porta con fisica dinamica e due pulsanti nel mondo. Solo SALA INFORMAZIONI
  scarica il mondo e apre discesa/sala autonoma; MESSAGGIO resta bozza locale.
- **Costo/strategia:** modello unico economico, collisioni semplici separate;
  sala senza bootstrap, GLB o video del mondo. Dettagli nel registro.
- **Fonti e verifiche storiche:** [pacchetto cabina](../art/contact-booth-v01/README.md),
  [rapporto browser](../art/contact-booth-v01/runtime/browser-report.json) e
  riscontri integrati nella stessa cartella. Suite allora 228/236.
  Alcuni rapporti descrivono la prima versione autonoma, superata dall'integrazione.
- **Aperto:** invio del messaggio intenzionalmente disattivato; nessuna misura
  GPU su dispositivi reali dedotta da build e test.

### 2026-10-20 · REC-002 · Riduzione costo durante la giostra

- **Problema:** vista locale al 3% circa 20,5 FPS, 851 draw e 1.340.531 triangoli
  prima dell'intervento, nel browser integrato.
- **Soluzione:** massimo medium durante il giro, far nei tratti casa/lago;
  erba locale fino al 3% e assente in quota; carrelli da 38 a 7 mesh con
  10.096 triangoli invariati; posa zampe precalcolata.
- **Fonti:** [rapporto v1](../art/coaster-performance-v01/report.json),
  [rapporto v2](../art/coaster-performance-v02/report.json) e
  [storico](PERFORMANCE_HISTORY.md).
- **Verifica storica:** build riuscita, suite 216/224 con otto errori allora noti.
  Confronto completo finale e tempi online ancora da registrare. Percorso,
  risoluzione e collisioni della casa non sono stati ridotti da questa strategia.

### 2026-10-20 · REC-001 · Stato documentato di tempietto e cesto

- **Inserimento:** tempietto con far/medium/near e collider residente indipendente;
  cesto con GLB unico e raccolta del leccalecca originale. Date del primo
  inserimento non ricostruite qui: il 20 ottobre è la data dei rapporti finali.
- **Fonti:** [tempietto](../art/lynx-temple-v01/final-report.json),
  [cesto](../art/lollipop-basket-v01/final-report.json), manifest e sorgenti
  collegati dal registro asset.
- **Verificato nei rapporti:** export/authoring, test automatici e build locale.
  **Aperto:** QA finale combinata browser e prova touch reale del cesto.
  Non convertire questi pending in approvazioni sulla base di immagini parziali.

### 2026-10-04 · REC-000 · Cataloghi e LOD iniziali

- **Soluzione:** zone/collocazioni separate dai modelli; confini per il batching,
  bounds completi, fallback far e dettaglio opzionale di fontana e alveare.
  Successivamente il contratto è stato riutilizzato per il tempietto.
- **Costo dei due modelli iniziali:** da 320.462 a 20.673 triangoli e da
  10.386.900 a 886.684 byte all'avvio; nessuna equivalenza diretta con FPS.
- **Fonti:** [pipeline LOD](../art/world-lod/README.md),
  [verifica runtime 4–5 ottobre](../art/world-lod/runtime/README.md),
  [storico prestazioni](PERFORMANCE_HISTORY.md).
- **Limite conservato:** nessuno streaming completo della casa o occultamento
  automatico dei piani. I 19 contenuti della voce storica sono oggi 28.

## Modello per il prossimo intervento

Copiare il modello sopra le voci esistenti e sostituire i campi tra parentesi.
Per una modifica documentale compilare solo i campi applicabili.

```markdown
## YYYY-MM-DD · ID-STABILE · Titolo concreto

**Responsabile e revisione:** [collaboratore/AI, base, commit finale se esiste,
stato locale e vincoli rilevanti].
**Obiettivo e decisione:** [problema, comportamento atteso, scelta e motivo].
**Implementato:** [cosa è cambiato; prima/dopo; file e sistemi coinvolti].

**Contenuto/asset:** [aggiunta/sostituzione/rimozione; ID, radice, zona;
sorgente e provenienza/licenza; script export; GLB/manifest/SHA-256].
**Posa e fisica:** [unità, scala, origine, layout condiviso, bounds completi;
collider e disponibilità all'avvio; parti mobili/interazioni escluse dai batch].
**Costo e ciclo di vita:** [triangoli/byte/materiali/texture per tier, costo
residente e opzionale, collisioni; istanze/batch; effetti, frequenze, luci,
render target; chi aggiorna e chi libera risorse/listener/timer].

**Confronto prima/dopo:** [dispositivo/GPU/browser, revisione, viewport/buffer,
pixel ratio, camera/percorso, cache e tier; FPS/render CPU/draw/triangoli,
risorse e richieste; GPU solo se misurata con metodo esplicito; delta e limiti].
**Verificato:** [comandi, conteggi pass/fail, elenco nuovi o vecchi fallimenti;
avvio normale, viste review, interazioni/collisioni, desktop/touch;
link a report, campioni e immagini].
**Da verificare / problemi:** [prove non eseguite, regressioni, limiti].
**Documenti aggiornati:** [registro, stato e guide pertinenti].
**Prossimo passo e recupero:** [lavoro residuo, strategia di ripristino,
fallback o revisione recuperabile; evitare istruzioni distruttive generiche].
```
