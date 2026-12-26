import {useState,useRef,useEffect,useMemo} from 'react';
import type {TenantFrontageElementV1,TenantFrontageLayoutV1,TenantFrontageRectMm} from '../types';
import {deriveTenantFrontageLayout,type TenantFrontageLayoutMaster} from '../lib/tenantFrontageLayout';
import {beginTenantFrontageAuthoring,parseAuthoringMm,prepareTenantFrontageAuthoringSave,type FrontageAuthoringState,type FrontageAuthoringSession,type AuthoringIssue} from '../lib/tenantFrontageAuthoring';
import {TenantFrontageElevation} from './TenantFrontageReference';
import './TenantFrontageAuthoring.css';

type Field=keyof TenantFrontageRectMm;
const fields:readonly [Field,string][]=[['startStationMm','開始 station'],['endStationMm','終了 station'],['bottomFlMm','下端 FL'],['topFlMm','上端 FL']];
const issueText:Record<AuthoringIssue,string>={'read-only':'閲覧モードでは変更不可','locked-level':'階ロック中','unselected':'正面辺を選択してください','frame-hold':'所有/階/正面辺は要確認','invalid-collection':'正面案の保存データを確認してください','stored-hold':'保存原案HOLD。自動再配置しません','stale':'正面の参照条件が変わりました。キャンセルして再選択してください','identity-changed':'正面構成の識別子が不一致','invalid-draft':'正面の寸法・重複・関連開口を確認してください','unchanged':'変更はありません'};
const mm=(n:number)=>{const rounded=Math.round(n*10)/10;return (Math.abs(n-rounded)>1e-7?'約 ':'')+String(rounded);};
const geometryIssue:Record<string,string>={'outside-station':'stationが正面辺の範囲外','outside-height':'FLが基準高さの範囲外','invalid-height':'基準高さが範囲外','invalid-element':'寸法の開始/終了値または入力形式を確認','partition-overlap':'パネル・出入口の範囲が重複','sign-overlap':'サイン範囲が重複','sign-over-entrance':'サインと出入口の範囲が重複','shutter-link-invalid':'関連開口が見つかりません','shutter-opening-mismatch':'関連開口とシャッターの寸法が一致しません','duplicate-shutter':'関連開口にシャッターが重複'};
const newId=()=> 'frontage-'+crypto.randomUUID();
type EditRow={element:TenantFrontageElementV1,raw:Record<Field,string>|null};
const toRow=(e:TenantFrontageElementV1):EditRow=>({element:e,raw:e.rect?Object.fromEntries(fields.map(([k])=>[k,String(e.rect![k])])) as Record<Field,string>:null});
const emptyRaw=():Record<Field,string>=>({startStationMm:'',endStationMm:'',bottomFlMm:'',topFlMm:''});
const label=(e:TenantFrontageElementV1)=>e.kind==='panel'?(e.panelKind==='glass'?'ガラス':'不透明パネル'):e.kind==='entrance'?'出入口':'sign'===e.kind?'サイン':e.kind==='security-shutter'?'閉シャッター':'種類・寸法未確認';
function parsedRect(row:EditRow,end:number):TenantFrontageRectMm|null|undefined{
 if(!row.raw)return null;
 const {raw}=row;
 const a=parseAuthoringMm(raw.startStationMm,end),b=parseAuthoringMm(raw.endStationMm,end),c=parseAuthoringMm(raw.bottomFlMm),d=parseAuthoringMm(raw.topFlMm);
 return a===null||b===null||c===null||d===null?undefined:{startStationMm:a,endStationMm:b,bottomFlMm:c,topFlMm:d};
}
export function TenantFrontageAuthoring({state,onSave}:{state:FrontageAuthoringState;onSave:(session:FrontageAuthoringSession,draft:TenantFrontageLayoutV1)=>Promise<{ok:true}|{ok:false;issue:AuthoringIssue}>}){
 const [session,setSession]=useState<FrontageAuthoringSession|null>(null);
 const [rows,setRows]=useState<EditRow[]>([]),[height,setHeight]=useState(''),[unknownHeight,setUnknownHeight]=useState(true);
 const [entrance,setEntrance]=useState(''),[notice,setNotice]=useState(''),[saving,setSaving]=useState(false);
 const inFlight=useRef(false);
 const dialog=useRef<HTMLDialogElement>(null);
 const opener=useRef<HTMLButtonElement>(null);
 const [selectedId,setSelectedId]=useState<string|null>(null);
 const [lastValid,setLastValid]=useState<TenantFrontageLayoutMaster|null>(null);
 const [discardRequested,setDiscardRequested]=useState(false);
 const isOpen=session!==null;
 useEffect(()=>{const node=dialog.current;if(!isOpen||!node)return;if(!node.open)node.showModal();return()=>{if(node.open)node.close();opener.current?.focus();};},[isOpen]);
 function open(){
  const r=beginTenantFrontageAuthoring(state,newId());if(!r.ok){setNotice(issueText[r.issue]);return;}
  setSession(r.session);setRows(r.session.layout.elements.map(toRow));setUnknownHeight(r.session.layout.heightMm===null);
  setHeight(r.session.layout.heightMm===null?'':String(r.session.layout.heightMm));setEntrance('');setNotice('');setSelectedId(r.session.layout.elements[0]?.id??null);setLastValid(null);setDiscardRequested(false);
 }
 const probe=session?null:beginTenantFrontageAuthoring(state,'frontage-probe-unique');
 const draft=useMemo(()=>{
  if(!session)return null;
  const h=unknownHeight?null:parseAuthoringMm(height);
  if(!unknownHeight&&h===null)return null;
  const elements:TenantFrontageElementV1[]=[];
  for(const row of rows){
   const rect=parsedRect(row,session.frame.lengthMmExact);if(rect===undefined)return null;
   if(rect===null&&row.element.kind!=='unknown')return null;
   const source=session.layout.elements.find(e=>e.id===row.element.id);
   const element={...row.element,rect} as TenantFrontageElementV1;
   if(source&&JSON.stringify({...element,evidence:source.evidence})!==JSON.stringify(source))element.evidence={state:'unknown'};
   elements.push(element);
  }
  const body={...session.layout,heightMm:h,elements};
  if(JSON.stringify(body)!==JSON.stringify(session.layout))body.evidence={state:'unknown'};
  return body;
 },[session,unknownHeight,height,rows]);
 const currentCheck=session&&draft?prepareTenantFrontageAuthoringSave(state,session,draft):null;
 const level=state.levels.find(l=>l.id===state.activeLevelId);
 const preview=useMemo(()=>draft&&level?deriveTenantFrontageLayout(state.context,level,draft):null,[draft,level,state.context]);
 const previewAccepted=Boolean(preview?.ok&&(currentCheck?.ok||(currentCheck&&!currentCheck.ok&&currentCheck.issue==='unchanged')));
 useEffect(()=>{if(previewAccepted&&preview?.ok)setLastValid(preview.master);},[previewAccepted,preview]);
 const master=previewAccepted&&preview?.ok?preview.master:lastValid;
 const dirty=Boolean(session&&(!draft||JSON.stringify(draft)!==JSON.stringify(session.layout)));
 const baselineCheck=session?prepareTenantFrontageAuthoringSave(state,session,session.layout):null;
 const stale=Boolean(baselineCheck&&!baselineCheck.ok&&['stale','read-only','locked-level','frame-hold','unselected','invalid-collection','stored-hold'].includes(baselineCheck.issue));
 const errorIds=preview&&!preview.ok?preview.elementIds??[]:[];
 const validationMessage=stale&&baselineCheck&&!baselineCheck.ok?issueText[baselineCheck.issue]:!draft?'寸法・高さ・関連開口を確認してください（未保存）':preview&&!preview.ok?geometryIssue[preview.issue]??'正面案の寸法を確認してください':currentCheck&&!currentCheck.ok?issueText[currentCheck.issue]:'参考案を保存できます（未認証）';
 const selectedRow=rows.find(r=>r.element.id===selectedId);
 const updateRaw=(id:string,k:Field,value:string)=>{setRows(v=>v.map(r=>r.element.id===id&&r.raw?{...r,raw:{...r.raw,[k]:value}}:r));setNotice('');};
 const remove=(id:string)=>{setRows(v=>v.filter(r=>r.element.id!==id));setSelectedId(v=>v===id?rows.find(r=>r.element.id!==id)?.element.id??null:v);};
 const close=()=>{if(saving)return;setSession(null);setLastValid(null);setDiscardRequested(false);setNotice('未保存の変更を破棄しました。');};
 const cancel=()=>{if(dirty)setDiscardRequested(true);else close();};
 const add=(kind:'glass'|'opaque'|'entrance'|'sign'|'unknown')=>{
  const id=newId(),evidence={state:'unknown'} as const;
  const rect={startStationMm:0,endStationMm:1,bottomFlMm:0,topFlMm:1};
  const element:TenantFrontageElementV1=kind==='glass'||kind==='opaque'?{id,kind:'panel',panelKind:kind,rect,evidence}:kind==='unknown'?{id,kind,rect:null,evidence}:{id,kind,rect,evidence};
  setRows(v=>[...v,{element,raw:kind==='unknown'?null:emptyRaw()}]);setSelectedId(id);setNotice('');
 };
 function shutter(){
  if(!session)return;
  const source=rows.find(r=>r.element.id===entrance&&r.element.kind==='entrance');
  const rect=source?parsedRect(source,session.frame.lengthMmExact):null;
  if(!rect||rows.some(r=>r.element.kind==='security-shutter'&&r.element.entranceId===entrance)){setNotice('寸法が有効で未関連の開口を選択してください。');return;}
  const id=newId();setRows(v=>[...v,toRow({id,kind:'security-shutter',pose:'closed-reference',entranceId:entrance,rect,evidence:{state:'unknown'}})]);setSelectedId(id);setNotice('');
 }
 async function save(){
  if(!session||!draft||!currentCheck?.ok||inFlight.current)return;
  inFlight.current=true;setSaving(true);
  try{const r=await onSave(session,draft);if(r.ok){setSession(null);setNotice('参考案を保存しました。Undoで戻せます。');}else setNotice(issueText[r.issue]);}finally{setSaving(false);inFlight.current=false;}
 }
 return <section className="tenant-frontage-authoring" aria-label="テナント正面案の編集">
  <h3>正面案の作成・編集（概念）</h3><p>施設規約、所有者承認、施工、防火、開閉は未確認。通常図面・数量・BOMに反映しません。</p>
  <button ref={opener} type="button" className="secondary" style={{minHeight:44}} disabled={isOpen||!probe?.ok} onClick={open}>{probe?.ok&&!probe.session.isNew?'選択辺の正面案を編集':'選択辺に正面案を作成'}</button>
  {!session&&probe&&!probe.ok&&<p>{issueText[probe.issue]}</p>}
  {session&&<dialog ref={dialog} className="tenant-frontage-workbench" aria-label="テナント正面案ワークベンチ" onCancel={e=>{e.preventDefault();cancel();}} onKeyDown={e=>e.stopPropagation()}>
   <header className="tenant-workbench-header">
    <div><small>施設内テナント ／ 参考・未認証</small><h2>正面案の編集</h2><p>辺 {session.frame.edgeId} ／ 幅 {mm(session.frame.lengthMmExact)} mm ／ 当該階FL ／ 共用側から見る{session.frame.viewReversed?' station 減少方向':' station 増加方向'}</p></div>
    <button type="button" disabled={saving} aria-label="正面案編集を閉じる" onClick={cancel}>閉じる</button>
   </header>
   <div className="tenant-workbench-body">
    <section className="tenant-workbench-preview" aria-label="編集案の立面プレビュー">
     <div className="tenant-workbench-preview-heading"><h3>正面展開（参考）</h3><span>{previewAccepted?'入力案':'要確認'}</span></div>
     {!previewAccepted&&master&&<p className="tenant-workbench-warning" role="status">前回有効な案・現在入力は未反映</p>}
     <div className="tenant-workbench-drawing">{master?<TenantFrontageElevation master={master} selectedId={selectedId} onSelect={id=>{if(rows.some(r=>r.element.id===id))setSelectedId(id);}}/>:<p role="status">寸法を入力すると参考立面が表示されます。</p>}</div>
     {master&&<p className="tenant-workbench-summary">構成 {master.elements.length}件 ／ 開口 {master.elements.filter(e=>e.kind==='entrance').length}件 ／ {master.status==='needs-review'?'出典・参考条件は要確認':'概念参考案'}</p>}
     {selectedRow&&<p className="tenant-workbench-selected">選択：{label(selectedRow.element)}{selectedRow.raw?' ／ station '+selectedRow.raw.startStationMm+'–'+selectedRow.raw.endStationMm+' mm ／ FL '+selectedRow.raw.bottomFlMm+'–'+selectedRow.raw.topFlMm+' mm':' ／ 寸法未確認'}</p>}
     <p className="tenant-workbench-subtle">図は同一縮尺の参考立面です。通常図面・積算・3Dへの統合は行いません。</p>
    </section>
    <section className="tenant-workbench-editor" aria-label="構成と寸法の編集">
     <div className="tenant-workbench-height"><label><input type="checkbox" checked={unknownHeight} disabled={saving||stale} onChange={e=>setUnknownHeight(e.target.checked)}/> 高さ未確認</label>
      {!unknownHeight&&<label>基準高さ（mm）<input inputMode="decimal" value={height} disabled={saving||stale} onChange={e=>setHeight(e.target.value)}/></label>}</div>
     <div className="tenant-workbench-table-wrap" tabIndex={0} aria-label="正面構成一覧（横スクロール可）"><table className="tenant-workbench-table"><caption>構成一覧（mm）</caption><thead><tr><th scope="col">構成</th><th scope="col">station</th><th scope="col">FL</th><th scope="col">W×H</th></tr></thead><tbody>
      {rows.map((row,i)=>{const r=parsedRect(row,session.frame.lengthMmExact);return <tr key={row.element.id} data-selected={selectedId===row.element.id?'true':'false'} data-invalid={r===undefined||errorIds.includes(row.element.id)?'true':undefined} data-element-id={row.element.id}><th scope="row"><button type="button" aria-pressed={selectedId===row.element.id} onClick={()=>setSelectedId(row.element.id)}>{i+1}. {label(row.element)}{(r===undefined||errorIds.includes(row.element.id))&&<span className="tenant-workbench-row-warning"> 要確認</span>}</button></th><td>{row.raw?row.raw.startStationMm+'–'+row.raw.endStationMm:'—'}</td><td>{row.raw?row.raw.bottomFlMm+'–'+row.raw.topFlMm:'—'}</td><td>{r?mm(r.endStationMm-r.startStationMm)+' × '+mm(r.topFlMm-r.bottomFlMm):'—'}</td></tr>;})}
     </tbody></table>{rows.length===0&&<p>構成はまだありません。</p>}</div>
     {selectedRow&&<fieldset disabled={saving||stale} className="tenant-workbench-row-editor"><legend>{label(selectedRow.element)} の寸法</legend>
      {selectedRow.element.kind==='security-shutter'&&<p>関連開口 {selectedRow.element.entranceId}（閉参考。開閉未認証）</p>}
      {selectedRow.raw&&<div className="tenant-workbench-fields">{fields.map(([k,l])=><label key={k}>{l} mm<input inputMode="decimal" value={selectedRow.raw![k]} aria-invalid={parseAuthoringMm(selectedRow.raw![k],k==='startStationMm'||k==='endStationMm'?session.frame.lengthMmExact:undefined)===null?true:undefined} onChange={e=>updateRaw(selectedRow.element.id,k,e.target.value)}/></label>)}</div>}
      <div className="tenant-workbench-actions">{selectedRow.raw&&<button type="button" onClick={()=>updateRaw(selectedRow.element.id,'endStationMm',String(session.frame.lengthMmExact))}>辺の実終端を使用</button>}
      <button type="button" onClick={()=>remove(selectedRow.element.id)}>この構成を削除</button></div>
     </fieldset>}
     <div className="tenant-workbench-actions">{(['glass','opaque','entrance','sign','unknown'] as const).map((k,i)=><button key={k} disabled={saving||stale||rows.length>=256} type="button" onClick={()=>add(k)}>{['ガラス','不透明パネル','出入口','サイン','種類未確認'][i]}追加</button>)}</div>
     <label>シャッター関連開口<select value={entrance} disabled={saving||stale} onChange={e=>setEntrance(e.target.value)}><option value="">明示選択</option>{rows.filter(r=>r.element.kind==='entrance').map((r,i)=><option key={r.element.id} value={r.element.id}>出入口 {i+1}（{r.element.id.slice(-8)}）</option>)}</select></label><button type="button" disabled={saving||stale||!entrance||rows.length>=256} onClick={shutter}>閉シャッター追加</button>
     <p className="tenant-workbench-subtle">変更した寸法の出典は未確認に戻ります。開口の変更・削除時は関連シャッターも明示修正してください。</p>
    </section>
   </div>
   <footer className="tenant-workbench-footer">
    <div role="status">{notice||validationMessage}</div>
    {discardRequested?<div className="tenant-workbench-actions"><span>未保存の変更を破棄しますか？</span><button type="button" onClick={()=>setDiscardRequested(false)}>編集を継続</button><button type="button" onClick={close}>変更を破棄</button></div>:<div className="tenant-workbench-actions"><button type="button" disabled={saving||!currentCheck?.ok} onClick={()=>void save()}>参考案を保存</button><button type="button" disabled={saving} onClick={cancel}>キャンセル</button></div>}
   </footer>
  </dialog>}
  {!session&&notice&&<p role="status">{notice}</p>}
 </section>;
}
