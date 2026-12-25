import {describe,it,expect} from 'vitest';
import type {TenantContextV1,TenantFrontageLayoutV1,Wall,Opening,MaterialDefinition,Point} from '../types';
import {type TenantInteriorPassageInput} from './tenantConceptInteriorPassage';
const src={state:'reference',label:'明示合成設計・実施工承認なし'}as const;
const level={id:'l2',height:3.5,elevation:1.2345};
const rect=(x:number,y:number,w:number,h:number):Point[]=>[{x,y},{x:x+w,y},{x:x+w,y:y+h},{x,y:y+h}];
/** Disposable explicitly authored open-front *alternative*, not a mutation or
 * an inferred open pose of the prior synthetic closed shutter sample. */
function candidateFixture():TenantInteriorPassageInput{
 const vertices=rect(0,0,8,12).map((q,i)=>({...q,id:'v'+i}));
 const tenant:TenantContextV1={schemaVersion:1,coordinateUnit:'m',mode:'commercial-tenant',id:'demo-tenant',levelId:level.id,facilityName:'合成施設',unitName:'別設計・開口あり',evidence:src,vertices,edges:vertices.map((p,i)=>({id:'e'+i,startVertexId:p.id,endVertexId:vertices[(i+1)%vertices.length]!.id,role:i===2?'mall-front':'unknown',owner:'tenant',evidence:src})),primaryFrontEdgeId:'e2',commonAreas:[{id:'common',name:'4m共用参考',polygon:rect(0,12,8,4),evidence:src}],fixedReferences:[{id:'unknown-column',name:'未確認柱',kind:'column',owner:'landlord',polygon:rect(.2,10,.3,.3),bottomFlM:null,topFlM:null,evidence:{state:'unknown'}}],heightLimits:[],utilityHandoffs:[]};
 const facade:TenantFrontageLayoutV1={schemaVersion:1,coordinateUnit:'mm',id:'demo-open-front',tenantId:tenant.id,levelId:level.id,edgeId:'e2',heightMm:2600,evidence:src,elements:[
 {id:'glass',kind:'panel',panelKind:'glass',rect:{startStationMm:0,endStationMm:2000,bottomFlMm:0,topFlMm:2600},evidence:src},
 {id:'entry',kind:'entrance',rect:{startStationMm:2000,endStationMm:3600,bottomFlMm:0,topFlMm:2100},evidence:src},
 {id:'above',kind:'panel',panelKind:'opaque',rect:{startStationMm:2000,endStationMm:3600,bottomFlMm:2100,topFlMm:2600},evidence:src},
 {id:'opaque',kind:'panel',panelKind:'opaque',rect:{startStationMm:3600,endStationMm:8000,bottomFlMm:0,topFlMm:2600},evidence:src},
 {id:'sign',kind:'sign',rect:{startStationMm:2000,endStationMm:3600,bottomFlMm:2200,topFlMm:2490},evidence:src},
 {id:'unknown-frontage',kind:'unknown',rect:null,evidence:{state:'unknown'}}
 ]};
 const wall:Wall={id:'interior-wall',name:'設計内装壁',levelId:level.id,start:{x:1,y:9},end:{x:7,y:9},thickness:.12,height:2.6,baseOffset:0,materialId:'ivory',phase:'new',locked:false};
 const opening:Opening={id:'passage',name:'設計通り抜け開口（負形）',hostWallId:wall.id,kind:'passage',offset:4.2,width:1.4,height:2.1,sillHeight:0,handing:'left',operation:'none',locked:false};
 const material:MaterialDefinition={id:'ivory',name:'合成設計アイボリー',category:'wall',baseColor:'#ded8c5',roughness:.8,metalness:0,opacity:1,textureScale:1};
 return {source:{project:{id:'distinct-authored-open-front-interior',tenantContext:tenant,tenantFrontageLayouts:[facade]},levels:[level],walls:[wall],openings:[opening],materials:[material]},edgeId:'e2',frontEntranceId:'entry',wallId:wall.id,passageId:opening.id};
}

