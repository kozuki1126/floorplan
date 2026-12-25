import {describe,it,expect} from 'vitest';
import type {TenantContextV1,TenantFrontageLayoutV1,Wall,Opening,MaterialDefinition,Point} from '../types';
import {deriveTenantConceptInteriorPassage,type TenantInteriorPassageInput} from './tenantConceptInteriorPassage';
const src={state:'reference',label:'明示合成設計・実施工承認なし'}as const;
const level={id:'l2',height:3.5,elevation:1.2345};
const rect=(x:number,y:number,w:number,h:number):Point[]=>[{x,y},{x:x+w,y},{x:x+w,y:y+h},{x,y:y+h}];
/** Disposable explicitly authored open-front *alternative*, not a mutation or
 * an inferred open pose of the prior synthetic closed shutter sample. */
export function candidateFixture():TenantInteriorPassageInput{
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
function ready(i:TenantInteriorPassageInput){const before=JSON.stringify(i),r=deriveTenantConceptInteriorPassage(i);expect(r.ok,JSON.stringify(r)).toBe(true);if(!r.ok)throw Error(r.reason);expect(JSON.stringify(i)).toBe(before);return r.manifest;}
describe('source-authored actual-thickness single interior wall; no invented facade solids or door pose',()=>{
 it('preserves exact wall thickness/FL, open foreplane and exact negative interior aperture',()=>{
  const m=ready(candidateFixture());expect(m).toMatchObject({wallLengthMm:6000,wallThicknessMm:120,wallHeightMm:2600,wallBaseFlMm:0,aperture:{startStationMm:3500,endStationMm:4900,bottomFlMm:0,topFlMm:2100,widthMm:1400,heightMm:2100,mesh:null},frontageReference:{widthMm:1600,heightMm:2100,thickness:'unverified-no-mesh',closedShutterAbsentInAuthoredConcept:true},expectedDraws:3,expectedTriangles:36,materialCount:1,textureCount:0,unknownLandlordReferenceIds:['unknown-column'],omittedFrontageUnknownIds:['unknown-frontage'],actualClearOpening:'unverified',actualMaterial:'unverified',actualInteriorVisibility:'unverified',actualSafety:'unverified'});
  expect(m.wallFootprintM).toEqual([{x:1,y:8.94},{x:7,y:8.94},{x:7,y:9.06},{x:1,y:9.06}]);expect(m.solids.map(s=>[s.stationRangeMm,s.flRangeMm])).toEqual([[[0,3500],[0,2600]],[[4900,6000],[0,2600]],[[3500,4900],[2100,2600]]]);
  expect(m.netWallVolumeM3).toBeCloseTo((6*2.6-1.4*2.1)*.12,10);expect(m.maxFloat32ErrorMm).toBeLessThan(.1);expect(m.solids.every(s=>s.indices.length===36&&s.worldVerticesM.length===8)).toBe(true);
 });
 it('reversed directed wall requires corresponding explicit offset, exact same spatial volume',()=>{
  const i=candidateFixture(),w=i.source.walls[0]!,o=i.source.openings[0]!,normal=ready(i);i.source.walls=[{...w,start:w.end,end:w.start}];i.source.openings=[{...o,offset:1.8}];const reversed=ready(i);expect(reversed.netWallVolumeM3).toBeCloseTo(normal.netWallVolumeM3,10);expect(reversed.aperture.startStationMm).toBe(1100);expect(reversed.aperture.endStationMm).toBe(2500);
  const all=(m:typeof normal)=>[...new Set(m.solids.flatMap(s=>s.worldVerticesM.map(v=>v.join(','))))].sort();expect(all(reversed)).toEqual(all(normal));
 });
 it('explicit front closed or unknown, legacy standalone, unsupported wall/thickness or second wall HOLD',()=>{
  const i=candidateFixture(),w=i.source.walls[0]!,facade=i.source.project.tenantFrontageLayouts![0]!,entry=facade.elements.find(e=>e.id==='entry')!;
  const call=(v:TenantInteriorPassageInput)=>deriveTenantConceptInteriorPassage(v);
  expect(call({...i,source:{...i.source,project:{...i.source.project,tenantContext:undefined}}})).toMatchObject({ok:false,reason:'source-hold'});
  expect(call({...i,source:{...i.source,project:{...i.source.project,tenantFrontageLayouts:[{...facade,elements:[...facade.elements,{id:'shutter',kind:'security-shutter',pose:'closed-reference',entranceId:'entry',rect:entry.rect!,evidence:src}]}]}}})).toMatchObject({ok:false,reason:'frontage-closed-or-unknown'});
  expect(call({...i,source:{...i.source,walls:[{...w,end:{x:7,y:8.9}}]}})).toMatchObject({ok:false,reason:'wall-datum-hold'});
  expect(call({...i,source:{...i.source,walls:[{...w,thickness:.1201}]}})).toMatchObject({ok:false,reason:'wall-datum-hold'});
  expect(call({...i,source:{...i.source,walls:[w,{...w,id:'other'}]}})).toMatchObject({ok:false,reason:'unsupported-multiple-interior-walls'});
  expect(call({...i,source:{...i.source,walls:[{...w,start:{x:.0,y:9}}]}})).toMatchObject({ok:false,reason:'wall-not-strictly-interior'});
 });
 it('known wall passage and material only; never fill, move or open a door/window',()=>{
  const i=candidateFixture(),o=i.source.openings[0]!,m=i.source.materials[0]!;
  const call=(v:TenantInteriorPassageInput)=>deriveTenantConceptInteriorPassage(v);
  for(const openings of [[{...o,kind:'door' as const}],[{...o,offset:0}],[{...o,height:2.6}],[{...o,sillHeight:.1}],[o,{...o,id:'duplicate'}],[]])expect(call({...i,source:{...i.source,openings}})).toMatchObject({ok:false,reason:'passage-hold'});
  for(const materials of [[],[{...m,opacity:.5}],[{...m,baseColorAssetId:'unknown'}]])expect(call({...i,source:{...i.source,materials}})).toMatchObject({ok:false,reason:'material-hold'});
 });
 it('landlord fixed references and height limits reject rather than infer physical nonoverlap',()=>{
  const i=candidateFixture(),ctx=i.source.project.tenantContext!;
  const column={...ctx.fixedReferences[0]!,polygon:rect(2,8.97,.2,.2)};
  expect(deriveTenantConceptInteriorPassage({...i,source:{...i.source,project:{...i.source.project,tenantContext:{...ctx,fixedReferences:[column]}}}})).toMatchObject({ok:false,reason:'landlord-reference-conflict'});
  expect(deriveTenantConceptInteriorPassage({...i,source:{...i.source,project:{...i.source.project,tenantContext:{...ctx,heightLimits:[{id:'limit',name:'未確認梁下',polygon:rect(2,8.97,.2,.2),maxFlM:null,evidence:{state:'unknown'}}]}}}})).toMatchObject({ok:false,reason:'height-reference-conflict'});
 });
});
