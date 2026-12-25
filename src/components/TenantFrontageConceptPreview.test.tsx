import {describe,it,expect} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import type {Level,TenantContextV1,TenantFrontageLayoutV1} from '../types';
import {deriveTenantFrontageGeometry} from '../lib/tenantFrontageGeometry';
import {projectTenantFrontageConcept} from '../lib/tenantFrontageProjection';
import {TenantFrontageConceptDrawing,TenantFrontageConceptDetails} from './TenantFrontageConceptPreview';
import {TenantFrontageReference} from './TenantFrontageReference';
const level:Level={id:'l',name:'2階',elevation:1.2345,height:3.5,locked:false};
const evidence={state:'reference',label:'合成参考'}as const;
const vertices=[{id:'a',x:0,y:0},{id:'b',x:8,y:0},{id:'c',x:8,y:12},{id:'d',x:0,y:12}];
const context:TenantContextV1={id:'tenant',mode:'commercial-tenant',schemaVersion:1,coordinateUnit:'m',levelId:level.id,facilityName:'合成施設',unitName:'QA',evidence,vertices,edges:vertices.map((v,i)=>({id:'e'+i,startVertexId:v.id,endVertexId:vertices[(i+1)%4]!.id,role:i===2?'mall-front':'unknown',owner:'tenant',evidence})),primaryFrontEdgeId:'e2',commonAreas:[],fixedReferences:[],heightLimits:[],utilityHandoffs:[]};
const r={startStationMm:2000.1,endStationMm:3600.2,bottomFlMm:0,topFlMm:2100.5};
const layout:TenantFrontageLayoutV1={id:'front-layout',tenantId:context.id,levelId:level.id,edgeId:'e2',schemaVersion:1,coordinateUnit:'mm',heightMm:3000,evidence,elements:[
{id:'glass',kind:'panel',panelKind:'glass',evidence,rect:{startStationMm:0,endStationMm:2000.1,bottomFlMm:0,topFlMm:2600}},
{id:'opening',kind:'entrance',evidence,rect:r},{id:'shutter',kind:'security-shutter',entranceId:'opening',pose:'closed-reference',evidence,rect:r},
{id:'unknown',kind:'unknown',evidence:{state:'unknown'},rect:{startStationMm:5000,endStationMm:6000,bottomFlMm:0,topFlMm:1000}},
]};
describe('tenant concept preview SSR, view-only and no GL',()=>{
 it('entry button only for explicit valid saved edge, never mounts projection by default',()=>{
  const html=(edge:string|null,c=context)=>renderToStaticMarkup(<TenantFrontageReference context={c} levels={[level]} activeLevelId={level.id} selectedEdgeId={edge} layouts={[layout]}/>);
  const before=JSON.stringify([context,layout]);
  expect(html('e2')).toContain('正面概念3D投影を開く（CPU参考）');expect(html('e2')).not.toContain('tenant-frontage-concept-projection');
  const explicit=(edge:string|null)=>renderToStaticMarkup(<TenantFrontageReference context={context} levels={[level]} activeLevelId={level.id} selectedEdgeId={edge} layouts={[layout]} onOpenThreeConcept={()=>{}}/>);
  expect(explicit('e2')).toContain('既存3Dで選択辺を概念検証（試験）');expect(explicit(null)).not.toContain('既存3Dで選択辺を概念検証');
  expect(html('e2')).not.toContain('既存3Dで選択辺を概念検証'); // Existing standalone reference caller remains unchanged.

  expect(html(null)).not.toContain('正面概念3D投影を開く');expect(html('e1')).not.toContain('正面概念3D投影を開く');
  expect(html('e2',{...context,edges:context.edges.map(e=>e.id==='e2'?{...e,owner:'landlord'}:e)})).not.toContain('正面概念3D投影を開く');
  expect(JSON.stringify([context,layout])).toBe(before);
 });
 it('projected view distinguishes negative and overlaid geometry, details and no canvas',()=>{
  const g=deriveTenantFrontageGeometry(context,[level],[layout],['e2']);if(!g.ok)throw Error(g.issue);
  const p=projectTenantFrontageConcept(g.master,'front');if(!p.ok)throw Error(p.reason);const before=JSON.stringify(g.master);
  const html=renderToStaticMarkup(<><TenantFrontageConceptDrawing projection={p}/><TenantFrontageConceptDetails master={g.master}/></>);
  expect(html).toContain('data-renderer="cpu-svg-perspective-only"');expect(html).toContain('data-kind="entrance-negative" data-mesh="none"');expect(html).toContain('data-kind="shutter-closed-overlay" data-mesh="plane"');
  expect(html).toContain('tenant-concept-negative-outline');expect(html).toContain('data-start-station-mm="2000.1"');expect(html).toContain('data-top-fl-mm="2100.5"');expect(html).toContain('FL0 = 建物基準 1234.5 mm');
  expect(html).toContain('種類未確認 1 件は図示なし');expect(html).not.toContain('data-element-id="unknown"');expect(html).not.toContain('<canvas');expect(html).not.toContain('WebGL');
  expect(JSON.stringify(g.master)).toBe(before);
 });
});
