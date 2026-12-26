import {renderToStaticMarkup} from 'react-dom/server';
import {describe,it,expect,vi} from 'vitest';
import type {Level,TenantContextV1,TenantEvidenceV1,Wall} from '../types';
import {buildTenantWallWorkFixedReferenceSvg} from '../lib/tenantWallWorkFixedReferenceSvg';
import {TenantWallWorkReferenceDownload,wallWorkReferenceOptions,prepareWallWorkReferenceDownload,downloadWallWorkReferenceSvg,retainWallWorkReferenceScope} from './TenantWallWorkReferenceDownload';
const source:TenantEvidenceV1={state:'reference',label:'合成資料・未承認'};
const level:Level={id:'l2',name:'2F',height:3.2,elevation:4.2505,locked:false};
const points=[{x:0,y:0},{x:8,y:0},{x:8,y:12},{x:0,y:12}];
function context():TenantContextV1{
 const vertices=points.map((p,i)=>({...p,id:'v'+i}));
 return {schemaVersion:1,coordinateUnit:'m',mode:'commercial-tenant',id:'tenant',levelId:level.id,facilityName:'施設',unitName:'区画',evidence:source,vertices,
 edges:vertices.map((p,i)=>({id:'e'+i,startVertexId:p.id,endVertexId:vertices[(i+1)%vertices.length].id,role:i===2?'mall-front':'party-wall',owner:'tenant',evidence:source})),
 primaryFrontEdgeId:'e2',commonAreas:[],heightLimits:[],utilityHandoffs:[],fixedReferences:[{id:'pillar',name:'柱',kind:'column',owner:'landlord',polygon:[{x:4,y:2},{x:5,y:2},{x:5,y:3},{x:4,y:3}],bottomFlM:0,topFlM:3.2,evidence:source}]};
}
const wall:Wall={id:'demolish-pillar',name:'登録撤去壁',levelId:level.id,start:{x:3.5,y:2.5},end:{x:5.5,y:2.5},thickness:.12,height:2.6,baseOffset:0,phase:'demolish',locked:true};
const props=()=>({projectId:'project',scene:{context:context(),activeLevelId:level.id,levels:[level],walls:[wall]},wallId:wall.id,disabled:false,modeToken:'viewing'});
describe('Selected wall public detached reference SVG action',()=>{
 it('closed default has one compact disclosure and no chooser or save, including locked viewing source',()=>{
  const p=props(),before=JSON.stringify(p),html=renderToStaticMarkup(<TenantWallWorkReferenceDownload {...p}/>);
  expect(html).toContain('data-role="tenant-wall-work-reference-disclosure"');expect(html).toContain('貸主資料照合図（SVG・参考）');
  expect(html).not.toContain(' open=""');expect(html).not.toContain('type="button"');expect(html).not.toContain('<select');expect(JSON.stringify(p)).toBe(before);
 });
 it('explicit fixture ID only; exact pure bytes and filename in viewing mode, no state or source writes',async()=>{
  const p=props(),before=JSON.stringify(p),opts=wallWorkReferenceOptions(p);expect(opts.ok).toBe(true);
  if(!opts.ok)throw Error(opts.reason);expect(opts.refs.map(r=>r.id)).toEqual(['pillar']);
  expect(prepareWallWorkReferenceDownload(p,'').ok).toBe(false);
  const expected=buildTenantWallWorkFixedReferenceSvg(p.scene,p.wallId,'pillar'),calls:{blob:Blob;name:string}[]=[];
  expect(expected.ok).toBe(true);if(!expected.ok)throw Error(expected.reason);
  expect(downloadWallWorkReferenceSvg(p,'pillar',(blob,name)=>calls.push({blob,name}))).toEqual(expected);
  expect(calls).toHaveLength(1);expect(calls[0].name).toBe('tenant-wall-work_demolish-pillar_pillar_A3-1-20-reference.svg');expect(calls[0].blob.type).toBe('image/svg+xml');expect(await calls[0].blob.text()).toBe(expected.svg);expect(JSON.stringify(p)).toBe(before);
 });
 it('busy, missing/foreign reference, foreign floor or duplicate selected wall, unknown source and changed geometry all fail without any download',()=>{
  const p=props(),save=vi.fn(),no=()=>props();const unknown=no();unknown.scene.context.fixedReferences[0].bottomFlM=null;unknown.scene.context.fixedReferences[0].topFlM=null;
  const noEvidence=no();noEvidence.scene.context.fixedReferences[0].evidence={state:'unknown'};
  const departed=no();departed.scene.walls=[{...wall,start:{x:1,y:1},end:{x:3,y:1}}];
  const other=no();other.scene.activeLevelId='other';
  for(const [state,ref]of [[{...p,disabled:true},'pillar'],[p,''],[p,'missing'],[{...p,wallId:'other'},'pillar'],[{...p,scene:{...p.scene,walls:[wall,wall]}},'pillar'],[unknown,'pillar'],[noEvidence,'pillar'],[departed,'pillar'],[other,'pillar']] as const)
   expect(downloadWallWorkReferenceSvg(state,ref,save).ok).toBe(false);
  expect(save).not.toHaveBeenCalled();
 });
 it('scope reset discards rather than masks stored choices on wall/floor/geometry/mode change and return',()=>{
  const p=props(),a=[p.projectId,p.scene.activeLevelId,p.scene.context,p.scene.levels,p.scene.walls,p.wallId,p.disabled,p.modeToken] as const;
  const value={scope:a,fixedId:'pillar'};
  expect(retainWallWorkReferenceScope(value,[...a])).toBe(value);
  for(const x of [[...a.slice(0,5),'other',...a.slice(6)],[...a.slice(0,1),'other',...a.slice(2)],[...a.slice(0,4),[...p.scene.walls],...a.slice(5)],[...a.slice(0,7),'editing']]){
   const discarded=retainWallWorkReferenceScope(value,x);expect(discarded).toBeNull();expect(retainWallWorkReferenceScope(discarded,a)).toBeNull();
  }
 });
});
