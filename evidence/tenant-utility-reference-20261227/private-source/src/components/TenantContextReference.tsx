import {useRef,useState,type ReactNode} from 'react';
import type {Level, Point, TenantBoundaryRoleV1, TenantContextV1, TenantEvidenceV1, TenantReferenceOwnerV1, UtilityKind} from '../types';
import type {TenantConstraintAuditScene} from '../lib/tenantConstraintAuditV1';
import {TenantLeaseReferenceDownload} from './TenantLeaseReferenceDownload';

export interface TenantContextDisplay {
 context:TenantContextV1;
 selectedEdgeId:string|null;
}
const ROLE_LABEL:Record<TenantBoundaryRoleV1,string>={'mall-front':'共用通路側の正面参考',service:'サービス側', 'party-wall':'隣接区画境界',exterior:'外部側',unknown:'役割未確認'};
const OWNER_LABEL:Record<TenantReferenceOwnerV1,string>={landlord:'貸主',tenant:'テナント',shared:'共用',unknown:'所有者未確認'};
const UTILITY_LABEL:Record<UtilityKind,string>={power:'電気',water:'給水',drain:'排水',gas:'ガス',exhaust:'排気',refrigerant:'冷媒',data:'通信'};
const FIXED_LABEL:Record<TenantContextV1['fixedReferences'][number]['kind'],string>={column:'柱',shaft:'シャフト',beam:'梁',ceiling:'天井',partition:'間仕切り',other:'その他'};
const roleColor:Record<TenantBoundaryRoleV1,string>={'mall-front':'#087ea0',service:'#7656ab','party-wall':'#9a6a20',exterior:'#257b60',unknown:'#68776f'};
const roleDash:Record<TenantBoundaryRoleV1,string>={'mall-front':'9 3 2 3',service:'6 3','party-wall':'3 3',exterior:'8 4',unknown:'2 4'};
const mm=(m:number)=>String(Math.round(m*10000)/10);
const xy=(p:Point)=>`X ${mm(p.x)} / Y ${mm(p.y)} mm`;
const pointList=(p:readonly Point[])=>p.map(x=>`${x.x},${x.y}`).join(' ');
function evidenceLabel(e:TenantEvidenceV1){
 return e.state==='unknown'?'出典・確認状況未確認':`参考資料：${e.label}${e.documentRef?' ／ '+e.documentRef:''}${e.recordedOn?' ／ '+e.recordedOn:''}（出典再検証なし）`;
}
function polygonCoordinates(points:readonly Point[]){
 return points.map((p,i)=><li key={i}>{i+1}. {xy(p)}</li>);
}
function edgeEndpoints(context:TenantContextV1,startId:string,endId:string){
 const a=context.vertices.find(v=>v.id===startId),b=context.vertices.find(v=>v.id===endId);
 return a&&b?{a,b}:null;
}
/** Reference geometry only: no authored fixture/wall/obstacle, pointer hit,
 * fit extent, camera, selection, quantity, constraint or export admission.
 * All boundaries are explicitly dashed to distinguish them from real walls. */
