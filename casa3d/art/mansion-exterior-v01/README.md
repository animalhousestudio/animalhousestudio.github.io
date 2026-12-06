# Casa chiusa, esterno v01

Il GLB predefinito deriva dal [master Blender](casa-esterno-veranda-blu.blend)
della Casa Lince, esportato il 2 dicembre. Comprende la veranda provenzale,
le orecchie intarsiate, l'aggetto in laterizio, le tettoie in mattoni blu e
la cupola più alta con feritoia aperta. Le ante dell'ingresso e le chiusure sui
passaggi laterali sono solidi statici. La scala e il corrimano arrivano dal
modello Blender. Il citofono interattivo viene montato dal runtime. L'export
esclude la sua istantanea Blender e le 70 mesh della veranda precedente.

| Modello | Byte GLB | Triangoli GLB |
| --- | ---: | ---: |
| [Casa completa v10](../../src/assets/models/mansion-v10.glb) | 11.632.948 | 347.992 |
| Esterno precedente, riepilogo storico | 11.171.480 | 328.290 |
| Esterno in laterizio del 27 novembre | 14.314.588 | 337.967 |
| [Esterno corrente](../../src/assets/models/mansion-exterior-v01.glb) | 17.395.732 | 331.626 |

L'esterno corrente aggiunge 3.081.144 byte e riduce di 6.341 i triangoli prima
del batching rispetto all'esterno in laterizio del 27 novembre. Il GLB contiene
otto immagini, incluse due mappe dei laterizi. La cantina, le luci interne e l'ascensore
vengono montati nella casa percorribile d'archivio.

## Prova Lince in Blender

Undici tettoie condividono una finitura in laterizio blu derivata dalla
trama di fornace della facciata, con una texture incorporata di 512 × 384 px.
Comprendono sei tettoie delle finestre, il portale, il bovindo, i due
passaggi laterali e la finestra posteriore alta. La calotta è alta 3,431 m
sopra l'imposta a 25,8 m. [Vista complessiva](review/lince-cupola-tonda.jpg)
e [dettaglio delle tettoie](review/tettoie-mattoni-blu.jpg).
Eseguire `apply()` da [tettoie_fornace_blu.py](tettoie_fornace_blu.py) sulla
revisione con aggetto descritta sotto. SHA-256 del master usato per l'export
`6e62d2887072d82383f3dcd02b8d8a4136a0345e59d18707070d1e565ee10f1e`.
332.906 triangoli visibili renderizzabili in Blender.

Il primo piano sporge su una fascia in laterizio con mensole di cotto. Lo
sporto si riduce davanti alla tettoia e ai passaggi laterali. Per riprodurlo
sulla revisione con quattro persiane eseguire `apply()` da
[aggetto_primo_piano.py](aggetto_primo_piano.py).
[Facciata](review/lince-aggetto-primo-piano.jpg) e [vista dal basso](review/lince-aggetto-dal-basso.jpg).
SHA-256 prima della revisione delle tettoie `522b179367cd5f8b56d68cccebf4bcced045f135cb9c104ef3add1f62b6ec62e`.
341.693 triangoli visibili renderizzabili in Blender.

La revisione del 2 dicembre porta il piano frontale a due finestre. Ogni
finestra ha due ante su cardini, con telaio in noce e lamelle di rovere.
Il gatto poggia sul davanzale destro. Le orecchie hanno un intarsio a foglie
e una piccola losanga di vetro. [Facciata](review/lince-persiane.jpg) e
[vista dal basso](review/lince-persiane-dal-basso.jpg).

Per ottenere la geometria visibile dal primo modello Lince, eseguire
`apply()` da [lince_intarsi.py](lince_intarsi.py). SHA-256 prima del nuovo
aggetto `54b51e5d59367eb94770e8491390832ff71d5b64458abaa257b590415ab22bb1`.
Il conteggio valutato in Blender è di 343.959 triangoli visibili renderizzabili.

### Prima prova del primo dicembre

