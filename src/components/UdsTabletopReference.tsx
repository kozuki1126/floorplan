import {useState} from 'react';
import type {FloorplanDocument} from '../types';
import {UDS211W10_REFERENCE,openUdsReferenceSession,evaluateUdsReference,udsReferenceGeometry,type UdsReferenceSession,type UdsReferenceInput,type UdsReferencePose,type UdsReferenceResult} from '../lib/uds211w10TabletopReference';
import './SwdTabletopReference.css';

type Fields=Readonly<{u:string;v:string;angle:string}>;
const blank:Fields={u:'',v:'',angle:''};
const mm=(n:number)=>new Intl.NumberFormat('ja-JP',{maximumFractionDigits:1}).format(n);
const exactDecimal=(v:string)=>/^-?\d+(?:\.\d+)?$/.test(v)?Number(v):NaN;
export function parseUdsReferenceFields(fields:Fields):UdsReferencePose|null{
 if(!fields.u||!fields.v||!fields.angle)return null;
 const pose={uMm:exactDecimal(fields.u),vMm:exactDecimal(fields.v),rotationDeg:exactDecimal(fields.angle)};
 return udsReferenceGeometry(pose)?pose:null;
}
const diagnostics={
 'outside-deck':'天板参考外形から突出',
 'model-envelope-conflict':'モデル高さで図上干渉あり',
 'source-upper-height-conflict':'資料上限高さで図上干渉あり',
 'authored-envelope-unknown':'図上の高さ・形状未確認',
 'no-positive-overlap-in-authored-envelope':'図上の正の外形重複なし',
} as const;
function UdsPreview({result}:{result:UdsReferenceResult}){
 const geometry=result.state==='reference-only'?result.geometry:null;
 return <figure className="swd-ref-diagram"><svg viewBox="-45 -45 1890 690" role="img" aria-label="作業台局所平面と秤の参考外形。実支持や作業離隔ではありません。">
  <rect x={0} y={0} width={1800} height={600} className="swd-ref-deck" vectorEffect="non-scaling-stroke"/>
  <path d="M0 0h75 M0 0v75" className="swd-ref-origin" vectorEffect="non-scaling-stroke"/>
  {geometry&&<polygon data-uds-model-outline="registered" points={geometry.hostLocalCornersMm.map(p=>p.x+','+p.y).join(' ')} className="swd-ref-outline" vectorEffect="non-scaling-stroke"/>}
 </svg><figcaption>左上基準 U→・V↓　灰：天板　黄破線：秤参考</figcaption></figure>;
}
export function UdsTabletopResult({result}:{result:UdsReferenceResult}){
 if(result.state!=='reference-only')return <p role="status" data-uds-status={result.reason}>{result.reason==='stale-session'?'元図面が変わりました。開き直してください。':result.reason==='host-not-selected'?'作業台を明示選択してください。':'U・V・回転を入力（0.1 mm / 0.1°単位）'}</p>;
 const g=result.geometry;
 return <div data-uds-status={result.diagnostics} className="swd-ref-result">
  <strong role="status" className={result.diagnostics==='no-positive-overlap-in-authored-envelope'?'swd-ref-neutral':'swd-ref-warning'}>{diagnostics[result.diagnostics]}（参考のみ）</strong>
  <dl className="swd-ref-numbers">
   <div><dt>天板余幅 左 / 右</dt><dd>{g.marginsMm.slice(0,2).map(mm).join(' / ')} mm</dd></div>
   <div><dt>天板余奥行 上 / 下</dt><dd>{g.marginsMm.slice(2).map(mm).join(' / ')} mm</dd></div>
   <div><dt>FL モデル下端 / 上端</dt><dd>{mm(g.bottomFlMm)} / {mm(g.modelTopFlMm)} mm</dd><dt>資料調整高上端（別）</dt><dd data-uds-source-upper-fl>{mm(g.sourceUpperTopFlMm)} mm</dd></div>
   <div><dt>モデル干渉 / 資料上限のみ / 不明</dt><dd>{result.modelConflicts.length} / {result.sourceUpperOnlyConflicts.length} / {result.unknowns.length} 件</dd></div>
  </dl>
  <small>天板矩形の数値差。作業・保守離隔ではありません。調整高は資料値のみで、可動・実占有は未確認。</small>
  {!!(result.modelConflicts.length||result.sourceUpperOnlyConflicts.length||result.unknowns.length)&&<details><summary>干渉・未確認の内訳</summary><ul>
   {result.modelConflicts.map(id=><li key={'model:'+id}>モデル干渉：{id}</li>)}
   {result.sourceUpperOnlyConflicts.map(id=><li key={'upper:'+id}>資料上限のみ干渉：{id}</li>)}
   {result.unknowns.map(id=><li key={'unknown:'+id}>未確認：{id}</li>)}
  </ul></details>}
 </div>;
}
function UdsExplicitTrial({doc,session}:{doc:FloorplanDocument;session:UdsReferenceSession}){
 const [host,setHost]=useState(''),[fields,setFields]=useState<Fields>(blank),[ack,setAck]=useState(false),[recorded,setRecorded]=useState(false);
 const input:UdsReferenceInput={selectedHostId:host||null,pose:parseUdsReferenceFields(fields),acknowledgedReferenceOnly:ack};
 const evaluate=()=>evaluateUdsReference(doc,session.sourceLevelId,session,input);
 const result=evaluate(),enabled=host===session.eligibleHostId,canRecord=result.state==='reference-only'&&result.mayRecordReference;
 function reset(){setHost('');setFields(blank);setAck(false);setRecorded(false);}
 function changeHost(value:string){setHost(value);setFields(blank);setAck(false);setRecorded(false);}
 function changeField(key:keyof Fields,value:string){setFields(v=>({...v,[key]:value}));setAck(false);setRecorded(false);}
 function centerExample(){if(!enabled)return;setFields({u:'900',v:'300',angle:'0'});setAck(false);setRecorded(false);}
 function confirmReferenceOnly(){const checked=evaluate();if(checked.state==='reference-only'&&checked.mayRecordReference)setRecorded(true);}
 return <details className="swd-ref" data-role="uds-tabletop-reference" onToggle={event=>{if(event.target===event.currentTarget&&!event.currentTarget.open)reset();}}>
  <summary onKeyDown={event=>{if(event.key==='Enter'||event.key===' '||event.code==='Space')event.stopPropagation();}}>UDS-211W-10・既登録秤の参考配置</summary>
  <div className="swd-ref-content">
   <div className="swd-ref-dims">
    <span>登録モデル W×D×H <strong>248×270×168 mm</strong></span>
    <span>メーカー資料：10kg・調整高 <strong>168～175 mm</strong></span>
   </div>
   <p className="swd-ref-warning">支持・荷重・計量・衛生・施工未認証。元の秤要求は未配置。</p>
   <div className="swd-ref-task"><div className="swd-ref-editor"><label>作業台（明示選択）<select aria-label="UDS-211W-10 参考作業台" value={host} onChange={e=>changeHost(e.currentTarget.value)}>
    <option value="">選択してください</option><option value={session.eligibleHostId}>TRE-WT-180NB　1800×600×850 mm</option>
   </select></label>
   <fieldset disabled={!enabled} className="swd-ref-fields"><legend>天板上の中心・回転（mm / 度）</legend>
    <div className="swd-ref-inputgrid">
     {(['u','v','angle'] as const).map(key=><label key={key}>{key==='u'?'U 幅方向':key==='v'?'V 奥行方向':'回転°'}<input inputMode="decimal" aria-label={key==='u'?'UDS-211W-10 局所中心U mm':key==='v'?'UDS-211W-10 局所中心V mm':'UDS-211W-10 回転 度'} value={fields[key]} onChange={e=>changeField(key,e.currentTarget.value)}/></label>)}
     <button type="button" onClick={centerExample}>中央例を入力</button>
    </div>
   </fieldset></div><div className="swd-ref-preview"><UdsPreview result={result}/><UdsTabletopResult result={result}/></div></div>
   <label className="swd-ref-ack"><input type="checkbox" checked={ack} disabled={result.state!=='reference-only'||result.diagnostics!=='no-positive-overlap-in-authored-envelope'} onChange={e=>{setAck(e.currentTarget.checked);setRecorded(false);}}/>参考位置のみを確認（実支持・施工未承認）</label>
   <div className="swd-ref-actions"><button type="button" className="drw-primary" disabled={!canRecord||recorded} onClick={confirmReferenceOnly}>画面内の参考位置を確定</button><button type="button" onClick={reset}>参考をリセット</button></div>
   {recorded&&canRecord&&<p role="status" data-uds-preview-confirmed="true">参考位置を表示中・元図面へ追加しません。</p>}
   <small>画面内だけの参考。閉じると消去され、参照試験JSONにも含めません。</small>
   <details className="swd-ref-source"><summary>製品資料・未確認事項</summary>
    <dl className="drw-rows">
     <div><dt>メーカー載皿</dt><dd>230×230 mm</dd></div>
     <div><dt>メーカー目量 / 製品質量</dt><dd>10 g / 約3.9 kg</dd></div>
     <div><dt>登録モデルH168 / 資料H175</dt><dd>調整高さの差7 mm・可動未実装</dd></div>
     <div><dt>実最大占有・作業保守</dt><dd>未確認</dd></div>
     <div><dt>メーカー価格</dt><dd>未確認</dd></div>
    </dl>
    <p>登録済みモデルの参考位置だけを検討。数量・価格・通常出力・既存支持条件を変更しません。</p>
    <div className="swd-ref-links"><a href={UDS211W10_REFERENCE.manufacturerSource} target="_blank" rel="noreferrer">秤の製品資料</a><a href={UDS211W10_REFERENCE.hostSource} target="_blank" rel="noreferrer">作業台資料</a></div>
   </details>
  </div>
 </details>;
}
/** Scope changes remount blank state. No normal editor or sidecar write callback. */
export function UdsTabletopReference({doc,levelId}:{doc:FloorplanDocument;levelId:string}){
 const opened=openUdsReferenceSession(doc,levelId);
 return opened.state==='ready-for-explicit-selection'?<UdsExplicitTrial key={opened.session.sourceKey} doc={doc} session={opened.session}/>:null;
}
