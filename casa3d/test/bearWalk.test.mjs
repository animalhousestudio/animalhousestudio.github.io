import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { AnimationMixer, Group, PerspectiveCamera, Raycaster, Texture, Vector2, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkeleton } from 'three/addons/utils/SkeletonUtils.js';
import { BEAR_STRIDE_METRES, createRestingLeftArm, createBearWalk } from '../src/player/bearWalk.mjs';
import { BEAR_EYE_FORWARD, BEAR_GALLOP_DROP, createBearGallop } from '../src/player/bearGallop.mjs';
import { SPRINT_BODY_SETBACK, SPRINT_EYE_HEIGHT, createBearSprintCamera } from '../src/player/bearSprintCamera.mjs';
import { attachOpenBearPaws } from '../src/player/openBearPaws.mjs';
import { Player } from '../src/player/movement.js';
import { WALKING_DEFAULTS, WORLD_SPRINT } from '../src/player/walkingDefaults.mjs';
import { createMovementIntro } from '../src/ui/explorationHud.mjs';

import { createCoasterPaws } from '../src/player/coasterPaws.mjs';
import { BEAR_SCALE, EYE_HEIGHT } from '../src/rooms/layout.mjs';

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

test('posing the open paws preserves the authored arm roll', () => {
  for (const aspect of [360 / 800, 16 / 9]) {
    const { model, mixer } = rig();
    const body = new Group();
    body.add(model);
    poseAt(mixer, 0);
    const bones = ['upper_armL', 'upper_armR', 'forearmL', 'forearmR'].map(name => model.getObjectByName(name));
    const rest = bones.map(bone => bone.quaternion.clone());
    createCoasterPaws(model, { relaxed: true }).apply(body, { L: true, R: true }, aspect);
    bones.forEach((bone, i) => assert.ok(bone.quaternion.angleTo(rest[i]) < Math.PI / 2, bone.name));
  }
});

test('arms complete one running swing for two cycles of the feet', () => {
  const {model, mixer, walk} = rig();
  poseAt(mixer,0);
  const arm = createRestingLeftArm(model);
  arm.apply();
  const wrist = model.getObjectByName('handL');
  const idle = wrist.getWorldPosition(new Vector3());
  assert.ok(idle.y < 1.15 && idle.x > .32);
  function step(dt) {
    arm.apply();
    walk.update({ dt, speed: BEAR_STRIDE_METRES, active: true, arms: {L:true,R:false}, posedArms:true });
    return {hand:wrist.getWorldPosition(new Vector3()), foot:toeZ(model,'L')};
  }
  const first = step(4.5), second = step(1), third = step(1);
  assert.ok(first.hand.distanceTo(idle) > .20);
  assert.ok(first.hand.distanceTo(second.hand) > .12);
  assert.ok(first.hand.distanceTo(third.hand) < .001);
  assert.ok(Math.abs(first.foot-second.foot) < .001);
});
test('the upright left paw swings into the lower half of a level view', () => {
  const { model, mixer, walk } = rig();
  const body = new Group();
  body.add(model);
  body.scale.setScalar(BEAR_SCALE);
  poseAt(mixer, 0);
  const arm = createRestingLeftArm(model);
  const paw = attachOpenBearPaws(model).open.L;
  const eye = new PerspectiveCamera(75, 1, .1, 4000);
  eye.position.set(0, EYE_HEIGHT, BEAR_EYE_FORWARD);
  eye.lookAt(0, EYE_HEIGHT, 1);
  eye.updateMatrixWorld();
  const vertex = new Vector3();
  for (const aspect of [16 / 9, 360 / 800]) {
    eye.aspect = aspect;
    eye.updateProjectionMatrix();
    let peak = -Infinity;
    for (let frame = 0; frame < 180; frame++) {
      mixer.update(1 / 60);
      arm.apply();
      walk.update({ dt: 1 / 60, speed: WORLD_SPRINT.walkSpeed, active: true, posedArms: true });
      paw.updateWorldMatrix(true, true);
      paw.traverse(mesh => {
        if (!mesh.isMesh) return;
        const vertices = mesh.geometry.attributes.position;
        for (let i = 0; i < vertices.count; i++) {
          vertex.fromBufferAttribute(vertices, i).applyMatrix4(mesh.matrixWorld).project(eye);
          if (Math.abs(vertex.x) <= 1 && Math.abs(vertex.z) <= 1) peak = Math.max(peak, vertex.y);
        }
      });
    }
    assert.ok(peak <= 0 && peak > -.5, `Paw apex at ${peak} for aspect ${aspect}`);
  }
});

