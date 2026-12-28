import {useEffect,useId,useRef,useState} from 'react';
import type {CSSProperties} from 'react';
import type {CheckoutSupportSessionScope} from './CheckoutSupportReferenceSession';
import {inspectKzShelfSnapshotV1,kzShelfSnapshotHostChoicesV1,type KzShelfSnapshotSelection,type KzShelfSnapshotOutput} from '../lib/kzOptionalShelfSnapshotAdapterV1';
import {KZ_OPTIONAL_SHELF_SOURCE_V1 as S} from '../lib/kzOptionalShelfPlanningV1';

export type KzShelfSessionScope=CheckoutSupportSessionScope;
type Draft={other:string;frontA:string;rearA:string;frontB:string;rearB:string;station:string;target:string};
const blank=():Draft=>({other:'',frontA:'',rearA:'',frontB:'',rearB:'',station:'',target:''});
const sameScope=(a:KzShelfSessionScope,b:KzShelfSessionScope)=>a.document===b.document&&a.owner===b.owner&&a.present===b.present&&a.presentRef===b.presentRef&&a.replacementEpoch===b.replacementEpoch&&a.replacementRef===b.replacementRef&&a.levelGeneration===b.levelGeneration&&a.levelGenerationRef===b.levelGenerationRef&&a.modeGeneration===b.modeGeneration&&a.modeGenerationRef===b.modeGenerationRef&&a.activeLevelId===b.activeLevelId&&a.hostId===b.hostId&&a.modeToken===b.modeToken;
const scopeCurrent=(s:KzShelfSessionScope)=>s.presentRef.current===s.present&&s.replacementRef.current===s.replacementEpoch&&s.levelGenerationRef.current===s.levelGeneration&&s.modeGenerationRef.current===s.modeGeneration;
const c=(v:string)=>/^(?:0|[1-9]\d*)$/.test(v)&&Number(v)<=12?Number(v):null;
const mm=(v:string,min:number,max:number)=>/^-?(?:0|[1-9]\d*)(?:\.\d)?$/.test(v)&&Number(v)>=min&&Number(v)<=max?Number(v):null;
function selection(s:KzShelfSessionScope,d:Draft):KzShelfSnapshotSelection|null{
 const a=kzShelfSnapshotHostChoicesV1(s.document,s.activeLevelId,s.hostId);
 if(!a||!a.others.some(x=>x.id===d.other))return null;
 const aa=c(d.frontA),ab=c(d.rearA),ba=c(d.frontB),bb=c(d.rearB),station=mm(d.station,-1000000,1000000),target=mm(d.target,1,100000);
 if(aa===null||ab===null||ba===null||bb===null||station===null||target===null||aa+ab+ba+bb===0)return null;
 return {activeLevelId:s.activeLevelId,hostIds:[s.hostId,d.other],counts:[[aa,ab],[ba,bb]],axis:a.axis,stationMm:station,planningTargetWidthMm:target};
}
const reasons:Record<Extract<KzShelfSnapshotOutput,{state:'hold'}>['issue'],string>={
 'invalid-selection':'選択条件未確認','invalid-host':'専用原寸条件外','invalid-assignment':'登録GLB割当未確認','missing-shelf-file':'指定の棚資料GLBを選択','source-unconfirmed':'図面原本未確認',
 'snapshot-parser-mismatch':'図面スナップショット照合不一致','stale-source':'原本変更・再照合が必要',busy:'前の照合終了待ち','asset-mismatch':'資料GLB原本不一致','invalid-route':'指定位置の対向通路を確認できません',
};
type Ready={generation:number;scope:KzShelfSessionScope;result:Extract<KzShelfSnapshotOutput,{state:'reference-result'}>;selection:KzShelfSnapshotSelection;file:Blob};
export class KzShelfReferenceSessionController{
 private scope:KzShelfSessionScope|null=null;private active=true;private open=false;private draft:Draft=blank();private file:Blob|null=null;private generation=0;
 private pending:{generation:number;scope:KzShelfSessionScope}|null=null;private ready:Ready|null=null;private notice:string|null=null;
 constructor(private notify:()=>void,private run=inspectKzShelfSnapshotV1){}
 private invalidate(){this.generation++;this.ready=null;this.notice=null;}
 bind(s:KzShelfSessionScope){if(this.scope&&sameScope(this.scope,s))return;this.scope=s;this.open=false;this.draft=blank();this.file=null;this.invalidate();}
 mount(){this.active=true;}
 dispose(){this.active=false;this.open=false;this.file=null;this.invalidate();}
 private live(s:KzShelfSessionScope){return this.active&&this.scope!==null&&sameScope(this.scope,s)&&scopeCurrent(s);}
 toggle(s:KzShelfSessionScope,open:boolean){if(!this.live(s)||this.open===open)return;this.open=open;this.invalidate();if(!open){this.draft=blank();this.file=null;}this.notify();}
 noteClosingIntent(s:KzShelfSessionScope){if(this.live(s)&&this.open){this.invalidate();this.notify();}}
 change(s:KzShelfSessionScope,k:keyof Draft,value:string){if(!this.live(s)||!this.open||this.draft[k]===value)return;this.draft={...this.draft,[k]:value};this.invalidate();this.notify();}
 chooseFile(s:KzShelfSessionScope,file:Blob|null){if(!this.live(s)||!this.open)return;this.file=file;this.invalidate();this.notify();}
 view(s:KzShelfSessionScope){
  const open=this.live(s)&&this.open,r=selection(s,this.draft);
  const ready=open&&this.ready?.generation===this.generation&&this.ready.file===this.file&&sameScope(this.ready.scope,s)&&JSON.stringify(this.ready.selection)===JSON.stringify(r)?this.ready.result:null;
  return {open,draft:{...this.draft},fileSelected:this.file!==null,fileSizeValid:this.file?.size===S.shelfNearBytes,pending:!!(open&&this.pending?.generation===this.generation),busy:this.pending!==null,result:ready,notice:open?this.notice:null,canVerify:!!(open&&r&&!this.pending&&this.file?.size===S.shelfNearBytes)};
 }
 async verify(s:KzShelfSessionScope,isOpen:()=>boolean){
  if(!this.live(s)||!this.open||!isOpen()||this.pending)return;
  const r=selection(s,this.draft),file=this.file;if(!r||!file||file.size!==S.shelfNearBytes)return;
  this.invalidate();const gen=this.generation;this.pending={generation:gen,scope:s};this.notify();
  const current=()=>this.live(s)&&this.open&&isOpen()&&this.generation===gen&&this.file===file&&JSON.stringify(selection(s,this.draft))===JSON.stringify(r);
  try{
   const q=await this.run(s.document,r,file,current);if(!current())return;
   if(q.state==='reference-result'){
    if(JSON.stringify(q.selection)!==JSON.stringify(r)||q.source.kind!=='current-in-memory-export-format-snapshot-not-import-original'||q.inspection.state!=='catalog-arithmetic-mount-hold-only'||q.inspection.mount!=='HOLD_UNVERIFIED_INTERFACE'||q.inspection.nativeAdmission!==false||q.inspection.quantityCommitted!==0||q.inspection.budgetEffectYen!==0){this.notice='参考結果の原本未確認';return;}
    this.ready={generation:gen,scope:s,result:q,selection:r,file};
   }else this.notice=reasons[q.issue];
  }catch{if(current())this.notice='図面原本未確認';}
  finally{if(this.pending?.generation===gen){this.pending=null;if(this.active)this.notify();}}
 }
}
const input:CSSProperties={minWidth:0,width:'100%',minHeight:44,boxSizing:'border-box'};
const grid:CSSProperties={display:'grid',gridTemplateColumns:'repeat(2,minmax(0,1fr))',gap:6,minWidth:0};
const field:CSSProperties={display:'grid',gap:2,minWidth:0};
const metric=(x:number)=>x.toLocaleString('ja-JP',{maximumFractionDigits:1});
function numberField(id:string,label:string,v:string,onChange:(s:string)=>void,mode:'numeric'|'decimal'){
 return <label htmlFor={id} style={field}>{label}<input id={id} inputMode={mode} value={v} placeholder="—" onChange={e=>onChange(e.currentTarget.value)} style={input}/></label>;
}
/** Local-only reference UI. The evidence file is chosen by the user and
 * read locally on Verify; no upload, no test-fixture or registry import. */
