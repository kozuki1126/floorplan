import {useEffect,useRef,useState} from 'react';
import type {FloorplanDocument} from '../types';
import {checkout1675ShowcaseReference} from '../lib/checkout1675ShowcaseReference';
import {acquireCheckout1675Preview,checkout1675PreviewURL} from '../lib/checkout1675ReferencePreview';
const mm=(v:readonly number[])=>v.join('×')+' mm';
const summaryStyle={boxSizing:'border-box',minHeight:44,padding:'10px 0',overflowWrap:'anywhere'} as const;
export function Checkout1675ShowcaseReference({doc,levelId}:{doc:Readonly<FloorplanDocument>;levelId:string}){
 const r=checkout1675ShowcaseReference(doc,levelId);
 if(!r)return null;
 if(r.state==='hold')return null; // outer W1800 gate already displays exact source HOLD.
 return <Checkout1675Exact key={r.sampleId} s={r.stock}/>;
}
function Checkout1675Exact({s}:{s:NonNullable<Extract<ReturnType<typeof checkout1675ShowcaseReference>,{state:'source-arithmetic-only'}>>['stock']}){
 const [show,setShow]=useState(false),[image,setImage]=useState<{kind:'ready';url:string}|{kind:'fallback'}|null>(null);
 const previewRef=useRef<HTMLDetailsElement>(null);
 useEffect(()=>{
  const element=previewRef.current;if(!show||!element)return;
  const controller=new AbortController();let acquired:string|null=null,live=true;
  const parents:HTMLDetailsElement[]=[];
  for(let p=element.parentElement;p;p=p.parentElement)if(p instanceof HTMLDetailsElement)parents.push(p);
  const exposed=()=>element.open&&parents.every(p=>p.open)&&element.isConnected;
  const close=()=>{if(!exposed()){controller.abort();setShow(false);setImage(null);}};
  const observer=new MutationObserver(close);
  for(const p of parents)observer.observe(p,{attributes:true,attributeFilter:['open']});
  if(!exposed()){close();observer.disconnect();return;}
  const url=checkout1675PreviewURL(window.location.href);
  if(!url)setImage({kind:'fallback'});
  else void acquireCheckout1675Preview(url,controller.signal).then(value=>{
   if(!live||controller.signal.aborted||!exposed()){URL.revokeObjectURL(value);return;}
   acquired=value;setImage({kind:'ready',url:value});
  }).catch(()=>{if(live&&!controller.signal.aborted)setImage({kind:'fallback'});});
  return()=>{live=false;controller.abort();observer.disconnect();if(acquired)URL.revokeObjectURL(acquired);};
 },[show]);
 return <details className="drw-result-details" data-role="checkout1675-showcase-reference" data-state="source-arithmetic-only">
  <summary style={summaryStyle} onKeyDown={e=>{if(e.code==='Space')e.stopPropagation();}}>別型番 W1675・ガラス陳列型</summary>
  <div className="drw-result">
   <header><h3>{s.sku}</h3><strong className="drw-badge">未登録・外観HOLD</strong></header>
   <p className="drw-maker-line">{s.maker}／{s.finish}</p>
   <dl className="drw-summary-grid">
    <div><dt>公称・閉モデル W×D×H</dt><dd><strong>{mm(s.nominalMm)}</strong><small>実最大未確認</small></dd></div>
    <div><dt>元仮予約 W×D</dt><dd><strong>1700×650 mm</strong><small>元需要は変更なし</small></dd></div>
    <div><dt>元−公称 W / D</dt><dd><strong>+25 / +50 mm</strong><small>W1800は −100 / +50 mm</small></dd></div>
    <div><dt>資料税抜・見積外</dt><dd><strong>{s.sourcePriceExTaxYen.toLocaleString('ja-JP')} 円</strong><small>{s.priceObservedOn}</small></dd></div>
   </dl>
   <p className="drw-warn">未配置・未充足。実占有・開閉・支持・施工・機能同等未確認。</p>
   <details ref={previewRef} open={show} onToggle={e=>{const opened=e.currentTarget.open;setShow(opened);if(!opened)setImage(null);}} className="drw-result-details" data-role="checkout1675-static-preview">
    <summary style={summaryStyle} onKeyDown={e=>{if(e.code==='Space')e.stopPropagation();}}>静止検証画像（3D操作なし）</summary>
    {show&&image?.kind==='fallback'&&<p role="status" className="drw-muted">検証画像を表示できません。寸法資料は利用できます。</p>}
    {show&&image===null&&<p role="status" className="drw-muted">検証画像を確認中…</p>}
    {show&&image?.kind==='ready'&&<figure style={{margin:'4px 0',maxWidth:'100%'}}>
     <img alt="61-142-6-3の原寸参考GLBの隔離WebGL実画像。顧客側ガラスが透ける閉モデル。外観未承認。" src={image.url} onError={()=>setImage({kind:'fallback'})} width={600} height={600} loading="lazy" style={{display:'block',width:'100%',height:'auto',maxWidth:320}}/>
     <figcaption>実WebGL静止画（SwiftShader）、原寸Near 1192tri / 5素材。通常3D・物理材質未検証、Blender外観HOLD。</figcaption>
    </figure>}
   </details>
   <details className="drw-result-details">
    <summary style={summaryStyle} onKeyDown={e=>{if(e.code==='Space')e.stopPropagation();}}>陳列内寸・資料</summary>
    <dl className="drw-rows">
     <div><dt>陳列内寸 W×D×H</dt><dd>{mm(s.displayClearMm)}</dd></div>
     <div><dt>天ガラス厚</dt><dd>5 mm（前面厚未確認）</dd></div>
     <div><dt>引出し内寸</dt><dd>{mm(s.drawerClearMm)}</dd></div>
     <div><dt>棚</dt><dd>固定1・可動2／厚23 mm</dd></div>
    </dl>
    <p className="drw-muted">スタッフ天板FL750はモデル推定。収納操作・荷重・電源・適合未確認。価格は送料・施工費別、通常積算外。</p>
    {([['製品・参考価格',s.sourceUrl],['顧客側写真',s.sourceCustomerPhoto],['スタッフ側写真',s.sourceStaffPhoto],['寸法資料',s.sourceCad]] as const).map(([t,u])=><a key={u} href={u} target="_blank" rel="noreferrer" style={{display:'flex',alignItems:'center',minHeight:44,color:'var(--accent-strong)'}}>{t}</a>)}
   </details>
  </div>
 </details>;
}
