import {useEffect,useId,useRef,useState} from 'react';
import type {CSSProperties} from 'react';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {ARCHIVE_GENERATED_PRIVATE_ROWS_V1,ARCHIVE_GENERATED_PRIVATE_PINS_V1,archiveReferenceSameScope,openArchiveReferenceLease,closeArchiveReferenceLease,archiveReferenceLeaseCurrent,copyArchiveReferenceNear,verifyArchiveNearSource,verifyArchiveNearScene,type ArchiveReadScope,type ArchiveScopeReader,type ArchiveReferenceLease,type ArchiveInput} from '../lib/archiveGeneratedReferenceSourceV1';
import type {ArchiveReservation} from '../lib/generatedArchiveReferenceCatalogV1.mjs';
import {loadPrivateGeneratedArchiveReference} from '../lib/archiveGeneratedPrivateLoaderV1';
type Load=(id:ArchiveReservation,signal:AbortSignal)=>Promise<ArchiveInput>;
type Mount=(host:HTMLElement,id:ArchiveReservation,bytes:ArrayBuffer,live:()=>boolean)=>Promise<()=>void>;
const invalidLoader:Load=async()=>{throw Error('private source unavailable');};
/** A compact private selector, one live source/owner, no native write callbacks. */
export class ArchiveGeneratedReferencePanelControllerV1{
 private bound:ArchiveReadScope|null=null;private read:ArchiveScopeReader=()=>null;private load:Load=invalidLoader;
 private active=true;private opened=false;private generation=0;private abort:AbortController|null=null;
 private selected:ArchiveReservation|null=null;private lease:ArchiveReferenceLease|null=null;private pending=false;private notice:string|null=null;
 constructor(private notify:()=>void){}
 bind(s:ArchiveReadScope,read:ArchiveScopeReader,load:Load){
  const changed=!this.bound||!archiveReferenceSameScope(this.bound,s)||this.load!==load;this.read=read;this.load=load;
  if(!changed)return;this.bound=s;this.opened=false;this.reset();
 }
 private reset(){this.generation++;this.abort?.abort();this.abort=null;if(this.lease)closeArchiveReferenceLease(this.lease);this.lease=null;this.selected=null;this.pending=false;this.notice=null;}
 private live(s:ArchiveReadScope){try{const current=this.read();return this.active&&s.enabled&&!!this.bound&&archiveReferenceSameScope(this.bound,s)&&!!current&&archiveReferenceSameScope(s,current);}catch{return false;}}
 private visible(s:ArchiveReadScope){return this.live(s)&&this.opened;}
 mount(){this.active=true;}
 dispose(){this.active=false;this.opened=false;this.reset();}
 toggle(s:ArchiveReadScope,open:boolean){if(!this.live(s)||this.opened===open)return;this.opened=open;this.reset();this.notify();}
 closing(s:ArchiveReadScope){if(this.visible(s)){this.reset();this.notify();}}
 view(s:ArchiveReadScope){
  const open=this.visible(s),lease=open&&this.lease&&archiveReferenceLeaseCurrent(this.lease,this.read)?this.lease:null;
  return{open,selected:open?this.selected:null,pending:open&&this.pending,notice:open?this.notice:null,lease,receipt:lease?.receipt??null};
 }
 async select(s:ArchiveReadScope,id:ArchiveReservation,isOpen:()=>boolean){
  if(!this.visible(s)||!isOpen()||!ARCHIVE_GENERATED_PRIVATE_ROWS_V1.some(r=>r.reservation===id)||(this.selected===id&&(this.pending||this.view(s).lease)))return;
  this.reset();const g=this.generation,loader=this.load,abort=new AbortController();this.abort=abort;this.selected=id;this.pending=true;this.notify();
  const requested=()=>this.visible(s)&&isOpen()&&g===this.generation&&loader===this.load&&!abort.signal.aborted;
  try{
   const input=await loader(id,abort.signal);if(!requested())return;
   const result=await openArchiveReferenceLease(id,input,s,this.read,requested);
   if(!requested()){if(result.ok)closeArchiveReferenceLease(result.lease);return;}
   if(!result.ok){this.notice='原本一致を確認できません（HOLD）';return;}
   if(!archiveReferenceLeaseCurrent(result.lease,this.read)){closeArchiveReferenceLease(result.lease);this.notice='参照条件が変更されました';return;}
   this.lease=result.lease;
  }catch{if(requested())this.notice='原本を読み込めません（HOLD）';}
  finally{if(g===this.generation){this.pending=false;this.abort=null;if(this.active)this.notify();}}
 }
 viewerBytes(s:ArchiveReadScope){const l=this.view(s).lease;return l?copyArchiveReferenceNear(l,this.read):null;}
}
const disposeRoot=(root:THREE.Group)=>{const gs=new Set<THREE.BufferGeometry>(),ms=new Set<THREE.Material>();root.traverse(o=>{if(o instanceof THREE.Mesh){gs.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])ms.add(m);}});for(const g of gs)g.dispose();for(const m of ms)m.dispose();};
export const mountArchiveGeneratedNearViewerV1:Mount=async(host,id,bytes,live)=>{
 let root:THREE.Group|undefined,renderer:THREE.WebGLRenderer|undefined,observer:ResizeObserver|undefined;
 const cleanup=()=>{observer?.disconnect();if(renderer){renderer.domElement.remove();renderer.dispose();}if(root)disposeRoot(root);};
 try{
  const immutableInput=Uint8Array.from(new Uint8Array(bytes)).buffer;
  if(!live()||!await verifyArchiveNearSource(id,immutableInput)||!live())throw Error('private source closure HOLD');
  const gltf=await new Promise<Awaited<ReturnType<GLTFLoader['loadAsync']>>>((resolve,reject)=>new GLTFLoader().parse(immutableInput,'',resolve,reject));
  root=gltf.scene;if(!live()||!verifyArchiveNearScene(id,root))throw Error('private decoded geometry HOLD');
  const box=new THREE.Box3().setFromObject(root,true),size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3()),s=Math.max(size.x,size.y,size.z);
  renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(1.5,window.devicePixelRatio||1));renderer.setClearColor(0xebece8);renderer.outputColorSpace=THREE.SRGBColorSpace;
  const scene=new THREE.Scene();scene.add(root);scene.add(new THREE.HemisphereLight(0xffffff,0x8e8d85,2));
  const key=new THREE.DirectionalLight(0xffffff,2);key.position.set(2,3,2);scene.add(key);
  const cam=new THREE.PerspectiveCamera(42,1,.001,Math.max(10,s*20));cam.position.copy(center).add(new THREE.Vector3(1.75*s,1.1*s,1.95*s));cam.lookAt(center);
  const paint=()=>{if(!live()||!renderer)return;const w=Math.max(80,host.clientWidth),h=Math.max(180,Math.min(300,host.clientHeight||220));renderer.setSize(w,h,false);renderer.domElement.style.width='100%';renderer.domElement.style.height=h+'px';cam.aspect=w/h;cam.updateProjectionMatrix();renderer.render(scene,cam);};
  renderer.domElement.setAttribute('aria-label','隔離3D原本参考 '+id);host.appendChild(renderer.domElement);paint();
  if(typeof ResizeObserver!=='undefined'){observer=new ResizeObserver(paint);observer.observe(host);}
  return cleanup;
 }catch(e){cleanup();throw e;}
};
const control:CSSProperties={minHeight:44,minWidth:0,width:'100%',boxSizing:'border-box'};
const row:CSSProperties={...control,textAlign:'left',display:'grid',gap:2};
const dim=(x:readonly [number,number|null,number])=>'W'+x[0]+' × D'+(x[1]===null?'未確認':x[1])+' × H'+x[2]+' mm';
type Props={scope:ArchiveReadScope;readScope:ArchiveScopeReader;loadSource?:Load;mountViewer?:Mount};
export function ArchiveGeneratedReferencePanelV1({scope,readScope,loadSource=loadPrivateGeneratedArchiveReference,mountViewer=mountArchiveGeneratedNearViewerV1}:Props){
 const [,bump]=useState(0),ctrl=useRef<ArchiveGeneratedReferencePanelControllerV1|null>(null),details=useRef<HTMLDetailsElement>(null),host=useRef<HTMLDivElement>(null),id=useId();
 const [viewerLease,setViewerLease]=useState<ArchiveReferenceLease|null>(null),[viewerStatus,setViewerStatus]=useState('');
 if(!ctrl.current)ctrl.current=new ArchiveGeneratedReferencePanelControllerV1(()=>bump(n=>n+1));
 const c=ctrl.current;c.bind(scope,readScope,loadSource);const v=c.view(scope),showViewer=!!v.lease&&viewerLease===v.lease;
 const latestScope=useRef(scope),latestRead=useRef(readScope);latestScope.current=scope;latestRead.current=readScope;
 useEffect(()=>{c.mount();return()=>c.dispose();},[c]);
 useEffect(()=>{
  if(!showViewer||!v.lease||!host.current)return;
  const e=host.current,l=v.lease;let live=true,cleanup:(()=>void)|undefined;
  const current=()=>live&&details.current?.open===true&&archiveReferenceLeaseCurrent(l,()=>latestRead.current());
  const b=c.viewerBytes(latestScope.current);if(!b||!current())return;
  setViewerStatus('原本表示準備中');
  void mountViewer(e,l.receipt.reservation,b,current).then(release=>{if(!current()){release();return;}cleanup=release;setViewerStatus('原本参考表示（外観HOLD）');}).catch(()=>{if(current())setViewerStatus('3D参考表示HOLD（原本照合済み）');});
  return()=>{live=false;cleanup?.();};
 },[showViewer,v.lease,c,mountViewer]);
 if(!scope.enabled)return null;
 const close=()=>{c.closing(scope);c.toggle(scope,false);setViewerLease(null);};
 return <details ref={details} open={v.open} className="model-reference-details" data-role="archive-generated-private-reference-panel" onToggle={e=>{if(e.target===e.currentTarget)c.toggle(scope,e.currentTarget.open);}} onKeyDown={e=>{
  if(e.key==='Escape'&&details.current?.open){e.stopPropagation();e.preventDefault();close();details.current.open=false;details.current.querySelector('summary')?.focus();}
  else if((e.key==='Enter'||e.key===' ')&&e.target instanceof HTMLElement&&e.target.closest('summary,button'))e.stopPropagation();
 }}>
  <summary style={{minHeight:44,boxSizing:'border-box'}} onClick={()=>{if(details.current?.open)c.closing(scope);}}>未登録モデル原本参照（2件）</summary>
  {v.open&&<section aria-describedby={id+'-scope'} style={{display:'grid',gap:6,minWidth:0,padding:6,overflowWrap:'anywhere'}}>
   <p id={id+'-scope'} style={{margin:0,color:'var(--warn)'}}>参考のみ／外観HOLD・正本／数量／予算未反映</p>
   {ARCHIVE_GENERATED_PRIVATE_ROWS_V1.map(r=><button type="button" key={r.reservation} style={row} aria-pressed={v.selected===r.reservation} disabled={v.selected===r.reservation&&(v.pending||!!v.receipt)} onClick={()=>{setViewerLease(null);void c.select(scope,r.reservation,()=>details.current?.open===true);}}>
    <strong>{r.product} {r.sku}</strong><span style={{fontSize:12}}>{r.reservation}・{v.selected===r.reservation&&v.pending?'原本照合中…':v.selected===r.reservation&&v.receipt?'原本一致・未登録':'原本を照合（参考）'}</span>
   </button>)}
   {v.notice&&<p role="status" style={{margin:0}}>{v.notice}</p>}
   {v.receipt&&<div role="group" aria-label="原本照合結果" style={{display:'grid',gap:5,minWidth:0}} data-role="archive-generated-private-receipt">
    <strong>原本一致・隔離参考</strong>
    <span>資料寸法：{dim(v.receipt.sourceWdhMm)}</span><span>モデル寸法：{dim(v.receipt.modelWdhMm)}</span>
    {v.receipt.sourceWdhMm[1]===null&&<strong style={{color:'var(--warn)'}}>奥行はモデル推定・実製品未確認</strong>}
    <span style={{fontSize:12}}>{v.receipt.support}</span>
    <button type="button" style={control} aria-expanded={showViewer} onClick={()=>setViewerLease(showViewer?null:v.lease)}>{showViewer?'3D参考表示を閉じる':'3D原本を参考表示'}</button>
    {showViewer&&<><div ref={host} style={{width:'100%',minHeight:180,height:220,background:'#ebece8'}}/><div role="status">{viewerStatus}</div></>}
    <details><summary>出典・仕様・未確認事項</summary><p>{v.receipt.maker}／{v.receipt.reservation}／{v.receipt.modelState==='closed-static'?'閉鎖状態':'外観・静止状態'}</p><p>{v.receipt.sourceUseGuard}</p><p>Near {ARCHIVE_GENERATED_PRIVATE_PINS_V1[v.receipt.reservation].members.near.pin.bytes.toLocaleString('ja-JP')}B・{v.receipt.triangles[0]}tri。登録・設置・機能・サービス余裕未確認。</p>{v.receipt.sourceUrls.map((url,i)=><p key={url}><a href={url} target="_blank" rel="noreferrer">メーカー資料 {i+1}</a></p>)}</details>
   </div>}
   <button type="button" style={control} onClick={close}>参考を終了</button>
  </section>}
 </details>;
}
