import {useEffect,useId,useRef,useState} from 'react';
import type {CSSProperties,ReactNode} from 'react';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {assertOpaqueTrialRoles} from '../lib/rcs612nTrialRoles';
import {FOS_DOUBLE_PRIVATE_TRIAL as C,FOS_DOUBLE_PRIVATE_PRICE_INCL_TAX_YEN} from '../lib/fosDoublePrivateTrialDescriptor';
import {openFosReferenceLease,closeFosReferenceLease,fosReferenceLeaseCurrent,copyFosReferenceViewerBytes,previewFosReferencePose,acknowledgeFosReferencePose,parseFosReferenceCenterMm,type FosReferenceScope,type FosReferenceReadScope,type FosReferenceLease,type FosReferencePreview,type FosReferenceFailure} from '../lib/fosDoublePrivateReferencePlacementIntentV1';
import {nextFloorPointQuarterTurn,type FloorPointQuarterTurn,type FloorPointTicks} from '../lib/floorPointPlacementIntentV1';
const same=(a:FosReferenceScope,b:FosReferenceScope)=>a.document===b.document&&a.owner===b.owner&&a.present===b.present&&a.replacementEpoch===b.replacementEpoch&&a.levelGeneration===b.levelGeneration&&a.modeGeneration===b.modeGeneration&&a.levelId===b.levelId&&a.enabled===b.enabled&&a.readOnly===b.readOnly;
type SourceLoader=()=>Promise<ArrayBuffer|Uint8Array>;
type View={open:boolean;pending:boolean;busy:boolean;sourceVerified:boolean;preview:FosReferencePreview|null;acknowledged:boolean;notice:string|null;x:string;y:string;rotation:FloorPointQuarterTurn;canSelect:boolean;canPreview:boolean;lease:FosReferenceLease|null};
const reason:Record<FosReferenceFailure['reason'],string>={'source-unconfirmed':'図面・原本条件未確認','level-locked':'階ロック中','stale-source':'原本変更・再照合が必要','invalid-point':'中心座標未確認（0.1mm）',invalid:'参考位置の条件未確認',outside:'床範囲外',fixture:'他の什器と重なります',wall:'壁と重なります',obstacle:'障害物と重なります',core:'階移動設備と重なります','source-verification-hold':'GLB原本一致を確認できません'};
const m=(v:FosReferenceFailure)=>reason[v.reason]+(v.blocker?'：'+v.blocker:'');
/** Owns only ephemeral reference state. Deliberately accepts no native mutation callback. */
export class FosDoublePrivateReferencePlacementSessionController{
 private bound:FosReferenceScope|null=null;private read:FosReferenceReadScope=()=>null;private load:SourceLoader=async()=>{throw Error('private source unavailable');};
 private active=true;private opened=false;private g=0;private pending:number|null=null;
 private lease:FosReferenceLease|null=null;private preview:FosReferencePreview|null=null;private acknowledged=false;private notice:string|null=null;
 private x='';private y='';private rotation:FloorPointQuarterTurn=0;
 constructor(private notify:()=>void){}
 bind(s:FosReferenceScope,read:FosReferenceReadScope,load:SourceLoader){
  const changed=!this.bound||!same(this.bound,s)||this.load!==load;
  this.read=read;this.load=load;
  if(!changed)return;
  this.bound=s;this.opened=false;this.reset();
 }
 private reset(){this.g++;if(this.lease)closeFosReferenceLease(this.lease);this.lease=null;this.preview=null;this.acknowledged=false;this.notice=null;this.x='';this.y='';this.rotation=0;}
 private scopeCurrent(s:FosReferenceScope){try{const live=this.read();return this.active&&!!this.bound&&same(this.bound,s)&&!!live&&same(s,live)&&s.enabled&&!s.readOnly;}catch{return false;}}
 private visible(s:FosReferenceScope){return this.scopeCurrent(s)&&this.opened;}
 private verified(s:FosReferenceScope){return this.visible(s)&&!!this.lease&&fosReferenceLeaseCurrent(this.lease,this.read);}
 mount(){this.active=true;}
 dispose(){this.active=false;this.opened=false;this.reset();}
 toggle(s:FosReferenceScope,open:boolean){if(!this.scopeCurrent(s)||open===this.opened)return;this.opened=open;this.reset();this.notify();}
 noteClosingIntent(s:FosReferenceScope){if(this.visible(s)){this.reset();this.notify();}}
 view(s:FosReferenceScope):View{
  const open=this.visible(s),verified=this.verified(s),preview=verified?this.preview:null;
  return{open,pending:open&&this.pending===this.g,busy:this.pending!==null,sourceVerified:verified,preview,acknowledged:!!preview&&this.acknowledged,notice:open?this.notice:null,x:this.x,y:this.y,rotation:this.rotation,canSelect:open&&this.pending===null&&!verified,canPreview:verified&&!!parseFosReferenceCenterMm(this.x,this.y),lease:verified?this.lease:null};
 }
 async selectSource(s:FosReferenceScope,isOpen:()=>boolean){
  if(!this.visible(s)||!isOpen()||this.pending!==null||this.verified(s))return;
  this.reset();const g=this.g;const load=this.load;this.pending=g;this.notify();
  const requested=()=>this.visible(s)&&isOpen()&&this.g===g&&this.load===load;
  try{
   const b=await load();if(!requested())return;
   const out=await openFosReferenceLease(b,s,()=>this.read(),requested);
   if(!requested()){if(out.ok)closeFosReferenceLease(out.lease);return;}
   if(!out.ok){this.notice=m(out);return;}
   if(!fosReferenceLeaseCurrent(out.lease,this.read)){closeFosReferenceLease(out.lease);this.notice=reason['stale-source'];return;}
   this.lease=out.lease;
  }catch{if(requested())this.notice=reason['source-verification-hold'];}
  finally{if(this.pending===g){this.pending=null;if(this.active)this.notify();}}
 }
 setNumeric(s:FosReferenceScope,axis:'x'|'y',v:string){
  if(!this.verified(s))return;
  if(axis==='x')this.x=v;else this.y=v;
  this.preview=null;this.acknowledged=false;this.notice=null;this.notify();
 }
 private apply(s:FosReferenceScope,point:FloorPointTicks){
  if(!this.verified(s)||!this.lease)return;
  this.preview=null;this.acknowledged=false;this.notice=null;
  const out=previewFosReferencePose(this.lease,this.read,point,this.rotation);
  if(!out.ok){this.notice=m(out);this.notify();return;}
  this.preview=out;this.x=(point.xDeciMm/10).toFixed(1);this.y=(point.yDeciMm/10).toFixed(1);this.notify();
 }
 previewNumeric(s:FosReferenceScope){
  if(!this.verified(s))return;
  const pt=parseFosReferenceCenterMm(this.x,this.y);if(!pt){this.preview=null;this.acknowledged=false;this.notice=reason['invalid-point'];this.notify();return;}
  this.apply(s,pt);
 }
 /** Host plan interaction must be private reference mode; no normal click/commit callback. */
 choosePlanPoint(s:FosReferenceScope,point:FloorPointTicks){this.apply(s,point);}
 rotate(s:FosReferenceScope){
  if(!this.verified(s))return;
  const old=this.preview?.point;this.rotation=nextFloorPointQuarterTurn(this.rotation);
  if(old){this.apply(s,old);return;}
  this.acknowledged=false;this.notice=null;this.notify();
 }
 acknowledge(s:FosReferenceScope){
  if(!this.verified(s)||!this.lease||!this.preview)return;
  const q=acknowledgeFosReferencePose(this.lease,this.read,this.preview);
  if(!q.ok){this.preview=null;this.acknowledged=false;this.notice=m(q);this.notify();return;}
  this.preview=q.reference;this.acknowledged=true;this.notice='参考候補を確認しました（正本へ未配置）';this.notify();
 }
 viewerBytes(s:FosReferenceScope):ArrayBuffer|null{
  return this.verified(s)&&this.lease?copyFosReferenceViewerBytes(this.lease,this.read):null;
 }
}
type ViewerMount=(host:HTMLElement,bytes:ArrayBuffer,live:()=>boolean)=>Promise<()=>void>;
const disposeRoot=(root:THREE.Group)=>{const gs=new Set<THREE.BufferGeometry>(),ms=new Set<THREE.Material>();root.traverse(o=>{if(o instanceof THREE.Mesh){gs.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])ms.add(m);}});for(const g of gs)g.dispose();for(const m of ms)m.dispose();};
/** Explicit isolated static Near viewer. Never attaches a model to the native ThreePreview or export graph. */
export const mountFosDoublePrivateNearViewer:ViewerMount=async(host,bytes,live)=>{
 let root:THREE.Group|undefined,renderer:THREE.WebGLRenderer|undefined,observer:ResizeObserver|undefined;
 const cleanup=()=>{observer?.disconnect();if(renderer){renderer.domElement.remove();renderer.dispose();}if(root)disposeRoot(root);};
 try{
  if(!live())throw Error('stale private request');
  const gltf=await new Promise<Awaited<ReturnType<GLTFLoader['loadAsync']>>>((resolve,reject)=>new GLTFLoader().parse(bytes,'',resolve,reject));
  root=gltf.scene;if(!live())throw Error('stale private request');
  root.updateMatrixWorld(true);assertOpaqueTrialRoles(C,root,'near');
  const bb=new THREE.Box3().setFromObject(root,true);
  if(JSON.stringify([bb.min.toArray(),bb.max.toArray()])!==JSON.stringify([[-.6000000238418579,0,-.4399999976158142],[.6000000238418579,1.5,.4399999976158142]]))throw Error('source bounds');
  renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(1.5,window.devicePixelRatio||1));renderer.setClearColor(0xebece8);renderer.outputColorSpace=THREE.SRGBColorSpace;
  const scene=new THREE.Scene();scene.add(root);scene.add(new THREE.HemisphereLight(0xffffff,0x8e8d85,2));
  const key=new THREE.DirectionalLight(0xffffff,2);key.position.set(2,3,2);scene.add(key);
  const cam=new THREE.PerspectiveCamera(42,1,.05,30);cam.position.set(2.4,1.8,2.9);cam.lookAt(0,.75,0);
  const paint=()=>{if(!live()||!renderer)return;const w=Math.max(80,host.clientWidth),h=Math.max(180,Math.min(300,host.clientHeight||220));renderer.setSize(w,h,false);renderer.domElement.style.width='100%';renderer.domElement.style.height=h+'px';cam.aspect=w/h;cam.updateProjectionMatrix();renderer.render(scene,cam);};
  renderer.domElement.setAttribute('aria-label','FOS両面棚の原本参考モデル');host.appendChild(renderer.domElement);paint();
  if(typeof ResizeObserver!=='undefined'){observer=new ResizeObserver(paint);observer.observe(host);}
  return cleanup;
 }catch(e){cleanup();throw e;}
};
const control:CSSProperties={minHeight:44,minWidth:0,width:'100%',boxSizing:'border-box'};
const grid:CSSProperties={display:'grid',gridTemplateColumns:'repeat(2,minmax(0,1fr))',gap:6,minWidth:0};
type Props={scope:FosReferenceScope;readScope:FosReferenceReadScope;loadSource:SourceLoader;planPoint?:{generation:number;point:FloorPointTicks}|null;onReferencePreview?:(scope:FosReferenceScope,preview:FosReferencePreview|null)=>void;mountViewer?:ViewerMount;renderPlan?:(preview:FosReferencePreview|null,choosePoint:(point:FloorPointTicks)=>void)=>ReactNode};
/** Source-only isolated product selection + reference placement UI.
 * Its parent may display the reference polygon, but has no native Fixture payload. */
