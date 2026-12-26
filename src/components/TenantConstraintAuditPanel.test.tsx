import {renderToStaticMarkup} from 'react-dom/server';
import {describe,expect,it} from 'vitest';
import type {Fixture,Level,TenantContextV1,TenantEvidenceV1} from '../types';
import {inspectTenantLayoutAgainstLease,type TenantConstraintAuditScene} from '../lib/tenantConstraintAuditV1';
import {TenantConstraintAuditPanel,TenantConstraintAuditDetail,TenantConstraintAuditRow,TenantConstraintAuditFilter,tenantAuditPage,tenantAuditIdentityVisibility} from './TenantConstraintAuditPanel';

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

describe('compact tenant audit row presentation only',()=>{
 it('folds raw IDs only for unambiguous named non-conflict rows across the complete result',()=>{
  const first=result(scene()).rows[0];
  const make=(id:string,name:string,state:typeof first.state='no-geometric-conflict-reference')=>({...first,fixtureId:id,name,state});
  const unique=make('unique-a','一意の什器'),review=make('unique-review','確認対象','review-required'),conflict=make('conflict','干渉対象','geometric-conflict');
  const sameName1=make('name-a','ＡＢＣ　棚'),sameName2=make('name-b','abc  棚');
  const rejectedId1=make('duplicate','名称1'),rejectedId2=make('duplicate','名称2');
  const unnamed=make('unnamed','　 '),missing=make('','IDなし'),blankId=make('  ','空白ID');
  const many=Array.from({length:10},(_,i)=>make('extra'+i,'固有名'+i));
  const rows=[sameName1,unique,review,conflict,rejectedId1,unnamed,missing,blankId,...many,sameName2,rejectedId2];
  const before=JSON.stringify(rows),show=tenantAuditIdentityVisibility(rows);
  expect(show(unique)).toBe(false);expect(show(review)).toBe(false);
  expect(show(conflict)).toBe(true);
  for(const row of [sameName1,sameName2,rejectedId1,rejectedId2,unnamed,missing,blankId])expect(show(row)).toBe(true);
  expect(show(make('not-in-list','新規'))).toBe(true);
  expect(tenantAuditPage(rows,'all',0).entries).toHaveLength(8);
  expect(JSON.stringify(rows)).toBe(before);
 });
 it('keeps exact row name, safety status, dimensions, and accessible original actions when visual ID is folded',()=>{
  const row=result(scene()).rows[0];const before=JSON.stringify(row);let calls=0;
  const props={row,showId:false,duplicate:false,opened:false,selectedFixtureId:row.fixtureId,selectionDisabled:false,onToggleDetail:()=>{calls++;},onSelectFixture:()=>{calls++;}};
  const html=renderToStaticMarkup(<TenantConstraintAuditRow {...props}/>);
  expect(html).not.toContain('class="tap-audit-id"');
  expect(html).toContain('data-fixture-id="f"');
  expect(html).toContain('aria-label="参考什器（ID f）の参考詳細"');
  expect(html).toContain('aria-label="参考什器（ID f）を図面で選択"');
  expect(html).toContain('aria-expanded="false"');
  expect(html).toContain('aria-pressed="true"');
  expect(html).toContain('図上干渉未検出（参考）');
  expect(html).toContain('区画内 ／ 境界 1000 mm ／ 上端FL 1000 mm');
  expect(html).toContain('干渉 0 ／ 未確認・要確認 0');
  expect(html.match(/<button/g)).toHaveLength(2);
  expect(html).toContain('</svg>詳細</button>');
  expect(html).toContain('</svg>選択</button>');
  const expanded=renderToStaticMarkup(<TenantConstraintAuditRow {...props} opened/>);
  expect(expanded).toContain('aria-expanded="true"');
  expect(expanded).toContain('data-role="tenant-audit-fixture-id">f</dd>');
  expect(expanded).toContain('必要離隔ではありません');
  expect(expanded).toContain('下端 0 mm ／ 上端 1000 mm ／ 床基準');
  expect(expanded).toContain('</svg>閉じる</button>');
  expect(calls).toBe(0);expect(JSON.stringify(row)).toBe(before);
 });
 it('keeps duplicate/conflict/missing identity visible and original native selection guard exact',()=>{
  const first=result(scene()).rows[0];let calls=0;
  const props={row:first,showId:false,duplicate:false,opened:false,selectedFixtureId:first.fixtureId,selectionDisabled:false,onToggleDetail:()=>{calls++;},onSelectFixture:()=>{calls++;}};
  const renderRow=(extra:Partial<typeof props>={})=>renderToStaticMarkup(<TenantConstraintAuditRow {...props} {...extra}/>);
  const dup=renderRow({duplicate:true});
  expect(dup).toContain('class="tap-audit-id">ID f</small>');
  expect(dup).toContain('重複IDのため選択保留');
  expect(dup).toMatch(/aria-label="参考什器（ID f）を図面で選択" aria-pressed="false" disabled=""/);
  const conflict=renderRow({row:{...first,state:'geometric-conflict'}});
  expect(conflict).toContain('class="tap-audit-id">ID f</small>');expect(conflict).toContain('図上干渉あり');
  expect(renderRow({row:{...first,fixtureId:''}})).toMatch(/class="tap-audit-id">ID \s*<\/small>/);
  expect(renderRow({row:{...first,footprint:null}})).toMatch(/aria-label="参考什器（ID f）を図面で選択" aria-pressed="true" disabled=""/);
  expect(renderRow({selectionDisabled:true})).toMatch(/aria-label="参考什器（ID f）を図面で選択" aria-pressed="true" disabled=""/);
  expect(calls).toBe(0);
 });
});

describe('compact reference filter caption and live pagination range',()=>{
 it('keeps the exact filter name, options and current range separate in the DOM',()=>{
  let calls=0;
  const html=renderToStaticMarkup(<TenantConstraintAuditFilter filter="review-required" view={{page:1,total:13}} onFilterChange={()=>{calls++;}}/>);
  const label=html.match(/<label for="([^"]+)">絞り込み<\/label>/);
  const select=html.match(/<select id="([^"]+)" aria-label="絞り込み">/);
  expect(label?.[1]).toBeTruthy();expect(select?.[1]).toBe(label?.[1]);
  expect(html).toContain('<span class="tap-audit-range" aria-live="polite">9–13／13 件</span>');
  for(const [value,text] of [['all','すべて（図上干渉を優先）'],['geometric-conflict','図上干渉あり'],['review-required','要確認'],['no-geometric-conflict-reference','図上干渉未検出（参考）']]){
   expect(html).toContain('<option value="'+value+'"'+(value==='review-required'?' selected=""':'')+'>'+text+'</option>');
  }
  expect(calls).toBe(0);
 });
 it('preserves initial, last and empty ranges with no extra interactive controls',()=>{
  const range=(page:number,total:number)=>renderToStaticMarkup(<TenantConstraintAuditFilter filter="all" view={{page,total}} onFilterChange={()=>{}}/>);
  expect(range(0,13)).toContain('1–8／13 件');
  expect(range(1,13)).toContain('9–13／13 件');
  expect(range(0,0)).toContain('0–0／0 件');
  expect(range(0,13).match(/<select /g)).toHaveLength(1);
  expect(range(0,13)).not.toContain('<button');
 });
});
