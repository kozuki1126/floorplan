import {describe,expect,it,vi} from 'vitest';
import * as THREE from 'three';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {parseDocument} from '../lib/storage';
import {deriveTenantAuthoredGeometryReferenceV1,assertTenantAuthoredEvidenceV1,type TenantAuthoredGeometryReferenceV1} from '../lib/tenantAuthoredGeometryReferenceV1';
import {createDetailedExportScene} from './ThreePreview';

const bytes=readFileSync('evidence/fictional-retail-tenant-convenience-20261227/atelier-v2.floorplan.json');
const expected='c7090c33818523224691d958ac35ee2972c59787b3f989f8af724aca05d6eb17';
if(createHash('sha256').update(bytes).digest('hex')!==expected)throw Error('ATELIER test source changed');
const createSource=()=>{const d=parseDocument(bytes.toString('utf8'));if(!d)throw Error('native source');return {...d,activeLevelId:'level_ground'};};
const option:TenantAuthoredGeometryReferenceV1={profile:'tenant-authored-reference-only-v1',tenantId:'tenant-atelier',levelId:'level_ground',frontEdgeId:'atelier-e2',unknownFacilityGeometry:'omit-and-report'};
describe('private tenant-authored geometry reference only',()=>{
 it('authenticates authored source identities without approving owner/height/corridor',()=>{
  const s=createSource(),before=JSON.stringify(s);
  const r=deriveTenantAuthoredGeometryReferenceV1(s,option);
  expect(r).toMatchObject({frontOwner:'unknown',authoredWallIds:['wall-atelier-front','wall-atelier-stock-front','wall-atelier-stock-side'],authoredOpeningIds:['opening-atelier-entry','opening-atelier-left-glass','opening-atelier-right-glass','opening-atelier-stock'],unmodeledBoundaryEdgeIds:['atelier-e0','atelier-e1','atelier-e3'],unknownHeightReferenceIds:['atelier-height'],construction:'unverified',corridor:'unverified',walkthrough:'not-admitted'});
  expect(r.omittedGeneratedZoneBoundaryIds).toHaveLength(7);expect(JSON.stringify(s)).toBe(before);
  expect(Object.isFrozen(r)).toBe(true);expect(()=>assertTenantAuthoredEvidenceV1(r)).not.toThrow();expect(()=>assertTenantAuthoredEvidenceV1({...r})).toThrow('原本確認');
 });
 it('fails closed with missing/foreign choice, physical source edits or unsupported topology',()=>{
  const s=createSource();
  expect(()=>deriveTenantAuthoredGeometryReferenceV1(s,{...option,levelId:'other'})).toThrow();
  expect(()=>deriveTenantAuthoredGeometryReferenceV1(s,{...option,unknownFacilityGeometry:'other'} as never)).toThrow();
  const noWall={...s,walls:s.walls.filter(w=>w.id!=='wall-atelier-front')};expect(()=>deriveTenantAuthoredGeometryReferenceV1(noWall,option)).toThrow();
  const invalid={...s,openings:s.openings.map(o=>o.id==='opening-atelier-entry'?{...o,width:100}:o)};expect(()=>deriveTenantAuthoredGeometryReferenceV1(invalid,option)).toThrow();
  const overlap={...s,openings:[...s.openings,{...s.openings[1]!,id:'new-overlap'}]};expect(()=>deriveTenantAuthoredGeometryReferenceV1(overlap,option)).toThrow();
  expect(()=>deriveTenantAuthoredGeometryReferenceV1({...s,project:{...s.project,tenantContext:undefined}},option)).toThrow();
 });
 it('creates explicit authored-only fixtureless diagnostic scene; ordinary and absent-policy calls remain unchanged',async()=>{
  const s=createSource(),before=JSON.stringify(s),loader=vi.fn(async()=>new THREE.Group());
  const common={...s,fixtures:[],fixtureTypes:[],assets:[],loadGltfScene:loader,floorMaterialFactory:()=>new THREE.MeshStandardMaterial()};
  const old=await createDetailedExportScene({...common,cgOptions:{ceilingPolicy:'include-registered'}});
  const next=await createDetailedExportScene({...common,cgOptions:{ceilingPolicy:'include-registered'},tenantAuthoredGeometryReference:option});
  const oldAgain=await createDetailedExportScene({...common,cgOptions:{ceilingPolicy:'include-registered'}});
  const ordinary=await createDetailedExportScene(common);
  const audit=(r:THREE.Group)=>{let facade=0,shellWalls=0,baseboards=0,shellCutRows=0;const walls=new Set<string>(),openingIds=new Set<string>(),floorRows:any[]=[];
   r.updateMatrixWorld(true);
   r.traverse(o=>{if(o.userData.facadeDesign)facade++;if(o.userData.exteriorShellSolid===true)shellWalls++;if(o.userData.exteriorShellBaseboard===true)baseboards++;if(o.userData.facadeShellCutIds!==undefined||o.userData.facadeShellCell!==undefined)shellCutRows++;
    if(o.userData.selectableType==='wall'&&o instanceof THREE.Mesh&&!o.userData.exportExcluded)walls.add(o.userData.selectableId);
    if(o.userData.selectableType==='opening'&&o instanceof THREE.Group)openingIds.add(o.userData.selectableId);
    if(o.name==='Shell_Floor'&&o instanceof THREE.Mesh){const attr=o.geometry.attributes.position;floorRows.push({positions:Array.from(attr.array),indices:o.geometry.index?Array.from(o.geometry.index.array):null,matrix:o.matrixWorld.toArray()});}
   });return {facade,shellWalls,baseboards,shellCutRows,walls:[...walls].sort(),openingIds:[...openingIds].sort(),floorRows};
  };
  try{
   const a=audit(old.root),b=audit(next.root),a1=audit(oldAgain.root),n=audit(ordinary.root);
   expect(a.facade).toBeGreaterThan(0);expect(a.shellWalls).toBeGreaterThan(0);expect(a.baseboards).toBeGreaterThan(0);expect(a.shellCutRows).toBeGreaterThan(0);expect(a1).toEqual(a);expect(n.facade).toBe(a.facade);
   expect(b.facade).toBe(0);expect(b.shellWalls).toBe(0);expect(b.baseboards).toBe(0);expect(b.shellCutRows).toBe(0);expect(b.walls).toEqual(next.cgEvidence?.tenantAuthoredReference?.authoredWallIds);expect(b.openingIds).toEqual(next.cgEvidence?.tenantAuthoredReference?.authoredOpeningIds);
   expect(b.floorRows.length).toBeGreaterThan(0);expect(b.floorRows).toEqual(a.floorRows);expect(old.cgEvidence?.tenantAuthoredReference).toBeUndefined();expect(ordinary.cgEvidence).toBeUndefined();expect(loader).not.toHaveBeenCalled();expect(JSON.stringify(s)).toBe(before);
   await expect(createDetailedExportScene({...common,tenantAuthoredGeometryReference:option})).rejects.toThrow('明示CG専用');
   // Explicit one-native-fixture negative in non-DOM unit harness. The checkout's
   // kind=counter uses distributed contact policy; unlike floor shelf fixtures,
   // it never builds the browser Canvas instanced contact-shadow texture.
   const fixture=s.fixtures.find(f=>f.id==='fx-atelier-checkout')!;
   expect(fixture.kind).toBe('counter');expect(fixture.assetPresetId).toBe('storeexpress-61-830-18-1-white-smalltop-open-h1100');
   const type=s.fixtureTypes.find(t=>t.id===fixture.fixtureTypeId)!;
   const asset=s.assets.find(a=>a.id===type.assetModelId)!;expect(asset.id).toBe('builtin-storeexpress-61-830-18-1-white-smalltop-open-h1100-0.1.0-near-aa53d4ee1900');
   const rejectLoad=vi.fn(async()=>{throw Error('intentional native asset rejection');});
   await expect(createDetailedExportScene({...common,fixtures:[fixture],fixtureTypes:[type],assets:[asset],loadGltfScene:rejectLoad,cgOptions:{ceilingPolicy:'include-registered'},tenantAuthoredGeometryReference:option})).rejects.toThrow('CG用GLBの原本モデル確認が完了していません');
   expect(rejectLoad).toHaveBeenCalledOnce();expect(rejectLoad).toHaveBeenCalledWith(asset);
  }finally{old.dispose();next.dispose();oldAgain.dispose();ordinary.dispose();}
 });
});
