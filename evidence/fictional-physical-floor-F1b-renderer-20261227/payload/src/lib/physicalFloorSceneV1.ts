import * as THREE from 'three';
import type { StoreProject } from '../types';
import { FLOOR_TOP_TRIANGLE_INDICES_V1, type FloorPartitionResultV1, type FloorPartitionCellV1 } from './physicalFloorPartitionV1';
import { deriveLegacyFloorUvV1, evaluateLegacyFloorUvV1, type FloorUvTriangleV1, type FloorUvVertexV1 } from './physicalFloorWorldUvV1';

export type ReadyPhysicalFloorPartitionV1=Extract<FloorPartitionResultV1,{status:'ready'}>;
type ProjectFrame=Pick<StoreProject,'frontage'|'depth'>;
function fail(issue:string):never{throw new Error('個別床仕上げ: '+issue);}
const near=(a:number,b:number,tol=1e-6)=>Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<=tol;
const sourceX=(x:number,p:ProjectFrame)=>x/10000-p.frontage/2;
const sourceZ=(y:number,p:ProjectFrame)=>y/10000-p.depth/2;
const stockRepeatM=1.2;

/** First physical pilot supports only existing illustrative dark-tile; registered/material image paths remain HOLD. */
export function assertPhysicalFloorPilotMaterialsV1(partition:ReadyPhysicalFloorPartitionV1):void{
  for(const row of partition.owners){
    if(row.owner.kind==='global-fallback')continue;
    if(row.owner.material.kind!=='procedural'||row.owner.material.preset!=='dark-tile')fail('未対応の個別床材');
  }
}
function assertTileMaterial(material:THREE.MeshStandardMaterial,project:ProjectFrame):void{
  if(!(material instanceof THREE.MeshStandardMaterial)||material.transparent||material.opacity!==1)fail('床材の不透明条件が一致しません');
  // Explicit low-cost viewport policy may intentionally omit all PBR maps. Detailed artifact has no such exception.
  if(material.userData.renderingPolicyPbr==='off'){
    if(material.map||material.normalMap||material.roughnessMap)fail('床材の省略方針が一致しません');
    return;
  }
  const maps=[material.map,material.normalMap,material.roughnessMap];
  for(const tex of maps){
    if(!tex||tex.wrapS!==THREE.RepeatWrapping||tex.wrapT!==THREE.RepeatWrapping||!tex.matrixAutoUpdate||
      !near(tex.repeat.x,project.frontage/stockRepeatM)||!near(tex.repeat.y,project.depth/stockRepeatM)||
      !near(tex.offset.x,0)||!near(tex.offset.y,0)||!near(tex.center.x,0)||!near(tex.center.y,0)||!near(tex.rotation,0))fail('床材の1.2m周期が一致しません');
  }
}
function sourceTriangles(mesh:THREE.Mesh,partition:ReadyPhysicalFloorPartitionV1,project:ProjectFrame){
  if(mesh.children.length||Array.isArray(mesh.material)||!(mesh.material instanceof THREE.Material)||
    mesh.position.x!==0||mesh.position.z!==0||!mesh.quaternion.equals(new THREE.Quaternion())||!mesh.scale.equals(new THREE.Vector3(1,1,1))||
    mesh.userData.footprintRegionId!==partition.footprintRegionId||mesh.userData.footprintSlab!==true||
    !Array.isArray(mesh.userData.verticalFloorPenetrationIds)||mesh.userData.verticalFloorPenetrationIds.length)fail('元床スラブ識別が一致しません');
  const g=mesh.geometry,p=g.getAttribute('position'),n=g.getAttribute('normal'),uv=g.getAttribute('uv');
  if(!(p instanceof THREE.BufferAttribute)||!(n instanceof THREE.BufferAttribute)||!(uv instanceof THREE.BufferAttribute)||
    p.itemSize!==3||n.itemSize!==3||uv.itemSize!==2||p.count!==n.count||p.count!==uv.count||
    !Object.values(g.attributes).every(a=>a instanceof THREE.BufferAttribute&&a.count===p.count)||Object.keys(g.morphAttributes).length||
    g.drawRange.start!==0||g.drawRange.count!==Infinity)fail('未対応の元床形状');
  let topY=-Infinity;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);if(![x,y,z].every(Number.isFinite))fail('元床座標');topY=Math.max(topY,y);}
  const all=Array.from({length:g.index?.count??p.count},(_,i)=>g.index?g.index.getX(i):i);
  if(all.length%3||all.some(i=>!Number.isInteger(i)||i<0||i>=p.count))fail('元床インデックス');
  const top:FloorUvTriangleV1[]=[],body:number[]=[];
  const cornerKeys:string[][]=[];
  const expected={minX:sourceX(partition.bounds.minX,project),maxX:sourceX(partition.bounds.maxX,project),minZ:sourceZ(partition.bounds.minY,project),maxZ:sourceZ(partition.bounds.maxY,project)};
  let total=0;
  for(let i=0;i<all.length;i+=3){
    const ids=all.slice(i,i+3);
    if(ids.every(k=>near(p.getY(k),topY)&&n.getY(k)>.999999&&near(n.getX(k),0)&&near(n.getZ(k),0))){
      const vertices=ids.map(k=>({point:{x:p.getX(k),z:p.getZ(k)},uv:{u:uv.getX(k),v:uv.getY(k)}})) as unknown as FloorUvTriangleV1;
      const [a,b,c]=vertices.map(v=>v.point);
      const twice=(b.z-a.z)*(c.x-a.x)-(b.x-a.x)*(c.z-a.z);
      if(!(twice>0))fail('元床上面の向き');
      total+=twice/2;
      const keys=vertices.map(v=>{
        const x=near(v.point.x,expected.minX)?'0':near(v.point.x,expected.maxX)?'1':null;
        const z=near(v.point.z,expected.minZ)?'0':near(v.point.z,expected.maxZ)?'1':null;
        if(x===null||z===null)fail('元床上面範囲');
        return x+z;
      });
      if(new Set(keys).size!==3)fail('元床上面の重複頂点');
      top.push(vertices);cornerKeys.push(keys);
    }else body.push(...ids);
  }
  if(top.length!==2||!body.length||!near(total,partition.areaM2,1e-5)||new Set(cornerKeys.flat()).size!==4)fail('元床上面の面積');
  const diagonal=cornerKeys[0].filter(k=>cornerKeys[1].includes(k));
  if(diagonal.length!==2||diagonal[0][0]===diagonal[1][0]||diagonal[0][1]===diagonal[1][1])fail('元床上面の分割');
  const map=deriveLegacyFloorUvV1(top);
  if(!map)fail('元床UVが連続しません');
  return {topY,body,map};
}
function topGeometry(cells:readonly FloorPartitionCellV1[],project:ProjectFrame,topY:number,uvFor:(x:number,z:number)=>{u:number;v:number}|null):THREE.BufferGeometry{
  const positions:number[]=[],normals:number[]=[],uvs:number[]=[],indices:number[]=[];
  for(const cell of cells){
    const start=positions.length/3;
    for(const p of cell.corners){
      const x=sourceX(p.x,project),z=sourceZ(p.y,project),uv=uvFor(x,z);
      if(!uv||![x,z,uv.u,uv.v].every(Number.isFinite))fail('上面UV');
      positions.push(x,topY,z);normals.push(0,1,0);uvs.push(uv.u,uv.v);
    }
    for(const index of FLOOR_TOP_TRIANGLE_INDICES_V1)indices.push(start+index);
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));g.setIndex(indices);g.computeBoundingBox();g.computeBoundingSphere();
  return g;
}
/** Build assigned physical floor, no source mesh/material mutation. Caller owns old geometry disposal on success. */
export function createPartitionedShellFloorV1(original:THREE.Mesh,partition:ReadyPhysicalFloorPartitionV1,project:ProjectFrame,makeTileMaterial:()=>THREE.MeshStandardMaterial):THREE.Group{
  assertPhysicalFloorPilotMaterialsV1(partition);
  if(project.frontage<=0||project.depth<=0)fail('元床原点');
  const source=sourceTriangles(original,partition,project);
  const group=new THREE.Group();
  group.name='Shell_Floor';group.position.copy(original.position);group.quaternion.copy(original.quaternion);group.scale.copy(original.scale);
  group.userData={...original.userData,physicalFloorPartitionV1:true,physicalFloorAreaDeciMm2:partition.areaDeciMm2};
  const geometries:THREE.BufferGeometry[]=[];let tile:THREE.MeshStandardMaterial|undefined;
  try{
    // Keep old attributes byte-for-byte, remove only the two top triangles from the draw index.
    const bodyGeometry=original.geometry.clone();
    geometries.push(bodyGeometry);bodyGeometry.setIndex(source.body);bodyGeometry.clearGroups();bodyGeometry.computeBoundingBox();bodyGeometry.computeBoundingSphere();
    const body=new THREE.Mesh(bodyGeometry,original.material);body.name='Shell_Floor_Body';
    body.userData={...original.userData,physicalFloorBodyV1:true};body.receiveShadow=original.receiveShadow;body.castShadow=original.castShadow;group.add(body);
    for(let index=0;index<partition.owners.length;index++){
      const row=partition.owners[index];
      const cells=partition.cells.filter(c=>c.ownerKey===row.owner.ownerKey);
      if(!cells.length){if(row.areaDeciMm2!=='0')fail('床材面積');continue;}
      const authored=row.owner.kind==='authored';
      if(authored&&!tile){tile=makeTileMaterial();assertTileMaterial(tile,project);}
      const g=topGeometry(cells,project,source.topY,authored?
        (x,z)=>({u:(x+project.frontage/2)/project.frontage,v:-(z+project.depth/2)/project.depth}):
        (x,z)=>evaluateLegacyFloorUvV1(source.map!,{x,z}));
      geometries.push(g);
      const mesh=new THREE.Mesh(g,authored?tile!:original.material);mesh.name='Shell_Floor_Top_'+index;
      mesh.userData={...original.userData,physicalFloorTopV1:true,physicalFloorOwnerKey:row.owner.ownerKey,physicalFloorAreaDeciMm2:row.areaDeciMm2,
        physicalFloorMaterialSource:{...row.owner.material},...(row.owner.kind==='authored'?{physicalFloorFinishRegionId:row.owner.regionId}:{})};
      mesh.receiveShadow=original.receiveShadow;mesh.castShadow=original.castShadow;group.add(mesh);
    }
    assertPartitionedShellFloorV1(group,partition,project);
    return group;
  }catch(error){
    for(const g of geometries)g.dispose();
    if(tile){const textures=new Set([tile.map,tile.normalMap,tile.roughnessMap,tile.bumpMap].filter((t):t is THREE.Texture=>!!t));textures.forEach(t=>{if(!t.userData.sharedResource)t.dispose();});if(!tile.userData.sharedResource)tile.dispose();}
    group.clear();throw error;
  }
}
/** Strict source owner and exact expected cell triangle stream check. Physical metadata is not semantic planning tint. */
export function assertPartitionedShellFloorV1(group:THREE.Group,partition:ReadyPhysicalFloorPartitionV1,project:ProjectFrame):void{
  if(group.name!=='Shell_Floor'||group.userData.physicalFloorPartitionV1!==true||group.userData.footprintRegionId!==partition.footprintRegionId||
    group.userData.physicalFloorAreaDeciMm2!==partition.areaDeciMm2)fail('床分割原本');
  const bodies=group.children.filter(c=>c.userData.physicalFloorBodyV1===true);
  if(bodies.length!==1||!(bodies[0] instanceof THREE.Mesh))fail('床本体');
  const body=bodies[0] as THREE.Mesh,bp=body.geometry.getAttribute('position'),bn=body.geometry.getAttribute('normal'),bi=body.geometry.index;
  const buv=body.geometry.getAttribute('uv');
  if(!bp||!bn||!buv||!bi||bi.count%3||body.children.length||body.position.lengthSq()!==0||!body.quaternion.equals(new THREE.Quaternion())||!body.scale.equals(new THREE.Vector3(1,1,1)))fail('床本体形状');
  let topY=-Infinity;for(let i=0;i<bp.count;i++)topY=Math.max(topY,bp.getY(i));
  if(group.position.x!==0||group.position.z!==0||!group.quaternion.equals(new THREE.Quaternion())||!group.scale.equals(new THREE.Vector3(1,1,1))||!near(group.position.y+topY,0))fail('床仕上げFL');
  for(let i=0;i<bi.count;i+=3){if([bi.getX(i),bi.getX(i+1),bi.getX(i+2)].every(k=>near(bp.getY(k),topY)&&bn.getY(k)>.999999))fail('床の二重上面');}
  // Body retains original raw top vertex attributes (unused by its index); recover old UV field independently.
  const oldTop:FloorUvVertexV1[]=[];
  for(let i=0;i<bp.count;i++)if(near(bp.getY(i),topY)&&bn.getY(i)>.999999)oldTop.push({point:{x:bp.getX(i),z:bp.getZ(i)},uv:{u:buv.getX(i),v:buv.getY(i)}});
  const unique=new Map<string,FloorUvVertexV1>();
  for(const v of oldTop){const key=v.point.x+','+v.point.z,prior=unique.get(key);if(prior&&(!near(prior.uv.u,v.uv.u)||!near(prior.uv.v,v.uv.v)))fail('床元UV重複');unique.set(key,v);}
  const old=[...unique.values()];if(old.length!==4)fail('床元UV頂点');
  let oldMap:ReturnType<typeof deriveLegacyFloorUvV1>=null;
  for(let a=0;a<4&&!oldMap;a++)for(let b=a+1;b<4&&!oldMap;b++)for(let c=b+1;c<4&&!oldMap;c++)oldMap=deriveLegacyFloorUvV1([[old[a],old[b],old[c]]]);
  if(!oldMap||old.some(v=>{const q=evaluateLegacyFloorUvV1(oldMap!,v.point);return !q||!near(q.u,v.uv.u)||!near(q.v,v.uv.v);}))fail('床元UV連続');
  const expected=partition.owners.filter(r=>r.areaDeciMm2!=='0');
  const tops=group.children.filter(c=>c.userData.physicalFloorTopV1===true);
  if(tops.length!==expected.length||group.children.length!==tops.length+1)fail('床仕上げ数');
  const seen=new Set<string>();
  for(const obj of tops){
    if(!(obj instanceof THREE.Mesh)||obj.children.length||obj.position.lengthSq()!==0||!obj.quaternion.equals(new THREE.Quaternion())||!obj.scale.equals(new THREE.Vector3(1,1,1)))fail('床仕上げ形状');
    const mesh=obj as THREE.Mesh,key=mesh.userData.physicalFloorOwnerKey,row=expected.find(r=>r.owner.ownerKey===key);
    if(!row||seen.has(key)||mesh.userData.physicalFloorAreaDeciMm2!==row.areaDeciMm2||JSON.stringify(mesh.userData.physicalFloorMaterialSource)!==JSON.stringify(row.owner.material)||
      (row.owner.kind==='authored'?mesh.userData.physicalFloorFinishRegionId!==row.owner.regionId:Object.hasOwn(mesh.userData,'physicalFloorFinishRegionId')))fail('床仕上げ原本');
    seen.add(key);
    if(row.owner.kind==='global-fallback'){if(mesh.material!==body.material)fail('元床材が変化しました');}
    else{if(!(mesh.material instanceof THREE.MeshStandardMaterial))fail('個別床材が欠落しています');assertTileMaterial(mesh.material,project);}
    const cells=partition.cells.filter(c=>c.ownerKey===key),p=mesh.geometry.getAttribute('position'),n=mesh.geometry.getAttribute('normal'),uv=mesh.geometry.getAttribute('uv'),idx=mesh.geometry.index;
    if(!p||!n||!uv||!idx||p.count!==cells.length*4||n.count!==p.count||uv.count!==p.count||idx.count!==cells.length*6)fail('床仕上げ面数');
    cells.forEach((cell,ci)=>{
      cell.corners.forEach((c,k)=>{
        const j=ci*4+k;
        if(!near(p.getX(j),sourceX(c.x,project))||!near(p.getY(j),topY)||!near(p.getZ(j),sourceZ(c.y,project))||!near(n.getX(j),0)||!near(n.getY(j),1)||!near(n.getZ(j),0)||![uv.getX(j),uv.getY(j)].every(Number.isFinite))fail('床仕上げ面座標');
        const expectedUv=row.owner.kind==='global-fallback'?evaluateLegacyFloorUvV1(oldMap!,{x:p.getX(j),z:p.getZ(j)}):{u:(p.getX(j)+project.frontage/2)/project.frontage,v:-(p.getZ(j)+project.depth/2)/project.depth};
        if(!expectedUv||!near(uv.getX(j),expectedUv.u)||!near(uv.getY(j),expectedUv.v))fail('床仕上げUV');
      });
      FLOOR_TOP_TRIANGLE_INDICES_V1.forEach((k,j)=>{if(idx.getX(ci*6+j)!==ci*4+k)fail('床仕上げ三角形');});
    });
  }
}
/** CG explicit physical admission after ordinary build; never rely on planning-mesh names. */
export function assertPhysicalFloorPartitionSceneV1(root:THREE.Object3D,partition:ReadyPhysicalFloorPartitionV1,project:ProjectFrame):void{
  const floors:THREE.Group[]=[];
  root.traverse(o=>{if(o.userData.physicalFloorPartitionV1===true){
    if(!(o instanceof THREE.Group)||o.parent?.userData.levelId!==partition.levelId)fail('床仕上げ階');
    floors.push(o as THREE.Group);
  }});
  if(floors.length!==1)fail('床仕上げ原本数');
  assertPartitionedShellFloorV1(floors[0],partition,project);
}
