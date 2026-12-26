/** On-demand separate reference only; no normal document/placement callbacks. */
import {useId,useLayoutEffect,useMemo,useRef,useState} from 'react';
import type {CheckoutCustomPlateContext,CheckoutCustomPlateSession,CheckoutCustomPlateDraftV1,CheckoutPlateFailure,CheckoutCustomPlateIntent} from '../lib/checkoutCustomPlateReferenceV1';
import {CHECKOUT_CUSTOM_PLATE_INTENTS,beginCheckoutCustomPlateSession,emptyCheckoutCustomPlateDraft,quoteCheckoutCustomPlateResidual} from '../lib/checkoutCustomPlateReferenceV1';
import {buildCheckoutCustomPlateReferenceArtifacts,type CheckoutCustomPlateArtifacts} from '../lib/checkoutCustomPlateReferenceSvg';
import {downloadBlob} from '../lib/exporters';
import './CheckoutCustomPlateReferenceDialog.css';
export type CheckoutCustomPlateEntryContext=Omit<CheckoutCustomPlateContext,'scopeEpoch'>;
type Ready=Extract<CheckoutCustomPlateArtifacts,{state:'ready-reference-only'}>;
const mm=(x:number)=>String(x/10);
const signed=(x:number|null)=>x===null?'未確認':x===0?'0':x<0?'−'+mm(-x):'+'+mm(x);
const fields=[['width','特寸幅 W'],['depth','奥行 D'],['topFl','天板上端 FL'],['thickness','厚さ T'],['leftMargin','左端余白'],['rightMargin','右端余白']] as const;
const fieldLabel=(f:CheckoutPlateFailure['field'])=>fields.find(x=>x[0]===f)?.[1]??({seamScenario:'継ぎ目',alternateJointEach:'別設計の継ぎ目',designIntent:'設計目的',end:'参考位置',depthAlignment:'参考位置',schemaVersion:'入力'} as const)[f as 'seamScenario'|'alternateJointEach'|'designIntent'|'end'|'depthAlignment'|'schemaVersion']??'入力';
function failureText(r:CheckoutPlateFailure){
 if(r.state==='hold-stale'||r.state==='not-applicable')return '元予約が変更されたため、参考図を確定できません。';
 if(r.issue==='width-must-equal-explicit-whole-residual')return '特寸幅を、明示した継ぎ目・端余白の残幅と一致させてください。';
 if(r.issue==='no-positive-whole-end-residual')return '正の残幅がありません。特寸板は作成しません。';
 if(r.issue==='depth-or-center-grid')return '奥行は元枠内・中央配置の両端が0.1 mm精度となる数値を入力してください。';
 if(r.issue==='positive-thickness-and-top')return '厚さは1 mm以上で、天板上端FL以下にしてください。';
 if(r.issue==='top-above-source-design-height')return '天板上端FLが元の設計高さを超えています。';
 return fieldLabel(r.field)+(r.state==='incomplete'?'を明示してください。':'を確認してください。数値は0.1 mm単位です。');
}
/** Synchronous revalidation against exact live source and explicitly reviewed recipe.
 * Only this separate reference SVG is passed to the save port. */
export function saveCheckoutCustomPlateReference(c:CheckoutCustomPlateContext,s:CheckoutCustomPlateSession,d:CheckoutCustomPlateDraftV1,reviewedRecipeJson:string,save:(blob:Blob,file:string)=>void=downloadBlob){
 const r=buildCheckoutCustomPlateReferenceArtifacts(c,s,d);
 if(r.state!=='ready-reference-only')return {ok:false as const,message:failureText(r)};
 if(r.recipeJson!==reviewedRecipeJson)return {ok:false as const,message:'入力が変更されました。参考図を再確認してください。'};
 try{save(new Blob([r.svg],{type:'image/svg+xml;charset=utf-8'}),'custom-checkout-plate-reference.svg');return {ok:true as const,message:'参考SVGの保存を開始しました。'};}
 catch{return {ok:false as const,message:'参考SVGの保存を開始できませんでした。'};}
}
type DialogProps={context:CheckoutCustomPlateContext;session:CheckoutCustomPlateSession;opener:HTMLButtonElement;onClose:()=>void};
/** Native traversal owns interior focus transitions. Only wrap the two boundaries
 * so keyboard focus does not leave this explicit reference dialog for browser chrome. */
