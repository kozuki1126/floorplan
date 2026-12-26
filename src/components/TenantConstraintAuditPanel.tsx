import {useId,useMemo,useState} from 'react';
import {ChevronDown,ChevronUp,Crosshair} from 'lucide-react';
import {inspectTenantLayoutAgainstLease,type TenantConstraintAuditScene,type TenantConstraintRow} from '../lib/tenantConstraintAuditV1';
import './TenantConstraintAuditPanel.css';

const labels={ 'geometric-conflict':'図上干渉あり','review-required':'要確認','no-geometric-conflict-reference':'図上干渉未検出（参考）'} as const;
const owners={landlord:'貸主',tenant:'テナント',shared:'共用',unknown:'所有未確認'} as const;
const roles={'mall-front':'共用通路側正面',service:'サービス側','party-wall':'隣接区画境界',exterior:'外部側',unknown:'役割未確認'} as const;
const leaseText={inside:'区画内',touching:'境界に接触',crossing:'区画外へ越境',outside:'区画外'} as const;
const pairText={separated:'離隔',touching:'接触',overlap:'重複'} as const;
const verticalText={overlap:'高さ範囲重複',touching:'高さ接触',separated:'高さ離隔',unknown:'上下FL未確認','not-applicable':'平面離隔のため対象外'} as const;
const heightText={exceeds:'参考上限超過',touching:'参考上限一致','within-reference':'参考上限内',unknown:'高さ未確認','not-applicable':'平面離隔のため対象外'} as const;
const flText={floor:'床基準',surface:'支持参照基準',wall:'壁参照基準',ceiling:'天井参照基準'} as const;
const conflictText={'lease-outside':'賃貸境界外','common-area-overlap':'共用エリアとの平面重複','fixed-volume-overlap':'貸主固定物との立体重複','height-limit-exceeded':'参考高さ上限超過','storey-height-exceeded':'階高さ超過'} as const;
const uncertaintyText:Record<string,string>={
 'duplicate-fixture-id':'什器ID重複','invalid-authored-footprint':'配置寸法未確認','lease-evidence-unknown':'賃貸境界の出典未確認','boundary-owner-unknown':'境界所有未確認','boundary-role-unknown':'境界役割未確認','boundary-evidence-unknown':'境界出典未確認','ownership-boundary-contact':'貸主・共用境界との接触','fixture-fl-unknown':'什器の上下FL未確認','lease-area-unresolved':'越境面積未確定','common-evidence-unknown':'共用エリア出典未確認','common-area-unresolved':'共用重複面積未確定','fixed-fl-unknown':'固定物との上下FL未確認','fixed-evidence-unknown':'固定物出典未確認','fixed-area-unresolved':'固定物重複面積未確定','height-fl-unknown':'高さ上限またはFL未確認','height-boundary-contact':'高さ制約境界で上限超過','height-evidence-unknown':'高さ制約出典未確認','height-area-unresolved':'高さ制約重複面積未確定',
};
function uncertaintyLabel(value:string){const i=value.indexOf(':');const k=i<0?value:value.slice(0,i);return (uncertaintyText[k]??'参照確認要')+(i<0?'':' ／ ID '+value.slice(i+1));}
const number=(value:number|null,unit='mm')=>value===null||!Number.isFinite(value)?'未確認':Math.abs(value)>0&&Math.abs(value)<.1-1e-6?(value<0?'−':'')+'0.1未満 '+unit:`${(Object.is(value,-0)?0:value).toLocaleString('ja-JP',{maximumFractionDigits:1,useGrouping:false})} ${unit}`;
const source=(s:'unknown'|'reference')=>s==='unknown'?'出典未確認':'資料参照（再検証なし）';
const PAGE=8;
type Filter='all'|TenantConstraintRow['state'];
export function tenantAuditPage(rows:readonly TenantConstraintRow[],filter:Filter,requestedPage:number){
 const rank={'geometric-conflict':0,'review-required':1,'no-geometric-conflict-reference':2};
 const sorted=rows.map((row,index)=>({row,index})).filter(({row})=>filter==='all'||row.state===filter).sort((a,b)=>rank[a.row.state]-rank[b.row.state]||a.index-b.index);
 const pages=Math.max(1,Math.ceil(sorted.length/PAGE)),page=Math.min(pages-1,Math.max(0,Number.isFinite(requestedPage)?Math.floor(requestedPage):0));
 return {page,pages,total:sorted.length,entries:sorted.slice(page*PAGE,(page+1)*PAGE)};
}
/** Presentation only: preserve explicit IDs for ambiguous/conflict rows.
 * Count across all audit rows, not the current filter/page. */
