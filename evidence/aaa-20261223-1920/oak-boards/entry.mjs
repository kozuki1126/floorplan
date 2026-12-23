import * as THREE from 'three';
import {bindProceduralMaterialMaps,PROCEDURAL_PBR_PRESETS} from '/tmp/floorplan-20261223/repo/src/lib/proceduralMaterialMaps.ts';
import {installRgba8MipChain} from '/tmp/floorplan-20261223/repo/src/lib/textureMipChain.ts';
const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,preserveDrawingBuffer:true});
renderer.setSize(960,540);renderer.setPixelRatio(1);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;
document.body.style.margin=0;document.body.appendChild(renderer.domElement);
const scene=new THREE.Scene();scene.background=new THREE.Color('#344044');
const camera=new THREE.PerspectiveCamera(42,960/540,.1,100);camera.position.set(2.15,1.45,2.15);camera.lookAt(0,0,0);
scene.add(new THREE.HemisphereLight('#f4f1e8','#72736e',2.0));const sun=new THREE.DirectionalLight('#fff3db',2.0);sun.position.set(-3,5,-2);scene.add(sun);
const base=new THREE.MeshPhysicalMaterial({color:'#ead5b5',side:THREE.DoubleSide});bindProceduralMaterialMaps(base,'timber',3,3,{size:256,maxAnisotropy:Math.min(8,renderer.capabilities.getMaxAnisotropy())});
base.color.set('#ead5b5');base.roughness=1;base.normalScale.set(...PROCEDURAL_PBR_PRESETS.timber.normalScale);base.envMapIntensity=PROCEDURAL_PBR_PRESETS.timber.envMapIntensity;
const floor=new THREE.Mesh(new THREE.BoxGeometry(3,.16,3),base);floor.position.y=-.08;scene.add(floor);
const matte=new THREE.Mesh(new THREE.BoxGeometry(.35,.65,.35),new THREE.MeshLambertMaterial({color:'#383b3b'}));matte.position.set(0,.325,0);scene.add(matte);
const original=base.map,bytes=original.image.data,copy=bytes.slice(),mean=[0,0,0];
for(let i=0;i<bytes.length;i+=4)for(let c=0;c<3;c++)mean[c]+=bytes[i+c];
for(let c=0;c<3;c++)mean[c]/=bytes.length/4;
for(let i=0;i<bytes.length;i+=4)for(let c=0;c<3;c++)copy[i+c]=Math.round(mean[c]+.52*(bytes[i+c]-mean[c]));
const sourceOnly=original.clone();sourceOnly.source=new THREE.Source({...original.image,data:copy});sourceOnly.needsUpdate=true;
const rebuilt=original.clone();rebuilt.source=new THREE.Source({...original.image,data:copy});installRgba8MipChain(rebuilt,'srgb-color',true);
const materials={
 A:base,
 sourceOnly:base.clone(),
 rebuilt:base.clone(),
 normalOff:base.clone(),
 roughnessOff:base.clone(),
 allScalar:base.clone()
};
materials.sourceOnly.map=sourceOnly;materials.rebuilt.map=rebuilt;
materials.normalOff.normalScale.set(0,0);
materials.roughnessOff.roughnessMap=null;materials.roughnessOff.roughness=.53;
materials.allScalar.map=null;materials.allScalar.normalScale.set(0,0);materials.allScalar.roughnessMap=null;materials.allScalar.roughness=.53;materials.allScalar.color.set('#cdb08e');
// Two planks lengthwise and four staggered boards across 2.4 x .88 m, same source size.
// Candidate design approximation, not specified wood product or literal seam dimensions.
const makeBoardAtlas=(seamStrength)=>{
 const width=original.image.width,height=original.image.height,out=copy.slice();
 const palette=[-1.5,1.5,0.5,-1,1,-0.5,1.8,-1.8];
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const ru=x/width*2,rv=y/height*4,row=Math.floor(rv),phase=(row%2)*.5;
  const cu=ru+phase,col=Math.floor(cu)%2,u=cu%1,v=rv%1;
  const sx=Math.floor(u*(width-1)),sy=Math.floor(v*(height-1)),offset=(y*width+x)*4,src=(sy*width+sx)*4;
  const longitudinal=Math.max(0,1-Math.min(v,1-v)*64);
  const end=Math.max(0,1-Math.min(u,1-u)*128);
  const mask=Math.max(longitudinal,end*.6), tint=palette[row*2+col];
  for(let c=0;c<3;c++)out[offset+c]=Math.round(Math.max(0,Math.min(255,copy[src+c]+tint-seamStrength*mask*[1,.82,.62][c])));
 }
 const t=original.clone();t.source=new THREE.Source({data:out,width,height});t.repeat.set(original.repeat.x/2,original.repeat.y/4);installRgba8MipChain(t,'srgb-color',true);return t;
};
const quietBoards=makeBoardAtlas(5),clearBoards=makeBoardAtlas(12);
materials.quietBoards=base.clone();materials.quietBoards.map=quietBoards;
materials.clearBoards=base.clone();materials.clearBoards.map=clearBoards;
const initialCamera=camera.position.clone();
window.setDistance=(key)=>{if(key==='far')camera.position.copy(initialCamera).multiplyScalar(1.65);else camera.position.copy(initialCamera);camera.lookAt(0,0,0);};
const gl=renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
window.meta={renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown',originalMipCount:original.mipmaps.length,sourceOnlyMipCount:sourceOnly.mipmaps.length,rebuiltMipCount:rebuilt.mipmaps.length,sourceChangedBytes:bytes.reduce((n,v,i)=>n+(v!==copy[i]),0),sourceOnlyLevel0Shared:sourceOnly.mipmaps[0].data===original.mipmaps[0].data,rebuiltLevel0MatchesNew:rebuilt.mipmaps[0].data===copy,repeat:original.repeat.toArray(),mipLevels:original.mipmaps.map(v=>[v.width,v.height]),camera:camera.position.toArray(),note:'Exact procedural source maps, fixed standalone 3x3 floor+lighting/camera approximation; not floorplan app render or native GPU certification.'};
window.renderMode=(key)=>{floor.material=materials[key];floor.material.needsUpdate=true;renderer.render(scene,camera);gl.finish();return {mode:key,draws:renderer.info.render.calls,triangles:renderer.info.render.triangles,error:gl.getError()};};
window.renderMode('A');window.ready=true;
