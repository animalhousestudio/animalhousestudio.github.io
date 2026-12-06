import { Bone, BufferAttribute, DynamicDrawUsage, Euler, Group, MathUtils, Quaternion, Skeleton, SkinnedMesh, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const MAX_DRAWN_PENGUINS = 12;
const TAU = Math.PI * 2;
const jointNames = ['Corpo', 'Testa', 'PinnaL', 'PinnaR', 'ZampaL', 'ZampaR'];

// Keep the bind pose and weights from Blender. Reserve a bounded number of
// slots in one draw, so distant colonies never multiply meshes or materials.
export function createPenguinColonyModel(source, capacity = MAX_DRAWN_PENGUINS) {
  source.updateMatrixWorld(true);
  const skin = source.getObjectByProperty('isSkinnedMesh', true);
  if (!skin?.geometry.index || Array.isArray(skin.material)) throw new Error('Invalid penguin mesh');
  const { bones: originals } = skin.skeleton;
  const originalIndex = new Map(originals.map((bone, index) => [bone, index]));
  const jointIndices = jointNames.map(name => originals.findIndex(bone => bone.name.replace(/[^A-Za-z]/g, '') === name));
  if (jointIndices.some(index => index < 0)) throw new Error('Missing penguin joints');
  const base = skin.geometry;
  const palettes = Array.from({ length: 4 }, (_, i) => base.getAttribute(`_livrea${i}`)?.array);
  if (palettes.some(palette => !palette)) throw new Error('Missing penguin palette');
  const triangleIndices = base.index.count;
  const tracks = [], parts = [], bones = [], roots = [];
  let geometry;
  try {
    for (let slot = 0; slot < capacity; slot++) {
      const root = new Group();
      roots.push(root);
      const joints = originals.map(() => new Bone());
      const rest = originals.map((original, i) => {
        const joint = joints[i], parent = originalIndex.get(original.parent);
        const parentBasis = parent === undefined ? new Quaternion() : original.parent.getWorldQuaternion(new Quaternion());
        if (parent === undefined) {
          root.add(joint);
          original.matrixWorld.decompose(joint.position, joint.quaternion, joint.scale);
        } else {
          joints[parent].add(joint);
          joint.position.copy(original.position);
          joint.quaternion.copy(original.quaternion);
          joint.scale.copy(original.scale);
        }
        return { joint, parentBasis, inverseParent: parentBasis.clone().invert(),
          position: joint.position.clone(), rotation: joint.quaternion.clone() };
      });
      tracks.push({ root, joints: jointIndices.map(index => rest[index]), palette: -1 });

      const part = base.clone().applyMatrix4(skin.matrixWorld);
      parts.push(part);
      for (let i = 0; i < palettes.length; i++) part.deleteAttribute(`_livrea${i}`);
      part.setAttribute('color', new BufferAttribute(new Float32Array(palettes[0].length), 3));
      const indices = part.getAttribute('skinIndex').array;
      for (let i = 0; i < indices.length; i++) indices[i] += bones.length;
      bones.push(...joints);
    }
    geometry = mergeGeometries(parts);
  } finally {
    parts.forEach(part => part.dispose());
  }
  if (!geometry) throw new Error('Incompatible penguin geometry');
  geometry.attributes.color.setUsage(DynamicDrawUsage);
  const material = skin.material.clone();
  material.vertexColors = true;
  const mesh = new SkinnedMesh(geometry, material);
  mesh.name = 'AsteroidPenguins';
  mesh.frustumCulled = false;
  mesh.add(...roots);
  mesh.bind(new Skeleton(bones));
  geometry.setDrawRange(0, 0);

  const angles = new Euler(), rotation = new Quaternion(), movement = new Vector3();
  let colorsDirty = false;

  function setJoint({ joint, position, rotation: rest, parentBasis, inverseParent }, x, y, z, dy = 0, dz = 0) {
    rotation.setFromEuler(angles.set(x, y, z)).premultiply(inverseParent).multiply(parentBasis);
    joint.quaternion.copy(rotation).multiply(rest);
    joint.position.copy(position).add(movement.set(0, dy, dz).applyQuaternion(inverseParent));
  }

  function poseActor(slot, actor, pose, animate) {
    const track = tracks[slot];
    const [body, head, left, right, leftFoot, rightFoot] = track.joints;
    track.root.position.copy(pose.position);
    track.root.rotation.y = pose.yaw;
    track.root.scale.setScalar(actor.size);
    let pitch = -.025, roll = 0, headYaw = 0, headPitch = 0, flippers = .04, wingBias = 0, bodyY = 0;
    let lift = 0, stride = 0, strideLength = 0;
    const walking = animate && actor.mode !== 'idle';
    const t = pose.elapsed;
    if (walking) {
      const length = actor.lengths.at(-1);
      const cycles = Math.round(length / (.40 * actor.size));
      strideLength = length / cycles / actor.size;
      stride = pose.distance / length * cycles + actor.phase;
      roll = .104 * Math.sin(TAU * stride);
      bodyY = .009 * (1 - Math.cos(TAU * 2 * stride));
      headPitch = .065 * Math.sin(TAU * stride + .8);
      headYaw = pose.action === 'spread' ? .22 * Math.sin(t * 2 + actor.phase * TAU) : .03;
      flippers += .05 * Math.cos(TAU * stride);
    } else if (animate && pose.action === 'hop') {
      const crouch = MathUtils.smoothstep(t, .05, .34) * (1 - MathUtils.smoothstep(t, .40, .65));
      const airborne = MathUtils.clamp((t - .64) / .64, 0, 1);
      const landing = MathUtils.smoothstep(t, 1.23, 1.35) * (1 - MathUtils.smoothstep(t, 1.53, 2.45));
      const effort = MathUtils.smoothstep(t, .16, .6) * (1 - MathUtils.smoothstep(t, 1.23, 1.56));
      lift = .36 * 4 * airborne * (1 - airborne);
      flippers += effort * (.86 + .53 * Math.sin(t * 29));
      pitch += .28 * crouch - .18 * lift + .23 * landing;
      bodyY -= .047 * crouch + .037 * landing;
      roll = .15 * landing;
      headPitch = -.20 * effort + .12 * landing;
    } else if (animate && pose.action === 'flutter') {
      const shake = MathUtils.smoothstep(t, .12, .5) * (1 - MathUtils.smoothstep(t, 1.7, 2.55));
      flippers += shake * (.32 + .28 * Math.sin(t * 15));
      wingBias = .13 * shake;
      headYaw = .37 * shake * Math.cos(t * 2.1);
      headPitch = .16 * shake;
    } else if (animate) {
      headYaw = .22 * Math.sin(t * 1.04 + actor.phase * 4);
      headPitch = .07 * Math.cos(t * 1.48);
      flippers += .034 * Math.sin(t * 2.5);
    }
    setJoint(body, pitch, 0, roll, bodyY);
    setJoint(head, headPitch, headYaw, -roll * .38);
    setJoint(left, -roll, 0, flippers + wingBias);
    setJoint(right, roll, 0, -flippers + wingBias);
    for (const [i, foot] of [leftFoot, rightFoot].entries()) {
      const phase = MathUtils.euclideanModulo(stride + i * .5, 1);
      const swing = MathUtils.clamp((phase - .6) / .4, 0, 1);
      const step = phase < .6 ? strideLength * (.3 - phase)
        : strideLength * (.6 * MathUtils.smoothstep(swing, 0, 1) - .3);
      const toeLift = walking ? .058 * Math.sin(Math.PI * swing) ** 2 : 0;
      setJoint(foot, -.11 * toeLift / .058, 0, 0, toeLift, step);
    }
    track.root.position.y += lift;
    if (track.palette !== actor.palette) {
      track.palette = actor.palette;
      geometry.attributes.color.array.set(palettes[actor.palette], slot * palettes[0].length);
      colorsDirty = true;
    }
    return lift;
  }

  return {
    mesh, poseActor,
    setCount(count) {
      geometry.setDrawRange(0, count * triangleIndices);
      mesh.visible = count > 0;
      if (colorsDirty) geometry.attributes.color.needsUpdate = true;
      colorsDirty = false;
    },
    dispose() {
      mesh.removeFromParent();
      mesh.skeleton.dispose();
      geometry.dispose();
      material.dispose();
    },
  };
}
