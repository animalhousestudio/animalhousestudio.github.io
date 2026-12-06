import { BufferGeometry, Color, Float32BufferAttribute, Group, Mesh, MeshStandardMaterial, SphereGeometry, Vector3 } from 'three';
import { batchStaticArchitecture } from '../rooms/optimize.mjs';

// Elliptical sections follow the hook from the nail bed to its worn tip.
function curvedClaw() {
  const positions = [], colors = [], indices = [];
  const rings = [[0,0,.013,.010],[.015,-.004,.016,.012],[.035,-.005,.014,.011],[.055,0,.010,.008],[.070,.010,.005,.004],[.080,.021,.0007,.0007]];
  const shades = [0x514539,0x776a51,0x998a69,0xb7aa86,0xcbbb95,0xdfd5b8];
  rings.forEach(([y,z,rx,rz], i) => {
    const color = new Color(shades[i]);
    for (let j = 0; j < 8; j++) {
      const angle = j * Math.PI / 4;
      positions.push(rx*Math.cos(angle), y, z+rz*Math.sin(angle));
      colors.push(color.r, color.g, color.b);
      if (i) {
        const a = (i-1)*8+j, b = (i-1)*8+(j+1)%8;
        indices.push(a,a+8,b,b,a+8,b+8);
      }
    }
  });
  const geometry = new BufferGeometry();
  geometry.setIndex(indices);
  geometry.setAttribute('position',new Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new Float32BufferAttribute(colors,3));
  geometry.computeVertexNormals();
  return geometry;
}

// Canonical paw: fingers +Y, pads +Z. On the ride +Z points straight down.
export function createOpenBearPaw(fur = new MeshStandardMaterial({color:0x17191b,roughness:1})) {
  const root=new Group();root.name='OpenBearPaw';root.userData.palmNormal=[0,0,1];
  const pad=new MeshStandardMaterial({color:0x545052,roughness:1});
  const horn=new MeshStandardMaterial({vertexColors:true,roughness:.54});
  const sphere=new SphereGeometry(1,16,10);sphere.clearGroups();
  function oval(name,x,y,z,sx,sy,sz,material){
    const mesh=new Mesh(sphere,material);mesh.name=name;mesh.position.set(x,y,z);mesh.scale.set(sx,sy,sz);root.add(mesh);
  }
  oval('Broad_Palm',0,.115,0,.123,.16,.067,fur);
  oval('Furry_Wrist',0,-.025,-.004,.09,.10,.07,fur);
  oval('Central_Pad',0,.12,.068,.097,.103,.016,pad);
  oval('Wrist_Pad',0,-.007,.064,.055,.035,.014,pad);
  const clawGeometry=curvedClaw();
  for(let i=0;i<5;i++){
    const x=(i-2)*.05,y=.25+.04*(1-Math.abs(i-2)/2);
    oval('Toe_'+i,x,y,0,.042,.066,.054,fur);
    oval('Toe_Pad_'+i,x,y+.005,.05,.029,.038,.012,pad);
    const claw=new Mesh(clawGeometry,horn);claw.name='Claw_'+i;
    claw.position.set(x,y+.039,-.019);claw.scale.setScalar(1-.09*Math.abs(i-2));claw.rotation.z=-(i-2)*.07;root.add(claw);
  }
  return root;
}

// Each curled claw follows one terminal phalanx. Extend its existing hook
// about the nail bed and shade it in the same bone space as the open claws.
function finishGripClaws(mesh) {
  const geo = mesh.geometry;
  const { position, skinIndex } = geo.attributes;
  const groups = new Map(), point = new Vector3();
  for (let i = 0; i < position.count; i++) {
    const bone = skinIndex.getX(i);
    const length = point.fromBufferAttribute(position,i).applyMatrix4(mesh.bindMatrix)
      .applyMatrix4(mesh.skeleton.boneInverses[bone]).length();
    if (!groups.has(bone)) groups.set(bone, []);
    groups.get(bone).push({i,length});
  }
  const colors = new Float32BufferAttribute(new Float32Array(position.count*3),3);
  const base = new Color(0x665946), tip = new Color(0xd4c59e), shade = new Color();
  for (const vertices of groups.values()) {
    vertices.sort((a,b) => a.length-b.length);
    const start = vertices[0], span = vertices.at(-1).length-start.length;
    const origin = new Vector3().fromBufferAttribute(position,start.i);
    for (const {i,length} of vertices) {
      const t = (length-start.length)/(span || 1);
      point.fromBufferAttribute(position,i).sub(origin).multiplyScalar(1.22).add(origin);
      position.setXYZ(i,point.x,point.y,point.z);
      shade.copy(base).lerp(tip,t);
      colors.setXYZ(i,shade.r,shade.g,shade.b);
    }
  }
  geo.setAttribute('color', colors);
  geo.computeBoundingSphere();
  mesh.material = new MeshStandardMaterial({vertexColors:true,roughness:.54});
}

// The authored grip paws share three skinned meshes. Partition their triangles
// by skeleton side so one held hand can keep its exact grip independently.
export function attachOpenBearPaws(model) {
  const source=model.getObjectByName('Hands_Bear_Paws'),grips={L:[],R:[]},open={};
  const meshes=[];source?.traverse(node=>{if(node.isSkinnedMesh)meshes.push(node);});
  for(const mesh of meshes){
    if (mesh.material.name.includes('ivory claws')) {
      mesh.geometry = mesh.geometry.clone();
      finishGripClaws(mesh);
    }
    const geometry=mesh.geometry,a=geometry.attributes,index=geometry.index,sides={L:[],R:[]};
    const count=index?.count??a.position.count;
    for(let i=0;i<count;i+=3){
      const ids=[0,1,2].map(k=>index?index.getX(i+k):i+k);let weight=0;
      for(const id of ids)for(let k=0;k<4;k++){
        const name=mesh.skeleton.bones[a.skinIndex.getComponent(id,k)].name;
        weight+=a.skinWeight.getComponent(id,k)*(name.endsWith('L')?1:name.endsWith('R')?-1:0);
      }
      if(!weight)weight=ids.reduce((sum,id)=>sum+a.position.getX(id),0);
      sides[weight>=0?'L':'R'].push(...ids);
    }
    mesh.visible=false;
    for(const side of ['L','R']){
      const copy=mesh.clone(false);copy.name=mesh.name+'_Grip_'+side;copy.geometry=geometry.clone();
      copy.geometry.setIndex(sides[side]);copy.geometry.clearGroups();copy.visible=false;
      mesh.parent.add(copy);grips[side].push(copy);
    }
  }
  let coat;
  model.getObjectByName('Body_Bear_Fur').traverse(node => {
    if (node.material?.name.includes('near-black fur')) coat = node.material;
  });
  for(const side of ['L','R']){
    const paw=createOpenBearPaw(coat);paw.name='OpenBearPaw_'+side;
    batchStaticArchitecture(paw,Infinity);model.getObjectByName('hand'+side)?.add(paw);open[side]=paw;
  }
  let previousMask = -1;
  return {
    open,grips,
    update({leftHeld=false,rightHeld=false,riding=false}={}){
      const mask = riding ? 0 : Number(leftHeld) + 2 * Number(rightHeld);
      if (mask === previousMask) return;
      previousMask = mask;
      for(const [side,held]of [['L',leftHeld],['R',rightHeld]]){
        open[side].visible=riding||!held;
        for(const mesh of grips[side])mesh.visible=!riding&&held;
      }
    },
  };
}
