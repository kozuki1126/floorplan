import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
const SRC={id:'yamazaki-yb168lwn',revision:'0.1.2',lod:'near',bytes:162232,sha:'2eafdc5f791ed71ac67e884b9954a4efa012caa645047cfe9ea2b44af509769b',dims:[1.480,.395,.430],roles:['Black powder coated steel frame','Dark nonmarking foot pad','Light layered plywood cut edge','Warm brown molded plywood face'],tris:[1080,432,648,1080],sourceTextureSHA:'0d430e39e7b83fd104122394124a18e01c3afd7aa1c490395ff83b088c67bb0e'};
const N=640,PAD=[[-.668,-.155],[-.668,.155],[.668,-.155],[.668,.155]],PATCH=.145,Y=.011;
const PROFILE={color:'#1b1d20',opacity:.115,radial:[.62,.48,.14,0]};
const $=id=>document.getElementById(id),check=(v,msg)=>{if(!v)throw Error(msg)},eq=(a,b,t=1e-6)=>Number.isFinite(a)&&Math.abs(a-b)<=t,arr=(a,b,t=1e-6)=>a.length===b.length&&a.every((x,i)=>eq(x,b[i],t));
const digest=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b))).map(x=>x.toString(16).padStart(2,'0')).join('');
const b64=bytes=>{let s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(s);};
const state={scope:'isolated bench presentation contact cue study, not app',ready:true,source:SRC,wholeAppearanceHOLD:true,normalRegistry:false,workChanged:false,error:null,phase:'initial',frames:{},preflight:null,final:null,context:null,sourceGeometryBefore:null};window.qa=state;
let renderer,gl,scene,camera,root,ground,plane,oldTexture,newTexture,woodTexture,dfg,meshes=[],busy=false,contextLost=0,created=0,baseline,preflightComplete=false;
function status(s){$('status').textContent=s;}
function controls(){
 $('a0').disabled=busy||state.phase!=='initial';$('b').disabled=busy||!preflightComplete||state.phase!=='A0';$('a1').disabled=busy||state.phase!=='B';$('close').disabled=busy||!renderer||state.phase==='closed';
}
function memory(){return {geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures,programs:renderer.info.programs?.length??null};}
function getRaw(bytes){
 const v=new DataView(bytes);check(v.getUint32(0,true)===0x46546c67&&v.getUint32(4,true)===2&&v.getUint32(8,true)===bytes.byteLength,'GLB header');
 const l=v.getUint32(12,true);check(v.getUint32(16,true)===0x4e4f534a,'GLB JSON');
 const j=JSON.parse(new TextDecoder().decode(bytes.slice(20,20+l)));check(v.getUint32(24+l,true)===0x004e4942,'GLB BIN');
 return {j,bin:bytes.slice(28+l)};
}
const count=m=>(m.geometry.index?.count??m.geometry.attributes.position.count)/3;
async function snapshot(){
 const out={};
 for(const m of meshes){
  const g=m.geometry,mt=m.material,attr={};
  for(const k of Object.keys(g.attributes).sort()){const a=g.attributes[k].array;attr[k]=await digest(new Uint8Array(a.buffer,a.byteOffset,a.byteLength));}
  if(g.index){const a=g.index.array;attr.indices=await digest(new Uint8Array(a.buffer,a.byteOffset,a.byteLength));}
  out[mt.name]={attr,world:m.matrixWorld.elements.slice(),color:mt.color.toArray(),roughness:mt.roughness,metalness:mt.metalness,opacity:mt.opacity,side:mt.side,depthTest:mt.depthTest,depthWrite:mt.depthWrite,map:mt.map?.uuid??null,triangles:count(m)};
 }
 return out;
}
function createContext(){
 check(THREE.REVISION==='185','exact Three r185');
 renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power',preserveDrawingBuffer:true});created++;
 renderer.setPixelRatio(1);renderer.setSize(N,N,false);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1;renderer.shadowMap.enabled=false;
 $('canvasHost').appendChild(renderer.domElement);gl=renderer.getContext();check(gl instanceof WebGL2RenderingContext,'actual WebGL2');
 renderer.domElement.addEventListener('webglcontextlost',e=>{contextLost++;e.preventDefault();});
 const ext=gl.getExtension('WEBGL_debug_renderer_info');
 state.context={created,version:gl.getParameter(gl.VERSION),renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),scope:'actual isolated diagnostic; no native hardware claim',memoryInitial:memory()};
 scene=new THREE.Scene();scene.background=new THREE.Color('#454b4e');
 scene.add(new THREE.HemisphereLight(0xf2f6ff,0x7a7770,2.1));
 for(const [p,v]of [[[ -3,4,5],2.4],[[3,2,4],1.5],[[1,4,-3],1]]){const l=new THREE.DirectionalLight(0xffffff,v);l.position.set(...p);scene.add(l);}
 // Same neutral studio floor in all lanes, not the historic application's floor texture.
 ground=new THREE.Mesh(new THREE.PlaneGeometry(3,3),new THREE.MeshStandardMaterial({color:'#8a8579',roughness:1,metalness:.015}));ground.rotation.x=-Math.PI/2;ground.name='isolated_studio_floor';scene.add(ground);
 camera=new THREE.OrthographicCamera(-1.15,1.15,1.15,-1.15,.1,30);
 camera.position.set(2.6,1.27,3.4);camera.lookAt(0,.22,0);camera.updateMatrixWorld(true);camera.updateProjectionMatrix();
 state.camera={size:N,position:camera.position.toArray(),target:[0,.22,0],view:camera.matrixWorldInverse.elements.slice(),projection:camera.projectionMatrix.elements.slice(),orthoScale:2.3};
 state.scene={floorSize:[3,3],floorColor:'#8a8579',roughness:1,metalness:.015,lights:[[[-3,4,5],2.4],[[3,2,4],1.5],[[1,4,-3],1]],hemi:[0xf2f6ff,0x7a7770,2.1],toneMapping:'ACESFilmic',exposure:1,shadowMap:false};
}
function setStops(g){g.addColorStop(0,'rgba(255,255,255,0.62)');g.addColorStop(.24,'rgba(255,255,255,0.48)');g.addColorStop(.66,'rgba(255,255,255,0.14)');g.addColorStop(1,'rgba(255,255,255,0)');}
function mapFromCanvas(canvas,name){
 const t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.NoColorSpace;t.name=name;return t;
}
function broadMap(){
 const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');
 const g=x.createRadialGradient(64,64,8,64,64,62);setStops(g);x.fillStyle=g;x.fillRect(0,0,128,128);
 return mapFromCanvas(c,'A0_original_radial_contact');
}
function localMap(w,d){
 const c=document.createElement('canvas');c.width=256;c.height=128;const x=c.getContext('2d');
 // Same radial alpha profile, no overlapping lobes, transformed to physical 145mm circular diameter.
 for(const [px,pz]of PAD){
  const u=(px/w+.5)*c.width,v=(pz/d+.5)*c.height,rx=(PATCH/2)/w*c.width,ry=(PATCH/2)/d*c.height;
  check(u-rx>=0&&u+rx<=c.width&&v-ry>=0&&v+ry<=c.height,'patch inside old plane');
  x.save();x.translate(u,v);x.scale(rx/62,ry/62);
  const g=x.createRadialGradient(0,0,8,0,0,62);setStops(g);x.fillStyle=g;x.fillRect(-62,-62,124,124);x.restore();
 }
 return mapFromCanvas(c,'B_reference_four_local_contact_lobes');
}
async function mapStats(t){
 const c=t.image,bytes=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let maxA=0,active=0;
 for(let i=3;i<bytes.length;i+=4){maxA=Math.max(maxA,bytes[i]);if(bytes[i])active++;}
 return {width:c.width,height:c.height,maxAlpha:maxA,nonzeroAlpha:active,rgbaSHA:await digest(bytes),rgbaBase64:b64(bytes),colorSpace:t.colorSpace,generateMipmaps:t.generateMipmaps};
}
function createPlane(){
 const [w,d,h]=SRC.dims,foot=Math.sqrt(Math.max(.01,w*d)),spread=THREE.MathUtils.clamp(1.1+Math.min(2.4,h)*.018+Math.min(2,foot)*.016,1.1,1.18);
 const pw=w*spread+.065,pd=d*spread+.065;
 oldTexture=broadMap();newTexture=localMap(pw,pd);
 const material=new THREE.MeshBasicMaterial({map:oldTexture,color:PROFILE.color,transparent:true,opacity:PROFILE.opacity,depthWrite:false,toneMapped:false,side:THREE.DoubleSide});
 plane=new THREE.Mesh(new THREE.PlaneGeometry(pw,pd),material);plane.rotation.x=-Math.PI/2;plane.position.y=Y;plane.renderOrder=1;plane.name='isolated_contact_surface';plane.userData={exportExcluded:true,ignoreRaycast:true};scene.add(plane);
 state.plane={width:pw,depth:pd,elevation:Y,profile:PROFILE,spread,triangles:2,geometryUUID:plane.geometry.uuid,materialUUID:material.uuid,patchDiameter:PATCH,centres:PAD,scope:'same A0/B/A1 plane; only selected alpha map changes'};
}
async function load(){
 const res=await fetch('/raw/near.glb',{cache:'no-store'});check(res.ok,'exact raw HTTP');const bytes=await res.arrayBuffer();check(bytes.byteLength===SRC.bytes&&await digest(bytes)===SRC.sha,'exact source SHA/length');
 const {j,bin}=getRaw(bytes);check(j.images.length===1&&j.textures.length===1&&j.images[0].bufferView===15,'exact authored texture count');const view=j.bufferViews[15],texBytes=bin.slice(view.byteOffset??0,(view.byteOffset??0)+view.byteLength);check(await digest(texBytes)===SRC.sourceTextureSHA,'exact embedded veneer PNG');
 const gltf=await new GLTFLoader().parseAsync(bytes,'/');check(gltf.animations.length===0,'static source');root=gltf.scene;root.updateMatrixWorld(true);
 const authored=root.children.find(o=>o.userData.assetId===SRC.id);check(root.children.length===1&&authored?.userData.revision===SRC.revision&&authored?.userData.lod===SRC.lod&&authored?.userData.placementMode==='floor','exact source metadata');
 root.traverse(o=>{check(!o.isLight&&!o.isCamera&&!o.isSkinnedMesh&&!o.isInstancedMesh,'no authored lighting/cameras');if(o.isMesh)meshes.push(o);});
 check(meshes.length===4,'four source meshes');
 const identity=new THREE.Matrix4().elements;let mapCount=0;
 for(let i=0;i<4;i++){
  const m=meshes.find(o=>o.material.name===SRC.roles[i]),mt=m?.material;
  check(m&&mt instanceof THREE.MeshStandardMaterial&&m.matrixWorld.elements.every((v,k)=>v===identity[k])&&count(m)===SRC.tris[i]&&mt.transparent===false&&mt.depthTest&&mt.depthWrite&&mt.side===THREE.DoubleSide,'exact opaque mesh role '+SRC.roles[i]);
  if(mt.map){mapCount++;check(i===3&&mt.map.image.width===384&&mt.map.image.height===192,'exact veneer role');woodTexture=mt.map;}
 }
 check(mapCount===1,'one authored image texture');
 const box=new THREE.Box3().setFromObject(root,true);check(arr(box.min.toArray(),[-.740,0,-.1975])&&arr(box.max.toArray(),[.740,.430,.1975]),'raw outer dims/FL');
 const pad=meshes.find(o=>o.material.name===SRC.roles[1]).geometry.attributes.position;
 check(pad.count===564,'exact pad POSITION count');
 const contacts=[];
 for(const [x,z]of PAD){
  const pts=[];for(let k=0;k<pad.count;k++){const p=[pad.getX(k),pad.getY(k),pad.getZ(k)];if(Math.sign(p[0])===Math.sign(x)&&Math.sign(p[2])===Math.sign(z))pts.push(p);}
  const g=pts.filter(p=>eq(p[1],0));check(g.length===12,'12 ground vertices per pad');
  for(const [axis,center]of [[0,x],[2,z]])check(eq(Math.min(...g.map(p=>p[axis])),center-.0195)&&eq(Math.max(...g.map(p=>p[axis])),center+.0195),'exact near ground pad bounds');
  contacts.push({centre:[x,0,z],groundVertices:g.length,groundWidth:.039,groundDepth:.039});
 }
 scene.add(root);scene.updateMatrixWorld(true);state.padProof=contacts;state.sourceGeometryBefore=await snapshot();
}
const ray=new THREE.Raycaster(),ndc=new THREE.Vector2(),planeAt=new THREE.Vector3();
function floorHit(px,py){
 ndc.set(2*px/N-1,1-2*py/N);ray.setFromCamera(ndc,camera);
 const dir=ray.ray.direction,org=ray.ray.origin,t=(Y-org.y)/dir.y;
 if(!Number.isFinite(t)||t<=0)return null;
 planeAt.copy(org).addScaledVector(dir,t);
 if(Math.abs(planeAt.x)>state.plane.width/2||Math.abs(planeAt.z)>state.plane.depth/2)return null;
 const h=ray.intersectObjects(meshes,false)[0];if(h&&h.distance<t-1e-6)return null;
 return [planeAt.x,planeAt.z];
}
function proj(x,z){const p=new THREE.Vector3(x,Y,z).project(camera);return [(p.x+1)*N/2,(1-p.y)*N/2];}
function pxAt(x,z){const [a,b]=proj(x,z),i=Math.floor(a),j=Math.floor(b);if(i<0||j<0||i>=N||j>=N)return null;return floorHit(i+.5,j+.5)?[i,j]:null;}
async function freezeROI(){
 // Pre-B only: ray-visible floor support projected from the SAME plane. Include 5
 // subpixel rays to conservatively identify pixels with potential floor contribution.
 const w=state.plane.width,d=state.plane.depth,corners=[];
 for(const x of [-w/2,w/2])for(const z of [-d/2,d/2])corners.push(proj(x,z));
 const box=[Math.max(0,Math.floor(Math.min(...corners.map(p=>p[0])))),Math.min(N-1,Math.ceil(Math.max(...corners.map(p=>p[0])))),Math.max(0,Math.floor(Math.min(...corners.map(p=>p[1])))),Math.min(N-1,Math.ceil(Math.max(...corners.map(p=>p[1]))))];
 const mask=new Uint8Array(N*N);
 for(let y=box[2];y<=box[3];y++)for(let x=box[0];x<=box[1];x++){
  for(const [dx,dy]of [[.5,.5],[.25,.25],[.75,.25],[.25,.75],[.75,.75]])if(floorHit(x+dx,y+dy)){mask[y*N+x]=1;break;}
 }
 const groups=[];
 for(const [cx,cz]of PAD){
  const pairs=[],used=new Set();
  for(const nearR of [.035,.045])for(let i=0;i<16;i++){
   const theta=2*Math.PI*i/16,dx=Math.cos(theta),dz=Math.sin(theta),p=pxAt(cx+nearR*dx,cz+nearR*dz),q=pxAt(cx+.088*dx,cz+.088*dz);
   if(!p||!q||p.join(',')===q.join(','))continue;
   const key=p.join(',');if(used.has(key))continue;used.add(key);
   if(mask[p[1]*N+p[0]]&&mask[q[1]*N+q[0]])pairs.push({near:p,outer:q,nearRadius:nearR,outerRadius:.088,thetaIndex:i});
  }
  check(pairs.length>=12,'predeclared visible sampling pairs per foot '+cx+','+cz);
  groups.push({centre:[cx,cz],pairs});
 }
 const middle=[];for(const x of [-.15,0,.15])for(const z of [-.12,0,.12]){const p=pxAt(x,z);if(p)middle.push(p);}
 check(middle.length>=3,'visible middle floor controls');
 state.preflight={size:N,projectedPlaneCorners:corners,projectedBounds:box,maskBase64:b64(mask),maskSHA:await digest(mask),activePixels:mask.reduce((a,b)=>a+b,0),groups,middle,rule:'before B, exact raw model rays and same plane; five subpixel visibility probes, no B pixels used'};
}
async function draw(phase){
 check(gl.getError()===gl.NO_ERROR&&!gl.isContextLost(),'clean GL before render');
 const t=performance.now();renderer.render(scene,camera);gl.finish();const observedMs=performance.now()-t;
 const render={calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,lines:renderer.info.render.lines,points:renderer.info.render.points};
 check(render.calls===7&&render.triangles===3246&&render.lines===0&&render.points===0,'exact 4 source + floor + same transparent DoubleSide contact plane two-pass draws');
 const uniforms=renderer.properties.get(meshes[0].material).uniforms;
 const lut=uniforms?.dfgLUT?.value;check(lut instanceof THREE.DataTexture&&lut.name==='DFG_LUT'&&lut.image.width===16&&lut.image.height===16,'renderer-owned DFG tracked');
 const lutBytes=lut.image.data;check(lutBytes instanceof Uint16Array&&await digest(new Uint8Array(lutBytes.buffer,lutBytes.byteOffset,lutBytes.byteLength))==='b41ba8e2bd29fa007dfbf034d4d58b853f378062183847846b1f6d228f2c7e79','exact engine LUT');
 if(!dfg)dfg=lut;check(lut===dfg,'same renderer LUT');
 const m=memory();check(m.geometries===6&&m.textures===(phase==='A0'?3:4),'exact one source image, DFG, broad map and optional local map');
 const map=plane.material.map,handle=renderer.properties.get(map).__webglTexture;check(handle instanceof WebGLTexture&&gl.isTexture(handle),'actual active contact map texture');
 if(!baseline)baseline={render,m,programs:m.programs};
 else check(m.programs===baseline.programs&&JSON.stringify(render)===JSON.stringify(baseline.render),'no extra program or draw/triangle change');
 const now=await snapshot();check(JSON.stringify(now)===JSON.stringify(state.sourceGeometryBefore),'source mesh geometry/material/transform exact');
 const pixels=new Uint8Array(N*N*4);gl.readPixels(0,0,N,N,gl.RGBA,gl.UNSIGNED_BYTE,pixels);const err=gl.getError();check(err===gl.NO_ERROR&&!gl.isContextLost(),'actual readback clean');
 state.frames[phase]={render,memory:m,sourceGeometry:now,texture:await mapStats(map),framebufferSHA:await digest(pixels),image:renderer.domElement.toDataURL('image/png'),observedFrameMs:observedMs,glError:err,gpuCertification:false};
 state.phase=phase;status(phase+' actual / 独立参考');
}
async function A0(){createContext();await load();createPlane();await draw('A0');await freezeROI();preflightComplete=true;status('A0取得・ROI凍結済。Bは独立局所cue。');}
async function B(){check(preflightComplete&&state.phase==='A0','preflight required');plane.material.map=newTexture;plane.material.needsUpdate=true;await draw('B');}
async function A1(){check(state.phase==='B','B first');plane.material.map=oldTexture;plane.material.needsUpdate=true;await draw('A1');check(state.frames.A0.framebufferSHA===state.frames.A1.framebufferSHA,'A0/A1 exact full framebuffer');}
async function close(){
 check(renderer,'context exists');const canvas=renderer.domElement;
 for(const o of [...meshes,ground,plane].filter(Boolean)){o.geometry.dispose();o.material.dispose();}
 woodTexture?.dispose();oldTexture?.dispose();newTexture?.dispose();dfg?.dispose();renderer.renderLists.dispose();
 const after=memory();check(after.geometries===0&&after.textures===0&&after.programs===0&&gl.getError()===gl.NO_ERROR,'actual resources disposal to zero');
 const lost=await new Promise(resolve=>{let done=false;const end=v=>{if(!done){done=true;resolve(v);}};canvas.addEventListener('webglcontextlost',()=>end(true),{once:true});renderer.dispose();renderer.forceContextLoss();setTimeout(()=>end(false),3000);});
 check(lost&&contextLost===1&&gl.isContextLost(),'observed context loss');canvas.remove();state.final={after,contextLost,created,canvasRemoved:!$('canvasHost').querySelector('canvas')};state.phase='closed';status('解放済');
}
function bind(id,action){$(id).addEventListener('click',async()=>{if(busy)return;busy=true;controls();try{await action();}catch(e){state.error=String(e?.stack||e);status('HOLD: '+String(e?.message||e));}finally{busy=false;controls();}});}
bind('a0',A0);bind('b',B);bind('a1',A1);bind('close',close);controls();
