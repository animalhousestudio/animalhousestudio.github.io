import { Frustum, Group, Matrix4, Object3D, Sphere, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { STATIC_ASSETS } from '../world/assetCatalog.mjs';
import { disposeVisualObject } from '../world/visualLod.mjs';
import { WORLD_SCALE } from './layout.mjs';
import { createPenguinColonyLayout, PENGUIN_RADIUS, samplePenguin } from './penguinColonyLayout.mjs';
import { createPenguinColonyModel, MAX_DRAWN_PENGUINS } from './penguinColonyModel.mjs';
import { makeContactShadows } from './npcContactShadows.mjs';

const LOAD_DISTANCE = 43;
const DRAW_DISTANCE = 31;
const RELEASE_AFTER = 30;

export function addPenguinColony(garden, heightAt, options) {
  const { actors, bounds } = createPenguinColonyLayout(heightAt, options);
  const root = new Group();
  root.name = 'AsteroidPenguinColony';
  root.scale.setScalar(1 / WORLD_SCALE);
  root.userData.streamingBoundary = true;
  root.userData.collisionDisabled = true;
  root.userData.worldLocalBounds = bounds.isEmpty() ? null : bounds;
  garden.add(root);
  const entries = actors.map(actor => ({ actor, pose: { position: new Vector3() }, distance: 0 }));
  const candidates = [], drawn = [];
  const projection = new Matrix4(), frustum = new Frustum(), cameraPosition = new Vector3();
  const sphere = new Sphere(new Vector3(), PENGUIN_RADIUS), footprint = new Object3D();
  let model, shadows, pending, preview, disposed = false, failed = false;
  let time = 0, away = 0, age = 0;

  function release() {
    model?.dispose();
    shadows?.dispose();
    disposeVisualObject(shadows);
    model = shadows = undefined;
    drawn.length = 0;
  }

  function preload() {
    if (model || pending || failed) return;
    pending = new GLTFLoader().loadAsync(STATIC_ASSETS.penguin.url).then(({ scene }) => {
      try {
        if (disposed || away >= RELEASE_AFTER) return;
        model = createPenguinColonyModel(scene);
        shadows = makeContactShadows(MAX_DRAWN_PENGUINS, 'PenguinContactShadows');
        model.setCount(0);
        root.add(model.mesh, shadows);
      } finally {
        disposeVisualObject(scene);
      }
    }).catch(error => {
      release();
      if (disposed) return;
      failed = true;
      console.warn('Colonia di pinguini non disponibile', error);
    }).finally(() => { pending = undefined; });
  }

  function update(dt, camera, { enabled, reducedMotion }) {
    if (disposed) return;
    root.visible = enabled;
    if (!enabled) return;
    time += dt;
    camera.updateWorldMatrix(true, false);
    cameraPosition.setFromMatrixPosition(camera.matrixWorld);
    const nearby = entries.some(({ actor }) => actor.localBounds.distanceToPoint(cameraPosition) <= LOAD_DISTANCE);
    away = nearby ? 0 : away + dt;
    if (nearby) preload();
    else if (model && away >= RELEASE_AFTER) release();
    if (!model) return;

    age += dt;
    const near = entries.some(({ actor }) => actor.localBounds.distanceToPoint(cameraPosition) <= 16);
    const interval = near ? 1 / 24 : 1 / 12;
    if (age < interval) return;
    age %= interval;
    if (preview && preview.time === null) preview.time = time;
    const seconds = reducedMotion ? 0 : preview ? time - preview.time : time;
    candidates.length = 0;
    frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    for (const entry of entries) {
      const { actor, pose } = entry;
      if (actor.localBounds.distanceToPoint(cameraPosition) > DRAW_DISTANCE) continue;
      const reviewing = preview?.actor.id === actor.id
        || (preview?.actor.mode === 'file' && actor.mode === 'file' && preview.actor.clearing === actor.clearing);
      samplePenguin(actor, reviewing ? seconds : reducedMotion ? 0 : time, pose, reviewing);
      sphere.center.copy(pose.position);
      sphere.center.y += .76;
      entry.distance = sphere.center.distanceToSquared(cameraPosition);
      if (entry.distance <= DRAW_DISTANCE ** 2 && frustum.intersectsSphere(sphere)) candidates.push(entry);
    }
    candidates.sort((a, b) => a.distance - b.distance);
    const count = Math.min(candidates.length, MAX_DRAWN_PENGUINS);
    drawn.length = 0;
    for (let slot = 0; slot < count; slot++) {
      const entry = candidates[slot];
      drawn.push(entry);
      const { actor, pose } = entry;
      const lift = model.poseActor(slot, actor, pose, !reducedMotion);
      footprint.position.copy(pose.position);
      footprint.position.y += .034;
      footprint.rotation.y = pose.yaw;
      const width = actor.size * (1 - lift * .55);
      footprint.scale.set(width * .65, 1, width * .75);
      footprint.updateMatrix();
      shadows.setMatrixAt(slot, footprint.matrix);
    }
    shadows.count = count;
    if (count) shadows.instanceMatrix.needsUpdate = true;
    model.setCount(count);
  }

  return {
    update,
    review(mode) {
      preview = undefined;
      if (!mode) return null;
      const actor = actors.find(actor => actor.mode === mode && (mode !== 'idle' || actor.idle === 'hop'));
      if (!actor) return null;
      preview = { actor, time: null };
      const pose = samplePenguin(actor, 0, { position: new Vector3() }, true);
      if (mode === 'file') actor.localBounds.getCenter(pose.position);
      return pose;
    },
    get state() {
      return { count: entries.length, ready: Boolean(model), failed, maxDrawn: MAX_DRAWN_PENGUINS,
        visible: root.visible ? drawn.map(({ actor, pose }) => ({ id: actor.id, action: pose.action })) : [] };
    },
    dispose() {
      disposed = true;
      release();
      root.removeFromParent();
    },
  };
}
