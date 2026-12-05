import { MathUtils, Quaternion, Vector3 } from 'three';

// Metres for one full left-right cycle. Walking is 7.6 m/s, so this period
// is about half a second; a shorter stride flickers. The idle clip only breathes.
export const BEAR_STRIDE_METRES = 3.45;
const MIN_SPEED = 0.35;
const THIGH_SWING = 0.42;
const SHIN_LIFT = 0.55;
const TOE_LIFT = 0.18;
const ARM_SWING = 0.34;
const FORE_SWING = 0.42;

const pitchAxis = new Vector3(1, 0, 0);
const extra = new Quaternion();
const posed = new Quaternion();

function pitch(bone, idle, angle, amount) {
  if (!bone) return;
  extra.setFromAxisAngle(pitchAxis, angle);
  posed.copy(idle).multiply(extra);
  bone.quaternion.copy(idle).slerp(posed, amount);
}

// The mixer skips a track whose value did not change, so a posed bone is not
// restored on the next frame. Keep the last unposed rotation and blend to it.
export function createBearWalk(model) {
  const legs = ['L', 'R'].map((side, index) => ({
    side,
    offset: index * 0.5,
    thigh: model.getObjectByName('thigh' + side),
    shin: model.getObjectByName('shin' + side),
    foot: model.getObjectByName('foot' + side),
    toe: model.getObjectByName('toe' + side),
    upper: model.getObjectByName('upper_arm' + side),
    fore: model.getObjectByName('forearm' + side),
    rest: new Map(),
  })).filter(leg => leg.thigh && leg.shin && leg.foot);
  const bonesOf = leg => [leg.thigh, leg.shin, leg.foot, leg.toe, leg.upper, leg.fore];
  let cycle = 0;
  let amount = 0;

  function remember(leg) {
    for (const bone of bonesOf(leg)) {
      if (!bone) continue;
      const rest = leg.rest.get(bone);
      if (rest) rest.copy(bone.quaternion);
      else leg.rest.set(bone, bone.quaternion.clone());
    }
  }

  function restore(leg) {
    for (const bone of bonesOf(leg)) {
      const rest = bone && leg.rest.get(bone);
      if (!rest) continue;
      bone.quaternion.copy(rest);
    }
  }

  return {
    update({ dt = 0, speed = 0, active = false, arms = { L: true, R: true } } = {}) {
      const moving = active && speed > MIN_SPEED;
      const wasIdle = amount < 0.001;
      amount = MathUtils.damp(amount, moving ? 1 : 0, 8, Math.max(0, dt));
      if (moving) cycle = (cycle + speed * Math.max(0, dt) / BEAR_STRIDE_METRES) % 1;
      const driven = { L: false, R: false };
      if (amount < 0.001) {
        if (wasIdle) for (const leg of legs) remember(leg);
        else for (const leg of legs) restore(leg);
        return driven;
      }
      if (wasIdle) for (const leg of legs) remember(leg);
      for (const leg of legs) {
        const lift = Math.sin((cycle + leg.offset) * Math.PI * 2);
        const raised = Math.max(0, lift);
        const thigh = lift * THIGH_SWING;
        const shin = raised * SHIN_LIFT;
        pitch(leg.thigh, leg.rest.get(leg.thigh), thigh, amount);
        pitch(leg.shin, leg.rest.get(leg.shin), shin, amount);
        pitch(leg.foot, leg.rest.get(leg.foot), -(thigh * 0.65 + shin * 0.45), amount);
        pitch(leg.toe, leg.rest.get(leg.toe), raised * TOE_LIFT, amount);
        if (arms[leg.side] !== false && leg.upper && leg.fore) {
          const paw = -lift;
          pitch(leg.upper, leg.rest.get(leg.upper), paw * ARM_SWING, amount);
          pitch(leg.fore, leg.rest.get(leg.fore), -paw * FORE_SWING, amount);
          driven[leg.side] = true;
        }
      }
      return driven;
    },
  };
}
