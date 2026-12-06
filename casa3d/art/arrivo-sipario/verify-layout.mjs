import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Box3, Group, Matrix4, Texture, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { createArrival } from '../../src/arrival.mjs';
import { createArrivalCurtain } from '../../src/rooms/arrivalCurtain.mjs';
import { BASE_HOUSE_X, BASE_HOUSE_Z, WORLD_SCALE } from '../../src/rooms/layout.mjs';
import { createTreeTemplates, selectTreePlacements } from '../../src/rooms/treePlacement.mjs';
import { createRockTemplate, naturalRockTransform } from '../../src/rooms/rockPlacement.mjs';
import { PITCH_CLEARANCE, isRockFootprintClear, naturalRockPlacements } from '../../src/rooms/rockLayout.mjs';
import { gardenBorderClear } from '../../src/rooms/landscapeLayout.mjs';
import { createCoasterRoute, createCoasterSupports } from '../../src/rooms/coasterLayout.mjs';
import { createContactBoothRoot } from '../../src/rooms/contactBoothLayout.mjs';
import { createStageRoot } from '../../src/rooms/stageLayout.mjs';
import { terrainHeight } from '../../src/rooms/terrainDetail.mjs';
import { addAsteroidAtmosphere } from '../../src/rooms/asteroidAtmosphere.mjs';

async function model(name) {
  const b = await readFile(new URL('../../src/assets/models/' + name + '.glb', import.meta.url));
  const loader = new GLTFLoader();
  loader.register(() => ({ name: 'GeometryOnlyImages', loadTexture: async () => new Texture() }));
  const { scene } = await loader.parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '');
  scene.updateMatrixWorld(true);
  return scene;
}

// Inspect geometry and layout without allocating a browser framebuffer.
const context = new Proxy({ createLinearGradient: () => ({ addColorStop() {} }) },
  { get: (target, key) => target[key] ?? (() => {}) });
globalThis.document = { createElement: () => ({ getContext: () => context }) };
const curtain = createArrivalCurtain({ naturalWidth: 517, naturalHeight: 483 });
curtain.root.updateMatrixWorld(true);
const inverse = curtain.root.matrixWorld.clone().invert();
const envelope = curtain.root.userData.worldLocalBounds;
const cloth = curtain.root.getObjectByName('SplitVelvet');
for (const [closed, age, reduced, expected] of [[true, null, false, 0], [false, 0, false, 0],
  [false, 1.75, false, .5], [false, 3.5, false, 1], [false, 0, true, 1], [false, null, false, 1], [true, 8, false, 0]]) {
  curtain.update(closed, age, reduced);
  assert.equal(cloth.morphTargetInfluences[0], expected);
}
function clear(box, name) {
  assert.ok(!envelope.intersectsBox(box.clone().applyMatrix4(inverse)), name);
}
const trees = selectTreePlacements(createTreeTemplates(await model('trees-natural')), PITCH_CLEARANCE);
assert.equal(trees.length, 12);
assert.ok(trees.some(p => p.x === -30 && p.z === 7.5 && p.variant === 'Gold'));
for (const p of trees) clear(p.bounds, 'Tree ' + [p.x, p.z]);

const rockTemplates = [];
(await model('rocks-natural')).traverse(node => { if (node.isMesh) rockTemplates.push(createRockTemplate(node)); });
rockTemplates.sort((a, b) => a.name.localeCompare(b.name));
naturalRockPlacements.forEach((p, i) => {
  const box = naturalRockTransform(rockTemplates[p.size < 1.2 ? 1 : i % 2], p).bounds;
  const foot = { minX: box.min.x, maxX: box.max.x, minZ: box.min.z, maxZ: box.max.z };
  if (isRockFootprintClear(foot) && gardenBorderClear(foot)) clear(box, 'Rock ' + [p.x, p.z]);
});
const booth = createContactBoothRoot();
booth.updateMatrixWorld(true);
clear(booth.userData.worldLocalBounds.clone().applyMatrix4(booth.matrixWorld), 'Booth and door swing');
clear(new Box3().setFromObject(createStageRoot(await model('props/garden-stage'))), 'Stage');
clear(new Box3(new Vector3(PITCH_CLEARANCE.minX, 0, PITCH_CLEARANCE.minZ),
  new Vector3(PITCH_CLEARANCE.maxX, 3, PITCH_CLEARANCE.maxZ)), 'Pitch');