test('sprint brings forepaws to the ground in front of hind feet and restores the standing rig', () => {
  const {model,mixer} = rig();
  poseAt(mixer,0);
  const position = name => model.getObjectByName(name).getWorldPosition(new Vector3());
  const standing = position('handL');
  const gallop = createBearGallop(model);
  const low = {L:Infinity,R:Infinity}, high = {L:0,R:0};
  for(let i=0;i<240;i++) {
    gallop.reset();
    gallop.update(1/60,BEAR_STRIDE_METRES,1);
    for(const side of ['L','R']) {
      const paw=position('hand'+side), foot=position('foot'+side);
      assert.ok(paw.z>foot.z);
      low[side]=Math.min(low[side],paw.y-BEAR_GALLOP_DROP);
      high[side]=Math.max(high[side],paw.y-BEAR_GALLOP_DROP);
    }
  }
  for(const side of ['L','R']) assert.ok(low[side]<.12 && high[side]>.23);
  gallop.reset();
  gallop.update(1/60,0,0);
  assert.ok(position('handL').distanceTo(standing)<1e-6);
});

test('landing unlocks looking, walking and running in order even with forward and run held', () => {
  const intro = createMovementIntro();
  assert.ok(intro.canWalk && intro.canRun);
  intro.start();
  const player = new Player(new PerspectiveCamera(), null, {
    ...WALKING_DEFAULTS, groundSprint: WORLD_SPRINT, groundHeightAt: () => 0,
  });
  player.setPosition(new Vector3(0, EYE_HEIGHT, 0));
  player.setMoveState({ forward: true, run: true });
  const step = () => {
    player.update(.05, [], intro);
    intro.advance(.05);
  };
  player.rotateView(45, 0);
  assert.notEqual(player.yaw, 0);
  assert.match(intro.hint('keyboard'), /destro/);
  assert.match(intro.hint('gamepad'), /destra/);
  assert.match(intro.hint('touch'), /dito/);
  for (let i = 0; i < 69; i++) step();
  assert.equal(player.getPosition().length(), EYE_HEIGHT);
  assert.equal(player.sprintBlend, 0);
  for (let i = 0; i < 10; i++) step();
  assert.match(intro.hint('keyboard'), /WASD/);
  assert.ok(Math.abs(player.velocity.length() - 6) < 1e-6);
  assert.equal(player.sprintBlend, 0);
  for (let i = 0; i < 100; i++) step();
  assert.match(intro.hint('gamepad'), /R1/);
  assert.equal(player.sprintBlend, 1);
  assert.ok(Math.abs(player.velocity.length() - 13.68) < 1e-6);
  for (let i = 0; i < 40; i++) step();
  assert.equal(intro.hint('keyboard'), '');
  assert.ok(intro.canWalk && intro.canRun);
});

test('outdoor sprint ramps to 20% above the original speed and returns to idle without drift', () => {
  const player = new Player(new PerspectiveCamera(), null, {
    ...WALKING_DEFAULTS, groundSprint: WORLD_SPRINT, groundHeightAt: () => 0,
  });
  player.setPosition(new Vector3(0, EYE_HEIGHT, 0));
  const dt = 1 / 120;
  const step = frames => { for (let i = 0; i < frames; i++) player.update(dt); };
  step(1);
  player.setMoveState({ forward: true, run: true });
  step(30);
  assert.ok(player.sprintBlend > 0 && player.sprintBlend < .3);
  assert.ok(player.velocity.z > WORLD_SPRINT.walkSpeed);
  step(100);
  assert.ok(player.sprintBlend < .8, 'The player is still easing into the sprint after one second');
  step(75);
  const oldRunSpeed = WALKING_DEFAULTS.speed * WALKING_DEFAULTS.runMultiplier;
  assert.ok(Math.abs(player.velocity.z - oldRunSpeed * 1.2) < 1e-9);
  assert.equal(player.sprintBlend, 1);
  player.setMoveState({ forward: false, run: false });
  const stop = player.getPosition();
  step(60);
  assert.ok(player.sprintBlend > .5 && player.sprintBlend < 1);
  assert.ok(player.getPosition().distanceTo(stop) < 1e-9);
  step(121);
  assert.equal(player.sprintBlend, 0);
});

