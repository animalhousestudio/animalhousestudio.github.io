import { Box3, Vector3 } from 'three';
import { BEAR_MAN_PLACEMENT } from './arrivalLayout.mjs';
import { createIdleGuest } from './idleGuest.mjs';
import { GOAT_MAN_MODEL_SCALE } from './goatHeadMan.mjs';

const MODEL_HEIGHT = 1.6004; // Soles to ear tips over the Idle cycle.
// The goat's scale keeps the authored height ratio of the pair (1.60 m against 1.83 m).
export const BEAR_MAN_MODEL_SCALE = GOAT_MAN_MODEL_SCALE;
// Metres in the model frame, from art/bear-man-v01/ingombri.json over every Idle frame.
export const BEAR_MAN_CULL_CENTRE = Object.freeze([0, .82, 0]);
export const BEAR_MAN_CULL_RADIUS = .9;

const bear = createIdleGuest({
  name: 'ArrivalBearMan',
  visualName: 'BearManVisual',
  stateKey: 'bearMan',
  asset: 'bear-man',
  label: 'Uomo orso',
  placement: BEAR_MAN_PLACEMENT,
  scale: BEAR_MAN_MODEL_SCALE,
  height: MODEL_HEIGHT,
  hull: [.6, .38],
  bounds: new Box3(new Vector3(-.35, 0, -.2), new Vector3(.34, 1.62, .2)),
  cullCentre: BEAR_MAN_CULL_CENTRE,
  cullRadius: BEAR_MAN_CULL_RADIUS,
});

export const addBearHeadMan = bear.add;
export const attachBearManModel = bear.attach;
export const updateBearHeadMan = bear.update;
