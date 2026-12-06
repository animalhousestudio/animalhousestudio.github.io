import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Box3, Texture, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { createCatColonyLayout } from '../src/rooms/catColonyLayout.mjs';
import { createPenguinColonyLayout, samplePenguin } from '../src/rooms/penguinColonyLayout.mjs';
import { createPenguinColonyModel } from '../src/rooms/penguinColonyModel.mjs';
import { prepareAsteroid } from '../src/rooms/asteroid.mjs';
import { WORLD_SCALE } from '../src/rooms/layout.mjs';

async function load(path) {
  const glb = await readFile(new URL(`../src/assets/models/${path}`, import.meta.url));
  const loader = new GLTFLoader();
  loader.register(() => ({ name: 'GeometryOnlyImages', loadTexture: async () => new Texture() }));
  return loader.parseAsync(glb.buffer.slice(glb.byteOffset, glb.byteOffset + glb.byteLength), '');
}

const { scene: asteroid } = await load('asteroid-v05.glb');
const { heightAt } = prepareAsteroid(asteroid);
const { actors, bounds } = createPenguinColonyLayout(heightAt, { catRoutes: createCatColonyLayout(heightAt).routes });
const makePose = () => ({ position: new Vector3() });

test('36 penguins have grounded routes and four long files that split and rejoin', () => {
  assert.equal(actors.length, 36);
  assert.equal(actors.filter(actor => actor.mode === 'file').length, 20);
  assert.equal(actors.filter(actor => actor.mode === 'roam').length, 6);
  for (const actor of actors) {
    for (const point of actor.points ?? [actor.position]) {
      assert.ok(bounds.containsPoint(point));
      assert.equal(point.y, heightAt(point.x / WORLD_SCALE, point.z / WORLD_SCALE) * WORLD_SCALE);
    }
    if (actor.mode !== 'file') continue;
    const at = seconds => samplePenguin(actor, seconds, makePose(), true);
    assert.equal(at(25).action, 'file');
    assert.equal(at(actor.period * .80).action, 'spread');
    assert.equal(at(actor.period * .99).action, 'file');
    assert.ok(at(0).position.distanceTo(at(actor.period).position) < 1e-6);
  }
  for (const id of new Set(actors.map(actor => actor.clearing))) {
    const file = actors.filter(actor => actor.clearing === id && actor.mode === 'file');
    for (let progress = 0; progress < 1 && file.length; progress += .0125) {
      const positions = file.map(actor => samplePenguin(actor, actor.period * progress, makePose(), true).position);
      for (let i = 1; i < positions.length; i++) {
        for (let j = 0; j < i; j++) assert.ok(positions[i].distanceTo(positions[j]) > .64, id);
      }
    }
  }
});

test('the exported rig batches different liveries and lands a standing hop', async () => {
  const { scene } = await load('props/penguin.glb');
  const model = createPenguinColonyModel(scene, 2);
  const hop = actors.find(actor => actor.idle === 'hop' && actor.mode === 'idle');
  const flutter = actors.find(actor => actor.idle === 'flutter' && actor.mode === 'idle');
  const at = (actor, seconds) => samplePenguin(actor, seconds, makePose(), true);
  assert.equal(at(flutter, .9).action, 'flutter');
  assert.equal(model.poseActor(0, hop, at(hop, .96), true), .36);
  assert.equal(model.poseActor(0, hop, at(hop, 2.8), true), 0);
  assert.equal(at(hop, 2.8).action, 'idle');
  model.poseActor(1, flutter, at(flutter, .9), true);
  model.setCount(2);
  model.mesh.updateMatrixWorld(true);
  const box = new Box3().setFromObject(model.mesh, true);
  assert.ok(Math.abs(box.min.y - Math.min(hop.position.y, flutter.position.y)) < .01);
  assert.equal(model.mesh.geometry.drawRange.count, 2748 * 3 * 2);
  assert.equal(model.mesh.skeleton.bones.length, 12);
  assert.equal(model.mesh.material.map, null);
  const colors = model.mesh.geometry.attributes.color.array;
  assert.notDeepEqual(colors.slice(0, 3), colors.slice(colors.length / 2, colors.length / 2 + 3));
  model.setCount(1);
  assert.equal(model.mesh.geometry.drawRange.count, 2748 * 3);
  model.dispose();
});
