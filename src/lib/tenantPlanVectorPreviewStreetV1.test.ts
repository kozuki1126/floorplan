import {describe,it,expect} from 'vitest';
import type {FloorplanDocument,TenantContextV1,TenantFrontageLayoutV1} from '../types';
import {makeDocument} from './storage';
import {createDefaultProject} from '../data/templates';
import {parseSvg} from './svgCanvasRenderer';
import {buildPlanSvg} from './planSvg';
import {splitOverallDimensionsForPdf} from './planPdfVectorDimensions';
import {DRAFT_JP_STATIC_LABELS} from './floorplanDraftJpFont';
import {prepareTenantVectorStreetLabel,TENANT_VECTOR_CORRIDOR_LABEL} from './tenantPlanVectorPreviewStreetV1';

const level={id:'qa-level',name:'参考階',height:2.8,elevation:4.2,locked:false};
const src={state:'reference',label:'合成参考'} as const;
const opts={levelId:level.id,drawingScaleMode:'jis'} as const;
function fixture():FloorplanDocument{
 const points=[{x:0,y:0},{x:8.4,y:0},{x:8.4,y:10.8},{x:0,y:10.8}];
 const vertices=points.map((v,i)=>({...v,id:'qa-v'+i}));
 const context:TenantContextV1={schemaVersion:1,coordinateUnit:'m',mode:'commercial-tenant',id:'qa-tenant',levelId:level.id,facilityName:'合成施設',unitName:'参考区画',evidence:src,vertices,edges:vertices.map((v,i)=>({id:'qa-e'+i,startVertexId:v.id,endVertexId:vertices[(i+1)%4]!.id,role:i===2?'mall-front':'unknown',owner:i===2?'shared':'unknown',evidence:src})),primaryFrontEdgeId:'qa-e2',commonAreas:[{id:'qa-common',name:'共用通路（仮定）',evidence:src,polygon:[{x:0,y:10.8},{x:8.4,y:10.8},{x:8.4,y:14},{x:0,y:14}]}],fixedReferences:[],heightLimits:[],utilityHandoffs:[]};
 const layout:TenantFrontageLayoutV1={schemaVersion:1,coordinateUnit:'mm',id:'qa-layout',tenantId:context.id,levelId:level.id,edgeId:'qa-e2',heightMm:2800,evidence:src,elements:[{id:'qa-entry',kind:'entrance',evidence:src,rect:{startStationMm:3000,endStationMm:5400,bottomFlMm:0,topFlMm:2250}}]};
 const project={...createDefaultProject('apparel'),id:'qa-project',frontage:8.4,depth:10.8,shellPolygon:undefined,footprint:{schemaVersion:4 as const,coordinateUnit:'m' as const,base:{id:'qa-fps',regions:[{id:'qa-region',outer:{id:'qa-ring',points},holes:[]}]},levelOverrides:[]},tenantContext:context,tenantFrontageLayouts:[layout]};
 return makeDocument(project,[],[],[],{levels:[level],walls:[{id:'qa-wall',name:'参考壁',levelId:level.id,start:points[3]!,end:points[2]!,thickness:.12,height:2.8,baseOffset:0,phase:'new',locked:false}],openings:[{id:'qa-opening',name:'参考入口',kind:'passage',hostWallId:'qa-wall',offset:4.2,width:2.4,height:2.25,sillHeight:0,handing:'left',operation:'none',locked:false}]});
}
const label=(root:ReturnType<typeof parseSvg>)=>root.children.find(n=>n.attributes['data-role']==='street-label')?.children[0]?.text;
describe('independent vector preview tenant-side annotation only',()=>{
 it('explicit same-side corridor and coincident authored entrance replaces just one fixed glyph label; ordinary source and standalone exact',()=>{
  const d=fixture(),before=JSON.stringify(d),svg=buildPlanSvg(d,opts),root=parseSvg(svg),rootBefore=JSON.stringify(root);const p=prepareTenantVectorStreetLabel(root,d,level.id);
  expect(p.state).toBe('tenant-corridor-entry');expect(label(p.root)).toBe(TENANT_VECTOR_CORRIDOR_LABEL);
  expect(Array.from(TENANT_VECTOR_CORRIDOR_LABEL).every(c=>DRAFT_JP_STATIC_LABELS.includes(c))).toBe(true);
  const a=splitOverallDimensionsForPdf(root,true,true),b=splitOverallDimensionsForPdf(p.root,true,true,true);
  if(!a||!b)throw Error('rectangular split held');
  expect(a.vectorLines).toEqual(b.vectorLines);expect(a.vectorRects).toEqual(b.vectorRects);expect(a.rasterRoot).toEqual(b.rasterRoot);
  expect(a.vectorLabels.map(x=>x.text==='▼ 道路・入口側'?{...x,text:TENANT_VECTOR_CORRIDOR_LABEL}:x)).toEqual(b.vectorLabels);
  expect(JSON.stringify(root)).toBe(rootBefore);expect(JSON.stringify(d)).toBe(before);expect(buildPlanSvg(d,opts)).toBe(svg);
  const standalone=structuredClone(d);delete standalone.project.tenantContext;delete standalone.project.tenantFrontageLayouts;
  expect(prepareTenantVectorStreetLabel(root,standalone,level.id)).toEqual({root,state:'standalone'});
 });
 it.each([
  ['front selection missing',(d:FloorplanDocument)=>{d.project.tenantContext!.primaryFrontEdgeId=null;}],
  ['ambiguous corridor text',(d:FloorplanDocument)=>{d.project.tenantContext!.commonAreas[0]!.name='共用通路未確認';}],
  ['corridor offset',(d:FloorplanDocument)=>{d.project.tenantContext!.commonAreas[0]!.polygon.forEach(p=>{p.y+=.1;});}],
  ['unknown corridor source',(d:FloorplanDocument)=>{d.project.tenantContext!.commonAreas[0]!.evidence={state:'unknown'};}],
  ['unknown owner',(d:FloorplanDocument)=>{d.project.tenantContext!.edges[2]!.owner='unknown';}],
  ['landlord only',(d:FloorplanDocument)=>{d.project.tenantContext!.edges[2]!.owner='landlord';}],
  ['entrance concept absent',(d:FloorplanDocument)=>{d.project.tenantFrontageLayouts![0]!.elements=[];}],
  ['native opening absent',(d:FloorplanDocument)=>{d.openings=[];}],
  ['native mismatch 0.1mm',(d:FloorplanDocument)=>{d.openings[0]!.width=2.3999;}],
  ['demolished wall',(d:FloorplanDocument)=>{d.walls[0]!.phase='demolish';}],
  ['multiple mall fronts',(d:FloorplanDocument)=>{d.project.tenantContext!.edges[1]!.role='mall-front';}],
 ] as const)('%s suppresses road label without source writes',(_name,mutate)=>{
  const d=fixture(),root=parseSvg(buildPlanSvg(d,opts));mutate(d);const before=JSON.stringify(d),r=prepareTenantVectorStreetLabel(root,d,level.id);
  expect(r.state).toBe('tenant-unconfirmed-omitted');expect(label(r.root)).toBeUndefined();expect(JSON.stringify(d)).toBe(before);expect(label(root)).toBe('▼ 道路・入口側');
 });
 it('foreign floor and duplicate label fail closed; original tree retained',()=>{
  const d=fixture(),root=parseSvg(buildPlanSvg(d,opts));
  expect(prepareTenantVectorStreetLabel(root,d,'foreign').state).toBe('tenant-unconfirmed-omitted');
  const n=root.children.find(x=>x.attributes['data-role']==='street-label')!;
  const dup={...root,children:[...root.children,n]};const r=prepareTenantVectorStreetLabel(dup,d,level.id);
  expect(r.state).toBe('tenant-unconfirmed-omitted');expect(label(r.root)).toBeUndefined();expect(label(dup)).toBe('▼ 道路・入口側');
 });
});
