import {
  AnimationMixer, BoxGeometry, Frustum, Group, LoopRepeat, Matrix4, Mesh, MeshBasicMaterial, Sphere, Vector3,
} from 'three';
import { WORLD_SCALE } from './layout.mjs';
import { terrainHeight } from './terrainDetail.mjs';

export const IDLE_CLIP = 'Idle';
export const IDLE_PERIOD = 3.2;
const VISIBLE_RANGE = 40;
const LOAD_RANGE = 90;
const POSE_STEP = 1 / 30;

const frustum = new Frustum(), projection = new Matrix4(), sphere = new Sphere();
const cameraPosition = new Vector3();

/**
 * A standing guest with one looping Idle clip: a resident invisible hull and an
 * optional GLB visual that never blocks ATTERRA. Sizes are metres in the model frame.
 */
export function createIdleGuest({
  name, visualName, stateKey, asset, label, placement, scale, height, hull, bounds, cullCentre, cullRadius,
}) {
  function add(garden, { loadModel, prepareVisual } = {}) {
    const root = new Group();
    root.name = name;
    root.userData.streamingBoundary = true;
    root.userData.worldLocalBounds = bounds.clone();
    const { x, z, yaw } = placement;
    root.position.set(x, terrainHeight(x, z), z);
    root.rotation.y = yaw;
    root.scale.setScalar(scale / WORLD_SCALE);

    const box = new Mesh(new BoxGeometry(hull[0], height, hull[1]), new MeshBasicMaterial({ visible: false }));
    box.name = `${name}Physics`;
    box.position.y = height / 2;
    box.userData.collidable = true;
    root.add(box);
    garden.add(root);

    root.userData[stateKey] = {
      loadModel, prepareVisual, loading: null, failed: false, actor: null, mixer: null, action: null, age: 0, held: false,
    };
    return root;
  }

  function attach(root, { scene, animations }) {
    const state = root.userData[stateKey];
    const clip = animations.find(item => item.name === IDLE_CLIP);
    if (!clip) throw new Error(`${asset}.glb has no ${IDLE_CLIP} clip`);
    scene.name = visualName;
    scene.traverse(node => {
      node.userData.collisionDisabled = true;
      if (node.isMesh) {
        node.castShadow = true;
        node.receiveShadow = true;
        // Skinned bounds follow the bind pose; visibility uses the sampled Idle sphere instead.
        node.frustumCulled = false;
      }
    });
    root.add(scene);
    state.actor = scene;
    state.mixer = new AnimationMixer(scene);
    state.action = state.mixer.clipAction(clip);
    state.action.setLoop(LoopRepeat, Infinity).play();
    state.mixer.update(0);
    return scene;
  }

  function preload(root) {
    const state = root.userData[stateKey];
    if (state.loading || state.failed || !state.loadModel) return;
    state.loading = Promise.resolve().then(state.loadModel).then(async gltf => {
      await state.prepareVisual?.(gltf.scene);
      attach(root, gltf);
    }).catch(error => {
      state.failed = true;
      console.warn(`${label} non disponibile`, error);
    });
  }

  function update(root, dt, camera, { enabled = true, reducedMotion = false, preload: allowLoad = true } = {}) {
    const state = root?.userData[stateKey];
    if (!state) return;
    root.updateWorldMatrix(true, false);
    sphere.center.fromArray(cullCentre).applyMatrix4(root.matrixWorld);
    sphere.radius = cullRadius * root.matrixWorld.getMaxScaleOnAxis();
    let distanceSq = Infinity;
    if (camera) {
      camera.updateWorldMatrix(true, false);
      cameraPosition.setFromMatrixPosition(camera.matrixWorld);
      distanceSq = sphere.center.distanceToSquared(cameraPosition);
    }
    if (allowLoad && distanceSq < LOAD_RANGE ** 2) preload(root);
    const { actor, mixer, action } = state;
    if (!actor) return;
    frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    actor.visible = distanceSq < VISIBLE_RANGE ** 2 && frustum.intersectsSphere(sphere);
    if (!actor.visible || !enabled) return;
    if (reducedMotion) {
      if (!state.held) { action.time = 0; mixer.update(0); state.held = true; }
      return;
    }
    state.held = false;
    state.age += Math.max(0, dt);
    if (state.age < POSE_STEP) return;
    mixer.update(state.age);
    state.age = 0;
  }

  return { add, attach, update };
}
