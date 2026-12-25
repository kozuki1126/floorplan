import {renderToStaticMarkup} from 'react-dom/server';
import {describe,expect,it} from 'vitest';
import type {Level, TenantContextV1, TenantVertexV1} from '../types';
import {sanitizeTenantContextV1} from '../lib/tenantContextV1';
import {createDefaultProject} from '../data/templates';
import {makeDocument,parseDocument} from '../lib/storage';
import {planningGeometryKey} from '../lib/planningReservationReference';
import {buildPlanSvg} from '../lib/planSvg';
import {dxfBlob,fixturesCsvBlob} from '../lib/exporters';
import {TenantContextOverlay,TenantContextPanel} from './TenantContextReference';

const unknown={state:'unknown'} as const;
const ref={state:'reference',label:'合成参考図・実測なし',documentRef:'TEST<A>&B',recordedOn:'2026-12-25'} as const;
const rect=(x:number,y:number,w:number,h:number)=>[{x,y},{x:x+w,y},{x:x+w,y:y+h},{x,y:y+h}];
const level:Level={id:'level_ground',name:'施設内参考階',elevation:1.2345,height:3,locked:false};
const noop=()=>{};
function synthetic(corner=false):TenantContextV1{
 const ring=corner?[{x:0,y:0},{x:8,y:0},{x:8,y:5},{x:5,y:5},{x:5,y:12},{x:0,y:12}]:rect(0,0,8,12);
 const vertices:TenantVertexV1[]=ring.map((p,i)=>({...p,id:'v-'+i}));
 const context:TenantContextV1={
  schemaVersion:1,coordinateUnit:'m',mode:'commercial-tenant',id:corner?'synthetic-corner-m1':'synthetic-inline-m1',levelId:level.id,facilityName:'合成施設・実在なし',unitName:corner?'Corner参考':'Inline参考',evidence:ref,
  vertices,edges:vertices.map((p,i)=>({id:'e-'+i,startVertexId:p.id,endVertexId:vertices[(i+1)%vertices.length]!.id,
   role:i===2||corner&&i===3?'mall-front':i===0?'service':i===1?'party-wall':'unknown',owner:i===1?'landlord':'unknown',evidence:i===2?ref:unknown})),
  primaryFrontEdgeId:'e-2',
  commonAreas:[{id:'common-a',name:corner?'共用ノッチ参考':'共用通路4m参考',polygon:corner?rect(5,5,3,7):rect(0,12,8,4),evidence:ref}],
  fixedReferences:[{id:'column-a',name:'貸主柱参考',kind:'column',owner:'landlord',polygon:rect(.1005,.25,.5,.5),bottomFlM:null,topFlM:null,evidence:unknown}],
  heightLimits:[{id:'height-a',name:'梁下参考',polygon:rect(1,1,1,1),maxFlM:2.6505,evidence:ref},{id:'height-b',name:'高さ資料未確認',polygon:rect(2,1,1,1),maxFlM:null,evidence:unknown}],
  utilityHandoffs:[{id:'water-a',name:'給水未確認',kind:'water',location:null,capacity:null,evidence:unknown},{id:'power-a',name:'電気位置参考',kind:'power',location:{x:.1005,y:1,flM:.3},capacity:{value:0,unit:'kW'},evidence:ref}],
 };
 const checked=sanitizeTenantContextV1(context,new Set([level.id]));expect(checked).toEqual(context);return checked!;
}
describe('M1 read-only facility context UI (synthetic source only)',()=>{
 it('inline lease and explicit frontage render distinct visual-only metadata, never authored geometry, selected entities or fit extents',()=>{
  const context=synthetic();
  const markup=renderToStaticMarkup(<svg><TenantContextOverlay display={{context,selectedEdgeId:'e-2'}} activeLevelId={level.id} scale={48}/></svg>);
  expect(markup).toContain('data-role="tenant-context-reference-overlay"');expect(markup).toContain('pointer-events="none"');expect(markup).toContain('aria-hidden="true"');
  expect(markup).toContain('points="0,0 8,0 8,12 0,12"');expect(markup).toContain('points="0,12 8,12 8,16 0,16"');
  expect(markup.match(/data-role="tenant-edge-reference"/g)).toHaveLength(4);
  expect(markup).toContain('data-edge-id="e-2" data-boundary-role="mall-front" data-owner="unknown" data-primary-front="true" data-selected-reference="true"');
  expect(markup).toContain('data-reference-id="column-a" data-owner="landlord"');expect(markup).toContain('0.1005,0.25');
  expect(markup).not.toContain('data-reference-id="water-a"');expect(markup).toContain('data-reference-id="power-a"');
  expect(markup).toContain('data-height-status="unknown"');expect(markup).not.toContain('data-editor-entity');expect(markup).not.toContain('data-fit-extent');
 });
 it('corner L lease and two explicit frontage edges remain independent; no overlay on another level',()=>{
  const context=synthetic(true);
  const markup=renderToStaticMarkup(<svg><TenantContextOverlay display={{context,selectedEdgeId:'e-3'}} activeLevelId={level.id} scale={60}/></svg>);
  expect(markup).toContain('points="0,0 8,0 8,5 5,5 5,12 0,12"');
  expect(markup.match(/data-boundary-role="mall-front"/g)).toHaveLength(2);
  expect(markup).toContain('data-edge-id="e-3" data-boundary-role="mall-front" data-owner="unknown" data-selected-reference="true"');
  expect(markup.match(/data-primary-front="true"/g)).toHaveLength(1);
  const other=renderToStaticMarkup(<svg><TenantContextOverlay display={{context,selectedEdgeId:null}} activeLevelId="another" scale={60}/></svg>);
  expect(other).toBe('<svg></svg>');
 });
 it('OFF keeps only independent toggle; ON presents exact FL, IDs, roles and unknown fields without pretending approval',()=>{
  const context=synthetic();
  const props={context,levels:[level],activeLevelId:level.id,selectedEdgeId:'e-2',onToggle:noop,onSelectEdge:noop};
  const off=renderToStaticMarkup(<TenantContextPanel {...props} visible={false}/>);
  expect(off).toContain('aria-pressed="false"');expect(off).not.toContain('tenant-context-edge-detail');
  const on=renderToStaticMarkup(<TenantContextPanel {...props} visible/>);
  for(const term of ['data-tenant-mode="commercial-tenant"','施設内テナントモード（参考・未認証）','階基準高 1234.5 mm','実測原点未確認','指定正面辺ID：e-2','始点 v-2：X 8000 / Y 12000 mm','終点 v-3：X 0 / Y 12000 mm','所有：貸主','上下FL未確認','参考上限FL 2650.5 mm','上限FL未確認（無制限ではない）','位置未確認（図示なし）','容量未確認（0・無制限ではない）','参考容量：0 kW','FL 300 mm'])expect(on).toContain(term);
  expect(on).toContain('TEST&lt;A&gt;&amp;B');expect(on).not.toContain('href="TEST');
  const other=renderToStaticMarkup(<TenantContextPanel {...props} activeLevelId="another" visible/>);
  expect(other).toContain('別階のため図示なし');
 });
 it('standalone has no reference metadata and synthetic tenant context does not affect normal geometry/exports',async()=>{
  const base=makeDocument(createDefaultProject('retail'),[],[],[],{levels:[level]});
  const d=makeDocument({...base.project,tenantContext:synthetic()},base.zones,base.fixtures,base.obstacles,{levels:base.levels});
  d.updatedAt=base.updatedAt;
  const parsed=parseDocument(JSON.stringify(d))!;
  expect(base.project.tenantContext).toBeUndefined();expect(parsed.project.tenantContext).toEqual(synthetic());
  expect(planningGeometryKey(parsed)).toBe(planningGeometryKey(base));
  expect(parsed.project.footprint).toEqual(base.project.footprint);
  expect(parsed.project.facade).toEqual(base.project.facade);
  expect(buildPlanSvg(d)).toBe(buildPlanSvg(base));
  expect(await dxfBlob(d).text()).toBe(await dxfBlob(base).text());
  expect(await fixturesCsvBlob(d).text()).toBe(await fixturesCsvBlob(base).text());
 });
});

