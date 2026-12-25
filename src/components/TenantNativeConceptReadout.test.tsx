import {describe,it,expect} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import type {TenantContextV1,TenantFrontageLayoutV1} from '../types';
import {deriveTenantFrontageGeometry} from '../lib/tenantFrontageGeometry';
import {deriveTenantConceptCommonFloor} from '../lib/tenantConceptCommonFloor';
import {TenantNativeConceptReadout,TenantNativeConceptLegend} from './TenantNativeConceptReadout';
const evidence={state:'reference',label:'合成QA資料（承認なし）'}as const;
const level={id:'l',elevation:1.2345,height:3};
const vertices=[{id:'v0',x:0,y:0},{id:'v1',x:8,y:0},{id:'v2',x:8,y:12},{id:'v3',x:0,y:12}];
const context:TenantContextV1={schemaVersion:1,coordinateUnit:'m',mode:'commercial-tenant',id:'tenant',levelId:level.id,facilityName:'合成施設',unitName:'QA',evidence,vertices,edges:vertices.map((v,i)=>({id:'e'+i,startVertexId:v.id,endVertexId:vertices[(i+1)%4]!.id,role:i===2?'mall-front':'unknown',owner:'tenant',evidence})),primaryFrontEdgeId:'e2',commonAreas:[],fixedReferences:[],heightLimits:[],utilityHandoffs:[]};
const r=(s:number,e:number,b:number,t:number)=>({startStationMm:s,endStationMm:e,bottomFlMm:b,topFlMm:t});
const opening=r(2000.1,3600.2,0,2100.5);
const layout:TenantFrontageLayoutV1={schemaVersion:1,coordinateUnit:'mm',id:'l-e2',tenantId:context.id,levelId:level.id,edgeId:'e2',heightMm:2600,evidence,elements:[
 {id:'p',kind:'panel',panelKind:'glass',rect:r(0,2000.1,0,2600),evidence},
 {id:'o',kind:'entrance',rect:opening,evidence},
 {id:'p2',kind:'panel',panelKind:'opaque',rect:r(3600.2,8000,0,2600),evidence:{state:'unknown'}},
 {id:'s',kind:'security-shutter',entranceId:'o',pose:'closed-reference',rect:opening,evidence},
 {id:'sign',kind:'sign',rect:r(3600.2,5000,2300,2500),evidence},
 {id:'u',kind:'unknown',rect:null,evidence:{state:'unknown'}},
]};
function master(){const g=deriveTenantFrontageGeometry(context,[level],[layout],['e2']);if(!g.ok)throw Error(g.issue);return g.master;}
describe('native UI-only canonical readout',()=>{
 it('exact FL and W/station/role metadata read-only; no extra renderer or geometry',()=>{
  const m=master(),before=JSON.stringify([m,layout]),html=renderToStaticMarkup(<><TenantNativeConceptReadout master={m} layouts={[layout]} view="oblique-left"/><TenantNativeConceptLegend master={m}/></>);
  expect(html).toContain('data-width-mm="8000"');expect(html).toContain('data-level-elevation-mm="1234.5"');expect(html).toContain('FL0 = 建物基準 1234.5 mm');expect(html).toContain('全幅 8000 mm');expect(html).toContain('station 減少方向');expect(html).toContain('基準高さ 2600 mm');expect(html).toContain('左斜視25°');
  expect(html).toContain('参考：合成QA資料（承認なし）');expect(html).toContain('未確認1件は図示なし');expect(html).toContain('data-start-station-mm="2000.1"');expect(html).toContain('data-top-fl-mm="2100.5"');
  expect(html).toContain('tenant-native-mobile-label">元寸法');expect(html).toContain('tenant-native-mobile-detail-info');expect(html).toContain('tenant-native-extended');expect(html).toContain('構成の元寸法・出典（mm）');
  expect(html).toContain('入口（面なし）');expect(html).toContain('ガラス（色のみ）');expect(html).not.toContain('data-element-id="u"');expect(html.match(/data-role="tenant-native-concept-legend-item"/g)).toHaveLength(5);expect(html).not.toContain('<canvas');expect(JSON.stringify([m,layout])).toBe(before);
 });
 it('stale or mismatched source metadata cannot lend a false source label',()=>{
  const m=master(),before=JSON.stringify(m);
  for(const layouts of [undefined,[{...layout,id:'other'}],[layout,layout],[{...layout,heightMm:2500}],[{...layout,elements:layout.elements.map(e=>e.id==='p'?{...e,rect:r(0,1999.9,0,2600)}:e)}]]){
   const html=renderToStaticMarkup(<TenantNativeConceptReadout master={m} layouts={layouts} view="front"/>);
   expect(html).toContain('出典未確認');expect(html).not.toContain('参考：合成QA資料（承認なし）');expect(html).toContain('全幅 8000 mm');
  }expect(JSON.stringify(m)).toBe(before);
 });
 it('optional floor legend and exact source disclosure only when explicitly supplied',()=>{
  const m=master(),ctx={...context,commonAreas:[{id:'common-a',name:'合成通路',polygon:[{x:0,y:12},{x:8,y:12},{x:8,y:16},{x:0,y:16}],evidence:{state:'reference',label:'共用床の合成資料'}as const}]};
  const floor=deriveTenantConceptCommonFloor(ctx,[level],m,'common-a');if(!floor.ok)throw Error(floor.reason);
  const before=JSON.stringify([m,ctx,layout,floor.manifest]);
  const a=renderToStaticMarkup(<><TenantNativeConceptReadout master={m} layouts={[layout]} view="front"/><TenantNativeConceptLegend master={m}/></>);
  const b=renderToStaticMarkup(<><TenantNativeConceptReadout master={m} layouts={[layout]} view="front" commonFloor={floor.manifest}/><TenantNativeConceptLegend master={m} commonFloor={floor.manifest}/></>);
  expect(a).not.toContain('common-floor-reference');expect(b).toContain('data-common-area-id="common-a"');expect(b).toContain('data-fl0-mm="1234.5"');expect(b).toContain('共用床の合成資料');expect(b).toContain('正面接続長 8000 mm（通行幅ではない）');expect(b).toContain('通常面積・積算・出力対象外');expect(b).toContain('共用床FL0参考');expect(b).toContain('床実測・仕上げ・歩行位置未確認');expect(b.match(/data-role="tenant-native-concept-legend-item"/g)).toHaveLength(6);
  expect(JSON.stringify([m,ctx,layout,floor.manifest])).toBe(before);
 });

});
