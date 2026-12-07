import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { Box3, Group, PerspectiveCamera, Texture, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { BEAR_MAN_PLACEMENT, GOAT_HEAD_MAN_PLACEMENT, MUSIC_MONOLITH_PLACEMENT } from '../src/rooms/arrivalLayout.mjs';
import {
  addBearHeadMan, attachBearManModel, BEAR_MAN_CULL_CENTRE, BEAR_MAN_CULL_RADIUS, updateBearHeadMan,
} from '../src/rooms/bearHeadMan.mjs';
import { addGoatHeadMan } from '../src/rooms/goatHeadMan.mjs';
import { IDLE_CLIP, IDLE_PERIOD } from '../src/rooms/idleGuest.mjs';
import { pathDistance, PATH_WIDTH } from '../src/rooms/landscapeLayout.mjs';
import { WORLD_SCALE } from '../src/rooms/layout.mjs';
import { terrainHeight } from '../src/rooms/terrainDetail.mjs';
import { captureCollisionSource } from '../src/player/collisionWorld.mjs';
import { WORLD_CONTENT } from '../src/world/content.mjs';

const bytes = await readFile(new URL('../src/assets/models/props/bear-man.glb', import.meta.url));
const manifest = JSON.parse(await readFile(new URL('../art/bear-man-v01/runtime-export.json', import.meta.url)));
const envelope = JSON.parse(await readFile(new URL('../art/bear-man-v01/ingombri.json', import.meta.url)));

async function parseBear() {
  const loader = new GLTFLoader();
  loader.register(() => ({ name: 'GeometryOnlyImages', loadTexture: async () => new Texture() }));
  return loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
}

function stage(options) {
  const world = new Group();
  world.scale.setScalar(WORLD_SCALE);
  const root = addBearHeadMan(world, options);
  world.updateMatrixWorld(true);
  const centre = new Vector3().fromArray(BEAR_MAN_CULL_CENTRE).applyMatrix4(root.matrixWorld);
  const yaw = BEAR_MAN_PLACEMENT.yaw;
  const camera = new PerspectiveCamera(70, 1, .1, 500);
  camera.position.copy(centre).add(new Vector3(Math.sin(yaw) * 4, .4, Math.cos(yaw) * 4));
  camera.lookAt(centre);
  camera.updateMatrixWorld(true);
  return { root, camera };
}

// Footprint in gameplay metres along the shared right/forward axes of the arrival group.
function footprint(x, z, halfWidth, halfDepth) {
  const { yaw } = GOAT_HEAD_MAN_PLACEMENT;
  const X = x * WORLD_SCALE, Z = z * WORLD_SCALE;
  const right = X * Math.cos(yaw) - Z * Math.sin(yaw);
  const forward = X * Math.sin(yaw) + Z * Math.cos(yaw);
  return { right, forward, halfWidth, halfDepth };
}

function hullFootprint(root) {
  root.updateMatrixWorld(true);
  const hull = root.getObjectByName(`${root.name}Physics`);
  const size = hull.geometry.parameters;
  const scale = root.scale.x * WORLD_SCALE;
  return footprint(root.position.x, root.position.z, size.width * scale / 2, size.depth * scale / 2);
}

const overlaps = (a, b) => Math.abs(a.right - b.right) < a.halfWidth + b.halfWidth
  && Math.abs(a.forward - b.forward) < a.halfDepth + b.halfDepth;

test('arrival-bear-man stands beside the goat, feet on the terrain, from a fixed placement', () => {
  const root = addBearHeadMan(new Group());
  assert.deepEqual([root.position.x, root.position.z], [BEAR_MAN_PLACEMENT.x, BEAR_MAN_PLACEMENT.z]);
  assert.equal(root.position.y, terrainHeight(root.position.x, root.position.z));
  assert.equal(root.rotation.y, BEAR_MAN_PLACEMENT.yaw);
  assert.equal(root.userData.streamingBoundary, true);
  const gap = Math.hypot(BEAR_MAN_PLACEMENT.x - GOAT_HEAD_MAN_PLACEMENT.x,
    BEAR_MAN_PLACEMENT.z - GOAT_HEAD_MAN_PLACEMENT.z) * WORLD_SCALE;
  assert.ok(gap > .8 && gap < 2, `the bear stays near the goat (${gap.toFixed(2)} m)`);
  const height = root.scale.x * WORLD_SCALE * envelope.max[1];
  assert.ok(height > 1.6 && height < 1.8, 'shorter than the goat');

  const content = WORLD_CONTENT.find(entry => entry.id === 'arrival-bear-man');
  assert.equal(content.root, 'ArrivalBearMan');
  assert.equal(content.zone, 'outdoor:arrival');
  assert.equal(content.kind, 'structure');
  assert.equal(content.asset, 'bear-man');
  assert.equal(WORLD_CONTENT.filter(entry => entry.id === 'arrival-bear-man').length, 1);
});

test('the hull clears the goat and the monolith', () => {
  const bear = hullFootprint(addBearHeadMan(new Group()));
  const goat = hullFootprint(addGoatHeadMan(new Group()));
  const monolith = footprint(MUSIC_MONOLITH_PLACEMENT.x, MUSIC_MONOLITH_PLACEMENT.z, 1.12 / 2, .45 / 2);
  assert.equal(overlaps(bear, goat), false);
  assert.equal(overlaps(bear, monolith), false);
});

test('the hull stays off the stone path', () => {
  const bear = hullFootprint(addBearHeadMan(new Group()));
  const clearance = (pathDistance(BEAR_MAN_PLACEMENT.x, BEAR_MAN_PLACEMENT.z) - PATH_WIDTH / 2) * WORLD_SCALE;
  assert.ok(clearance > Math.hypot(bear.halfWidth, bear.halfDepth), `${clearance.toFixed(2)} m from the path edge`);
});

test('the GLB matches its manifest and stays within the asset budget', async () => {
  assert.equal(createHash('sha256').update(bytes).digest('hex'), manifest.glb.sha256);
  assert.equal(bytes.byteLength, manifest.glb.bytes);
  assert.ok(bytes.byteLength < 750_000);
  const gltf = await parseBear();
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
  assert.deepEqual([...bones].sort(), manifest.bones.map(name => name.replaceAll('.', '')).sort());
  assert.deepEqual(gltf.animations.map(clip => clip.name), [IDLE_CLIP]);
  assert.ok(Math.abs(gltf.animations[0].duration - IDLE_PERIOD) < 1e-3);
  gltf.scene.updateMatrixWorld(true);
  const rest = new Box3().setFromObject(gltf.scene, true);
  assert.ok(Math.abs(rest.min.y) < .01, 'Feet start on the ground');
});

test('the animated envelope fits the culling sphere and the declared bounds', () => {
  assert.equal(envelope.triangles, manifest.triangles);
  assert.ok(envelope.maxDistanceFromCenter < BEAR_MAN_CULL_RADIUS);
  assert.deepEqual(envelope.center, [...BEAR_MAN_CULL_CENTRE]);
  const bounds = addBearHeadMan(new Group()).userData.worldLocalBounds;
  assert.ok(bounds.containsPoint(new Vector3(...envelope.min)));
  assert.ok(bounds.containsPoint(new Vector3(...envelope.max)));
});

test('only the invisible box collides, with or without the model', async () => {
  const root = addBearHeadMan(new Group());
  const hull = root.getObjectByName('ArrivalBearManPhysics');
  assert.equal(hull.material.visible, false);
  assert.equal(hull.userData.collidable, true);
  assert.deepEqual(captureCollisionSource(root).map(entry => entry.name), ['ArrivalBearManPhysics']);
  attachBearManModel(root, await parseBear());
  assert.deepEqual(captureCollisionSource(root).map(entry => entry.name), ['ArrivalBearManPhysics']);
});

test('the model loads when near and a failed load keeps the hull', async () => {
  let calls = 0;
  const gltf = await parseBear();
  const { root, camera } = stage({ loadModel: async () => { calls++; return gltf; } });
  updateBearHeadMan(root, 1 / 60, camera, { preload: false });
  assert.equal(calls, 0);
  updateBearHeadMan(root, 1 / 60, camera);
  updateBearHeadMan(root, 1 / 60, camera);
  await root.userData.bearMan.loading;
  assert.equal(calls, 1);
  assert.ok(root.getObjectByName('BearManVisual'));
  updateBearHeadMan(root, 1 / 30, camera);
  assert.ok(root.userData.bearMan.action.time > 0);

  const warn = console.warn;
  console.warn = () => {};
  try {
    const broken = stage({ loadModel: async () => { throw new Error('offline'); } });
    updateBearHeadMan(broken.root, 1 / 60, broken.camera);
    await broken.root.userData.bearMan.loading;
    assert.equal(broken.root.userData.bearMan.failed, true);
    assert.equal(broken.root.getObjectByName('BearManVisual'), undefined);
    assert.ok(broken.root.getObjectByName('ArrivalBearManPhysics'));
  } finally {
    console.warn = warn;
  }
});
