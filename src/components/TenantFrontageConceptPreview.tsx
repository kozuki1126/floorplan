import {useEffect,useMemo,useRef,useState} from 'react';
import type {Level,TenantContextV1} from '../types';
import {inspectTenantFrontageLayoutsV1} from '../lib/tenantFrontageLayoutsV1';
import {deriveTenantFrontageGeometry,type TenantFrontageGeometryMaster,type TenantFrontageConceptComponent} from '../lib/tenantFrontageGeometry';
import {projectTenantFrontageConcept,type TenantFrontageProjectionView,type TenantFrontageProjectionResult} from '../lib/tenantFrontageProjection';
import './TenantFrontageConceptPreview.css';

const style:Record<TenantFrontageConceptComponent['role'],{title:string;fill:string;stroke:string}>={
 'panel-opaque':{title:'不透明パネル',fill:'#596879',stroke:'#aebfce'},
 'panel-glass-schematic':{title:'ガラス（色のみ参考）',fill:'#285f75',stroke:'#91ddeb'},
 'entrance-negative':{title:'入口・負領域（面なし）',fill:'none',stroke:'#8ce4c1'},
 'sign-overlay':{title:'サイン（内容なし）',fill:'#a46d31',stroke:'#ffdc9d'},
 'shutter-closed-overlay':{title:'閉シャッター（開閉未認証）',fill:'#82738e',stroke:'#e0c9ef'},
};
const mm=(n:number)=>{const r=Math.round(n*10)/10;return (Math.abs(n-r)>1e-7?'約 ':'')+String(r);};
const pointString=(p:readonly (readonly [number,number])[])=>p.map(x=>x.join(',')).join(' ');
const geometryReason:Record<string,string>={'invalid-selection':'明示した1–2辺を選択してください','invalid-context':'施設参照を確認してください','invalid-collection':'保存正面案の検証条件外','selected-layout-hold':'選択辺の参照条件未成立','budget-limit':'概念表示の形状上限を超過','precision-hold':'0.1 mm座標精度の検証条件外','canonical-mismatch':'正面正本の一致を確認できません'};
const projectionReason:Record<string,string>={'empty-reference':'図示可能な既知構成がありません','combined-common-side-unresolved':'選択した全辺から見える共用側法線基準の視点を確定できません','projected-edge-overlap':'異なる辺が投影で重なり、CPU投影の前後関係を確認できません','projection-precision-hold':'投影の収まりを確認できません'};

/** Presentational CPU perspective projection. No Canvas/WebGL, no physical
 * shadow/occlusion/optical glass, no infrastructure/fixtures. */
export function TenantFrontageConceptDrawing({projection}:{projection:Extract<TenantFrontageProjectionResult,{ok:true}>}){
 return <svg className="tenant-concept-svg" data-role="tenant-frontage-concept-projection" data-view={projection.view} data-renderer="cpu-svg-perspective-only" role="img" aria-label="正面概念3D投影。共用側法線基準、実通路カメラではありません。" viewBox={`0 0 ${projection.widthPx} ${projection.heightPx}`}>
  <title>テナント正面概念3D投影（CPU・未認証）</title>
  <desc>原寸のゼロ厚さ面を透視投影した参考図。入口は負領域。シャッターは閉参考。ガラスの透明性、壁、施工、通路、運転を表しません。</desc>
  <rect x="0" y="0" width={projection.widthPx} height={projection.heightPx} fill="#111b25"/>
  {projection.edges.map(edge=><g key={edge.edgeId} data-role="tenant-concept-edge" data-edge-id={edge.edgeId}>
   <polygon points={pointString(edge.framePoints)} fill="none" stroke="#71879b" strokeWidth="1" strokeDasharray="5 4" data-role="tenant-concept-authored-extent"/>
   {edge.elements.map(({component:c,points})=>{
    const s=style[c.role];
    return <g key={c.id} data-role="tenant-concept-element" data-edge-id={edge.edgeId} data-element-id={c.id} data-kind={c.role} data-mesh={c.mesh?'plane':'none'} data-thickness-mm="0" data-start-station-mm={c.rect.startStationMm} data-end-station-mm={c.rect.endStationMm} data-bottom-fl-mm={c.rect.bottomFlMm} data-top-fl-mm={c.rect.topFlMm}>
      <title>{`${s.title} ／ ${c.id} ／ W ${mm(c.widthMm)} × H ${mm(c.heightMm)} mm`}</title>
      <polygon data-role={c.mesh?'tenant-concept-surface':'tenant-concept-negative-outline'} points={pointString(points)} fill={s.fill} stroke={s.stroke} strokeWidth="1.4" strokeDasharray={c.mesh?undefined:'5 4'} vectorEffect="non-scaling-stroke"/>
    </g>;
   })}
   <polyline points={pointString(edge.bottomLine)} fill="none" stroke="#dbe6f0" strokeWidth="1.3" data-role="tenant-concept-fl0" vectorEffect="non-scaling-stroke"/>
  </g>)}
  <g fill="#b9ccdc" fontSize="13"><text x="20" y="22">共用側法線基準 ／ CPU透視投影 ／ ゼロ厚参考面</text><text x="20" y={projection.heightPx-12}>実通路・店内全景・GPU描画・施工への統合なし</text></g>
 </svg>;
}

