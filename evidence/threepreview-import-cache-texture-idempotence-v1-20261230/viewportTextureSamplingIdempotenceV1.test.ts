import * as THREE from 'three';
import {expect,it} from 'vitest';
import {configureImportedAssetTextureSampling} from '../components/ThreePreview';
import {createViewportTextureSamplingIdempotenceV1,TEXTURE_SAMPLING_TRIAL_V1 as S} from './viewportTextureSamplingIdempotenceV1';
const a={verified:S,viewportDetailedOnly:true};
const root=(texture:THREE.Texture,material?:THREE.MeshStandardMaterial,geometry?:THREE.BufferGeometry)=>{
 const g=new THREE.Group();g.add(new THREE.Mesh(geometry??new THREE.PlaneGeometry(1,1),material??new THREE.MeshStandardMaterial({map:texture})));return g;
};
const tex=()=>{const t=new THREE.Texture({width:256,height:256});t.userData.sharedResource=true;return t};
it('first legacy call and same shared texture across clone skip only redundant version update',()=>{
 const t=tex(),g=new THREE.PlaneGeometry(),m=new THREE.MeshStandardMaterial({map:t}),r1=root(t,m,g),r2=root(t,m,g),guard=createViewportTextureSamplingIdempotenceV1(configureImportedAssetTextureSampling);
 expect(guard.configure(r1,8,a)).toBe(1);const ver=t.version,sv=t.source.version,data=JSON.parse(JSON.stringify(t.userData));
 expect(guard.configure(r2,8,a)).toBe(1);expect(t.version).toBe(ver);expect(t.source.version).toBe(sv);expect(t.userData).toEqual(data);
 expect(guard.stats()).toMatchObject({forwarded:1,skippedSame:1});
 expect((r1.children[0] as THREE.Mesh).geometry).toBe((r2.children[0] as THREE.Mesh).geometry);
});
it('anisotropy, colorSpace, filter, mipmap, source/version and transform changes forward legacy',()=>{
 const t=tex(),r=root(t),guard=createViewportTextureSamplingIdempotenceV1(configureImportedAssetTextureSampling);
 guard.configure(r,8,a);
 const changes=[()=>{t.colorSpace=THREE.SRGBColorSpace},()=>{t.minFilter=THREE.NearestFilter},()=>{t.magFilter=THREE.NearestFilter},()=>{t.generateMipmaps=false},()=>{t.wrapS=THREE.RepeatWrapping},()=>{t.repeat.x=2},()=>{t.needsUpdate=true},()=>{t.source.needsUpdate=true},()=>{t.source.data={width:512,height:512}}];
 for(const change of changes){change();const before=t.version;expect(guard.configure(r,8,a)).toBe(1);expect(t.version).toBe(before+1);}
 const before=t.version;guard.configure(r,4,a);expect(t.version).toBe(before+1);expect(t.anisotropy).toBe(4);
});
it('context reset and actual texture dispose invalidate prior evidence',()=>{
 const t=tex(),r=root(t),guard=createViewportTextureSamplingIdempotenceV1(configureImportedAssetTextureSampling);guard.configure(r,8,a);
 let v=t.version;guard.reset();guard.configure(r,8,a);expect(t.version).toBe(v+1);v=t.version;
 t.dispose();guard.configure(r,8,a);expect(t.version).toBe(v+1);expect(guard.stats()).toMatchObject({resets:1,disposeInvalidations:1});
});
it('untrusted/other scopes, multiple textures and dynamic textures retain legacy',()=>{
 const t=tex(),r=root(t),guard=createViewportTextureSamplingIdempotenceV1(configureImportedAssetTextureSampling);
 const wrong={...a,verified:{...S,sha256:'wrong'}},exportScope={...a,viewportDetailedOnly:false};
 for(const adm of [wrong,exportScope]){guard.configure(r,8,adm);const v=t.version;guard.configure(r,8,adm);expect(t.version).toBe(v+1);}
 r.add(new THREE.Mesh(new THREE.PlaneGeometry(),new THREE.MeshStandardMaterial({map:tex()})));guard.configure(r,8,a);const v=t.version;guard.configure(r,8,a);expect(t.version).toBe(v+1);
 const dynamic=new THREE.DataTexture(new Uint8Array([0,0,0,255]),1,1);dynamic.userData.sharedResource=true;
 const d=root(dynamic);guard.configure(d,8,a);const dv=dynamic.version;guard.configure(d,8,a);expect(dynamic.version).toBe(dv+1);
});
it('no texture case preserves legacy zero, externally marked metadata cannot skip first call',()=>{
 const r=new THREE.Group(),guard=createViewportTextureSamplingIdempotenceV1(configureImportedAssetTextureSampling);expect(guard.configure(r,8,a)).toBe(0);
 const t=tex();t.anisotropy=8;t.userData.importedAssetSampling=true;t.userData.importedAssetAnisotropy=8;t.needsUpdate=true;
 const before=t.version;guard.configure(root(t),8,a);expect(t.version).toBe(before+1);
});
