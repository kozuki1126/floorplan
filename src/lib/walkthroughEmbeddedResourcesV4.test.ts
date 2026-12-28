import {describe,it,expect} from 'vitest';
import {verifyWalkthroughEmbeddedResourcesV4} from './walkthroughEmbeddedResourcesV4';
const bin=()=>new Uint8Array([137,80,78,71,13,10,26,10]).buffer;
const j=()=>({buffers:[{byteLength:8}],bufferViews:[{buffer:0,byteLength:8}],images:[{bufferView:0,mimeType:'image/png'}],textures:[{source:0}],materials:[{pbrMetallicRoughness:{baseColorTexture:{index:0}}}]});
describe('W5 V4 embedded-only resource contract (synthetic test-only)',()=>{
 it('counts actual embedded resource references, does not claim renderer material fidelity',()=>{
  expect(verifyWalkthroughEmbeddedResourcesV4(j(),bin())).toEqual({logicalImages:1,logicalTextures:1,uniqueEmbeddedImageViews:1,materialTextureRoleRows:1,bufferViews:1,externalUris:0});
 });
 it('rejects remote/data URI, out of range views, unknown textures and invalid role index',()=>{
  const base=j();
  for(const input of [{...base,buffers:[{byteLength:8,uri:'x.bin'}]},{...base,images:[{bufferView:0,mimeType:'image/png',uri:'data:image/png;base64,AA'}]},{...base,bufferViews:[{buffer:0,byteLength:9}]},{...base,textures:[{source:2}]},{...base,textures:[{source:0,extensions:{unknown:{}}}]},{...base,materials:[{normalTexture:{index:-1}}]}])expect(verifyWalkthroughEmbeddedResourcesV4(input,bin())).toBeNull();
  expect(verifyWalkthroughEmbeddedResourcesV4(base,new ArrayBuffer(8))).toBeNull();
 });
});
