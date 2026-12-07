# Uomo dalla testa d'orso · v01

Secondo ospite accanto al monolite, vicino all'[uomo capra](../goat-man-v01/README.md).
Più basso (1,60 m) e più grasso: pancia sporgente, fianchi e cosce larghi,
braccia più spesse. Indossa una maglietta nera, pantaloncini da basket rossi
larghi fin sopra il ginocchio con banda laterale e orlo bianchi, calzettoni
bianchi a righe rosse e scarpe bianche. La testa d'orso è grande e minacciosa:
pelo marrone scuro, arcate sopraccigliari aggrottate e scure, occhi piccoli
rosso-arancio infossati, pieghe del ringhio sul muso, naso nero e bocca aperta
con gengive, incisivi e quattro canini modellati. Le orecchie sono piccole e
tonde. [Figura intera](dopo/figura.png) · [Profilo](dopo/profilo.png) ·
[Ritratto](dopo/ritratto.png) · [Testa di fronte](dopo/testa-fronte.png).

Il pacchetto è un fork di `goat-man-v01`: stesso costruttore a loft, stesso
rig di 22 ossa e stessa clip `Idle` (96 fotogrammi a 30 fps, 3,2 s, in ciclo).
La testa (`Head` in [model.py](model.py)) è nuova. Il corpo è modellato sulle
proporzioni della capra e poi passa per `fatten()`, una deformazione continua
applicata sia ai vertici sia alle ossa. La deformazione allarga fianchi e
cosce, spinge avanti la pancia e scala tutto a `HEIGHT_SCALE = 0.91`.
`HEAD_SIZE = 1.25` ingrandisce la testa attorno all'attacco del collo.
Lo scarto massimo delle caviglie durante `Idle` è 9 × 10⁻⁸ m.

| Costo | goat-man v01 | bear-man v01 |
| --- | ---: | ---: |
| Byte del GLB | 698.332 | 625.868 |
| Triangoli | 11.914 | 11.060 |
| Vertici | 7.067 | 6.561 |
| Mesh / materiali / texture / ossa | 1 / 1 / 1 / 22 | 1 / 1 / 1 / 22 |

| Parte | Triangoli |
| --- | ---: |
| testa · occhi · orecchie · canini | 3.360 · 560 · 448 · 240 |
| collo · torso · maniche · braccia · mani | 224 · 1.500 · 640 · 720 · 1.160 |
| gambe (pantaloncini, polpacci, calzettoni) · scarpe | 1.536 · 672 |

Gli [ingombri campionati](ingombri.json) coprono tutti i vertici su `Idle`
a 60 Hz: da (−0,333; 0; −0,178) a (0,325; 1,600; 0,186) m, distanza massima
0,842 m da (0; 0,82; 0). Export con +Y in alto, figura verso +Z glTF,
origine ai piedi, in metri. Radice `BearMan`, mesh `BearMan_Body`.

## Riproduzione

Dalla radice del repository, con Blender 5.2 e le dipendenze di Casa3D:

```bash
~/.local/opt/blender-5.2/blender -b --factory-startup --python-exit-code 1 --python casa3d/art/bear-man-v01/build.py -- --stills
node casa3d/art/bear-man-v01/measure.mjs
```

Gli stessi controlli della capra interrompono l'export: al massimo 12.000
triangoli, quattro influenze per vertice, una sola mesh, un materiale, una
texture e la sola clip `Idle`.

## In gioco

`arrival-bear-man` sta 0,75 m oltre la capra rispetto al monolite e 1 m
indietro, fuori dal vialetto di pietre. Fotogrammi resi dalla build locale:
[dall'atterraggio, senza parametri nell'URL](dopo/arrivo.jpg) ·
[dal vialetto](dopo/in-gioco.jpg).

Limiti visivi: i canini sono coni semplici. Polpacci e braccia hanno la pelle
umana della capra. Il muso resta un po' lungo per un orso.
