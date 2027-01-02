import {resolveNativeFloorQualification} from '../lib/nativeFloorQualification';
import {useEffect,useRef,useState} from 'react';
import * as THREE from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {NATIVE_REFERENCE_CATALOG} from '../lib/nativeCatalogData';
import {acquireNativeReference,acquireNativeReferenceRole,decodeNativeReference,disposeNativeReference} from '../lib/nativeCatalogAcquisition';
import {availableReferenceLods,formatReferenceEnvelopeMm,formatReferenceWdhMm,type CatalogEntry,type Lod} from '../lib/nativeCatalogRelease';
const modeLabels={floor:'床置参考',surface:'台上参考',wall:'壁付参考',ceiling:'天井参考',embedded:'埋込参考',component:'部材参考',unknown:'設置方式未確認'} as const;
const control={minHeight:44,minWidth:0,overflowWrap:'anywhere'} as const;
const formatDims=formatReferenceEnvelopeMm;
type Ready={entry:CatalogEntry;root:THREE.Group;bytes:Uint8Array<ArrayBuffer>};
/** Separate read-only model view. No App mutation callbacks, IndexedDB, fixture types, or ordinary output. */
export function NativeReferenceCatalog({onFloorTrial}:{onFloorTrial?:(entry:CatalogEntry)=>Promise<void>}={}){
 const [open,setOpen]=useState(false),[query,setQuery]=useState(''),[selected,setSelected]=useState<string>(''),[page,setPage]=useState(0),[status,setStatus]=useState(''),[ready,setReady]=useState<Ready|null>(null),[busy,setBusy]=useState(false);
 const requestRef=useRef<AbortController|null>(null),sceneRef=useRef<THREE.Group|null>(null),mounted=useRef(false),canvasRef=useRef<HTMLCanvasElement>(null),rotateRef=useRef<((turn:number)=>void)|null>(null);
 const cleanup=()=>{
  requestRef.current?.abort(); // Keep the lease until uninterruptible GLTF parse settles.
  const root=sceneRef.current;sceneRef.current=null;if(root)disposeNativeReference(root);
 };
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;cleanup();};},[]);
 const close=()=>{cleanup();setReady(null);if(!requestRef.current)setBusy(false);setStatus('');setSelected('');};
 const filtered=NATIVE_REFERENCE_CATALOG.filter(e=>[e.manufacturer,e.model,e.label,formatDims(e)].some(s=>s.normalize('NFKC').toLowerCase().includes(query.normalize('NFKC').toLowerCase())));
 const entry=NATIVE_REFERENCE_CATALOG.find(e=>e.id===selected);
 const current=(request:AbortController)=>mounted.current&&requestRef.current===request&&!request.signal.aborted;
 const load=async(e:CatalogEntry)=>{
  if(requestRef.current)return;close();setSelected(e.id);setBusy(true);setStatus('原寸モデル確認中');
  const request=new AbortController();requestRef.current=request;
  const timeout=window.setTimeout(()=>{if(current(request))setStatus('取得時間上限／代替なし');request.abort();},20000);
  try{
   const bytes=await acquireNativeReference(e,document.baseURI,request.signal);
   const root=await decodeNativeReference(e,bytes,request.signal);
   if(!current(request)){disposeNativeReference(root);return;}
   sceneRef.current=root;setReady({entry:e,root,bytes});setStatus('原寸・公開用モデルの照合済');
  }catch(err){
   if(current(request))setStatus(err instanceof Error?err.message:'モデル参照保留');
  }finally{window.clearTimeout(timeout);if(requestRef.current===request){requestRef.current=null;if(mounted.current)setBusy(false);}}
 };
 useEffect(()=>{
  if(!ready||!canvasRef.current)return;
  let renderer:THREE.WebGLRenderer|undefined,controls:OrbitControls|undefined,scene:THREE.Scene|undefined;
  try{
   renderer=new THREE.WebGLRenderer({canvas:canvasRef.current,antialias:true,alpha:true});renderer.setPixelRatio(1);renderer.setSize(320,200,false);
   scene=new THREE.Scene();scene.background=new THREE.Color(0xe9eeef);scene.add(ready.root);
   const box=new THREE.Box3().setFromObject(ready.root),center=box.getCenter(new THREE.Vector3()),size=box.getSize(new THREE.Vector3()),radius=Math.max(size.length()*.5,.01);
   const camera=new THREE.PerspectiveCamera(38,320/200,Math.max(radius*.005,.0001),radius*40);camera.position.copy(center.clone().add(new THREE.Vector3(1,.75,1.3).normalize().multiplyScalar(radius*3.7)));
   controls=new OrbitControls(camera,renderer.domElement);controls.target.copy(center);controls.enableDamping=false;controls.enablePan=false;controls.minDistance=radius*1.4;controls.maxDistance=radius*12;controls.update();
   scene.add(new THREE.HemisphereLight(0xffffff,0x77858b,2));const light=new THREE.DirectionalLight(0xffffff,2.5);light.position.copy(center.clone().add(new THREE.Vector3(2,4,3).multiplyScalar(radius)));scene.add(light);
   const draw=()=>renderer!.render(scene!,camera);controls.addEventListener('change',draw);draw();
   rotateRef.current=(turn)=>{camera.position.sub(center).applyAxisAngle(new THREE.Vector3(0,1,0),turn).add(center);controls!.update();draw();};
  }catch{setStatus('3D表示環境未確認。公開用GLBの取得は可能です。');}
  return()=>{rotateRef.current=null;controls?.dispose();scene?.remove(ready.root);renderer?.dispose();renderer?.forceContextLoss();};
 },[ready]);
 const save=(e:CatalogEntry,lod:Lod,bytes:Uint8Array<ArrayBuffer>)=>{
  const url=URL.createObjectURL(new Blob([bytes],{type:'model/gltf-binary'}));
  const a=document.createElement('a');a.href=url;a.download=e.id+'-'+e.revision+'-'+lod+'.glb';document.body.append(a);
  try{a.click();}finally{a.remove();window.setTimeout(()=>URL.revokeObjectURL(url),1000);}
 };
 const download=async(e:CatalogEntry,lod:Lod)=>{
  if(requestRef.current||!e.lods[lod])return;
  // Same content SHA aliases reuse already verified Near bytes. Distinct roles get their own verified stream.
  if(ready?.entry.id===e.id&&ready.entry.lods.near.sha256===e.lods[lod]?.sha256){
   try{save(e,lod,ready.bytes);setStatus('公開用GLBの保存を開始しました');}catch{setStatus('公開用GLBの保存に失敗しました');}return;
  }
  const request=new AbortController();requestRef.current=request;setBusy(true);setStatus('公開用GLB照合中');
  const timeout=window.setTimeout(()=>{if(current(request))setStatus('取得時間上限／代替なし');request.abort();},20000);
  try{const bytes=await acquireNativeReferenceRole(e,lod,document.baseURI,request.signal);if(!current(request))return;save(e,lod,bytes);setStatus('公開用GLBの保存を開始しました');}
  catch(err){if(current(request))setStatus(err instanceof Error?err.message:'公開用GLB取得保留');}
  finally{window.clearTimeout(timeout);if(requestRef.current===request){requestRef.current=null;if(mounted.current)setBusy(false);}}
 };
 return <details className="catalog-disclosure" data-role="native-reference-catalog" onToggle={event=>{const next=event.currentTarget.open;setOpen(next);if(!next)close();}}>
  <summary style={control}><span>{onFloorTrial?'実モデル参照・床置参考':'実モデル参照（配置不可）'}</span><span className="catalog-count">{NATIVE_REFERENCE_CATALOG.length}</span></summary>
  {open&&<div className="catalog-content" style={{display:'grid',gap:8}}>
   <small className="hint">{onFloorTrial?'原寸GLBの閲覧・個別取得。原寸確認済みの指定型式のみ図面へ床置参考追加を試せます。価格未確認。':'原寸GLBの閲覧・個別取得のみ。図面・数量・価格は変更しません。'}</small>
   <input type="search" aria-label="実モデル検索" value={query} style={control} placeholder="メーカー・型番・寸法" onChange={event=>{close();setQuery(event.target.value);setPage(0);}}/>
   <span role="status" aria-live="polite">{filtered.length}件</span>
   <div className="asset-preset-list" aria-label="参照モデル検索結果">{filtered.slice(page*12,page*12+12).map(e=><button key={e.id} type="button" className="asset-preset" style={control} aria-pressed={selected===e.id} onClick={()=>{close();setSelected(e.id);}}><span className="asset-preset-main"><span className="asset-preset-name">{e.model} {e.label}</span><small className="asset-preset-details">{formatDims(e)}・{modeLabels[e.physicalMode]}</small></span></button>)}</div>
   {filtered.length>12&&<div style={{display:'flex',gap:6}}><button type="button" style={control} disabled={!page} onClick={()=>{close();setPage(i=>i-1);}}>前へ</button><button type="button" style={control} disabled={(page+1)*12>=filtered.length} onClick={()=>{close();setPage(i=>i+1);}}>次へ</button></div>}
   {entry&&<section aria-label="選択中の参照モデル" style={{display:'grid',gap:6}}>
    <strong>{entry.manufacturer} {entry.model}</strong><small>{modeLabels[entry.physicalMode]}／Near実モデル外形 {formatDims(entry)}</small>
    {entry.nominalWDHMm&&<small>公称 {formatReferenceWdhMm(entry.nominalWDHMm)}（実外形と別）</small>}
    <small className="hint">{resolveNativeFloorQualification(entry)?.warning??entry.warning}</small>{entry.sourceUrl&&<a href={entry.sourceUrl} target="_blank" rel="noreferrer noopener">メーカー資料</a>}
    <button type="button" style={control} className="secondary" disabled={busy||!!ready} onClick={()=>void load(entry)}>Near 3Dモデルを確認</button>
    <span role="status" aria-live="polite">{status}</span>
    {ready&&<><canvas ref={canvasRef} aria-label="原寸参照モデル3D（説明用照明）" width={320} height={200} style={{width:'100%',height:'auto',aspectRatio:'8 / 5',display:'block'}}/>
    <div style={{display:'flex',gap:6}}><button type="button" style={control} onClick={()=>rotateRef.current?.(-Math.PI/6)}>左へ回転</button><button type="button" style={control} onClick={()=>rotateRef.current?.(Math.PI/6)}>右へ回転</button></div>
    </>}
    <div aria-label="公開用GLBの個別取得" style={{display:'grid',gap:4}}>{availableReferenceLods(entry).map(({lod,aliasOf})=><button key={lod} type="button" style={control} className="secondary" disabled={busy} onClick={()=>void download(entry,lod)}>公開用GLBを取得：{lod.toUpperCase()}{aliasOf?'（'+aliasOf.toUpperCase()+'と同一）':''}</button>)}</div>
    {onFloorTrial&&resolveNativeFloorQualification(entry)&&<button type="button" style={control} className="secondary" disabled={busy} onClick={()=>void onFloorTrial(entry)}>床置参考配置（設置・価格未認証）</button>}
    <button type="button" style={control} onClick={close}>参照を閉じる</button>
   </section>}
  </div>}
 </details>;
}