export function TenantFrontageConceptDetails({master}:{master:TenantFrontageGeometryMaster}){
 return <>
  <ul className="tenant-concept-legend" aria-label="概念投影の凡例">{Object.entries(style).map(([key,s])=><li key={key}><i style={{background:s.fill==='none'?'transparent':s.fill,borderColor:s.stroke,borderStyle:s.fill==='none'?'dashed':'solid'}}/>{s.title}</li>)}</ul>
  <div className="tenant-concept-dimensions" aria-label="辺と元寸法">
   {master.edges.map(e=><section key={e.edgeId} data-role="tenant-concept-edge-detail" data-edge-id={e.edgeId}>
    <h3>辺 {e.edgeId} ／ {e.owner==='shared'?'共用':'テナント'}所有参考</h3>
    <p>全幅 {mm(e.frame.lengthMmExact)} mm ／ FL0 = 建物基準 {mm(e.frame.levelElevationM*1000)} mm ／ {e.status==='needs-review'?'要確認（概念参考）':'概念参考'}</p>
    {e.omittedUnknownIds.length>0&&<p role="status" className="tenant-concept-hold">種類未確認 {e.omittedUnknownIds.length} 件は図示なし：{e.omittedUnknownIds.join('、')}</p>}
    {e.reviewIssues.length>0&&<p className="tenant-concept-subtle">出典・形状・開閉条件に要確認事項 {e.reviewIssues.length} 件。概念形状のみです。</p>}
    <div className="tenant-concept-table-wrap" tabIndex={0} aria-label={`辺 ${e.edgeId} 元寸法表（横スクロール可）`}><table><caption>元寸法（mm）・投影画面の見かけ寸法とは別</caption><thead><tr><th scope="col">構成</th><th scope="col">station</th><th scope="col">FL</th><th scope="col">W × H</th></tr></thead><tbody>
     {e.components.map(c=><tr key={c.id} data-element-id={c.id}><th scope="row"><span>{style[c.role].title}</span><small>{c.id}</small>{c.evidenceState==='unknown'&&<small className="tenant-concept-hold">出典未確認</small>}</th><td>{mm(c.rect.startStationMm)}–{mm(c.rect.endStationMm)}</td><td>{mm(c.rect.bottomFlMm)}–{mm(c.rect.topFlMm)}</td><td>{mm(c.widthMm)} × {mm(c.heightMm)}</td></tr>)}
    </tbody></table></div>
   </section>)}
  </div>
 </>;
}
type Props={context:TenantContextV1;levels:readonly Level[];activeLevelId:string;selectedEdgeId:string;layouts:unknown};
function ConceptDialog({context,levels,activeLevelId,selectedEdgeId,layouts,onClose}:{context:TenantContextV1;levels:readonly Level[];activeLevelId:string;selectedEdgeId:string;layouts:unknown;onClose:()=>void}){
 const dialog=useRef<HTMLDialogElement>(null);
 const [other,setOther]=useState(''),[view,setView]=useState<TenantFrontageProjectionView>('front');
 useEffect(()=>{const node=dialog.current;if(node&&!node.open)node.showModal();return()=>{if(node?.open)node.close();};},[]);
 const inspection=useMemo(()=>inspectTenantFrontageLayoutsV1(layouts,context,levels),[layouts,context,levels]);
 const options=inspection.ok?inspection.rows.filter(r=>r.state==='concept-valid'&&r.master.frame.levelId===activeLevelId&&r.layout.edgeId!==selectedEdgeId):[];
 const result=useMemo(()=>deriveTenantFrontageGeometry(context,levels,layouts,other?[selectedEdgeId,other]:[selectedEdgeId]),[context,levels,layouts,selectedEdgeId,other]);
 const master=result.ok?result.master:null;
 const projection=useMemo(()=>master?projectTenantFrontageConcept(master,view):null,[master,view]);
 return <dialog ref={dialog} className="tenant-concept-dialog" aria-label="テナント正面概念3D投影（CPU参考）" onCancel={e=>{e.preventDefault();onClose();}} onKeyDown={e=>e.stopPropagation()}>
  <header className="tenant-concept-header"><div><small>施設内テナント ／ 読取専用・未認証</small><h2>正面概念3D投影</h2><p>CPU透視投影（SVG） ／ 実GPU・店内全景への統合は未実装</p></div><button type="button" onClick={onClose} aria-label="概念3D投影を閉じる">閉じる</button></header>
  <div className="tenant-concept-body">
   <p className="tenant-concept-runtime" role="status">GPU描画・物理照明・実通路視点・施工は未認証。通常3D／図面／数量／価格には反映しません。ゼロ厚面の概念比較です。</p>
   <div className="tenant-concept-controls"><span>主辺：{selectedEdgeId}</span><label>追加する明示辺<select aria-label="追加する明示辺" value={other} onChange={e=>setOther(e.target.value)}><option value="">なし（1辺）</option>{options.map(r=><option key={r.layout.edgeId} value={r.layout.edgeId}>辺 {r.layout.edgeId}</option>)}</select></label><div role="group" aria-label="共用側法線基準の投影視点">{(['front','oblique-left','oblique-right']as const).map((v,i)=><button key={v} type="button" aria-pressed={view===v} onClick={()=>setView(v)}>{['正面基準','左斜視25°','右斜視25°'][i]}</button>)}</div></div>
   {projection?.ok?<TenantFrontageConceptDrawing projection={projection}/>:<div className="tenant-concept-projection-hold" role="status" data-role="tenant-concept-projection-hold">HOLD：{!result.ok?geometryReason[result.issue]??result.issue:projection&&!projection.ok?projectionReason[projection.reason]:'概念投影未確認'}。選択辺を自動で省略・切替しません。</div>}
   {master&&<TenantFrontageConceptDetails master={master}/>}
   <p className="tenant-concept-subtle">破線は元構成の範囲または入口の負領域。サイン・閉シャッターは同一面の概念順序表示。ガラスの透明性や開閉動作は表示しません。</p>
  </div>
  <footer className="tenant-concept-footer"><span>表示のみ。プロジェクト保存・Undo・通常出力への変更なし。</span><button type="button" onClick={onClose}>閉じる</button></footer>
 </dialog>;
}

export function TenantFrontageConceptPreview(props:Props){
 const button=useRef<HTMLButtonElement>(null);
 // The current snapshot key prevents even one stale render before effect
 // cleanup; it is not written to project state.
 const key=useMemo(()=>JSON.stringify([props.context,props.levels,props.activeLevelId,props.selectedEdgeId,props.layouts]),[props.context,props.levels,props.activeLevelId,props.selectedEdgeId,props.layouts]);
 const [openKey,setOpenKey]=useState<string|null>(null),open=openKey===key;
 const wasOpen=useRef(false);
 useEffect(()=>{if(openKey!==null&&!open)setOpenKey(null);if(wasOpen.current&&!open)button.current?.focus();wasOpen.current=open;},[openKey,open]);
 const close=()=>setOpenKey(null);
 if(props.activeLevelId!==props.context.levelId)return null;
 return <><button ref={button} type="button" onClick={()=>setOpenKey(key)}>正面概念3D投影を開く（CPU参考）</button>{open&&<ConceptDialog {...props} onClose={close}/>}</>;
}
