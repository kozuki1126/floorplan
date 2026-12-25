import {describe,expect,it} from 'vitest';
import {createDefaultProject} from '../data/templates';
import {createFixtureFromPreset,findAssetPreset} from '../data/fixtureAssets';
import type {TenantContextV1,TenantFrontageLayoutV1,Point} from '../types';
import {makeDocument,parseDocument} from './storage';
import {planningGeometryKey} from './planningReservationReference';
import {inspectTenantFrontageLayoutsV1} from './tenantFrontageLayoutsV1';
import {deriveTenantFrontageLayout} from './tenantFrontageLayout';
const unknown={state:'unknown'} as const;
const reference={state:'reference',label:'試作資料・承認なし'} as const;
const rect=(x:number,y:number,w:number,h:number):Point[]=>[{x,y},{x:x+w,y},{x:x+w,y:y+h},{x,y:y+h}];
const normalizedBase=(ceilingHeight=3.2)=>{
 const hr=createFixtureFromPreset(findAssetPreset('hoshizaki-hr120bt-handle683')!,3,2);
 return parseDocument(JSON.stringify(makeDocument({...createDefaultProject('retail'),ceilingHeight},[],[hr],[])))!;
};
const context=(levelId:string,corner=false):TenantContextV1=>{
 const vertices=rect(0,0,8,12).map((p,i)=>({...p,id:'v'+i}));
 return {schemaVersion:1,coordinateUnit:'m',mode:'commercial-tenant',id:'tenant-inline',levelId,facilityName:'仮施設',unitName:'試作区画',evidence:unknown,
  vertices,edges:vertices.map((v,i)=>({id:'e'+i,startVertexId:v.id,endVertexId:vertices[(i+1)%4].id,role:i===2||(corner&&i===1)?'mall-front':'unknown',owner:'tenant',evidence:unknown})),
  primaryFrontEdgeId:'e2',commonAreas:[{id:'common',name:'共用側4m参考',polygon:rect(0,12,8,4),evidence:reference}],
  fixedReferences:[],heightLimits:[],utilityHandoffs:[]};
};
const layout=(levelId:string,edgeId='e2',width=8000):TenantFrontageLayoutV1=>({
 schemaVersion:1,coordinateUnit:'mm',id:'layout-'+edgeId,tenantId:'tenant-inline',levelId,edgeId,heightMm:3000,evidence:unknown,
 elements:[{id:'panel-'+edgeId,kind:'panel',panelKind:'glass',rect:{startStationMm:0,endStationMm:width,bottomFlMm:0,topFlMm:3000},evidence:reference},
  {id:'sign-'+edgeId,kind:'sign',rect:{startStationMm:1000.1,endStationMm:3000.2,bottomFlMm:2500.5,topFlMm:2900.5},evidence:unknown}]
});
function fromBase(base:ReturnType<typeof normalizedBase>,tenantContext:TenantContextV1|undefined,tenantFrontageLayouts:TenantFrontageLayoutV1[]|undefined){
 return makeDocument({...base.project,tenantContext,tenantFrontageLayouts},base.zones,base.fixtures,base.obstacles,{levels:base.levels});
}
describe('native-v4 optional tenant frontage layouts',()=>{
 it('keeps standalone & M1-only absent, and explicit empty collection without generated defaults',()=>{
  const base=normalizedBase(),c=context(base.levels[0].id);
  const standalone=fromBase(base,undefined,undefined),m1=fromBase(base,c,undefined),empty=fromBase(base,c,[]);
  for(const d of [standalone,m1]){
   expect(Object.hasOwn(d.project,'tenantFrontageLayouts')).toBe(false);
   expect(Object.hasOwn(parseDocument(JSON.stringify(d))!.project,'tenantFrontageLayouts')).toBe(false);
  }
  expect(parseDocument(JSON.stringify(empty))?.project.tenantFrontageLayouts).toEqual([]);
  expect(planningGeometryKey(parseDocument(JSON.stringify(standalone))!)).toBe(planningGeometryKey(base));
 });
 it('strict inline and corner roundtrip retains original external facade, HR and reservation',()=>{
  const base=normalizedBase(),l=base.levels[0].id,c=context(l,true);
  const planRef={schemaVersion:1,origin:{sampleId:'synthetic-frontage',sourceVersion:'manifest-v1-fnv32-00000000-1',sourceLevelId:l,
    originalFootprintMm:[Math.round(base.project.frontage*1000),Math.round(base.project.depth*1000)],sourceKind:'builtin-business-sample'},baselineLayoutKey:planningGeometryKey(base),gaps:[]} as const;
  base.project.planningReference=planRef;
  const inline=layout(l),corner=layout(l,'e1',12000);
  for(const values of [[inline],[inline,corner]]){
   const before=JSON.stringify([c,values]),authored=fromBase(base,c,values),parsed=parseDocument(JSON.stringify(authored))!;
   expect(parsed.version).toBe(4);expect(parsed.project.tenantContext).toEqual(c);expect(parsed.project.tenantFrontageLayouts).toEqual(values);
   expect(parsed.project.tenantFrontageLayouts).not.toBe(values);
   expect(parsed.project.planningReference).toEqual(planRef);expect(parsed.project.footprint).toEqual(base.project.footprint);
   expect(parsed.project.facade).toEqual(base.project.facade);expect(planningGeometryKey(parsed)).toBe(planningGeometryKey(base));
   expect(parsed.fixtures[0]).toMatchObject({assetPresetId:'hoshizaki-hr120bt-handle683',shapeKey:'fridge-four-door-single-refrigerator-closed',width:1.2,depth:.683,height:1.91});
   for(const v of parsed.project.tenantFrontageLayouts!){
    const m=deriveTenantFrontageLayout(parsed.project.tenantContext,parsed.levels[0],v);
    expect(m.ok).toBe(true);
    if(m.ok){expect(m.master.layout.edgeId).toBe(v.edgeId);expect(m.master.layout.elements[1].rect?.startStationMm).toBe(1000.1);expect(m.master.status).toBe('needs-review');}
   }
   expect(JSON.stringify([c,values])).toBe(before);
  }
 });
 it('preserves a 3000mm authored frontage as HOLD on the default retail 2800mm level',()=>{
  const retailDefault=createDefaultProject('retail');
  expect(retailDefault.ceilingHeight).toBe(2.8);
  const base=normalizedBase(retailDefault.ceilingHeight),c=context(base.levels[0].id),a=layout(base.levels[0].id);
  expect(base.levels[0].height).toBe(2.8);
  const parsed=parseDocument(JSON.stringify(fromBase(base,c,[a])))!;
  expect(parsed.project.tenantFrontageLayouts).toEqual([a]);
  expect(deriveTenantFrontageLayout(parsed.project.tenantContext,parsed.levels[0],a)).toEqual({ok:false,issue:'invalid-height'});
  const inspected=inspectTenantFrontageLayoutsV1(parsed.project.tenantFrontageLayouts,parsed.project.tenantContext,parsed.levels);
  expect(inspected).toMatchObject({ok:true,rows:[{state:'hold',layout:a,issue:'layout-invalid'}]});
  if(inspected.ok)expect('master' in inspected.rows[0]).toBe(false);
 });
 it('rejects structural invalidity atomically but retains context-id conflict as semantic HOLD',()=>{
  const base=normalizedBase(),l=base.levels[0].id,c=context(l,true),a=layout(l),b=layout(l,'e1',12000);
  const cases:[unknown,string][]=[[[a,{...a,id:'different'}],'duplicate-edge'],[[a,{...b,id:a.id}],'duplicate-id'],
   [[a,{...b,elements:[{...b.elements[0],id:a.elements[0].id}]}],'duplicate-id'],
   [[{...a,elements:[{...a.elements[0],id:a.elements[0].id},{...a.elements[0],id:'overlap'}]}],'invalid-structure'],
   [[{...a,coordinateUnit:'m'}],'invalid-structure'],[[{...a,heightMm:0}],'invalid-structure'],
   [{not:'array'},'invalid-collection'],[null,'invalid-collection']];
  for(const [v,issue] of cases){
   expect(inspectTenantFrontageLayoutsV1(v,c,base.levels)).toMatchObject({ok:false,issue});
   expect(parseDocument(JSON.stringify({...base,project:{...base.project,tenantContext:c,tenantFrontageLayouts:v}}))).toBeNull();
   expect(()=>fromBase(base,c,v as TenantFrontageLayoutV1[])).toThrow('Invalid tenant frontage layouts');
  }
  const changed={...a,id:'common'};
  const saved=parseDocument(JSON.stringify(fromBase(base,c,[changed])))!;
  expect(saved.project.tenantFrontageLayouts).toEqual([changed]);
  expect(inspectTenantFrontageLayoutsV1(saved.project.tenantFrontageLayouts,c,base.levels)).toMatchObject({ok:true,rows:[{state:'hold',issue:'context-id-conflict',layout:changed}]});
 });
 it('stale owner/edge/height and foreign context remain stored HOLD, no master or fallback',()=>{
  const base=normalizedBase(),l=base.levels[0].id,c=context(l,true),a=layout(l);
  const bad:TenantFrontageLayoutV1[]=[{...a,edgeId:'deleted'},{...a,edgeId:'e0'},{...a,levelId:'foreign'},{...a,tenantId:'foreign'},{...a,heightMm:9000},
   {...a,elements:[{...a.elements[0],rect:{startStationMm:0,endStationMm:8000.1,bottomFlMm:0,topFlMm:3000}}]} as TenantFrontageLayoutV1];
  for(const v of bad){
   const saved=parseDocument(JSON.stringify(fromBase(base,c,[v])))!;
   expect(saved.project.tenantFrontageLayouts).toEqual([v]);
   const r=inspectTenantFrontageLayoutsV1(saved.project.tenantFrontageLayouts,c,base.levels);
   expect(r).toMatchObject({ok:true,rows:[{state:'hold',layout:v,issue:'layout-invalid'}]});
   if(r.ok)expect('master' in r.rows[0]).toBe(false);
  }
  for(const owner of ['landlord','unknown'] as const){
   const changed=context(l,true);changed.edges[2].owner=owner;
   const values=[a,layout(l,'e1',12000)];
   const saved=parseDocument(JSON.stringify(fromBase(base,changed,values)))!;
   expect(saved.project.tenantFrontageLayouts).toEqual(values);
   const r=inspectTenantFrontageLayoutsV1(saved.project.tenantFrontageLayouts,saved.project.tenantContext,saved.levels);
   expect(r).toMatchObject({ok:true,rows:[{state:'hold',layout:a,issue:'layout-invalid'},{state:'concept-valid',layout:values[1]}]});
   if(r.ok)expect('master' in r.rows[0]).toBe(false);
   const repaired=context(l,true);
   expect(inspectTenantFrontageLayoutsV1(saved.project.tenantFrontageLayouts,repaired,saved.levels)).toMatchObject({ok:true,rows:[{state:'concept-valid'},{state:'concept-valid'}]});
  }
  const missing=parseDocument(JSON.stringify(fromBase(base,undefined,[a])))!;
  expect(missing.project.tenantFrontageLayouts).toEqual([a]);
  expect(inspectTenantFrontageLayoutsV1(missing.project.tenantFrontageLayouts,undefined,base.levels)).toMatchObject({ok:true,rows:[{state:'hold',issue:'missing-context'}]});
  expect(inspectTenantFrontageLayoutsV1([a],c,[{...base.levels[0],id:'other'}])).toMatchObject({ok:true,rows:[{state:'hold',issue:'foreign-level'}]});
  expect(parseDocument(JSON.stringify({...base,version:3,project:{...base.project,tenantContext:c,tenantFrontageLayouts:[a]}}))).toBeNull();
 });

});
