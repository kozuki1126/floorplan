/** Disposable independent M8 authored fixture proof; not the app nor normal readiness. */
import * as THREE from 'three';
import {deriveTenantFrontageGeometry} from './src/lib/tenantFrontageGeometry';
import {buildTenantDepthConceptScene} from './src/lib/tenantDepthConceptScene';
import {prepareTenantDepthFixtureRosterScene} from './src/lib/tenantDepthFixtureRosterScene';
import type {TenantDepthRosterSource} from './src/lib/tenantDepthFixtureRosterAdmission';
import type {TenantDepthConceptSelection} from './src/lib/tenantDepthConceptAdmission';
import type {TenantConceptSceneCandidate} from './src/lib/tenantConceptThreeScene';
import {candidateProgramPreparationAudit,candidateProgramStabilizationDecision,CANDIDATE_PROGRAM_STABILIZATION_MAX_FRAMES as MAX_FRAMES,CANDIDATE_PROGRAM_STABILIZATION_BUDGET_MS as BUDGET,compileExactCandidateScene,renderCandidateRollbackFrame} from './src/components/ThreePreview';
const query=new URLSearchParams(location.search),mode=query.get('mode')??'warm',layout=query.get('layout')??'A';const width=960,height=540,canvas=document.querySelector<HTMLCanvasElement>('#proof-canvas')!,notice=document.querySelector<HTMLElement>('#notice')!,button=document.querySelector<HTMLButtonElement>('#rollback')!;
const output=window as typeof window&{__m8Proof?:unknown;__m8Pixels?:Record<string,string>};
const receipt:Record<string,unknown>={scope:'isolated exact two authored Far references, not app readiness/actual optical/installation/hardware certification',pass:false,mode,layout,frames:[],policy:{maxFrames:MAX_FRAMES,budgetMs:BUDGET},threeRevision:THREE.REVISION};output.__m8Proof=receipt;output.__m8Pixels={};
const state=(s:string)=>{canvas.dataset.proofState=s;notice.textContent=s==='PASS'?'登録什器2点・実Far参考描画。材質・施工未認証。':s==='EXPECTED-SOURCE-HOLD'?'登録什器配置条件HOLD（原本取得・描画なし）':s==='ROLLED-BACK'?'什器なし内装奥行き参考へ復帰（通常アプリではない）':s==='HOLD'?'独立参考3D HOLD：'+String(receipt.failure):'独立M9実描画準備中';};
function assert(v:unknown,label:string):asserts v{if(!v)throw Error(label);}
const same=(a:readonly unknown[],b:readonly unknown[])=>a.length===b.length&&a.every((v,i)=>v===b[i]);
const ids=(r:THREE.WebGLRenderer)=>r.info.programs?.map(p=>p.id).sort((a,b)=>a-b)??[];
const raf=()=>new Promise<void>(r=>requestAnimationFrame(()=>r()));
let renderer:THREE.WebGLRenderer|undefined,base:TenantConceptSceneCandidate|undefined,cand:TenantConceptSceneCandidate|undefined,closed=false;
const generation=new AbortController();
function payload(c:TenantConceptSceneCandidate){return c.root.children.map(m=>{assert(m instanceof THREE.Mesh&&!Array.isArray(m.material),'direct role proof');const g=m.geometry,mat=m.material;assert(mat instanceof THREE.MeshBasicMaterial||mat instanceof THREE.MeshStandardMaterial,'material-type-hold');return {role:String(m.userData.role),positions:Array.from(g.getAttribute('position').array),indices:Array.from(g.index!.array),matrixWorld:m.matrixWorld.toArray(),baseColor:mat.color.toArray()};});}
async function main(){
 assert(['A','B','C','D'].includes(layout),'source-layout-hold');
 const pins:Record<string,string>={A:'a36450b7c03e32c498bd964fbfb992acb7a532252f333e4963a041af01ed7c5c',B:'d5671e18f6cbd2db9532a174624f0278ca2f6593311028821ceca16cf50c8152',C:'0c48b61e9750d7282fdf8adda5dd4ca00bd9319834ce7b09774153a2a7b6ed4a',D:'c0b8e17a1df7510ba89938c838860487d941ae9b9bd7aaa2d05a98f7b8125434'};
 const response=await fetch('/m9-source-fixtures/m9-'+layout+'.json');assert(response.ok,'input-fetch-hold');const bytes=await response.arrayBuffer();
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).map(n=>n.toString(16).padStart(2,'0')).join('');receipt.inputSha256=digest;assert(digest===pins[layout],'input-pin-hold');
 const source=JSON.parse(new TextDecoder().decode(bytes))as TenantDepthRosterSource,snapshot=JSON.stringify(source),fixtureIds=['authored-bl007','authored-bl004']as const;
 const selection:TenantDepthConceptSelection={commonAreaId:'common',frontEntranceId:'entry',wallId:'interior-wall',passageId:'passage',stationMm:2800,normalOffsetMm:3900,verticalFovDeg:60};
 const m=deriveTenantFrontageGeometry(source.project.tenantContext,source.levels,source.project.tenantFrontageLayouts,['e2']);assert(m.ok,'master-hold');
 const aspect=width/height,current=()=>!closed&&snapshot===JSON.stringify(source);
 if(layout==='C'||layout==='D'){
  const progress:string[]=[],p=await prepareTenantDepthFixtureRosterScene({source,master:m.master,selection,aspect,fixtureIds},current,generation.signal,id=>progress.push(id));
  assert(!p.ok&&p.reason===(layout==='C'?'roster-fixture-overlap-or-contact-hold':'roster-current-level-complete-pair-hold')&&progress.length===0&&p.disposedSourceIds.length===0,'negative-source-before-allocation-hold');
  receipt.reason=p.reason;receipt.nativeParseCount=0;receipt.rendererAllocated=false;receipt.sourceExact=current();receipt.pass=true;receipt.result='PASS_EXPECTED_SOURCE_HOLD';state('EXPECTED-SOURCE-HOLD');return;
 }
 const A=buildTenantDepthConceptScene(source,m.master,selection,aspect);assert(A.ok,'M7-source-hold');base=A.candidate;
 const p=await prepareTenantDepthFixtureRosterScene({source,master:m.master,selection,aspect,fixtureIds},current,generation.signal);assert(p.ok,p.ok?'':'M9-prepare-HOLD:'+p.reason);
 const B=p.owned.take();assert(B,'M9-owned-transfer-hold');cand=B.candidate;receipt.roster=B.roster;receipt.lightingScope=B.lightingScope;
 const a=base,b=cand;assert(a.expectedDraws===8&&a.expectedTriangles===48&&b.expectedDraws===16&&b.expectedTriangles===884&&b.textureCount===0,'exact-scene-budget-hold');
 a.scene.updateMatrixWorld(true);b.scene.updateMatrixWorld(true);
 const ap=payload(a),bp=payload(b);assert(JSON.stringify(ap)===JSON.stringify(bp.slice(0,8))&&same(Array.from(a.camera.matrixWorld.toArray()),Array.from(b.camera.matrixWorld.toArray()))&&same(Array.from(a.camera.projectionMatrix.toArray()),Array.from(b.camera.projectionMatrix.toArray())),'M7-source-or-camera-mutated');
 receipt.baseSourceExact=true;receipt.camera={eye:a.camera.position.toArray(),projection:a.camera.projectionMatrix.toArray(),matrixWorld:a.camera.matrixWorld.toArray(),fov:a.camera.fov,aspect};receipt.sourceExact=snapshot===JSON.stringify(source);receipt.allocated={A:{draws:8,triangles:48,roles:a.expectedRoleIds},B:{draws:16,triangles:884,roles:b.expectedRoleIds}};
 renderer=new THREE.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});const rr=renderer,gl=rr.getContext();rr.setPixelRatio(1);rr.setSize(width,height,false);rr.info.autoReset=true;rr.outputColorSpace=THREE.SRGBColorSpace;
 assert(!gl.isContextLost()&&gl.getError()===gl.NO_ERROR&&rr.getRenderTarget()===null,'initial-gl');receipt.renderer={renderer:gl.getParameter(gl.RENDERER),version:gl.getParameter(gl.VERSION),width:canvas.width,height:canvas.height};
 assert(mode==='cold'||mode==='warm','mode-hold');
 type Lut={texture:THREE.DataTexture;handle:WebGLTexture;words:Uint16Array};
 const observe=(material:THREE.Material):Lut=>{
  assert(rr.properties.has(material),'dfg-material-render-properties-missing');
  const props=rr.properties.get(material) as {uniforms?:{dfgLUT?:{value?:unknown}}},t=props.uniforms?.dfgLUT?.value;
  assert(t instanceof THREE.DataTexture&&t.name==='DFG_LUT'&&t.format===THREE.RGFormat&&t.type===THREE.HalfFloatType&&t.minFilter===THREE.LinearFilter&&t.magFilter===THREE.LinearFilter&&t.wrapS===THREE.ClampToEdgeWrapping&&t.wrapT===THREE.ClampToEdgeWrapping&&!t.generateMipmaps,'dfg-exact-texture-metadata-hold');
  const img=t.image as {data:unknown;width:number;height:number};assert(img.width===16&&img.height===16&&img.data instanceof Uint16Array&&img.data.length===512,'dfg-exact-data-shape-hold');
  assert(rr.properties.has(t),'dfg-texture-not-uploaded');
  const own=rr.properties.get(t) as {__webglTexture?:unknown},handle=own.__webglTexture;assert(handle instanceof WebGLTexture&&gl.isTexture(handle),'dfg-live-handle-hold');
  return {texture:t,handle,words:img.data};
 };
 const exactSameLut=(a:Lut,b:Lut)=>a.texture===b.texture&&a.handle===b.handle&&a.words===b.words&&rr.properties.has(a.texture)&&((rr.properties.get(a.texture) as {__webglTexture?:unknown}).__webglTexture===a.handle)&&gl.isTexture(a.handle);
 const fingerprint=async(l:Lut)=>{const bytes=new Uint8Array(l.words.length*2),d=new DataView(bytes.buffer);for(let i=0;i<l.words.length;i++)d.setUint16(i*2,l.words[i]!,true);const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).map(n=>n.toString(16).padStart(2,'0')).join('');return {name:l.texture.name,width:16,height:16,format:l.texture.format,type:l.texture.type,byteLength:bytes.length,sha256:digest,sourceExact:digest==='b41ba8e2bd29fa007dfbf034d4d58b853f378062183847846b1f6d228f2c7e79',liveHandle:gl.isTexture(l.handle)};};
 let warm:Lut|undefined,observed:Lut|undefined;
 if(mode==='warm'){
  // Separate standalone warm-only protocol. Actual explicit temporary standard
  // material draw, not manual initTexture, no app or normal renderer prewarm.
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(45,width/height,.1,10);camera.position.z=2;camera.updateMatrixWorld(true);
  const geo=new THREE.PlaneGeometry(1,1),mat=new THREE.MeshStandardMaterial({color:0x999999,roughness:.5,metalness:.2}),mesh=new THREE.Mesh(geo,mat);
  scene.add(mesh,new THREE.AmbientLight(0xffffff,.65));const light=new THREE.DirectionalLight(0xffffff,1.6);light.position.set(1,2,3);scene.add(light);
  try{assert(Number(rr.info.memory.textures)===0,'warm-initial-texture-hold');rr.render(scene,camera);warm=observe(mat);const fp=await fingerprint(warm);
   assert(fp.sourceExact&&fp.liveHandle&&rr.info.render.calls===1&&rr.info.render.triangles===2&&Number(rr.info.memory.textures)===1&&Number(rr.info.memory.geometries)===1&&gl.getError()===gl.NO_ERROR,'warm-preflight-hold');
   receipt.warmPreflight={actualDraws:1,triangles:2,textureCount:1,fingerprint:fp};
  }finally{geo.dispose();mat.dispose();scene.clear();}
  assert(warm&&Number(rr.info.memory.textures)===1&&Number(rr.info.memory.geometries)===0&&ids(rr).length===0&&gl.isTexture(warm.handle),'warm-disposal-baseline-hold');receipt.warmAfterTemporaryDisposal={textureCount:1,geometryCount:0,programs:ids(rr),sameLiveHandle:true};
 }
 const stable=()=>current()&&!gl.isContextLost()&&canvas.width===width&&canvas.height===height&&rr.getRenderTarget()===null&&rr.info.autoReset;
 const measure=()=>({draws:rr.info.render.calls,triangles:rr.info.render.triangles,lines:rr.info.render.lines,points:rr.info.render.points,programs:ids(rr),textures:rr.info.memory.textures,geometries:rr.info.memory.geometries,glError:gl.getError(),contextLost:gl.isContextLost()});
 async function proof(name:string,x:TenantConceptSceneCandidate,baselineGeo:number,baselineTextures:number,baselinePrograms:number[]){
  const hooks:string[]=[],restore:{mesh:THREE.Mesh;old:THREE.Object3D['onBeforeRender']}[]=[];let hookError=false;
  const expectedRoles=x.expectedRoleIds;assert(expectedRoles&&expectedRoles.length===x.expectedDraws,'expected-role-inventory');
  for(const mesh of x.root.children){assert(mesh instanceof THREE.Mesh,'direct-mesh');restore.push({mesh,old:mesh.onBeforeRender});mesh.onBeforeRender=(r,s,c,g,m)=>{if(r!==rr||s!==x.scene||c!==x.camera||g!==mesh.geometry||m!==mesh.material||hooks.length>=x.expectedDraws)hookError=true;else hooks.push(String(mesh.userData.role));};}
  try{const begin=performance.now(),valid=()=>stable()&&performance.now()-begin<=BUDGET;await compileExactCandidateScene(rr,x.scene,x.camera,valid);assert(valid()&&gl.getError()===gl.NO_ERROR&&rr.info.memory.textures===baselineTextures,name+'-compile-hold');
   let previous:number[]|undefined,stableFrames=0,start=performance.now();
   for(let frame=1;frame<=MAX_FRAMES;frame++){await raf();assert(stable()&&performance.now()-start<=BUDGET&&gl.getError()===gl.NO_ERROR,name+'-pre-frame-hold');hooks.length=0;hookError=false;rr.render(x.scene,x.camera);
    const got=measure(),elapsed=performance.now()-start,hookOk=!hookError&&same([...hooks].sort(),[...expectedRoles].sort())&&new Set(hooks).size===hooks.length;
    const countOk=got.draws===x.expectedDraws&&got.triangles===x.expectedTriangles&&got.lines===0&&got.points===0&&got.textures===baselineTextures&&got.geometries===baselineGeo+x.expectedDraws;
    (receipt.frames as unknown[]).push({name,frame,elapsed,hookRoles:[...hooks],hookOk,countOk,...got});
    if(name==='B-M9'&&frame===1){
     output.__m8Pixels!.B=canvas.toDataURL('image/png');const mats=x.root.children.filter(o=>String(o.userData.role).startsWith('fixture-reference:')).map(o=>{assert(o instanceof THREE.Mesh&&!Array.isArray(o.material)&&o.material instanceof THREE.MeshStandardMaterial,'dfg-eight-source-materials-hold');return o.material;});
     assert(mats.length===8&&mats.every(m=>!Object.values(m).some(v=>v instanceof THREE.Texture)),'dfg-source-map-absence-hold');const luts=mats.map(observe);observed=luts[0];assert(observed&&luts.every(l=>exactSameLut(l,observed!)),'dfg-eight-material-shared-identity-hold');
     if(warm)assert(exactSameLut(warm,observed),'dfg-warm-handle-changed-hold');
     receipt.BFirstTextureObservation={allEightMaterialUniformsSame:true,sourceMaterialsTextureFree:true,warmIdentityExact:warm?true:null,textureCount:got.textures,glError:got.glError};
    }
    assert(countOk&&hookOk&&got.glError===gl.NO_ERROR&&!got.contextLost&&got.programs.length>0&&got.programs.length>=baselinePrograms.length&&got.programs.length-baselinePrograms.length<=x.materialCount&&elapsed<=BUDGET,name+'-actual-role/resource-hold');
    if(!previous){previous=got.programs;continue;}const audit=candidateProgramPreparationAudit(previous.length,got.programs.length);assert(audit.delta!==0||same(previous,got.programs),name+'-identity-hold');
    const decision=candidateProgramStabilizationDecision(audit,stableFrames,frame,elapsed);stableFrames=decision.nextStableFrames;assert(decision.action!=='fail',name+'-program-hold');if(audit.delta!==null&&audit.delta>0)previous=got.programs;if(decision.action==='pass')return got;
   }throw Error(name+'-six-frame-hold');
  }finally{for(const h of restore)h.mesh.onBeforeRender=h.old;}
 }
 const A0=await proof('A0-M7',a,0,mode==='warm'?1:0,[]);receipt.A0=A0;output.__m8Pixels!.A0=canvas.toDataURL('image/png');
 const rollback=()=>{b.dispose();const draw=renderCandidateRollbackFrame(rr,a.scene,a.camera),A1=measure();output.__m8Pixels!.A1=canvas.toDataURL('image/png');receipt.A1={...A1,rollbackCounts:draw,pixelsExact:output.__m8Pixels!.A1===output.__m8Pixels!.A0};
  if(observed)receipt.A1TextureProvenance={sameHandleAlive:exactSameLut(observed,observed),sameWarmHandle:warm?exactSameLut(warm,observed):null,textureCount:A1.textures};const ok=A1.draws===A0.draws&&A1.triangles===A0.triangles&&A1.lines===A0.lines&&A1.points===A0.points&&A1.textures===A0.textures&&A1.geometries===A0.geometries&&same(A1.programs,A0.programs)&&A1.glError===gl.NO_ERROR&&!A1.contextLost&&output.__m8Pixels!.A1===output.__m8Pixels!.A0;receipt.rollbackExact=ok;return ok;
 };
 try{
  const B0=await proof('B-M9',b,A0.geometries,A0.textures,A0.programs);receipt.B=B0;assert(observed,'dfg-observation-missing');const fp=await fingerprint(observed);receipt.BTextureFingerprint=fp;assert(fp.sourceExact&&fp.liveHandle,'dfg-source-fingerprint-hold');output.__m8Pixels!.B=canvas.toDataURL('image/png');assert(current()&&output.__m8Pixels!.B!==output.__m8Pixels!.A0,'source-or-visible-change-hold');receipt.result='PROVISIONAL_SUBMISSION_ONLY';state('PASS');button.disabled=false;
  button.onclick=()=>{button.disabled=true;try{assert(rollback(),'rollback-hold');receipt.pass=true;receipt.result='PASS_SUBMISSION_ROLLBACK_ONLY';state('ROLLED-BACK');}catch(err){receipt.failure=String(err);state('HOLD');}};
 }catch(err){receipt.failure=String(err);if(observed){try{receipt.BTextureFingerprint=await fingerprint(observed);}catch(e){receipt.fingerprintFailure=String(e);}}try{rollback();}catch(e){receipt.rollbackFailure=String(e);}state('HOLD');}
 addEventListener('pagehide',()=>{closed=true;generation.abort();b.dispose();a.dispose();rr.dispose();},{once:true});
}
state('PREPARING');main().catch(err=>{receipt.failure=String(err);cand?.dispose();base?.dispose();renderer?.dispose();generation.abort();state('HOLD');});
