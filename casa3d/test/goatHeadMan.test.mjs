import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { Box3, Group, PerspectiveCamera, Texture, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { GOAT_HEAD_MAN_PLACEMENT, MUSIC_MONOLITH_PLACEMENT } from '../src/rooms/arrivalLayout.mjs';
import {
  addGoatHeadMan, attachGoatManModel, GOAT_IDLE_CLIP, GOAT_IDLE_PERIOD, GOAT_MAN_CULL_CENTRE, GOAT_MAN_CULL_RADIUS,
  updateGoatHeadMan,
} from '../src/rooms/goatHeadMan.mjs';
import { WORLD_SCALE } from '../src/rooms/layout.mjs';
import { terrainHeight } from '../src/rooms/terrainDetail.mjs';
import { captureCollisionSource } from '../src/player/collisionWorld.mjs';
import { WORLD_CONTENT } from '../src/world/content.mjs';

const bytes = await readFile(new URL('../src/assets/models/props/goat-man.glb', import.meta.url));
const manifest = JSON.parse(await readFile(new URL('../art/goat-man-v01/runtime-export.json', import.meta.url)));
const envelope = JSON.parse(await readFile(new URL('../art/goat-man-v01/ingombri.json', import.meta.url)));

async function parseGoat() {
  const loader = new GLTFLoader();
  loader.register(() => ({ name: 'GeometryOnlyImages', loadTexture: async () => new Texture() }));
  return loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
}

// The world group is scaled by WORLD_SCALE, so the guest's root ends in metres.
function stage(options) {
  const world = new Group();
  world.scale.setScalar(WORLD_SCALE);
  const root = addGoatHeadMan(world, options);
  world.updateMatrixWorld(true);
  const centre = new Vector3().fromArray(GOAT_MAN_CULL_CENTRE).applyMatrix4(root.matrixWorld);
  const yaw = GOAT_HEAD_MAN_PLACEMENT.yaw;
  const camera = new PerspectiveCamera(70, 1, .1, 500);
  camera.position.copy(centre).add(new Vector3(Math.sin(yaw) * 4, .4, Math.cos(yaw) * 4));
  camera.lookAt(centre);
  camera.updateMatrixWorld(true);
  return { root, camera, centre };
}

test('the goat-headed man stands beside the monolith, feet on the terrain', () => {
  const garden = new Group();
  const root = addGoatHeadMan(garden);
  const { x, z, yaw } = MUSIC_MONOLITH_PLACEMENT;
  const dx = (root.position.x - x) * WORLD_SCALE;
  const dz = (root.position.z - z) * WORLD_SCALE;
  assert.ok(Math.abs(Math.hypot(dx, dz) - 1.35) < 1e-6);
  assert.ok(Math.abs(dx * Math.sin(yaw) + dz * Math.cos(yaw)) < 1e-6);
  assert.ok(dx * Math.cos(yaw) - dz * Math.sin(yaw) > 0);
  assert.equal(root.position.y, terrainHeight(root.position.x, root.position.z));
  assert.equal(root.rotation.y, yaw);
  assert.ok(Math.abs(root.scale.x * WORLD_SCALE * envelope.max[1] - 1.915) < .002);
  assert.equal(root.userData.streamingBoundary, true);
  assert.deepEqual(
    [GOAT_HEAD_MAN_PLACEMENT.x, GOAT_HEAD_MAN_PLACEMENT.z],
    [root.position.x, root.position.z],
  );
  const content = WORLD_CONTENT.find(entry => entry.id === 'arrival-goat-man');
  assert.equal(content.root, 'ArrivalGoatMan');
  assert.equal(content.zone, 'outdoor:arrival');
  assert.equal(content.kind, 'structure');
  assert.equal(content.asset, 'goat-man');
});

test('the GLB matches its manifest and stays within the asset budget', async () => {
  assert.equal(createHash('sha256').update(bytes).digest('hex'), manifest.glb.sha256);
  assert.equal(bytes.byteLength, manifest.glb.bytes);
  assert.ok(bytes.byteLength < 750_000);
  const gltf = await parseGoat();
  const meshes = [], materials = new Set(), bones = new Set();
  gltf.scene.traverse(node => {
    if (node.isMesh) { meshes.push(node); materials.add(node.material); }
    if (node.isBone) bones.add(node.name);
  });
  assert.equal(meshes.length, 1);
  assert.ok(meshes[0].isSkinnedMesh);
  assert.equal(materials.size, 1);
  const geometry = meshes[0].geometry;
  const triangles = (geometry.index ? geometry.index.count : geometry.attributes.position.count) / 3;
  assert.equal(triangles, manifest.triangles);
  assert.ok(triangles <= 12_000);
  // GLTFLoader sanitizes node names, dropping the dots of Blender's side suffixes.
  assert.deepEqual([...bones].sort(), manifest.bones.map(name => name.replaceAll('.', '')).sort());
  assert.deepEqual(gltf.animations.map(clip => clip.name), [GOAT_IDLE_CLIP]);
  assert.ok(Math.abs(gltf.animations[0].duration - GOAT_IDLE_PERIOD) < 1e-3);
  gltf.scene.updateMatrixWorld(true);
  const rest = new Box3().setFromObject(gltf.scene, true);
  assert.ok(Math.abs(rest.min.y) < .01, 'Feet start on the ground');
});

test('the animated envelope fits the culling sphere and the declared bounds', () => {
  assert.equal(envelope.triangles, manifest.triangles);
  assert.ok(envelope.maxDistanceFromCenter < GOAT_MAN_CULL_RADIUS);
  assert.deepEqual(envelope.center, [...GOAT_MAN_CULL_CENTRE]);
  const bounds = addGoatHeadMan(new Group()).userData.worldLocalBounds;
  assert.ok(bounds.containsPoint(new Vector3(...envelope.min)));
  assert.ok(bounds.containsPoint(new Vector3(...envelope.max)));
});

test('only the invisible box collides, with or without the model', async () => {
  const root = addGoatHeadMan(new Group());
  const hull = root.getObjectByName('ArrivalGoatManPhysics');
  assert.equal(hull.material.visible, false);
  assert.equal(hull.userData.collidable, true);
  assert.deepEqual(captureCollisionSource(root).map(entry => entry.name), ['ArrivalGoatManPhysics']);
  attachGoatManModel(root, await parseGoat());
  assert.deepEqual(captureCollisionSource(root).map(entry => entry.name), ['ArrivalGoatManPhysics']);
});

test('the model loads only when allowed and near, and a failed load keeps the hull', async () => {
  let calls = 0;
  const gltf = await parseGoat();
  const { root, camera } = stage({ loadModel: async () => { calls++; return gltf; } });
  updateGoatHeadMan(root, 1 / 60, camera, { preload: false });
  assert.equal(calls, 0);
  updateGoatHeadMan(root, 1 / 60, camera);
  updateGoatHeadMan(root, 1 / 60, camera);
  await root.userData.goatMan.loading;
  assert.equal(calls, 1);
  assert.ok(root.getObjectByName('GoatManVisual'));

  const warn = console.warn;
  console.warn = () => {};
  try {
    const broken = stage({ loadModel: async () => { throw new Error('offline'); } });
    updateGoatHeadMan(broken.root, 1 / 60, broken.camera);
    await broken.root.userData.goatMan.loading;
    assert.equal(broken.root.userData.goatMan.failed, true);
    assert.equal(broken.root.getObjectByName('GoatManVisual'), undefined);
    assert.ok(broken.root.getObjectByName('ArrivalGoatManPhysics'));
  } finally {
    console.warn = warn;
  }
});

test('the Idle clip advances at most 30 Hz, and pauses or holds when disabled or reduced', async () => {
  const { root, camera } = stage();
  attachGoatManModel(root, await parseGoat());
  const { action } = root.userData.goatMan;
  updateGoatHeadMan(root, 1 / 120, camera);
  assert.equal(action.time, 0, 'Below the 30 Hz step the pose is not evaluated');
  updateGoatHeadMan(root, 1 / 30, camera);
  const moved = action.time;
  assert.ok(moved > 0);
  updateGoatHeadMan(root, .5, camera, { enabled: false });
  assert.equal(action.time, moved);
  updateGoatHeadMan(root, .5, camera, { reducedMotion: true });
  assert.equal(action.time, 0);
  updateGoatHeadMan(root, .5, camera, { reducedMotion: true });
  assert.equal(action.time, 0);
});

test('the visual hides out of view or beyond range, without touching the hull', async () => {
  const { root, camera, centre } = stage();
  attachGoatManModel(root, await parseGoat());
  const visual = root.getObjectByName('GoatManVisual');
  updateGoatHeadMan(root, 1 / 30, camera);
  assert.equal(visual.visible, true);
  camera.lookAt(camera.position.clone().multiplyScalar(2).sub(centre));
  camera.updateMatrixWorld(true);
  updateGoatHeadMan(root, 1 / 30, camera);
  assert.equal(visual.visible, false);
  camera.position.copy(centre).add(new Vector3(0, 0, 60));
  camera.lookAt(centre);
  camera.updateMatrixWorld(true);
  updateGoatHeadMan(root, 1 / 30, camera);
  assert.equal(visual.visible, false);
  assert.ok(root.getObjectByName('ArrivalGoatManPhysics'));
});