export function KzOptionalShelfReferenceSession({scope}:{scope:KzShelfSessionScope}){
 const [,render]=useState(0),ref=useRef<KzShelfReferenceSessionController|null>(null),details=useRef<HTMLDetailsElement>(null),id=useId();
 if(!ref.current)ref.current=new KzShelfReferenceSessionController(()=>render(n=>n+1));const controller=ref.current;controller.bind(scope);
 useEffect(()=>{controller.mount();return()=>controller.dispose();},[controller]);
 const v=controller.view(scope),choices=kzShelfSnapshotHostChoicesV1(scope.document,scope.activeLevelId,scope.hostId);
 if(!choices)return null;
 const set=(k:keyof Draft)=>(value:string)=>controller.change(scope,k,value);
 const result=v.result?.inspection.arithmetic,desc=id+'-warning';
 return <details ref={details} open={v.open} className="model-reference-details" data-role="kz-optional-shelf-reference-session"
  onToggle={e=>{if(e.target===e.currentTarget)controller.toggle(scope,e.currentTarget.open);}}
  onKeyDown={e=>{
   const t=e.target;if(t instanceof HTMLElement&&t.closest('summary,button,input,select')&&(e.key==='Enter'||e.key===' '||e.code==='Space'))e.stopPropagation();
   if(e.key==='Escape'&&t instanceof HTMLElement){const nearest=t.closest('details[open]');if(nearest instanceof HTMLDetailsElement&&e.currentTarget.contains(nearest)){e.preventDefault();e.stopPropagation();nearest.open=false;if(nearest===e.currentTarget)controller.toggle(scope,false);nearest.querySelector('summary')?.focus({preventScroll:true});}}
  }}>
  <summary style={{minHeight:44,boxSizing:'border-box'}} onClick={()=>{if(details.current?.open)controller.noteClosingIntent(scope);}}>KZ 追加棚（取付未確認）</summary>
  {v.open&&<section className="model-reference-detail-body" aria-describedby={desc} style={{minWidth:0,overflowWrap:'anywhere'}}>
   <strong>61-27-12-6 黒 W120</strong>
   <p id={desc} style={{color:'var(--warn)',margin:'4px 0'}}>取付HOLD・荷重／施工／高さ未確認。配置・数量・予算に反映しません。</p>
   {!choices.others.length?<p role="status">同じ階の対向候補なし</p>:<>
    <label htmlFor={id+'-other'} style={field}>対向ゴンドラ<select id={id+'-other'} value={v.draft.other} onChange={e=>set('other')(e.currentTarget.value)} style={input}><option value="">選択</option>{choices.others.map(h=><option key={h.id} value={h.id}>{h.label}</option>)}</select></label>
    {v.draft.other&&<>
     <fieldset style={{minWidth:0,border:0,padding:0,margin:'6px 0'}}><legend>棚セット数（0〜12・取付可能数ではない）</legend>
      <div style={grid}>{numberField(id+'-af','A 選択中・前',v.draft.frontA,set('frontA'),'numeric')}{numberField(id+'-ar','A 選択中・後',v.draft.rearA,set('rearA'),'numeric')}{numberField(id+'-bf','B 対向・前',v.draft.frontB,set('frontB'),'numeric')}{numberField(id+'-br','B 対向・後',v.draft.rearB,set('rearB'),'numeric')}</div>
     </fieldset>
     <div style={grid}>{numberField(id+'-station',choices.axis==='x'?'測定 Y位置 (mm)':'測定 X位置 (mm)',v.draft.station,set('station'),'decimal')}{numberField(id+'-target','目標通路幅 (mm)',v.draft.target,set('target'),'decimal')}</div>
     <label htmlFor={id+'-file'} style={field}>棚原本GLB（未登録・ローカル照合）<input id={id+'-file'} type="file" accept=".glb,model/gltf-binary" aria-describedby={id+'-file-help'} style={input} onChange={e=>controller.chooseFile(scope,e.currentTarget.files?.[0]??null)}/></label>
     <small id={id+'-file-help'}>{v.fileSelected?(v.fileSizeValid?'原本ハッシュを照合します。':'指定原本とはサイズが異なります。'):'指定原本 7,792 B が必要（自動取得なし）。'}</small>
     <button type="button" className="secondary" style={input} aria-describedby={desc} disabled={!v.canVerify} onClick={()=>void controller.verify(scope,()=>details.current?.open===true)}>参考寸法を照合</button>
     <p role="status" aria-live="polite" style={{margin:'4px 0'}}>{v.pending?'原本照合中':v.busy?'前の照合終了待ち':v.notice??(result?'資料算術のみ・取付HOLD':'未算定')}</p>
    </>}
    {result&&<div data-role="kz-optional-shelf-reference-result" style={{minWidth:0}}>
     <div style={grid}><div><small>棚セット（参考）</small><br/><strong>{result.selectedKitCount}</strong></div><div><small>仮通路最小幅</small><br/><strong>{metric(result.conditionalWorstWidthMm)} mm</strong></div><div><small>指定測定位置</small><br/><strong>{metric(result.conditionalStationWidthMm)} mm</strong></div><div><small>目標との差</small><br/><strong style={{color:result.conditionalWorstResidualMm<0?'var(--warn)':undefined}}>{result.conditionalWorstResidualMm>0?'+':''}{metric(result.conditionalWorstResidualMm)} mm</strong></div></div>
     <details><summary style={{minHeight:44,cursor:'pointer'}}>資料条件・参考価格</summary><p>棚板1199×405×27 mm。既存柱モデルとの仮接触で干渉。実取付位置は未確認。片面の仮張出7 mm（実設置ではありません）。</p><p>棚板 {result.requestedPlateCount}／ブラケット {result.requestedBracketCount}。資料税抜 {result.catalogReferenceSumExTaxYen.toLocaleString('ja-JP')} 円（概算未加算）。</p><p>現在図面スナップショット（未保存）／原本GLBハッシュ照合済。輸入原本との同一性・実通路の安全を示しません。</p></details>
    </div>}
   </>}
   <a href={S.shelfSourceUrl} target="_blank" rel="noreferrer" style={{display:'inline-flex',alignItems:'center',minHeight:44,overflowWrap:'anywhere'}}>公式棚資料</a>
  </section>}
 </details>;
}
