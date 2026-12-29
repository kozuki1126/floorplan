/** Isolated exact historical YORU MREY-06 dimension trial. No registry, native placement, renderer, price or substitution. */
type Rect=readonly [number,number,number,number];
type Rotation=0|90|180|270;
type SourceFixture={readonly id:string;readonly rotation:number;readonly x:number;readonly y:number;readonly width:number;readonly depth:number;readonly assetPresetId?:string;readonly model?:string};
const RAW_SHA='c40c6c344e23c54cff0207fbbe0b6d6fed4999a246d0d909848c86a699f62ad8';
const FRAME:Rect=Object.freeze([1600,250,2500,900]);
const ROLES=Object.freeze({
 product:'MREY-06',archiveGit:'9bf74a43cde5718c294ec86e8db03086ed7623f8',archiveSha256:'83a5bbb0a6644f6732a5737d6d05e951cd12f420579986b4b454577addac3d79',
 nearSha256:'b66c062ce6058eb4d1f8dc432205225ae1a9b1b67c833229331e9e37a334ede8',nearBytes:98772,
 nominalMm:Object.freeze([450,600,800] as const),knownBackGuardTopMm:950,estimatedModelTopMm:1040,
 actualInstalledMaximumMm:null,closedShutters:6,sourceBaskets:6,modeledBaskets:0,
 heatSource:'electric-manual',catalogueSupply:'3-phase 200V / 9kW',sourceDoorFrontProjectionMm:430,
 sourceDrawing:'https://www.maruzen-kitchen.co.jp/pdf/syouninzu/MREY-06.pdf',sourceDrawingNo:'06782 2024.10',
 status:'raw-pass-visual-hold-unregistered',
 physicalCertification:false,installationVerified:false,fulfillment:false,normalPlacement:false,normalExport:false,normalBudget:false,
}as const);
const rect=(a:number,b:number,c:number,d:number):Rect=>Object.freeze([a,b,c,d]as const);
const mm=(x:number)=>x*1000;
const overlap=(a:Rect,b:Rect)=>Math.max(0,Math.min(a[2],b[2])-Math.max(a[0],b[0]))*Math.max(0,Math.min(a[3],b[3])-Math.max(a[1],b[1]));
const exceed=(a:Rect,b:Rect)=>Math.max(0,b[0]-a[0],b[1]-a[1],a[2]-b[2],a[3]-b[3]);
function fixtureRect(f:SourceFixture):Rect{
 const w=mm(f.width),d=mm(f.depth),cx=mm(f.x)+w/2,cy=mm(f.y)+d/2,rot=((f.rotation%360)+360)%360;
 if(![0,90,180,270].includes(rot)||![w,d,cx,cy].every(Number.isFinite)||w<=0||d<=0)throw Error('unsupported source fixture');
 const [ww,dd]=rot%180===0?[w,d]:[d,w];return rect(cx-ww/2,cy-dd/2,cx+ww/2,cy+dd/2);
}
const hold=Object.freeze({state:'hold',reason:'source-or-layout-unverified'}as const);
async function digest(raw:string){return Array.from(new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw))),v=>v.toString(16).padStart(2,'0')).join('');}
export async function mrey06NativeReferenceTrial(raw:string,activeLevelId:string){
 if(activeLevelId!=='level_ground'||typeof raw!=='string'||raw.length>256000)return hold;
 try{
  if(await digest(raw)!==RAW_SHA)return hold;
  const d=JSON.parse(raw);
  const ref=d.project?.planningReference,gap=ref?.gaps?.find((g:{key:string})=>g.key==='noodle'),fs=d.fixtures as SourceFixture[];
  if(d.project?.id!=='business-sample-fictional-ramen-yoru'||d.project.frontage!==8||d.project.depth!==11.5||ref.origin.sourceVersion!=='manifest-v1-fnv32-4354bc57-8708'||gap?.state!=='unplaced-reference'||JSON.stringify(gap.rectMm)!=='[1600,250,900,650]'||fs.length!==24||fs.some(f=>f.model==='MREY-06')||fs.filter(f=>f.assetPresetId==='maruzen-mrycl06-fixed-lift1190').length!==1)return hold;
  const footprint=rect(0,0,8000,11500),cx=2050,cy=575;
  const variants=([0,90,180,270]as const).map((rotation:Rotation)=>{
   const[w,dep]=rotation%180===0?[450,600]:[600,450],b=rect(cx-w/2,cy-dep/2,cx+w/2,cy+dep/2);
   const[x0,y0,x1,y1]=b;
   const strip=rotation===0?rect(x0,y0-430,x1,y0):rotation===90?rect(x1,y0,x1+430,y1):rotation===180?rect(x0,y1,x1,y1+430):rect(x0-430,y0,x0,y1);
   const overlaps=(r:Rect)=>Object.freeze(fs.map(f=>({fixtureId:f.id,positiveAabbAreaMm2:overlap(r,fixtureRect(f))})).filter(v=>v.positiveAabbAreaMm2>0).map(x=>Object.freeze(x)));
   return Object.freeze({rotation,closedAabbMm:b,closedFrameResidualMm:Object.freeze([900-w,650-dep]),closedOverlaps:overlaps(b),frontProjectionProxyMm:strip,frontProjectionOutsideFrameMm:exceed(strip,FRAME),frontProjectionOutsideFootprintMm:exceed(strip,footprint),frontProjectionOverlaps:overlaps(strip),actualSwing:null,physicalFit:false});
  });
  return Object.freeze({state:'reference-only' as const,sourceRawSha256:RAW_SHA,frameAabbMm:FRAME,frameCenterMm:Object.freeze([cx,cy]),candidate:ROLES,existingSeparateMryPreserved:true,variants:Object.freeze(variants),proxyDefinition:'Whole body width rectangular front projection, not actual door swing, operational clearance or installed envelope.'});
 }catch{return hold;}
}
