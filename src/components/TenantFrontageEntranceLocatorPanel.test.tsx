import {renderToStaticMarkup} from 'react-dom/server';
import {describe,expect,it} from 'vitest';
import type {TenantContextV1,TenantFrontageLayoutV1,TenantEvidenceV1} from '../types';
import {deriveTenantFrontageEntranceLocator} from '../lib/tenantFrontageEntranceLocator';
import {entranceLocatorPlanTransform,TenantEntranceLocatorPlan,TenantFrontageEntranceLocatorPanel,TenantEntranceLocatorResult,hasExactClosedShutterLink} from './TenantFrontageEntranceLocatorPanel';
import {retainTenantEntranceLocatorChoice} from './TenantFrontageReference';
const level={id:'l2',height:3.2,elevation:4.2505};
const source:TenantEvidenceV1={state:'reference',label:'合成資料・未承認'};
function data(){
 const vertices=[{id:'v0',x:0,y:0},{id:'v1',x:8,y:0},{id:'v2',x:8,y:12},{id:'v3',x:0,y:12}];
 const context:TenantContextV1={schemaVersion:1,coordinateUnit:'m',mode:'commercial-tenant',id:'tenant',levelId:level.id,facilityName:'施設',unitName:'区画',evidence:source,vertices,edges:vertices.map((p,i)=>({id:'e'+i,startVertexId:p.id,endVertexId:vertices[(i+1)%vertices.length].id,role:i===2?'mall-front':'party-wall',owner:'tenant',evidence:source})),primaryFrontEdgeId:'e2',commonAreas:[{id:'common',name:'4m共用参考',polygon:[{x:0,y:12},{x:8,y:12},{x:8,y:16},{x:0,y:16}],evidence:source}],fixedReferences:[],heightLimits:[],utilityHandoffs:[]};
 const layout:TenantFrontageLayoutV1={schemaVersion:1,coordinateUnit:'mm',id:'layout',tenantId:'tenant',levelId:level.id,edgeId:'e2',heightMm:2800,evidence:source,elements:[{id:'entry',kind:'entrance',rect:{startStationMm:2000.1,endStationMm:3600.2,bottomFlMm:0,topFlMm:2100.5},evidence:source}]};
 const scene={projectId:'project',activeLevelId:level.id,context,layouts:[layout],levels:[level]},choice={projectId:'project',tenantId:'tenant',levelId:level.id,edgeId:'e2',layoutId:'layout',entranceId:'entry'};
 const result=deriveTenantFrontageEntranceLocator(scene,choice);if(!result.ok)throw Error(result.reason);return {scene,choice,result,layout};
}
describe('conceptual entrance locator presentation',()=>{
 it('one explicit collapsed action, no select or rendered position until opened',()=>{
  const {layout}=data(),entries=layout.elements.filter((e):e is Extract<TenantFrontageLayoutV1['elements'][number],{kind:'entrance'}>=>e.kind==='entrance');
  const html=renderToStaticMarkup(<TenantFrontageEntranceLocatorPanel entrances={entries} value="" onChange={()=>{}} result={null}/>);
  expect(html).toContain('data-role="tenant-entrance-locator-disclosure"');expect(html).toContain('入口の位置・寸法照合');expect(html).not.toContain(' open=""');expect(html).not.toContain('<select');expect(html).not.toContain('tenant-entrance-locator-segment');
  expect(renderToStaticMarkup(<TenantFrontageEntranceLocatorPanel entrances={[]} value="" onChange={()=>{}} result={null}/>)).toBe('');
 });
 it('plan exactly fits both source rings, world line length and endpoints are same scale and source ID',()=>{
  const {result}=data(),before=JSON.stringify(result),t=entranceLocatorPlanTransform(result.plan);expect(t).not.toBeNull();if(!t)throw Error('fit');
  expect(t.scale).toBeCloseTo(180/16,10);
  const html=renderToStaticMarkup(<TenantEntranceLocatorPlan data={result}/>);
  expect(html).toContain('data-role="tenant-entrance-locator-plan"');expect(html).toContain('data-entrance-id="entry"');expect(html).toContain('data-role="tenant-entrance-locator-lease"');expect(html).toContain('data-reference-id="common"');expect(html).toContain('data-start-station-mm="2000.1" data-end-station-mm="3600.2"');
  expect(html.match(/<line data-role="tenant-entrance-locator-segment"/g)).toHaveLength(1);expect(html).toContain('data-role="tenant-entrance-locator-start"');expect(html).toContain('data-role="tenant-entrance-locator-end"');expect(JSON.stringify(result)).toBe(before);
 });
 it('very narrow screen-space projection returns explicit coordinate-reference fallback, never enlarges or invents width',()=>{
  const {result}=data();const c={...result,plan:{...result.plan,entranceEnd:{x:result.plan.entranceStart.x-.0001,y:result.plan.entranceStart.y}}};
  expect(entranceLocatorPlanTransform(c.plan)).toBeNull();const html=renderToStaticMarkup(<TenantEntranceLocatorPlan data={c}/>);
  expect(html).toContain('両端座標を参照');expect(html).not.toContain('tenant-entrance-locator-segment');
 });
 it('scope mismatch synchronously discards old choice, returning never restores it',()=>{
  const {scene,choice}=data(),scope=[scene.projectId,scene.activeLevelId,scene.context,scene.layouts,scene.levels,choice.edgeId,choice.layoutId] as const,value={scope,id:'entry'};
  expect(retainTenantEntranceLocatorChoice(value,[...scope])).toBe(value);
  for(const next of [[...scope.slice(0,5),'other',scope[6]],[...scope.slice(0,2),{...scene.context},...scope.slice(3)],[...scope.slice(0,1),'other',...scope.slice(2)]]){
   const discarded=retainTenantEntranceLocatorChoice(value,next);expect(discarded).toBeNull();expect(retainTenantEntranceLocatorChoice(discarded,scope)).toBeNull();
  }
 });
});

