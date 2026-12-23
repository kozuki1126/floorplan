import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
const assets={
 'scale-far':['1560ca87c6c7fa6a5ac7787b24330637c6f3452ac1e1ce22fa7e0383c5f163d2',23544,308],
 'scale-near':['7327b6714950bd1367b15df35515a2dd875ae757ec32f4a800c2344d7fc8e924',64440,1260],
 'diw-far':['cae0821714e062f86248d3c2fae386988eea2f65ad9b1e9898367ed4ae730727',39020,492],
 'diw-near':['9fd9e5c311f38768a970e5696de872cb1aa07c303d5b7a01de091b4e93863cea',103808,1860]
};
const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,preserveDrawingBuffer:true}); renderer.setSize(960,540);renderer.setPixelRatio(1);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1;
document.body.style.margin=0;document.body.appendChild(renderer.domElement);const scene=new THREE.Scene();scene.background=new THREE.Color('#394449');
scene.add(new THREE.HemisphereLight('#b9c8d2','#3b3936',.65));const key=new THREE.DirectionalLight('#fff4e8',1.68);key.position.set(-3,5,4);scene.add(key);const fill=new THREE.DirectionalLight('#b9cfda',.34);fill.position.set(-2,2,-3);scene.add(fill);
const table=new THREE.Mesh(new THREE.BoxGeometry(1.2,.10,1),new THREE.MeshLambertMaterial({color:'#c3bfb2'}));table.position.y=-.05;scene.add(table);
const camera=new THREE.PerspectiveCamera(42,960/540,.001,50);const loader=new GLTFLoader();const loaded={};const gl=renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');let active=null;
for(const [id,[sha,bytes,triangles]] of Object.entries(assets)){
 const b=await (await fetch(id+'.glb')).arrayBuffer();const digest=[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].map(x=>x.toString(16).padStart(2,'0')).join('');
 if(digest!==sha||b.byteLength!==bytes)throw Error('identity '+id);
 const model=(await loader.parseAsync(b,'')).scene;let tris=0,draws=0;
 model.traverse(m=>{if(!(m instanceof THREE.Mesh))return;let s=m.material;if(!(s instanceof THREE.MeshStandardMaterial)||s.transparent||Object.values(s).some(x=>x instanceof THREE.Texture))throw Error('unsupported material');tris+=(m.geometry.index?.count??m.geometry.attributes.position.count)/3;draws++;m.material=new THREE.MeshLambertMaterial({color:s.color.clone().multiplyScalar(1-.18*s.metalness),emissive:s.color.clone().multiplyScalar(.08),side:s.side,toneMapped:true});});
 if(tris!==triangles||draws!==4)throw Error('budget '+id);model.rotation.y=Math.PI;model.updateMatrixWorld(true);const bounds=new THREE.Box3().setFromObject(model,true);
 loaded[id]={model,bounds,triangles:tris,draws,sha,bytes};
}
window.meta={renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown',assets:Object.fromEntries(Object.entries(loaded).map(([k,v])=>[k,{sha:v.sha,bytes:v.bytes,triangles:v.triangles,draws:v.draws,bounds:[v.bounds.min.toArray(),v.bounds.max.toArray()]}])),note:'Authenticated raw bytes, app Lambert mapping and fixed diagnostic lights/cameras; not integrated selected promotion, not hardware GPU proof.'};
window.renderCase=async(id,view)=>{
 if(active)scene.remove(active);active=loaded[id].model;scene.add(active);
 const box=loaded[id].bounds,c=box.getCenter(new THREE.Vector3()),s=box.getSize(new THREE.Vector3());const radius=Math.max(s.x,s.y,s.z);
 const dir=view==='front'?new THREE.Vector3(0,.12,-1):new THREE.Vector3(1,.67,-1);
 const distance=radius*(view==='overview'?7:2.6);camera.position.copy(c).addScaledVector(dir.normalize(),distance);camera.lookAt(c);camera.updateMatrixWorld(true);
 await renderer.compileAsync(active,camera,scene);renderer.render(scene,camera);gl.finish();
 const times=[];for(let i=0;i<8;i++){const a=performance.now();renderer.render(scene,camera);gl.finish();times.push(performance.now()-a);}
 return {id,view,camera:camera.position.toArray(),target:c.toArray(),draws:renderer.info.render.calls,triangles:renderer.info.render.triangles,textures:renderer.info.memory.textures,error:gl.getError(),samplesMs:times};
};window.ready=true;