export function FosDoublePrivateReferencePlacementSession({scope,readScope,loadSource,planPoint,onReferencePreview,mountViewer=mountFosDoublePrivateNearViewer,renderPlan}:Props){
 const [,bump]=useState(0),ctrl=useRef<FosDoublePrivateReferencePlacementSessionController|null>(null),details=useRef<HTMLDetailsElement>(null),host=useRef<HTMLDivElement>(null),id=useId(),lastPoint=useRef<number|null>(null);
 const [show3D,setShow3D]=useState(false),[viewerStatus,setViewerStatus]=useState('');
 if(!ctrl.current)ctrl.current=new FosDoublePrivateReferencePlacementSessionController(()=>bump(n=>n+1));
 const c=ctrl.current;c.bind(scope,readScope,loadSource);
 useEffect(()=>{c.mount();return()=>c.dispose();},[c]);
 const v=c.view(scope),cb=useRef(onReferencePreview),latestScope=useRef(scope),latestRead=useRef(readScope);cb.current=onReferencePreview;latestScope.current=scope;latestRead.current=readScope;
 useEffect(()=>{const origin=scope,callback=cb.current;callback?.(origin,v.preview);return()=>{callback?.(origin,null);};},[v.preview,scope.document,scope.owner,scope.present,scope.replacementEpoch,scope.levelGeneration,scope.modeGeneration,scope.levelId]);
 useEffect(()=>{if(!v.sourceVerified)setShow3D(false);},[v.sourceVerified]);
 useEffect(()=>{if(!v.sourceVerified){if(planPoint)lastPoint.current=planPoint.generation;return;}if(!planPoint||lastPoint.current===planPoint.generation)return;lastPoint.current=planPoint.generation;c.choosePlanPoint(scope,planPoint.point);},[planPoint,v.sourceVerified,c,scope]);
 useEffect(()=>{
  if(!show3D||!v.lease||!host.current||!v.sourceVerified)return;
  const e=host.current,l=v.lease;let live=true,cleanup:(()=>void)|undefined;
  const current=()=>live&&details.current?.open===true&&fosReferenceLeaseCurrent(l,()=>latestRead.current());
  const bytes=c.viewerBytes(latestScope.current);if(!bytes||!current())return;
  setViewerStatus('原本表示準備中');
  void mountViewer(e,bytes,current).then(release=>{if(!current()){release();return;}cleanup=release;setViewerStatus('原本参考表示（施工・材質未確認）');}).catch(()=>{if(current())setViewerStatus('3D参考表示HOLD（原本寸法照合済み）');});
  return()=>{live=false;cleanup?.();};
 },[show3D,v.lease,v.sourceVerified,c,mountViewer]);
 if(!scope.enabled||scope.readOnly)return null;
 const close=()=>{c.noteClosingIntent(scope);c.toggle(scope,false);setShow3D(false);};
 return <details ref={details} open={v.open} className="model-reference-details" data-role="fos-double-private-reference-placement-session" onToggle={e=>{if(e.target===e.currentTarget)c.toggle(scope,e.currentTarget.open);}} onKeyDown={e=>{
  if(e.key==='Escape'&&details.current?.open){e.stopPropagation();e.preventDefault();close();details.current.open=false;details.current.querySelector('summary')?.focus();}
  else if((e.key==='Enter'||e.key===' ')&&e.target instanceof HTMLElement&&e.target.closest('summary,button,input'))e.stopPropagation();
 }}>
  <summary style={{minHeight:44,boxSizing:'border-box'}} onClick={()=>{if(details.current?.open)c.noteClosingIntent(scope);}}>FOS 両面 W120（隔離参考）</summary>
  {v.open&&<section aria-describedby={id+'-scope'} style={{display:'grid',gap:6,minWidth:0,padding:6,overflowWrap:'anywhere'}}>
   <strong>W1200 × D880 × H1500 mm</strong>
   <p id={id+'-scope'} style={{margin:0,color:'var(--warn)'}}>参考のみ・正本へ未配置／施工・載荷未確認・外観HOLD</p>
   <button type="button" style={control} disabled={!v.canSelect} onClick={()=>{void c.selectSource(scope,()=>details.current?.open===true);}}>{v.pending?'原本照合中…':v.sourceVerified?'原本一致（隔離参考）':'原本を照合（参考）'}</button>
   {v.sourceVerified&&<>
    <p style={{margin:0}}>Near 32,204B・492tri・5材質。数量／予算反映なし。</p>
    <button style={control} type="button" aria-expanded={show3D} onClick={()=>setShow3D(x=>!x)}>{show3D?'3D参考表示を閉じる':'原本3Dを見る'}</button>
    {show3D&&<><div ref={host} style={{width:'100%',minHeight:180,height:220,background:'#ebece8'}}/><div role="status">{viewerStatus}</div></>}
    {renderPlan?.(v.preview,point=>c.choosePlanPoint(scope,point))}
    <p style={{margin:0}}>図面の中心を選択／数値で入力（mm、0.1mm単位）</p>
    <div style={grid}>
     <label htmlFor={id+'x'}>中心X<input id={id+'x'} style={control} inputMode="decimal" value={v.x} onChange={e=>c.setNumeric(scope,'x',e.currentTarget.value)}/></label>
     <label htmlFor={id+'y'}>中心Y<input id={id+'y'} style={control} inputMode="decimal" value={v.y} onChange={e=>c.setNumeric(scope,'y',e.currentTarget.value)}/></label>
    </div>
    <div style={grid}><button type="button" style={control} disabled={!v.canPreview} onClick={()=>c.previewNumeric(scope)}>参考候補を表示</button><button type="button" style={control} onClick={()=>c.rotate(scope)}>90°回転（{v.rotation}°）</button></div>
    {v.preview&&<><p style={{margin:0}} role="status">平面包絡のみ確認・中心 X {v.x} / Y {v.y} mm</p><button type="button" style={control} disabled={v.acknowledged} onClick={()=>c.acknowledge(scope)}>参考候補を確認（正本未配置）</button></>}
   </>}
   {v.notice&&<p role="status" style={{margin:0}}>{v.notice}</p>}
   <details><summary>出典・参考価格（予算未反映）</summary><p>メーカー参考。税込 ¥{FOS_DOUBLE_PRIVATE_PRICE_INCL_TAX_YEN.toLocaleString('ja-JP')}／税抜未確認。SKU同一性・取付・荷重未確認。</p><a href={C.sourceUrl} target="_blank" rel="noreferrer">メーカー資料</a></details>
   <button type="button" style={control} onClick={close}>参考を終了</button>
  </section>}
 </details>;
}
