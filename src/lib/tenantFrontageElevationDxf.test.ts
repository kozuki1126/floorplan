import {describe,it,expect} from 'vitest';
import type {Point,TenantContextV1,TenantFrontageElementV1,TenantFrontageLayoutV1,TenantFrontageRectMm} from '../types';
import {deriveTenantFrontageFrame} from './tenantFrontageFrame';
import {deriveTenantFrontageLayout} from './tenantFrontageLayout';
import {buildTenantFrontageElevationDxf,downloadTenantElevationDxf,TENANT_ELEVATION_DXF_APP} from './tenantFrontageElevationDxf';

const level={id:'floor2',height:3.5,elevation:1.2345};
const src={state:'reference',label:'合成参考資料 <未承認>',documentRef:'図面 A & B',recordedOn:'2026-12-25'} as const;
const unknown={state:'unknown'} as const;
const rect=(startStationMm:number,endStationMm:number,bottomFlMm:number,topFlMm:number):TenantFrontageRectMm=>({startStationMm,endStationMm,bottomFlMm,topFlMm});
const context=(p:Point[]=[{x:0,y:0},{x:8,y:0},{x:8,y:12},{x:0,y:12}],fronts=[2]):TenantContextV1=>{
 const vertices=p.map((v,i)=>({...v,id:'v'+i}));
 return {schemaVersion:1,coordinateUnit:'m',mode:'commercial-tenant',id:'test-unit',levelId:level.id,facilityName:'試作施設',unitName:'参考区画',evidence:src,vertices,
 edges:vertices.map((v,i)=>({id:'edge'+i,startVertexId:v.id,endVertexId:vertices[(i+1)%vertices.length]!.id,role:fronts.includes(i)?'mall-front':'unknown',owner:'tenant',evidence:src})),primaryFrontEdgeId:'edge'+fronts[0],
 commonAreas:[],fixedReferences:[],heightLimits:[],utilityHandoffs:[]};
};
const l=(elements:TenantFrontageElementV1[],edgeId='edge2',heightMm:number|null=2600):TenantFrontageLayoutV1=>({schemaVersion:1,coordinateUnit:'mm',id:'layout-'+edgeId,tenantId:'test-unit',levelId:level.id,edgeId,heightMm,evidence:src,elements});
const panel=(id:string,r:TenantFrontageRectMm,panelKind:'opaque'|'glass'='opaque'):TenantFrontageElementV1=>({id,kind:'panel',panelKind,rect:r,evidence:src});
const p=rect(2000,4000,0,2200);
const entries=[panel('glass',rect(0,2000,0,2600),'glass'),{id:'entry',kind:'entrance',rect:p,evidence:src},panel('above',rect(2000,4000,2200,2600)),panel('solid',rect(4000,8000,0,2600)),{id:'sign',kind:'sign',rect:rect(2100,3900,2300,2500),evidence:src},{id:'shutter',kind:'security-shutter',entranceId:'entry',pose:'closed-reference',rect:p,evidence:src},{id:'no-shape',kind:'unknown',rect:null,evidence:unknown},{id:'unknown-ref',kind:'unknown',rect:rect(5000,5500,100,300),evidence:unknown}] satisfies TenantFrontageElementV1[];
type Row={kind:string,codes:Map<string,string>,xdata:string[]};
const rows=(raw:string)=>{
 const lines=raw.trimEnd().split('\r\n'),out:Row[]=[];let active=false,r:Row|null=null;
 for(let i=0;i+1<lines.length;i+=2){const k=lines[i]!,v=lines[i+1]!;
  if(k==='2'&&v==='ENTITIES'){active=true;continue;}if(!active)continue;
  if(k==='0'){if(r)out.push(r);if(v==='ENDSEC')break;r={kind:v,codes:new Map(),xdata:[]};}
  else if(r){if(k==='1000')r.xdata.push(v);else if(!r.codes.has(k))r.codes.set(k,v);}
 }return out;
};
const field=(r:Row,k:string)=>r.xdata.find(v=>v.startsWith(k+'='))?.slice(k.length+1);
const payload=(r:Row)=>JSON.parse(new TextDecoder().decode(Uint8Array.from(r.xdata.filter(v=>v.startsWith('UTF8HEX_JSON_')).map(v=>v.split('=')[1]!).join('').match(/../g)!.map(v=>parseInt(v,16)))));
const build=(c:TenantContextV1,ls:TenantFrontageLayoutV1[],edge='edge2')=>{
 const r=buildTenantFrontageElevationDxf(c,[level],ls,edge);if(!r.ok)throw Error(JSON.stringify(r));return r;
};
describe('independent tenant R12 metre elevation',()=>{
 it('canonical inline station/FL, distinct entrance/shutter, UTF8 source, unknown omitted',()=>{
  const c=context(),layout=l(entries),before=JSON.stringify([c,layout,level]),r=build(c,[layout]),all=rows(r.dxf);
  expect(r.dxf).toContain('AC1009');expect(r.dxf).toContain('INSUNITS\r\n70\r\n6');expect(r.dxf).toContain(TENANT_ELEVATION_DXF_APP);expect(/[^\x20-\x7e\r\n]/.test(r.dxf)).toBe(false);
  expect(r.omittedUnknownCount).toBe(2);expect(all.filter(x=>x.kind==='LINE')).toHaveLength(28);
  const m=deriveTenantFrontageLayout(c,level,layout);if(!m.ok)throw Error(m.issue);
  for(const g of m.master.elements){
   const ls=all.filter(x=>x.kind==='LINE'&&field(x,'COMPONENT_ID')===g.id);
   if(g.kind==='unknown'){expect(ls).toHaveLength(0);const note=all.find(x=>field(x,'ROLE')==='UNKNOWN_OMITTED'&&field(x,'COMPONENT_ID')===g.id)!;expect(payload(note).authored.id).toBe(g.id);continue;}
   expect(ls).toHaveLength(4);expect(field(ls[0]!,'STATION_START_MM')).toBe(String(g.rect!.startStationMm));
   const xs=ls.flatMap(a=>[Number(a.codes.get('10')),Number(a.codes.get('11'))]),ys=ls.flatMap(a=>[Number(a.codes.get('20')),Number(a.codes.get('21'))]);
   expect(Math.min(...xs)).toBeCloseTo(g.viewRect!.leftMm/1000,11);expect(Math.max(...xs)).toBeCloseTo(g.viewRect!.rightMm/1000,11);expect(Math.min(...ys)).toBeCloseTo(g.rect!.bottomFlMm/1000,11);expect(Math.max(...ys)).toBeCloseTo(g.rect!.topFlMm/1000,11);
   expect(field(ls[0]!,'UNIT')).toBe('M');expect(field(ls[0]!,'FL0_BUILDING_MM')).toBe('1234.5');
  }
  const ref=all.find(x=>field(x,'ROLE')==='REFERENCE_OUTLINE')!;expect(payload(ref).context.facilityName).toBe(c.facilityName);expect(payload(ref).edge.evidence.documentRef).toBe(src.documentRef);
  expect(all.some(x=>field(x,'ENTRANCE_ID')==='entry'&&x.codes.get('8')==='TE_SHUTTER_CLOSED')).toBe(true);
  expect(JSON.stringify([c,layout,level])).toBe(before);
 });
 it('diagonal retains exact endpoint metadata without A3 fit restriction; local metre right-positive',()=>{
  const c=context([{x:.0001,y:.0002},{x:2,y:7},{x:5.1234,y:3.9876}],[0]),f=deriveTenantFrontageFrame(c,level,'edge0');if(!f.ok)throw Error(f.issue);
  const w=f.frame.lengthMmExact,r=build(c,[l([panel('diag',rect(.1,w,.1,2600))],'edge0')],'edge0'),ls=rows(r.dxf).filter(x=>x.kind==='LINE'&&field(x,'COMPONENT_ID')==='diag');
  expect(field(ls[0]!,'STATION_END_MM')).toBe(String(w));expect(Math.max(...ls.flatMap(x=>[Number(x.codes.get('10')),Number(x.codes.get('11'))]))-Math.min(...ls.flatMap(x=>[Number(x.codes.get('10')),Number(x.codes.get('11'))]))).toBeCloseTo((w-.1)/1000,10);
  const wide=context([{x:0,y:0},{x:20,y:0},{x:20,y:12},{x:0,y:12}]);expect(build(wide,[l([panel('big',rect(0,20000,0,2600))])]).ok).toBe(true);
 });
 it('HOLD wrong level, no explicit edge, stale/owner unknown/landlord/unknown height; save not called',()=>{
  const c=context(),layouts=[l(entries)],input={context:c,layouts,levels:[level],activeLevelId:level.id,selectedEdgeId:'edge2'};
  let calls=0;const save=()=>{calls++;};expect(downloadTenantElevationDxf({...input,activeLevelId:'bad'},save)).toMatchObject({ok:false,issue:'active-level-hold'});expect(downloadTenantElevationDxf({...input,selectedEdgeId:null},save)).toMatchObject({ok:false,issue:'invalid-selection'});
  c.edges[2]!.owner='landlord';expect(downloadTenantElevationDxf(input,save)).toMatchObject({ok:false,issue:'selected-layout-hold'});c.edges[2]!.owner='unknown';expect(downloadTenantElevationDxf(input,save)).toMatchObject({ok:false,issue:'selected-layout-hold'});c.edges[2]!.owner='tenant';
  expect(downloadTenantElevationDxf({...input,layouts:[l(entries,'edge2',null)]},save)).toMatchObject({ok:false,issue:'unknown-height'});expect(calls).toBe(0);
  expect(downloadTenantElevationDxf(input,save).ok).toBe(true);expect(calls).toBe(1);
 });
});
