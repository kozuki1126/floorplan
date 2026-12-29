import {it,expect,vi} from 'vitest';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,readdirSync,lstatSync,statSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {parseDocument} from '../../src/lib/storage';
import {buildPlanSvg,PLAN_SVG_FONT_FAMILY} from '../../src/lib/planSvg';
import {collectImageHrefs,parseSvg} from '../../src/lib/svgCanvasRenderer';
import {dxfBlob,pdfArtifactLineage} from '../../src/lib/exporters';
import type {PlanExportWorkerRequest,PlanExportWorkerResponse} from '../../src/lib/planSvgWorkerProtocol';
const SHA=(b:Uint8Array|string)=>createHash('sha256').update(b).digest('hex');
const source='08bd8f958902991d05aa199acd2b6a159af6041df92fd82e0a895096a7d5c7b5';
const input='/tmp/mugi-bl039-link-v1.floorplan.json',inputSHA='fbc1456089b1e93a2f6d0e686b2786abb4cb2ca394bd461a0540d9433307845b';
const prior='/tmp/a3-worker-raster-parity-v2-b';
const stack="'Hiragino Sans','Yu Gothic UI',Meiryo,sans-serif",explicit="'Noto Sans CJK JP'";
const regular='/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc',bold='/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc';
function inventory(root:string){const rows:string[]=[];const walk=(d:string)=>{for(const n of readdirSync(join(root,d)).sort()){const p=d+'/'+n,f=join(root,p),st=lstatSync(f);expect(st.isSymbolicLink()).toBe(false);if(st.isDirectory())walk(p);else{expect(st.isFile()).toBe(true);const b=readFileSync(f);rows.push(p+'\0'+b.length+'\0'+SHA(b)+'\n')}}};walk('src');return[rows.length,SHA(rows.sort().join(''))]}
it('private native CPU font selection diagnostic; current source untouched, explicit installed Japanese family only',async()=>{
 const arm=process.env.FLOORPLAN_A3_CJK_ARM,out=process.env.FLOORPLAN_A3_CJK_OUT!,root=resolve(process.cwd());
 expect(['a0','b','a1']).toContain(arm);expect(out).toBe('/tmp/a3-cjk-harness-v1-'+arm);expect(statSync(out).isDirectory()).toBe(true);expect(readdirSync(out)).toEqual([]);
 const pin=(p:string,h:string)=>{const b=readFileSync(p);expect(SHA(b)).toBe(h);return b};
 expect(inventory(root)).toEqual([1317,source]);expect(PLAN_SVG_FONT_FAMILY).toBe(stack);
 const require=createRequire(import.meta.url);expect(process.versions.node).toBe('24.24.0');expect(require('@napi-rs/canvas/package.json').version).toBe('0.1.100');pin(require.resolve('@napi-rs/canvas-linux-x64-gnu'),'059a0873c1114a8a59195f6c4bc76eab9c4e928251003cd501b59bc8aaaf3fa0');
 const C=require('@napi-rs/canvas');pin(regular,'b76b0433203017ca80401b2ee0dd69350349871c4b19d504c34dbdd80541690a');pin(bold,'faa5f3656a78b2e2d450d27fe8382c778bc2b6bb5ea29c986664a6a435056ceb');expect(C.GlobalFonts.has('Noto Sans CJK JP')).toBe(true);
 const predecessor=pin(prior+'/receipt.json','f8803f1371f5971de2a3f22cb01f42b6243c35bca8328332ec488ed4eacd4785');expect(JSON.parse(predecessor.toString()).terminal).toBe('PASS_PRIVATE_NATIVE_CPU_WORKER_SUCCESS_PARITY_ARM_ONLY');
 const beforeSVG=pin(prior+'/ordinary.svg','3c536890bbe0119392a9e2751ff5190966967b6564a0b0cf46e436f7c6f855a1'),beforeDXF=pin(prior+'/ordinary.dxf','05024d215afca13aed7f623bc04595123b247f4381b8815dba505f9bfc233815'),beforePDF=pin(prior+'/ordinary.pdf','94df8a7890d4e0fe64ebf06fd8a4efe60716c8b6431d5536835670f305c69c7c');
 const raw=pin(input,inputSHA),doc=parseDocument(raw.toString());if(!doc)throw Error('native source hold');const before=JSON.stringify(doc),levelId=doc.levels[0]!.id;
 expect(doc.fixtures.length).toBe(30);expect(doc.assets.length).toBe(16);expect(doc.underlays.length).toBe(0);
 const outFile=(n:string,b:Uint8Array|string)=>writeFileSync(join(out,n),b,{flag:'wx'});
 const fontMappings:{requested:string;applied:string}[]=[],paint:Record<string,unknown>[]=[];
 const makeCanvas=(width:number,height:number)=>{
  const canvas=C.createCanvas(width,height),get=canvas.getContext.bind(canvas);let attached=false;
  // Native context remains the original object, not a proxy receiver or fake
  // font metrics. Intercept only the exact declared source family suffix.
  Object.defineProperty(canvas,'getContext',{configurable:true,value:(...args:unknown[])=>{
   const ctx=get(...args);if(attached||!ctx)return ctx;attached=true;
   const d=Object.getOwnPropertyDescriptor(Object.getPrototypeOf(ctx),'font');if(!d?.get||!d?.set)throw Error('native font accessor hold');
   let requested=d.get.call(ctx)as string;
   Object.defineProperty(ctx,'font',{configurable:true,get(){return d.get!.call(ctx)},set(v:string){requested=v;const mapped=arm==='b'&&v.endsWith(stack)?v.slice(0,-stack.length)+explicit:v;d.set!.call(ctx,mapped);const applied=d.get!.call(ctx);expect(applied).toBe(mapped);if(width===3360&&height===2376)fontMappings.push({requested:v,applied});}});
   for(const name of ['fillText','strokeText']as const){const native=ctx[name];Object.defineProperty(ctx,name,{configurable:true,value:(text:string,x:number,y:number,...rest:unknown[])=>{
    if(width===3360&&height===2376){
     expect(rest).toEqual([]);expect(ctx.textAlign).toBe('left');
     const m=ctx.measureText(text),t=ctx.getTransform(),font=ctx.font;
     const vals=[m.width,m.actualBoundingBoxLeft,m.actualBoundingBoxRight,m.actualBoundingBoxAscent,m.actualBoundingBoxDescent,m.fontBoundingBoxAscent,m.fontBoundingBoxDescent,t.a,t.b,t.c,t.d,t.e,t.f,x,y,ctx.lineWidth];
     expect(vals.every(Number.isFinite)).toBe(true);
     paint.push({kind:name,text,x,y,requestedFont:requested,appliedFont:font,textAlign:ctx.textAlign,textBaseline:ctx.textBaseline,matrix:[t.a,t.b,t.c,t.d,t.e,t.f],width:m.width,actual:[m.actualBoundingBoxLeft,m.actualBoundingBoxRight,m.actualBoundingBoxAscent,m.actualBoundingBoxDescent],fontBounds:[m.fontBoundingBoxAscent,m.fontBoundingBoxDescent],lineWidth:ctx.lineWidth});
    }
    return Reflect.apply(native,ctx,[text,x,y,...rest]);
   }});}
   return ctx;
  }});return canvas;
 };
 // Real glyph witness in the same process/font adapter, not only measureText.
 const probes=[];
 for(const [id,text,expectedA,expectedB]of [['jp-title','麦ノ庭',0,853],['ascii','BAKERY',1176,928],['jp-opening','建具位置参照図',0,2541]]as const){
  const c=makeCanvas(320,60),ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,320,60);ctx.font='bold 24px '+stack;ctx.fillStyle='#000';ctx.fillText(text,8,35);
  const a=ctx.getImageData(0,0,320,60).data;let ink=0;for(let i=0;i<a.length;i+=4)if(a[i]<240||a[i+1]<240||a[i+2]<240)ink++;
  expect(ink).toBe(arm==='b'?expectedB:expectedA);probes.push({id,text,ink,width:ctx.measureText(text).width,appliedFont:ctx.font,rgbaSHA:SHA(a)});
 }
 let decodeCount=0;
 const scope:{onmessage:((e:{data:PlanExportWorkerRequest})=>Promise<void>)|null;postMessage:ReturnType<typeof vi.fn>}={onmessage:null,postMessage:vi.fn()};
 vi.stubGlobal('self',scope);vi.stubGlobal('Path2D',C.Path2D);vi.stubGlobal('DOMMatrix',C.DOMMatrix);vi.stubGlobal('OffscreenCanvas',class{constructor(w:number,h:number){return makeCanvas(w,h)}});
 vi.stubGlobal('createImageBitmap',async()=>{decodeCount++;throw Error('ordinary no image decode allowed')});
 try{
  await import('../../src/lib/planSvg.worker');
  const options={levelId,drawingScaleMode:'jis' as const,respectLayerVisibility:false};
  const svg=buildPlanSvg(doc,options);expect(Buffer.from(svg).equals(beforeSVG)).toBe(true);expect(collectImageHrefs(parseSvg(svg))).toEqual([]);
  await scope.onmessage!({data:{id:1,kind:'svg',document:doc,options}});expect(scope.postMessage).toHaveBeenCalledTimes(1);expect(scope.postMessage.mock.calls[0][0]).toMatchObject({id:1,kind:'svg',ok:true,svg});
  const dxf=new Uint8Array(await dxfBlob(doc,{levelId}).arrayBuffer());expect(Buffer.from(dxf).equals(beforeDXF)).toBe(true);
  const info=pdfArtifactLineage(doc,'a3-jis-plan',levelId),metadata={fileId:info.fileId,title:info.title,subject:info.subject,keywords:info.keywords,creator:'floorplan v3.0'};
  scope.postMessage.mockClear();
  await scope.onmessage!({data:{id:2,kind:'a3-pdf',document:doc,options,creationDate:"D:20261229000000+00'00'",metadata}});
  expect(scope.postMessage).toHaveBeenCalledTimes(1);const [result,transfer]=scope.postMessage.mock.calls[0]as [PlanExportWorkerResponse,ArrayBuffer[]];
  if(!result.ok||result.kind!=='a3-pdf')throw Error('worker PDF HOLD');
  expect(transfer).toEqual([result.buffer]);const pdf=new Uint8Array(result.buffer);expect(Buffer.from(pdf.subarray(0,5)).toString()).toBe('%PDF-');
  expect(Buffer.from(pdf).equals(beforePDF)).toBe(arm!=='b');expect(decodeCount).toBe(0);
  expect(paint.length).toBeGreaterThan(0);expect(fontMappings.some(x=>x.requested.endsWith(stack))).toBe(true);
  expect(fontMappings.every(x=>x.applied===(arm==='b'&&x.requested.endsWith(stack)?x.requested.slice(0,-stack.length)+explicit:x.requested))).toBe(true);
  expect(JSON.stringify(doc)).toBe(before);expect(pin(input,inputSHA).equals(raw)).toBe(true);expect(inventory(root)).toEqual([1317,source]);
  outFile('source-original.json',raw);outFile('ordinary-source.svg',svg);outFile('ordinary-source.dxf',dxf);outFile('private-skia-cjk-reference.pdf',pdf);
  outFile('font-paint-trace.json',JSON.stringify({probes,fontMappings,paint},null,2)+'\n');
  outFile('receipt.json',JSON.stringify({terminal:'PRIVATE_SKIA_FONT_SELECTION_ARM_PASS_ONLY',arm,source:[1317,source],nativeSHA:inputSHA,priorPDFSHA:SHA(beforePDF),ordinarySVGExact:true,ordinaryDXFExact:true,pdfSHA:SHA(pdf),pdfBytes:pdf.byteLength,originalPDFExact:Buffer.from(pdf).equals(beforePDF),realJPProbeInk:probes.filter(x=>x.id!=='ascii').map(x=>x.ink),explicitNotoOnly:arm==='b',fontMappingCount:fontMappings.length,actualPaintCount:paint.length,sourceUnchanged:true,actualBrowser:false,normalProductOutputClaim:false,professionalQuality:false,jisCertification:false},null,2)+'\n');
 }finally{vi.unstubAllGlobals()}
},120000);
