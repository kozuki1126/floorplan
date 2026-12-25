import {describe,it,expect} from 'vitest';
import * as THREE from 'three';
import {tenantDfgCanonicalBytes,captureTenantExistingDfgLease} from './tenantExistingDfgLease';
function sample(){const data=new Uint16Array(512);data[0]=0x1234;data[511]=0xabcd;const t=new THREE.DataTexture(data,16,16,THREE.RGFormat,THREE.HalfFloatType);t.name='DFG_LUT';t.minFilter=t.magFilter=THREE.LinearFilter;t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;t.generateMipmaps=false;return t;}
describe('existing normal renderer DFG proof, no allocation or prewarm',()=>{
 it('canonical little endian fingerprint bytes only for exact data shape/metadata',()=>{
  const t=sample(),bytes=tenantDfgCanonicalBytes(t);expect(bytes?.length).toBe(1024);expect(Array.from(bytes!.slice(0,2))).toEqual([0x34,0x12]);expect(Array.from(bytes!.slice(-2))).toEqual([0xcd,0xab]);
  t.generateMipmaps=true;expect(tenantDfgCanonicalBytes(t)).toBeNull();t.generateMipmaps=false;t.name='not-dfg';expect(tenantDfgCanonicalBytes(t)).toBeNull();t.dispose();
 });
 it('arbitrary mock renderer cannot impersonate normal live WebGL context',async()=>{
  let read=false;const fake={get properties(){read=true;throw Error('must never inspect');}};
  expect(await captureTenantExistingDfgLease(fake as unknown as THREE.WebGLRenderer,new THREE.Group(),()=>true)).toBeNull();expect(read).toBe(false);
 });
});
