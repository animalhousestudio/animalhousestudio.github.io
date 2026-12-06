import { PerspectiveCamera } from 'three';
import { BEAR_SCALE, EYE_HEIGHT } from '../rooms/layout.mjs';

// Keep the viewpoint over the capsule. The shoulders move back under the eyes
// as the bear goes down onto its forepaws.
export const SPRINT_EYE_HEIGHT = .88 * BEAR_SCALE;
export const SPRINT_BODY_SETBACK = .37 * BEAR_SCALE;

export function createBearSprintCamera(eye) {
  const view = new PerspectiveCamera();
  return {
    update(blend) {
      if (!blend) return eye;
      view.position.copy(eye.position);
      view.position.y -= (EYE_HEIGHT - SPRINT_EYE_HEIGHT) * blend * blend;
      view.quaternion.copy(eye.quaternion);
      view.fov = eye.fov;
      view.aspect = eye.aspect;
      view.near = eye.near;
      view.far = eye.far;
      view.projectionMatrix.copy(eye.projectionMatrix);
      view.projectionMatrixInverse.copy(eye.projectionMatrixInverse);
      view.updateMatrixWorld();
      return view;
    },
  };
}
