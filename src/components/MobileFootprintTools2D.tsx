import {useId,useRef,useState,type KeyboardEvent,type ReactNode} from 'react';

/** Responsive presentation only. Desktop children are display:contents;
 * mobile keeps the same button instances and callbacks, never hides an active
 * authored draft/shell edit. The disclosure state is session local. */
export function mobileFootprintToolsExpanded(manual:boolean,active:boolean):boolean{return manual||active;}
export function MobileFootprintTools2D({active,children}:{active:boolean;children:ReactNode}){
 const [manual,setManual]=useState(false);
 const id=useId(),trigger=useRef<HTMLButtonElement>(null);
 const expanded=mobileFootprintToolsExpanded(manual,active);
 const mobile=()=>!!trigger.current?.getClientRects().length;
 function handleKey(event:KeyboardEvent<HTMLElement>){
  if(!mobile())return;
  if(event.key===' '||event.code==='Space'){event.stopPropagation();return;} // native button click, not global plan pan
  if(event.key==='Escape'&&manual&&!active){
   event.preventDefault();event.stopPropagation();setManual(false);trigger.current?.focus({preventScroll:true});
  }
 }
 return <>
  <button ref={trigger} type="button" className="icon-tool mobile-footprint-tools-trigger"
   aria-label={active?'外形編集中：外形編集ツール表示中':expanded?'外形編集ツールを閉じる':'外形編集ツールを開く'}
   aria-expanded={expanded} aria-controls={id} disabled={active}
   title={active?'外形編集中は操作を隠しません':expanded?'外形編集ツールを閉じる（O・H・Bは従来どおり）':'外周・穴・外形編集ツールを開く（O・H・Bは従来どおり）'}
   onKeyDown={handleKey} onClick={()=>setManual(v=>!v)}><span aria-hidden="true">{active?'外形中':'外形'}</span></button>
  <div id={id} role="group" aria-label="外形編集ツール" className="mobile-footprint-tools-group" data-expanded={expanded?'true':'false'}
   onKeyDown={handleKey} onClickCapture={()=>{if(mobile()&&active&&!manual)setManual(true);}}>
   {children}
  </div>
 </>;
}
