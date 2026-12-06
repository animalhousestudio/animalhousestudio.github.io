import { MathUtils, Quaternion, Vector3 } from 'three';
import { BEAR_SCALE } from '../rooms/layout.mjs';
import { BEAR_STRIDE_METRES } from './bearWalk.mjs';

const samples = 16;
export const BEAR_GALLOP_DROP = .67;
export const BEAR_EYE_FORWARD = .291 * BEAR_SCALE;
const up = new Vector3(0, 1, 0);

// Sample the four two-bone chains once. Gameplay interpolates local rotations.
export function createBearGallop(model) {
  const spine = model.getObjectByName('spine_01');
  const chains = [];
  for (const side of ['L','R']) for (const front of [true,false]) {
    const names = front ? ['upper_arm','forearm','hand'] : ['thigh','shin','foot'];
    chains.push({front, sign: side === 'L' ? 1 : -1,
      bones: names.map(name => model.getObjectByName(name + side))});
  }
  const bones = [spine, ...chains.flatMap(chain => chain.bones)];
  const rest = bones.map(b => b.quaternion.clone());
  const previous = rest.map(q => q.clone());
  const frame = model.getWorldQuaternion(new Quaternion());
  const scale = model.getWorldScale(new Vector3()).y;
  const position = bone => bone.getWorldPosition(new Vector3());
  function rotate(bone, world) {
    bone.quaternion.copy(bone.parent.getWorldQuaternion(new Quaternion()).invert().multiply(world));
  }
  function aim(bone, toward) {
    const q = bone.getWorldQuaternion(new Quaternion());
    rotate(bone, q.premultiply(new Quaternion().setFromUnitVectors(up.clone().applyQuaternion(q),toward.normalize())));
  }
  const soleFrames = new Map(chains.filter(c=>!c.front).map(c=>[c.bones[2],c.bones[2].getWorldQuaternion(new Quaternion())]));
  const poses = [];
  for (let i=0; i<samples; i++) {
    bones.forEach((b,j) => b.quaternion.copy(rest[j]));
    const tilt = new Quaternion().setFromAxisAngle(new Vector3(1,0,0).applyQuaternion(frame),1.32);
    rotate(spine,spine.getWorldQuaternion(new Quaternion()).premultiply(tilt));
    for (const {front, sign, bones:[upper,lower,end]} of chains) {
      const phase = i/samples*2*Math.PI + (sign < 0 ? Math.PI : 0) + (front ? Math.PI : 0);
      const base = position(upper), joint = position(lower), tip = position(end);
      const target = model.localToWorld(new Vector3(sign*(front ? .24 : .19),
        BEAR_GALLOP_DROP + (front?.09:.14) + (front ? .32 : .20)*Math.max(0,Math.sin(phase)),
        (front ? 1.02 : -.13) + .27*Math.cos(phase)));
      const axis = target.sub(base), length = axis.length(); axis.normalize();
      const a = base.distanceTo(joint), b = joint.distanceTo(tip);
      const reach = MathUtils.clamp(length,Math.abs(a-b)+.001*scale,a+b-.001*scale);
      const along = (a*a-b*b+reach*reach)/(2*reach);
      const bend = new Vector3(sign*.12,0,front?-1:1).applyQuaternion(frame);
      bend.addScaledVector(axis,-bend.dot(axis)).normalize();
      const elbow = axis.clone().multiplyScalar(along).addScaledVector(bend,Math.sqrt(Math.max(0,a*a-along*along)));
      aim(upper,elbow.clone());
      aim(lower,axis.multiplyScalar(reach).sub(elbow));
      if (front) rotate(end,frame.clone().multiply(new Quaternion().setFromAxisAngle(new Vector3(1,0,0),Math.PI/2)));
      else rotate(end,soleFrames.get(end));
    }
    poses.push(bones.map(b => b.quaternion.clone()));
  }
  bones.forEach((b,j) => b.quaternion.copy(rest[j]));
  const target = new Quaternion();
  let cycle = 0, applied = false;
  return {
    reset(){ if (applied) bones.forEach((b,i)=>b.quaternion.copy(previous[i])); applied=false; },
    update(dt, speed, amount) {
      if (!amount) return;
      cycle = (cycle + speed*dt/BEAR_STRIDE_METRES)%2;
      bones.forEach((bone,j)=>{
        const front = j>0 && chains[Math.floor((j-1)/3)].front;
        const t = (front ? cycle/2 : cycle%1)*samples;
        const index = Math.floor(t)%samples;
        previous[j].copy(bone.quaternion);
        target.slerpQuaternions(poses[index][j],poses[(index+1)%samples][j],t%1);
        bone.quaternion.slerp(target,amount);
      });
      applied=true;
    },
  };
}