export function TenantContextOverlay({display,activeLevelId,scale}:{display:TenantContextDisplay;activeLevelId:string;scale:number}){
 const {context,selectedEdgeId}=display;
 if(activeLevelId!==context.levelId)return null;
 const marker=4/scale;
 return <g data-role="tenant-context-reference-overlay" data-context-id={context.id} data-reference-level={context.levelId} pointerEvents="none" aria-hidden="true">
  {context.commonAreas.map(a=><polygon key={a.id} data-role="tenant-common-reference" data-reference-id={a.id} points={pointList(a.polygon)} fill="#a6b9b5" fillOpacity={0.06} stroke="#718984" strokeWidth={1.5} strokeDasharray="6 4" vectorEffect="non-scaling-stroke"/>)}
  {context.heightLimits.map(a=><polygon key={a.id} data-role="tenant-height-limit-reference" data-reference-id={a.id} data-height-status={a.maxFlM===null?'unknown':'reference'} points={pointList(a.polygon)} fill="none" stroke="#8f66aa" strokeWidth={1.25} strokeDasharray="3 4" vectorEffect="non-scaling-stroke"/>)}
  <polygon data-role="tenant-lease-reference-perimeter" points={pointList(context.vertices)} fill="none" stroke="#68776f" strokeWidth={1.25} strokeDasharray="2 4" vectorEffect="non-scaling-stroke"/>
  {context.edges.map(e=>{
   const p=edgeEndpoints(context,e.startVertexId,e.endVertexId);if(!p)return null;
   const selected=e.id===selectedEdgeId;
   return <line key={e.id} data-role="tenant-edge-reference" data-edge-id={e.id} data-boundary-role={e.role} data-owner={e.owner} data-primary-front={e.id===context.primaryFrontEdgeId||undefined} data-selected-reference={selected||undefined}
    x1={p.a.x} y1={p.a.y} x2={p.b.x} y2={p.b.y} stroke={roleColor[e.role]} strokeWidth={selected?3:1.9} strokeDasharray={roleDash[e.role]} vectorEffect="non-scaling-stroke"/>;
  })}
  {context.fixedReferences.map(a=><polygon key={a.id} data-role="tenant-landlord-fixed-reference" data-reference-id={a.id} data-owner="landlord" data-fixed-kind={a.kind} points={pointList(a.polygon)} fill="none" stroke="#ae7620" strokeWidth={1.7} strokeDasharray="4 3" vectorEffect="non-scaling-stroke"/>)}
  {context.utilityHandoffs.map(u=>u.location?<g key={u.id} data-role="tenant-utility-location-reference" data-reference-id={u.id} data-utility-kind={u.kind} data-capacity-status={u.capacity===null?'unknown':'reference'}>
    <circle cx={u.location.x} cy={u.location.y} r={marker} fill="none" stroke="#087d81" strokeWidth={1.6} vectorEffect="non-scaling-stroke"/>
    <path d={`M ${u.location.x-marker} ${u.location.y} H ${u.location.x+marker} M ${u.location.x} ${u.location.y-marker} V ${u.location.y+marker}`} fill="none" stroke="#087d81" strokeWidth={1.2} vectorEffect="non-scaling-stroke"/>
   </g>:null)}
 </g>;
}

function TenantFixedReferenceDisclosure({context,authoring}:{context:TenantContextV1;authoring?:ReactNode}){
 const [open,setOpen]=useState(false);
 return <details className="tenant-context-detail" data-role="tenant-fixed-reference-disclosure" onToggle={e=>setOpen(e.currentTarget.open)}><summary style={authoring?{minHeight:44}:undefined}>貸主固定参照（{context.fixedReferences.length}）</summary>
  {open&&authoring}
    {!context.fixedReferences.length?<p>貸主固定情報未確認（障害物がないとは限りません）</p>:context.fixedReferences.map(a=><article key={a.id} className="tenant-context-card"><strong>{a.name} ／ {FIXED_LABEL[a.kind]}</strong><p>ID：{a.id} ／ 所有：貸主</p><p>{a.bottomFlM===null||a.topFlM===null?'上下FL未確認':`下端FL ${mm(a.bottomFlM)} mm ／ 上端FL ${mm(a.topFlM)} mm`}</p><p>{evidenceLabel(a.evidence)}</p><details><summary>元座標</summary><ol>{polygonCoordinates(a.polygon)}</ol></details></article>)}
   </details>;
}

