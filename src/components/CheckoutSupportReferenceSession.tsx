import {useEffect,useId,useRef,useState} from 'react';
import type {FloorplanDocument} from '../types';
import {admitCheckoutSupportSnapshotV1,inspectCheckoutSupportSnapshotV1} from '../lib/checkoutSupportSnapshotAdapterV1';
import {CheckoutSupportPlanningReferencePanel} from './CheckoutSupportPlanningReferencePanel';
import type {CheckoutSurfaceRoleV1} from '../lib/checkoutSupportPlanningRefV1';

type Result=Awaited<ReturnType<typeof inspectCheckoutSupportSnapshotV1>>;
type Selection={hostId:string;role:CheckoutSurfaceRoleV1};
type Ref<T>={readonly current:T};
export type CheckoutSupportSessionScope={
 document:FloorplanDocument;owner:object;present:object;presentRef:Ref<object>;
 replacementEpoch:number;replacementRef:Ref<number>;levelGeneration:number;levelGenerationRef:Ref<number>;
 modeGeneration:number;modeGenerationRef:Ref<number>;activeLevelId:string;hostId:string;modeToken:string;
};
const sameScope=(a:CheckoutSupportSessionScope,b:CheckoutSupportSessionScope)=>a.document===b.document&&a.owner===b.owner&&a.present===b.present&&a.presentRef===b.presentRef&&a.replacementEpoch===b.replacementEpoch&&a.replacementRef===b.replacementRef&&a.levelGeneration===b.levelGeneration&&a.levelGenerationRef===b.levelGenerationRef&&a.modeGeneration===b.modeGeneration&&a.modeGenerationRef===b.modeGenerationRef&&a.activeLevelId===b.activeLevelId&&a.hostId===b.hostId&&a.modeToken===b.modeToken;
const scopeCurrent=(s:CheckoutSupportSessionScope)=>s.presentRef.current===s.present&&s.replacementRef.current===s.replacementEpoch&&s.levelGenerationRef.current===s.levelGeneration&&s.modeGenerationRef.current===s.modeGeneration;
const sameSelection=(a:Selection,b:Selection)=>a.hostId===b.hostId&&a.role===b.role;
const holds:Record<Extract<Result,{state:'hold'}>['issue'],string>={
 'invalid-selection':'選択原本未確認','invalid-host':'専用原寸条件外','invalid-assignment':'登録GLBの割当未確認','registry-mismatch':'登録原本不一致',
 'source-unconfirmed':'図面原本未確認','snapshot-parser-mismatch':'図面スナップショット照合不一致','stale-source':'原本変更・再照合が必要',
 busy:'別の参考照合中。終了後にもう一度照合してください。','asset-mismatch':'モデル原本不一致',
};
type Ready={scope:CheckoutSupportSessionScope;selection:Selection;generation:number;result:Extract<Result,{state:'reference-result'}>};
/** Local non-React controller. No project mutation inputs or callbacks.
 * Keep previous native decode's lease until actual settlement; a local reset
 * invalidates its receipt immediately, not its real execution. */
