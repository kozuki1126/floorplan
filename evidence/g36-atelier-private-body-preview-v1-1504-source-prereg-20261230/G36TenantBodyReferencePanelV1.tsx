import {useEffect,useRef,useState} from 'react';
import {G36_DIMENSIONS_V1,openG36,g36Current,closeG36,previewG36,type G36Scope,type G36Read,type G36Lease} from '../lib/g36TenantBodyReferenceV1';
type Inputs={native:Uint8Array;archive:Uint8Array};
type Props={enabled?:boolean;bound:G36Scope;readCurrent:G36Read;loadInputs:(signal:AbortSignal)=>Promise<Inputs>};
const controls={minHeight:44,maxWidth:'100%'} as const;
/** Dormant isolated reference only; no normal App import/export/placement callbacks. */
export function G36TenantBodyReferencePanelV1({enabled=false,bound,readCurrent,loadInputs}:Props){
 const [lease,setLease]=useState<G36Lease|null>(null),[choice,setChoice]=useState<0|2|null>(null),[pending,setPending]=useState(false),[notice,setNotice]=useState('');
 const held=useRef<G36Lease|null>(null),abort=useRef<AbortController|null>(null),generation=useRef(0),mounted=useRef(false),active=useRef(enabled);
 active.current=enabled&&bound.scope.enabled&&bound.document.project.id==='fiction-atelier-facility-reference-v1';
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;generation.current++;abort.current?.abort();if(held.current)closeG36(held.current);held.current=null;};},[]);
 const valid=enabled&&bound.scope.enabled&&lease&&g36Current(lease,readCurrent);
 const result=valid&&lease&&choice!==null?previewG36(lease,choice,readCurrent):null;
 const clear=()=>{generation.current++;abort.current?.abort();abort.current=null;if(held.current)closeG36(held.current);held.current=null;setLease(null);setChoice(null);setPending(false);setNotice('');};
 useEffect(()=>{if(!active.current&&mounted.current)clear();else if(lease&&!g36Current(lease,readCurrent)){clear();setNotice('参照期限切れ。再照合してください。');}},[enabled,bound,lease,readCurrent]);
 if(!enabled||!bound.scope.enabled||bound.document.project.id!=='fiction-atelier-facility-reference-v1')return null;
 const load=async()=>{
  clear();const anchor={...bound,scope:Object.freeze({...bound.scope})};const g=generation.current,a=new AbortController();abort.current=a;setPending(true);
  const still=()=>mounted.current&&active.current&&generation.current===g&&!a.signal.aborted;
  try{const input=await loadInputs(a.signal);if(!still())return;
   const opened=await openG36(input,anchor,readCurrent,still,true);
   if(!still()){if(opened.ok)closeG36(opened.lease);return;}
   if(!opened.ok){setNotice('原本・現状照合HOLD');return;}
   held.current=opened.lease;setLease(opened.lease);
  }catch{if(still())setNotice('原本取得HOLD');}
  finally{if(still()){setPending(false);abort.current=null;}}
 };
 return <section aria-label="G36 入口什器原本・寸法比較" data-role="g36-tenant-body-reference-private-v1">
  <h4>入口什器 G36（未登録・対象源限定）</h4>
  <p>公称 270×173×1517 / 原モデル 270×173.17×1517 mm。奥行差0.17 mm（倍率補正なし）。</p>
  <p>外観・固定・配線・防犯効果・有効幅・共用域利用・防火は未評価。数量・価格・正本は未反映。</p>
  {!valid&&<button type="button" style={controls} disabled={pending} onClick={()=>void load()}>{pending?'原本照合中…':'原本3LODを照合'}</button>}
  {notice&&<p role="status">{notice}</p>}{lease&&!valid&&<p role="status">参照期限切れ。再照合してください。</p>}
  {valid&&lease&&<>
   <p role="status">{lease.lods.map(l=>l.lod.toUpperCase()+' '+l.triangles+'tri').join(' / ')} 原本一致（描画・登録ではない）</p>
   <div role="group" aria-label="任意比較例">
    <button type="button" style={controls} aria-pressed={choice===0} onClick={()=>setChoice(0)}>0体　原本参照</button>
    <button type="button" style={controls} aria-pressed={choice===2} onClick={()=>setChoice(2)}>2体　仮の外形比較</button>
   </div>
   {result&&<>
    <svg role="img" aria-label="入口周辺参考。静止AABB矩形のみ。通路・防犯の証明ではない" viewBox="2800 9800 2800 1400" style={{width:'100%',maxWidth:420}}>
     <rect x="2800" y="9800" width="2800" height="1400" fill="#f5f8f5"/>
     <rect x="2800" y="10800" width="2800" height="400" fill="#ddd8ca"/>
     <rect x="2800" y="10740" width="200" height="120" fill="#506362"/>
     <rect x="5400" y="10740" width="200" height="120" fill="#506362"/>
     <line x1="3000" y1="10800" x2="5400" y2="10800" stroke="#7a6c50" strokeDasharray="48 24" strokeWidth="10"/>
     {result.bodies.map((b,i)=><rect key={i} x={b.box[0]} y={b.box[1]} width={b.box[2]-b.box[0]} height={b.box[3]-b.box[1]} fill="#bd9260" stroke="#875d2a" strokeWidth="10"/>)}
    </svg>
    <p>名目開口 2400 mm / 外形間差 {result.nominalRawBodyGapMm} mm（実有効通路幅ではない）</p>
    {result.choice===2&&<p>原本入口ゾーン内に各外形が入る参考。壁内面まで各220 mm、共用境界まで各280 mm。両側現有13什器と外接矩形の交差なし。</p>}
   </>}
   {choice!==null&&!result&&<p role="status">比較HOLD：現状と原本が一致しません。</p>}
   <button type="button" style={controls} onClick={clear}>参考を終了</button>
  </>}
 </section>;
}
