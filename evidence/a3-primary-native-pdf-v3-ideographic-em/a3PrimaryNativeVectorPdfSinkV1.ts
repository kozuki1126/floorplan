import {jsPDF} from 'jspdf';
import {compileA3PrimaryNativeVectorGrammarV1,type A3PrimaryDrawOpV1,A3_PRIMARY_VECTOR_SCALE_V1} from './a3PrimaryNativeVectorGrammarV1';
import {A3_VECTOR_FONT_CODEPOINTS_V1} from './a3ContinuationVectorReferenceV1';
import {A3_NATIVE_VECTOR_FONT_SPEC_V1 as FONT_SPEC} from './a3NativeVectorFontSpecV1';
import {openPrimarySimpleTrueTypeV1,primaryGlyphContourPathV1,type GlyphPathV1} from './a3PrimaryTrueTypeOutlineV1';

/** Dormant PDF candidate only. A complete primary drawing is NOT approved
 * until exact tape plus independent PDF native/operator, scale, extraction
 * and rendered visual gates pass. No ordinary PDF/raster fallback. */
export const A3_PRIMARY_NATIVE_PDF_SINK_V1='a3-primary-native-vector-pdf-trial-v1';
const mm=(x:number)=>x*A3_PRIMARY_VECTOR_SCALE_V1.mmPerSvg;
const PT=72/25.4,K=4*(Math.sqrt(2)-1)/3,MAX_CURVE_RADIAL_FRACTION=.000273;
type M=A3PrimaryDrawOpV1['matrix'];
type Point=readonly[number,number];
const p=(m:M,x:number,y:number):Point=>[m[0]*x+m[2]*y+m[4],m[1]*x+m[3]*y+m[5]];
const identity:M=[1,0,0,1,0,0];
const FAIL=(issue:string,reason?:string)=>({ok:false as const,issue,reason,nativePdfProduced:false as const,primaryReferenceApproved:false as const,jisCertification:false as const,physicalAdmission:false as const,publicExport:false as const});
const sha=async(b:Uint8Array)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new Uint8Array(b).buffer)),x=>x.toString(16).padStart(2,'0')).join('');
const family=(bold:boolean)=>bold?'FloorplanPrimaryA3JP-Bold':'FloorplanPrimaryA3JP-Regular';
type Font=ReturnType<typeof openPrimarySimpleTrueTypeV1>;
export function primaryIdeographicCentralFractionV1(font:Pick<Font,'unitsPerEm'|'typoAscender'|'typoDescender'>):number{
 if(font.unitsPerEm!==1000||font.typoAscender!==880||font.typoDescender!==-120||font.typoAscender-font.typoDescender!==font.unitsPerEm)throw Error('ideographic-em-metrics-hold');
 return (font.typoAscender+font.typoDescender)/(2*font.unitsPerEm);
}

