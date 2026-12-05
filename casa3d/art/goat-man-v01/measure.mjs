// Sample the shipped skin of the goat-headed guest in Three.js coordinates (metres, origin at the feet).
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { AnimationMixer, Box3, Texture, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const path = name => new URL(name, import.meta.url);
const data = await readFile(path('../../src/assets/models/props/goat-man.glb'));
const manifest = JSON.parse(await readFile(path('runtime-export.json')));
assert.equal(createHash('sha256').update(data).digest('hex'), manifest.glb.sha256);
assert.equal(data.byteLength, manifest.glb.bytes);

const loader = new GLTFLoader();
loader.register(() => ({name:'GeometryOnlyImages',loadTexture:async () => new Texture()}));
const {scene,animations,parser} = await loader.parseAsync(
  data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'');
const json = parser.json;
assert.equal(json.meshes.length,1);
assert.equal(json.meshes[0].primitives.length,1);
assert.equal(json.materials.length,1);
assert.equal(json.textures.length,1);
assert.equal(json.images.length,1);
assert.deepEqual(animations.map(clip => clip.name),['Idle']);

const skins = [];
scene.traverse(node => { if (node.isSkinnedMesh) skins.push(node); });
assert.equal(skins.length,1);
const [skin] = skins;
const geometry = skin.geometry;
const positions = geometry.getAttribute('position');
const triangles = (geometry.index ? geometry.index.count : positions.count)/3;
assert.ok(triangles<=12000);
const bones = skin.skeleton.bones.map(bone => bone.name);
assert.ok(bones.length>=18 && bones.length<=24);

const [clip] = animations;
const mixer = new AnimationMixer(scene);
const action = mixer.clipAction(clip).play();
action.paused = true;
const vertex = new Vector3();
const center = new Vector3(0,.95,0);
const box = new Box3();
let radiusSq = 0;
let toeFront = -Infinity, heelBack = Infinity;
const samples = Math.round(clip.duration*60);
for (let i=0; i<=samples; i++) {
  action.time = clip.duration*i/samples;
  mixer.update(0);
  scene.updateMatrixWorld(true);
  for (let j=0; j<positions.count; j++) {
    skin.localToWorld(skin.applyBoneTransform(j,vertex.fromBufferAttribute(positions,j)));
    box.expandByPoint(vertex);
    radiusSq = Math.max(radiusSq,vertex.distanceToSquared(center));
    if (vertex.y<.04) { toeFront = Math.max(toeFront,vertex.z); heelBack = Math.min(heelBack,vertex.z); }
  }
}
assert.ok(toeFront>-heelBack,'the feet must point towards +Z');
assert.ok(box.min.y>-.02 && box.max.y<2);

const round = value => Math.round(value*1e4)/1e4;
const result = {
  glb:manifest.glb.path,
  clip:{name:clip.name,duration:round(clip.duration)},
  sampleRateHz:60,
  samples:samples+1,
  triangles,
  vertices:positions.count,
  bones:bones.length,
  min:box.min.toArray().map(round),
  max:box.max.toArray().map(round),
  center:center.toArray(),
  maxDistanceFromCenter:round(Math.sqrt(radiusSq)),
};
await writeFile(path('ingombri.json'),JSON.stringify(result,null,2)+'\n');
console.log(`goat-man.glb  ${data.byteLength} byte  ${triangles} triangoli  ${positions.count} vertici  ${bones.length} ossa`);
console.log(`${clip.name} ${result.clip.duration} s  ${samples+1} campioni a 60 Hz`);
console.log(`min ${result.min.join(' ')}  max ${result.max.join(' ')}`);
console.log(`distanza massima da (0, 0.95, 0): ${result.maxDistanceFromCenter} m`);