Il rigonfiamento inizia a quota 8,5 m. Le finestre, le cornici e l'edera
seguono i muri. Il cornicione passa dalla pianta ellittica a quella del
balcone. Due abbaini vetrati, i ciuffi metallici e le persiane inclinate
formano il profilo della lince. La cupola è più bassa.
[Vista frontale](review/casa-lince.jpg) e [vista dal basso](review/casa-lince-dal-basso.jpg).

Per riprodurre la revisione, eseguire `apply()` da [casa_lince.py](casa_lince.py)
sul master con SHA-256 `5c6513f32e0a679d93f5e7183817f16ab143ae40da774cefb9ce48d9db45b970`.
Il master Lince salvato ha SHA-256 `df72a112d4f90caf2a1f6aeec3d67a0d055c6f94691fccbefcc3b7512eaa8d1b`.
Le mesh visibili renderizzabili passano da 339.045 a 350.587 triangoli
valutati in Blender. L'export corrente include le revisioni successive.

## Rigenerazione

Dalla radice del repository, in Blender 5.2. Il sorgente rimane modificabile
e l'esportazione aggiorna il [manifest](manifest.json) con hash e inventario.

```powershell
blender -b casa3d/art/mansion-exterior-v01/casa-esterno-veranda-blu.blend --python-exit-code 1 --python casa3d/art/mansion-exterior-v01/export_exterior.py
```

In locale, `?review&view=house`, `house-entry`, `house-back`, `house-roof`
e `intercom`. Con `&mansion=v10` si apre la casa completa, percorribile
anche dopo una chiamata al videocitofono.

## Verifica dell'export corrente

La suite automatica supera 276 test e verifica che i gradini inclusi nel GLB coincidano con
il profilo percorribile e che le ante chiuse continuino a bloccare la capsula.
La prova visiva della build locale è a cura dell'utente.

## Confronto browser dell'esterno precedente

`node --test casa3d/test/*.test.mjs` supera 273 test. La build locale è
generata con `casa3d/deploy.ps1`. Lo [script browser](verify-browser.cjs)
usa Playwright ed Edge, impostabili con `PLAYWRIGHT_PATH` e `EDGE_PATH`.
Accetta l'URL locale della build e una directory di output.

La prova sulla build copre l'avvio con ATTERRA, due chiamate al citofono
con ante chiuse, i passaggi laterali con la capsula, la feritoia con 15
raggi e la riapertura delle ante nella v10 locale. In avvio viene richiesto
solo il GLB della variante selezionata. Nessun errore in console.

| Inquadratura | Draw v10 → esterno | Triangoli disegnati v10 → esterno |
| --- | ---: | ---: |
| [Facciata](review/front.jpg) | 777 → 561 | 1.127.364 → 1.102.544 |
| [Ingresso](review/entry.jpg) | 488 → 391 | 922.727 → 915.499 |
| [Retro](review/rear.jpg) | 907 → 721 | 1.377.769 → 1.353.895 |
| [Cupola](review/roof.jpg) | 493 → 404 | 998.878 → 982.817 |

L'indice fisico dell'intero mondo passa da 712.086 a 688.492 triangoli.
Le inquadrature sono prese a 960 × 580, in Edge con SwiftShader e
movimento ridotto. Sono conteggi dell'intero mondo disegnato, con gli
stessi preset di camera. Restano da misurare il frame time GPU e le
prestazioni su un telefono reale.
[Dati completi](review/browser.json) · [Risposta del citofono](review/intercom.jpg)

## Ritratto del citofono

Il ritratto attuale riusa il [render del gatto arancione](../mansion-v08/cat-Ginger.png).
Il riquadro di origine parte da (196, 142) e misura 245 × 245 px. È stato
ridimensionato a 128 × 128 px con interpolazione bicubica e salvato come
[`intercom-cat.jpg`](../../src/assets/textures/intercom-cat.jpg) con
System.Drawing. SHA-256 `dd57a999de6e80dfa0a6f93a069c24288158b16acbe0030e02a9c5bdf29670f8`.
La schermata storica sopra precede il ritratto. Lo [script browser](verify-browser.cjs)
controlla la risposta con il gatto e la riapertura nella v10.

## Revisione veranda e tegole

