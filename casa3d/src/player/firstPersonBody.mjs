import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import bearUrl from '../assets/models/player-bear.glb?url';
import { EYE_HEIGHT } from '../rooms/layout.mjs';
import { createLollipopEquipment } from './lollipopEquipment.mjs';
import { createCoasterPaws } from './coasterPaws.mjs';
import { attachOpenBearPaws } from './openBearPaws.mjs';
import { createBearWalk } from './bearWalk.mjs';

// One full body, with an independent camera. This initial trial uses the hold/idle pose.
export function createFirstPersonBody(scene, player) {
  const root = new THREE.Group();
  root.name = 'FirstPersonBear';
  scene.add(root); // Metres, outside the environment's WORLD_SCALE group.
  const equipment = createLollipopEquipment();
  const mugEquipment = createLollipopEquipment({ matches: node => node.name === 'ATTACH_R_Mug_Grip' || node.name.startsWith('PROP_R_Mug_') });
  let mixer,paws,relaxedPaws,pawVisuals,walk,loaded=false,retainForCompile=false;
  const ready = new GLTFLoader().loadAsync(bearUrl).then(gltf => {
    gltf.scene.traverse(node => {
      if (node.name.startsWith('Head_Bear_Separate')) node.visible = false;
      if (node.isMesh) {
        // Conservative for skinned geometry whose extremities move outside rest bounds.
        node.frustumCulled = false;
      }
    });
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
    pawVisuals.update();paws=createCoasterPaws(gltf.scene);relaxedPaws=createCoasterPaws(gltf.scene,{relaxed:true});
    walk=createBearWalk(gltf.scene);
    loaded=true;
    return root;
  });
  root.visible=false;
  return {
    root, ready, equipment, mugEquipment,
    poseForCoaster(){paws?.apply(root);},
    retainForCompile(hold){retainForCompile=hold;if(hold)root.visible=true;},
    update(dt, visible, riding=false) {
      paws?.reset();
      relaxedPaws?.reset();
      root.visible = retainForCompile || (visible && loaded);
      // Blender -Y becomes glTF +Z. Keep the authoring eye reference .291 m ahead of the body.
      root.rotation.set(0, player.yaw, 0);
      root.position.set(
        player.camera.position.x - Math.sin(player.yaw) * .291,
        player.camera.position.y - EYE_HEIGHT,
        player.camera.position.z - Math.cos(player.yaw) * .291,
      );
      if (visible) mixer?.update(dt);
      const speed = Math.hypot(player.velocity.x, player.velocity.z);
      const driven = walk?.update({
        dt, speed,
        active: visible && !riding && player.grounded && !player.swimming && !player.jetpackEnabled,
        arms: { L: !equipment.equipped, R: !mugEquipment.equipped },
      }) ?? { L: false, R: false };
      pawVisuals?.update({leftHeld:equipment.equipped,rightHeld:mugEquipment.equipped,riding});
      const relaxL = !equipment.equipped && !driven.L;
      const relaxR = !mugEquipment.equipped && !driven.R;
      if (visible && !riding && (relaxL || relaxR)) relaxedPaws?.apply(root, { L: relaxL, R: relaxR });
    },
  };
}
