import {useState} from 'react';
import type {TenantReferenceOwnerV1,TenantEvidenceV1} from '../types';
import type {TenantFrontageLayoutMaster} from '../lib/tenantFrontageLayout';
import {compareTenantEntranceOpeningV1,type TenantOpeningComparisonSceneV1,type TenantOpeningComparisonSelectionV1,type TenantOpeningComparisonResult} from '../lib/tenantFrontageOpeningComparisonV1';

const labelOwner:Record<TenantReferenceOwnerV1,string>={unknown:'未確認',tenant:'テナント',landlord:'貸主',shared:'共用'};
const statusLabel={ 'same-authored-envelope-reference':'記録寸法一致（参考）','different-envelope-reference':'記録寸法に差あり','different-plane-reference':'壁芯位置・方向に差あり','datum-unconfirmed':'比較基準未確認' };
const issueLabel:Record<string,string>={'selection-missing':'出入口と建築開口を明示選択してください','datum-unconfirmed':'比較基準未確認','target-owner-unconfirmed':'建築開口の所有者未確認','context-source-unknown':'施設出典未確認','edge-source-unknown':'境界出典未確認','layout-source-unknown':'正面案出典未確認','entrance-source-unknown':'出入口出典未確認','target-source-unknown':'建築開口出典未確認','frontage-height-unknown':'正面高さ未確認','wall-not-parallel':'壁芯の方向が正面辺と異なる','wall-centreline-offset':'壁芯と正面辺の位置に差あり','opening-outside-frontage-stations':'正面辺範囲外','opening-outside-level-fl':'階の高さ範囲外','authored-dimensions-differ':'記録寸法差あり','raw-opening-clamped':'元の開口が壁範囲外（補正値で照合しません）','not-door-or-passage':'扉・通路開口ではありません','wall-demolish':'撤去壁は照合対象外','foreign-level':'選択階の建築開口ではありません','invalid-selection':'参照入力を確認してください','opening-missing':'建築開口が見つかりません','opening-ambiguous':'建築開口ID重複','wall-missing':'壁が見つかりません','wall-ambiguous':'壁ID重複','host-mismatch':'壁と開口の対応が異なります'};
const issue=(s:string)=>issueLabel[s]??'参照条件要確認（'+s+'）';
const value=(n:number)=>{const r=Math.round(n*10)/10;return (Math.abs(n-r)>1e-7?'約 ':'')+String(r);};
const signed=(n:number)=>{const r=Math.round(n*10)/10;return (Math.abs(n-r)>1e-7?'約 ':'')+(r>0?'+':'')+String(r);};
const controlStyle={minHeight:44,width:'100%',minWidth:0,boxSizing:'border-box' as const,background:'var(--bg-panel)',color:'var(--text)',border:'1px solid var(--border)',borderRadius:6,padding:'6px 8px',font:'inherit'};
const labelStyle={display:'grid',gap:4,minWidth:0};
export function tenantOpeningChoices(scene:TenantOpeningComparisonSceneV1){
 return scene.openings.flatMap(o=>{
  const ws=scene.walls.filter(w=>w.id===o.hostWallId);
  if(ws.length!==1||ws[0].levelId!==scene.activeLevelId||ws[0].phase==='demolish'||scene.openings.filter(x=>x.id===o.id).length!==1) return [];
  if(!(o.kind==='door'&&['swing-in','swing-out','sliding'].includes(o.operation)||o.kind==='passage'&&o.operation==='none'))return [];
  return [{openingId:o.id,wallId:ws[0].id,label:(o.name||o.id)+' / '+(ws[0].name||ws[0].id)+' / '+o.id+' / 壁 '+ws[0].id}];
 });
}
export function TenantOpeningComparisonReadout({result}:{result:TenantOpeningComparisonResult}){
 if(result.state!=='reference-comparison')return <p role="status" data-role="tenant-opening-comparison-result" data-state={result.state}>{issue(result.issue)}</p>;
 const r=result;
 return <section data-role="tenant-opening-comparison-result" data-state={r.state} data-geometry={r.geometry} data-review={r.referenceReviewRequired}>
  <p role="status" style={{fontWeight:700,color:r.referenceReviewRequired?'var(--warn)':'var(--text)'}}>{statusLabel[r.geometry]} ／ {r.referenceReviewRequired?'要確認':'記録比較のみ'}</p>
  <p>正面辺所有参考：{labelOwner[r.edgeOwner]} ／ 建築開口所有参考：{labelOwner[r.targetOwner]} ／ {r.evidenceState==='unknown'?'出典未確認あり':'参照出典入力あり'}</p>
  <div style={{display:'grid',gap:6}} aria-label="記録寸法と差（mm）">
   <p><strong>W × H（mm）</strong><br/>概念 {value(r.entrance.widthMm)} × {value(r.entrance.heightMm)}<br/>建築 {value(r.opening.widthMm)} × {value(r.opening.heightMm)}<br/>差 {signed(r.delta.widthMm)} × {signed(r.delta.heightMm)}</p>
   <p><strong>位置差（mm）</strong><br/>station 始 {signed(r.delta.startStationMm)} / 終 {signed(r.delta.endStationMm)}<br/>FL 下 {signed(r.delta.bottomFlMm)} / 上 {signed(r.delta.topFlMm)}<br/>壁芯法線 始 {signed(r.opening.startNormalMm)} / 終 {signed(r.opening.endNormalMm)}</p>
  </div>
  {r.issues.length>0&&<ul aria-label="照合確認事項">{r.issues.map(i=><li key={i}>{issue(i)}</li>)}</ul>}
  <details><summary style={{minHeight:44,display:'list-item',padding:'10px 0',boxSizing:'border-box',cursor:'pointer'}}>元寸法・参照ID</summary>
   <p>概念 station {value(r.entrance.startStationMm)}～{value(r.entrance.endStationMm)} ／ FL {value(r.entrance.bottomFlMm)}～{value(r.entrance.topFlMm)} mm</p>
   <p>建築投影 station {value(r.opening.startStationMm)}～{value(r.opening.endStationMm)} ／ FL {value(r.opening.bottomFlMm)}～{value(r.opening.topFlMm)} mm</p>
   <p>投影幅 {value(r.opening.stationSpanMm)}（差 {signed(r.delta.stationSpanMm)}）／ 壁厚 {value(r.opening.wallThicknessMm)} ／ 階基準 {value(r.levelElevationMm)} mm</p>
   <p>辺 {r.ids.edgeId} ／ 正面案 {r.ids.layoutId} ／ 出入口 {r.ids.entranceId} ／ 壁 {r.ids.wallId} ／ 開口 {r.ids.openingId}</p>
  </details>
 </section>;
}
/** Local dialog-only comparison. No save, authoring callback, wall mutation or auto match. */
export function TenantFrontageOpeningComparison({scene,master}:{scene:TenantOpeningComparisonSceneV1;master:TenantFrontageLayoutMaster}){
 const [entranceId,setEntrance]=useState('');
 const [openingId,setOpening]=useState('');
 const [wallId,setWall]=useState('');
 const [datum,setDatum]=useState<TenantOpeningComparisonSelectionV1['datum']>('unknown');
 const [owner,setOwner]=useState<TenantReferenceOwnerV1>('unknown');
 const [source,setSource]=useState('');
 const entries=master.layout.elements.filter(e=>e.kind==='entrance');
 const choices=tenantOpeningChoices(scene);
 const targetEvidence:TenantEvidenceV1=source.trim()?{state:'reference',label:source.trim()}:{state:'unknown'};
 const selection:TenantOpeningComparisonSelectionV1|null=entranceId&&openingId&&wallId?{projectId:scene.projectId,tenantId:master.layout.tenantId,levelId:master.layout.levelId,edgeId:master.frame.edgeId,layoutId:master.layout.id,entranceId,wallId,openingId,datum,targetOwner:owner,targetEvidence}:null;
 const result=compareTenantEntranceOpeningV1(scene,selection);
 function pick(id:string){
  const found=choices.find(c=>c.openingId===id);
  setOpening(found?.openingId??'');setWall(found?.wallId??'');setDatum('unknown');setOwner('unknown');setSource('');
 }
 return <details data-role="tenant-opening-comparison" style={{margin:'12px 0',border:'1px solid var(--border)',borderRadius:6,padding:'0 10px 8px',minWidth:0,overflowWrap:'anywhere'}}>
  <summary style={{minHeight:44,boxSizing:'border-box',padding:'12px 0',cursor:'pointer',fontWeight:700}}>建築開口と照合（参考）</summary>
  <p>概念出入口と登録済み建築開口は別の記録です。比較のみで、登録・変更・出力は行いません。</p>
  <p style={{color:'var(--warn)'}}>実有効幅・開閉・施工・法令・避難・消防・貸主承認は未評価。</p>
  {entries.length===0&&<p role="status">概念出入口がありません。</p>}
  {choices.length===0&&<p role="status">同階の照合可能な登録済み扉・通路開口がありません。</p>}
  <div style={{display:'grid',gap:8,minWidth:0}}>
   <label style={labelStyle}>概念出入口<select style={controlStyle} value={entranceId} onChange={e=>{setEntrance(e.target.value);setDatum('unknown');setOwner('unknown');setSource('');}}><option value="">選択してください</option>{entranceId&&!entries.some(e=>e.id===entranceId)&&<option value={entranceId}>指定出入口なし（要確認）</option>}{entries.map(e=><option key={e.id} value={e.id}>{e.id}{e.rect?' / W '+value(e.rect.endStationMm-e.rect.startStationMm)+' × H '+value(e.rect.topFlMm-e.rect.bottomFlMm)+' mm':''}</option>)}</select></label>
   <label style={labelStyle}>建築開口（同階）<select style={controlStyle} value={openingId} onChange={e=>pick(e.target.value)}><option value="">選択してください</option>{openingId&&!choices.some(c=>c.openingId===openingId&&c.wallId===wallId)&&<option value={openingId}>指定開口なし・変更あり（要確認）</option>}{choices.filter(c=>c.openingId!==openingId||c.wallId===wallId).map(c=><option key={c.openingId} value={c.openingId}>{c.label}</option>)}</select></label>
   <label style={labelStyle}>比較基準<select style={controlStyle} value={datum} onChange={e=>setDatum(e.target.value as typeof datum)}><option value="unknown">未確認</option><option value="wall-centerline-reference">正面辺を壁芯と比較する（参考）</option></select></label>
   <label style={labelStyle}>建築開口の所有者（参考）<select style={controlStyle} value={owner} onChange={e=>setOwner(e.target.value as TenantReferenceOwnerV1)}>{Object.entries(labelOwner).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
   <label style={labelStyle}>建築開口の出典（任意・参考入力）<input type="text" maxLength={256} value={source} onChange={e=>setSource(e.target.value)} style={controlStyle} placeholder="未確認"/></label>
  </div>
  <TenantOpeningComparisonReadout result={result}/>
 </details>;
}
