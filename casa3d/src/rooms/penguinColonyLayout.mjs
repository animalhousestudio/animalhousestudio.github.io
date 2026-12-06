import { Box3, MathUtils, Vector3 } from 'three';
import { LANDING_Z } from '../arrival.mjs';
import { WORLD_SCALE } from './layout.mjs';
import { getPondRadius, POND_FOOTPRINTS } from './pondLayout.mjs';
import { naturalRockPlacements } from './rockLayout.mjs';
import { noise } from './terrainDetail.mjs';

const TAU = 2 * Math.PI;
const SAMPLES = 144;
const FILE_SIZE = 5;
const SPACING = 1.28;
export const PENGUIN_RADIUS = 1.1;

const clearings = [
  { id: 'landing', x: 11, z: LANDING_Z * WORLD_SCALE - 25, yaw: .22, file: true },
  { id: 'east', x: 115, z: 57, yaw: -.71, file: true },
  { id: 'west', x: -106, z: 59, yaw: 2.24, file: true },
  { id: 'north', x: 65, z: -111, yaw: -.4, file: true },
  { id: 'orchard', x: -99, z: -83, yaw: 1.45, file: false },
  { id: 'south', x: 40, z: 146, yaw: -.42, file: false },
];

function oval(x, z, width, depth, yaw) {
  const points = [], lengths = [0];
  const sin = Math.sin(yaw), cos = Math.cos(yaw);
  for (let i = 0; i <= SAMPLES; i++) {
    const angle = TAU * i / SAMPLES;
    const a = width * Math.sin(angle), b = depth * Math.cos(angle);
    const point = new Vector3(x + a * cos + b * sin, 0, z - a * sin + b * cos);
    if (i > 0) lengths.push(lengths[i - 1] + point.distanceTo(points[i - 1]));
    points.push(point);
  }
  const length = lengths.at(-1);
  return {
    length,
    sample(distance, target) {
      const metres = MathUtils.euclideanModulo(distance, length);
      let a = 0, b = SAMPLES;
      while (b - a > 1) {
        const mid = (a + b) >> 1;
        if (lengths[mid] > metres) b = mid;
        else a = mid;
      }
      return target.lerpVectors(points[a], points[b], (metres - lengths[a]) / (lengths[b] - lengths[a]));
    },
  };
}

function spread(progress) {
  return MathUtils.smoothstep(progress, .64, .77) * (1 - MathUtils.smoothstep(progress, .86, .98));
}

