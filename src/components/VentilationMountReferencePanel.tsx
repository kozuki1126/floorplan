import {useEffect,useMemo,useState} from 'react';
import type {GvfrMountReferenceScene,GvfrMountTarget,GvfrReferenceIssue,GvfrReferencePose} from '../lib/gvfrMountReferenceV1';
import {inspectVentilationMountReferencesV1} from '../lib/ventilationMountReferencesV1';
import './VentilationMountReferencePanel.css';

type HostOption={key:string;mode:GvfrMountTarget['mode'];id:string;label:string};
const hostKey=(mode:GvfrMountTarget['mode'],id:string)=>JSON.stringify([mode,id]);
const mm=(n:number)=>String(Math.round(n*10)/10);
const issueText:Record<GvfrReferenceIssue,string>={
 'invalid-structure':'保存形式／製品原寸の条件外','foreign-project':'別プロジェクト','foreign-level':'別階／階未確認','read-only':'閲覧モード',
 locked:'階またはホストはロック中','missing-host':'保存ホスト未発見','ambiguous-host':'ホストID重複',
 'invalid-host':'ホスト形状未確認','outside-host':'ホスト範囲外','opening-conflict':'既存開口に干渉する参考懸念',
 'ceiling-conflict':'複数天井と重複する参考懸念','stale-host':'保存時のホスト条件と不一致','uncaptured-host':'ホスト未捕捉',
};
function hostOptions(scene:GvfrMountReferenceScene):HostOption[]{
 const unique=(items:HostOption[])=>items.filter((o,i)=>items.findIndex(v=>v.key===o.key)===i);
 return unique([
  ...scene.walls.filter(w=>w.levelId===scene.activeLevelId&&w.phase!=='demolish').map(w=>({key:hostKey('wall-reference',w.id),mode:'wall-reference' as const,id:w.id,label:`壁：${w.name||w.id} [${w.id}]`})),
  ...scene.ceilings.filter(c=>c.levelId===scene.activeLevelId).map(c=>({key:hostKey('ceiling-reference',c.id),mode:'ceiling-reference' as const,id:c.id,label:`天井：${c.name||c.id} [${c.id}]`}))
 ]);
}
function ReferenceDepth({pose}:{pose:GvfrReferencePose}){
 // Exact source depth ratio 5:69; conceptual section only, no actual cutout/host surface rendering.
 const host=83,scale=2,front=host-pose.visibleRoomwardMm*scale,back=host+pose.concealedHostwardMm*scale;
 return <div data-role="ventilation-reference-pose" className="ventilation-reference-pose" data-host-id={pose.hostId}>
  <svg viewBox="0 0 270 96" role="img" aria-label="断面の参考：室側5mm、隠れ69mm、全74mm、実開口未確認" className="ventilation-reference-depth">
   <title>製品見込の参考断面、施工断面ではありません</title>
   <line x1={host} x2={host} y1="12" y2="73" stroke="#c5d0d8" strokeDasharray="4 3"/>
   <rect x={front} y="33" width={pose.visibleRoomwardMm*scale} height="23" fill="#66cdb8" stroke="#a8eddf"/>
   <rect x={host} y="33" width={pose.concealedHostwardMm*scale} height="23" fill="#35424e" stroke="#9caebb" strokeDasharray="4 2"/>
   <text x="4" y="23" fill="#c4e7dd" fontSize="11">室側5 mm</text>
   <path d={`M58 24L${front} 32`} stroke="#a8eddf" fill="none"/>
   <text x={host+6} y="23" fill="#e5e9ec" fontSize="11">隠れ69 mm（要確認）</text>
   <text x={host} y="69" textAnchor="middle" fill="#c5d0d8" fontSize="10">ホスト面</text>
   <path d={`M${front} 76V83H${back}V76`} stroke="#a0adb8" fill="none"/>
   <text x={(front+back)/2} y="94" textAnchor="middle" fill="#e5e9ec" fontSize="11">全見込74 mm</text>
  </svg>
  <p>図上位置の参考のみ。実開口・隠れ空間の施工条件は未確認。</p>
  <dl><dt>面中心（建物座標 mm）</dt><dd>X {mm(pose.faceCenterWorldM.x*1000)} / Y {mm(pose.faceCenterWorldM.y*1000)} / Z {mm(pose.faceCenterWorldM.z*1000)}</dd>
   <dt>当該階FL基準・モデル範囲</dt><dd>{mm(pose.referenceModelBottomFlMm)}–{mm(pose.referenceModelTopFlMm)} mm（参考）</dd>
  </dl>
 </div>;
}
interface ViewProps {references:unknown;scene:GvfrMountReferenceScene;selectedHostKey:string|null;onHostSelect:(key:string|null)=>void}
/** Read-only view. A valid saved host does not select itself or admit real equipment. */
export function VentilationMountReferenceView({references,scene,selectedHostKey,onHostSelect}:ViewProps){
 if(references===undefined)return null;
 const options=hostOptions(scene),selected=options.find(o=>o.key===selectedHostKey);
 const review=inspectVentilationMountReferencesV1(references,scene);
 return <section className="ventilation-mount-reference" aria-label="換気・吸込口取付予定（参考）" data-role="ventilation-mount-reference">
  <h3>換気・吸込口取付予定（参考）</h3>
  <p className="ventilation-reference-warning">一般室吸込口のみ。厨房油煙排気・防火・風量・現地取付・所有者承認は未確認。什器数量・予算・通常図面/BOMの対象外です。</p>
  {!review.ok?<p role="status">保存原案の形式に問題があります（HOLD）。</p>:<>
   <p role="status">取付予定 {review.rows.length} 件 ／ 施工HOLD</p>
   {!review.rows.length?<p>取付予定は保存されていません。</p>:<>
    <label>取付参考のホストを明示選択<select aria-label="取付参考のホストを明示選択" value={selected?.key??''} onChange={e=>onHostSelect(e.target.value||null)}>
     <option value="">選択してください（自動選択なし）</option>
     {options.map(o=><option key={o.key} value={o.key}>{o.label}</option>)}
    </select></label>
    {!selected&&<p>ホストを明示選択すると、有効な参考位置だけを表示します。</p>}
    <div className="ventilation-reference-list" aria-label="保存された取付予定">
     {review.rows.map(({reference:r,result})=>{
      const t=r.target,matching=!!selected&&selected.id===t.hostId&&selected.mode===t.mode,pose=matching&&result.ok?result.pose:null;
      const status=result.ok?(pose?'参考位置を表示 ／ 施工HOLD':'ホスト明示選択待ち ／ 施工HOLD'):`保存原案HOLD：${issueText[result.issue]}`;
      return <article className="ventilation-reference-card" key={r.id} data-role="ventilation-reference-row" data-reference-id={r.id} data-result={result.ok?'reference-only':'hold'} data-selected-host={matching?'true':'false'}>
       <strong>{r.product.manufacturer} {r.product.model}</strong>
       <p className="ventilation-reference-status">{status}</p>
       <p>保存先：{t.mode==='wall-reference'?'壁':'天井'} [{t.hostId}] ／ 階 {r.levelId}</p>
       <details open={matching||undefined}>
        <summary>製品資料・保存原案（mm）</summary>
        <dl>
         <dt>メーカー図</dt><dd><a href={r.product.drawing} target="_blank" rel="noreferrer">{r.product.drawingRevision}</a></dd>
         <dt>呼称／外枠</dt><dd>ダクト200×200 ／ 外枠216×216</dd>
         <dt>見込</dt><dd>室側5 ／ 隠れ69 ／ 全74</dd>
         <dt>開口資料値</dt><dd>205×205（実開口未確認）</dd>
         <dt>縦羽根</dt><dd>P23 ／ 7枚は推定</dd>
         <dt>取付条件</dt><dd>{r.cutoutState==='unknown'?'開口未確認':'開口は資料参考のみ'} ／ {r.concealedSpaceState==='unknown'?'背面空間未確認':'背面空間は計画参考のみ'}</dd>
         <dt>保存位置（原案）</dt><dd>{t.mode==='wall-reference'?`側 ${t.side===1?'+1':'−1'} ／ station ${mm(t.stationMm)} ／ FL下端 ${mm(t.bottomFlMm)}`:`X ${mm(t.centerXMm)} ／ Y ${mm(t.centerYMm)} ／ 回転 ${t.headingDeg}°`}</dd>
         <dt>出典の状態</dt><dd>{r.evidence.state==='unknown'?'計画出典未確認':`参考：${r.evidence.label}`}</dd>
         <dt>メーカー価格</dt><dd>未確認（小売資料・見積とは別）</dd>
        </dl>
        {pose?<ReferenceDepth pose={pose}/>:<p>参考形状・取付座標は図示しません。</p>}
       </details>
      </article>;
     })}
    </div>
   </>}
  </>}
 </section>;
}
interface PanelProps {references:unknown;scene:GvfrMountReferenceScene}
/** Local selection only; scopes change on project, level, reference edits, or vanished host. */
export function VentilationMountReferencePanel({references,scene}:PanelProps){
 const [choice,setChoice]=useState<{projectId:string;levelId:string;references:unknown;key:string}|null>(null);
 const options=useMemo(()=>hostOptions(scene),[scene]);
 useEffect(()=>{setChoice(null);},[scene.projectId,scene.activeLevelId,references]);
 useEffect(()=>{if(choice&&!options.some(o=>o.key===choice.key))setChoice(null);},[choice,options]);
 const selected=choice&&choice.projectId===scene.projectId&&choice.levelId===scene.activeLevelId&&choice.references===references&&options.some(o=>o.key===choice.key)?choice.key:null;
 return <VentilationMountReferenceView references={references} scene={scene} selectedHostKey={selected} onHostSelect={key=>setChoice(key===null?null:{projectId:scene.projectId,levelId:scene.activeLevelId,references,key})}/>;
}