[`casa-esterno-veranda-blu.blend`](casa-esterno-veranda-blu.blend) è la copia
Blender con la veranda riallineata e le tegole in cinque sfumature blu.
La vista iniziale inquadra la veranda. La geometria sostituita è nella
collezione nascosta `Veranda precedente`. Plinto, scala e soglia sono quelli
della scena di partenza. La copia contiene anche le revisioni successive.
La tettoia d'ingresso e il ponte est hanno tegole sfalsate sulle due falde.
Le due mesh riusano i cinque materiali della scena. Lo script
[`tile_roofs.py`](tile_roofs.py) contiene l'operazione `apply_tiles()`.
SHA-256 dopo la posa delle tegole, prima della revisione dei raccordi
`2deee0bb3699547e1b04a7085eb052eaf1882caaa41409e384dca4ae1699de2f`.

```powershell
blender -b casa3d/art/mansion-exterior-v01/casa-esterno-revisione.blend --python-exit-code 1 -P casa3d/art/mansion-exterior-v01/revise_veranda.py -- casa3d/art/mansion-exterior-v01/casa-esterno-veranda-blu.blend
```

## Raccordi esterni e cupola aperta

Il [confronto prima e dopo](review/esterni-prima-dopo.jpg) mostra sei dettagli
della revisione salvata nel medesimo file. I sei davanzali seguono i rispettivi
stipiti. Il bovindo usa tre mensole in rovere, con vetri e traversi raccordati.
Le saette est appoggiano su due piastre sopra le tegole, i tiranti raggiungono
le travi e le saette ovest entrano nel rivestimento. La feritoia del telescopio
è aperta, con due bordi continui in bronzo. La doga sopra la voliera e le assi
attorno alla finestra est coprono due vecchi ritagli. La soglia anteriore e
i tre duplicati del balcone sono stati sistemati nello stesso intervento.

Dopo `tile_roofs.apply_tiles()`, eseguire `apply()` da
[`repair_exterior_joints.py`](repair_exterior_joints.py) una volta sulla
scena di revisione. SHA-256 della scena salvata
`393a0435439c0bd380e5cfadecf11627039748a984ba27e3adab5c8f43267015`.

## Veranda provenzale

La revisione del 27 novembre è nello stesso file Blender. Sulla facciata alta
è stata rimossa la tettoia della prima finestra a sinistra del balcone,
comprese le due staffe. La veranda ha sette campate su tre lati, infissi
salvia con sopraluce a ventaglio, zoccolo in mattoni e copertura bassa in
coppi. Il tavolino e le sedie occupano la fascia davanti alla scala.
[Vista della veranda](review/veranda-provenzale.jpg) e
[confronto della veranda e della finestra](review/veranda-provenzale-confronto.jpg).

Per riprodurla sulla revisione precedente eseguire `apply()` da
[`veranda_provenzale.py`](veranda_provenzale.py). Sette mesh raggruppano i
materiali della veranda. Il materiale opaco aggiunto usa colori ai vertici per
coppi, mattoni, tessuto e fiori. Nessuna nuova immagine. SHA-256 del file
verificato `f3e1863ccfa2b847cfb2d60db2debce14662c4b4a28e8054a1146de7f8bb4207`.

## Mattoni di fornace e balcone

Nel [modello in laterizio](review/casa-mattoni-fornace.jpg) una texture sRGB
incorporata, 512 × 384 px, copre le facce esterne dei due livelli curvi.
Le coordinate seguono il perimetro e mantengono la stessa quota delle fughe
fra le quattro facciate. Tre archi di mattoni in rilievo condividono la
finitura opaca della veranda. Il piano del balcone ha un salvia più caldo.

Le [quattro aperture frontali](review/balcone-fornace-confronto.jpg) hanno
interasse di 3,75 m, larghezza di 2,02 m e sommità a quota 21,65 m nel
modello. I vetri delle portefinestre centrali iniziano a 17,26 m e quelli
delle finestre laterali a 18,13 m. Le due coppie riusano le rispettive mesh.
Per riprodurre la revisione, eseguire `apply()` da
[`mattoni_fornace.py`](mattoni_fornace.py) sul modello con veranda provenzale.
SHA-256 della scena salvata
`2ed941910cef98266da86666dc841b3b35f76d4b3b9f12b31824dd2fa808c693`.
