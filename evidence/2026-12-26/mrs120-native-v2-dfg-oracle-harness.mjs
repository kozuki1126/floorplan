import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
const ID='galilei-mrs120fwtr2-white-closed7435-reference';
const SOURCE={
 old:{revision:'0.1.0',near:[114184,'630591ff5c29330cfceaa4e374cc526d4054161450637361f5561a685307f0fd',1400,[384,604,4,12,396]],mid:[75484,'c806d48e7a6af5c960cbad6dba76b7966083c3636f54d642ea4b70e4299f856a',904,[224,268,4,12,396]],far:[39284,'17f38aec3657c70210a978ff7bebcdafccbfa9a1b8f4bf2aa7b7d263ea0d28fc',440,[144,76,4,12,204]]},
 new:{revision:'0.1.2',near:[117928,'8a834e932726e158c498090cd5f57c2cbd05d0f9bed6a211a0a8f9b3ca7fe2e0',1448,[384,652,4,12,396]],mid:[79228,'1c80f4463f88f7b4eacf50a3f5e053c074e2400c41f2e5e70da8a93f6c2add70',952,[224,316,4,12,396]],far:[43028,'8e81bb17fdb27d02011ad3c48f63712088cf60b61864023c9a53bc64bcce091e',488,[144,124,4,12,204]]},
};
const ROLES=['aluminum_jamb_handle_proxy','black_plinth_trim_proxy','clear_pane_proxy','off_indicator_proxy','white_coated_steel_proxy'];
const MATS={
 aluminum_jamb_handle_proxy:[[.44,.47,.49],.38,.67,1],
 black_plinth_trim_proxy:[[.012,.016,.020],.53,.03,1],
 clear_pane_proxy:[[.95,.98,1],.18,0,.04],
 off_indicator_proxy:[[.038,.047,.043],.46,.05,1],
 white_coated_steel_proxy:[[.72,.735,.74],.42,.035,1]
};
const $=id=>document.getElementById(id);const host=$('canvasHost');
const check=(v,msg)=>{if(!v)throw Error(msg)};
const close=(a,b,t=1e-6)=>Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<=t;
const arrClose=(a,b,t=1e-6)=>a.length===b.length&&a.every((v,i)=>close(v,b[i],t));
const digest=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).map(v=>v.toString(16).padStart(2,'0')).join('');
let renderer=null,gl=null,scene=null,camera=null,active=null,busy=false,finished=false,created=0,contextLost=0,rendererDFG=null,rendererDFGWebGL=null;
const state={scope:'isolated GLB source-reference WebGL only',threeRevision:THREE.REVISION,wholeVisualHOLD:true,normalRegistry:false,roomNative:false,events:[],error:null,ready:true,active:null,lastFrame:null,disposal:null,final:null,resourceProbe:null,resourceOracle:'v2 exact Three r185.1 DFG renderer-owned LUT accounting; old texture0 HOLD preserved'};
window.qa=state;
function setStatus(s){$('status').textContent=s;}
function updateControls(){
 $('rev').disabled=busy||!!active||finished;$('lod').disabled=busy||!!active||finished;$('load').disabled=busy||!!active||finished;
 $('front').disabled=busy||!active||finished;$('oblique').disabled=busy||!active||finished;$('release').disabled=busy||!active||finished;$('close').disabled=busy||!!active||!renderer||finished;
}
function error(e){state.error=String(e?.stack||e);setStatus('HOLD: '+String(e?.message||e));}
function readMemory(){return {geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures,programs:renderer.info.programs?.length??null};}
// Isolated pinned-r185 diagnostic: distinguish source material textures (none)
// from the renderer-owned DFG LUT assigned by getDFGLUT() to standard uniforms.
// No shader/material assignment is modified.
async function exactRendererDFG(){
 const uniforms=[...active.meshes.values()].map(m=>renderer.properties.get(m.material).uniforms?.dfgLUT?.value??null);
 const tex=uniforms[0];
 const observed={memory:readMemory(),uniformRoles:uniforms.map(x=>x?.name??null),sameObject:!!tex&&uniforms.every(x=>x===tex),texture:null};
 state.resourceProbe=observed;
 check(observed.sameObject&&tex instanceof THREE.DataTexture&&tex.name==='DFG_LUT','exact shared renderer DFG uniform');
 const data=tex.image?.data;
 observed.texture={name:tex.name,width:tex.image?.width,height:tex.image?.height,format:tex.format,type:tex.type,generateMipmaps:tex.generateMipmaps,minFilter:tex.minFilter,magFilter:tex.magFilter,wrapS:tex.wrapS,wrapT:tex.wrapT,dataSHA:data instanceof Uint16Array?await digest(new Uint8Array(data.buffer,data.byteOffset,data.byteLength)):null};
 check(observed.texture.width===16&&observed.texture.height===16&&tex.format===THREE.RGFormat&&tex.type===THREE.HalfFloatType&&!tex.generateMipmaps&&tex.minFilter===THREE.LinearFilter&&tex.magFilter===THREE.LinearFilter&&tex.wrapS===THREE.ClampToEdgeWrapping&&tex.wrapT===THREE.ClampToEdgeWrapping&&data instanceof Uint16Array&&data.length===512&&observed.texture.dataSHA==='b41ba8e2bd29fa007dfbf034d4d58b853f378062183847846b1f6d228f2c7e79','exact pinned engine DFG texture source');
 const handle=renderer.properties.get(tex).__webglTexture;observed.liveWebGLTexture=handle instanceof WebGLTexture&&gl.isTexture(handle);check(observed.liveWebGLTexture,'actual GPU texture identity');
 if(rendererDFG===null){rendererDFG=tex;rendererDFGWebGL=handle;}
 check(rendererDFG===tex&&rendererDFGWebGL===handle,'same renderer-owned texture across views');
 check(observed.memory.geometries===5&&observed.memory.textures===1,'exact 5 source geometry + 1 attributed engine LUT');
 return observed;
}
function createRenderer(){
 check(THREE.REVISION==='185','exact Three.js r185');
 renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power',preserveDrawingBuffer:true});
 created++;
 renderer.setPixelRatio(1);renderer.setSize(600,600,false);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1;renderer.shadowMap.enabled=false;
 host.appendChild(renderer.domElement);gl=renderer.getContext();check(gl instanceof WebGL2RenderingContext,'WebGL2 actual context required');
 renderer.domElement.addEventListener('webglcontextlost',e=>{contextLost++;e.preventDefault();});
 const ext=gl.getExtension('WEBGL_debug_renderer_info');
 state.context={created,webglVersion:gl.getParameter(gl.VERSION),vendor:ext?gl.getParameter(ext.UNMASKED_VENDOR_WEBGL):gl.getParameter(gl.VENDOR),renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),display:'software/hardware driver recorded; no native GPU certification',initialMemory:readMemory()};
 scene=new THREE.Scene();scene.background=new THREE.Color(0x454b4e);
 const hemi=new THREE.HemisphereLight(0xf2f6ff,0x7a7770,2.1);scene.add(hemi);
 for(const [pos,intensity]of [[[ -3,4,5],2.4],[[3,2,4],1.5],[[1,4,-3],1.0]]){const l=new THREE.DirectionalLight(0xffffff,intensity);l.position.set(...pos);scene.add(l);}
 camera=new THREE.OrthographicCamera(-1.35,1.35,1.35,-1.35,.1,30);
 state.context.lights={hemisphere:[0xf2f6ff,0x7a7770,2.1],directionals:[[[ -3,4,5],2.4],[[3,2,4],1.5],[[1,4,-3],1.0]],shadow:false,toneMapping:'ACESFilmic',exposure:1,output:'sRGB',background:0x454b4e};
}
function triCount(m){return (m.geometry.index?.count??m.geometry.attributes.position.count)/3;}
function triangles(mesh){
 const p=mesh.geometry.attributes.position,idx=mesh.geometry.index;
 const n=idx?.count??p.count,out=[];
 for(let j=0;j<n;j+=3){const tr=[];for(let k=0;k<3;k++){const i=idx?idx.getX(j+k):j+k;tr.push([p.getX(i),p.getY(i),p.getZ(i)]);}out.push(tr);}return out;
}
function validateModel(gltf,key,lod){
 const [nBytes,sourceSHA,rawTris,roleTris]=SOURCE[key][lod];
 check(gltf.animations.length===0,'no animations');const root=gltf.scene;root.updateMatrixWorld(true);
 const authored=root.children.find(o=>o.userData.assetId===ID);
 check(root.children.length===1&&authored&&authored.userData.revision===SOURCE[key].revision&&authored.userData.lod===lod,'exact asset revision/LOD metadata');
 const meshes=new Map();root.traverse(o=>{
  check(!o.isLight&&!o.isCamera&&!o.isSkinnedMesh&&!o.isInstancedMesh,'no authored light/camera/animation/instancing');
  if(o.isMesh){check(!meshes.has(o.material?.name),'unique exact role');meshes.set(o.material.name,o);}
 });
 check(meshes.size===5&&ROLES.every(k=>meshes.has(k)),'five exact mesh roles');
 const identity=new THREE.Matrix4().elements;
 const materialRecords={};const roleRecords={};
 for(let j=0;j<ROLES.length;j++){
  const name=ROLES[j],m=meshes.get(name),mat=m.material,p=m.geometry.attributes.position,n=m.geometry.attributes.normal,glass=name==='clear_pane_proxy',[rgb,rough,metal,alpha]=MATS[name];
  check(m.matrixWorld.elements.every((v,i)=>v===identity[i]),'identity raw transform '+name);
  check(mat instanceof THREE.MeshStandardMaterial&&!(mat instanceof THREE.MeshPhysicalMaterial)&&!Array.isArray(mat),'standard material '+name);
  check(arrClose(mat.color.toArray(),rgb)&&close(mat.roughness,rough)&&close(mat.metalness,metal)&&close(mat.opacity,alpha),'exact source parameter '+name);
  check(mat.transparent===glass&&mat.side===THREE.DoubleSide&&mat.depthWrite!==glass&&mat.depthTest&&mat.colorWrite&&mat.alphaTest===0&&!mat.forceSinglePass&&!mat.alphaHash&&!Object.values(mat).some(v=>v instanceof THREE.Texture),'exact static material semantics '+name);
  check(triCount(m)===roleTris[j]&&p.count===roleTris[j]*3&&n?.count===p.count,'raw geometry counts '+name);
  check(Array.from(p.array).every(Number.isFinite)&&Array.from(n.array).every(Number.isFinite),'finite geometry '+name);
  materialRecords[name]={color:mat.color.toArray(),roughness:mat.roughness,metalness:mat.metalness,opacity:mat.opacity,transparent:mat.transparent,side:mat.side,depthWrite:mat.depthWrite,forceSinglePass:mat.forceSinglePass};
  roleRecords[name]={triangles:triCount(m),positionCount:p.count,normalCount:n.count};
 }
 check([...meshes.values()].reduce((n,m)=>n+triCount(m),0)===rawTris,'exact raw triangle sum');
 const box=new THREE.Box3().setFromObject(root,true);
 check(arrClose(box.min.toArray(),[-.6,0,-.37175])&&arrClose(box.max.toArray(),[.6,1.9,.37175]),'closed W1200 D743.5 H1900 FL0');
 const glass=triangles(meshes.get('clear_pane_proxy'));let panes=[];
 for(const sign of [-1,1]){
  const ts=glass.filter(tr=>tr.every(p=>Math.sign(p[0])===sign));const unique=new Map(ts.flat().map(p=>[p.join(','),p]));const p=[...unique.values()];
  check(ts.length===2&&p.length===4&&p.every(x=>close(x[2],.310)),'two disconnected transparent panes');
  const b=new THREE.Box3().setFromPoints(p.map(v=>new THREE.Vector3(...v)));
  check(arrClose(b.min.toArray(),sign<0?[-.57099,.39101,.310]:[.02901,.39101,.310])&&arrClose(b.max.toArray(),sign<0?[-.02901,1.83099,.310]:[.57099,1.83099,.310]),'exact pane span');
  panes.push({side:sign,triangles:2,uniqueVertices:4,bounds:[b.min.toArray(),b.max.toArray()]});
 }
 const hs=triangles(meshes.get('aluminum_jamb_handle_proxy')).filter(t=>t.every(p=>p[2]>.325));let handles=[];
 for(const sign of [-1,1]){
  const ts=hs.filter(t=>t.every(p=>Math.sign(p[0])===sign));check(ts.length===({near:132,mid:52,far:12}[lod]),'old raw handle topology retained');
  const b=new THREE.Box3().setFromPoints(ts.flat().map(p=>new THREE.Vector3(...p)));
  check(arrClose(b.min.toArray(),sign<0?[-.042,1,.32525]:[.018,1,.32525])&&arrClose(b.max.toArray(),sign<0?[-.018,1.32,.37175]:[.042,1.32,.37175]),'two exact original handle bounds +47.5mm reach');
  handles.push({side:sign,triangles:ts.length,bounds:[b.min.toArray(),b.max.toArray()]});
 }
 const ray=new THREE.Raycaster();
 const white=meshes.get('white_coated_steel_proxy'),dark=meshes.get('black_plinth_trim_proxy'),pane=meshes.get('clear_pane_proxy');
 let apertureRays=0,shelfRays=0;
 for(const x of [-.3,.3])for(const [px,y]of [[x,.8],[x,1.4],[x+.1,1.17]]){
  ray.set(new THREE.Vector3(px,y,1),new THREE.Vector3(0,0,-1));
  check(ray.intersectObject(dark,false).length===0,'open opaque aperture');
  check(ray.intersectObject(pane,false).some(h=>close(h.point.z,.31)),'source visual pane ray');
  const ws=ray.intersectObject(white,false);check(ws.length&&ws.every(h=>h.point.z<-.29),'open white cavity ray');apertureRays++;
 }
 for(const x of [-.276,.276]){
  ray.set(new THREE.Vector3(x,2,-.05),new THREE.Vector3(0,-1,0));const ys=ray.intersectObject(white,false).map(h=>h.point.y);
  for(let i=0;i<6;i++){const y=.395+.195*i;check(ys.some(z=>close(z,y))&&ys.some(z=>close(z,y+.004)),'twelve shelf plane rays');shelfRays++;}
 }
 return {root,meshes,record:{key,revision:SOURCE[key].revision,lod,sourceSHA,bytes:nBytes,rawTris,materials:materialRecords,roles:roleRecords,meshCount:5,panes,handles,apertureRays,shelfRays,bounds:[box.min.toArray(),box.max.toArray()],closedWDH:[1200,743.5,1900],nominalWDH:[1200,650,1900],sourceOpenD:1262,sourceHandleBeyondDoor:47.5,scope:'reference raw geometry, not optical or installation/operation proof'}};
}
async function load(){
 check(!active&&!finished,'release first');busy=true;updateControls();state.lastFrame=null;state.disposal=null;state.error=null;setStatus('読込中');
 const key=$('rev').value,lod=$('lod').value;check(SOURCE[key]?.[lod],'exact requested source');
 const [bytes,sha]=SOURCE[key][lod];const t=performance.now();
 const res=await fetch('/raw/'+key+'/'+lod+'.glb',{cache:'no-store'});check(res.ok,'raw HTTP');const data=await res.arrayBuffer();check(data.byteLength===bytes&&await digest(data)===sha,'raw source SHA & size');
 const gltf=await new GLTFLoader().parseAsync(data,'/');const validated=validateModel(gltf,key,lod);
 if(!renderer)createRenderer();check(created===1&&!gl.isContextLost(),'one live context');
 active=validated;scene.add(active.root);state.active={...active.record,loadObservationMs:performance.now()-t};state.events.push({event:'load',key,lod});
 setStatus(SOURCE[key].revision+' '+lod+' 未描画・参考');busy=false;updateControls();
}
async function draw(view){
 check(active&&!finished,'explicit loaded model only');busy=true;updateControls();state.lastFrame=null;
 const pos=view==='front'?[0,1.52,5]:[3,2.1,5];camera.position.set(...pos);camera.lookAt(0,.98,0);camera.updateMatrixWorld(true);
 check(gl.getError()===gl.NO_ERROR&&!gl.isContextLost(),'clean GL before render');
 renderer.render(scene,camera);gl.finish();
 const render={calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,points:renderer.info.render.points,lines:renderer.info.render.lines};
 check(render.calls===6&&render.triangles===active.record.rawTris+4&&render.points===0&&render.lines===0,'actual exact main passes/triangles');
 const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,pixels=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
 const glError=gl.getError();check(glError===gl.NO_ERROR&&w===600&&h===600&&!gl.isContextLost(),'actual readback GL');
 let nonUniform=0;for(let i=0;i<pixels.length;i+=4){if(pixels[i]!==pixels[0]||pixels[i+1]!==pixels[1]||pixels[i+2]!==pixels[2])nonUniform++;}
 check(nonUniform>1000,'real nonuniform framebuffer');
 const resource=await exactRendererDFG();
 const image=renderer.domElement.toDataURL('image/png');check(image.startsWith('data:image/png;base64,'),'actual canvas readback');
 state.lastFrame={key:active.record.key,lod:active.record.lod,view,position:pos,target:[0,.98,0],orthoScale:2.7,render,glError,nonUniformPixels:nonUniform,framebufferSHA:await digest(pixels),memory:readMemory(),resource,dataURL:image};
 state.events.push({event:'render',key:active.record.key,lod:active.record.lod,view,render});
 setStatus(active.record.revision+' '+active.record.lod+' '+view+' 参照描画（全体未認証）');busy=false;updateControls();
}
function disposeModel(){
 check(active,'loaded model');busy=true;updateControls();const key=active.record.key,lod=active.record.lod,geometries=new Set(),materials=new Set();let geometryDisposes=0,materialDisposes=0;
 for(const m of active.meshes.values()){geometries.add(m.geometry);materials.add(m.material);}
 check(geometries.size===5&&materials.size===5,'exact model resources');
 const before=readMemory();for(const g of geometries){g.addEventListener('dispose',()=>geometryDisposes++);g.dispose();}for(const m of materials){m.addEventListener('dispose',()=>materialDisposes++);m.dispose();}
 scene.remove(active.root);renderer.renderLists.dispose();active=null;state.active=null;state.lastFrame=null;
 const after=readMemory();const err=gl.getError();check(geometryDisposes===5&&materialDisposes===5&&after.geometries===0&&after.textures===1&&after.programs===0&&renderer.properties.get(rendererDFG).__webglTexture===rendererDFGWebGL&&gl.isTexture(rendererDFGWebGL)&&err===gl.NO_ERROR&&!gl.isContextLost(),'actual model resource release');
 state.disposal={key,lod,before,after,geometryDisposes,materialDisposes,rendererDFGRetained:true,glError:err,liveContextCount:created-contextLost};state.events.push({event:'dispose',key,lod});setStatus('モデル解放済み');busy=false;updateControls();
}
async function closeRenderer(){
 check(renderer&&!active&&!finished,'release model first');busy=true;updateControls();
 const beforeLUT=readMemory(),canvas=renderer.domElement;check(beforeLUT.geometries===0&&beforeLUT.textures===1&&beforeLUT.programs===0&&rendererDFG&&gl.isTexture(rendererDFGWebGL),'exact only renderer-owned LUT retained');
 let engineTextureDisposes=0;rendererDFG.addEventListener('dispose',()=>engineTextureDisposes++);rendererDFG.dispose();
 const before=readMemory(),textureGLReleased=!gl.isTexture(rendererDFGWebGL);
 state.resourceProbe={beforeLUT,afterLUT:before,engineTextureDisposes,textureGLReleased};
 check(engineTextureDisposes===1&&textureGLReleased&&before.geometries===0&&before.textures===0&&before.programs===0&&gl.getError()===gl.NO_ERROR,'actual attributed renderer texture release');
 rendererDFG=null;rendererDFGWebGL=null;
 const lost=await new Promise(resolve=>{let done=false;const end=ok=>{if(!done){done=true;resolve(ok);}};canvas.addEventListener('webglcontextlost',()=>end(true),{once:true});renderer.dispose();renderer.forceContextLoss();setTimeout(()=>end(false),3000);});
 check(lost&&contextLost===1&&gl.isContextLost(),'actual context loss observed');canvas.remove();finished=true;
 state.final={created,contextLost,liveContextCount:created-contextLost,canvasRemoved:!host.querySelector('canvas'),resourcesBeforeClose:before,engineTextureBefore:beforeLUT,engineTextureDisposes,engineTextureGLReleased:textureGLReleased,observedContextLost:lost};state.events.push({event:'close'});setStatus('描画終了（独立参照のみ）');busy=false;updateControls();
}
function bind(id,action){$(id).addEventListener('click',async()=>{if(busy||finished)return;try{await action()}catch(e){error(e);busy=false;updateControls();}});}
bind('load',load);bind('front',()=>draw('front'));bind('oblique',()=>draw('oblique'));bind('release',disposeModel);bind('close',closeRenderer);
updateControls();
