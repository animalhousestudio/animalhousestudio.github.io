# Uomo dalla testa di capra · v01

Il personaggio sostituisce l'ospite di primitive accanto al monolite
([com'era](prima/monolith.png)) con una sola mesh scuoiata su un'armatura.
La testa è una capra bianca con muso lungo e affusolato, narici, labbro
superiore diviso, rima buccale, mandibola, arcata sopraccigliare e cresta
facciale modellati. Gli occhi laterali hanno l'iride ambra con pupilla
orizzontale rettangolare dentro una palpebra. Le orecchie pendono di lato
con la conca interna rosa. Completano la testa due corna avorio ad anelli
piegate all'indietro e un pizzetto in tre ciocche. Il pelo scende sul collo
fino al girocollo. Il corpo umano indossa una maglietta antracite con pieghe,
pantaloni da yoga blu notte con fascia ocra alle caviglie e scarpe scure.
Le mani hanno cinque dita. [Ritratto](dopo/ritratto.png) ·
[Figura intera](dopo/figura.png) · [Profilo](dopo/profilo.png).

Il [sorgente Blender](GoatMan_v01.blend) contiene la sola clip `Idle`
(96 fotogrammi a 30 fps, 3,2 s, in ciclo). Comprende respiro, spostamento
del peso tra le anche, rotazione e cenno del capo, uno scatto per ciascun
orecchio e braccia rilassate. La radice resta ferma. Le gambe sono risolte
in modo analitico, quindi le caviglie non si spostano: lo scarto massimo
registrato durante la generazione è 9 × 10⁻⁸ m.

## Confronto

| Costo dell'ospite | prima (primitive Three.js) | dopo (GLB v01) |
| --- | ---: | ---: |
| Byte del GLB | nessun file | 698.332 |
| Triangoli | 1.672, contati dalle geometrie | 11.914 |
| Mesh visibili / draw call per il corpo | 22 / 22 | 1 / 1 |
| Materiali / ossa | 7 / 0 | 1 / 22 |
| Texture | 0 | 1 JPEG 1024 × 1024 incorporato |
| Vertici | non misurato | 7.067 |

Le draw call della colonna "prima" contano una chiamata per mesh nel solo
passaggio colore. Le ombre e i tempi CPU/GPU in gioco non sono misurati per
nessuna delle due versioni.

In gioco, nella build sorgente locale (`?review&view=monolith`, browser
interno di Cursor, mediana di otto fotogrammi), staccare e riattaccare il
modello alla radice `ArrivalGoatMan` porta la scena da 914 a 915 chiamate e
da 1.173.274 a 1.185.188 triangoli: una chiamata e 11.914 triangoli in più.
[Accanto al monolite](dopo/monolith.png) · [Da vicino](dopo/in-gioco.png).

L'unico materiale è un Principled BSDF con l'[atlante](atlante.jpg) come
colore di base. L'occlusione ambientale per vertice (`COLOR_0`) lo moltiplica:
il GLTFLoader attiva i colori ai vertici da solo. Ogni parte è un loft
procedurale. Gli stessi parametri generano vertici, isola UV e pittura
dell'atlante, quindi i dettagli dipinti restano allineati al rilievo.
L'export usa +Y in alto, la figura guarda verso +Z glTF e l'origine è ai
piedi, in metri. La radice della scena è `GoatMan` e la mesh si chiama
`GoatMan_Body`. Per la scala del giardino basta, come per l'ospite attuale,
`1 / WORLD_SCALE` sulla radice.

Il [manifest](runtime-export.json) lega sorgente, atlante ed export con
SHA-256. Riporta conteggi, ossa, clip e ingombro a riposo.

| Misura a riposo | Valore |
| --- | ---: |
| Altezza con le corna | 1,8285 m |
| Ripartizione dei triangoli | testa 3.360 · occhi 560 · corna 832 · orecchie 672 · barba 294 · collo 224 · torso 1.500 · maniche 640 · braccia 720 · mani 1.160 · gambe 1.280 · scarpe 672 |

Gli [ingombri campionati](ingombri.json) comprendono tutti i vertici del GLB
su `Idle` a 60 Hz (193 campioni). La scatola va da (−0,2808; 0; −0,2093) a
(0,2684; 1,8312; 0,2106) m. La massima distanza da (0; 0,95; 0) è 0,9728 m.

Limiti visivi ancora presenti:

- le dita sono tubi semplici senza unghie;
- la cucitura tra il fondo del torso e le gambe resta visibile da dietro come
  una fascia;
- maniche e spalle sono ancora un po' imbottite;
- il pizzetto è rigido e non ha ossa proprie.

## Riproduzione

Il [generatore](build.py) costruisce con [geometria e atlante](model.py)
la mesh, il rig di 22 ossa e la clip. Poi salva il sorgente, esporta il GLB,
scrive il manifest e, con `--stills`, rende le tre immagini in `dopo/`
(Cycles su CPU). Il pacchetto non importa nulla da altre cartelle `art/`.
Dalla radice del repository, con Blender 5.2 e le dipendenze di Casa3D
installate, eseguire

```bash
~/.local/opt/blender-5.2/blender -b --factory-startup --python-exit-code 1 --python casa3d/art/goat-man-v01/build.py -- --stills
node casa3d/art/goat-man-v01/measure.mjs
```

Il generatore interrompe l'export se:

- i triangoli superano 12.000;
- un vertice ha più di quattro influenze;
- il GLB non contiene esattamente una mesh, un materiale, una texture e la
  sola clip `Idle`.

Lo script di misura verifica lo SHA-256 rispetto al manifest e ricontrolla
gli stessi conteggi, con la texture sostituita da un segnaposto. Controlla
anche che le punte delle scarpe guardino verso +Z prima di scrivere gli
ingombri.
