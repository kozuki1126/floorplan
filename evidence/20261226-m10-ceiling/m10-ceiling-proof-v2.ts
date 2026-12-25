/** Disposable M10 geometry/actual-render proof, not app/public readiness. */
import * as THREE from 'three';
import {deriveTenantFrontageGeometry} from './src/lib/tenantFrontageGeometry';
import {buildTenantDepthConceptScene} from './src/lib/tenantDepthConceptScene';
import {prepareTenantDepthFixtureRosterScene} from './src/lib/tenantDepthFixtureRosterScene';
import {prepareTenantDepthAuthoredCeilingScene} from './src/lib/tenantDepthAuthoredCeilingScene';
import type {TenantDepthAuthoredCeilingSource} from './src/lib/tenantDepthAuthoredCeilingAdmission';
import type {TenantDepthConceptSelection} from './src/lib/tenantDepthConceptAdmission';
import type {TenantConceptSceneCandidate} from './src/lib/tenantConceptThreeScene';
import {candidateProgramPreparationAudit,candidateProgramStabilizationDecision,CANDIDATE_PROGRAM_STABILIZATION_MAX_FRAMES as MAX_FRAMES,CANDIDATE_PROGRAM_STABILIZATION_BUDGET_MS as BUDGET,compileExactCandidateScene,renderCandidateRollbackFrame} from './src/components/ThreePreview';
const query=new URLSearchParams(location.search),scenario=query.get('case')??'A-empty';
const width=960,height=540,canvas=document.querySelector<HTMLCanvasElement>('#proof-canvas')!,notice=document.querySelector<HTMLElement>('#notice')!,button=document.querySelector<HTMLButtonElement>('#rollback')!;
const output=window as typeof window&{__m10Proof?:unknown;__m10Pixels?:Record<string,string>};
const receipt:Record<string,unknown>={scope:'isolated authored ceiling reference, not application, actual optical/installation/hardware certification',pass:false,scenario,frames:[],policy:{maxFrames:MAX_FRAMES,budgetMs:BUDGET},threeRevision:THREE.REVISION};output.__m10Proof=receipt;output.__m10Pixels={};
const state=(s:string)=>{canvas.dataset.proofState=s;notice.textContent=s==='PASS'?'登録天井の原寸参考描画（実材・施工未認証）':s==='EXPECTED-SOURCE-HOLD'?'登録天井の衝突条件HOLD・描画なし':s==='ROLLED-BACK'?'天井なし参考へ復帰（通常アプリではない）':s==='HOLD'?'独立天井参考3D HOLD：'+String(receipt.failure):'独立M10実描画準備中';};
function assert(v:unknown,label:string):asserts v{if(!v)throw Error(label);}
const same=(a:readonly unknown[],b:readonly unknown[])=>a.length===b.length&&a.every((v,i)=>v===b[i]);
const programIds=(r:THREE.WebGLRenderer)=>r.info.programs?.map(p=>p.id).sort((a,b)=>a-b)??[];
const raf=()=>new Promise<void>(r=>requestAnimationFrame(()=>r()));
const digest=async(bytes:ArrayBuffer)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).map(n=>n.toString(16).padStart(2,'0')).join('');
let renderer:THREE.WebGLRenderer|undefined,base:TenantConceptSceneCandidate|undefined,cand:TenantConceptSceneCandidate|undefined,closed=false;
const generation=new AbortController();
function payload(c:TenantConceptSceneCandidate){return c.root.children.map(m=>{assert(m instanceof THREE.Mesh&&!Array.isArray(m.material),'direct role proof');const g=m.geometry,mat=m.material;assert(mat instanceof THREE.MeshBasicMaterial||mat instanceof THREE.MeshStandardMaterial,'material-type-hold');return {role:String(m.userData.role),positions:Array.from(g.getAttribute('position').array),indices:Array.from(g.index!.array),normals:g.getAttribute('normal')?Array.from(g.getAttribute('normal').array):null,matrixWorld:m.matrixWorld.toArray(),material:mat.type,baseColor:mat.color.toArray()};});}
async function main(){
 const pins:Record<string,string>={"A-empty":"7ce3f95945496d4294ade2fcbd5c9c305adf921f5395318e22f78b2266188638","A-pair":"37403ad3b724d9d1215e4c2f455176d6d8be8d70c04b0bbd3b5b36706b89f2ac","B-empty":"5226ed17ebb574612fb2bf24b2b21313571f5c251b8b64b958fb2edf1c2e4255","B-pair":"15359b4a1ef83edd951e516daceb4496f341cfbf95b6e5edbb1938ba1053ded3","C-wall-pair":"f82f6ee0a471dc083f91ffab85d17bf24533c3b2f2a2388494d537668a19b527","D-fixture-pair":"51843e11192abefcb62315973819afa3d1d747147afd840c507753955c16791a"};
 assert(Object.hasOwn(pins,scenario),'scenario-pin-hold');
 const res=await fetch('/m10-source-fixtures/m10-'+scenario+'.json');assert(res.ok,'input-fetch-hold');const bytes=await res.arrayBuffer(),sha=await digest(bytes);assert(sha===pins[scenario],'input-pin-hold');receipt.inputSha256=sha;
 const source=JSON.parse(new TextDecoder().decode(bytes))as TenantDepthAuthoredCeilingSource,snapshot=JSON.stringify(source),pair=scenario.endsWith('-pair'),fixtureIds=pair?['authored-bl007','authored-bl004']as const:[]as const;
 const selection:TenantDepthConceptSelection={commonAreaId:'common',frontEntranceId:'entry',wallId:'interior-wall',passageId:'passage',stationMm:2800,normalOffsetMm:3900,verticalFovDeg:60};
 const mm=deriveTenantFrontageGeometry(source.project.tenantContext,source.levels,source.project.tenantFrontageLayouts,['e2']);assert(mm.ok,'master-hold');
 const aspect=width/height,current=()=>!closed&&snapshot===JSON.stringify(source);
 const input={source,master:mm.master,selection,aspect,choice:{ceilingId:'authored-ceiling',fixtureIds}};
 const p=await prepareTenantDepthAuthoredCeilingScene(input,current,generation.signal);
 if(scenario==='C-wall-pair'||scenario==='D-fixture-pair'){
  assert(!p.ok&&p.reason===(scenario==='C-wall-pair'?'ceiling-common-or-wall-hold':'ceiling-fixture-volume-hold'),'negative-source-hold');
  receipt.reason=p.reason;receipt.rendererAllocated=false;receipt.sourceExact=current();receipt.pass=true;receipt.result='PASS_EXPECTED_SOURCE_HOLD';state('EXPECTED-SOURCE-HOLD');return;
 }
 assert(p.ok,p.ok?'':'M10-prepare-HOLD:'+p.reason);const B=p.owned.take();assert(B,'M10-owned-transfer-hold');cand=B.candidate;receipt.ceiling=B.ceiling;
 if(pair){
  // Actual independent M9 reference is A0; no extra temporary PBR mesh,
  // manual texture initialization or ordinary renderer prewarm.
  const pre=await prepareTenantDepthFixtureRosterScene({source,master:mm.master,selection,aspect,fixtureIds},current,generation.signal);
  assert(pre.ok,pre.ok?'':'M9-A0-source-hold:'+pre.reason);const t=pre.owned.take();assert(t,'M9-A0-transfer-hold');base=t.candidate;
 }else{const pre=buildTenantDepthConceptScene(source,mm.master,selection,aspect);assert(pre.ok,'M7-A0-source-hold');base=pre.candidate;}
 const a=base,b=cand,expectedDraws=pair?16:8,expectedTriangles=pair?884:48;
 assert(a.expectedDraws===expectedDraws&&a.expectedTriangles===expectedTriangles&&b.expectedDraws===expectedDraws+1&&b.expectedTriangles===expectedTriangles+12&&b.textureCount===0,'exact-scene-budget-hold');
 a.scene.updateMatrixWorld(true);b.scene.updateMatrixWorld(true);const ap=payload(a),bp=payload(b);
 assert(JSON.stringify(ap)===JSON.stringify(bp.slice(0,expectedDraws))&&same(Array.from(a.camera.matrixWorld.toArray()),Array.from(b.camera.matrixWorld.toArray()))&&same(Array.from(a.camera.projectionMatrix.toArray()),Array.from(b.camera.projectionMatrix.toArray())),'M7-or-M9-source-camera-mutated');
 receipt.baseSourceExact=true;receipt.camera={eye:a.camera.position.toArray(),projection:a.camera.projectionMatrix.toArray(),matrixWorld:a.camera.matrixWorld.toArray(),fov:a.camera.fov,aspect};
 receipt.sourceExact=current();receipt.allocated={A:{draws:a.expectedDraws,triangles:a.expectedTriangles,roles:a.expectedRoleIds},B:{draws:b.expectedDraws,triangles:b.expectedTriangles,roles:b.expectedRoleIds}};
 const slab=b.root.children.at(-1);assert(slab instanceof THREE.Mesh&&slab.material instanceof THREE.MeshBasicMaterial&&slab.material.color.getHexString().toLowerCase()===B.ceiling.material.baseColor.slice(1).toLowerCase()&&slab.material.side===THREE.FrontSide&&slab.material.depthWrite&&slab.material.depthTest&&!slab.material.transparent&&!slab.castShadow&&!slab.receiveShadow,'ceiling-design-material-hold');
 receipt.slab=bp.at(-1);receipt.sourceMutations=0;
 renderer=new THREE.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});const rr=renderer,gl=rr.getContext();rr.setPixelRatio(1);rr.setSize(width,height,false);rr.info.autoReset=true;rr.outputColorSpace=THREE.SRGBColorSpace;
 assert(!gl.isContextLost()&&gl.getError()===gl.NO_ERROR&&rr.getRenderTarget()===null,'initial-gl');receipt.renderer={renderer:gl.getParameter(gl.RENDERER),version:gl.getParameter(gl.VERSION),width:canvas.width,height:canvas.height};
 type Lut={texture:THREE.DataTexture;handle:WebGLTexture;words:Uint16Array};
 const observe=(material:THREE.Material):Lut=>{
  assert(rr.properties.has(material),'dfg-material-render-properties-missing');
  const props=rr.properties.get(material) as {uniforms?:{dfgLUT?:{value?:unknown}}},t=props.uniforms?.dfgLUT?.value;
  assert(t instanceof THREE.DataTexture&&t.name==='DFG_LUT'&&t.format===THREE.RGFormat&&t.type===THREE.HalfFloatType&&t.minFilter===THREE.LinearFilter&&t.magFilter===THREE.LinearFilter&&t.wrapS===THREE.ClampToEdgeWrapping&&t.wrapT===THREE.ClampToEdgeWrapping&&!t.generateMipmaps,'dfg-exact-texture-metadata-hold');
  const img=t.image as {data:unknown;width:number;height:number};assert(img.width===16&&img.height===16&&img.data instanceof Uint16Array&&img.data.length===512,'dfg-exact-data-shape-hold');assert(rr.properties.has(t),'dfg-texture-not-uploaded');
  const own=rr.properties.get(t) as {__webglTexture?:unknown},handle=own.__webglTexture;assert(handle instanceof WebGLTexture&&gl.isTexture(handle),'dfg-live-handle-hold');return {texture:t,handle,words:img.data};
 };
 const sameLut=(a:Lut,b:Lut)=>a.texture===b.texture&&a.handle===b.handle&&a.words===b.words&&rr.properties.has(a.texture)&&((rr.properties.get(a.texture) as {__webglTexture?:unknown}).__webglTexture===a.handle)&&gl.isTexture(a.handle);
 const fingerprint=async(l:Lut)=>{const b=new Uint8Array(l.words.length*2),d=new DataView(b.buffer);for(let i=0;i<l.words.length;i++)d.setUint16(i*2,l.words[i]!,true);const sha=await digest(b.buffer);return {name:l.texture.name,width:16,height:16,byteLength:b.length,sha256:sha,sourceExact:sha==='b41ba8e2bd29fa007dfbf034d4d58b853f378062183847846b1f6d228f2c7e79',liveHandle:gl.isTexture(l.handle)};};
 let oldLut:Lut|undefined;
 const observePair=(x:TenantConceptSceneCandidate)=>{
  const mats=x.root.children.filter(o=>String(o.userData.role).startsWith('fixture-reference:')).map(o=>{assert(o instanceof THREE.Mesh&&!Array.isArray(o.material)&&o.material instanceof THREE.MeshStandardMaterial,'eight-source-pbr-materials-hold');return o.material;});
  assert(mats.length===8&&mats.every(m=>!Object.values(m).some(v=>v instanceof THREE.Texture)),'source-map-absence-hold');const luts=mats.map(observe),one=luts[0];assert(one&&luts.every(l=>sameLut(one,l)),'eight-source-material-shared-lut-hold');
  if(oldLut)assert(sameLut(oldLut,one),'existing-baseline-lut-changed-hold');else oldLut=one;return one;
 };
 const stable=()=>current()&&!gl.isContextLost()&&canvas.width===width&&canvas.height===height&&rr.getRenderTarget()===null&&rr.info.autoReset;
 const measure=()=>({draws:rr.info.render.calls,triangles:rr.info.render.triangles,lines:rr.info.render.lines,points:rr.info.render.points,programs:programIds(rr),textures:rr.info.memory.textures,geometries:rr.info.memory.geometries,glError:gl.getError(),contextLost:gl.isContextLost()});
 const tx=pair?1:0;
 async function proof(name:string,x:TenantConceptSceneCandidate,baselineGeo:number,compileTextures:number,baselinePrograms:number[]){
  const hooks:string[]=[],restore:{mesh:THREE.Mesh;old:THREE.Object3D['onBeforeRender']}[]=[];let hookError=false;
  const expectedRoles=x.expectedRoleIds;assert(expectedRoles&&expectedRoles.length===x.expectedDraws,'expected-role-inventory');
  for(const mesh of x.root.children){assert(mesh instanceof THREE.Mesh,'direct-mesh');restore.push({mesh,old:mesh.onBeforeRender});mesh.onBeforeRender=(r,s,c,g,m)=>{if(r!==rr||s!==x.scene||c!==x.camera||g!==mesh.geometry||m!==mesh.material||hooks.length>=x.expectedDraws)hookError=true;else hooks.push(String(mesh.userData.role));};}
  try{
   const begin=performance.now(),valid=()=>stable()&&performance.now()-begin<=BUDGET;await compileExactCandidateScene(rr,x.scene,x.camera,valid);
   assert(valid()&&gl.getError()===gl.NO_ERROR&&rr.info.memory.textures===compileTextures,name+'-compile-hold');
   let previous:number[]|undefined,stableFrames=0,start=performance.now();
   for(let frame=1;frame<=MAX_FRAMES;frame++){
    await raf();assert(stable()&&performance.now()-start<=BUDGET&&gl.getError()===gl.NO_ERROR,name+'-pre-frame-hold');hooks.length=0;hookError=false;rr.render(x.scene,x.camera);
    const got=measure(),elapsed=performance.now()-start,hookOk=!hookError&&same([...hooks].sort(),[...expectedRoles].sort())&&new Set(hooks).size===hooks.length;
    const countOk=got.draws===x.expectedDraws&&got.triangles===x.expectedTriangles&&got.lines===0&&got.points===0&&got.textures===tx&&got.geometries===baselineGeo+x.expectedDraws;
    (receipt.frames as unknown[]).push({name,frame,elapsed,hookRoles:[...hooks],hookOk,countOk,...got});
    if(frame===1){output.__m10Pixels![name==='A0'?'A0':'B']=canvas.toDataURL('image/png');if(pair)observePair(x);}
    assert(countOk&&hookOk&&got.glError===gl.NO_ERROR&&!got.contextLost&&got.programs.length>0&&got.programs.length>=baselinePrograms.length&&got.programs.length-baselinePrograms.length<=x.materialCount&&elapsed<=BUDGET,name+'-actual-role-resource-hold');
    if(!previous){previous=got.programs;continue;}const audit=candidateProgramPreparationAudit(previous.length,got.programs.length);assert(audit.delta!==0||same(previous,got.programs),name+'-program-identity-hold');const decision=candidateProgramStabilizationDecision(audit,stableFrames,frame,elapsed);stableFrames=decision.nextStableFrames;assert(decision.action!=='fail',name+'-program-hold');if(audit.delta!==null&&audit.delta>0)previous=got.programs;if(decision.action==='pass')return got;
   }throw Error(name+'-six-frame-hold');
  }finally{for(const h of restore)h.mesh.onBeforeRender=h.old;}
 }
 // Pair baseline legitimately contains actual original PBR geometries; its
 // first real render uploads the known DFG only. M9 empty→pair cold HOLD is
 // not changed and no artificial warm draw is used here.
 const A0=await proof('A0',a,0,0,[]);receipt.A0=A0;output.__m10Pixels!.A0=canvas.toDataURL('image/png');
 if(pair){assert(oldLut,'A0-dfg-absent');const f=await fingerprint(oldLut);assert(f.sourceExact&&f.liveHandle,'A0-dfg-source-hold');receipt.A0TextureFingerprint=f;}
 const rollback=()=>{b.dispose();const draw=renderCandidateRollbackFrame(rr,a.scene,a.camera),A1=measure();output.__m10Pixels!.A1=canvas.toDataURL('image/png');const dfgSame=pair?!!oldLut&&sameLut(oldLut,observePair(a)):A1.textures===0;receipt.A1={...A1,rollbackCounts:draw,pixelsExact:output.__m10Pixels!.A1===output.__m10Pixels!.A0,dfgSame};const ok=dfgSame&&A1.draws===A0.draws&&A1.triangles===A0.triangles&&A1.lines===A0.lines&&A1.points===A0.points&&A1.textures===A0.textures&&A1.geometries===A0.geometries&&same(A1.programs,A0.programs)&&A1.glError===gl.NO_ERROR&&!A1.contextLost&&output.__m10Pixels!.A1===output.__m10Pixels!.A0;receipt.rollbackExact=ok;return ok;};
 try{
  const B0=await proof('B',b,A0.geometries,A0.textures,A0.programs);receipt.B=B0;
  if(pair){const f=await fingerprint(observePair(b));assert(f.sourceExact&&f.liveHandle,'B-dfg-source-hold');receipt.BTextureFingerprint=f;receipt.sameBaselineDfg=true;}
  output.__m10Pixels!.B=canvas.toDataURL('image/png');assert(current()&&output.__m10Pixels!.B!==output.__m10Pixels!.A0,'source-visual-change-hold');receipt.result='PROVISIONAL_SUBMISSION_ONLY';state('PASS');button.disabled=false;
  button.onclick=()=>{button.disabled=true;try{assert(rollback(),'rollback-hold');receipt.pass=true;receipt.sourceExact=current();receipt.result='PASS_SUBMISSION_ROLLBACK_ONLY';state('ROLLED-BACK');}catch(err){receipt.failure=String(err);state('HOLD');}};
 }catch(err){receipt.failure=String(err);try{rollback();}catch(e){receipt.rollbackFailure=String(e);}state('HOLD');}
 addEventListener('pagehide',()=>{closed=true;generation.abort();b.dispose();a.dispose();rr.dispose();},{once:true});
}
state('PREPARING');main().catch(err=>{receipt.failure=String(err);cand?.dispose();base?.dispose();renderer?.dispose();generation.abort();state('HOLD');});