describe('action-first facility reference layout',()=>{
 it('puts the independent A3 action before closed technical metadata while retaining exact source, geometry caution and boundary controls',()=>{
  const context=synthetic(true);
  const html=renderToStaticMarkup(<TenantContextPanel context={context} levels={[level]} activeLevelId={level.id} visible selectedEdgeId="e-2" onToggle={noop} onSelectEdge={noop} referenceScene={{fixtures:[]}}/>);
  const identity=html.indexOf('data-role="tenant-context-identity"'),card=html.indexOf('data-role="tenant-lease-reference-download"'),meta=html.indexOf('data-role="tenant-context-metadata-disclosure"'),boundary=html.indexOf('賃貸境界の元座標');
  expect(identity).toBeGreaterThan(0);expect(card).toBeGreaterThan(identity);expect(meta).toBeGreaterThan(card);expect(boundary).toBeGreaterThan(meta);
  expect(html).toMatch(/<details[^>]*data-role="tenant-context-metadata-disclosure"[^>]*><summary style="min-height:44px">参照ID・座標・FL・資料の詳細<\/summary>/);
  expect(html).not.toMatch(/<details(?=[^>]*data-role="tenant-context-metadata-disclosure")(?=[^>]*\sopen(?:=""|=|\s|>))[^>]*>/);
  const above=html.slice(identity,meta);
  for(const word of ['合成施設・実在なし ／ Corner参考','施設内参考階','参考資料（出典再検証なし）','参考・施工申請不可','実測原点未確認','fit対象外','法令の適合判定ではありません。'])expect(above).toContain(word);
  expect(above).not.toContain('TEST&lt;A&gt;&amp;B');expect(above).not.toContain('階基準高 1234.5 mm');
  const detail=html.slice(meta,boundary);for(const word of ['synthetic-corner-m1','階基準高 1234.5 mm','図面XY（mをmm表示）','指定正面辺ID：e-2','TEST&lt;A&gt;&amp;B','2026-12-25','出典再検証なし'])expect(detail).toContain(word);
  expect(html).toContain('aria-label="テナント境界辺一覧"');expect(html).toContain('境界辺 e-2');expect(html).toContain('aria-pressed="true"');
 });
 it('keeps unknown source, unverified level/FL, front edge and different-level warnings visible outside the closed details',()=>{
  const context={...synthetic(),evidence:unknown,primaryFrontEdgeId:null};
  const html=renderToStaticMarkup(<TenantContextPanel context={context} levels={[]} activeLevelId="other" visible selectedEdgeId={null} onToggle={noop} onSelectEdge={noop} referenceScene={{fixtures:[]}}/>);
  const above=html.slice(0,html.indexOf('data-role="tenant-context-metadata-disclosure"'));
  for(const word of ['別階のため図示なし','階未確認','基準高未確認','出典・確認状況未確認','正面辺未特定','出力なし','disabled=""'])expect(above).toContain(word);
 });
});
