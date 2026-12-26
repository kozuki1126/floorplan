import {it,expect} from 'vitest';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import type {Level,Point,TenantContextV1,TenantEvidenceV1,Wall} from '../types';
import {inspectTenantWallWorkAgainstReferences,inspectTenantLayoutAgainstLease,type TenantWallWorkAuditSceneV1} from './tenantConstraintAuditV1';
const sha=(s:string)=>createHash('sha256').update(s).digest('hex');
const level:Level={id:'l2',name:'2F',height:3.2,elevation:4.2505,locked:false},other:Level={id:'l1',name:'1F',height:3,elevation:0,locked:false};
const source:TenantEvidenceV1={state:'reference',label:'合成資料・未承認'},unknown:TenantEvidenceV1={state:'unknown'};
const rect=(x:number,y:number,w:number,d:number):Point[]=>[{x,y},{x:x+w,y},{x:x+w,y:y+d},{x,y:y+d}];
function context(points=rect(0,0,8,12)):TenantContextV1{
 const vertices=points.map((p,i)=>({...p,id:'v'+i}));
 return {schemaVersion:1,coordinateUnit:'m',mode:'commercial-tenant',id:'tenant',levelId:level.id,facilityName:'合成施設',unitName:'合成区画',evidence:source,vertices,
 edges:vertices.map((p,i)=>({id:'e'+i,startVertexId:p.id,endVertexId:vertices[(i+1)%vertices.length].id,role:i===2?'mall-front':'party-wall',owner:i===1?'landlord':i===2?'shared':'tenant',evidence:source})),
 primaryFrontEdgeId:'e2',commonAreas:[],fixedReferences:[],heightLimits:[],utilityHandoffs:[]};
}
const wall=(p:Partial<Wall>={}):Wall=>({id:'w',name:'登録壁',levelId:level.id,start:{x:1,y:1},end:{x:3,y:1},thickness:.12,height:2.6,baseOffset:0,phase:'new',locked:false,...p});
const scene=(patch:Partial<TenantWallWorkAuditSceneV1>={}):TenantWallWorkAuditSceneV1=>({context:context(),activeLevelId:level.id,levels:[level,other],walls:[wall()],...patch});
function fixed(id:string,polygon:Point[],bottomFlM:number|null,topFlM:number|null,evidence:TenantEvidenceV1=source):TenantContextV1['fixedReferences'][number]{return {id,name:id,kind:id==='beam'?'beam':id==='shaft'?'shaft':'column',owner:'landlord',polygon,bottomFlM,topFlM,evidence};}
const complete=()=>({...context(),commonAreas:[{id:'common',name:'共用参考',polygon:rect(0,12,8,4),evidence:source}],fixedReferences:[fixed('pillar',rect(4,2,1,1),0,3.2),fixed('beam',rect(1,6,1,1),2.8,3.2),fixed('shaft',rect(6,8,1,1),null,null,unknown)]});
it('disposable source-only actual wall envelope evidence, no application/runtime or construction certification',()=>{
 const out=process.env.TENANT_WALL_WORK_AUDIT_OUT;if(!out)throw Error('TENANT_WALL_WORK_AUDIT_OUT required');mkdirSync(out,{recursive:false});
 const widthX=(x:number)=>scene({walls:[wall({start:{x,y:2},end:{x,y:4}})]});
 const commonY=(y:number)=>scene({context:complete(),walls:[wall({start:{x:1,y},end:{x:3,y}})]});
 const beamH=(height:number)=>scene({context:complete(),walls:[wall({start:{x:1.1,y:6.5},end:{x:1.9,y:6.5},height})]});
 const theta=37.125*Math.PI/180,start={x:2,y:2},end={x:2+2*Math.cos(theta),y:2+2*Math.sin(theta)};
 const cases:Record<string,TenantWallWorkAuditSceneV1>={
  'overview':scene({context:complete(),walls:[wall({id:'existing-a',phase:'existing',locked:true}),wall({id:'demolish-pillar',phase:'demolish',locked:true,start:{x:3.5,y:2.5},end:{x:5.5,y:2.5}}),wall({id:'new-boundary',start:{x:7.9401,y:2},end:{x:7.9401,y:4}}),wall({id:'new-common',start:{x:1,y:11.9401},end:{x:3,y:11.9401}}),wall({id:'new-beam',start:{x:1.1,y:6.5},end:{x:1.9,y:6.5},height:2.8001}),wall({id:'new-shaft',start:{x:6.1,y:8.5},end:{x:6.9,y:8.5}}),wall({id:'other-floor',levelId:other.id})]}),
  'lease-inside-01':widthX(7.9399),'lease-touch':widthX(7.94),'lease-outside-01':widthX(7.9401),'lease-outside':widthX(8.5),
  'common-touch':commonY(11.94),'common-overlap-01':commonY(11.9401),
  'beam-under-01':beamH(2.7999),'beam-touch':beamH(2.8),'beam-overlap-01':beamH(2.8001),
  'diagonal':scene({walls:[wall({start,end,thickness:.3})]}),'diagonal-reversed':scene({walls:[wall({start:end,end:start,thickness:.3})]}),
  'notch':scene({context:context([{x:0,y:0},{x:8,y:0},{x:8,y:8},{x:5,y:8},{x:5,y:3},{x:3,y:3},{x:3,y:8},{x:0,y:8}]),walls:[wall({start:{x:2,y:4},end:{x:6,y:4},thickness:.1,baseOffset:-.0001})]}),
  'unknown-phase':scene({walls:[wall({phase:'unexpected' as Wall['phase']})]}),'invalid-wall':scene({walls:[wall({thickness:0})]}),
  'duplicate-id':scene({walls:[wall(),wall({levelId:other.id})]}),'other-level':scene({activeLevelId:other.id}),'standalone':scene({context:undefined}),
  'invalid-context':scene({context:{...context(),vertices:[]}}),'duplicate-level':scene({levels:[level,{...level}]}),
 };
 const receipt:Record<string,unknown>={};
 const sourcePath='src/lib/tenantConstraintAuditV1.ts',sourceHash=sha(readFileSync(sourcePath,'utf8'));
 expect(sourceHash).toBe('2176810c0a901373a201c7438592a52d139a98fe8f661f2a665e2908217b83c1');
 for(const [tag,input] of Object.entries(cases)){
  const before=JSON.stringify(input),result=inspectTenantWallWorkAgainstReferences(input);expect(JSON.stringify(input)).toBe(before);
  const oldBefore=inspectTenantLayoutAgainstLease({...input,fixtures:[]});expect(JSON.stringify(input)).toBe(before);
  const doc=JSON.stringify({input,result,oldFixtureControl:oldBefore},null,2)+'\n';
  const filename=tag+'.json';writeFileSync(join(out,filename),doc);receipt[tag]={file:filename,sha256:sha(doc),inputSha256:sha(before),state:result.state,rows:result.rows.length};
 }
 writeFileSync(join(out,'receipt.json'),JSON.stringify({scope:'pure source QA; conservative authored wall work envelope, not physical solid, construction, JIS or permission',sourcePath,sourceHash,sourceMutations:0,cases:receipt},null,2)+'\n');
});