describe('linked shutter clarity and responsive result layout',()=>{
 it('only an exact authored closed shutter link for the chosen entry qualifies; overlap or wrong ID never inferred',()=>{
  const {layout}=data(),entrance=layout.elements[0] as Extract<TenantFrontageLayoutV1['elements'][number],{kind:'entrance'}>,shutter={id:'shutter',kind:'security-shutter' as const,pose:'closed-reference' as const,entranceId:'entry',rect:{...entrance.rect},evidence:source};
  expect(hasExactClosedShutterLink([entrance,shutter],'entry')).toBe(true);
  expect(hasExactClosedShutterLink([entrance,{...shutter,entranceId:'other'}],'entry')).toBe(false);
  expect(hasExactClosedShutterLink([entrance,{...shutter,rect:{...shutter.rect,endStationMm:shutter.rect.endStationMm+.1}}],'entry')).toBe(false);
  expect(hasExactClosedShutterLink([entrance,shutter,{...shutter,id:'second'}],'entry')).toBe(false);
  expect(hasExactClosedShutterLink([entrance,shutter],'other')).toBe(false);
 });
 it('compact badge is conditional, original plan exact, source text and warning unchanged; DOM values then plan then notes',()=>{
  const {result}=data(),before=JSON.stringify(result);
  const linked=renderToStaticMarkup(<TenantEntranceLocatorResult data={result} linkedShutter/>),plain=renderToStaticMarkup(<TenantEntranceLocatorResult data={result}/>);
  expect(linked).toContain('選択：入口 ｜ 閉シャッター重ね表示');expect(plain).not.toContain('data-role="tenant-entrance-locator-linked-shutter"');
  for(const html of [linked,plain]){
   expect(html).toContain('data-role="tenant-entrance-locator-result-grid"');expect(html).toContain('概念位置のみ。実開口・通行幅・施工・承認未判定。');
   expect(html.indexOf('data-role="tenant-entrance-locator-values"')).toBeLessThan(html.indexOf('data-role="tenant-entrance-locator-plan-cell"'));
   expect(html.indexOf('data-role="tenant-entrance-locator-plan-cell"')).toBeLessThan(html.indexOf('data-role="tenant-entrance-locator-notes"'));
  }
  const svg=renderToStaticMarkup(<TenantEntranceLocatorPlan data={result}/>);expect(linked).toContain(svg);expect(plain).toContain(svg);expect(JSON.stringify(result)).toBe(before);
 });
});
