import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import bearUrl from '../assets/models/player-bear.glb?url';
import { BEAR_SCALE, EYE_HEIGHT } from '../rooms/layout.mjs';
import { createLollipopEquipment } from './lollipopEquipment.mjs';
import { createCoasterPaws } from './coasterPaws.mjs';
import { attachOpenBearPaws } from './openBearPaws.mjs';
import { BEAR_EYE_FORWARD, BEAR_GALLOP_DROP, createBearGallop } from './bearGallop.mjs';
import { SPRINT_BODY_SETBACK } from './bearSprintCamera.mjs';
import { createBearWalk, createRestingLeftArm } from './bearWalk.mjs';

// The same rig carries the player through standing, walking and four-legged running.
export function createFirstPersonBody(scene, player) {
  const root = new THREE.Group();
  root.name = 'FirstPersonBear';
  root.scale.setScalar(BEAR_SCALE);
  scene.add(root); // Metres, outside the environment's WORLD_SCALE group.
  const equipment = createLollipopEquipment();
  const mugEquipment = createLollipopEquipment({ matches: node => node.name === 'ATTACH_R_Mug_Grip' || node.name.startsWith('PROP_R_Mug_') });
  equipment.collect();
  let carryBones = [];
  let gallop,mixer,paws,restingArm,pawVisuals,walk,loaded=false;
  let sprintBlend = 0;
  const ready = new GLTFLoader().loadAsync(bearUrl).then(gltf => {
    gltf.scene.getObjectByName('Head_Bear_Separate').visible = false;
    gltf.scene.traverse(node => {
      if (node.isMesh) {
        // Conservative for skinned geometry whose extremities move outside rest bounds.
        node.frustumCulled = false;
      }
    });
    // The exported props have centred grip roots. Exchange the sockets while
    // retaining each prop’s local geometry and the orientation of its logo.
    const candy = gltf.scene.getObjectByName('ATTACH_L_Lollipop_Grip');
    const mug = gltf.scene.getObjectByName('ATTACH_R_Mug_Grip');
    const leftHand = candy.parent, rightHand = mug.parent;
    const leftPosition = candy.position.clone(), leftRotation = candy.quaternion.clone();
    rightHand.add(candy);
    candy.position.copy(mug.position);
    candy.quaternion.copy(mug.quaternion);
    leftHand.add(mug);
    mug.position.copy(leftPosition);
    mug.quaternion.copy(leftRotation);
    mug.rotateY(Math.PI);
    equipment.attach(gltf.scene);
    mugEquipment.attach(gltf.scene);
    root.add(gltf.scene);
    if (gltf.animations.length) {
      mixer = new THREE.AnimationMixer(gltf.scene);
      const idle = gltf.animations.find(clip => clip.name.includes('Idle_Hold')) ?? gltf.animations[0];
      mixer.clipAction(idle).play();
      mixer.update(0);
    }
    pawVisuals=attachOpenBearPaws(gltf.scene);
    pawVisuals.update({rightHeld:equipment.equipped});paws=createCoasterPaws(gltf.scene);restingArm=createRestingLeftArm(gltf.scene);
    carryBones = ['upper_armR', 'forearmR'].map(name => {
      const bone = gltf.scene.getObjectByName(name);
      return [bone, bone.quaternion.clone()];
    });
    gallop=createBearGallop(gltf.scene);
    walk=createBearWalk(gltf.scene);
    loaded=true;
    return root;
  });
  root.visible=false;
  return {
    root, ready, equipment, mugEquipment,
    get sprintBlend() { return sprintBlend; },
    poseForCoaster(){paws?.apply(root);},
    prepareWalk() { walk.prepare(); },
    prepareSprint() {
      gallop.update(0, 0, .5);
      gallop.reset();
    },
    prepareFirstDraw(render) {
      // Shader compilation alone doesn't upload vertex buffers. Include the
      // walking grip and both open paws in the splash's existing world draw.
      const rightPaw = pawVisuals.open.R;
      const wasOpen = rightPaw.visible, wasVisible = root.visible;
      const culled = [];
      try {
        root.visible = rightPaw.visible = true;
        root.traverseVisible(node => {
          if (node.isMesh && node.frustumCulled) {
            culled.push(node);
            node.frustumCulled = false;
          }
        });
        render();
      } finally {
        for (const node of culled) node.frustumCulled = true;
        rightPaw.visible = wasOpen;
        root.visible = wasVisible;
      }
    },
    update(dt, visible, riding=false) {
      gallop?.reset();
      paws?.reset();
      if (riding || !visible || mugEquipment.equipped) restingArm?.reset();
      root.visible = visible && loaded;
      const onFoot = visible && loaded && !riding && !player.attachedPole && !player.swimming && !player.jetpackEnabled;
      sprintBlend = onFoot ? player.sprintBlend : 0;
      const eyeForward = BEAR_EYE_FORWARD + SPRINT_BODY_SETBACK * sprintBlend;
      // Blender -Y becomes glTF +Z. Keep the authored horizontal eye offset.
      root.rotation.set(0, player.yaw, 0);
      root.position.set(
        player.camera.position.x - Math.sin(player.yaw) * eyeForward,
        player.camera.position.y - EYE_HEIGHT,
        player.camera.position.z - Math.cos(player.yaw) * eyeForward,
      );
      if (visible) mixer?.update(dt);
      const speed = Math.hypot(player.velocity.x, player.velocity.z);
      const free = { L: !mugEquipment.equipped, R: 'carry' };
      if (visible && !riding) for (const [bone, rest] of carryBones) bone.quaternion.copy(rest);
      if (visible && !riding && free.L) restingArm?.apply();
      walk?.update({
        dt, speed,
        active: visible && !riding && player.grounded && !player.swimming && !player.jetpackEnabled,
        arms: visible && !riding ? free : { L: false, R: false },
        posedArms: true,
      });
      gallop?.update(dt, speed, sprintBlend);
      root.position.y -= BEAR_GALLOP_DROP * BEAR_SCALE * sprintBlend;
      const stow = THREE.MathUtils.smoothstep(sprintBlend, .16, .64);
      equipment.setStowProgress(stow);
      mugEquipment.setStowProgress(stow);
      pawVisuals?.update({leftHeld:mugEquipment.equipped && stow < 1,rightHeld:equipment.equipped && stow < 1,riding});
    },
  };
}
