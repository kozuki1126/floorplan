import {describe,it,expect} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import type {Level,TenantContextV1} from '../types';
import {deriveTenantFrontageLayout,type TenantFrontageLayoutV1} from '../lib/tenantFrontageLayout';
import {TenantFrontageElevation,TenantFrontageReference,tenantComparisonFocusScrollDelta} from './TenantFrontageReference';
const level:Level={id:'ground',name:'1階',height:2.8,elevation:0,locked:false};
const evidence={state:'reference',label:'合成参考'} as const;
const vertices=[{id:'a',x:0,y:0},{id:'b',x:8,y:0},{id:'c',x:8,y:12},{id:'d',x:0,y:12}];
const context:TenantContextV1={id:'qa-tenant',mode:'commercial-tenant',schemaVersion:1,coordinateUnit:'m',levelId:level.id,facilityName:'合成施設',unitName:'QA',evidence,vertices,edges:vertices.map((v,i)=>({id:'edge-'+i,startVertexId:v.id,endVertexId:vertices[(i+1)%4].id,role:i===2?'mall-front':'unknown',owner:'tenant',evidence})),primaryFrontEdgeId:'edge-2',commonAreas:[],fixedReferences:[],heightLimits:[],utilityHandoffs:[]};
const layout:TenantFrontageLayoutV1={id:'qa-front',tenantId:context.id,levelId:level.id,edgeId:'edge-2',schemaVersion:1,coordinateUnit:'mm',heightMm:2600,evidence,elements:[
{id:'glass',kind:'panel',panelKind:'glass',evidence,rect:{startStationMm:0,endStationMm:2000.1,bottomFlMm:0,topFlMm:2600}},
{id:'opening',kind:'entrance',evidence,rect:{startStationMm:2000.1,endStationMm:3600.1,bottomFlMm:0,topFlMm:2100}},
{id:'shutter',kind:'security-shutter',entranceId:'opening',pose:'closed-reference',evidence,rect:{startStationMm:2000.1,endStationMm:3600.1,bottomFlMm:0,topFlMm:2100}},
{id:'unknown',kind:'unknown',evidence:{state:'unknown'},rect:null},
]};
const panel=(selectedEdgeId:string|null,c=context,l=level,layouts:unknown=[layout],levels:readonly Level[]=[l])=>renderToStaticMarkup(<TenantFrontageReference context={c} levels={levels} activeLevelId={l.id} selectedEdgeId={selectedEdgeId} layouts={layouts}/>);
describe('concept reference elevation only',()=>{
 it('no implicit primary/outer/other floor/unknown owner fallback, no duplicate choice',()=>{
  expect(panel(null)).toContain('境界辺を明示選択');
  expect(panel(null)).not.toContain('正面展開の参考図を開く');
  expect(panel('edge-0')).toContain('共用通路側正面ではありません');
  expect(panel('stale')).toContain('指定辺が見つかりません');
  expect(panel('edge-2',context,{...level,id:'other'})).toContain('選択中の階と一致しません');
  expect(panel('edge-2',{...context,edges:context.edges.map(e=>e.id==='edge-2'?{...e,owner:'unknown'}:e)})).toContain('所有者未確認');
  expect(panel('edge-2',{...context,edges:context.edges.map(e=>e.id==='edge-2'?{...e,owner:'landlord'}:e)})).toContain('貸主所有辺');
  expect(panel('edge-2',context,level,[])).toContain('正面案未登録');
  expect(panel('edge-2',context,level,[layout,layout])).toContain('重複');
 });
 it('collection inspection is authoritative: stale, ID-conflict, duplicate or malformed never admitted',()=>{
  const cases:[unknown,string,(readonly Level[])?][]=[
   [{},'集合形式が不正'],
   [[{...layout,approved:true}],'構造が不正'],
   [[{...layout,id:'a'}],'IDが競合'],
   [[{...layout,tenantId:'other'}],'IDが一致しません'],
   [[layout], '選択中の階と一致しません',[level,level]],
  ];
  for(const [input,reason,levels] of cases){const html=panel('edge-2',context,level,input,levels);expect(html).toContain(reason);expect(html).not.toContain('正面展開の参考図を開く');}
 });
 it('explicit valid selected reference opens only by button, no immediate SVG',()=>{
  const before=JSON.stringify([context,layout]);const html=panel('edge-2');
  expect(html).toContain('全幅 8000 mm');expect(html).toContain('正面展開の参考図を開く');expect(html).not.toContain('data-role="tenant-frontage-elevation"');
  expect(JSON.stringify([context,layout])).toBe(before);
 });
 it('elevation preserves unrounded canonical .1mm station FL, view reverses, unknown no SVG shape',()=>{
  const r=deriveTenantFrontageLayout(context,level,layout);expect(r.ok).toBe(true);if(!r.ok)throw Error(r.issue);
  const before=JSON.stringify(r.master);const html=renderToStaticMarkup(<TenantFrontageElevation master={r.master}/>);
  expect(html).toContain('data-length-mm="8000"');expect(html).toContain('data-height-mm="2600"');expect(html).toContain('data-view-reversed="true"');
  expect(html).toContain('data-start-station-mm="2000.1"');expect(html).toContain('data-end-station-mm="3600.1"');expect(html).toContain('data-top-fl-mm="2100"');
  expect(html).toContain('data-kind="security-shutter"');expect(html).not.toContain('data-element-id="unknown"');
  expect(html).toContain('station 減少方向');expect(html).toContain('全幅 8000 mm');expect(JSON.stringify(r.master)).toBe(before);
 });
 it('workbench selection adds only transient dimensions, not canonical geometry or default reference view',()=>{
  const r=deriveTenantFrontageLayout(context,level,layout);if(!r.ok)throw Error(r.issue);
  const before=JSON.stringify(r.master);
  const plain=renderToStaticMarkup(<TenantFrontageElevation master={r.master}/>);
  const selected=renderToStaticMarkup(<TenantFrontageElevation master={r.master} selectedId="opening" onSelect={()=>{}}/>);
  expect(plain).not.toContain('tenant-workbench-selection-dimensions');
  expect(selected).toContain('data-role="tenant-workbench-selection-dimensions" data-element-id="opening"');
  expect(selected).toContain('W 1600 mm');expect(selected).toContain('H 2100 mm');
  expect(selected).toContain('data-start-station-mm="2000.1"');expect(selected).toContain('data-end-station-mm="3600.1"');
  expect(JSON.stringify(r.master)).toBe(before);
  const unknown=renderToStaticMarkup(<TenantFrontageElevation master={r.master} selectedId="unknown"/>);
  expect(unknown).not.toContain('tenant-workbench-selection-dimensions');
 });

});

describe('comparison-only focus visibility correction',()=>{
 it('requires no scroll for already visible controls',()=>{
  expect(tenantComparisonFocusScrollDelta(145,189,130,880)).toBe(0);
  expect(tenantComparisonFocusScrollDelta(130,174,130,880)).toBe(0);
 });
 it('returns exact negative scroll for sticky header occlusion and positive for lower clipping',()=>{
  expect(tenantComparisonFocusScrollDelta(13,57,129.687,880)).toBeCloseTo(-116.687,8);
  expect(tenantComparisonFocusScrollDelta(850,894,130,880)).toBe(14);
  expect(tenantComparisonFocusScrollDelta(40,84,240,700)).toBe(-200);
 });
 it('does not oscillate on control taller than available viewport or invalid geometry',()=>{
  expect(tenantComparisonFocusScrollDelta(0,500,130,440)).toBe(0);
  expect(tenantComparisonFocusScrollDelta(-200,200,130,440)).toBe(-130);
  expect(tenantComparisonFocusScrollDelta(0,10,100,90)).toBe(0);
  expect(tenantComparisonFocusScrollDelta(NaN,44,0,100)).toBe(0);
 });
});