export function customPlateTabBoundary<T>(active:T|null,orderedStops:readonly T[],backwards:boolean,heading:T|null):T|null{
 if(orderedStops.length===0||active===null)return null;
 const first=orderedStops[0],last=orderedStops[orderedStops.length-1];
 if(backwards&&(active===first||active===heading))return last;
 if(!backwards&&active===last)return first;
 return null;
}
function CustomPlateDialog({context,session,opener,onClose}:DialogProps){
 const id=useId(),node=useRef<HTMLDialogElement>(null),heading=useRef<HTMLHeadingElement>(null);
 const [draft,setDraft]=useState<CheckoutCustomPlateDraftV1>(emptyCheckoutCustomPlateDraft);
 const [reviewed,setReviewed]=useState<Ready|null>(null);
 const [notice,setNotice]=useState<{error:boolean;text:string}|null>(null);
 const live=useRef({context,session,draft,reviewed,onClose});live.current={context,session,draft,reviewed,onClose};
 useLayoutEffect(()=>{
  const el=node.current;if(!el)return;
  try{if(document.querySelector('dialog[open]')){live.current.onClose();return;}el.showModal();heading.current?.focus({preventScroll:true});}
  catch{live.current.onClose();return;}
  return()=>{if(el.open)el.close();if(!document.querySelector('dialog[open]')){
    if(opener.isConnected&&!opener.disabled&&opener.getClientRects().length>0)opener.focus({preventScroll:true});
    else document.querySelector<HTMLElement>('.workspace')?.focus({preventScroll:true});
  }};
 },[opener]);
 const quote=useMemo(()=>quoteCheckoutCustomPlateResidual(context,session,draft),[context,session,draft]);
 function set<K extends keyof CheckoutCustomPlateDraftV1>(key:K,value:CheckoutCustomPlateDraftV1[K]){
  setDraft(previous=>({...previous,[key]:value}));setReviewed(null);setNotice(null);
 }
 function preview(){
  const cur=live.current,r=buildCheckoutCustomPlateReferenceArtifacts(cur.context,cur.session,cur.draft);
  if(r.state!=='ready-reference-only'){setReviewed(null);setNotice({error:true,text:failureText(r)});return;}
  setReviewed(r);setNotice({error:false,text:'参考図を作成しました。通常図面は変更していません。'});
 }
 function save(){
  const cur=live.current;if(!cur.reviewed)return;
  const r=saveCheckoutCustomPlateReference(cur.context,cur.session,cur.draft,cur.reviewed.recipeJson);
  if(!r.ok)setReviewed(null);setNotice({error:!r.ok,text:r.message});
 }
 return <dialog ref={node} className="custom-plate-reference-dialog" aria-labelledby={id+'-heading'} aria-describedby={id+'-scope'} onCancel={e=>{e.preventDefault();onClose();}} onKeyDown={e=>{
   e.stopPropagation();
   if(e.key!=='Tab'||e.altKey||e.ctrlKey||e.metaKey||e.defaultPrevented)return;
   const el=e.currentTarget,active=el.ownerDocument.activeElement;
   const stops=Array.from(el.querySelectorAll<HTMLElement>('select,input,button')).filter(item=>item.tabIndex>=0&&!item.matches(':disabled')&&item.getClientRects().length>0);
   const target=customPlateTabBoundary<Element>(active,stops,e.shiftKey,heading.current);
   if(target instanceof HTMLElement){e.preventDefault();target.focus();}
  }}>
  <header className="custom-plate-heading"><h2 id={id+'-heading'} ref={heading} tabIndex={-1}>特寸天板・設計参考</h2>
   <p id={id+'-scope'}>非商品／支持・接続・施工未確認。特寸価格未確認・見積外。通常配置は変更しません。</p></header>
  <div className="custom-plate-body">
   <div className="custom-plate-form" aria-label="明示設計入力">
    <label>設計目的<select aria-label="設計目的" value={draft.designIntent} onChange={e=>set('designIntent',e.currentTarget.value as CheckoutCustomPlateIntent|'')}>
     <option value="">選択してください</option>{Object.entries(CHECKOUT_CUSTOM_PLATE_INTENTS).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
    <label>継ぎ目の仮定<select aria-label="継ぎ目の仮定" value={draft.seamScenario} onChange={e=>set('seamScenario',e.currentTarget.value as CheckoutCustomPlateDraftV1['seamScenario'])}>
     <option value="">選択してください</option><option value="source-assumption">既存の寸法比較（仮定）</option><option value="designer-explicit">別の設計値（明示）</option></select></label>
    {draft.seamScenario==='designer-explicit'&&<label>継ぎ目／箇所 mm<input aria-label="別設計の継ぎ目 mm" inputMode="decimal" value={draft.alternateJointEach} onChange={e=>set('alternateJointEach',e.currentTarget.value)}/></label>}
    <div className="custom-plate-residual" role="status" data-role="custom-plate-residual-quote">
     {quote.state==='quote-only'?<>既存比較の残幅 {mm(quote.sourceResidual10)} mm<br/><strong>明示条件の残幅 {signed(quote.maximumResidual10)} mm</strong>{!quote.positive&&<span className="custom-plate-warning"> ／ 参考板作成不可</span>}</>:<>継ぎ目・左右端余白を明示すると残幅を計算します。</>}
    </div>
    <div className="custom-plate-number-grid">{fields.map(([key,label])=><label key={key}>{label} mm<input aria-label={label+' mm'} inputMode="decimal" value={draft[key]} onChange={e=>set(key,e.currentTarget.value)}/></label>)}</div>
    <label>参考位置<select aria-label="参考位置" value={draft.end==='right'&&draft.depthAlignment==='center'?'right-center':''} onChange={e=>{const yes=e.currentTarget.value==='right-center';setDraft(p=>({...p,end:yes?'right':'',depthAlignment:yes?'center':''}));setReviewed(null);setNotice(null);}}>
      <option value="">選択してください</option><option value="right-center">右端・奥行中央（参考）</option></select></label>
    <small>全て明示入力・0.1 mm。幅は正の残幅と一致させます。</small>
    <button className="secondary" type="button" onClick={preview}>参考図を確認</button>
    {notice&&<p className={notice.error?'custom-plate-warning':''} role={notice.error?'alert':'status'}>{notice.text}</p>}
   </div>
   <div className="custom-plate-preview" aria-label="独立参考図" data-role="custom-plate-preview">
    {reviewed?<>
     <p data-role="custom-plate-ready-dimensions"><strong>W {mm(reviewed.recipe.designer.width10)} × D {mm(reviewed.recipe.designer.depth10)} × T {mm(reviewed.recipe.designer.thickness10)} mm</strong><br/>上端 FL {mm(reviewed.recipe.reference.topFl10)}／下端 FL {mm(reviewed.recipe.reference.bottomFl10)} mm</p>
     <p data-role="custom-plate-source-height-warning" className="custom-plate-warning">B 作業天板資料 FL {reviewed.recipe.source.stock.find(q=>q.key==='B')!.staffFl10===null?'未確認':mm(reviewed.recipe.source.stock.find(q=>q.key==='B')!.staffFl10!)} ／ 登録外形H {reviewed.recipe.source.stock.find(q=>q.key==='B')!.modelEnvelopeTop10===null?'未確認':mm(reviewed.recipe.source.stock.find(q=>q.key==='B')!.modelEnvelopeTop10!)} mm<br/>資料差 {signed(reviewed.recipe.reference.staffPlaneDifferences10.find(q=>q.key==='B')!.difference10)} ／ 登録外形差 {signed(reviewed.recipe.reference.bEnvelopeTopDifference10)} mm。既製品の加工・調整指示ではありません。</p>
     <img alt="特寸天板の原寸算術参考図。支持・接続・施工未確認。" src={'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(reviewed.svg)}/>
     </>:<p>明示した寸法から独立参考図を作成します。既製品の配置・数量・費用は変更しません。</p>}
   </div>
  </div>
  <footer className="custom-plate-actions"><button className="secondary" type="button" onClick={save} disabled={!reviewed}>参考SVG保存</button><button className="secondary" type="button" onClick={onClose}>閉じる</button></footer>
 </dialog>;
}
export function CheckoutCustomPlateReferenceEntry({context}: {context:CheckoutCustomPlateEntryContext}){
 const epoch=useRef(0);
 const [open,setOpen]=useState<{session:CheckoutCustomPlateSession;opener:HTMLButtonElement}|null>(null);
 const eligible=useMemo(()=>beginCheckoutCustomPlateSession({...context,scopeEpoch:0}).state==='ready-session',[context.document,context.visible,context.activeLevelId,context.selectedGapKey]);
 const current=open!==null&&eligible&&open.session.document===context.document&&open.session.activeLevelId===context.activeLevelId&&open.session.selectedGapKey===context.selectedGapKey;
 useLayoutEffect(()=>{if(open&&!current){epoch.current++;setOpen(null);}},[open,current]);
 if(!eligible)return null;
 const begin=(opener:HTMLButtonElement)=>{
  if(document.querySelector('dialog[open]'))return;
  const a=beginCheckoutCustomPlateSession({...context,scopeEpoch:++epoch.current});
  if(a.state==='ready-session')setOpen({session:a.session,opener});
 };
 return <><button className="secondary custom-plate-entry" type="button" onClick={e=>begin(e.currentTarget)}>特寸天板を検討</button>
  {current&&open&&<CustomPlateDialog context={{...context,scopeEpoch:open.session.scopeEpoch}} session={open.session} opener={open.opener} onClose={()=>setOpen(null)}/>}</>;
}
