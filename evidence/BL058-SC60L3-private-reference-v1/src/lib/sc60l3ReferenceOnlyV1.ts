/** Isolated reference-only authentication. No viewer, normal registry, project mutation,
 *  budget, support, export, or admission authority. Only the exact archived Near
 *  closed-chassis bytes may produce a reference receipt. */
const freeze = Object.freeze;
export const SC60L3_REFERENCE_V1 = freeze({
  sku: 'SC60L-3',
  sourceUrl: 'https://heaterkiki.co.jp/foodshowcase/sc/',
  rawArchiveSha256: '2023695822ac24aa7288ef2d27fbfe00dc750045a295dcff1ceaa91cee53c628',
  nearSha256: '871b83f28a355e773923553998c3d05e785f46a781edd097b3301ae146582bd9',
  nearBytes: 149064,
  closedChassisMm: freeze([610,456,622] as const),
  weightKg: 36.5,
  singlePhasePower: freeze({V:100,W:350}),
  referencePriceExTaxYen:398000,
  actualMaximumFixedEnvelopeMm: null,
  sourceScope: 'closed static chassis only; fixed tong holder, cord and installed envelope unknown',
  visual: 'HOLD',
  installation: 'unverified',
  operation: 'not-modeled',
  support: null,
  placement: null,
  adoption: 'not-registered',
  fulfillsDemand: false,
  contributesToBudget: false,
  defaultExport: false,
} as const);
const ROLES=freeze(['SUS430_exterior_proxy','Clear_wrap_glass_proxy','Dark_off_controls_proxy','SUS_tray_shelf_proxy','Rubber_feet_proxy'] as const);
const COUNTS=freeze([312,180,180,1908,176] as const);
const V1_ORIGINAL_SCENES=freeze(['convenience','convenience-open-chilled-trial','convenience-board-gondola-trial','convenience-mrs060-closed-freezer-trial'] as const);
type GapShape = {readonly key?:unknown;readonly label?:unknown;readonly placementState?:unknown;readonly backlogIds?:unknown;readonly requiredRectMm?:unknown};
/** Match only the explicitly identified original four, no inference from current
 *  native projects, mirror-linked files or a later KZ pilot. Nonmatches are null,
 *  never zero requirements. Caller must supply an original provenance scene ID. */