function TenantUtilityReferenceDisclosure({context,authoring}:{context:TenantContextV1;authoring?:ReactNode}){
 const [open,setOpen]=useState(false);
 return <details className="tenant-context-detail" data-role="tenant-utility-reference-disclosure" onToggle={e=>setOpen(e.currentTarget.open)}><summary style={authoring?{minHeight:44}:undefined}>設備引渡し参考（{context.utilityHandoffs.length}）</summary>
  {open&&authoring}
    {!context.utilityHandoffs.length?<p>設備引渡し情報未確認（接続可能性・容量は不明）</p>:context.utilityHandoffs.map(a=><article key={a.id} className="tenant-context-card" data-role="tenant-utility-detail" data-utility-id={a.id}>
     <strong>{a.name} ／ {UTILITY_LABEL[a.kind]}</strong><p>ID：{a.id}</p>
     <p>{a.location===null?'位置未確認（図示なし）':`参考位置：${xy(a.location)} ／ FL ${mm(a.location.flM)} mm`}</p>
     <p>{a.capacity===null?'容量未確認（0・無制限ではない）':`参考容量：${a.capacity.value} ${a.capacity.unit}（接続・実容量未認証）`}</p>
     <p>{evidenceLabel(a.evidence)}</p>
    </article>)}
   </details>;
}

