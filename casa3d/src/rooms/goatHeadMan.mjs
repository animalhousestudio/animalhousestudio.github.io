import { Box3, Vector3 } from 'three';
import { GOAT_HEAD_MAN_PLACEMENT } from './arrivalLayout.mjs';
import { EYE_HEIGHT } from './layout.mjs';
import { createIdleGuest, IDLE_CLIP, IDLE_PERIOD } from './idleGuest.mjs';

export const GOAT_IDLE_CLIP = IDLE_CLIP;
export const GOAT_IDLE_PERIOD = IDLE_PERIOD;
const MODEL_HEIGHT = 1.8312; // Soles to horn tips over the Idle cycle.
// Eye centre over Idle is 1.633–1.641 m in the GLB. The approach stones
// stand about 9 cm above the soil where the goat is planted.
export const GOAT_MAN_MODEL_SCALE = (EYE_HEIGHT + .085) / 1.637;
// Metres in the model frame, from art/goat-man-v01/ingombri.json over every Idle frame.
export const GOAT_MAN_CULL_CENTRE = Object.freeze([0, .95, 0]);
export const GOAT_MAN_CULL_RADIUS = 1.05;

const goat = createIdleGuest({
  name: 'ArrivalGoatMan',
  visualName: 'GoatManVisual',
  stateKey: 'goatMan',
  asset: 'goat-man',
  label: 'Uomo capra',
  placement: GOAT_HEAD_MAN_PLACEMENT,
  scale: GOAT_MAN_MODEL_SCALE,
  height: MODEL_HEIGHT,
  hull: [.5, .36],
  bounds: new Box3(new Vector3(-.32, 0, -.25), new Vector3(.31, 1.88, .25)),
  cullCentre: GOAT_MAN_CULL_CENTRE,
  cullRadius: GOAT_MAN_CULL_RADIUS,
});

export const addGoatHeadMan = goat.add;
export const attachGoatManModel = goat.attach;
export const updateGoatHeadMan = goat.update;