export function describeSc60l3OriginalFunctionMismatch(sceneId:string,gap:GapShape|null|undefined){
  if(!V1_ORIGINAL_SCENES.some(k=>k===sceneId)||!gap||gap.key!=='warmer'||gap.label!=='カウンターフーズ'||gap.placementState!=='unplaced'||gap.requiredRectMm!==undefined||!Array.isArray(gap.backlogIds)||gap.backlogIds.length!==1||gap.backlogIds[0]!=='BL-023')return null;
  return freeze({sceneId,key:'warmer',legacyBacklogId:'BL-023',legacyFunction:'fryer-cooking',candidateBacklogId:'BL-058',candidateSku:'SC60L-3',candidateFunction:'counter-food-warm-display',classification:'generated-but-unregistered-function-mismatch',reservationRectangleMm:null,host:null,fit:null,visual:'HOLD',fulfillsDemand:false,placement:null,quantity:null,contributesToBudget:false} as const);
}
type FailureReason='invalid-input'|'invalid-length'|'crypto-unavailable'|'invalid-header'|'invalid-chunks'|'source-sha256'|'profile';
const fail=(reason:FailureReason)=>freeze({ok:false,reason} as const);
const JSON_LENGTH=5660, BIN_LENGTH=143376, BIN_OFFSET=28+JSON_LENGTH;
const source=SC60L3_REFERENCE_V1;
export async function verifySc60l3ReferenceOnlyV1(input:ArrayBuffer|Uint8Array){
  if(!(input instanceof ArrayBuffer)&&!(input instanceof Uint8Array))return fail('invalid-input');
  if(input.byteLength!==source.nearBytes)return fail('invalid-length');
  if(!globalThis.crypto?.subtle)return fail('crypto-unavailable');
  let b:Uint8Array;
  try{b=Uint8Array.from(input instanceof ArrayBuffer?new Uint8Array(input):input);}catch{return fail('invalid-input');}
  const d=new DataView(b.buffer,b.byteOffset,b.byteLength);
  if(d.getUint32(0,true)!==0x46546c67||d.getUint32(4,true)!==2||d.getUint32(8,true)!==b.byteLength)return fail('invalid-header');
  if(d.getUint32(12,true)!==JSON_LENGTH||d.getUint32(16,true)!==0x4e4f534a||d.getUint32(20+JSON_LENGTH,true)!==BIN_LENGTH||d.getUint32(24+JSON_LENGTH,true)!==0x004e4942||BIN_OFFSET+BIN_LENGTH!==b.byteLength)return fail('invalid-chunks');
  let sha:string;
  try{sha=Array.from(new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256',b.buffer as ArrayBuffer)),x=>x.toString(16).padStart(2,'0')).join('');}catch{return fail('crypto-unavailable');}
  // Full byte pin checked before parsing, including all metadata and binary
  // padding. Any changed geometry, materials, external URI or scene fails.
  if(sha!==source.nearSha256)return fail('source-sha256');
  try{
    const j=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(b.subarray(20,20+JSON_LENGTH)));
    if(Object.keys(j).sort().join(',')!=='accessors,asset,bufferViews,buffers,materials,meshes,nodes,scene,scenes'||j.scene!==0||j.buffers.length!==1||j.buffers[0].byteLength!==BIN_LENGTH||j.nodes.length!==5||j.meshes.length!==5||j.materials.length!==5||j.scenes.length!==1||j.scenes[0].nodes.join(',')!=='0,1,2,3,4')return fail('profile');
    const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity],counts:number[]=[];
    const accessor=(i:number,expectedType:string,expectedComponent:number)=>{
      const a=j.accessors[i],v=j.bufferViews[a.bufferView],size=expectedComponent===5126?4:2, components=expectedType==='VEC3'?3:1;
      if(a.type!==expectedType||a.componentType!==expectedComponent||v.buffer!==0||v.byteStride!==undefined||a.sparse!==undefined||!Number.isSafeInteger(a.count)||a.count<=0||!Number.isSafeInteger(v.byteOffset??0)||!Number.isSafeInteger(a.byteOffset??0))throw Error('profile');
      const offset=(v.byteOffset??0)+(a.byteOffset??0),bytes=a.count*components*size;
      if(offset<0||bytes>v.byteLength-(a.byteOffset??0)||offset+bytes>BIN_LENGTH)throw Error('profile');
      return {count:a.count,data:new DataView(b.buffer,b.byteOffset+BIN_OFFSET+offset,bytes)};
    };
    for(const [i,name] of ROLES.entries()){
      const n=j.nodes[i],m=j.meshes[i],mat=j.materials[i],p=m.primitives[0];
      if(n.name!==name||n.mesh!==i||n.matrix!==undefined||n.rotation!==undefined||n.translation!==undefined||n.scale!==undefined||m.name!==name||m.primitives.length!==1||mat.name!==name||p.material!==i||(p.mode??4)!==4||Object.keys(p.attributes).sort().join(',')!=='NORMAL,POSITION')return fail('profile');
      const pos=accessor(p.attributes.POSITION,'VEC3',5126),norm=accessor(p.attributes.NORMAL,'VEC3',5126),ix=accessor(p.indices,'SCALAR',5123);
      if(pos.count!==norm.count||ix.count!==COUNTS[i]!*3)return fail('profile');
      for(let k=0;k<pos.count;k++){
        for(let a=0;a<3;a++){const x=pos.data.getFloat32((k*3+a)*4,true);if(!Number.isFinite(x))return fail('profile');lo[a]=Math.min(lo[a]!,x);hi[a]=Math.max(hi[a]!,x);}
        const l=Math.hypot(norm.data.getFloat32(k*12,true),norm.data.getFloat32(k*12+4,true),norm.data.getFloat32(k*12+8,true));if(!Number.isFinite(l)||Math.abs(l-1)>1e-5)return fail('profile');
      }
      for(let k=0;k<ix.count;k++)if(ix.data.getUint16(k*2,true)>=pos.count)return fail('profile');
      counts.push(ix.count/3);
    }
    const expectedMin=[-.3050000071525574,0,-.2280000001192093],expectedMax=[.3050000071525574,.621999979019165,.2280000001192093];
    if(lo.some((v,k)=>v!==expectedMin[k])||hi.some((v,k)=>v!==expectedMax[k])||counts.reduce((a,c)=>a+c,0)!==2756)return fail('profile');
    const receipt=freeze({...source,scope:'unadopted-closed-static-reference-preview-only',sha256:sha,byteLength:b.byteLength,actualBoundsM:freeze([freeze(lo),freeze(hi)]),triangleCount:2756,drawCount:5,roleTriangleCounts:freeze(counts),roleNames:ROLES,rawGeometryStatus:'PASS_STATIC_CHASSIS_ONLY'} as const);
    return freeze({ok:true,receipt,copyVerifiedBytes:()=>Uint8Array.from(b).buffer} as const);
  }catch{return fail('profile');}
}
