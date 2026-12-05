import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { AnimationMixer, Texture, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkeleton } from 'three/addons/utils/SkeletonUtils.js';
import { BEAR_STRIDE_METRES, createBearWalk } from '../src/player/bearWalk.mjs';

const bytes = await readFile(new URL('../src/assets/models/player-bear.glb', import.meta.url));
const loader = new GLTFLoader();
loader.register(() => ({ name: 'GeometryOnlyImages', loadTexture: async () => new Texture() }));
const bear = await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');

function rig() {
  const model = cloneSkeleton(bear.scene);
  const mixer = new AnimationMixer(model);
  const idle = bear.animations.find(clip => clip.name.includes('Idle_Hold'));
  mixer.clipAction(idle).play();
  return { model, mixer, walk: createBearWalk(model) };
}

function poseAt(mixer, time) {
  mixer.setTime(time);
  mixer.update(0);
}

function toeZ(model, side) {
  model.updateWorldMatrix(true, true);
  return model.getObjectByName('toe' + side).getWorldPosition(new Vector3()).z;
}

function boneQuat(model, name) {
  return model.getObjectByName(name).quaternion.clone();
}

test('opposite stride phases put the feet on opposite sides', () => {
  const { model, mixer, walk } = rig();
  poseAt(mixer, 0.35);
  walk.update({ dt: 1.25, speed: BEAR_STRIDE_METRES, active: true });
  const ahead = toeZ(model, 'L') - toeZ(model, 'R');
  assert.ok(ahead > 0.15, 'The left foot leads at the first half-step');
  poseAt(mixer, 0.35);
  walk.update({ dt: 0.5, speed: BEAR_STRIDE_METRES, active: true });
  const behind = toeZ(model, 'L') - toeZ(model, 'R');
  assert.ok(behind < -0.15, 'The right foot leads half a cycle later');
  assert.ok(ahead * behind < 0);
});

test('a held paw stays on the idle pose while the free paw steps', () => {
  const { model, mixer, walk } = rig();
  poseAt(mixer, 0.35);
  const held = boneQuat(model, 'upper_armR');
  const fore = boneQuat(model, 'forearmR');
  const free = boneQuat(model, 'upper_armL');
  walk.update({
    dt: 1.25, speed: BEAR_STRIDE_METRES, active: true, arms: { L: true, R: false },
  });
  assert.ok(model.getObjectByName('upper_armR').quaternion.angleTo(held) < 1e-7);
  assert.ok(model.getObjectByName('forearmR').quaternion.angleTo(fore) < 1e-7);
  assert.ok(model.getObjectByName('upper_armL').quaternion.angleTo(free) > 0.05);
});

test('standing leaves the idle rotations in place', () => {
  const { model, mixer, walk } = rig();
  poseAt(mixer, 0.35);
  const names = ['thighL', 'thighR', 'footL', 'footR', 'upper_armL', 'forearmR'];
  const before = names.map(name => boneQuat(model, name));
  walk.update({ dt: 1.25, speed: BEAR_STRIDE_METRES, active: true });
  poseAt(mixer, 0.35);
  walk.update({ dt: 1, speed: 0, active: false });
  names.forEach((name, index) => {
    const drift = model.getObjectByName(name).quaternion.angleTo(before[index]);
    assert.ok(drift < 1e-3, name);
  });
});
