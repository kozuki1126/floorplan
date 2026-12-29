import {useEffect,useRef,useState,type CSSProperties} from 'react';
import type {ArchiveReadScope,ArchiveScopeReader,ArchiveReferenceLease} from '../lib/archiveGeneratedReferenceSourceV1';
import {canRequestBL031PlanComparison,issueBL031PlanComparison,isBL031PlanComparisonCurrent,type BL031PlanComparison} from '../lib/archiveBL031PlanComparisonV1';
const control:CSSProperties={minHeight:44,width:'100%',boxSizing:'border-box',minWidth:0};
type Props={scope:ArchiveReadScope;readScope:ArchiveScopeReader;lease:ArchiveReferenceLease};
/** V3-only build-time legacy seam receives the live archive lease; no direct
 * app context, design mutation or model loader. */
export function ArchiveBL031PlanComparisonCardV1({scope,readScope,lease}:Props){
 const [entry,setEntry]=useState<BL031PlanComparison|null>(null),[pending,setPending]=useState(false),[hold,setHold]=useState(false);
 const seq=useRef(0),latest=useRef({scope,readScope,lease});latest.current={scope,readScope,lease};
 useEffect(()=>{setEntry(null);setPending(false);setHold(false);return()=>{seq.current++;};},[scope.owner,scope.present,scope.levelId,scope.replacementEpoch,scope.levelGeneration,scope.modeGeneration,scope.mode,scope.enabled,lease]);
 const eligible=canRequestBL031PlanComparison(scope,readScope,lease);
 const visible=eligible&&entry&&isBL031PlanComparisonCurrent(entry,scope,readScope,lease)?entry:null;
 if(!eligible)return null;
 const cancel=()=>{seq.current++;setEntry(null);setPending(false);setHold(false);};
 const request=async()=>{
  const n=++seq.current;setEntry(null);setHold(false);setPending(true);
  const next=await issueBL031PlanComparison(scope,readScope,lease);
  const now=latest.current;if(seq.current!==n)return;
  if(!canRequestBL031PlanComparison(now.scope,now.readScope,now.lease)){setPending(false);setEntry(null);return;}
  setPending(false);
  if(next&&isBL031PlanComparisonCurrent(next,now.scope,now.readScope,now.lease))setEntry(next);
  else setHold(true);
 };
 return <section aria-label="未配置ショーケースの寸法参考" data-role="archive-bl031-plan-comparison-v1" style={{display:'grid',gap:4,minWidth:0,overflowWrap:'anywhere',borderTop:'1px solid var(--line)',paddingTop:6}}>
  {!visible&&<button type="button" style={control} disabled={pending} onClick={()=>void request()}>{pending?'設計参考を照合中…':'旧予約と閉鎖外形を比較（参考）'}</button>}
  {pending&&<button type="button" style={control} onClick={cancel}>比較を中止</button>}
  {hold&&!visible&&<p role="status" style={{margin:0}}>設計正本の一致を確認できません（HOLD）</p>}
  {visible&&<ArchiveBL031PlanComparisonReadoutV1 scope={scope} readScope={readScope} lease={lease} comparison={visible} onClose={cancel}/>}
 </section>;
}

/** Shared exact result markup, independently testable by SSR. The opaque result is
 * revalidated against the live scope and exact lease before every render. */
export function ArchiveBL031PlanComparisonReadoutV1({scope,readScope,lease,comparison,onClose}:Props&{comparison:BL031PlanComparison;onClose:()=>void}){
 if(!isBL031PlanComparisonCurrent(comparison,scope,readScope,lease))return null;
 return <>
   <strong>未配置の設計参考（編集後）</strong>
   <span>製品 W900 × D493 × H1000 mm</span>
   <span>正本内予約 W1000 × D650 mm</span>
   <strong style={{color:'var(--warn)'}}>外観・設置・作業動線 HOLD</strong>
   <details><summary style={{minHeight:44,boxSizing:'border-box'}}>寸法根拠・未確認条件</summary>
    <p>元サンプルを編集した配置です。予約状態は未配置のまま。</p>
    <p>現正本内の予約：X300／Y4500／W1000／D650 mm。旧台帳の予約：X300／Y3850／W1000／D650 mm（別の歴史記録）。</p>
    <p>閉鎖外形の中央比較：X350／Y4578.5 mm。寸法差は合計 W100／D157 mm、90°・270°では奥行が250 mm超過。設置余裕ではありません。</p>
    <p>0°の後方投影は厨房側の壁面まで1283.5 mmですが、直線上は壁であり開口へ接続する作業経路は未検証です。この比較は衝突・通風・点検・給排水・電源・床支持・衛生・設置可能性の承認ではありません。</p>
    <p>実際の見積、施工条件、動作、製品の外観は未確認。元台帳の参考価格を見積へ反映しません。</p>
    <a href="https://www.sdrs.inc/product/showcase/sprati0000000eec-att/TSR-B090XB.pdf" target="_blank" rel="noreferrer noopener">メーカー外形資料</a>
   </details>
   <button type="button" style={control} onClick={onClose}>寸法参考を閉じる</button>
  </>;
}