function normalizedAuditDisplayName(name:string){
 return name.normalize('NFKC').trim().replace(/\s+/gu,' ').toLowerCase();
}
export function tenantAuditIdentityVisibility(rows:readonly TenantConstraintRow[]){
 const names=new Map<string,number>(),ids=new Map<string,number>();
 for(const row of rows){
  const name=normalizedAuditDisplayName(row.name);
  names.set(name,(names.get(name)??0)+1);
  ids.set(row.fixtureId,(ids.get(row.fixtureId)??0)+1);
 }
 return (row:TenantConstraintRow)=>{
  const name=normalizedAuditDisplayName(row.name);
  return row.state==='geometric-conflict'||!name||!row.fixtureId.trim()||names.get(name)!==1||ids.get(row.fixtureId)!==1;
 };
}
/** Compact caption: range is a separate live region, not part of the filter's accessible name. */
export function TenantConstraintAuditFilter({filter,view,onFilterChange}:{filter:Filter;view:Pick<ReturnType<typeof tenantAuditPage>,'page'|'total'>;onFilterChange:(filter:Filter)=>void}){
 const filterId=useId();
 return <div className="tap-audit-filter">
  <label htmlFor={filterId}>絞り込み</label>
  <span className="tap-audit-range" aria-live="polite">{view.total?view.page*PAGE+1:0}–{Math.min(view.total,(view.page+1)*PAGE)}／{view.total} 件</span>
  <select id={filterId} aria-label="絞り込み" value={filter} onChange={e=>onFilterChange(e.target.value as Filter)}><option value="all">すべて（図上干渉を優先）</option>{Object.entries(labels).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select>
 </div>;
}
function empty(text:string){return <p className="tap-audit-muted">{text}</p>;}
/** Only calculated references; never writes geometry or implies clearance/approval. */
export function TenantConstraintAuditDetail({row}:{row:TenantConstraintRow}){
 const f=row.fl,lease=row.lease;
 return <div className="tap-audit-detail" data-role="tenant-audit-detail">
  <dl><dt>什器ID</dt><dd data-role="tenant-audit-fixture-id">{row.fixtureId||'未確認'}</dd><dt>什器の上下FL（現在階基準）</dt><dd>{f?`下端 ${number(f.bottomMm)} ／ 上端 ${number(f.topMm)} ／ ${flText[f.reference]}`:'未確認（床FL 0とはみなしません）'}</dd>
  <dt>賃貸境界との位置</dt><dd>{lease?leaseText[lease.relation]:'未確認'}</dd>
  {lease&&<><dt>境界最短距離</dt><dd>{number(lease.minBoundaryDistanceMm)}（必要離隔ではありません）<br/>最短辺ID：{lease.nearestEdgeIds.join('、')}</dd><dt>区画外面積（参考算出）</dt><dd>{number(lease.outsideAreaMm2,'mm²')} ／ {source(lease.source)}</dd></>}
  </dl>
  {row.conflicts.length>0&&<div className="tap-audit-conflicts" data-role="tenant-audit-conflicts"><strong>図上干渉（{row.conflicts.length}）</strong><ul>{row.conflicts.map((c,i)=><li key={i}>{conflictText[c.kind]} ／ ID {c.referenceId}</li>)}</ul></div>}
  {row.uncertainties.length>0&&<div className="tap-audit-unknowns" data-role="tenant-audit-unknowns"><strong>未確認・要確認（{row.uncertainties.length}）</strong><ul>{row.uncertainties.map((u,i)=><li key={i}>{uncertaintyLabel(u)}</li>)}</ul></div>}
  <details><summary>境界辺ごとの距離・所有（{lease?.edges.length??0}）</summary>
   {lease?lease.edges.map((e,i)=><article key={i}><strong>ID {e.edgeId} ／ {roles[e.role]}</strong><p>{owners[e.owner]} ／ {number(e.distanceMm)}{e.contact?'・接触':''} ／ {source(e.source)}</p></article>):empty('境界位置未確認')}</details>
  <details><summary>共用エリア参照（{row.common.length}）</summary>
   {row.common.length?row.common.map((a,i)=><article key={i}><strong>ID {a.referenceId} ／ {pairText[a.relation]}</strong><p>距離 {number(a.distanceMm)} ／ 重複 {number(a.overlapMm2,'mm²')} ／ {source(a.source)}</p></article>):empty('比較用の参照なし（安全・空きの保証ではありません）')}</details>
  <details><summary>貸主固定物参照（{row.fixed.length}）</summary>
   {row.fixed.length?row.fixed.map((a,i)=><article key={i}><strong>ID {a.referenceId} ／ {pairText[a.relation]} ／ {owners[a.owner]}</strong><p>距離 {number(a.distanceMm)} ／ 重複 {number(a.overlapMm2,'mm²')}<br/>固定物 下端FL {number(a.bottomFlMm)} ／ 上端FL {number(a.topFlMm)}<br/>{verticalText[a.vertical]} ／ 重複高 {number(a.overlapFlMm)} ／ {source(a.source)}</p></article>):empty('固定物参照なし（固定物がないとは限りません）')}</details>
  <details><summary>高さ制約参照（{row.heights.length}）</summary>
   {row.heights.length?row.heights.map((a,i)=><article key={i}><strong>ID {a.referenceId} ／ {pairText[a.relation]}</strong><p>上限FL {number(a.maxFlMm)} ／ 什器上端FL {number(a.topFlMm)}<br/>上限との差 {number(a.remainingMm)}（負＝超過）<br/>{heightText[a.status]} ／ {source(a.source)}</p></article>):empty('高さ制約参照なし（無制限ではありません）')}</details>
 </div>;
}
type TenantConstraintAuditRowProps={row:TenantConstraintRow;showId:boolean;duplicate:boolean;opened:boolean;selectedFixtureId:string|null;selectionDisabled:boolean;onToggleDetail:()=>void;onSelectFixture:(id:string)=>void};
/** Presentational row; parent remains sole owner of source scope/filter/page/detail. */
export function TenantConstraintAuditRow({row,showId,duplicate,opened,selectedFixtureId,selectionDisabled,onToggleDetail,onSelectFixture}:TenantConstraintAuditRowProps){
 return <li data-fixture-id={row.fixtureId} data-audit-state={row.state}>
  <strong>{row.name||'名称未設定'}</strong>{(showId||duplicate||row.state==='geometric-conflict'||!row.name.trim()||!row.fixtureId.trim())&&<small className="tap-audit-id">ID {row.fixtureId}</small>}
  <p className="tap-audit-badge" data-state={row.state}>{labels[row.state]}</p>
  <p className="tap-audit-readout">{row.lease?leaseText[row.lease.relation]+' ／ 境界 '+number(row.lease.minBoundaryDistanceMm):'境界未確認'} ／ {row.fl?'上端FL '+number(row.fl.topMm):'上下FL未確認'}</p>
  <small>干渉 {row.conflicts.length} ／ 未確認・要確認 {row.uncertainties.length}</small>
  <div className="tap-audit-actions">
   <button type="button" aria-expanded={!!opened} aria-label={`${row.name}（ID ${row.fixtureId}）の参考詳細`} onClick={onToggleDetail}>{opened?<ChevronUp size={13} aria-hidden="true"/>:<ChevronDown size={13} aria-hidden="true"/>}{opened?'閉じる':'詳細'}</button>
   <button type="button" aria-label={`${row.name}（ID ${row.fixtureId}）を図面で選択`} aria-pressed={!duplicate&&selectedFixtureId===row.fixtureId} disabled={selectionDisabled||duplicate||!row.fixtureId||!row.footprint} onClick={()=>{if(!selectionDisabled&&!duplicate&&row.fixtureId&&row.footprint)onSelectFixture(row.fixtureId);}}><Crosshair size={13} aria-hidden="true"/>選択</button>
  </div>
  {duplicate&&<p>重複IDのため選択保留</p>}
  {opened&&<TenantConstraintAuditDetail row={row}/>}
 </li>;
}
export function TenantConstraintAuditPanel({scene,selectedFixtureId,onSelectFixture,selectionDisabled=false}:{scene:TenantConstraintAuditScene;selectedFixtureId:string|null;onSelectFixture:(id:string)=>void;selectionDisabled?:boolean}){
 const {context,activeLevelId,levels,fixtures,walls,ceilings,openings}=scene;
 const [visible,setVisible]=useState(false),[filter,setFilter]=useState<Filter>('all'),[requestedPage,setPage]=useState(0);
 const [detail,setDetail]=useState<{id:string;index:number;context:object;level:string}|null>(null);
 const audit=useMemo(()=>visible?inspectTenantLayoutAgainstLease({context,activeLevelId,levels,fixtures,walls,ceilings,openings}):null,[visible,context,activeLevelId,levels,fixtures,walls,ceilings,openings]);
 if(context===undefined)return null;
 const rows=audit?.rows??[],counts=rows.reduce((acc,r)=>({...acc,[r.state]:acc[r.state]+1}),{'geometric-conflict':0,'review-required':0,'no-geometric-conflict-reference':0});
 const view=tenantAuditPage(rows,filter,requestedPage);
 const showFixtureId=tenantAuditIdentityVisibility(rows);
 return <section className="tap-audit" data-role="tenant-constraint-audit" aria-label="施設内テナント・配置参考レビュー" onKeyDown={event=>{event.stopPropagation();}}>
  <button type="button" className="tap-audit-toggle" aria-expanded={visible} onClick={()=>{setVisible(v=>!v);setDetail(null);setPage(0);setFilter('all');}}>テナント配置参考レビュー ／ {visible?'表示中':'開く'}</button>
  {visible&&audit&&<>
   <p className="tap-audit-notice">参考・法令／貸主承認なし。図上の什器外形と上下FLの比較のみ。必要離隔・避難・設備・施工・安全性は判定しません。</p>
   {audit.state==='not-applicable'?<p role="status">現在階はテナント参照の対象外です。</p>:audit.state==='hold'?<p role="status" data-audit-state="hold">計算保留：{{'invalid-context':'参照データ不正','invalid-level':'階参照不正','complexity-limit':'計算上限超過'}[audit.reason]}。未検査であり、干渉なしとはみなしません。</p>:<>
    <p role="status">現在階 {rows.length}什器 ／ 図上干渉あり {counts['geometric-conflict']} ／ 要確認 {counts['review-required']} ／ 図上干渉未検出（参考） {counts['no-geometric-conflict-reference']}</p>
    <p className="tap-audit-muted">別階除外 {audit.excludedOtherLevelIds.length} ／ 撤去対象除外 {audit.excludedDemolishIds.length}。干渉行にも未確認事項が併存します。</p>
    <TenantConstraintAuditFilter filter={filter} view={view} onFilterChange={value=>{setFilter(value);setPage(0);setDetail(null);}}/>
    <ul className="tap-audit-list" aria-label="什器別参考レビュー">{view.entries.map(({row,index})=>{
     const duplicate=rows.filter(r=>r.fixtureId===row.fixtureId).length!==1;
     const opened=detail?.id===row.fixtureId&&detail.index===index&&detail.context===context&&detail.level===activeLevelId;
     return <TenantConstraintAuditRow key={index} row={row} showId={showFixtureId(row)} duplicate={duplicate} opened={!!opened}
      selectedFixtureId={selectedFixtureId} selectionDisabled={selectionDisabled}
      onToggleDetail={()=>setDetail(opened?null:{id:row.fixtureId,index,context,level:activeLevelId})} onSelectFixture={onSelectFixture}/>;
    })}</ul>
    {!view.total&&empty(rows.length?'該当する行なし':'現在階に検査対象什器なし（設備・制約未確認）')}
    {view.pages>1&&<nav className="tap-audit-pages" aria-label="参考レビューのページ"><button type="button" disabled={view.page===0} onClick={()=>{setPage(view.page-1);setDetail(null);}}>前へ</button><span>{view.page+1} / {view.pages}</span><button type="button" disabled={view.page>=view.pages-1} onClick={()=>{setPage(view.page+1);setDetail(null);}}>次へ</button></nav>}
   </>}
  </>}
 </section>;
}
