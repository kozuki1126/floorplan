import {describe,it,expect} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import type {Level,Opening,TenantContextV1,TenantFrontageLayoutV1,Wall} from '../types';
import {deriveTenantFrontageLayout} from '../lib/tenantFrontageLayout';
import {compareTenantEntranceOpeningV1,type TenantOpeningComparisonSelectionV1} from '../lib/tenantFrontageOpeningComparisonV1';
import {TenantFrontageOpeningComparison,TenantOpeningComparisonReadout,tenantOpeningChoices} from './TenantFrontageOpeningComparison';
const level:Level={id:'floor-a',name:'1階',height:2.8,elevation:0,locked:false};
const evidence={state:'reference',label:'合成参考'} as const;
const vertices=[{id:'a',x:0,y:0},{id:'b',x:8,y:0},{id:'c',x:8,y:12},{id:'d',x:0,y:12}];
const context:TenantContextV1={id:'tenant-a',mode:'commercial-tenant',schemaVersion:1,coordinateUnit:'m',levelId:level.id,facilityName:'合成施設',unitName:'QA',evidence,vertices,edges:vertices.map((v,i)=>({id:'e'+i,startVertexId:v.id,endVertexId:vertices[(i+1)%4].id,role:i===2?'mall-front':'unknown',owner:'tenant',evidence})),primaryFrontEdgeId:'e2',commonAreas:[],fixedReferences:[],heightLimits:[],utilityHandoffs:[]};
const layout:TenantFrontageLayoutV1={id:'layout-a',tenantId:context.id,levelId:level.id,edgeId:'e2',schemaVersion:1,coordinateUnit:'mm',heightMm:2600,evidence,elements:[{id:'entry-a',kind:'entrance',evidence,rect:{startStationMm:2000.1,endStationMm:3600.1,bottomFlMm:0,topFlMm:2100}},{id:'shutter-a',kind:'security-shutter',entranceId:'entry-a',pose:'closed-reference',evidence,rect:{startStationMm:2000.1,endStationMm:3600.1,bottomFlMm:0,topFlMm:2100}}]};
const wall:Wall={id:'wall-a',name:'登録壁',levelId:level.id,start:{x:8,y:12},end:{x:0,y:12},thickness:.12,height:2.8,baseOffset:0,phase:'existing',locked:false};
const opening:Opening={id:'opening-a',name:'登録扉',kind:'door',hostWallId:wall.id,offset:2.8001,width:1.6,height:2.1,sillHeight:0,handing:'left',operation:'swing-in',locked:false};
const scene={projectId:'project-a',activeLevelId:level.id,context,layouts:[layout],levels:[level],walls:[wall],openings:[opening]};
const selection:TenantOpeningComparisonSelectionV1={projectId:scene.projectId,tenantId:context.id,levelId:level.id,edgeId:'e2',layoutId:layout.id,entranceId:'entry-a',wallId:wall.id,openingId:opening.id,datum:'wall-centerline-reference',targetOwner:'landlord',targetEvidence:evidence};
const master=()=>{const r=deriveTenantFrontageLayout(context,level,layout);if(!r.ok)throw Error(r.issue);return r.master;};
describe('dialog local opening comparison',()=>{
 it('closed disclosure with explicit blank choices, unknown datum/owner and no save',()=>{
  const before=JSON.stringify(scene),html=renderToStaticMarkup(<TenantFrontageOpeningComparison scene={scene} master={master()}/>);
  expect(html).toContain('data-role="tenant-opening-comparison"');expect(html).not.toMatch(/<details[^>]* open/);
  expect(html).toContain('建築開口と照合（参考）');expect(html).toContain('実有効幅・開閉・施工・法令・避難・消防・貸主承認は未評価');
  expect(html.match(/value="" selected=""/g)?.length).toBe(2);
  expect(html.match(/value="unknown" selected=""/g)?.length).toBe(2);
  expect(html).toContain('data-state="not-compared"');expect(html).toContain('value="entry-a"');expect(html).not.toContain('value="shutter-a"');
  expect(html).toContain('登録扉 / 登録壁 / opening-a / 壁 wall-a');
  expect(html).not.toContain('<button');expect(JSON.stringify(scene)).toBe(before);
 });
 it('empty real architecture is not silently synthesized',()=>{
  const html=renderToStaticMarkup(<TenantFrontageOpeningComparison scene={{...scene,walls:[],openings:[]}} master={master()}/>);
  expect(html).toContain('同階の照合可能な登録済み扉・通路開口がありません');
  expect(html).not.toContain('value="opening-a"');
 });
 it('choices preserve ID, no nearest, reject duplicate/missing/cross-level/demolish/window/fixed targets',()=>{
  const other={...wall,id:'other-wall',levelId:'other-level'};
  const demo={...wall,id:'demo-wall',phase:'demolish' as const};
  const candidate={...scene,walls:[wall,other,demo,{...wall,id:'dup-wall'},{...wall,id:'dup-wall'}],openings:[opening,{...opening,id:'passage',kind:'passage' as const,operation:'none' as const},{...opening,id:'other',hostWallId:other.id},{...opening,id:'demo',hostWallId:demo.id},{...opening,id:'bad-host',hostWallId:'missing'},{...opening,id:'ambiguous',hostWallId:'dup-wall'},{...opening,id:'dup'},{...opening,id:'dup'},{...opening,id:'window',kind:'window' as const,operation:'fixed' as const},{...opening,id:'fixed',operation:'fixed' as const}]};
  expect(tenantOpeningChoices(candidate).map(x=>x.openingId)).toEqual(['opening-a','passage']);
 });
 it('readout labels agreement only as reference and separately shows unknown evidence and datum',()=>{
  const render=(sel=selection)=>renderToStaticMarkup(<TenantOpeningComparisonReadout result={compareTenantEntranceOpeningV1(scene,sel)}/>);
  expect(render()).toContain('記録寸法一致（参考）');expect(render()).toContain('1600 × 2100');expect(render()).toContain('差 0 × 0');
  const unknown=render({...selection,datum:'unknown',targetOwner:'unknown',targetEvidence:{state:'unknown'}});
  expect(unknown).toContain('比較基準未確認');expect(unknown).toContain('出典未確認あり');expect(unknown).toContain('建築開口所有参考：未確認');
  expect(unknown).not.toContain('記録寸法一致（参考）');
 });
 it('raw clamp remains HOLD, authored 0.1mm difference rendered, no false agreement',()=>{
  const near={...scene,openings:[{...opening,offset:opening.offset+.0001}]};
  const diff=renderToStaticMarkup(<TenantOpeningComparisonReadout result={compareTenantEntranceOpeningV1(near,selection)}/>);
  expect(diff).toContain('記録寸法に差あり');expect(diff).toContain('station 始 +0.1 / 終 +0.1');
  const invalid={...scene,openings:[{...opening,offset:0}]};
  const hold=renderToStaticMarkup(<TenantOpeningComparisonReadout result={compareTenantEntranceOpeningV1(invalid,selection)}/>);
  expect(hold).toContain('data-state="hold"');expect(hold).toContain('補正値で照合しません');expect(hold).not.toContain('W × H（mm）');
 });
});