import {deriveTenantFrontageGeometry}from './tenantFrontageGeometry';
import {buildTenantDepthConceptScene}from './tenantDepthConceptScene';
import {deriveTenantDepthConceptAdmission,parseTenantDepthDraft,EMPTY_TENANT_DEPTH_DRAFT,type TenantDepthConceptSelection}from './tenantDepthConceptAdmission';
const selection:TenantDepthConceptSelection={commonAreaId:'common',frontEntranceId:'entry',wallId:'interior-wall',passageId:'passage',stationMm:2800,normalOffsetMm:3900,verticalFovDeg:60};
function master(source:TenantInteriorPassageInput['source']){const r=deriveTenantFrontageGeometry(source.project.tenantContext,source.levels,source.project.tenantFrontageLayouts,['e2']);if(!r.ok)throw Error(r.issue);return r.master;}
describe('explicit depth concept app adapter, default never changed',()=>{
 it('exact M5+M6 source, 8 full role draws/48 tris and explicit camera, no source mutation',()=>{
  const i=candidateFixture(),before=JSON.stringify(i),m=master(i.source);
  const built=buildTenantDepthConceptScene(i.source,m,selection,16/9);expect(built.ok,JSON.stringify(built.ok?'pass':built)).toBe(true);if(!built.ok)throw Error(built.reason);
  try{expect(built.candidate.expectedDraws).toBe(8);expect(built.candidate.expectedTriangles).toBe(48);expect(built.candidate.materialCount).toBe(6);expect(built.candidate.textureCount).toBe(0);expect(built.candidate.expectedRoleIds).toEqual(built.expectedRoles);expect(built.expectedRoles).toContain('tenant-interior-floor-reference');expect(built.expectedRoles).toContain('lintel-wall');expect(built.candidate.camera.fov).toBe(60);expect(built.candidate.camera.position.toArray()).toEqual(built.depth.viewpoint.camera.eyeM);expect(built.depth.floor.sourceGrossBoundaryAreaM2).toBe(96);expect(JSON.stringify(i)).toBe(before);expect(built.candidate.root.children.every(x=>x.userData.exportExcluded===true)).toBe(true);}finally{built.candidate.dispose();}
 });
 it('source stale, missing actual wall, closed shutter, outside camera and crop fail closed',()=>{
  const i=candidateFixture(),m=master(i.source),s=i.source;
  expect(deriveTenantDepthConceptAdmission({...s,walls:[]},m,selection,16/9)).toMatchObject({ok:false,reason:'interior-wall-missing-or-ambiguous'});
  const layouts=s.project.tenantFrontageLayouts!,layout=layouts[0]!,entry=layout.elements.find(e=>e.id==='entry')!;
  const closed={...s,project:{...s.project,tenantFrontageLayouts:[{...layout,elements:[...layout.elements,{id:'shutter',kind:'security-shutter' as const,entranceId:'entry',pose:'closed-reference' as const,evidence:src,rect:entry.rect!}]}]}};
  expect(deriveTenantDepthConceptAdmission(closed,m,selection,16/9)).toMatchObject({ok:false,reason:'stale-frontage-master'});
  expect(deriveTenantDepthConceptAdmission(closed,master(closed),selection,16/9)).toMatchObject({ok:false,reason:'interior-frontage-closed-or-unknown'});
  expect(deriveTenantDepthConceptAdmission(s,m,{...selection,normalOffsetMm:4000},16/9)).toMatchObject({ok:false,reason:'viewpoint-eye-not-in-common'});
  expect(buildTenantDepthConceptScene(s,m,{...selection,stationMm:6000,normalOffsetMm:2000,verticalFovDeg:35},320/720)).toMatchObject({ok:false,reason:'cropped-role-budget-hold'});
 });
 it('explicit decimal inputs only, blank/invalid never coerce into coordinates or lens',()=>{
  expect(parseTenantDepthDraft(EMPTY_TENANT_DEPTH_DRAFT)).toBeNull();
  const draft={...EMPTY_TENANT_DEPTH_DRAFT,commonAreaId:'common',frontEntranceId:'entry',wallId:'interior-wall',passageId:'passage',stationMm:'2800.1',normalOffsetMm:'3900',verticalFovDeg:'60'};
  expect(parseTenantDepthDraft(draft)).toMatchObject({stationMm:2800.1,normalOffsetMm:3900,verticalFovDeg:60});
  for(const bad of ['', ' ', 'NaN','1e3','2800.05','-1'])expect(parseTenantDepthDraft({...draft,stationMm:bad})).toBeNull();
  expect(parseTenantDepthDraft({...draft,verticalFovDeg:'45.0'})).toBeNull();
 });
});
