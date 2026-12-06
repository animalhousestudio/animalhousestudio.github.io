import {
  AnimationMixer, Box3, BoxGeometry, Frustum, Group, LoopRepeat, Matrix4, Mesh, MeshBasicMaterial, Sphere, Vector3,
} from 'three';
import { GOAT_HEAD_MAN_PLACEMENT } from './arrivalLayout.mjs';
import { EYE_HEIGHT, WORLD_SCALE } from './layout.mjs';
import { terrainHeight } from './terrainDetail.mjs';

export const GOAT_IDLE_CLIP = 'Idle';
export const GOAT_IDLE_PERIOD = 3.2;
const MODEL_HEIGHT = 1.8312; // Soles to horn tips over the Idle cycle.
// Eye centre over Idle is 1.633–1.641 m in the GLB. The approach stones
// stand about 9 cm above the soil where the goat is planted.
const MODEL_SCALE = (EYE_HEIGHT + .085) / 1.637;
// Metres in the model frame, from art/goat-man-v01/ingombri.json over every Idle frame.
export const GOAT_MAN_CULL_CENTRE = Object.freeze([0, .95, 0]);
export const GOAT_MAN_CULL_RADIUS = 1.05;
const LOCAL_BOUNDS = new Box3(new Vector3(-.32, 0, -.25), new Vector3(.31, 1.88, .25));
const VISIBLE_RANGE = 40;
const LOAD_RANGE = 90;
const POSE_STEP = 1 / 30;

const frustum = new Frustum(), projection = new Matrix4(), sphere = new Sphere(new Vector3(), GOAT_MAN_CULL_RADIUS);
const cameraPosition = new Vector3();

// The hull is resident and synchronous; the GLB is an optional visual that never blocks ATTERRA.
export function addGoatHeadMan(garden, { loadModel, prepareVisual } = {}) {
  const root = new Group();
  root.name = 'ArrivalGoatMan';
  root.userData.streamingBoundary = true;
  root.userData.worldLocalBounds = LOCAL_BOUNDS.clone();
  const { x, z, yaw } = GOAT_HEAD_MAN_PLACEMENT;
  root.position.set(x, terrainHeight(x, z), z);
  root.rotation.y = yaw;
  root.scale.setScalar(MODEL_SCALE / WORLD_SCALE);

  const hull = new Mesh(new BoxGeometry(.5, MODEL_HEIGHT, .36), new MeshBasicMaterial({ visible: false }));
  hull.name = 'ArrivalGoatManPhysics';
  hull.position.y = MODEL_HEIGHT / 2;
  hull.userData.collidable = true;
  root.add(hull);
  garden.add(root);

  const state = { loadModel, prepareVisual, loading: null, failed: false, actor: null, mixer: null, action: null, age: 0, held: false };
  root.userData.goatMan = state;
  return root;
}

export function attachGoatManModel(root, { scene, animations }) {
  const state = root.userData.goatMan;
  const clip = animations.find(item => item.name === GOAT_IDLE_CLIP);
  if (!clip) throw new Error('goat-man.glb has no Idle clip');
  scene.name = 'GoatManVisual';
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
  const state = root.userData.goatMan;
  if (state.loading || state.failed || !state.loadModel) return;
  state.loading = Promise.resolve().then(state.loadModel).then(async gltf => {
    await state.prepareVisual?.(gltf.scene);
    attachGoatManModel(root, gltf);
  }).catch(error => {
    state.failed = true;
    console.warn('Uomo capra non disponibile', error);
  });
}

export function updateGoatHeadMan(root, dt, camera, { enabled = true, reducedMotion = false, preload: allowLoad = true } = {}) {
  const state = root?.userData.goatMan;
  if (!state) return;
  root.updateWorldMatrix(true, false);
  sphere.center.fromArray(GOAT_MAN_CULL_CENTRE).applyMatrix4(root.matrixWorld);
  sphere.radius = GOAT_MAN_CULL_RADIUS * root.matrixWorld.getMaxScaleOnAxis();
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
