import { InstancedMesh, PlaneGeometry, ShaderMaterial } from 'three';

export function makeContactShadows(count, name) {
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `
      varying vec2 footprint;
      void main() {
        footprint = uv * 2.0 - 1.0;
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      varying vec2 footprint;
      void main() {
        float shade = 1.0 - smoothstep(.02, 1.0, dot(footprint, footprint));
        gl_FragColor = vec4(.018, .013, .013, shade * .34);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new InstancedMesh(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), material, count);
  mesh.name = name;
  mesh.frustumCulled = false;
  mesh.count = 0;
  return mesh;
}
