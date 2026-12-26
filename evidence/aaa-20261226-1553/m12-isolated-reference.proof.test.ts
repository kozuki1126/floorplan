/** Temporary CPU-only independent artifact proof. Do not include in app source or normal exports. */
import {describe,it,expect,vi,afterEach} from 'vitest';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import * as THREE from 'three';
import {GLTFExporter} from 'three/examples/jsm/exporters/GLTFExporter.js';
import {planIsolatedRegisteredWallReference,OLD_NORMAL_GLB_SHA,REFERENCE_ARCHIVE_SHA,REGISTERED_WALL_REFERENCE_SCOPE,type IsolatedWallReferenceRequest} from './registeredWallIsolatedReference';
class TestFileReader {
 result:ArrayBuffer|string|null=null;
 onloadend:(()=>void)|null=null;
 readAsArrayBuffer(blob:Blob){void blob.arrayBuffer().then(buffer=>{this.result=buffer;this.onloadend?.();});}
}
const sha=(x:Uint8Array)=>createHash('sha256').update(x).digest('hex');
afterEach(()=>vi.unstubAllGlobals());
describe('temporary explicit reference GLB artifact; no normal renderer or public export',()=>{
 it('exports exact archived A/B independent 2 role mesh surfaces with no normal context',async()=>{
  const input=process.env.M12_REFERENCE_ARCHIVE_DIR,out=process.env.M12_REFERENCE_OUT;if(!input||!out)throw Error('actual source/output dirs required');
  mkdirSync(out,{recursive:false});
  vi.stubGlobal('FileReader',TestFileReader);
  for(const variant of ['t120','t300']as const){
   const tag=variant==='t120'?'A-t120-2160':'B-t300-2160',jsonPath=resolve(input,tag,'input.json'),normalPath=resolve(input,tag,'normal.glb');
   const before=readFileSync(jsonPath),old=readFileSync(normalPath);
   expect(sha(before)).toBe(REFERENCE_ARCHIVE_SHA[variant]);expect(sha(old)).toBe(OLD_NORMAL_GLB_SHA);
   const request:IsolatedWallReferenceRequest={variant,edgeId:'e2',wallId:'front-wall-authored',openingId:'front-passage-authored',entranceId:'entry',upperPolicy:'actual-old-upper-clipped-reference'};
   const plan=await planIsolatedRegisteredWallReference(before.toString('utf8'),request);if(!plan.ok)throw Error(plan.reason);
   const m=plan.manifest,root=new THREE.Group();root.name='M12_Isolated_Registered_Wall_Reference';
   root.userData={scope:REGISTERED_WALL_REFERENCE_SCOPE,sourceArchiveSha:m.sourceArchiveSha,oldNormalGlbSha:m.oldNormalGlbSha,oldRawDomainEvidenceBlob:m.oldRawDomainEvidenceBlob,normalOwnerState:m.normalOwnerState,normalFacadeUnchanged:true,referenceOnly:true,levelId:m.levelId,edgeId:m.edgeId,wallId:m.wallId,openingId:m.openingId,coordinateUnit:'m',coordinateFrame:'document-world',sourceThicknessMm:m.sourceThicknessTicks/10,sourceHeightMm:m.sourceHeightTicks/10,upperReferenceTopFlMm:m.referenceHeightTicks/10,expectedTriangles:m.expectedTriangles,omittedRoles:m.omitted};
   const geometries:THREE.BufferGeometry[]=[],materials:THREE.Material[]=[];
   try{
    for(const role of ['registered-wall-design-reference','old-upper-shell-reference']as const){
     const faces=m.faces.filter(f=>f.role===role),positions:number[]=[],indices:number[]=[];
     expect(faces.length).toBeGreaterThan(0);
     for(const f of faces){const offset=positions.length/3;positions.push(...f.worldVerticesM.flat());indices.push(offset,offset+1,offset+2,offset,offset+2,offset+3);}
     const g=new THREE.BufferGeometry();geometries.push(g);g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setIndex(indices);g.computeVertexNormals();g.computeBoundingBox();
     expect(g.index!.count).toBe(faces.length*6);expect(g.getAttribute('position').count).toBe(faces.length*4);
     const color=m.cells.find(c=>c.role===role)!.materialColor,mat=new THREE.MeshStandardMaterial({color,roughness:.85,metalness:0,side:THREE.FrontSide});mat.name=role;materials.push(mat);
     const mesh=new THREE.Mesh(g,mat);mesh.name=role;
     mesh.userData={role,referenceOnly:true,sourceArchiveSha:m.sourceArchiveSha,oldNormalGlbSha:m.oldNormalGlbSha,faceCount:faces.length,...(role==='registered-wall-design-reference'?{wallId:m.wallId,openingId:m.openingId}:{oldCellIds:m.cells.filter(c=>c.role===role).map(c=>c.oldCellId),generatedUpperReference:true})};
     root.add(mesh);
    }
    expect(root.children.length).toBe(2);
    const glb=await new GLTFExporter().parseAsync(root,{binary:true,onlyVisible:true,truncateDrawRange:true});expect(glb).toBeInstanceOf(ArrayBuffer);
    const bytes=new Uint8Array(glb as ArrayBuffer);writeFileSync(resolve(out,variant+'.reference.glb'),bytes,{flag:'wx'});
    writeFileSync(resolve(out,variant+'.manifest.json'),JSON.stringify({...m,referenceGlbSha:sha(bytes),referenceGlbBytes:bytes.length},null,2),{flag:'wx'});
    expect(readFileSync(jsonPath).equals(before)).toBe(true);expect(readFileSync(normalPath).equals(old)).toBe(true);
   }finally{root.clear();geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());}
  }
 },60000);
});
