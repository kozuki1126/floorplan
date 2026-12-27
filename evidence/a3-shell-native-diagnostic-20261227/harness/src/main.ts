/** SHELL1 standalone source-linked actual harness. No app or deployment. */
import type {FloorplanDocument} from '../../shell1-diagnostic-private-f239db7/src/types';
import {createDefaultProject} from '../../shell1-diagnostic-private-f239db7/src/data/templates';
import {makeDocument} from '../../shell1-diagnostic-private-f239db7/src/lib/storage';
import {buildPlanSvg} from '../../shell1-diagnostic-private-f239db7/src/lib/planSvg';
import {buildA3DrawingPdfBuffer} from '../../shell1-diagnostic-private-f239db7/src/lib/planPdfWorker';
import {renderSvgToContext,type SvgNode} from '../../shell1-diagnostic-private-f239db7/src/lib/svgCanvasRenderer';
import {buildShell1M1ReferencePdf,observeShell1,observeShell1DefaultLateAlpha} from '../../shell1-diagnostic-private-f239db7/src/lib/shell1NativeDiagnostic';
import raw50 from '../../shell1-diagnostic-private-f239db7/src/lib/openingMarkDiagnosticFixtures/dwp-50.json?raw';
import raw100 from '../../shell1-diagnostic-private-f239db7/src/lib/openingMarkDiagnosticFixtures/dwp-100.json?raw';
import rawE01 from '../../shell1-diagnostic-private-f239db7/src/lib/openingMarkDiagnosticFixtures/e01.json?raw';
const raws={'dwp-50':raw50,'dwp-100':raw100,e01:rawE01} as const;
const pins={'dwp-50':'487106896679dd65cb8fd780713a99d7e8a4bc54aafc5492cdb6b24ca20bd44f','dwp-100':'c8b04a6edcba7b68a292088a7c56c568abbcc9bd5ffc55f8e9804926c9c0a6e2',e01:'c4d17b68f98119f04a4dc83938c0f4af933838680a08829dd023b6df71cccbc8'};
const req=(v:unknown,m:string)=>{if(!v)throw Error(m)};
const bytes=(s:string)=>new TextEncoder().encode(s);
const sha=async(v:Uint8Array|Uint8ClampedArray|ArrayBuffer)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',v as BufferSource)),b=>b.toString(16).padStart(2,'0')).join('');
const b64=(raw:ArrayBuffer|Uint8Array)=>{let s='';const b=raw instanceof Uint8Array?raw:new Uint8Array(raw);for(let i=0;i<b.length;i+=16384)s+=String.fromCharCode(...b.subarray(i,i+16384));return btoa(s)};
const deflate=async(v:Uint8Array|Uint8ClampedArray)=>new Uint8Array(await new Response(new Blob([v as BlobPart]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());
async function original(name:keyof typeof raws){const raw=raws[name];req(await sha(bytes(raw))===pins[name],'original fixture pin');return JSON.parse(raw) as FloorplanDocument}
async function reference(name:string){
 if(name==='oblique'){const d=makeDocument({...createDefaultProject('retail'),id:'shell1-oblique-n',name:'SHELL1 斜交外形参考',frontage:10,depth:14,footprint:undefined,shellPolygon:[{x:1,y:1},{x:7,y:1},{x:9,y:6},{x:6,y:12},{x:1,y:9}]},[],[],[]);
  return {...d,updatedAt:'2026-12-26T09:30:00.000Z',viewSettings:{...d.viewSettings,layers:{...d.viewSettings.layers,annotations:false}}};
 }
 req(name==='dwp-50'||name==='dwp-100','unknown positive');const d=await original(name as keyof typeof raws);
 return {...d,project:{...d.project,id:'shell1-'+name+'-n',name:'SHELL1 annotation-off reference '+name},viewSettings:{...d.viewSettings,layers:{...d.viewSettings.layers,annotations:false}}};
}
function captureLate(root:SvgNode){const c=new OffscreenCanvas(3360,2376),ctx=c.getContext('2d',{alpha:true,willReadFrequently:true});if(!ctx)throw Error('late plane missing');renderSvgToContext(ctx,root,{width:3360,height:2376,createCanvas:(w,h)=>new OffscreenCanvas(w,h)});const x=ctx.getImageData(0,0,3360,2376).data;c.width=1;c.height=1;return x}
async function positive(name:string){
 const d=await reference(name),serialized=JSON.stringify(d),level=d.levels[0]!.id;
 const candidate=await buildShell1M1ReferencePdf(d,level);const {plan,sourceSvg}=observeShell1(d,level,'annotation-off-reference');
 req(sourceSvg===candidate.sourceSvg&&JSON.stringify(d)===serialized&&await sha(bytes(serialized))===candidate.receipt.docSha,'exact repeated source');
 const late=captureLate(plan.lateRoot);req(await sha(late)===candidate.receipt.lateSha,'independent late capture hash');
 const control=buildA3DrawingPdfBuffer({width:3360,height:2376,flateRgb:candidate.controlFlate},"D:20261226093000+00'00'",{fileId:(await sha(bytes('SHELL1-M1-RASTER-CONTROL\0'+serialized))).slice(0,32).toUpperCase(),title:'SHELL1 isolated raster source control',subject:'annotation-off reference; not ordinary public UI',keywords:plan.drawingIdentity,creator:'floorplan'});
 const evidence={case:name,scope:'SHELL1 independent M1 annotation-off reference; not normal/AOP3/public app',...candidate.receipt,sourceSame:true,repeatLateExact:true,controlPdfSha:await sha(control),candidatePdfSha:await sha(candidate.buffer)};
 const artifacts:Record<string,string>={'source.json':b64(bytes(serialized)),'source.svg':b64(bytes(sourceSvg)),'control.pdf':b64(control),'candidate.pdf':b64(candidate.buffer),'control.rgb.zlib':b64(candidate.controlFlate),'candidate.rgb.zlib':b64(candidate.candidateFlate),'mask.zlib':b64(await deflate(candidate.mask)),'late.rgba.zlib':b64(await deflate(late as unknown as Uint8Array))};
 if(name!=='oblique')artifacts['original-source.json']=b64(bytes(raws[name as keyof typeof raws]));return {evidence,artifacts};
}
async function negative(name:'dwp-50'|'dwp-100'|'e01'){
 const d=await original(name),serialized=JSON.stringify(d),level=d.levels[0]!.id;
 if(name==='e01'){try{observeShell1(d,level,'annotated-control')}catch(e){req(/segmented|unique shell/.test(String(e)),'wrong E01 rejection '+e);return {evidence:{case:name,scope:'actual generated source rejects segmented shell; no PDF',outcome:'EXPECTED_HOLD',reason:String(e)},artifacts:{'original-source.json':b64(bytes(raws[name])),'source.json':b64(bytes(serialized)),'source.svg':b64(bytes(buildPlanSvg(d,{levelId:level,drawingScaleMode:'jis'})))}}}throw Error('E01 erroneously admitted')}
 const value=await observeShell1DefaultLateAlpha(d,level),repeat=observeShell1(d,level,'annotated-control'),late=captureLate(repeat.plan.lateRoot);
 req(value.sourceSvg===repeat.sourceSvg&&await sha(late)===value.lateSha&&JSON.stringify(d)===serialized,'exact annotated negative capture');
 req(value.lateHit>0&&value.painterOrder==='HOLD-late-alpha','default facade late-alpha prediction not confirmed; stop without PDF');
 return {evidence:{case:name,scope:'actual default annotated source alpha overlap; no candidate PDF',outcome:'EXPECTED_HOLD',lateHit:value.lateHit,lateSha:value.lateSha,sourceSha:await sha(bytes(value.sourceSvg)),maskSha:await sha(value.mask),docSha:await sha(bytes(serialized))},artifacts:{'source.json':b64(bytes(serialized)),'source.svg':b64(bytes(value.sourceSvg)),'original-source.json':b64(bytes(raws[name])),'mask.zlib':b64(await deflate(value.mask)),'late.rgba.zlib':b64(await deflate(late as unknown as Uint8Array))}};
}
let busy=false;
Object.defineProperty(window,'shell1Diagnostic',{value:{async prepare(key:string){const negative=key.startsWith('negative-'),name=negative?key.slice(9):key;const d=negative?await original(name as keyof typeof raws):await reference(name);return {sourceJson:JSON.stringify(d),sourceSvg:buildPlanSvg(d,{levelId:d.levels[0]!.id,drawingScaleMode:'jis',respectLayerVisibility:!negative})}},async run(key:string){if(busy)throw Error('exclusive');busy=true;const e=document.querySelector('#status')!;e.textContent='検証中 '+key;try{
 const result=key.startsWith('negative-')?await negative(key.slice(9) as 'dwp-50'|'dwp-100'|'e01'):await positive(key);
 e.textContent=key.startsWith('negative-')?'意図したHOLD・PDFなし '+key:'PDF生成完了・独立監査待ち '+key;return result;
 }catch(err){e.textContent='HOLD '+String(err);throw err}finally{busy=false}}}});