test('the first-person sprint keeps the near plane clear throughout the transition and preserves free look', () => {
  const { model, mixer } = rig();
  const body = new Group();
  body.add(model);
  body.scale.setScalar(BEAR_SCALE);
  poseAt(mixer, 0);
  const gallop = createBearGallop(model);
  const eye = new PerspectiveCamera(75, 16 / 9, .1, 4000);
  const camera = createBearSprintCamera(eye);

  eye.position.set(0, EYE_HEIGHT, BEAR_EYE_FORWARD);
  const ray = new Raycaster();
  const hitPoint = new Vector3();
  const torso = model.getObjectByName('Body_Bear_Fur');

  const skinnedMeshes = part => {
    const meshes = [];
    part.traverse(node => { if (node.isSkinnedMesh) meshes.push(node); });
    return meshes;
  };
  const torsoMeshes = skinnedMeshes(torso);
  function viewAt(pitch, blend) {
    eye.lookAt(eye.position.clone().add(new Vector3(0, Math.sin(pitch), Math.cos(pitch))));
    return camera.update(blend);
  }
  for (const blend of [.05, .1, .2, .3, .4, .5, .6, .8, 1]) {
    gallop.reset();
    gallop.update(.07, BEAR_STRIDE_METRES, blend);
    body.position.y = -BEAR_GALLOP_DROP * BEAR_SCALE * blend;
    body.position.z = -SPRINT_BODY_SETBACK * blend;
    body.updateMatrixWorld(true);
    for (const mesh of torsoMeshes) mesh.computeBoundingSphere();
    for (const pitch of [-85, -65, -45, 0]) {
      const view = viewAt(pitch * Math.PI / 180, blend);
      assert.ok(view.quaternion.angleTo(eye.quaternion) < 1e-7);
      assert.equal(view.position.z, eye.position.z);
      assert.equal(view.position.x, eye.position.x);
      assert.ok(Math.abs(view.position.y - (EYE_HEIGHT + (SPRINT_EYE_HEIGHT - EYE_HEIGHT) * blend * blend)) < 1e-7);
      for (const y of [-.85, 0, .85]) for (const x of [-.65, 0, .65]) {
        ray.setFromCamera(new Vector2(x, y), view);
        const [hit] = ray.intersectObjects(torsoMeshes, false);
        if (hit) {
          assert.ok(-view.worldToLocal(hitPoint.copy(hit.point)).z >= view.near,
            `The near plane clips the bear at blend ${blend}, pitch ${pitch}, screen (${x}, ${y})`);
        }
      }
    }
  }
  assert.equal(viewAt(0, 0), eye);
});

test('each forepaw reaches into the bottom of the level first-person view on desktop and portrait', () => {
  const { model, mixer } = rig();
  const body = new Group();
  body.add(model);
  body.scale.setScalar(BEAR_SCALE);
  body.position.set(0, -BEAR_GALLOP_DROP * BEAR_SCALE, -SPRINT_BODY_SETBACK);
  poseAt(mixer, 0);
  const gallop = createBearGallop(model);
  const paws = attachOpenBearPaws(model);
  const eye = new PerspectiveCamera(75, 1, .1, 4000);
  eye.position.set(0, EYE_HEIGHT, BEAR_EYE_FORWARD);
  eye.lookAt(0, EYE_HEIGHT, 1);
  const camera = createBearSprintCamera(eye);
  for (const aspect of [16 / 9, 360 / 800]) {
    eye.aspect = aspect;
    eye.updateProjectionMatrix();
    const view = camera.update(1);
    const visibleFrames = { L: 0, R: 0 };
    for (let frame = 0; frame < 120; frame++) {
      gallop.reset();
      gallop.update(1 / 60, BEAR_STRIDE_METRES, 1);
      for (const side of ['L', 'R']) {
        const toes = paws.open[side].localToWorld(new Vector3(0, .35, 0)).project(view);
        if (Math.abs(toes.x) < .96 && toes.y > -.95 && toes.y < 0 && Math.abs(toes.z) < 1) visibleFrames[side]++;
      }
    }
    for (const side of ['L', 'R']) assert.ok(visibleFrames[side] >= 15, side + ': ' + visibleFrames[side]);
  }
});