async function loadFontPack(raw:ArrayBuffer){
 if(raw.byteLength!==FONT_SPEC.bytes||await sha(new Uint8Array(raw))!==FONT_SPEC.sha256)return null;
 const p=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(raw))as Record<string,unknown>;
 if(p.schemaVersion!==1||p.profile!=='floorplan-a3-native-vector-bounded-332-v1'||p.license!=='SIL OFL-1.1'||typeof p.licenseText!=='string'||typeof p.regularBase64!=='string'||typeof p.boldBase64!=='string'||JSON.stringify(p.codepoints)!==JSON.stringify(A3_VECTOR_FONT_CODEPOINTS_V1))return null;
 return {regular:{source:p.regularBase64,parsed:openPrimarySimpleTrueTypeV1(p.regularBase64)},bold:{source:p.boldBase64,parsed:openPrimarySimpleTrueTypeV1(p.boldBase64)},licenseText:p.licenseText};
}
type Text=A3PrimaryDrawOpV1&{kind:'text'};
type Path=GlyphPathV1[];
const cmd=(op:GlyphPathV1['op'],...c:number[]):GlyphPathV1=>({op,c});
const move=(x:number,y:number)=>cmd('m',x,y),line=(x:number,y:number)=>cmd('l',x,y),curve=(...v:number[])=>cmd('c',...v),close=()=>cmd('h');
function mapPath(path:readonly GlyphPathV1[],matrix:M):Path{return path.map(o=>{const q:number[]=[];for(let i=0;i<o.c.length;i+=2){const t=p(matrix,o.c[i]!,o.c[i+1]!);q.push(mm(t[0]),mm(t[1]));}return {op:o.op,c:q};});}
export function primaryPdfRoundRectPathV1(x:number,y:number,w:number,h:number,rawRx:number):{path:Path;curveErrorBoundMm:number}{
 if(![x,y,w,h,rawRx].every(Number.isFinite)||w<=0||h<=0||rawRx<0)throw Error('rect-geometry-hold');
 const rx=Math.min(rawRx,w/2),ry=Math.min(rawRx,h/2),u=x+w,v=y+h;
 if(!rx||!ry)return {path:[move(x,y),line(u,y),line(u,v),line(x,v),close()],curveErrorBoundMm:0};
 return {path:[move(x+rx,y),line(u-rx,y),curve(u-rx+K*rx,y,u,y+ry-K*ry,u,y+ry),line(u,v-ry),curve(u,v-ry+K*ry,u-rx+K*rx,v,u-rx,v),line(x+rx,v),curve(x+rx-K*rx,v,x,v-ry+K*ry,x,v-ry),line(x,y+ry),curve(x,y+ry-K*ry,x+rx-K*rx,y,x+rx,y),close()],curveErrorBoundMm:mm(Math.max(rx,ry))*MAX_CURVE_RADIAL_FRACTION};
}
export function primaryPdfEllipsePathV1(cx:number,cy:number,rx:number,ry:number):{path:Path;curveErrorBoundMm:number}{
 if(![cx,cy,rx,ry].every(Number.isFinite)||rx<=0||ry<=0)throw Error('ellipse-geometry-hold');
 return {path:[move(cx+rx,cy),curve(cx+rx,cy+K*ry,cx+K*rx,cy+ry,cx,cy+ry),curve(cx-K*rx,cy+ry,cx-rx,cy+K*ry,cx-rx,cy),curve(cx-rx,cy-K*ry,cx-K*rx,cy-ry,cx,cy-ry),curve(cx+K*rx,cy-ry,cx+rx,cy-K*ry,cx+rx,cy),close()],curveErrorBoundMm:mm(Math.max(rx,ry))*MAX_CURVE_RADIAL_FRACTION};
}
const sourceLinear=(a:readonly({op:'M'|'L';point:Point}|{op:'Z'})[]):Path=>a.map(o=>o.op==='Z'?close():o.op==='M'?move(...o.point):line(...o.point));
function pathFor(o:Exclude<A3PrimaryDrawOpV1,Text>){
 if(o.kind==='rect')return primaryPdfRoundRectPathV1(o.x,o.y,o.width,o.height,o.rx);
 if(o.kind==='ellipse')return primaryPdfEllipsePathV1(...o.center,o.rx,o.ry);
 if(o.kind==='line')return {path:[move(...o.from),line(...o.to)],curveErrorBoundMm:0};
 if(o.kind==='polygon')return {path:[move(...o.points[0]!),...o.points.slice(1).map(q=>line(...q)),close()],curveErrorBoundMm:0};
 if(o.kind==='path')return {path:sourceLinear(o.commands),curveErrorBoundMm:0};
 throw Error('path-kind-hold');
}
function runs(o:Text){
 const explicit=o.spans.some(s=>s.x!==undefined||s.y!==undefined);
 if(explicit){if(o.spans.some(s=>s.x===undefined||s.y===undefined))throw Error('mixed-text-address-hold');return o.spans.map(s=>({text:s.text,x:s.x!,y:s.y!}));}
 return [{text:o.spans.map(s=>s.text).join(''),x:o.x,y:o.y}];
}
function glyphRuns(o:Text,font:Font,r:ReturnType<typeof runs>[number]){
 let width=0;const parts=[];for(const c of r.text){const cp=c.codePointAt(0)!,id=font.byCodepoint(cp),outline=font.outline(id);parts.push({cp,id,outline,offset:width});width+=outline.advance;}
 const f=o.style.fontSize/font.unitsPerEm,advance=width*f,left=r.x-(o.style.anchor==='middle'?advance/2:o.style.anchor==='end'?advance:0);
 // CSS central is the ideographic em-box midpoint, not the midpoint of
 // hhea line metrics. This pinned Noto font's OS/2 typo metrics preserve the
 // one-em box (880,-120), corroborated by original OpenType BASE ideo=-120.
 const baseline=r.y+(o.style.baseline==='central'?primaryIdeographicCentralFractionV1(font)*o.style.fontSize:0);
 return {parts,left,baseline,advance,f};
}
function glyphHaloPath(g:ReturnType<typeof glyphRuns>):Path{
 const path:Path=[];
 for(const part of g.parts)for(const contour of part.outline.contours)for(const op of primaryGlyphContourPathV1(contour)){
  const xy=[];for(let i=0;i<op.c.length;i+=2)xy.push(g.left+(part.offset+op.c[i]!)*g.f,g.baseline-op.c[i+1]!*g.f);
  path.push({op:op.op,c:xy});
 }return path;
}
export async function buildA3PrimaryNativeVectorPdfCandidateV1(svg:string,fontRaw:ArrayBuffer,enabled=false){
 if(enabled!==true)return FAIL('private-disabled');
 try{
  const c=await compileA3PrimaryNativeVectorGrammarV1(svg,true);if(!c.ok)return FAIL(c.issue,c.reason);
  const fonts=await loadFontPack(fontRaw);if(!fonts)return FAIL('font-integrity-hold');
  const pdf=new jsPDF({unit:'mm',format:[420,297],orientation:'landscape',compress:true,precision:12,floatPrecision:12,putOnlyUsedFonts:true});
  // jsPDF 4.2.1 defaults to PDF 1.3 even if alpha ExtGStates are used.
  // The explicit pinned internal version hook is required for PDF 1.4 alpha;
  // a future incompatible library must stop rather than emit malformed PDF.
  const internal=(pdf as unknown as {__private__?:{setPdfVersion?:(s:string)=>void}}).__private__;
  if(jsPDF.version!=='4.2.1'||!internal?.setPdfVersion)return FAIL('pdf-alpha-version-hold');internal.setPdfVersion('1.4');
  if(Math.abs(pdf.internal.pageSize.getWidth()-420)>1e-6||Math.abs(pdf.internal.pageSize.getHeight()-297)>1e-6)return FAIL('pdf-paper-hold');
  for(const bold of [false,true]){
   const f=bold?fonts.bold:fonts.regular,name=family(bold)+'.ttf';pdf.addFileToVFS(name,f.source);pdf.addFont(name,family(bold),'normal');pdf.setFont(family(bold),'normal');
   if(!pdf.getFontList()[family(bold)]?.includes('normal'))return FAIL('pdf-font-embedding-hold');
   const metadata=(pdf.getFont() as unknown as {metadata?:{characterToGlyph?:(cp:number)=>number}}).metadata;if(!metadata?.characterToGlyph)return FAIL('pdf-font-mapping-hold');
   const ids=new Set<number>();for(const cp of c.fontCodepoints){const id=f.parsed.byCodepoint(cp);if(metadata.characterToGlyph(cp)!==id||ids.has(id))return FAIL('pdf-font-mapping-hold');ids.add(id);}
  }
  const clipPath=mapPath(sourceLinear(c.clip.commands),identity),sourceReferences:string[]=[],textAudit:{sourcePath:string;text:string;bold:boolean;leftSvg:number;baselineSvg:number;anchor:string;sourceBaseline:string;advanceSvg:number;glyphIds:number[];halo:boolean;angle:number}[]=[];
  let maxCurveErrorBoundMm=0,nativeGeometryOps=0,nativeTextRuns=0,nativeHaloPaths=0,clipApplications=0;
  const sourceMapSHA256=await sha(new TextEncoder().encode(JSON.stringify(c.ops.map(o=>[o.sourcePath,o.sourceReferences]))));
  pdf.setFileId(c.sourceSvgSHA256.slice(0,32));pdf.setCreationDate("D:20000101000000+00'00'");
  pdf.setProperties({title:'FP-01 primary native vector trial',subject:'A3 1:100; source='+c.sourceDocumentSHA256+'; sourceSVG='+c.sourceSvgSHA256+'; identity='+c.drawingIdentity+'; sourceMap='+sourceMapSHA256+'; reference test only',keywords:'FP-01, A3, 1:100, native vector trial, not for construction or submission',creator:'floorplan'});
  for(const o of c.ops){
   pdf.saveGraphicsState();
   try{
    const s=o.style;pdf.setGState(pdf.GState({opacity:s.fillAlpha,'stroke-opacity':s.strokeAlpha}));
    if(s.stroke)pdf.setDrawColor(...s.stroke);if(s.fill)pdf.setFillColor(...s.fill);
    pdf.setLineWidth(mm(s.strokeWidth));pdf.setLineCap(s.lineCap);pdf.setLineJoin(s.lineJoin);
    // SVG's default miter limit is dimensionless 4; jsPDF's setter scales
    // its argument by the current unit scale, so compensate explicitly.
    pdf.setLineMiterLimit(4/pdf.internal.scaleFactor);pdf.setLineDashPattern(s.dash.map(mm),0);
    if(o.clip){pdf.path(clipPath);pdf.clipEvenOdd();pdf.discardPath();clipApplications++;}
    sourceReferences.push(o.sourcePath);
    if(o.kind!=='text'){
     const g=pathFor(o);maxCurveErrorBoundMm=Math.max(maxCurveErrorBoundMm,g.curveErrorBoundMm);if(g.curveErrorBoundMm>.02)return FAIL('curve-tolerance-hold');
     pdf.path(mapPath(g.path,o.matrix));const fill=!!s.fill&&o.kind!=='line',stroke=!!s.stroke&&s.strokeWidth>0;
     if(fill&&stroke){if(s.fillRule==='evenodd')pdf.fillStrokeEvenOdd();else pdf.fillStroke();}
     else if(fill){if(s.fillRule==='evenodd')pdf.fillEvenOdd();else pdf.fill();}
     else if(stroke)pdf.stroke();else pdf.discardPath();
     nativeGeometryOps++;continue;
    }
    if(!s.fill||s.stroke&&s.paintOrder!=='stroke fill'||s.stroke&&s.dash.length)return FAIL('native-text-paint-hold');
    const f=s.bold?fonts.bold.parsed:fonts.regular.parsed;pdf.setFont(family(s.bold),'normal');pdf.setFontSize(mm(s.fontSize)*PT);pdf.setTextColor(...s.fill);
    const angle=Math.atan2(o.matrix[1],o.matrix[0])*180/Math.PI;if(!Number.isInteger(angle/90))return FAIL('native-text-rotation-hold');
    for(const r of runs(o)){
     const g=glyphRuns(o,f,r),advance=pdf.getTextWidth(r.text)/A3_PRIMARY_VECTOR_SCALE_V1.mmPerSvg;if(Math.abs(advance-g.advance)>1e-6)return FAIL('native-text-advance-hold');
     const origin=p(o.matrix,g.left,g.baseline);
     if(!origin.every(Number.isFinite))return FAIL('native-text-origin-hold');
     if(s.stroke&&s.strokeWidth>0){const halo=glyphHaloPath(g);if(!halo.length)return FAIL('native-halo-empty-hold');pdf.path(mapPath(halo,o.matrix));pdf.stroke();nativeHaloPaths++;}
     // Searchable embedded CID text exactly once. The preceding stroke is a
     // native path outline, not a duplicate Tj. Stroke-first SVG paint order.
     pdf.text(r.text,mm(origin[0]),mm(origin[1]),{align:'left',baseline:'alphabetic',angle,rotationDirection:0,renderingMode:'fill'});
     nativeTextRuns++;textAudit.push({sourcePath:o.sourcePath,text:r.text,bold:s.bold,leftSvg:g.left,baselineSvg:g.baseline,anchor:s.anchor,sourceBaseline:s.baseline,advanceSvg:g.advance,glyphIds:g.parts.map(x=>x.id),halo:!!s.stroke&&s.strokeWidth>0,angle});
    }
   }finally{pdf.restoreGraphicsState();}
  }
  if(nativeGeometryOps!==421||nativeTextRuns!==64||nativeHaloPaths!==8||sourceReferences.length!==484||clipApplications===0)return FAIL('pdf-native-inventory-hold',JSON.stringify({nativeGeometryOps,nativeTextRuns,nativeHaloPaths,sourceReferences:sourceReferences.length,clipApplications}));
  const buffer=pdf.output('arraybuffer');if(!buffer.byteLength||buffer.byteLength>4*1024*1024||new TextDecoder().decode(new Uint8Array(buffer,0,8))!=='%PDF-1.4')return FAIL('pdf-native-budget-header-hold');
  return {ok:true as const,buffer,filename:'FP-01_A3-native-vector-trial.pdf',manifest:{profile:A3_PRIMARY_NATIVE_PDF_SINK_V1,sourceSvgSHA256:c.sourceSvgSHA256,sourceDocumentSHA256:c.sourceDocumentSHA256,sourceRevision:c.sourceRevision,drawingIdentity:c.drawingIdentity,fontSHA256:FONT_SPEC.sha256,sourceMapSHA256,sourceIds:c.sourceIds,paperMm:[420,297],scale:'1:100',physicalMmPerMeter:10,nativeGeometryOps,nativeTextRuns,nativeHaloPaths,clipApplications,maxCurveErrorBoundMm,sourceReferences,textAudit,fontMetrics:{unitsPerEm:1000,ascender:1160,descender:-288,typoAscender:880,typoDescender:-120,centralBaselineShiftFraction:.38,centralBaselineBasis:'ideographic-em-box'},declaredImageOps:0,independentActualPdfRequired:true,primaryReferenceApproved:false,publicExport:false,jisCertification:false,physicalAdmission:false},nativePdfProduced:true as const,primaryReferenceApproved:false as const,jisCertification:false as const,physicalAdmission:false as const,publicExport:false as const};
 }catch(e){return FAIL('native-primary-pdf-hold',e instanceof Error?e.message:'unknown');}
}
