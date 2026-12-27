/**
 * SHELL1 M1 independent diagnostic recipe only. Not imported by App/workers.
 * Materialize as src/lib/shell1NativeDiagnostic.ts in a separate narrow stage,
 * after root grants execution. Adopted f239db7 source pins verified separately.
 * No normal/AOP3 writer changes or fallback. Explicit annotation-off reference.
 */
import {jsPDF} from 'jspdf';
import type {FloorplanDocument,Point} from '../types';
import {resolveProjectFootprintRegions2D} from './geometry';
import {buildPlanSvg,PLAN_SVG_FONT_FAMILY} from './planSvg';
import {parseSvg,renderSvgToContext,type SvgNode} from './svgCanvasRenderer';

export const SHELL1_PROFILE='architectural-A3-shell-outline-native-v1';
const W=3360,H=2376,PPM=8,MM=.3,WIDTH=.9,RADIUS=.45+2/PPM;
const need=(v:unknown,m:string):asserts v=>{if(!v)throw Error('SHELL1 HOLD: '+m)};
const req: (v:unknown,m:string)=>asserts v=need;
const eq=(a:Record<string,string>,b:Record<string,string>)=>Object.keys(a).length===Object.keys(b).length&&Object.entries(b).every(([k,v])=>a[k]===v);
const all=(n:SvgNode):SvgNode[]=>[n,...n.children.flatMap(all)];
const finite=(v:string|undefined)=>v!==undefined&&v.trim()!==''&&Number.isFinite(Number(v));
const close=(a:number,b:number,tol=1e-6)=>Math.abs(a-b)<=tol;
const one=(ns:SvgNode[],m:string)=>{req(ns.length===1,'unique '+m);return ns[0]!};
const clone=(n:SvgNode):SvgNode=>({...n,attributes:{...n.attributes},children:n.children.map(clone)});
const expectedRootKeys=new Set(['xmlns','width','height','viewBox','font-family']);
const supported=new Set(['svg','g','rect','line','path','polygon','polyline','circle','ellipse','text','tspan','title','desc','metadata','#text','defs','clipPath','pattern','marker']);
const forbiddenAttrs=new Set(['style','filter','mask','mix-blend-mode','isolation','href','xlink:href']);
function cross(a:Point,b:Point,c:Point){return (b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x)}
const sign=(n:number)=>Math.abs(n)<1e-9?0:Math.sign(n);
function on(a:Point,b:Point,c:Point){return c.x>=Math.min(a.x,b.x)-1e-9&&c.x<=Math.max(a.x,b.x)+1e-9&&c.y>=Math.min(a.y,b.y)-1e-9&&c.y<=Math.max(a.y,b.y)+1e-9}
function intersects(a:Point,b:Point,c:Point,d:Point){
 const [p,q,r,s]=[sign(cross(a,b,c)),sign(cross(a,b,d)),sign(cross(c,d,a)),sign(cross(c,d,b))];
 return p*q<0&&r*s<0||p===0&&on(a,b,c)||q===0&&on(a,b,d)||r===0&&on(c,d,a)||s===0&&on(c,d,b);
}
function signedArea(p:readonly Point[]){return p.reduce((n,a,i)=>{const b=p[(i+1)%p.length]!;return n+a.x*b.y-a.y*b.x},0)/2}
function simple(p:readonly Point[]){
 if(p.length<3||p.length>32||p.some(a=>!Number.isFinite(a.x)||!Number.isFinite(a.y))||!(signedArea(p)>1e-9))return false;
 for(let i=0;i<p.length;i++){
  const a=p[i]!,b=p[(i+1)%p.length]!,c=p[(i+2)%p.length]!;
  if(Math.hypot(b.x-a.x,b.y-a.y)<1e-8||Math.abs(cross(a,b,c))<1e-9)return false; // canonical v4 no collinear vertices
  for(let j=i+2;j<p.length;j++){if(i===0&&j===p.length-1)continue;if(intersects(a,b,p[j]!,p[(j+1)%p.length]!))return false}
 }
 return true;
}
export type Shell1Plan={points:Point[];sourcePoints:Point[];denominator:50|100;root:SvgNode;rasterRoot:SvgNode;lateRoot:SvgNode;drawingIdentity:string;revision:string;mode:'annotation-off-reference'|'annotated-control'};
/** Pure independent source observer; public caller must regenerate root from
 * exact document/options. The annotated-control mode is diagnostic HOLD only,
 * not admissible to this writer even when no later alpha is present. */