export function TenantContextPanel({context,levels,activeLevelId,visible,selectedEdgeId,onToggle,onSelectEdge,referenceScene,fixedReferenceAuthoring,utilityReferenceAuthoring}:{context:TenantContextV1;levels:readonly Level[];activeLevelId:string;visible:boolean;selectedEdgeId:string|null;onToggle:()=>void;onSelectEdge:(id:string)=>void;referenceScene?:Pick<TenantConstraintAuditScene,'fixtures'|'walls'|'ceilings'|'openings'>;fixedReferenceAuthoring?:ReactNode;utilityReferenceAuthoring?:ReactNode}){
 const toggleRef=useRef<HTMLButtonElement>(null);
 const active=context.levelId===activeLevelId,level=levels.find(l=>l.id===context.levelId);
 const selected=context.edges.find(e=>e.id===selectedEdgeId);
 const endpoints=selected?edgeEndpoints(context,selected.startVertexId,selected.endVertexId):null;
 return <section className="tenant-context-panel" data-role="tenant-context-panel" data-tenant-mode={context.mode} aria-label="施設内テナント参照"
   onKeyDown={event=>{if(event.key==='Escape'&&visible){event.preventDefault();toggleRef.current?.focus({preventScroll:true});onToggle();}event.stopPropagation();}}>
  <button ref={toggleRef} type="button" aria-label="施設内テナント参照を表示" aria-pressed={visible} className="tenant-context-toggle" onClick={onToggle}>施設内テナント参照 ／ {visible?'表示中':'OFF'}</button>
  {visible&&<>
   <p role="status" className="tenant-context-status">施設内テナントモード（参考・未認証）{!active?' ／ 別階のため図示なし':''}</p>
   <p data-role="tenant-context-identity"><strong>{context.facilityName} ／ {context.unitName}</strong><br/>
    {level?level.name:'階未確認'} ／ {context.evidence.state==='unknown'?'出典・確認状況未確認':'参考資料（出典再検証なし）'}{!level?' ／ 基準高未確認':''}{!context.primaryFrontEdgeId?' ／ 正面辺未特定':''}
   </p>
   {referenceScene&&<TenantLeaseReferenceDownload scene={{...referenceScene,context,levels,activeLevelId}}/>}
   <p>破線＝契約・施設参照、実設計の壁・柱・什器ではありません。図面全体表示のfit対象外です。配置・施工・施設規約・法令の適合判定ではありません。実測原点未確認。</p>
   <details key={context.id+'-reference-metadata'} className="tenant-context-detail" data-role="tenant-context-metadata-disclosure">
    <summary style={{minHeight:44}}>参照ID・座標・FL・資料の詳細</summary>
    <dl className="tenant-context-summary">
     <dt>参照ID</dt><dd>{context.id}</dd>
     <dt>元の階 / FL</dt><dd>{level?level.name+' ／ '+level.id:context.levelId+'（階未確認）'}<br/>{level?`階基準高 ${mm(level.elevation)} mm、各FL値はこの階基準`:'基準高未確認'}</dd>
     <dt>座標 / 正面指定</dt><dd>図面XY（mをmm表示）、原点は図面(0,0)・実測原点未確認。元座標を変更しません。<br/>{context.primaryFrontEdgeId?'指定正面辺ID：'+context.primaryFrontEdgeId:'正面辺未特定'}</dd>
     <dt>出典</dt><dd>{evidenceLabel(context.evidence)}</dd>
    </dl>
   </details>
   <details className="tenant-context-detail"><summary>賃貸境界の元座標（{context.vertices.length}点）</summary>
    <ol>{context.vertices.map(v=><li key={v.id}>{v.id}：{xy(v)}</li>)}</ol>
   </details>
   <strong>明示された境界辺（{context.edges.length}）</strong>
   <ul className="tenant-context-edge-list" aria-label="テナント境界辺一覧">
    {context.edges.map(e=>{
     const p=edgeEndpoints(context,e.startVertexId,e.endVertexId);
     const length=p?mm(Math.hypot(p.a.x-p.b.x,p.a.y-p.b.y))+' mm':'辺長未確認';
     return <li key={e.id}><button type="button" className="tenant-context-edge-button" aria-pressed={selectedEdgeId===e.id}
      aria-label={`境界辺 ${e.id}、${ROLE_LABEL[e.role]}、${OWNER_LABEL[e.owner]}、図上辺長 ${length}${e.id===context.primaryFrontEdgeId?'、指定正面辺':''}`}
      onClick={()=>onSelectEdge(e.id)}>
      <strong>{ROLE_LABEL[e.role]}{e.id===context.primaryFrontEdgeId?' ・指定正面':''}</strong><br/>
      <small>{e.id} ／ {OWNER_LABEL[e.owner]} ／ {length}</small>
     </button></li>;
    })}
   </ul>
   {selected&&<section className="tenant-context-card" data-role="tenant-context-edge-detail" aria-label="選択した境界辺の参照詳細">
    <strong>辺ID：{selected.id}</strong><p>役割：{ROLE_LABEL[selected.role]} ／ 所有：{OWNER_LABEL[selected.owner]}</p>
    {endpoints&&<p>始点 {endpoints.a.id}：{xy(endpoints.a)}<br/>終点 {endpoints.b.id}：{xy(endpoints.b)}</p>}
    <p>{evidenceLabel(selected.evidence)}</p>
   </section>}
   <details className="tenant-context-detail"><summary>共用エリア参照（{context.commonAreas.length}）</summary>
    {!context.commonAreas.length?<p>位置・形状未確認</p>:context.commonAreas.map(a=><article key={a.id} className="tenant-context-card"><strong>{a.name}</strong><p>ID：{a.id} ／ 共用参照</p><p>{evidenceLabel(a.evidence)}</p><details><summary>元座標</summary><ol>{polygonCoordinates(a.polygon)}</ol></details></article>)}
   </details>
   <TenantFixedReferenceDisclosure context={context} authoring={fixedReferenceAuthoring}/>
   <details className="tenant-context-detail"><summary>高さ制約の参考（{context.heightLimits.length}）</summary>
    {!context.heightLimits.length?<p>高さ制約未確認（無制限ではありません）</p>:context.heightLimits.map(a=><article key={a.id} className="tenant-context-card"><strong>{a.name}</strong><p>ID：{a.id} ／ {a.maxFlM===null?'上限FL未確認（無制限ではない）':`参考上限FL ${mm(a.maxFlM)} mm`}</p><p>{evidenceLabel(a.evidence)}</p><details><summary>元座標</summary><ol>{polygonCoordinates(a.polygon)}</ol></details></article>)}
   </details>
   <TenantUtilityReferenceDisclosure context={context} authoring={utilityReferenceAuthoring}/>
  </>}
 </section>;
}
