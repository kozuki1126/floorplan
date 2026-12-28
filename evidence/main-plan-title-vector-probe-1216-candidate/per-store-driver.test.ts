// Opt-in actual isolated Node CJK Canvas adapter; never default discovery.
import {it,expect} from 'vitest';
import {readFileSync,writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {deflateSync} from 'node:zlib';
import {parseDocument} from './storage';
import {pdfArtifactLineage,dxfBlob} from './exporters';
import {buildPlanSvg,PLAN_SVG_SIZE} from './planSvg';
import {parseSvg,renderSvgToContext,collectImageHrefs,type SvgNode} from './svgCanvasRenderer';
import {prepareTenantVectorStreetLabel} from './tenantPlanVectorPreviewStreetV1';
import {splitOverallDimensionsForPdf,type PdfDimensionSplit} from './planPdfVectorDimensions';
import {canEmbedDraftJpPlanFont,canEmbedDraftJpTitlePlanFont,buildA3DrawingPdfBuffer,rgbaToRgb} from './planPdfWorker';
import {prepareTitleInkProbeV1,applyTitleInkProbeV1,TITLE_PROBE_CROP} from './planPdfTitleInkProbeV1';
const require=createRequire(import.meta.url),canvas=require('@napi-rs/canvas');
const sha=(v:Uint8Array|Uint8ClampedArray|string)=>createHash('sha256').update(v).digest('hex');
const EXPECTED={cafe:'e95789f17a4b1c99762decba0dc460683cb89130fa88758569343e4a370fd2b7',atelier:'ab0ebd126b8a934324a744fe73468aad8f6a770be768ec2bca74b33cc91245f0'};
const files=[['cafe','evidence/fictional-store-audit-20261227/cafe.floorplan.json'],['atelier','evidence/fictional-retail-tenant-convenience-20261227/atelier-v2-concept.floorplan.json']] as const;
it.each(files)('actual one-store %s A0/B/A1 title only, Node raster CJK adapter limited evidence',async(key,path)=>{
 const source=process.env.FLOORPLAN_MAIN_PLAN_REPO!,out=process.env.FLOORPLAN_MAIN_PLAN_OUT!;
 const caseStart=process.hrtime.bigint();
 const width=Math.round(PLAN_SVG_SIZE.width*2.4),height=Math.round(PLAN_SVG_SIZE.height*2.4);
 const cjk=(root:SvgNode)=>({...root,attributes:{...root.attributes,'font-family':"'Noto Sans CJK JP',sans-serif"}});
 const render=(root:SvgNode,w:number,h:number,alpha:boolean)=>{
  if(collectImageHrefs(root).length)throw Error('unadmitted raster resource');
  const c=canvas.createCanvas(w,h),ctx=c.getContext('2d',{alpha});
  renderSvgToContext(ctx,cjk(root),{width:w,height:h,...(alpha?{}:{background:'#fcfbf7'}),createCanvas:canvas.createCanvas,createPath:(x?:string)=>new canvas.Path2D(x)});
  return {c,rgba:ctx.getImageData(0,0,w,h).data as Uint8ClampedArray};
 };
 {
  const bytes=readFileSync(source+'/'+path);expect(sha(bytes)).toBe(EXPECTED[key]);const d=parseDocument(bytes.toString('utf8'));if(!d)throw Error(key+' source parser');
  const before=JSON.stringify(d),levelId=d.levels[0]!.id,svg=buildPlanSvg(d,{levelId,drawingScaleMode:'jis'}),parsed=parseSvg(svg);
  const write=(ext:string,b:string|Uint8Array)=>writeFileSync(out+'/'+key+ext,b,{flag:'wx'});
  write('.source.json',bytes);write('.svg',svg);write('.dxf',new Uint8Array(await dxfBlob(d,{levelId}).arrayBuffer()));
  const preview=svg.replace('>初期検討用図面（施工・申請用途不可）</text>', '>寸法線ベクター試作（正本・施工・申請不可）</text>');
  const prepared=prepareTenantVectorStreetLabel(parseSvg(preview),d,levelId);
  expect(prepared.state).toBe(key==='atelier'?'tenant-corridor-entry':'standalone');
  const nativeFont=canEmbedDraftJpTitlePlanFont(),base=splitOverallDimensionsForPdf(prepared.root,canEmbedDraftJpPlanFont(),nativeFont,prepared.state==='tenant-corridor-entry');
  if(!base)throw Error(key+' baseline split');
  const probe=prepareTitleInkProbeV1(base,nativeFont);if(!probe){write('.probe-hold.json',JSON.stringify({terminal:'HOLD_PREPARE',key,nativeFont},null,2));throw Error(key+' probe preparation HOLD');}
  const c=TITLE_PROBE_CROP,pr=render(probe.probeRoot,c.pixelWidth,c.pixelHeight,true),b=probe.band;
  let inside=0,outside=0;
  for(let y=0;y<c.pixelHeight;y++)for(let x=0;x<c.pixelWidth;x++){if(pr.rgba[(y*c.pixelWidth+x)*4+3]===0)continue;if(x>=b.x&&x<b.x+b.width&&y>=b.y&&y<b.y+b.height)inside++;else outside++;}
  write('.probe.png',pr.c.toBuffer('image/png'));write('.probe-proof.json',JSON.stringify({scope:'actual Node CJK crop; not browser',terminal:inside===0&&outside>0?'CLEAR':'HOLD',crop:c,band:b,inside,outside,rgbaSha:sha(pr.rgba)},null,2));
  const candidate=applyTitleInkProbeV1(probe,pr.rgba);
  expect(inside).toBe(0);expect(outside).toBeGreaterThan(0);expect(candidate).not.toBe(base);expect(candidate.vectorLines).toEqual(base.vectorLines);expect(candidate.vectorRects).toEqual(base.vectorRects);
  const dt=new Date(d.updatedAt),creationDate="D:"+dt.toISOString().replace(/[-:T]/g,'').slice(0,14)+"+00'00'";
  function make(root:SvgNode,profile:'a3-jis-plan'|'a3-vector-dimensions-preview',split?:PdfDimensionSplit){
   const r=render(root,width,height,false),info=pdfArtifactLineage(d,profile,levelId);
   return new Uint8Array(buildA3DrawingPdfBuffer({width,height,flateRgb:deflateSync(rgbaToRgb(r.rgba))},creationDate,{fileId:info.fileId,title:info.title,subject:info.subject,keywords:info.keywords,creator:'floorplan v3.0'},split?.vectorLines??[],split?.vectorLabels??[],split?.vectorRects??[]));
  }
  const ordinary=make(parsed,'a3-jis-plan'),A0=make(base.rasterRoot,'a3-vector-dimensions-preview',base);
  const bStart=process.hrtime.bigint();
  const B=make(candidate.rasterRoot,'a3-vector-dimensions-preview',candidate);
  const bEnd=process.hrtime.bigint();
  const A1=make(base.rasterRoot,'a3-vector-dimensions-preview',base);
  for(const [name,raw] of [['ordinary',ordinary],['A0',A0],['B',B],['A1',A1]] as const)write('.'+name+'.pdf',raw);
  expect(sha(A0)).toBe(sha(A1));expect(sha(B)).not.toBe(sha(A0));expect(JSON.stringify(d)).toBe(before);expect(sha(readFileSync(source+'/'+path))).toBe(sha(bytes));
  write('.receipt.json',JSON.stringify({scope:'actual Node Skia/CJK source raster + existing canonical PDF assembly; not browser or formal JIS',sourceSHA:sha(bytes),sourceUnchanged:true,scale:parsed.attributes['data-scale-denominator'],svgSHA:sha(svg),A0sha:sha(A0),Bsha:sha(B),A1sha:sha(A1),ordinarySha:sha(ordinary),baseLabels:base.vectorLabels,candidateLabels:candidate.vectorLabels,vectorLines:base.vectorLines,vectorRects:base.vectorRects,geometry:{frontage:d.project.frontage,depth:d.project.depth,fixtureCount:d.fixtures.length,levelId}},null,2));
  write('.timing-diagnostic.json',JSON.stringify({scope:'one-store Node diagnostic; B assembly and raster only, excludes probe and prior controls; not production latency',BmakeMilliseconds:Number(bEnd-bStart)/1e6,caseMilliseconds:Number(process.hrtime.bigint()-caseStart)/1e6},null,2));
 }
});
