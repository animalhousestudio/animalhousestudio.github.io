import { MathUtils, Quaternion, Vector3 } from 'three';

// Metres per full left-right cycle. The idle clip only breathes.
export const BEAR_STRIDE_METRES = 4.65;
const MIN_SPEED = 0.35;
const THIGH_SWING = 0.32;
const SHIN_LIFT = 0.39;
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
export function createRestingLeftArm(model) {
  const up = new Vector3(0, 1, 0);
  const chain = ['upper_armL', 'forearmL', 'handL'].map(name => model.getObjectByName(name));
  const directions = [new Vector3(.20,-1,-.04), new Vector3(.03,-1,.27), new Vector3(0,-1,.20)];
  const modelFrame = model.getWorldQuaternion(new Quaternion());
  const rest = chain.map(bone => bone.quaternion.clone());
  const pose = chain.map((bone, i) => {
    const frame = bone.getWorldQuaternion(new Quaternion());
    const aim = new Quaternion().setFromUnitVectors(up.clone().applyQuaternion(frame), directions[i].normalize().applyQuaternion(modelFrame));
    bone.quaternion.copy(bone.parent.getWorldQuaternion(new Quaternion()).invert().multiply(aim).multiply(frame));
    return bone.quaternion.clone();
  });
  let active = true;
  const arm = {
    apply() { chain.forEach((bone, i) => bone.quaternion.copy(pose[i])); active = true; },
    reset() { if (active) chain.forEach((bone, i) => bone.quaternion.copy(rest[i])); active = false; },
  };
  arm.reset();
  return arm;
}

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
  for (const leg of legs) {
    for (const bone of [leg.thigh, leg.shin, leg.foot, leg.toe, leg.upper, leg.fore]) {
      if (bone) leg.rest.set(bone, bone.quaternion.clone());
    }
  }
  let cycle = 0; // Two leg cycles per arm cycle.
  let amount = 0;
  const left = legs.find(leg => leg.side === 'L');
  const runningPose = left?.upper && left.fore ? {
    upper: left.upper.quaternion.clone(), fore: left.fore.quaternion.clone(),
  } : null;

  function remember(leg) {
    for (const [bone, rest] of leg.rest) rest.copy(bone.quaternion);
  }

  function restore(leg, posedArms) {
    for (const [bone, rest] of leg.rest) {
      if (posedArms && (bone === leg.upper || bone === leg.fore)) continue;
      bone.quaternion.copy(rest);
    }
  }

  return {
    prepare() {
      // Exercise the first stride while standing still, then restore every joint.
      this.update({ dt: 1 / 30, speed: BEAR_STRIDE_METRES, active: true,
        posedArms: true, arms: { L: true, R: 'carry' } });
      for (const leg of legs) restore(leg, false);
      amount = cycle = 0;
    },
    update({ dt = 0, speed = 0, active = false, posedArms = false, arms = { L: true, R: true } } = {}) {
      const moving = active && speed > MIN_SPEED;
      const wasIdle = amount < 0.001;
      amount = MathUtils.damp(amount, moving ? 1 : 0, 8, Math.max(0, dt));
      if (moving) cycle = (cycle + speed * Math.max(0, dt) / BEAR_STRIDE_METRES) % 2;
      const driven = { L: false, R: false };
      if (amount < 0.001) {
        if (!wasIdle) for (const leg of legs) restore(leg, posedArms);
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
          const carry = arms[leg.side] === 'carry';
          const phase = cycle * Math.PI + leg.offset * 2 * Math.PI;
          const paw = -Math.sin(phase) * (carry ? .22 : 1);
          let shoulder = paw * ARM_SWING;
          let elbow = -paw * FORE_SWING;
          // Start from the hanging arm. The elbow follows the shoulder a little later.
          if (posedArms && !carry && leg.side === 'L' && runningPose) {
            leg.upper.quaternion.slerp(runningPose.upper, .80 * amount);
            leg.fore.quaternion.slerp(runningPose.fore, .80 * amount);
            shoulder = paw * .28;
            elbow = Math.sin(phase - .38) * .24;
          }
          pitch(leg.upper, posedArms ? leg.upper.quaternion : leg.rest.get(leg.upper), shoulder, amount);
          pitch(leg.fore, posedArms ? leg.fore.quaternion : leg.rest.get(leg.fore), elbow, amount);
          driven[leg.side] = true;
        }
      }
      return driven;
    },
  };
}
