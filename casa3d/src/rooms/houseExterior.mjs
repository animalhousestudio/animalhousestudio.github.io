import * as THREE from 'three';
import { SIDE_PORTALS } from './access.mjs';
import { ENTRY_STEPS } from './entry.mjs';
import { BASE_FLOOR_Y } from './layout.mjs';

const finishes = {
  CURVE_PaintedTimber_Pearl: 0xddd2bd,
  CURVE_PaintedTimber_Warm: 0xd6c9b0,
  CURVE_PaintedTimber_Shadow: 0xcbbda4,
  M01_Sage_Timber: 0x63766b,
  CURVE_AgedOak_Trim: 0x8e623f,
  CURVE_Oak_Highlights: 0xba925d,
  M03_Antique_Walnut: 0x65402e,
  M01_Rose_Limestone: 0xb39780,
  M01_Foundation_Stone: 0x86776b,
  CURVE_Slate_BlueGrey: 0x334956,
  CURVE_Slate_RaisedSeams: 0x536d70,
  CURVE_Observatory_PaleZinc: 0x78928a,
  MAGIC_Glow_Amber: 0xf7b571,
  MAGIC_Glow_Violet: 0xb6a3cd,
  MAGIC_Glow_Teal: 0x85bbb1,
  MAGIC_Glow_Rose: 0xe0a39b,
  MAGIC_Glow_Lime: 0xc0c387,
};

