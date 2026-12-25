import {renderToStaticMarkup} from 'react-dom/server';
import {describe,expect,it} from 'vitest';
import type {Fixture,Level,TenantContextV1,TenantEvidenceV1} from '../types';
import {inspectTenantLayoutAgainstLease,type TenantConstraintAuditScene} from '../lib/tenantConstraintAuditV1';
import {TenantConstraintAuditPanel,TenantConstraintAuditDetail,tenantAuditPage} from './TenantConstraintAuditPanel';

const source:TenantEvidenceV1={state:'reference',label:'資料例・未承認'};
const unknown:TenantEvidenceV1={state:'unknown'};
const level:Level={id:'tenant-2',name:'2F',height:3.2,elevation:4.25,locked:false};
const rect=(x:number,y:number,w:number,d:number)=>[{x,y},{x:x+w,y},{x:x+w,y:y+d},{x,y:y+d}];
function context():TenantContextV1{
 const vertices=rect(0,0,8,12).map((p,i)=>({...p,id:'v'+i}));
 return {schemaVersion:1,coordinateUnit:'m',mode:'commercial-tenant',id:'tenant',levelId:level.id,facilityName:'参考施設',unitName:'参考区画',evidence:source,vertices,
 edges:vertices.map((v,i)=>({id:'e'+i,startVertexId:v.id,endVertexId:vertices[(i+1)%4].id,role:i===0?'mall-front':'party-wall',owner:'tenant',evidence:source})),
 primaryFrontEdgeId:'e0',commonAreas:[],fixedReferences:[],heightLimits:[],utilityHandoffs:[]};
}
const fixture=(p:Partial<Fixture>={}):Fixture=>({id:'f',name:'参考什器',kind:'custom',levelId:level.id,x:1,y:1,width:1,depth:1,height:1,rotation:0,color:'#777777',locked:false,phase:'new',placementMode:'floor',...p});
const scene=(p:Partial<TenantConstraintAuditScene>={}):TenantConstraintAuditScene=>({context:context(),activeLevelId:level.id,levels:[level],fixtures:[fixture()],...p});
function result(s:TenantConstraintAuditScene){const audit=inspectTenantLayoutAgainstLease(s);if(audit.state!=='reference-only')throw Error(audit.reason);return audit;}
const render=(s:TenantConstraintAuditScene)=>renderToStaticMarkup(<TenantConstraintAuditDetail row={result(s).rows[0]}/>);
describe('P1b read-only tenant reference UI',()=>{
 it('standalone absent; tenant explicit opt-in only, SSR never chooses fixture or mutates source',()=>{
  let calls=0;const s=scene(),before=JSON.stringify(s);
  expect(renderToStaticMarkup(<TenantConstraintAuditPanel scene={{...s,context:undefined}} selectedFixtureId={null} onSelectFixture={()=>{calls++;}}/>)).toBe('');
  const html=renderToStaticMarkup(<TenantConstraintAuditPanel scene={s} selectedFixtureId="f" onSelectFixture={()=>{calls++;}}/>);
  expect(html).toContain('aria-expanded="false"');expect(html).toContain('テナント配置参考レビュー');expect(html).not.toContain('図面で選択');
  expect(calls).toBe(0);expect(JSON.stringify(s)).toBe(before);
 });
 it('inside distance, explicit floor datum, owner, and zero source values; empty refs are not guarantees',()=>{
  const html=render(scene());
  for(const t of ['下端 0 mm ／ 上端 1000 mm ／ 床基準','区画内','1000 mm（必要離隔ではありません）','最短辺ID：e0、e3','テナント ／ 1000 mm','資料参照（再検証なし）','固定物がないとは限りません','無制限ではありません'])expect(html).toContain(t);
  expect(html).not.toContain('data-role="tenant-audit-conflicts"');
 });
 it('0.1 mm positive intrusion and source-unknown remain distinct even on conflict row',()=>{
  const c=context();c.edges[0].owner='unknown';c.edges[0].evidence=unknown;
  c.commonAreas=[{id:'common',name:'共用',polygon:rect(0,-4,8,4),evidence:unknown}];
  const s=scene({context:c,fixtures:[fixture({y:-.0001})]}),before=JSON.stringify(s),html=render(s);
  for(const t of ['区画外へ越境','賃貸境界外','共用エリアとの平面重複','data-role="tenant-audit-conflicts"','data-role="tenant-audit-unknowns"','境界所有未確認 ／ ID e0','共用エリア出典未確認','重複 100 mm²'])expect(html).toContain(t);
  expect(JSON.stringify(s)).toBe(before);
 });
 it('3D fixed conflict and reference height shortfall are separate from unknown FL and never invent datum',()=>{
  const c=context();c.fixedReferences=[{id:'beam',name:'梁',kind:'beam',owner:'landlord',polygon:rect(1,1,1,1),bottomFlM:.9999,topFlM:2,evidence:source}];
  c.heightLimits=[{id:'h',name:'高さ',polygon:rect(0,0,3,3),maxFlM:.9999,evidence:source}];
  const html=render(scene({context:c}));
  for(const t of ['貸主固定物との立体重複','参考高さ上限超過','重複高 0.1 mm','上限との差 -0.1 mm','参考上限超過'])expect(html).toContain(t);
  const unknownHtml=render(scene({context:c,fixtures:[fixture({placementMode:'surface',supportFixtureId:'missing'})]}));
  expect(unknownHtml).toContain('未確認（床FL 0とはみなしません）');expect(unknownHtml).toContain('上下FL未確認');expect(unknownHtml).not.toContain('data-role="tenant-audit-conflicts"');
 });
 it('bounded pages stable order, preserves missing and conflict counts, filter never changes source',()=>{
  const c=context();c.evidence=unknown;
  const s=scene({context:c,fixtures:Array.from({length:19},(_,i)=>fixture({id:'id'+i,y:i===18?-.0001:1}))});
  const rows=result(s).rows,before=JSON.stringify(rows),p=tenantAuditPage(rows,'all',0);
  expect(p.total).toBe(19);expect(p.pages).toBe(3);expect(p.entries).toHaveLength(8);expect(p.entries[0].row.fixtureId).toBe('id18');
  expect(tenantAuditPage(rows,'review-required',99)).toMatchObject({page:2,pages:3,total:18});
  expect(tenantAuditPage(rows,'geometric-conflict',0).entries).toHaveLength(1);
  expect(tenantAuditPage(rows,'no-geometric-conflict-reference',0)).toMatchObject({page:0,total:0,entries:[]});
  expect(JSON.stringify(rows)).toBe(before);
 });
 it('tiny positive distances do not display as exact zero; untrusted IDs are escaped as text',()=>{
  const r=result(scene({fixtures:[fixture({y:.00001})]})).rows[0];
  const html=renderToStaticMarkup(<TenantConstraintAuditDetail row={{...r,uncertainties:['boundary-owner-unknown:<edge>']}}/>);
  expect(html).toContain('0.1未満 mm');expect(html).toContain('&lt;edge&gt;');expect(html).not.toContain('<edge>');
 });
});
