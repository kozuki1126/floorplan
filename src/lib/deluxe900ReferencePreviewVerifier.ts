/** Standalone DELUXE-900 reference-preview byte authentication. No renderer,
 * document, fixture, placement, support, normal registry, image decode or price
 * authority. Only the exact authored, unadopted Near asset can be admitted. */
import {DELUXE900_REFERENCE as SOURCE} from './deluxe900ReservationComparison';
const PROFILE={"asset":{"generator":"Khronos glTF Blender I/O v4.3.47","version":"2.0"},"scene":0,"scenes":[{"extras":{"source_product":"BEAUTY GARAGE DELUXE-900 119889 JC-682K optionless","source_nominal_mm":[900,550,1100],"staff_top_FL":900,"customer_upper_depth_mm":175,"optional_shelves":0,"optional_bag_shelf":0,"manufacturerSupportVerified":false},"name":"Scene","nodes":[3]}],"nodes":[{"mesh":0,"name":"adjuster_dark"},{"mesh":1,"name":"black_interior"},{"mesh":2,"name":"oak_laminate"},{"children":[0,1,2],"extras":{"assetId":"beautygarage-deluxe900-jc682k-900x550x1100-nooptions-reference-UNADOPTED","lod":"near","scope":"optionless split high/low counter, no load/POS/connection/operation/installation approval"},"name":"beautygarage-deluxe900-jc682k-900x550x1100-nooptions-reference-"}],"materials":[{"doubleSided":true,"name":"adjuster_dark","pbrMetallicRoughness":{"baseColorFactor":[0.012000000104308128,0.012000000104308128,0.012000000104308128,1],"metallicFactor":0,"roughnessFactor":0.6499999761581421}},{"doubleSided":true,"name":"black_interior","pbrMetallicRoughness":{"baseColorFactor":[0.02199999988079071,0.020999999716877937,0.01899999938905239,1],"metallicFactor":0,"roughnessFactor":0.5699999928474426}},{"doubleSided":true,"name":"oak_laminate","pbrMetallicRoughness":{"baseColorTexture":{"index":0},"metallicFactor":0,"roughnessFactor":0.5799999833106995}}],"meshes":[{"name":"adjuster_dark","primitives":[{"attributes":{"POSITION":0,"NORMAL":1},"indices":2,"material":0}]},{"name":"black_interior","primitives":[{"attributes":{"POSITION":3,"NORMAL":4},"indices":5,"material":1}]},{"name":"oak_laminate","primitives":[{"attributes":{"POSITION":6,"NORMAL":7,"TEXCOORD_0":8},"indices":9,"material":2}]}],"textures":[{"sampler":0,"source":0}],"images":[{"bufferView":10,"mimeType":"image/png","name":"near"}],"accessors":[{"bufferView":0,"componentType":5126,"count":528,"max":[0.39399999380111694,0.05000000074505806,0.20900000631809235],"min":[-0.39399999380111694,0,-0.20900000631809235],"type":"VEC3"},{"bufferView":1,"componentType":5126,"count":528,"type":"VEC3"},{"bufferView":2,"componentType":5123,"count":528,"type":"SCALAR"},{"bufferView":3,"componentType":5126,"count":1608,"max":[0.42500001192092896,1.100000023841858,0.2750000059604645],"min":[-0.42500001192092896,0,-0.2750000059604645],"type":"VEC3"},{"bufferView":4,"componentType":5126,"count":1608,"type":"VEC3"},{"bufferView":5,"componentType":5123,"count":1608,"type":"SCALAR"},{"bufferView":6,"componentType":5126,"count":120,"max":[0.44999998807907104,1.100000023841858,0.2750000059604645],"min":[-0.44999998807907104,0,-0.2750000059604645],"type":"VEC3"},{"bufferView":7,"componentType":5126,"count":120,"type":"VEC3"},{"bufferView":8,"componentType":5126,"count":120,"type":"VEC2"},{"bufferView":9,"componentType":5123,"count":120,"type":"SCALAR"}],"bufferViews":[{"buffer":0,"byteLength":6336,"byteOffset":0,"target":34962},{"buffer":0,"byteLength":6336,"byteOffset":6336,"target":34962},{"buffer":0,"byteLength":1056,"byteOffset":12672,"target":34963},{"buffer":0,"byteLength":19296,"byteOffset":13728,"target":34962},{"buffer":0,"byteLength":19296,"byteOffset":33024,"target":34962},{"buffer":0,"byteLength":3216,"byteOffset":52320,"target":34963},{"buffer":0,"byteLength":1440,"byteOffset":55536,"target":34962},{"buffer":0,"byteLength":1440,"byteOffset":56976,"target":34962},{"buffer":0,"byteLength":960,"byteOffset":58416,"target":34962},{"buffer":0,"byteLength":240,"byteOffset":59376,"target":34963},{"buffer":0,"byteLength":157797,"byteOffset":59616}],"samplers":[{"magFilter":9729,"minFilter":9987,"wrapS":33071,"wrapT":33071}],"buffers":[{"byteLength":217416}]} as const;
const VIEW_SHA=Object.freeze([
 '233d75ad076c195eac4d09371bf48e51f21d930de714922fc745f912656eb578',
 'c7f9549b29d869ed6cb501b5b4fa83d346a90370fb31aedcc9169e6e9c295f52',
 '80ac1f5211a67276b35c32300354a041951acb5d4e4a84fc6c101bdbb96ffdfa',
 'c6ec7bd94ab9a4797bce4c58bb9892dcf2ae7728cb2b83b8686d636fe91d141b',
 '093d05ae3548a2e1cdf41c4392da624047cce93fbe18dbf8be96deda26b2ab33',
 '58cec868be06fdb7ab64469e22fea00a15801db2f2636eed55a05a0466dae1f1',
 '591e3b73d193e41a32d8599d822aef8e370c173ab8a85388cf957424dd4b7f60',
 '8a0f5e7c2e2e55d87a2ce0e1874275f0b59bfa32a79323dc41511ea4089d5750',
 'ef07318c99952bac580ba52c8242a9d008db39b2435ec04767087596a46f122c',
 '881037d206276be1ba7d7cf00e006aed220e1bd6b955da1b75c4903f8afd279d',
 '590c262b3ecdf527f36ebd001af29e7990b5576657c943b4e623406da3525b91'
] as const);
const JSON_LENGTH=3660,BIN_LENGTH=217416,BIN_OFFSET=28+JSON_LENGTH;
const ROLES=Object.freeze([
 {name:'adjuster_dark',positionView:0,normalView:1,indexView:2,vertices:528,triangles:176},
 {name:'black_interior',positionView:3,normalView:4,indexView:5,vertices:1608,triangles:536},
 {name:'oak_laminate',positionView:6,normalView:7,uvView:8,indexView:9,vertices:120,triangles:40},
] as const);
type Reason='invalid-input'|'invalid-length'|'invalid-header'|'invalid-chunks'|'json-profile'|'scene-role'|'material-role'|'vertex-layout'|'geometry'|'uv'|'texture'|'source-sha256'|'crypto-unavailable';
type Failed={readonly ok:false;readonly reason:Reason};
const fail=(reason:Reason):Failed=>Object.freeze({ok:false,reason});
const same=(a:unknown,b:unknown)=>JSON.stringify(a)===JSON.stringify(b);
const record=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const exactKeys=(a:Record<string,unknown>,b:object)=>same(Object.keys(a).sort(),Object.keys(b).sort());
const digest=async(v:Uint8Array)=>Array.from(new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256',Uint8Array.from(v).buffer)),x=>x.toString(16).padStart(2,'0')).join('');
type V3=readonly [number,number,number];
const cross=(a:V3,b:V3):V3=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const minus=(a:V3,b:V3):V3=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const dot=(a:V3,b:V3)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
function vectors(view:Uint8Array,n:number):V3[]{
 const dv=new DataView(view.buffer,view.byteOffset,view.byteLength);
 return Array.from({length:n},(_,i)=>[dv.getFloat32(i*12,true),dv.getFloat32(i*12+4,true),dv.getFloat32(i*12+8,true)] as const);
}
function bytesForView(bytes:Uint8Array,i:number):Uint8Array{
 const v=PROFILE.bufferViews[i]!;return bytes.subarray(BIN_OFFSET+v.byteOffset,BIN_OFFSET+v.byteOffset+v.byteLength);
}
export type Deluxe900PreviewReceipt=Readonly<{
 scope:'unadopted-dimension-reference-preview-only';sha256:string;byteLength:number;
 sku:string;finishOption:string;sourceUrl:string;drawingUrl:string;rawArchiveBlob:string;visualHoldArchive:string;
 nominalMm:readonly [900,550,1100];actualGlbBoundsM:readonly [V3,V3];
 triCount:752;drawCount:3;roleTriangleCounts:readonly [176,536,40];
 texture:Readonly<{sha256:string;bytes:157797;format:'image/png';width:512;height:1024;uvSha256:string}>;
 visual:'HOLD';adoption:'not-registered';installation:'unverified';operation:'not-modeled';
 support:null;placement:null;fulfillsDemand:false;contributesToBudget:false;defaultExport:false;
}>;
type Verified={readonly ok:true;readonly receipt:Deluxe900PreviewReceipt;
 /** Fresh copy of the privately authenticated snapshot; a dedicated viewer must
  * consume only this copy, never the original caller input or another file. */
 readonly copyVerifiedBytes:()=>ArrayBuffer;
};
export type Deluxe900PreviewVerification=Failed|Verified;
export async function verifyDeluxe900ReferencePreview(input:ArrayBuffer|Uint8Array):Promise<Deluxe900PreviewVerification>{
 // Snapshot before any asynchronous digest; caller changes cannot affect proof.
 if(!(input instanceof ArrayBuffer)&&!(input instanceof Uint8Array))return fail('invalid-input');
 if(input.byteLength!==SOURCE.nearBytes)return fail('invalid-length');
 if(!globalThis.crypto?.subtle)return fail('crypto-unavailable');
 let bytes:Uint8Array;
 try{bytes=Uint8Array.from(input instanceof ArrayBuffer?new Uint8Array(input):input);}catch{return fail('invalid-input');}
 try{
  const d=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  if(d.getUint32(0,true)!==0x46546c67||d.getUint32(4,true)!==2||d.getUint32(8,true)!==bytes.byteLength)return fail('invalid-header');
  if(d.getUint32(12,true)!==JSON_LENGTH||d.getUint32(16,true)!==0x4e4f534a||d.getUint32(20+JSON_LENGTH,true)!==BIN_LENGTH||d.getUint32(24+JSON_LENGTH,true)!==0x004e4942||BIN_OFFSET+BIN_LENGTH!==bytes.byteLength)return fail('invalid-chunks');
  let j:unknown;
  try{j=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(20,20+JSON_LENGTH)));}catch{return fail('json-profile');}
  // Complete allowlist; no extra keys (extensions, URIs, cameras, animations,
  // skins, lights, extras claiming registration or unsupported transformations).
  if(!record(j)||!exactKeys(j,PROFILE)||!same(j.asset,PROFILE.asset)||!same(j.buffers,PROFILE.buffers))return fail('json-profile');
  if(!same(j.scene,PROFILE.scene)||!same(j.scenes,PROFILE.scenes)||!same(j.nodes,PROFILE.nodes))return fail('scene-role');
  if(!same(j.materials,PROFILE.materials))return fail('material-role');
  if(!same(j.meshes,PROFILE.meshes)||!same(j.accessors,PROFILE.accessors)||!same(j.bufferViews,PROFILE.bufferViews))return fail('vertex-layout');
  if(!same(j.images,PROFILE.images)||!same(j.textures,PROFILE.textures)||!same(j.samplers,PROFILE.samplers))return fail('texture');
  const globalMin=[Infinity,Infinity,Infinity],globalMax=[-Infinity,-Infinity,-Infinity];
  for(const r of ROLES){
   const p=vectors(bytesForView(bytes,r.positionView),r.vertices),n=vectors(bytesForView(bytes,r.normalView),r.vertices);
   const id=bytesForView(bytes,r.indexView),ix=new DataView(id.buffer,id.byteOffset,id.byteLength);
   const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
   for(let i=0;i<r.vertices;i++){
    if(!p[i]!.every(Number.isFinite)||!n[i]!.every(Number.isFinite)||Math.abs(Math.hypot(...n[i]!)-1)>1e-6||ix.getUint16(i*2,true)!==i)return fail('geometry');
    for(let k=0;k<3;k++){lo[k]=Math.min(lo[k]!,p[i]![k]!);hi[k]=Math.max(hi[k]!,p[i]![k]!);}
   }
   const a=PROFILE.accessors[r.positionView];
   if(!('min'in a)||!same(lo,a.min)||!same(hi,a.max)||r.vertices/3!==r.triangles)return fail('geometry');
   for(let k=0;k<3;k++){globalMin[k]=Math.min(globalMin[k]!,lo[k]!);globalMax[k]=Math.max(globalMax[k]!,hi[k]!);}
   for(let i=0;i<r.vertices;i+=3){
    const c=cross(minus(p[i+1]!,p[i]!),minus(p[i+2]!,p[i]!)),l=Math.hypot(...c);
    if(!Number.isFinite(l)||l<=0||[0,1,2].some(k=>dot(c,n[i+k]!)/l<.999))return fail('geometry');
   }
  }
  if(!same(globalMin,[-0.44999998807907104,0,-0.2750000059604645])||!same(globalMax,[0.44999998807907104,1.100000023841858,0.2750000059604645]))return fail('geometry');
  const uv=bytesForView(bytes,8),u=new DataView(uv.buffer,uv.byteOffset,uv.byteLength);
  for(let i=0;i<120;i++){
   const a=u.getFloat32(i*8,true),b=u.getFloat32(i*8+4,true);
   if(!Number.isFinite(a)||!Number.isFinite(b)||a<.0078125||a>.9921875||b<.00390625||b>.99609375)return fail('uv');
  }
  // Exact image profile before digest. This does not decode or claim calibrated finish.
  const png=bytesForView(bytes,10),pv=new DataView(png.buffer,png.byteOffset,png.byteLength);
  if(png.byteLength!==157797||pv.getUint32(0)!==0x89504e47||pv.getUint32(4)!==0x0d0a1a0a||pv.getUint32(8)!==13||pv.getUint32(12)!==0x49484452||pv.getUint32(16)!==512||pv.getUint32(20)!==1024||!same(Array.from(png.subarray(24,29)),[8,2,0,0,0]))return fail('texture');
  // Raw expected per-view hashes are independent role/UV/image pins; full hash
  // additionally authenticates all profile bytes and BIN/JSON padding.
  let hashes:string[],sha:string;
  try{hashes=await Promise.all(VIEW_SHA.map((_,i)=>digest(bytesForView(bytes,i))));sha=await digest(bytes);}catch{return fail('crypto-unavailable');}
  for(let i=0;i<VIEW_SHA.length;i++)if(hashes[i]!==VIEW_SHA[i])return fail(i===10?'texture':i===8?'uv':'geometry');
  if(sha!==SOURCE.nearSha256)return fail('source-sha256');
  const receipt:Deluxe900PreviewReceipt=Object.freeze({
   scope:'unadopted-dimension-reference-preview-only',sha256:sha,byteLength:bytes.byteLength,
   sku:SOURCE.sku,finishOption:SOURCE.finishOption,sourceUrl:SOURCE.productUrl,drawingUrl:SOURCE.drawingUrl,rawArchiveBlob:SOURCE.sourceRawArchive,visualHoldArchive:SOURCE.visualHoldArchive,
   nominalMm:SOURCE.nominalMm,actualGlbBoundsM:Object.freeze([Object.freeze(globalMin as unknown as V3),Object.freeze(globalMax as unknown as V3)] as const),
   triCount:752,drawCount:3,roleTriangleCounts:Object.freeze([176,536,40] as const),
   texture:Object.freeze({sha256:VIEW_SHA[10],bytes:157797,format:'image/png',width:512,height:1024,uvSha256:VIEW_SHA[8]}),
   visual:'HOLD',adoption:'not-registered',installation:'unverified',operation:'not-modeled',
   support:null,placement:null,fulfillsDemand:false,contributesToBudget:false,defaultExport:false,
  });
  return Object.freeze({ok:true,receipt,copyVerifiedBytes:()=>Uint8Array.from(bytes).buffer});
 }catch{return fail('json-profile');}
}
