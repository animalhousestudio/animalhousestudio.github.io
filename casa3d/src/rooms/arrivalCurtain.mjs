import {
  Box3, BufferGeometry, CanvasTexture, CylinderGeometry, DoubleSide, Float32BufferAttribute,
  Group, InstancedMesh, LatheGeometry, MathUtils, Matrix4, Mesh, MeshStandardMaterial,
  RepeatWrapping, SRGBColorSpace, Uint8BufferAttribute, Vector2, Vector3,
} from 'three';
import { BASE_HOUSE_X, BASE_HOUSE_Z } from './layout.mjs';
import { ENTRY_STEPS } from './entry.mjs';

// Model-local units. The top clears the dome even from the elevated flight path.
const halfWidth = 17.4, height = 34, bottom = -.65;
const printSpan = 16.4;
const openingSeconds = 3.5;

function paintedMap(width, height, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext('2d'), width, height);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

function velvetMap(logo) {
  // The border and velvet are horizontally uniform outside the logo. UVs there
  // sample the edge texels, so only the printed strip needs texture storage.
  return paintedMap(384, 512, (ctx, w, h) => {
    const velvet = ctx.createLinearGradient(0, 0, 0, h);
    velvet.addColorStop(0, '#96132b');
    velvet.addColorStop(.38, '#cc1935');
    velvet.addColorStop(.78, '#ae122b');
    velvet.addColorStop(1, '#7e1028');
    ctx.fillStyle = velvet;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#d6a354';
    for (const v of [15, 21, 732, 738]) ctx.fillRect(0, Math.round(h * v / 768), w, 2);
    if (!logo.naturalWidth) return;
    const logoWidth = w * .94;
    const logoHeight = logoWidth * logo.naturalHeight / logo.naturalWidth * (h / height) / (w / printSpan);
    ctx.drawImage(logo, (w - logoWidth) / 2, h * .53 - logoHeight / 2, logoWidth, logoHeight);
  });
}

function clothGeometry() {
  // Two independent selvedges meet at x=0. Their UVs share one continuous print.
  const positions = [], gathered = [], colors = [], uvs = [], indices = [];
  const columns = 72, rows = 8;
  for (const side of [-1, 1]) {
    const start = positions.length / 3;
    for (let row = 0; row <= rows; row++) {
      const v = row / rows;
      for (let col = 0; col <= columns; col++) {
        const u = col / columns; // outer pole to centre seam
        const phase = u * Math.PI * 18 + .44 * Math.sin(Math.PI * u) * (1 - v);
        const fold = Math.cos(phase);
        const y = bottom + height * v - .25 * Math.sin(Math.PI * u) * v;
        const z = .31 * fold * (1 + .35 * (1 - v));
        positions.push(side * halfWidth * (1 - u), y, z);
        // The middle gathers tightly at the tie point, the skirt fans out below it.
        const spread = .042 + .17 * (v - .46) ** 2 * 4;
        gathered.push(side * halfWidth * (1 - u * spread),
          y + (1 - v) * u * (1.7 + .25 * fold), z * .68 + .35 * u * Math.sin(v * Math.PI));
        const shade = Math.round(255 * (.61 + .39 * (.5 + .5 * fold)));
        colors.push(shade, shade, shade);
        uvs.push(.5 + side * halfWidth * (1 - u) / printSpan, v);
        if (row === rows || col === columns) continue;
        const a = start + row * (columns + 1) + col, b = a + columns + 1;
        if (side < 0) indices.push(a, a + 1, b, a + 1, b + 1, b);
        else indices.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setIndex(indices);
  geometry.setAttribute('position', new Float32BufferAttribute(gathered, 3));
  geometry.computeVertexNormals();
  geometry.morphAttributes.normal = [geometry.attributes.normal.clone()];
  geometry.morphAttributes.position = [geometry.attributes.position];
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new Uint8BufferAttribute(colors, 3, true));
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

function poleMap() {
  const map = paintedMap(128, 64, (ctx, w, h) => {
    ctx.fillStyle = '#64392d';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < w; i += 4) {
      ctx.fillStyle = i % 12 ? '#794537' : '#512d25';
      ctx.fillRect(i, 0, 1, h);
    }
    for (let x = 0; x < w; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x + 16, 6);
      ctx.lineTo(x + 28, 32);
      ctx.lineTo(x + 16, 58);
      ctx.lineTo(x + 4, 32);
      ctx.closePath();
      ctx.fillStyle = '#284b49';
      ctx.fill();
      ctx.strokeStyle = '#edbe74';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#cf9247';
      ctx.fillRect(x + 14, 26, 4, 12);
    }
    ctx.fillStyle = '#e2b065';
    ctx.fillRect(0, 0, w, 3);
  });
  map.wrapT = RepeatWrapping;
  map.repeat.y = 8;
  return map;
}

export function createArrivalCurtain(logo) {
  const root = new Group();
  root.name = 'ArrivalCurtain';
  // Turn the western foot away from the track while the middle clears the uplight.
  root.position.set(BASE_HOUSE_X + 1.35, 0, BASE_HOUSE_Z + ENTRY_STEPS.front + 2.19);
  root.rotation.y = MathUtils.degToRad(-9);
  const cloth = new Mesh(clothGeometry(), new MeshStandardMaterial({
    map: velvetMap(logo), vertexColors: true, roughness: 1, side: DoubleSide,
  }));
  cloth.name = 'SplitVelvet';
  cloth.renderOrder = -1;
  root.add(cloth);

  const top = bottom + height;
  const profile = [[.82, -1.5], [.82, .22], [.68, .35], [.68, .68], [.54, .83],
    [.44, 1.24], [.42, top - .8], [.62, top - .62], [.62, top + .22],
    [.37, top + .36], [.55, top + .65], [.46, top + 1], [0, top + 1.7]];
  const lathe = new LatheGeometry(profile.map(([r, y]) => new Vector2(r, y)), 16);
  const uv = lathe.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setY(i, (lathe.attributes.position.getY(i) + 1.5) / (top + 3.2));
  const poles = new InstancedMesh(lathe, new MeshStandardMaterial({ map: poleMap(), roughness: .64 }), 2);
  poles.name = 'CurtainPoles';
  const poleShape = new LatheGeometry([[.82, -1.5], [.82, .35], [.44, 1.24], [.44, top],
    [0, top + 1.7]].map(([r, y]) => new Vector2(r, y)), 8);
  const collisionSource = [-1, 1].map((side, index) => {
    const matrix = new Matrix4().makeTranslation(side * halfWidth, 0, 0);
    poles.setMatrixAt(index, matrix);
    return { geometry: poleShape, matrix };
  });
  root.add(poles);
  const rail = new Mesh(new CylinderGeometry(.17, .17, halfWidth * 2, 10),
    new MeshStandardMaterial({ color: 0xb18a50, roughness: .5, metalness: .35 }));
  rail.rotation.z = Math.PI / 2;
  rail.position.y = top;
  root.add(rail);
  root.userData.worldLocalBounds = new Box3(new Vector3(-halfWidth - .82, -1.5, -.82),
    new Vector3(halfWidth + .82, top + 1.7, .82));
  return {
    root, collisionSource,
    get opened(){return cloth.morphTargetInfluences[0]>=1;},
    update(closed, elapsed, reducedMotion) {
      cloth.morphTargetInfluences[0] = closed ? 0 : elapsed === null || reducedMotion
        ? 1 : MathUtils.smoothstep(elapsed, 0, openingSeconds);
    },
  };
}