export function createPenguinColonyLayout(heightAt, { blocked = () => false, trees = [], supports = [],
  catRoutes = [] } = {}) {
  const obstacles = [
    ...naturalRockPlacements.map(({ x, z, size }) => [x * WORLD_SCALE, z * WORLD_SCALE, size * WORLD_SCALE * .58]),
    ...trees.map(({ x, z }) => [x * WORLD_SCALE, z * WORLD_SCALE, .85]),
    ...supports.filter(support => support.column).map(({ position }) => [position.x, position.z, .55]),
    ...catRoutes.map(({ centre, radius }) => [centre.x, centre.z, radius + .5]),
  ];
  const actors = [], grounds = [];
  const bounds = new Box3();
  const neighbour = new Vector3();

  function grounded(point, clearance = .56) {
    const { x, z } = point;
    const lx = x / WORLD_SCALE, lz = z / WORLD_SCALE;
    const height = heightAt(lx, lz);
    if (!Number.isFinite(height) || POND_FOOTPRINTS.some(pond => getPondRadius(pond, lx, lz, .42) < 1)
      || obstacles.some(([ox, oz, radius]) => (x - ox) ** 2 + (z - oz) ** 2 < (radius + clearance) ** 2)) return false;
    point.y = height * WORLD_SCALE;
    return !blocked(point);
  }

  function track(path, offset, side = 0, stagger = 0) {
    const points = [], lengths = [0];
    for (let i = 0; i <= SAMPLES; i++) {
      const progress = i / SAMPLES;
      const metres = progress * path.length + offset + stagger * spread(progress);
      const point = path.sample(metres, new Vector3());
      path.sample(metres + .10, neighbour).sub(point).normalize();
      const width = side * spread(progress);
      point.x += neighbour.z * width;
      point.z -= neighbour.x * width;
      const previous = points.at(-1);
      if (!grounded(point)) return null;
      if (previous) {
        const step = Math.hypot(point.x - previous.x, point.z - previous.z);
        if (Math.abs(point.y - previous.y) > step * .26) return null;
        lengths.push(lengths.at(-1) + step);
      }
      points.push(point);
    }
    return { points, lengths };
  }

  function occupy(spec, mode, slot, data) {
    const index = clearings.indexOf(spec) * 8 + slot;
    const points = data.points ?? [data.position];
    const localBounds = new Box3().setFromPoints(points).expandByVector(new Vector3(1.15, 2.1, 1.15));
    const actor = {
      ...data, id: `penguin-${spec.id}-${slot + 1}`, clearing: spec.id, mode,
      size: .89 + noise(index, 41) * .23, palette: (slot + clearings.indexOf(spec)) % 4, localBounds,
      phase: noise(index, 88), idle: slot % 2 ? 'flutter' : 'hop',
    };
    actors.push(actor);
    grounds.push(points);
    bounds.union(localBounds);
  }

  const awayFromOthers = point => grounds.every(points => points.every(other =>
    (point.x - other.x) ** 2 + (point.z - other.z) ** 2 >= 1.8 ** 2));
  for (const spec of clearings) {
    let centre = spec;
    if (spec.file) {
      for (let attempt = 0; attempt < 36; attempt++) {
        const angle = attempt * 2.399963;
        const r = Math.sqrt(attempt) * 2.1;
        const x = spec.x + r * Math.cos(angle), z = spec.z + r * Math.sin(angle);
        const path = oval(x, z, 5.2, 3.75, spec.yaw + (attempt % 4) * .37);
        const file = [];
        for (let i = 0; i < FILE_SIZE; i++) {
          const route = track(path, -i * SPACING, [0, -1.15, 1.34, -.85, 1.08][i], [0, -.22, .45, -.28, .34][i]);
          if (!route) break;
          file.push(route);
        }
        if (file.length !== FILE_SIZE || !file.every(route => route.points.every(awayFromOthers))) continue;
        const period = path.length / .64;
        const start = spec.id === 'landing' ? 0 : noise(spec.x, 61);
        for (const [i, route] of file.entries()) occupy(spec, 'file', i, { ...route, period, start });
        centre = { x, z, yaw: spec.yaw };
        break;
      }
    }
    for (let attempt = 0; attempt < 32; attempt++) {
      const a = spec.yaw + attempt * 2.399963;
      const radius = (spec.file ? 8.5 : 1) + .22 * attempt;
      const path = oval(centre.x + radius * Math.cos(a), centre.z + radius * Math.sin(a), 2.45, 1.65, a);
      const route = track(path, 0);
      if (!route || !route.points.every(awayFromOthers)) continue;
      occupy(spec, 'roam', 5, { ...route, period: path.length / .56, start: noise(spec.x, 62) });
      break;
    }
    const wanted = spec.file ? 2 : 1;
    for (let placed = 0, attempt = 0; placed < wanted && attempt < 45; attempt++) {
      const a = spec.yaw + 1.2 + attempt * 2.399963;
      const radius = (spec.file ? 7.25 : 3.75) + .18 * attempt;
      const point = new Vector3(centre.x + radius * Math.cos(a), 0, centre.z + radius * Math.sin(a));
      if (!grounded(point, .75) || !awayFromOthers(point)) continue;
      occupy(spec, 'idle', 6 + placed++, { position: point, yaw: -a + 1.4 });
    }
  }
  return { actors, bounds };
}

export function samplePenguin(actor, seconds, pose, reviewing = false) {
  if (actor.mode === 'idle') {
    pose.position.copy(actor.position);
    pose.yaw = actor.yaw;
    pose.distance = 0;
    pose.elapsed = reviewing ? seconds : MathUtils.euclideanModulo(seconds + actor.phase * 17, 15 + actor.phase * 10);
    pose.action = pose.elapsed < 2.7 ? actor.idle : 'idle';
    return pose;
  }

  const { points, lengths } = actor;
  const progress = MathUtils.euclideanModulo(seconds / actor.period + (reviewing && actor.mode === 'file' ? 0 : actor.start), 1);
  const index = progress * SAMPLES;
  const i = Math.floor(index), t = index - i;
  const previous = points[(i + SAMPLES - 1) % SAMPLES];
  const next = points[(i + 2) % SAMPLES];
  const a = points[i], b = points[i + 1];
  const start = Math.atan2(b.x - previous.x, b.z - previous.z);
  const end = Math.atan2(next.x - a.x, next.z - a.z);
  pose.position.lerpVectors(a, b, t);
  pose.yaw = start + (MathUtils.euclideanModulo(end - start + Math.PI, TAU) - Math.PI) * t;
  pose.distance = MathUtils.lerp(lengths[i], lengths[i + 1], t);
  pose.elapsed = seconds;
  pose.action = actor.mode === 'roam' ? 'roam' : spread(progress) > .02 ? 'spread' : 'file';
  return pose;
}
