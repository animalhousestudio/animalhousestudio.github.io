# Pinguini psichedelici

[Sorgente Blender](Pinguini_psichedelici.blend) · [Manifest e verifica](manifest.json)

Prototipo di colonia ispirato alla silhouette del pinguino reale del
riferimento. Quattro individui di taglia leggermente diversa condividono mesh
e scheletro. Ogni materiale controlla manto, ventre, sfumatura del collo,
macchia auricolare e striscia del becco tramite maschere ai vertici.

| Scena Blender | Contenuto |
| --- | --- |
| **01 • Livree** | Ultravioletto, Mandarino, Acido e Iridescente. [Render](Livree_pinguini.png) |
| **02 • Fila indiana** | Con Spazio parte un ciclo di 18 secondi. Il gruppo segue una curva chiusa, rallenta, si allarga e torna in fila. Il passo alterna le zampe, con oscillazione di corpo, testa e pinne. [Render](Fila_indiana.png) |

La mesh è in metri, alta 1,144 m in posa neutra, con appoggio a Z=0 e
fronte verso −Y. Le luci, il fondale e i sassi appartengono alla collezione
di anteprima. I pinguini usano una mesh condivisa, sei ossa, uno slot
materiale per individuo e zero texture immagine.

## Riproduzione delle prove

Lanciare i comandi da questa cartella con Blender 5.2 nel PATH. Il primo
rigenera il sorgente, i render e il manifest. Il secondo riapre il file,
verifica i dati condivisi e valuta distanza tra i pinguini, appoggio e
continuità del ciclo.

```powershell
blender --background --factory-startup --threads 7 --python-exit-code 1 --python build_colony.py
blender --background Pinguini_psichedelici.blend --python-exit-code 1 --python verify_colony.py
```

## Integrazione nell'asteroide

Quattro file da cinque individui, sei solitari in giro e dieci fermi.
La fila dura circa 29 secondi prima di aprirsi e poi si ricompone. Da
fermi i pinguini possono guardarsi attorno, battere le pinne o fare
un breve salto con ricaduta. Le animazioni usano lo scheletro Blender.

[GLB](../../src/assets/models/props/penguin.glb) da 148.804 byte, con
2.748 triangoli, sei ossa e quattro palette ai vertici. L'export si
rigenera con `blender -b Pinguini_psichedelici.blend --python-exit-code 1 --python export_runtime.py`.
[Hash e conteggi](runtime-export.json).

Il batch animato e le ombre a terra impiegano al massimo due draw e
33.000 triangoli, fino a dodici individui in campo. Nessun costo
residente di mesh o pose prima che la camera si avvicini. Le misure
GPU sono da rilevare. I [test](../../test/penguinColony.test.mjs)
coprono i percorsi, le palette, il salto e il conteggio del batch.

Viste locali `?review&view=penguins`, `penguins-roam` e `penguins-hop`.
