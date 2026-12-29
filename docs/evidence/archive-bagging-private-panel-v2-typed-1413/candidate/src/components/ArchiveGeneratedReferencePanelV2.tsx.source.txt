import {useEffect,useRef,useState,useId,useCallback,type CSSProperties} from 'react';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {ArchiveGeneratedReferencePanelV1} from './ArchiveGeneratedReferencePanelV1';
import type {ArchiveReadScope,ArchiveScopeReader} from '../lib/archiveGeneratedReferenceSourceV1';
import {BaggingArchivePanelControllerV2,loadBaggingArchiveV2,type BaggingLoadV2} from '../lib/baggingArchivePanelControllerV2';
import {ids,metadata,verifyRoleGlb,type BaggingId,type BaggingLease} from '../lib/archiveBaggingReferenceV2/reference-v2.mjs';
import {verifyDecoded,disposeReferenceScene} from '../lib/archiveBaggingReferenceV2/decoded-role-v2.mjs';
const control:CSSProperties={minHeight:44,minWidth:0,width:'100%',boxSizing:'border-box'};
const label=(id:BaggingId)=>id==='archive-rcs512n-cart-in-v001'?'梱包作業台':'空カート';
type Mount=(host:HTMLElement,id:BaggingId,bytes:ArrayBuffer,live:()=>boolean)=>Promise<()=>void>;
/** Same isolated viewport treatment as V1, but hierarchical actual parser-association gate instead of flat-mesh name test. */
export const mountBaggingNearViewerV2:Mount=async(host,id,bytes,live)=>{
 let root:THREE.Group|undefined,renderer:THREE.WebGLRenderer|undefined,observer:ResizeObserver|undefined,disposed=false;
 const cleanup=()=>{if(disposed)return;disposed=true;observer?.disconnect();if(renderer){renderer.domElement.remove();renderer.dispose();}if(root)disposeReferenceScene(root);};
 try{
  const input=Uint8Array.from(new Uint8Array(bytes));if(!live()||!await verifyRoleGlb(id,'near',input)||!live())throw Error('source HOLD');
  const gltf=await new Promise<Awaited<ReturnType<GLTFLoader['loadAsync']>>>((resolve,reject)=>new GLTFLoader().parse(input.buffer,'',resolve,reject));root=gltf.scene;
  if(!live()||!verifyDecoded(id,'near',gltf))throw Error('decoded roles HOLD');
  const box=new THREE.Box3().setFromObject(root,true),size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3()),s=Math.max(size.x,size.y,size.z);
  renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(1.5,window.devicePixelRatio||1));renderer.setClearColor(0xebece8);renderer.outputColorSpace=THREE.SRGBColorSpace;
  const scene=new THREE.Scene();scene.add(root);scene.add(new THREE.HemisphereLight(0xffffff,0x8e8d85,2));const key=new THREE.DirectionalLight(0xffffff,2);key.position.set(2,3,2);scene.add(key);
  const cam=new THREE.PerspectiveCamera(42,1,.001,Math.max(10,s*20));cam.position.copy(center).add(new THREE.Vector3(1.75*s,1.1*s,1.95*s));cam.lookAt(center);
  const paint=()=>{if(disposed||!live()||!renderer)return;const w=Math.max(80,host.clientWidth),h=Math.max(180,Math.min(300,host.clientHeight||220));renderer.setSize(w,h,false);renderer.domElement.style.width='100%';renderer.domElement.style.height=h+'px';cam.aspect=w/h;cam.updateProjectionMatrix();renderer.render(scene,cam);};
  if(!live())throw Error('viewer stale');renderer.domElement.setAttribute('aria-label','隔離3D原本参考 '+metadata(id)?.sku);host.appendChild(renderer.domElement);paint();if(typeof ResizeObserver!=='undefined'){observer=new ResizeObserver(paint);observer.observe(host);}return cleanup;
 }catch(e){cleanup();throw e;}
};
type BaggingProps={scope:ArchiveReadScope;readScope:ArchiveScopeReader;loadSource?:BaggingLoadV2;mountViewer?:Mount};
export function BaggingReferencePanelV2({scope,readScope,loadSource=loadBaggingArchiveV2,mountViewer=mountBaggingNearViewerV2}:BaggingProps){
 const [,bump]=useState(0),ctrl=useRef<BaggingArchivePanelControllerV2|null>(null),details=useRef<HTMLDetailsElement>(null),host=useRef<HTMLDivElement>(null),id=useId();const [viewerLease,setViewerLease]=useState<BaggingLease|null>(null),[viewerStatus,setViewerStatus]=useState('');
 if(!ctrl.current)ctrl.current=new BaggingArchivePanelControllerV2(()=>bump(n=>n+1));const c=ctrl.current;c.bind(scope,readScope,loadSource);const v=c.view(scope),show=!!v.lease&&v.lease===viewerLease;const liveScope=useRef(scope);liveScope.current=scope;
 useEffect(()=>{c.mount();return()=>c.dispose();},[c]);useEffect(()=>{if(!show||!v.lease||!host.current)return;const e=host.current,l=v.lease;let active=true,release:(()=>void)|undefined;const live=()=>active&&details.current?.open===true&&c.leaseIsLive(l);const b=c.viewerBytes(liveScope.current);if(!b||!live())return;setViewerStatus('原本表示準備中');void mountViewer(e,l.metadata.selectionId,b,live).then(done=>{if(!live()){done();return;}release=done;setViewerStatus('隔離参考表示（外観HOLD）');}).catch(()=>{if(live())setViewerStatus('3D参考表示HOLD（原本照合済み）');});return()=>{active=false;release?.();};},[show,v.lease,c,mountViewer]);
 if(!scope.enabled)return null;const close=()=>{c.close(scope);setViewerLease(null);};
 return <details ref={details} open={v.open} className="model-reference-details" data-role="bagging-private-reference-panel-v2" onToggle={e=>{if(e.target===e.currentTarget)c.toggle(scope,e.currentTarget.open);}} onKeyDown={e=>{if(e.key==='Escape'&&details.current?.open){e.stopPropagation();e.preventDefault();close();details.current.open=false;details.current.querySelector('summary')?.focus();}else if((e.key==='Enter'||e.key===' ')&&e.target instanceof HTMLElement&&e.target.closest('summary,button'))e.stopPropagation();}}>
  <summary style={{minHeight:44,boxSizing:'border-box'}} onClick={()=>{if(details.current?.open)c.closing(scope);}}>梱包・運搬 モデル原本参照（2件）</summary>
  {v.open&&<section aria-describedby={id+'-scope'} style={{display:'grid',gap:6,minWidth:0,padding:6,overflowWrap:'anywhere'}}><p id={id+'-scope'} style={{margin:0,color:'var(--warn)'}}>寸法・外形参考／正本・数量・予算未反映</p>
   {ids.map(x=><button key={x} type="button" style={{...control,textAlign:'left',display:'grid',gap:2}} aria-pressed={v.selected===x} disabled={v.selected===x&&(v.pending||!!v.lease)} onClick={()=>{setViewerLease(null);void c.select(scope,x,()=>details.current?.open===true);}}><strong>{label(x)} {metadata(x)?.sku}</strong><span style={{fontSize:12}}>{v.selected===x&&v.pending?'原本照合中…':v.selected===x&&v.lease?'原本一致・隔離参考':'原本を照合'}</span></button>)}
   {v.notice&&<p role="status" style={{margin:0}}>{v.notice}</p>}
   {v.lease&&<div role="group" aria-label="隔離原本照合結果" data-role="bagging-private-reference-receipt-v2" style={{display:'grid',gap:5,minWidth:0}}><strong>資料外形 W{v.lease.metadata.sourceWDH[0]} × D{v.lease.metadata.sourceWDH[1]} × H{v.lease.metadata.sourceWDH[2]} mm</strong><span>{v.lease.metadata.status}・外観HOLD</span><button type="button" style={control} aria-expanded={show} onClick={()=>setViewerLease(show?null:v.lease)}>{show?'3D参考表示を閉じる':'3D原本を参考表示'}</button>
    {show&&<><div ref={host} style={{width:'100%',minHeight:180,height:220,background:'#ebece8'}}/><div role="status">{viewerStatus}</div></>}
    <details><summary>出典・未確認事項</summary><p>{v.lease.metadata.sku}／原本アーカイブSHA {v.lease.metadata.sourceArchive.sha256.slice(0,12)}…</p><p>{v.lease.metadata.sourceGuard}</p><p>Near {v.lease.receipts.near.triangles}tri・{v.lease.receipts.near.draws}draw。登録・配置・カート挿入・運用・購入・見積未確認。</p></details>
   </div>}<button style={control} type="button" onClick={close}>参考を終了</button>
  </section>}
 </details>;
}
/** One group mounted at a time, sharing the same existing App owner and authority. V1 source/component untouched. */
export function ArchiveGeneratedReferencePanelV2({scope,readScope}:Pick<BaggingProps,'scope'|'readScope'>){const [group,setGroup]=useState<'legacy'|'bagging'>('legacy'),active=useRef(group),latestRead=useRef(readScope);latestRead.current=readScope;const legacyRead=useCallback(()=>active.current==='legacy'?latestRead.current():null,[]),baggingRead=useCallback(()=>active.current==='bagging'?latestRead.current():null,[]);const choose=(next:'legacy'|'bagging')=>{active.current=next;setGroup(next);};
 if(!scope.enabled)return null;
 return <section className="model-reference-details" data-role="archive-generated-private-reference-panel-v2" aria-label="未登録モデル原本参照" style={{display:'grid',gap:5,minWidth:0}}><div role="group" aria-label="原本参照区分" style={{display:'grid',gridTemplateColumns:'repeat(2,minmax(0,1fr))',gap:4}}><button type="button" style={control} aria-pressed={group==='legacy'} onClick={()=>choose('legacy')}>冷蔵・浄水 (2)</button><button type="button" style={control} aria-pressed={group==='bagging'} onClick={()=>choose('bagging')}>梱包・運搬 (2)</button></div>{group==='legacy'?<ArchiveGeneratedReferencePanelV1 scope={scope} readScope={legacyRead}/>:<BaggingReferencePanelV2 scope={scope} readScope={baggingRead}/>}</section>;
}