const route = createCoasterRoute(), scale = WORLD_SCALE;
let trackClearance = Infinity;
for (const p of route.curve.getSpacedPoints(10000)) {
  trackClearance = Math.min(trackClearance, envelope.distanceToPoint(p.divideScalar(scale).applyMatrix4(inverse)) * scale);
}
assert.ok(trackClearance > 3, 'Coaster cart clearance ' + trackClearance);
const groundAt = (x, z) => terrainHeight(x / scale, z / scale) * scale;
const supports = createCoasterSupports(route, groundAt);
const toLocal = new Matrix4().makeScale(1 / scale, 1 / scale, 1 / scale);
for (const s of supports) {
  const box = new Box3().setFromCenterAndSize(new Vector3(), s.size);
  const pose = new Matrix4().compose(s.position, s.quaternion, new Vector3(1, 1, 1));
  clear(box.applyMatrix4(pose).applyMatrix4(toLocal), 'Coaster support');
}
const world = new Group();
const atmosphere = addAsteroidAtmosphere(world, groundAt, supports);
world.updateMatrixWorld(true);
const fixtures = world.getObjectByName('AsteroidEffectHousings');
fixtures.geometry.computeBoundingBox();
for (let i = 0; i < fixtures.count; i++) {
  const frame = new Matrix4();
  fixtures.getMatrixAt(i, frame);
  clear(fixtures.geometry.boundingBox.clone().applyMatrix4(frame.premultiply(fixtures.matrixWorld)), 'Fixture ' + i);
}
atmosphere.dispose();

const house = await model('mansion-exterior-v01');
house.position.set(BASE_HOUSE_X, 0, BASE_HOUSE_Z);
house.updateMatrixWorld(true);
const facade = new Box3();
house.traverse(n => {
  if (!n.isMesh) return;
  const b = new Box3().setFromObject(n);
  clear(b, 'House ' + n.name);
  if (!/HouseTree/.test(n.name)) facade.union(b);
});
const pos = cloth.geometry.attributes.position;
const halfWidth = Math.abs(pos.getX(0)), lowest = pos.getY(0);
let lowestTop = Infinity;
for (let i = 0; i < pos.count; i++) {
  if (cloth.geometry.attributes.uv.getY(i) === 1) lowestTop = Math.min(lowestTop, pos.getY(i));
}
for (const aspect of [.4, .5625, 1, 16 / 9, 2.4]) {
  const arrival = createArrival(aspect, 2.02 / scale);
  for (let i = 0; i <= 100; i++) {
    const eye = arrival.sample(i / 100).position.applyMatrix4(inverse);
    for (const x of [facade.min.x, facade.max.x]) for (const y of [facade.min.y, facade.max.y])
      for (const z of [facade.min.z, facade.max.z]) {
        const point = new Vector3(x, y, z).applyMatrix4(inverse);
        for (const depth of [-.42, .42]) {
          const t = (eye.z - depth) / (eye.z - point.z);
          const hit = eye.clone().lerp(point, t);
          assert.ok(Math.abs(hit.x) < halfWidth && hit.y > lowest && hit.y < lowestTop, 'Closed curtain silhouette');
        }
      }
  }
}
const triangles = curtain.root.children.reduce((sum, mesh) => sum + mesh.geometry.index.count / 3 * (mesh.count ?? 1), 0);
const canvasBytes = curtain.root.children.reduce((sum, mesh) => {
  const image = mesh.material.map?.image;
  return sum + (image ? image.width * image.height * 4 : 0);
}, 0);
console.log({ trees: trees.length, trackSamples: 10001, trackClearanceMetres: trackClearance,
  triangles, canvasBytes, collisionTriangles: curtain.collisionSource.reduce((sum, s) => sum + s.geometry.index.count / 3, 0) });
