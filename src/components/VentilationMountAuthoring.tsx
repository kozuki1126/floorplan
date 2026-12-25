import {useEffect,useMemo,useRef,useState,type ReactNode} from 'react';
import {GVFR200_REFERENCE,inspectGvfrMountReference,type GvfrMountTarget,type GvfrReferenceIssue} from '../lib/gvfrMountReferenceV1';
import {sanitizeVentilationMountReferencesV1} from '../lib/ventilationMountReferencesV1';
import {beginVentilationAuthoring,initialVentilationAuthoringDraft,parseVentilationAuthoringDraft,prepareVentilationAuthoringSave,
 type VentilationAuthoringDraft,type VentilationAuthoringHost,type VentilationAuthoringIssue,type VentilationAuthoringSession,type VentilationAuthoringState} from '../lib/ventilationMountAuthoringV1';
import './VentilationMountAuthoring.css';

type SaveResult={ok:true}|{ok:false;issue:VentilationAuthoringIssue;referenceIssue?:GvfrReferenceIssue};
type InputScene=VentilationAuthoringState['scene'];
interface Props {scene:InputScene;references:unknown;planViewActive:boolean;onSave:(session:VentilationAuthoringSession,target:GvfrMountTarget,host:VentilationAuthoringHost)=>Promise<SaveResult>}
const issueText:Record<VentilationAuthoringIssue,string>={
 'read-only':'閲覧中または編集不可','host-unselected':'ホストを明示選択してください','host-hold':'階／ホストの条件外','invalid-collection':'保存原案の形式を確認してください',
 'invalid-id':'識別子が不正','duplicate-id':'識別子が重複','reference-missing':'保存原案が見つかりません','reference-hold':'保存原案HOLD。自動再捕捉しません',
 'host-mismatch':'明示したホストが一致しません','stale':'計画条件が変わりました。キャンセルして再選択してください','invalid-draft':'取付予定の寸法・ホスト範囲を確認してください','unchanged':'変更はありません',
};
const referenceIssueText:Record<GvfrReferenceIssue,string>={
 'invalid-structure':'入力形式／製品原寸の条件外','foreign-project':'別プロジェクト','foreign-level':'別階','read-only':'閲覧モード',locked:'階またはホストロック中',
 'missing-host':'ホスト未発見','ambiguous-host':'ホストID重複','invalid-host':'ホスト条件外','outside-host':'ホスト範囲外','opening-conflict':'既存開口との干渉参考',
 'ceiling-conflict':'複数天井と重複','stale-host':'保存ホスト条件変更','uncaptured-host':'ホスト未捕捉',
};
const error=(r:{issue:VentilationAuthoringIssue;referenceIssue?:GvfrReferenceIssue})=>issueText[r.issue]+(r.referenceIssue?' ／ '+referenceIssueText[r.referenceIssue]:'');
const key=(host:VentilationAuthoringHost)=>JSON.stringify([host.mode,host.hostId]);
const mm=(v:number)=>String(Math.round(v*10)/10);
function hosts(scene:InputScene){
 const all=[...scene.walls.map(w=>({mode:'wall-reference' as const,hostId:w.id,levelId:w.levelId,name:w.name,disabled:w.locked||w.phase==='demolish'})),
  ...scene.ceilings.map(c=>({mode:'ceiling-reference' as const,hostId:c.id,levelId:c.levelId,name:c.name,disabled:c.locked}))];
 return all.filter(h=>h.levelId===scene.activeLevelId).map(h=>({...h,disabled:h.disabled||all.filter(q=>q.hostId===h.hostId).length!==1,
  label:`${h.mode==='wall-reference'?'壁':'天井'}：${h.name||h.hostId} [${h.hostId}]`}));
}
/** exported for static UI tests; inputs remain raw until explicit parsed draft. */
export function VentilationAuthoringFields({draft,onChange,disabled=false}:{draft:VentilationAuthoringDraft;onChange:(d:VentilationAuthoringDraft)=>void;disabled?:boolean}){
 return <div className="ventilation-authoring-fields" aria-label="取付予定の入力（mm）">
  {draft.mode==='wall-reference'?<>
   <label>室側（壁方向の法線側）<select aria-label="室側（壁方向の法線側）" value={draft.side} disabled={disabled} onChange={e=>onChange({...draft,side:e.target.value as ''|'1'|'-1'})}>
    <option value="">側を選択（自動選択なし）</option><option value="1">正法線側 +1</option><option value="-1">負法線側 −1</option></select></label>
   <label>始点からの位置 station（mm）<input aria-label="始点からの位置 station（mm）" inputMode="decimal" disabled={disabled} value={draft.station} onChange={e=>onChange({...draft,station:e.target.value})}/></label>
   <label>FL下端（mm）<input aria-label="FL下端（mm）" inputMode="decimal" disabled={disabled} value={draft.bottomFl} onChange={e=>onChange({...draft,bottomFl:e.target.value})}/></label>
  </>:<>
   <label>面中心 X（mm）<input aria-label="面中心 X（mm）" inputMode="decimal" disabled={disabled} value={draft.centerX} onChange={e=>onChange({...draft,centerX:e.target.value})}/></label>
   <label>面中心 Y（mm）<input aria-label="面中心 Y（mm）" inputMode="decimal" disabled={disabled} value={draft.centerY} onChange={e=>onChange({...draft,centerY:e.target.value})}/></label>
   <label>回転（度）<input aria-label="回転（度）" inputMode="decimal" disabled={disabled} value={draft.heading} onChange={e=>onChange({...draft,heading:e.target.value})}/></label>
  </>}
 </div>;
}
function Dialog({children,onCancel}:{children:ReactNode;onCancel:()=>void}){
 const ref=useRef<HTMLDialogElement>(null);
 useEffect(()=>{const node=ref.current;if(node&&!node.open)node.showModal();return()=>{if(node?.open)node.close();};},[]);
 return <dialog ref={ref} className="ventilation-authoring-dialog" aria-label="一般吸込口の取付予定編集（参考）" onCancel={e=>{e.preventDefault();onCancel();}}>{children}</dialog>;
}
export function VentilationMountAuthoring({scene,references,planViewActive,onSave}:Props){
 const [open,setOpen]=useState(false),[selectedKey,setSelectedKey]=useState(''),[session,setSession]=useState<VentilationAuthoringSession|null>(null),[draft,setDraft]=useState<VentilationAuthoringDraft|null>(null);
 const [notice,setNotice]=useState(''),[saving,setSaving]=useState(false);
 const trigger=useRef<HTMLButtonElement>(null),inFlight=useRef(false);
 const options=useMemo(()=>hosts(scene),[scene.walls,scene.ceilings,scene.activeLevelId]);
 const selected=options.find(h=>key(h)===selectedKey&&!h.disabled);
 const selectedHost:VentilationAuthoringHost|null=selected?{mode:selected.mode,hostId:selected.hostId}:null;
 const state:VentilationAuthoringState={scene,references,planViewActive,selectedHost};
 const collection=sanitizeVentilationMountReferencesV1(references);
 const hasLevel=scene.levels.filter(l=>l.id===scene.activeLevelId).length===1;
 const canEdit=planViewActive&&!scene.readOnly&&hasLevel&&!scene.levels.find(l=>l.id===scene.activeLevelId)?.locked&&collection.ok;
 const matching=selectedHost&&collection.ok?(collection.references??[]).filter(r=>r.target.mode===selectedHost.mode&&r.target.hostId===selectedHost.hostId):[];
 // Never select the new project's first host. Keep a stale active draft visible and unsavable until explicit cancellation.
 useEffect(()=>{if(!session)setSelectedKey('');},[scene.projectId,scene.activeLevelId]); // selection/draft are local, no document writes
 const target=session&&draft?parseVentilationAuthoringDraft(session,draft):null;
 const prepared=session&&target?prepareVentilationAuthoringSave(state,session,target):null;
 function end(message:string){
  if(inFlight.current)return;
  setOpen(false);setSession(null);setDraft(null);setSelectedKey('');setNotice(message);
  requestAnimationFrame(()=>trigger.current?.focus());
 }
 function start(){
  if(!canEdit)return;
  setSelectedKey('');setSession(null);setDraft(null);setNotice('');setOpen(true);
 }
 function begin(id?:string){
  const requested=id?{kind:'edit' as const,referenceId:id}:{kind:'new' as const,newId:'ventilation-ref-'+crypto.randomUUID()};
  const result=beginVentilationAuthoring(state,requested);
  if(!result.ok){setNotice(error(result));return;}
  setSession(result.session);setDraft(initialVentilationAuthoringDraft(result.session));setNotice('');
 }
 async function save(){
  if(!session||!target||!selectedHost||!prepared?.ok||inFlight.current)return;
  inFlight.current=true;setSaving(true);
  try{
   const result=await onSave(session,target,selectedHost);
   if(result.ok){setOpen(false);setSession(null);setDraft(null);setSelectedKey('');setNotice('取付予定の参考を保存しました。Undoで元に戻せます。');requestAnimationFrame(()=>trigger.current?.focus());}
   else setNotice(error(result));
  }finally{inFlight.current=false;setSaving(false);}
 }
 return <section className="ventilation-mount-authoring" aria-label="一般吸込口の取付予定を作成・編集">
  <button ref={trigger} type="button" onClick={start} disabled={!canEdit}>吸込口の取付予定を作成・編集（参考）</button>
  {!open&&notice&&<p role="status">{notice}</p>}
  {open&&<Dialog onCancel={()=>end('未保存の入力を破棄しました。')}>
   <header><h2>一般吸込口の取付予定（参考）</h2><button type="button" disabled={saving} aria-label="取付予定編集を閉じる" onClick={()=>end('未保存の入力を破棄しました。')}>閉じる</button></header>
   <div className="ventilation-authoring-body">
    <p><strong>{GVFR200_REFERENCE.manufacturer} {GVFR200_REFERENCE.model}</strong> ／ 外枠216×216、全見込74 mm（室側5＋隠れ69）</p>
    <p><a href={GVFR200_REFERENCE.drawing} target="_blank" rel="noreferrer">{GVFR200_REFERENCE.drawingRevision}（メーカー図）</a> ／ 開口資料205×205、P23（7枚推定）。メーカー価格未確認。</p>
    <p className="ventilation-authoring-warn">一般室吸込口のみ。厨房油煙排気・実開口・背面空間・風量・防火・固定・施工・所有者承認は未認証。什器配置・数量・価格・通常BOM/図面には反映しません。</p>
    {!session?<><label>取付先ホストを明示選択<select aria-label="作者用の取付先ホスト" value={selected?.mode?selectedKey:''} onChange={e=>{setSelectedKey(e.target.value);setNotice('');}} disabled={!canEdit}>
     <option value="">ホストを選択（自動選択なし）</option>
     {options.map((h,i)=><option key={key(h)+'-'+i} value={key(h)} disabled={h.disabled}>{h.label}{h.disabled?'（条件外）':''}</option>)}
    </select></label>
    {!options.length&&<p>当該階に明示できるホストがありません。</p>}
    <button className="ventilation-authoring-primary" type="button" disabled={!canEdit||!selectedHost} onClick={()=>begin()}>選択ホストに新規参考を作成</button>
    {selectedHost&&<><h3>同じホストの保存原案</h3>{!matching.length?<p>保存原案なし</p>:<ul className="ventilation-authoring-existing">{matching.map(r=>{
     const review=inspectGvfrMountReference(r,scene);
     return <li key={r.id}><strong>{r.id}</strong><p>{review.ok?'参考原案（施工HOLD）':`保存原案HOLD：${referenceIssueText[review.issue]}`}</p>
      <button type="button" disabled={!canEdit||!review.ok} onClick={()=>begin(r.id)}>この保存原案を編集</button></li>;
    })}</ul>}</>}
    <p>HOLD原案は自動で再捕捉しません。再計画は別の新規参考として作成します。</p></>:<>
     <p data-role="ventilation-authoring-host">明示ホスト：{session.host.mode==='wall-reference'?'壁':'天井'} [{session.host.hostId}] ／ 階 {session.levelId}</p>
     <p>{session.original?'既存原案の位置編集（同じホストのみ）':'新規参考・位置を明示入力してください。'}</p>
     {draft&&<VentilationAuthoringFields draft={draft} onChange={setDraft} disabled={saving}/>}
     {prepared?.ok?<section className="ventilation-authoring-preview" data-role="ventilation-authoring-preview" aria-label="取付予定の原寸参考">
      <strong>図上参考位置 ／ 施工HOLD</strong>
      <dl><dt>面中心（建物座標 mm）</dt><dd>X {mm(prepared.pose.faceCenterWorldM.x*1000)} ／ Y {mm(prepared.pose.faceCenterWorldM.y*1000)} ／ Z {mm(prepared.pose.faceCenterWorldM.z*1000)}</dd>
      <dt>FL基準モデル範囲</dt><dd>{mm(prepared.pose.referenceModelBottomFlMm)}–{mm(prepared.pose.referenceModelTopFlMm)} mm</dd></dl>
      <p>実開口・隠れ空間・計画出典は未確認のまま保存します。</p>
     </section>:<p role="status">{prepared&&!prepared.ok?error(prepared):'必須の位置・側／回転を入力してください。空欄は0になりません。'}</p>}
    </>}
    {notice&&<p role="status">{notice}</p>}
   </div>
   <footer>{session&&<button type="button" disabled={saving} onClick={()=>{setSession(null);setDraft(null);setNotice('未保存の変更を破棄しました。');}}>ホスト選択に戻る</button>}
    <button type="button" disabled={saving} onClick={()=>end('未保存の入力を破棄しました。')}>キャンセル</button>
    {session&&<button className="ventilation-authoring-primary" type="button" disabled={saving||!prepared?.ok} onClick={()=>void save()}>取付予定の参考を保存</button>}</footer>
  </Dialog>}
 </section>;
}
