import {useEffect,useState,type RefObject} from 'react';
import {CatalogThumbnailAcquisition,THUMBNAIL_EXPECTED_NEAR,type ThumbnailRowState} from '../lib/catalogThumbnailAcquisition';
import {CATALOG_THUMBNAIL_MANIFEST} from '../lib/catalogThumbnailManifest';
import {browserThumbnailAdapters} from '../lib/catalogThumbnailBrowserAdapter';
/** One controller for the single Inspector catalog. Browser clipping is observed by
 * viewport root (including scroll container clipping), not the list's full scrollbox.
 * No observer/network on file://, SSR or unsupported browsers. */
export function useCatalogThumbnails(detailsRef:RefObject<HTMLDetailsElement|null>,listRef:RefObject<HTMLDivElement|null>){
 const [rows,setRows]=useState<ReadonlyMap<string,ThumbnailRowState>>(()=>new Map());
 useEffect(()=>{
  const details=detailsRef.current,list=listRef.current;
  if(!details||!list||!['http:','https:'].includes(location.protocol)||typeof IntersectionObserver!=='function'||typeof MutationObserver!=='function'||!globalThis.crypto?.subtle||typeof createImageBitmap!=='function')return;
  let disposed=false;
  const controller=new CatalogThumbnailAcquisition(location.href,CATALOG_THUMBNAIL_MANIFEST,browserThumbnailAdapters((key,state)=>{
   if(disposed)return;
   setRows(old=>{const next=new Map(old);if(state.kind==='ready'&&details.open)next.set(key,state);else next.delete(key);return next;});
  }));
  const tracked=new Map<HTMLButtonElement,{id:string;visible:boolean}>();
  function visibleButton(b:HTMLButtonElement){return b.isConnected&&b.getClientRects().length>0&&getComputedStyle(b).visibility==='visible'&&!b.closest('[inert],[hidden],[aria-hidden="true"]');}
  function update(b:HTMLButtonElement){const r=tracked.get(b);if(!r)return;const real=details!.open&&visibleButton(b);controller.updateRow(r.id,r.id,real&&r.visible,real&&document.activeElement===b);}
  const observer=new IntersectionObserver(entries=>{for(const e of entries){const b=e.target as HTMLButtonElement,r=tracked.get(b);if(!r)continue;r.visible=e.isIntersecting&&e.intersectionRect.width>0&&e.intersectionRect.height>0;update(b);}},{root:null,threshold:0});
  function sync(){
   const open=details!.open;
   controller.setCatalogOpen(open);
   if(!open){observer.disconnect();tracked.clear();return;}
   const current=new Map<string,HTMLButtonElement>();
   for(const b of list!.querySelectorAll<HTMLButtonElement>('button[data-asset-preset]')){
    const id=b.dataset.assetPreset??'';if(!Object.prototype.hasOwnProperty.call(THUMBNAIL_EXPECTED_NEAR,id))continue;
    // Duplicate ID cannot acquire a shared row identity.
    if(current.has(id)){controller.setCatalogOpen(false);observer.disconnect();tracked.clear();return;}current.set(id,b);
   }
   for(const [b,r] of tracked)if(current.get(r.id)!==b){observer.unobserve(b);tracked.delete(b);controller.releaseRow(r.id);}
   for(const [id,b] of current){if(!tracked.has(b)){tracked.set(b,{id,visible:false});observer.observe(b);}update(b);}
  }
  // Fresh rows after filtering, not hidden prefetch. Mutation callback only observes
  // DOM child/identity changes and details open attribute; image insert can be inert sync.
  const mutation=new MutationObserver(sync);
  mutation.observe(list,{childList:true,subtree:true,attributes:true,attributeFilter:['data-asset-preset']});
  mutation.observe(details,{attributes:true,attributeFilter:['open']});
  details.addEventListener('toggle',sync);list.addEventListener('focusin',sync);list.addEventListener('focusout',sync);
  sync();
  return()=>{disposed=true;controller.dispose();observer.disconnect();mutation.disconnect();details.removeEventListener('toggle',sync);list.removeEventListener('focusin',sync);list.removeEventListener('focusout',sync);};
 },[detailsRef,listRef]);
 return rows;
}
/** Decorative local static illustration; existing explicit parent ARIA/name unchanged. */
export function CatalogThumbnail({state,presetId}:{state:ThumbnailRowState|undefined;presetId:string}){
 if(state?.kind!=='ready'||state.presetId!==presetId||!Object.prototype.hasOwnProperty.call(THUMBNAIL_EXPECTED_NEAR,presetId)||!state.url.startsWith('blob:'))return null;
 return <img data-catalog-thumbnail={presetId} src={state.url} width={48} height={48} alt="" aria-hidden="true" title="登録Nearの参考図（外観未確認）" draggable={false}/>;
}
