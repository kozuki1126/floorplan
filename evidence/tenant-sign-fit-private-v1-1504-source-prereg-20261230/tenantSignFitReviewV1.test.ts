import {describe,it,expect} from 'vitest';
import {createDefaultProject} from '../data/templates';
import type {TenantContextV1,TenantFrontageLayoutV1} from '../types';
import {inspectTenantSignFitV1,listTenantSignSelectionsV1,tenantSignSourceTokenV1,type TenantSignSourceV1,type SignSelectionV1} from './tenantSignFitReviewV1';
const ref={state:'reference',label:'架空寸法参考・承認なし'} as const;
const unknown={state:'unknown'} as const;
function source():TenantSignSourceV1{
 const levelId='L1';
 const vertices=[{id:'v0',x:0,y:0},{id:'v1',x:8.4,y:0},{id:'v2',x:8.4,y:10.8},{id:'v3',x:0,y:10.8}];
 const context:TenantContextV1={schemaVersion:1,coordinateUnit:'m',mode:'commercial-tenant',id:'tenant',levelId,facilityName:'架空施設',unitName:'区画',
  evidence:ref,vertices,edges:vertices.map((v,i)=>({id:'e'+i,startVertexId:v.id,endVertexId:vertices[(i+1)%4]!.id,owner:i===2?'shared':'landlord',role:i===2?'mall-front':'party-wall',evidence:ref})),
  primaryFrontEdgeId:'e2',commonAreas:[{id:'common',name:'仮共用',polygon:[{x:0,y:10.8},{x:8.4,y:10.8},{x:8.4,y:14},{x:0,y:14}],evidence:ref}],
  fixedReferences:[],heightLimits:[{id:'limit',name:'高さ未確認',polygon:[{x:0,y:9.9},{x:8.4,y:9.9},{x:8.4,y:10.8},{x:0,y:10.8}],maxFlM:null,evidence:unknown}],
  utilityHandoffs:[{id:'power',name:'電源未確認',kind:'power',location:null,capacity:null,evidence:unknown}]};
 const layout:TenantFrontageLayoutV1={schemaVersion:1,coordinateUnit:'mm',id:'layout',tenantId:context.id,levelId,edgeId:'e2',heightMm:2800,evidence:ref,elements:[
  {id:'entry',kind:'entrance',rect:{startStationMm:3000,endStationMm:5400,bottomFlMm:0,topFlMm:2250},evidence:ref},
  {id:'sign',kind:'sign',rect:{startStationMm:3000,endStationMm:5400,bottomFlMm:2380,topFlMm:2700},evidence:ref}]};
 const project=createDefaultProject('apparel');
 return {project:{...project,id:'sign-test-source',frontage:8.4,depth:10.8,ceilingHeight:2.8,facade:{...project.facade!,signText:'ATELIER 8.4',signLetterHeight:.42,signBandHeight:.62,signIllumination:'halo'},tenantContext:context,tenantFrontageLayouts:[layout]},
  levels:[{id:levelId,name:'架空階',height:2.8,elevation:4.2,locked:false}],walls:[],openings:[],ceilings:[]};
}
function choose(s:TenantSignSourceV1):SignSelectionV1{
 const list=listTenantSignSelectionsV1(s,'L1',true);
 if(list.state!=='current')throw Error('synthetic expected a current selectable sign');
 return list.selections[0]!;
}
const selected=(s:TenantSignSourceV1)=>({edgeId:'e2',layoutId:'layout',signId:'sign',sourceToken:tenantSignSourceTokenV1(s,'L1')});
const inspect=(s:TenantSignSourceV1,d?:Parameters<typeof inspectTenantSignFitV1>[3])=>inspectTenantSignFitV1(s,'L1',selected(s),d,true);
describe('dormant tenant sign height comparison V1, synthetic source-only cases',()=>{
 it('default off, explicit enable only; standalone not applicable',()=>{
  const s=source();
  expect(listTenantSignSelectionsV1(s,'L1')).toEqual({state:'disabled'});
  expect(inspectTenantSignFitV1(s,'L1',selected(s))).toEqual({state:'disabled'});
  delete s.project.tenantContext;delete s.project.tenantFrontageLayouts;
  expect(listTenantSignSelectionsV1(s,'L1',true)).toEqual({state:'not-applicable'});
  expect(inspectTenantSignFitV1(s,'L1',undefined,undefined,true)).toEqual({state:'not-applicable'});
 });
 it('requires explicit selection and preserves source; 420/320 conflict, separate 620 band',()=>{
  const s=source(),before=JSON.stringify(s),sel=choose(s);
  expect(inspectTenantSignFitV1(s,'L1',undefined,undefined,true)).toMatchObject({state:'hold',reason:'explicit-selection-required'});
  expect(inspectTenantSignFitV1(s,'L1',sel,undefined,true)).toMatchObject({state:'reference',original:{text:'ATELIER 8.4',heightMm:320,widthMm:2400,letterHeightMm:420,bandHeightMm:620,remainingMm:-100,status:'height-overflow',illumination:'halo'},preview:null,
   restrictions:{owner:'shared',unknownHeightLimitCount:1,actualTextWidth:'not-assessed',powerHandoffs:[{locationKnown:false,capacityKnown:false}],fireEgress:'not-assessed'}});
  expect(JSON.stringify(s)).toBe(before);
 });
 it('explicit height draft 200, 320, 320.1 and 500; no inferred optical/link/margin',()=>{
  const s=source(),before=JSON.stringify(s);
  for(const [v,status,remaining] of [[200,'height-only-fits',120],[320,'no-height-margin',0],[320.1,'height-overflow',-.1],[500,'height-overflow',-180]] as const){
   expect(inspect(s,{kind:'letter-height',valueMm:v})).toMatchObject({state:'reference',original:{letterHeightMm:420},preview:{state:'reference',kind:'letter-height',letterHeightMm:v,heightMm:320,remainingMm:remaining,status,rect:{bottomFlMm:2380,topFlMm:2700}}});
  }
  expect(JSON.stringify(s)).toBe(before);
 });
 it('explicit top draft2800 only; original unchanged; equal height does not imply actual margin',()=>{
  const s=source(),before=JSON.stringify(s);
  expect(inspect(s,{kind:'frame-top-fl',valueMm:2800})).toMatchObject({state:'reference',original:{rect:{topFlMm:2700}},preview:{state:'reference',letterHeightMm:420,heightMm:420,remainingMm:0,status:'no-height-margin',rect:{bottomFlMm:2380,topFlMm:2800,startStationMm:3000,endStationMm:5400}},restrictions:{facilityHeight:'not-assessed',actualHost:'not-assessed'}});
  expect(JSON.stringify(s)).toBe(before);
 });
 it('rejects outside concept height, collapsed frame, NaN and grid/legacy range issues',()=>{
  const s=source();
  for(const v of [2800.1,2380,2379,Number.NaN,1.123,Infinity])expect(inspect(s,{kind:'frame-top-fl',valueMm:v})).toMatchObject({state:'reference',preview:{state:'hold'}});
  for(const v of [0,-1,149.9,1200.1,320.01,Infinity])expect(inspect(s,{kind:'letter-height',valueMm:v})).toMatchObject({state:'reference',preview:{state:'hold'}});
 });
 it('checks upper-frame proposal against another explicit sign extent, not silently moving it',()=>{
  const s=source();
  s.project.tenantFrontageLayouts![0]!.elements.push({id:'other',kind:'sign',rect:{startStationMm:3500,endStationMm:4500,bottomFlMm:2720,topFlMm:2800},evidence:ref});
  expect(inspect(s,{kind:'frame-top-fl',valueMm:2800})).toMatchObject({state:'reference',preview:{state:'hold',reason:'frame-concept-geometry-hold'}});
 });
 it('unknown/landlord owner or stale level/edge/selection cannot be silently rebound',()=>{
  for(const owner of ['unknown','landlord'] as const){
   const s=source();s.project.tenantContext!.edges[2]!.owner=owner;
   expect(listTenantSignSelectionsV1(s,'L1',true)).toMatchObject({state:'hold'});
   expect(inspect(s)).toMatchObject({state:'hold'});
  }
  const s=source();expect(inspectTenantSignFitV1(s,'L2',selected(s),undefined,true)).toMatchObject({state:'hold'});
  expect(inspectTenantSignFitV1(s,'L1',{...selected(s),edgeId:'e1'},undefined,true)).toMatchObject({state:'hold'});
  expect(inspectTenantSignFitV1(s,'L1',{...selected(s),signId:'entry'},undefined,true)).toMatchObject({state:'hold'});
 });
 it('missing facade conditions or unknown reference evidence hold rather than default-fill',()=>{
  const s=source();delete s.project.facade;
  expect(inspect(s)).toMatchObject({state:'hold',reason:'missing-explicit-facade-lettering'});
  const a=source();a.project.tenantFrontageLayouts![0]!.elements[1]!.evidence=unknown;
  expect(inspect(a)).toMatchObject({state:'hold',reason:'reference-evidence-unknown'});
 });
 it('stale source after text/height/owner/host edits rejects old preview; no source commit',()=>{
  for(const edit of [(s:TenantSignSourceV1)=>{s.project.facade!.signText='別';},(s:TenantSignSourceV1)=>{s.project.facade!.signLetterHeight=.2;},(s:TenantSignSourceV1)=>{s.project.tenantContext!.edges[2]!.owner='tenant';},(s:TenantSignSourceV1)=>{s.levels[0]!.height=3;},(s:TenantSignSourceV1)=>{s.project.tenantFrontageLayouts![0]!.heightMm=3000;}]){
   const s=source(),sel=choose(s);edit(s);
   expect(inspectTenantSignFitV1(s,'L1',sel,{kind:'letter-height',valueMm:200},true)).toMatchObject({state:'hold',reason:'stale-source'});
  }
 });
});
