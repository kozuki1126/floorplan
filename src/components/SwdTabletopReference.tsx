import {useState} from 'react';
import type {FloorplanDocument} from '../types';
import {SWD15A_REFERENCE,openSwdReferenceSession,evaluateSwdReference,type SwdReferenceSession,type SwdReferenceInput,type SwdReferencePose,type SwdReferenceResult} from '../lib/swd15aTabletopReference';
import './SwdTabletopReference.css';

type Fields=Readonly<{u:string;v:string;angle:string}>;
const blank:Fields={u:'',v:'',angle:''};
const mm=(n:number)=>new Intl.NumberFormat('ja-JP',{maximumFractionDigits:1}).format(n);
const exactDecimal=(value:string)=>/^-?\d+(?:\.\d+)?$/.test(value)?Number(value):NaN;
export function parseSwdReferenceFields(fields:Fields):SwdReferencePose|null{
 if(!fields.u||!fields.v||!fields.angle)return null;
 const uMm=exactDecimal(fields.u),vMm=exactDecimal(fields.v),rotationDeg=exactDecimal(fields.angle);
 return {uMm,vMm,rotationDeg};
}
const diagnosticText={
 'outside-deck':'天板参考外形から突出',
 'authored-envelope-conflict':'図上の外形干渉あり',
 'authored-envelope-unknown':'図上の高さ・形状未確認',
 'no-positive-overlap-in-authored-envelope':'図上の正の外形重複なし',
} as const;
function Preview({result}:{result:SwdReferenceResult}){
 const g=result.state==='reference-only'?result.geometry:null;
 const candidate=g?.hostLocalCornersMm.map(p=>p.x+','+p.y).join(' ');
 return <figure className="swd-ref-diagram">
  <svg viewBox="-45 -45 1890 690" role="img" aria-label="作業台の局所平面模式図、黄破線は保守参考外形。実位置や施工離隔ではありません。">
   <rect x={0} y={0} width={1800} height={600} className="swd-ref-deck" vectorEffect="non-scaling-stroke"/>
   <path d="M0 0h75 M0 0v75" className="swd-ref-origin" vectorEffect="non-scaling-stroke"/>
   {candidate&&<polygon data-swd-model-outline="conservative" points={candidate} className="swd-ref-outline" vectorEffect="non-scaling-stroke"/>}
  </svg>
  <figcaption>左上基準 U→・V↓　灰：天板　黄破線：参考外形</figcaption>
 </figure>;
}
export function SwdTabletopResult({result}:{result:SwdReferenceResult}){
 if(result.state!=='reference-only')return <p role="status" data-swd-status={result.reason}>{result.reason==='stale-session'?'元図面が変わりました。開き直してください。':result.reason==='host-not-selected'?'作業台を明示選択してください。':'U・V・回転を入力（0.1 mm / 0.1°単位）'}</p>;
 const g=result.geometry;
 return <div data-swd-status={result.diagnostics} className="swd-ref-result">
  <strong role="status" className={result.diagnostics==='no-positive-overlap-in-authored-envelope'?'swd-ref-neutral':'swd-ref-warning'}>{diagnosticText[result.diagnostics]}（参考のみ）</strong>
  <dl className="swd-ref-numbers">
   <div><dt>天板余幅 左 / 右</dt><dd>{g.marginsMm.slice(0,2).map(mm).join(' / ')} mm</dd></div>
   <div><dt>天板余奥行 上 / 下</dt><dd>{g.marginsMm.slice(2).map(mm).join(' / ')} mm</dd></div>
   <div><dt>参考FL 下端 / 上端</dt><dd>{mm(g.bottomFlMm)} / {mm(g.topFlMm.conservative)} mm</dd></div>
   <div><dt>干渉 / 不明</dt><dd>{result.conflicts.length} / {result.unknowns.length} 件</dd></div>
  </dl>
  <small>天板矩形の差寸法。作業・保守離隔ではありません。図の表示範囲外は数値で確認。</small>
  {!!(result.conflicts.length||result.unknowns.length)&&<details><summary>図上干渉・未確認の内訳</summary><ul>{result.conflicts.map(id=><li key={'conflict:'+id}>干渉：{id}</li>)}{result.unknowns.map(id=><li key={'unknown:'+id}>未確認：{id}</li>)}</ul></details>}
 </div>;
}
function SwdExplicitTrial({doc,session}:{doc:FloorplanDocument;session:SwdReferenceSession}){
 const [host,setHost]=useState(''),[fields,setFields]=useState<Fields>(blank),[ack,setAck]=useState(false),[recorded,setRecorded]=useState(false);
 const input:SwdReferenceInput={selectedHostId:host||null,pose:parseSwdReferenceFields(fields),acknowledgedReferenceOnly:ack};
 const evaluate=()=>evaluateSwdReference(doc,session.sourceLevelId,session,input);
 const result=evaluate();
 const enabled=host===session.eligibleHostId;
 const canRecord=result.state==='reference-only'&&result.mayRecordReference;
 function reset(){setHost('');setFields(blank);setAck(false);setRecorded(false);}
 function changeHost(value:string){setHost(value);setFields(blank);setAck(false);setRecorded(false);}
 function changeField(key:keyof Fields,value:string){setFields(v=>({...v,[key]:value}));setAck(false);setRecorded(false);}
 function centerExample(){if(!enabled)return;setFields({u:'900',v:'300',angle:'0'});setAck(false);setRecorded(false);}
 function confirmReferenceOnly(){const check=evaluate();if(check.state==='reference-only'&&check.mayRecordReference)setRecorded(true);}
 return <details className="swd-ref" data-role="swd-tabletop-reference">
  <summary>SWD15A・作業台上の参考配置</summary>
  <div className="swd-ref-content">
   <div className="swd-ref-dims">
    <span>公称 W×D×H・有効{SWD15A_REFERENCE.effectiveLitres}L｜レバー式 <strong>330×355×550</strong> mm</span>
    <span>保守参考外形 <strong>379×378×560</strong> mm</span>
   </div>
   <p className="swd-ref-warning">実支持・荷重・温度・給排水・施工未確認。元要件は未配置のまま。</p>
   <div className="swd-ref-task"><div className="swd-ref-editor"><label>作業台（明示選択）<select aria-label="SWD15A 参考作業台" value={host} onChange={e=>changeHost(e.currentTarget.value)}>
    <option value="">選択してください</option><option value={session.eligibleHostId}>TRE-WT-180NB　1800×600×850 mm</option>
   </select></label>
   <fieldset disabled={!enabled} className="swd-ref-fields">
    <legend>天板上の中心・回転（mm / 度）</legend>
    <div className="swd-ref-inputgrid">
     {(['u','v','angle'] as const).map(key=><label key={key}>{key==='u'?'U 幅方向':key==='v'?'V 奥行方向':'回転°'}<input inputMode="decimal" aria-label={key==='u'?'SWD15A 局所中心U mm':key==='v'?'SWD15A 局所中心V mm':'SWD15A 回転 度'} value={fields[key]} onChange={e=>changeField(key,e.currentTarget.value)}/></label>)}
     <button type="button" onClick={centerExample}>中央例を入力</button>
    </div>
   </fieldset></div><div className="swd-ref-preview">
   <Preview result={result}/>
   <SwdTabletopResult result={result}/></div></div>
   <label className="swd-ref-ack"><input type="checkbox" checked={ack} disabled={result.state!=='reference-only'||result.diagnostics!=='no-positive-overlap-in-authored-envelope'} onChange={e=>{setAck(e.currentTarget.checked);setRecorded(false);}}/>参考位置のみを確認（実支持・施工未承認）</label>
   <div className="swd-ref-actions"><button type="button" className="drw-primary" disabled={!canRecord||recorded} onClick={confirmReferenceOnly}>画面内の参考位置を確定</button><button type="button" onClick={reset}>参考をリセット</button></div>
   {recorded&&canRecord&&<p role="status" data-swd-preview-confirmed="true">参考位置を表示中・未登録。元図面には追加しません。</p>}
   <small>この画面内だけの参考。閉じると消去され、参照試験JSONにも含めません。</small>
   <details className="swd-ref-source"><summary>原図・寸法差・未確認事項</summary>
    <dl className="drw-rows"><div><dt>CAD投影 W×D×H</dt><dd>378.98×377.5×559 mm</dd></div><div><dt>保守参考−公称</dt><dd>+49 / +23 / +10 mm</dd></div><div><dt>メーカー実最大外形</dt><dd>未確認（コード・ホース等を含まない）</dd></div><div><dt>実製品の写真・取扱説明書</dt><dd>型番一致の正式資料未確認</dd></div><div><dt>作業台・支持</dt><dd>公称1800×600×850 mm／荷重・支持未確認</dd></div></dl>
    <p>原寸候補は通常登録していません。数量・価格・通常出力・既存支持条件は変更しません。</p>
    <div className="swd-ref-links"><a href={SWD15A_REFERENCE.drawing} target="_blank" rel="noreferrer">SWD15A 寸法図</a><a href={SWD15A_REFERENCE.product} target="_blank" rel="noreferrer">製品資料</a><a href={SWD15A_REFERENCE.catalogue} target="_blank" rel="noreferrer">機能カタログ</a><a href={SWD15A_REFERENCE.hostSource} target="_blank" rel="noreferrer">作業台資料</a></div>
   </details>
  </div>
 </details>;
}
/** Mount only on an explicitly verified original source. Exact scope changes remount
 * blank state; stale parent must unmount. Never accepts a normal-editor callback. */
export function SwdTabletopReference({doc,levelId}:{doc:FloorplanDocument;levelId:string}){
 const opened=openSwdReferenceSession(doc,levelId);
 return opened.state==='ready-for-explicit-selection'?<SwdExplicitTrial key={opened.session.sourceKey} doc={doc} session={opened.session}/>:null;
}