export function inspectExactShell1Root(doc:FloorplanDocument,levelId:string,root:SvgNode,mode:Shell1Plan['mode']):Shell1Plan{
 const a=root.attributes,ns=all(root);
 req(new Set(doc.levels.map(l=>l.id)).size===doc.levels.length&&doc.levels.filter(l=>l.id===levelId).length===1,'level identity');
 req(mode==='annotation-off-reference'?doc.viewSettings.layers.annotations===false:doc.viewSettings.layers.annotations===true,'explicit authored annotations mode');
 req(doc.underlays.length===0&&doc.project.footprint?.schemaVersion===4&&doc.project.footprint.levelOverrides.length===0,'underlay/footprint/override');
 req(root.name==='svg'&&Object.keys(a).every(k=>k.startsWith('data-')||expectedRootKeys.has(k))&&a.width==='420mm'&&a.height==='297mm'&&a.viewBox==='0 0 1400 990'&&a['font-family']===PLAN_SVG_FONT_FAMILY,'A3 root');
 req(a['data-project-id']===doc.project.id&&a['data-level-id']===levelId&&a['data-document-revision']===doc.updatedAt&&a['data-schema-version']===String(doc.version)&&a['data-drawing-profile']==='a3-jis-plan'&&a['data-drawing-identity']==='floorplan:'+doc.project.id+':level:'+levelId+':profile:a3-jis-plan','source identity');
 req(a['data-scale-mode']==='jis'&&a['data-dimension-unit']==='mm'&&a['data-footprint-failure-mode']===undefined&&a['data-footprint-issue-codes']===undefined,'source scale or failure');
 const den=Number(a['data-scale-denominator']);req((den===50||den===100)&&a['data-scale-label']==='1:'+den,'denominator');
 const k=1000/den/MM;
 req(finite(a['data-scale-svg-units-per-meter'])&&finite(a['data-physical-mm-per-meter'])&&close(Number(a['data-scale-svg-units-per-meter']),k,.500001e-6)&&close(Number(a['data-physical-mm-per-meter']),1000/den,.500001e-6),'scale metadata');
 req(ns.every(n=>supported.has(n.name)&&Object.keys(n.attributes).every(k=>!forbiddenAttrs.has(k))),'unknown SVG node or unsupported attributes');
 req(!ns.some(n=>(n.attributes['data-role']??'').includes('opening-gap')&&/(storefront|service)/.test(n.attributes['data-role']??'')||n.attributes['data-role']==='storefront-shell-outline'||n.attributes['data-role']==='footprint-fail-closed-diagnostic'),'segmented/gap shell');
 const resolved=resolveProjectFootprintRegions2D(doc.project,levelId);
 req(resolved.ok&&resolved.source==='v4'&&resolved.regions.length===1&&resolved.regions[0]!.holes.length===0,'authoritative simple ring');
 const sourcePoints=resolved.regions[0]!.outer;
 req(simple(sourcePoints),'source geometry invalid');
 const target=one(ns.filter(n=>n.attributes['data-role']==='footprint-shell-outline'),'shell path');
 req(root.children.includes(target)&&target.name==='path'&&target.children.length===0,'top-level shell');
 const d=target.attributes.d;req(d!==undefined&&eq(target.attributes,{'data-role':'footprint-shell-outline',d,fill:'none','fill-rule':'evenodd',stroke:'#2d3936','stroke-width':'3','stroke-linejoin':'round'}),'shell literal');
 const floor=one(ns.filter(n=>n.attributes['data-role']==='footprint-floor'),'floor');
 req(root.children.includes(floor)&&floor.name==='path'&&floor.children.length===0&&eq(floor.attributes,{'data-role':'footprint-floor',d,fill:'#f6f3ea','fill-rule':'evenodd',stroke:'none'}),'floor path identity');
 const defs=one(root.children.filter(n=>n.name==='defs'),'defs');
 const clip=one(ns.filter(n=>n.attributes.id==='plan-shell-clip'),'shell clip');
 req(defs.children.includes(clip)&&clip.name==='clipPath'&&eq(clip.attributes,{id:'plan-shell-clip'})&&clip.children.length===1&&clip.children[0]!.name==='path'&&clip.children[0]!.children.length===0&&eq(clip.children[0]!.attributes,{d,'fill-rule':'evenodd','clip-rule':'evenodd'}),'clip path identity');
 const words=d.split(' ');req(words.length===sourcePoints.length*3+1&&words.at(-1)==='Z','M/L/Z path dialect');
 const points:Point[]=[];
 for(let i=0;i<sourcePoints.length;i++){
  req(words[i*3]===(i===0?'M':'L')&&finite(words[i*3+1])&&finite(words[i*3+2]),'finite ordered path');
  points.push({x:Number(words[i*3+1]),y:Number(words[i*3+2])});
 }
 const offset={x:points[0]!.x-sourcePoints[0]!.x*k,y:points[0]!.y-sourcePoints[0]!.y*k};
 req(simple(points)&&points.every((p,i)=>close(p.x,offset.x+sourcePoints[i]!.x*k)&&close(p.y,offset.y+sourcePoints[i]!.y*k)),'source vertex correspondence');
 const paper=points.map(p=>({x:p.x*MM,y:p.y*MM}));
 req(paper.every(p=>p.x>=RADIUS&&p.y>=RADIUS&&p.x<=420-RADIUS&&p.y<=297-RADIUS),'safe in-page stroke');
 const index=root.children.indexOf(target);
 req(root.children.indexOf(defs)<index&&root.children.indexOf(floor)<index,'source paint order');
 const late=root.children.slice(index+1);
 const rasterRoot=clone({...root,children:root.children.filter(n=>n!==target)});
 const lateRoot=clone({...root,children:[defs,...late]});
 return {root,rasterRoot,lateRoot,points:paper,sourcePoints:sourcePoints.map(p=>({...p})),denominator:den,drawingIdentity:a['data-drawing-identity']!,revision:doc.updatedAt,mode};
}
export function observeShell1(doc:FloorplanDocument,levelId:string,mode:Shell1Plan['mode']){
 const sourceSvg=buildPlanSvg(doc,{levelId,drawingScaleMode:'jis',respectLayerVisibility:mode==='annotation-off-reference'});
 return {sourceSvg,plan:inspectExactShell1Root(doc,levelId,parseSvg(sourceSvg),mode)};
}
function distance(p:Point,a:Point,b:Point){const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy)));return {sq:(p.x-a.x-t*dx)**2+(p.y-a.y-t*dy)**2,t}}
export function makeShell1Mask(points:readonly Point[]){const out=new Uint8Array(W*H);
 for(let j=0;j<points.length;j++){
  const a=points[j]!,b=points[(j+1)%points.length]!;
  const x0=Math.max(0,Math.floor((Math.min(a.x,b.x)-RADIUS)*PPM)),x1=Math.min(W-1,Math.ceil((Math.max(a.x,b.x)+RADIUS)*PPM));
  const y0=Math.max(0,Math.floor((Math.min(a.y,b.y)-RADIUS)*PPM)),y1=Math.min(H-1,Math.ceil((Math.max(a.y,b.y)+RADIUS)*PPM));
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)if(distance({x:(x+.5)/PPM,y:(y+.5)/PPM},a,b).sq<=RADIUS**2)out[y*W+x]=1;
 }
 return out;
}
export function verifyShell1Planes(points:readonly Point[],control:Uint8ClampedArray,candidate:Uint8ClampedArray,late:Uint8ClampedArray){
 req(control.length===W*H*4&&candidate.length===control.length&&late.length===control.length,'plane dimensions');
 const mask=makeShell1Mask(points),changedPerEdge=new Array<number>(points.length).fill(0);
 let changed=0,lateHit=0;
 for(let i=0;i<mask.length;i++){
  const p=i*4;
  req(control[p+3]===255&&candidate[p+3]===255,'opaque plane');
  if(mask[i]&&late[p+3]!==0)lateHit++;
  if(control[p]===candidate[p]&&control[p+1]===candidate[p+1]&&control[p+2]===candidate[p+2])continue;
  req(mask[i]===1,'non-target pixel changed');changed++;
  const center={x:(i%W+.5)/PPM,y:(Math.floor(i/W)+.5)/PPM};
  for(let j=0;j<points.length;j++){const a=points[j]!,b=points[(j+1)%points.length]!,v=distance(center,a,b);if(v.t>=.1&&v.t<=.9&&v.sq<=RADIUS**2)changedPerEdge[j]++}
 }
 req(lateHit===0,'late painter alpha intersects exact mask: '+lateHit);
 req(changedPerEdge.every(n=>n>0),'invisible source edge');
 return {mask,changed,changedPerEdge,lateHit};
}
function capture(root:SvgNode,transparent=false){
 const c=new OffscreenCanvas(W,H),ctx=c.getContext('2d',{alpha:transparent,willReadFrequently:true});
 req(ctx!==null,'OffscreenCanvas 2D unavailable');
 renderSvgToContext(ctx,root,{width:W,height:H,...(transparent?{}:{background:'#fcfbf7'}),createCanvas:(w,h)=>new OffscreenCanvas(w,h)});
 const rgba=ctx.getImageData(0,0,W,H).data;c.width=1;c.height=1;return rgba;
}
async function hash(v:Uint8Array|Uint8ClampedArray){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',v as BufferSource)),b=>b.toString(16).padStart(2,'0')).join('')}
const utf8=(s:string)=>new TextEncoder().encode(s);
function rgb(v:Uint8ClampedArray){const out=new Uint8Array(W*H*3);for(let i=0,j=0;i<v.length;i+=4,j+=3){out[j]=v[i]!;out[j+1]=v[i+1]!;out[j+2]=v[i+2]!}return out}
async function deflate(v:Uint8Array){return new Uint8Array(await new Response(new Blob([v as BlobPart]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer())}
function initImageProcessor(){
 const api=jsPDF.API as unknown as {processSHELLRGB?: (d:Uint8Array,i:number,a:string)=>unknown;__addimage__:{arrayBufferToBinaryString(v:Uint8Array):string}};
 // Separate format name, no mutation of existing FLATERGB processor.
 api.processSHELLRGB??=(d,index,alias)=>{const v=new DataView(d.buffer,d.byteOffset,d.byteLength);return {alias,index,data:api.__addimage__.arrayBufferToBinaryString(d.subarray(13)),filter:'FlateDecode',width:v.getUint32(5),height:v.getUint32(9),bitsPerComponent:8,colorSpace:'DeviceRGB'}};
}
function frame(flate:Uint8Array){const bytes=new Uint8Array(13+flate.length);bytes.set([83,72,69,76,76]);const v=new DataView(bytes.buffer);v.setUint32(5,W);v.setUint32(9,H);bytes.set(flate,13);return bytes}
export async function buildShell1M1ReferencePdf(doc:FloorplanDocument,levelId:string){
 const before=JSON.stringify(doc),{sourceSvg,plan}=observeShell1(doc,levelId,'annotation-off-reference');
 const control=capture(plan.root),candidate=capture(plan.rasterRoot),late=capture(plan.lateRoot,true);
 const audit=verifyShell1Planes(plan.points,control,candidate,late);
 const sourceSha=await hash(utf8(sourceSvg)),docSha=await hash(utf8(before)),controlRgb=rgb(control),candidateRgb=rgb(candidate);
 const [controlFlate,candidateFlate,controlSha,candidateSha,lateSha,maskSha]=await Promise.all([deflate(controlRgb),deflate(candidateRgb),hash(controlRgb),hash(candidateRgb),hash(late),hash(audit.mask)]);
 req(JSON.stringify(doc)===before,'source changed during diagnostic');
 const id=(await hash(utf8(SHELL1_PROFILE+'\0'+before+'\0'+sourceSvg))).slice(0,32).toUpperCase();
 initImageProcessor();
 const pdf=new jsPDF({unit:'mm',format:'a3',orientation:'landscape',compress:true,putOnlyUsedFonts:true,precision:10});
 pdf.setFileId(id);pdf.setCreationDate(new Date(plan.revision));
 pdf.setProperties({title:'SHELL1 source outline reference',subject:SHELL1_PROFILE+'; annotation-off reference; other content raster; not certified; scale 1:'+plan.denominator,keywords:plan.drawingIdentity+'; source SHA256 '+sourceSha,creator:'floorplan'});
 pdf.addImage(frame(candidateFlate),'SHELLRGB',0,0,420,297,'shell1-raster');
 pdf.saveGraphicsState();pdf.setDrawColor(45,57,54);pdf.setLineWidth(WIDTH);pdf.setLineCap('butt');pdf.setLineJoin('round');
 pdf.path([...plan.points.map((p,i)=>({op:i===0?'m':'l',c:[p.x,p.y]})),{op:'h',c:[]}]);pdf.stroke();pdf.restoreGraphicsState();
 return {buffer:pdf.output('arraybuffer'),sourceSvg,controlFlate,candidateFlate,mask:audit.mask,receipt:{profile:SHELL1_PROFILE,mode:plan.mode,id,sourceSha,docSha,controlSha,candidateSha,lateSha,maskSha,points:plan.points,sourcePoints:plan.sourcePoints,denominator:plan.denominator,changed:audit.changed,changedPerEdge:audit.changedPerEdge,lateHit:audit.lateHit}};
}

/** Separate negative/provenance runner for default annotated source only.
 * No native writer. Return actual alpha count and mask so the expected M1
 * painter-order HOLD is inspectable; zero means prediction not confirmed. */
export async function observeShell1DefaultLateAlpha(doc:FloorplanDocument,levelId:string){
 const {plan,sourceSvg}=observeShell1(doc,levelId,'annotated-control');
 const mask=makeShell1Mask(plan.points),late=capture(plan.lateRoot,true);
 let hit=0;for(let i=0;i<mask.length;i++)if(mask[i]&&late[i*4+3]!==0)hit++;
 return {sourceSvg,mask,lateHit:hit,lateSha:await hash(late),painterOrder:hit>0?'HOLD-late-alpha':'HOLD-annotation-off-reference-required'};
}
