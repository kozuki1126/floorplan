import {useEffect,useRef,useState,useId,useCallback,type CSSProperties}from 'react';
import * as THREE from 'three';
import {GLTFLoader}from 'three/addons/loaders/GLTFLoader.js';
import {ArchiveGeneratedReferencePanelV1}from './ArchiveGeneratedReferencePanelV1';
import {BaggingReferencePanelV2}from './ArchiveGeneratedReferencePanelV2';
import type {ArchiveReadScope,ArchiveScopeReader}from '../lib/archiveGeneratedReferenceSourceV1';
import {ArchiveReferencePanelControllerCoreV3,EQUIPMENT_PROVIDER_V3,loadEquipmentArchiveV3,type EquipmentLoadV3}from '../lib/archiveEquipmentReferenceControllerV3';
import {metadata,verifyRoleGlb,type EquipmentId,type EquipmentLease,type EquipmentLod}from '../lib/archiveEquipmentReferenceV3/reference-equipment-v3.mjs';
import {verifyDecoded,disposeReferenceScene}from '../lib/archiveEquipmentReferenceV3/decoded-equipment-v3.mjs';
import {listRows,readout}from '../lib/archiveEquipmentReferenceV3/panel-readout-v3.mjs';
const control:CSSProperties={minHeight:44,minWidth:0,width:'100%',boxSizing:'border-box'};
const lods=['near','mid','far']as const;
type Mount=(host:HTMLElement,id:EquipmentId,lod:EquipmentLod,bytes:ArrayBuffer,live:()=>boolean)=>Promise<()=>void>;
/** Single isolated viewer only; source and decoded checks before WebGL. */
export const mountEquipmentViewerV3:Mount=async(host,id,lod,bytes,live)=>{
 let root:THREE.Group|undefined,renderer:THREE.WebGLRenderer|undefined,observer:ResizeObserver|undefined,disposed=false;
 const cleanup=()=>{if(disposed)return;disposed=true;observer?.disconnect();if(renderer){renderer.domElement.remove();renderer.dispose();}if(root)disposeReferenceScene(root);};
 try{
  const input=Uint8Array.from(new Uint8Array(bytes));if(!live()||!await verifyRoleGlb(id,lod,input)||!live())throw Error('source HOLD');
  const gltf=await new Promise<Awaited<ReturnType<GLTFLoader['loadAsync']>>>((resolve,reject)=>new GLTFLoader().parse(input.buffer,'',resolve,reject));root=gltf.scene;
  if(!live()||!verifyDecoded(id,lod,gltf))throw Error('decoded roles HOLD');
  const box=new THREE.Box3().setFromObject(root,true),size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3()),s=Math.max(size.x,size.y,size.z);
  if(!Number.isFinite(s)||s<=0)throw Error('box HOLD');
  renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(1.5,window.devicePixelRatio||1));renderer.setClearColor(0xebece8);renderer.outputColorSpace=THREE.SRGBColorSpace;
  const scene=new THREE.Scene();scene.add(root);scene.add(new THREE.HemisphereLight(0xffffff,0x8e8d85,2));const key=new THREE.DirectionalLight(0xffffff,2);key.position.set(2,3,2);scene.add(key);
  const cam=new THREE.PerspectiveCamera(42,1,.001,Math.max(10,s*20));cam.position.copy(center).add(new THREE.Vector3(1.75*s,1.1*s,1.95*s));cam.lookAt(center);
  const paint=()=>{if(disposed||!live()||!renderer)return;const w=Math.max(80,host.clientWidth),h=Math.max(180,Math.min(300,host.clientHeight||220));renderer.setSize(w,h,false);renderer.domElement.style.width='100%';renderer.domElement.style.height=h+'px';cam.aspect=w/h;cam.updateProjectionMatrix();renderer.render(scene,cam);};
  if(!live())throw Error('viewer stale');renderer.domElement.setAttribute('aria-label','隔離3D原本参考 '+metadata(id)?.sku+' '+lod.toUpperCase());host.appendChild(renderer.domElement);paint();if(typeof ResizeObserver!=='undefined'){observer=new ResizeObserver(paint);observer.observe(host);}return cleanup;
 }catch(e){cleanup();throw e;}
};
type EquipmentProps={scope:ArchiveReadScope;readScope:ArchiveScopeReader;loadSource?:EquipmentLoadV3;mountViewer?:Mount};
export function EquipmentReferencePanelV3({scope,readScope,loadSource=loadEquipmentArchiveV3,mountViewer=mountEquipmentViewerV3}:EquipmentProps){
 const [,bump]=useState(0),ctrl=useRef<ArchiveReferencePanelControllerCoreV3<EquipmentId,EquipmentLease>|null>(null),details=useRef<HTMLDetailsElement>(null),host=useRef<HTMLDivElement>(null),id=useId();const [viewerLease,setViewerLease]=useState<EquipmentLease|null>(null),[viewerLod,setViewerLod]=useState<EquipmentLod>('near'),[viewerStatus,setViewerStatus]=useState('');
 if(!ctrl.current)ctrl.current=new ArchiveReferencePanelControllerCoreV3(()=>bump(n=>n+1),EQUIPMENT_PROVIDER_V3);const c=ctrl.current;c.bind(scope,readScope,loadSource);const v=c.view(scope),show=!!v.lease&&v.lease===viewerLease,selected=v.selected&&v.lease?readout(v.selected,v.lease,c.readLeaseScope):null;const liveScope=useRef(scope);liveScope.current=scope;
 useEffect(()=>{c.mount();return()=>c.dispose();},[c]);
 useEffect(()=>{if(!show||!v.lease||!host.current)return;const e=host.current,l=v.lease;let active=true,release:(()=>void)|undefined;const live=()=>active&&details.current?.open===true&&c.leaseIsLive(l);const b=c.viewerBytes(liveScope.current,viewerLod);if(!b||!live())return;setViewerStatus('原本表示準備中');void mountViewer(e,l.metadata.selectionId,viewerLod,b,live).then(done=>{if(!live()){done();return;}release=done;setViewerStatus('隔離参考表示（外観HOLD）');}).catch(()=>{if(live())setViewerStatus('3D参考表示HOLD（原本照合済み）');});return()=>{active=false;release?.();};},[show,v.lease,c,mountViewer,viewerLod]);
 if(!scope.enabled)return null;
 const close=()=>{c.close(scope);setViewerLease(null);setViewerLod('near');};
 return <details ref={details} open={v.open} className="model-reference-details" data-role="equipment-private-reference-panel-v3" onToggle={e=>{if(e.target===e.currentTarget)c.toggle(scope,e.currentTarget.open);}} onKeyDown={e=>{if(e.key==='Escape'&&details.current?.open){e.stopPropagation();e.preventDefault();close();details.current.open=false;details.current.querySelector('summary')?.focus();}else if((e.key==='Enter'||e.key===' ')&&e.target instanceof HTMLElement&&e.target.closest('summary,button'))e.stopPropagation();}}>
  <summary style={{minHeight:44,boxSizing:'border-box'}} onClick={()=>{if(details.current?.open)c.closing(scope);}}>機器・架台 モデル原本参照（2件）</summary>
  {v.open&&<section aria-describedby={id+'-scope'} style={{display:'grid',gap:6,minWidth:0,padding:6,overflowWrap:'anywhere'}}><p id={id+'-scope'} style={{margin:0,color:'var(--warn)'}}>未登録／正本・数量・予算未反映</p>
   {listRows().map(r=><button key={r.selectionId} type="button" style={{...control,textAlign:'left',display:'grid',gap:2}} aria-pressed={v.selected===r.selectionId} disabled={v.selected===r.selectionId&&(v.pending||!!v.lease)} onClick={()=>{setViewerLease(null);setViewerLod('near');void c.select(scope,r.selectionId,()=>details.current?.open===true);}}><strong>{r.label} {r.sku}</strong><span style={{fontSize:12}}>{v.selected===r.selectionId&&v.pending?'原本照合中…':v.selected===r.selectionId&&v.lease?'原本一致・隔離参考':'原本を照合'}</span></button>)}
   {v.notice&&<p role="status" style={{margin:0}}>{v.notice}</p>}
   {selected&&v.lease&&<div role="group" aria-label="隔離原本照合結果" data-role="equipment-private-reference-receipt-v3" style={{display:'grid',gap:5,minWidth:0}}>
    <strong>資料外形 W{selected.sourceWDH[0]} × D{selected.sourceWDH[1]} × H{selected.sourceWDH[2]} mm</strong>
    <span style={{color:'var(--warn)'}}>外観・設置・動作 HOLD</span><span>{selected.lods.map(l=>l.lod.toUpperCase()+' '+l.triangles+'tri').join(' ／ ')} 照合済</span>
    <button type="button" style={control} aria-expanded={show} onClick={()=>setViewerLease(show?null:v.lease)}>{show?'3D参考表示を閉じる':'3D原本を参考表示'}</button>
    {show&&<><div role="group" aria-label="原本 LOD" style={{display:'grid',gridTemplateColumns:'repeat(3,minmax(0,1fr))',gap:4}}>{lods.map(l=><button key={l} type="button" style={control} aria-pressed={viewerLod===l} onClick={()=>setViewerLod(l)}>{l.toUpperCase()}</button>)}</div><div ref={host} style={{width:'100%',minHeight:180,height:220,background:'#ebece8'}}/><div role="status">{viewerStatus}</div></>}
    <details><summary>出典・未確認事項</summary><p>{selected.reservation}／{selected.maker} {selected.sku}／原本SHA {selected.sourceArchiveSHA.slice(0,12)}…</p><p>{selected.sourceGuard}</p>{selected.sourceUrls.map((u,i)=><p key={u}><a href={u} target="_blank" rel="noreferrer noopener">メーカー資料 {i+1}</a></p>)}<p>登録・配置・取付・動作・予算未確認。</p></details>
   </div>}<button style={control} type="button" onClick={close}>参考を終了</button>
  </section>}
 </details>;
}
/** V3 only: existing V1/V2 groups remain exact components, one mounted at once. */
export function ArchiveGeneratedReferencePanelV3({scope,readScope}:Pick<EquipmentProps,'scope'|'readScope'>){
 const [group,setGroup]=useState<'legacy'|'bagging'|'equipment'>('legacy'),active=useRef(group),latestRead=useRef(readScope);latestRead.current=readScope;
 const legacyRead=useCallback(()=>active.current==='legacy'?latestRead.current():null,[]),baggingRead=useCallback(()=>active.current==='bagging'?latestRead.current():null,[]),equipmentRead=useCallback(()=>active.current==='equipment'?latestRead.current():null,[]);
 const choose=(next:typeof group)=>{active.current=next;setGroup(next);};
 if(!scope.enabled)return null;
 return <section className="model-reference-details" data-role="archive-generated-private-reference-panel-v3" aria-label="未登録モデル原本参照" style={{display:'grid',gap:5,minWidth:0}}>
  <div role="group" aria-label="原本参照区分" style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(110px,1fr))',gap:4}}>
   <button type="button" style={control} aria-pressed={group==='legacy'} onClick={()=>choose('legacy')}>冷蔵・浄水 (2)</button><button type="button" style={control} aria-pressed={group==='bagging'} onClick={()=>choose('bagging')}>梱包・運搬 (2)</button><button type="button" style={control} aria-pressed={group==='equipment'} onClick={()=>choose('equipment')}>機器・架台 (2)</button>
  </div>
  {group==='legacy'?<ArchiveGeneratedReferencePanelV1 scope={scope} readScope={legacyRead}/>:group==='bagging'?<BaggingReferencePanelV2 scope={scope} readScope={baggingRead}/>:<EquipmentReferencePanelV3 scope={scope} readScope={equipmentRead}/>}
 </section>;
}