export class CheckoutSupportReferenceSessionController{
 private scope:CheckoutSupportSessionScope|null=null;
 private open=false;
 private selection:Selection={hostId:'',role:'staff-main-exposed'};
 private generation=0;
 private active=true;
 private busy:{generation:number;scope:CheckoutSupportSessionScope;selection:Selection}|null=null;
 private ready:Ready|null=null;
 private notice:{generation:number;text:string}|null=null;
 constructor(private readonly notify:()=>void,private readonly run=inspectCheckoutSupportSnapshotV1){}
 private invalidate(){this.generation++;this.ready=null;this.notice=null;}
 bind(scope:CheckoutSupportSessionScope){
  if(this.scope&&sameScope(this.scope,scope))return;
  this.scope=scope;this.open=false;this.selection={hostId:scope.hostId,role:'staff-main-exposed'};this.invalidate();
 }
 mount(){this.active=true;}
 dispose(){this.active=false;this.open=false;this.invalidate();}
 private live(scope:CheckoutSupportSessionScope){return this.active&&this.scope!==null&&sameScope(this.scope,scope)&&scopeCurrent(scope);}
 toggle(scope:CheckoutSupportSessionScope,open:boolean){
  if(!this.live(scope)||this.open===open)return;
  this.open=open;this.invalidate();
  if(!open)this.selection={hostId:scope.hostId,role:'staff-main-exposed'};
  this.notify();
 }
 /** Native details toggle events can coalesce. Invalidate on a real summary
  * close click before the default action, without changing DOM open state. */
 noteClosingIntent(scope:CheckoutSupportSessionScope){
  if(this.live(scope)&&this.open){this.invalidate();this.notify();}
 }
 choose(scope:CheckoutSupportSessionScope,selection:Selection){
  if(!this.live(scope)||!this.open||(selection.hostId!==''&&selection.hostId!==scope.hostId)||(selection.role!=='staff-main-exposed'&&selection.role!=='customer-small-top')||sameSelection(selection,this.selection))return;
  this.selection={...selection};this.invalidate();this.notify();
 }
 view(scope:CheckoutSupportSessionScope){
  const live=this.live(scope),open=live&&this.open,selection=this.selection;
  const pending=!!(open&&this.busy?.generation===this.generation&&sameScope(this.busy.scope,scope)&&sameSelection(this.busy.selection,selection));
  const result=open&&this.ready?.generation===this.generation&&sameScope(this.ready.scope,scope)&&sameSelection(this.ready.selection,selection)?this.ready.result:null;
  return {open,selection,pending,busy:this.busy!==null,result,notice:open&&this.notice?.generation===this.generation?this.notice.text:null,contextKey:result?String(this.generation)+':'+result.source.rawNativeSha256:null};
 }
 async verify(scope:CheckoutSupportSessionScope,isPanelActuallyOpen:()=>boolean){
  if(!this.live(scope)||!this.open||!isPanelActuallyOpen()||this.selection.hostId!==scope.hostId||this.busy)return;
  const selected={...this.selection},request={activeLevelId:scope.activeLevelId,selectedFixtureIds:[scope.hostId],role:selected.role};
  const admitted=admitCheckoutSupportSnapshotV1(scope.document,request);
  if(!admitted.ok){this.invalidate();this.notice={generation:this.generation,text:holds[admitted.issue]};this.notify();return;}
  this.invalidate();const generation=this.generation;
  this.busy={generation,scope,selection:selected};this.notify();
  const current=()=>this.live(scope)&&this.open&&isPanelActuallyOpen()&&generation===this.generation&&sameSelection(selected,this.selection);
  try{
   const r=await this.run(scope.document,request,current);
   if(!current())return;
   if(r.state==='reference-result'){
    if(r.fixtureId!==scope.hostId||r.levelId!==scope.activeLevelId||r.role!==selected.role||r.source.kind!=='current-in-memory-export-format-snapshot-not-import-original'){
     this.notice={generation,text:'参考結果の原本未確認'};return;
    }
    this.ready={scope,selection:selected,generation,result:r};
   }else this.notice={generation,text:holds[r.issue]};
  }catch{if(current())this.notice={generation,text:'図面原本未確認'};}
  finally{if(this.busy?.generation===generation){this.busy=null;if(this.active)this.notify();}}
 }
}
const control={minHeight:44,boxSizing:'border-box' as const,maxWidth:'100%'};
/** Selected fixture read-only reference, deliberately mounted only by the
 * committed Inspector slot. No native edit, history, export or price action. */
export function CheckoutSupportReferenceSession({scope}:{scope:CheckoutSupportSessionScope}){
 const [,render]=useState(0),controllerRef=useRef<CheckoutSupportReferenceSessionController|null>(null),details=useRef<HTMLDetailsElement>(null),reasonId=useId();
 if(!controllerRef.current)controllerRef.current=new CheckoutSupportReferenceSessionController(()=>render(n=>n+1));
 const controller=controllerRef.current;controller.bind(scope);
 useEffect(()=>{controller.mount();return()=>controller.dispose();},[controller]);
 const v=controller.view(scope),host=scope.document.fixtures.find(f=>f.id===scope.hostId);
 if(!host)return null;
 const a=admitCheckoutSupportSnapshotV1(scope.document,{activeLevelId:scope.activeLevelId,selectedFixtureIds:[scope.hostId],role:v.selection.role});
 const canVerify=a.ok&&!v.busy&&v.selection.hostId===scope.hostId;
 return <details ref={details} open={v.open} className="model-reference-details" data-role="checkout-support-reference-session"
  onToggle={event=>{if(event.target===event.currentTarget)controller.toggle(scope,event.currentTarget.open);}}
  onKeyDown={event=>{
   const target=event.target;
   if(target instanceof HTMLElement&&target.closest('summary,button,input,select')&&(event.key==='Enter'||event.key===' '||event.code==='Space'))event.stopPropagation();
   if(event.key==='Escape'&&target instanceof HTMLElement){
    const nearest=target.closest('details[open]');
    if(nearest instanceof HTMLDetailsElement&&event.currentTarget.contains(nearest)){
     event.preventDefault();event.stopPropagation();nearest.open=false;
     if(nearest===event.currentTarget)controller.toggle(scope,false);
     nearest.querySelector('summary')?.focus({preventScroll:true});
    }
   }
  }}>
  <summary style={control} onClick={()=>{if(details.current?.open)controller.noteClosingIntent(scope);}}>POS参考面（実載置未対応）</summary>
  {v.open&&<div className="model-reference-detail-body">
   <CheckoutSupportPlanningReferencePanel hosts={a.ok?[{id:host.id,label:host.name}]:[]} selection={v.selection} contextKey={v.contextKey}
    readout={v.result&&v.contextKey?{contextKey:v.contextKey,selection:v.selection,inspection:v.result.inspection}:null} pending={v.pending} onSelectionChange={s=>controller.choose(scope,s)}/>
   <small id={reasonId}>中央の投影試算・現在図面スナップショット（未保存）</small>
   {a.ok?<button type="button" className="secondary" style={control} aria-describedby={reasonId} disabled={!canVerify}
    onClick={()=>void controller.verify(scope,()=>details.current?.open===true)}>参考寸法を照合</button>:<p role="status">{holds[a.issue]}。照合対象外。</p>}
   {v.busy&&!v.pending&&<p role="status">前の照合終了待ち</p>}
   {v.notice&&<p role="status">{v.notice}</p>}
  </div>}
 </details>;
}