function canvasTexture(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'));
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function makeGrain() {
  const texture = canvasTexture(256, 128, ctx => {
    const pixels = ctx.createImageData(256, 128);
    for (let y = 0; y < 128; y++) {
      for (let x = 0; x < 256; x++) {
        const bend = Math.sin(x * Math.PI / 128) * 1.6 + Math.cos(x * Math.PI / 64 + y * Math.PI / 64) * .8;
        const line = Math.cos((y + bend + Math.sin(y * Math.PI / 32) * 2.4) * Math.PI / 8) ** 10;
        const fleck = ((x * 131 + y * 263) ^ (x * y * 31)) & 7;
        const value = 249 - line * 14 - fleck;
        pixels.data.set([value, value, value, 255], (y * 256 + x) * 4);
      }
    }
    ctx.putImageData(pixels, 0, 0);
  });
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

function makeGlass() {
  return canvasTexture(128, 128, ctx => {
    const tint = ctx.createLinearGradient(0, 0, 128, 128);
    for (const [stop, color] of [[0, '#7b9d9c'], [.34, '#607d7d'], [.56, '#c0ab87'], [1, '#dbad72']]) {
      tint.addColorStop(stop, color);
    }
    ctx.fillStyle = tint;
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = '#fff4d629';
    ctx.beginPath();
    ctx.moveTo(13, 0); ctx.lineTo(25, 0); ctx.lineTo(118, 128); ctx.lineTo(100, 128);
    ctx.fill();
  });
}

// These meshes have no authored UVs. Window coordinates follow each pane,
// and the grain follows the board in mansion space across adjacent segments.
function mapSurface(mesh, project) {
  const position = mesh.geometry.attributes.position;
  const uv = new Float32Array(position.count * 2);
  const point = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    point.fromBufferAttribute(position, i);
    const [u, v] = project(point);
    uv[i * 2] = u;
    uv[i * 2 + 1] = v;
  }
  mesh.geometry = mesh.geometry.clone();
  mesh.geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

function finishSurfaces(exterior) {
  const grain = makeGrain();
  const glassMap = makeGlass();
  const windows = {
    warm: new THREE.MeshStandardMaterial({ name: 'House_WindowAmber', color: 0xe4c7a0,
      emissive: 0xd19e6d, emissiveIntensity: .24, map: glassMap, emissiveMap: glassMap,
      roughness: .44, side: THREE.DoubleSide }),
    cool: new THREE.MeshStandardMaterial({ name: 'House_WindowBlue', color: 0x637b88,
      emissive: 0x799da2, emissiveIntensity: .19, map: glassMap, emissiveMap: glassMap,
      roughness: .39, side: THREE.DoubleSide }),
  };
  const adjusted = new Set();
  exterior.updateWorldMatrix(true, true);
  const inverse = exterior.matrixWorld.clone().invert();
  let pane = 0;
  exterior.traverse(node => {
    if (!node.isMesh) return;
    const cladding = node.name.includes('Clapboard');
    const leftRight = /_(Left|Right)_Clapboard/.test(node.name);
    if (cladding) {
      const local = new THREE.Matrix4().multiplyMatrices(inverse, node.matrixWorld);
      mapSurface(node, point => {
        point.applyMatrix4(local);
        return [(leftRight ? point.z : point.x) / 1.9, point.y / .86];
      });
    }
    const material = node.material;
    if (!adjusted.has(material) && Object.hasOwn(finishes, material.name)) {
      adjusted.add(material);
      material.color.setHex(finishes[material.name]);
      if (material.name.startsWith('CURVE_PaintedTimber_')) material.map = grain;
      if (material.name.startsWith('MAGIC_Glow_')) {
        material.emissive.copy(material.color);
        material.emissiveIntensity = .85;
      }
    }
    if (!/Glass|Amber_Window/.test(material.name)
      || /Conservatory|AVIARY|ObsDome/.test(node.name)) return;
    node.geometry.computeBoundingBox();
    const { min, max } = node.geometry.boundingBox;
    const axis = max.x - min.x >= max.z - min.z ? 'x' : 'z';
    const width = Math.max(.001, max[axis] - min[axis]), height = Math.max(.001, max.y - min.y);
    mapSurface(node, point => [(point[axis] - min[axis]) / width, (point.y - min.y) / height]);
    // Alternate occasional lit windows with unlit ones, independent of viewpoint.
    node.material = /Fanlight/.test(node.name) || pane++ % 3 === 1 ? windows.cool : windows.warm;
  });
}

const iron = new THREE.MeshStandardMaterial({ name: 'House_PatinatedIron', color: 0x304042, roughness: .55, metalness: .35 });
const brass = new THREE.MeshStandardMaterial({ name: 'House_SatinBrass', color: 0xb08850, roughness: .45, metalness: .45 });
const oak = new THREE.MeshStandardMaterial({ name: 'House_OiledOak', color: 0x765038, roughness: .72 });
const inset = new THREE.MeshStandardMaterial({ name: 'House_DoorInset', color: 0x424e49, roughness: .68 });
const copper = new THREE.MeshStandardMaterial({ name: 'House_ObservatoryCopper', color: 0x587775,
  metalness: .32, roughness: .55, side: THREE.DoubleSide });
const box = new THREE.BoxGeometry(1, 1, 1);

function addMesh(parent, name, material, position, size, geometry = box) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  mesh.position.set(...position);
  mesh.scale.set(...size);
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function addEntryDetails(group) {
  const { minX, maxX, front, back, top, landingBack } = ENTRY_STEPS;
  const postHeight = .21;
  const treadY = z => top * (front - z) / (front - back);
  const lowEnd = front - .17;
  const upperEnd = landingBack + .36;
  for (const x of [minX + .035, maxX - .035]) {
    for (const z of [lowEnd, 9.61, 8.51, back, upperEnd]) {
      const y = z < back ? top : treadY(z);
      addMesh(group, 'EntryRailPost', iron, [x, y + postHeight / 2, z], [.036, postHeight, .036]);
      addMesh(group, 'EntryRailFoot', brass, [x, y + .014, z], [.073, .028, .073]);
    }
    const rise = top - treadY(lowEnd), run = lowEnd - back;
    const rail = addMesh(group, 'EntryHandrailSlope', oak,
      [x, treadY(lowEnd) + postHeight + rise / 2, (back + lowEnd) / 2],
      [.074, .048, Math.hypot(rise, run) + .05]);
    rail.rotation.x = Math.atan2(rise, run);
    addMesh(group, 'EntryHandrailLanding', oak, [x, top + postHeight, (back + upperEnd) / 2],
      [.074, .048, back - upperEnd + .06]);
  }
}

const arch = new THREE.Shape();
arch.moveTo(-.5, 0);
arch.lineTo(.5, 0);
arch.lineTo(.5, .7);
arch.quadraticCurveTo(.5, 1, 0, 1);
arch.quadraticCurveTo(-.5, 1, -.5, .7);
arch.closePath();
const doorPanel = new THREE.ExtrudeGeometry(arch, {
  depth: .085, steps: 1, bevelEnabled: false, curveSegments: 8,
});

function addSideDoor(parent, name, x, y, z, width, height, direction) {
  const door = new THREE.Group();
  door.name = name;
  door.position.set(x, y, z);
  door.rotation.y = direction * Math.PI / 2;
  parent.add(door);
  addMesh(door, 'SealedOakDoor', oak, [0, -.018, -.04], [width, height, 1], doorPanel);
  for (const side of [-1, 1]) {
    addMesh(door, 'RecessedDoorPanel', inset, [side * width / 4, height * .36, .05],
      [width * .36, height * .59, .02]);
    addMesh(door, 'DoorPull', brass, [side * .09, height * .31, .082], [.047, .16, .045]);
  }
}

function addSideDoors(group) {
  const center = ([left, right]) => (left + right) / 2;
  addSideDoor(group, 'VerandaClosure', -7.88, BASE_FLOOR_Y[1], center(SIDE_PORTALS[1].west), 1.86, 3.26, -1);
  addSideDoor(group, 'AviaryClosure', -7.63, BASE_FLOOR_Y[2], center(SIDE_PORTALS[2].west), 1.82, 3.23, -1);
  addSideDoor(group, 'EastBridgeClosure', 7.89, BASE_FLOOR_Y[2], center(SIDE_PORTALS[2].east), 1.74, 3.46, 1);
  addSideDoor(group, 'WestBridgeClosure', -7.54, BASE_FLOOR_Y[3], center(SIDE_PORTALS[3].west), 1.71, 2.70, -1);
  addSideDoor(group, 'EastTowerClosure', 12.55, 9.78, .1, 1.43, 3.31, -1);
  addSideDoor(group, 'WestTowerClosure', -11.16, 17.2, 4.09, .91, 1.86, 1);
}

function addObservatoryShutter(group) {
  // Follow the two authored aperture rails. The raised fold sheds light
  // differently from the rim and overlaps the glass at the sides.
  const profile = [
    [-1.07, 33.54], [-.42, 33.50], [.32, 33.35], [1.04, 33.14],
    [1.77, 32.75], [2.43, 32.31], [2.98, 31.77], [3.45, 30.99],
    [3.77, 30.23], [3.91, 29.29],
  ];
  const vertices = [], indices = [];
  for (const [x, y] of profile) {
    vertices.push(x, y, -1.79, x, y + .095, -1.045, x, y, -.30);
  }
  for (let row = 0; row < profile.length - 1; row++) {
    const start = row * 3;
    for (const i of [start, start + 1]) indices.push(i, i + 1, i + 3, i + 1, i + 4, i + 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  addMesh(group, 'ObservatoryShutter', copper, [0, 0, 0], [1, 1, 1], geometry);
}

export function addHouseExteriorDetails(exterior) {
  finishSurfaces(exterior);
  const details = new THREE.Group();
  details.name = 'HouseExteriorDetails';
  exterior.add(details);
  addEntryDetails(details);
  addSideDoors(details);
  addObservatoryShutter(details);
}
