import {parseSvg,type SvgNode} from './svgCanvasRenderer';
import {recoverySha} from './a3RecoveryCanonicalSource';
import {A3_VECTOR_FONT_CODEPOINTS_V1} from './a3ContinuationVectorReferenceV1';

/** Source-exact ordinary YORU primary SVG native drawing tape. It does NOT emit a PDF:
 * font metrics/baseline, stroke-first text, alpha and clipping must be
 * independently qualified in a native PDF sink before exporting a document.
 * Unsupported SVG syntax/reference never becomes a silently omitted drawing. */
export const A3_YORU_VECTOR_GRAMMAR_V1='a3-yoru-native-vector-grammar-v1';
export const A3_YORU_SVG_SHA256='35ca23fe47cbb01402928b0b9150b859feb77e61ccf14fc142902a63702ee296';
export const A3_YORU_VECTOR_SCALE_V1={paperMm:[420,297],viewBox:[0,0,1400,990],denominator:100,mmPerSvg:.3,physicalMmPerMeter:10} as const;
type Matrix=readonly[number,number,number,number,number,number];
type Point=readonly[number,number];
type Color=readonly[number,number,number];
type PathOp={op:'M'|'L';point:Point}|{op:'Z'};
const ID:Matrix=[1,0,0,1,0,0];
// IEEE signed zero has one exact geometric value. Canonicalize only exact
// zero, not near-zero coordinates, arbitrary rotations or any tolerance.
const canonicalZero=(v:number)=>v===0?0:v;
const mul=(a:Matrix,b:Matrix):Matrix=>[canonicalZero(a[0]*b[0]+a[2]*b[1]),canonicalZero(a[1]*b[0]+a[3]*b[1]),canonicalZero(a[0]*b[2]+a[2]*b[3]),canonicalZero(a[1]*b[2]+a[3]*b[3]),canonicalZero(a[0]*b[4]+a[2]*b[5]+a[4]),canonicalZero(a[1]*b[4]+a[3]*b[5]+a[5])];
const numPattern='[-+]?(?:\\d+(?:\\.\\d*)?|\\.\\d+)(?:[eE][-+]?\\d+)?';
const numExact=new RegExp('^'+numPattern+'$');
const n=(v:string|undefined)=>{if(v===undefined||!numExact.test(v)||!Number.isFinite(Number(v))||Math.abs(Number(v))>1e6)throw Error('number-hold');return Number(v);};
const positive=(v:string|undefined)=>{const x=n(v);if(x<=0)throw Error('positive-number-hold');return x;};
const zero=(v:string|undefined)=>{const x=n(v);if(x<0)throw Error('nonnegative-number-hold');return x;};
const list=(v:string)=>{const s=v.trim();if(!s||!new RegExp('^'+numPattern+'(?:[ ,]+'+numPattern+')*$').test(s))throw Error('number-list-hold');return s.split(/[ ,]+/).map(n);};
export function yoruOrthogonalTransformV1(v:string|undefined):Matrix{
 if(v===undefined)return ID;
 let out:Matrix=ID,tail=v.trim(),count=0;
 while(tail){const m=/^(translate|rotate)\(([^()]*)\)(?:\s+|$)/.exec(tail);if(!m||++count>2)throw Error('transform-hold');
  const a=list(m[2]!);let q:Matrix;
  if(m[1]==='translate'){if(a.length!==2)throw Error('translate-arity-hold');q=[1,0,0,1,a[0]!,a[1]!];}
  else{if(![1,3].includes(a.length)||!Number.isInteger(a[0]!/90))throw Error('nonorthogonal-transform-hold');
   const k=((a[0]!/90)%4+4)%4,cs=[1,0,-1,0][k]!,sn=[0,1,0,-1][k]!,cx=a[1]??0,cy=a[2]??0;
   q=[cs,sn,-sn,cs,cx-cs*cx+sn*cy,cy-sn*cx-cs*cy];}
  out=mul(out,q);tail=tail.slice(m[0].length).trim();
 }
 return out;
}
/** Exact absolute straight path subset. No arc/cubic/relative approximation. */
export function yoruLinearPathV1(v:string):readonly PathOp[]{
 let tail=v.trim(),pos:Point|null=null,start:Point|null=null,out:PathOp[]=[];
 while(tail){const m=/^([MLHVZz])(?:\s+|$)/.exec(tail);if(!m||out.length>=500)throw Error('path-command-hold');tail=tail.slice(m[0].length).trim();
  const cmd=m[1]!;
  if(cmd==='Z'||cmd==='z'){if(!start||!pos)throw Error('path-close-hold');out.push({op:'Z'});pos=start;continue;}
  const take=()=>{const p=new RegExp('^('+numPattern+')(?:\\s+|$)').exec(tail);if(!p)throw Error('path-number-hold');tail=tail.slice(p[0].length).trim();return n(p[1]);};
  if(cmd==='M'||cmd==='L'){const xy:Point=[take(),take()];if(cmd==='L'&&!pos)throw Error('path-start-hold');if(cmd==='M')start=xy;pos=xy;out.push({op:cmd,point:xy});}
  else{if(!pos)throw Error('path-start-hold');const value=take();const xy:Point=cmd==='H'?[value,pos[1]]:[pos[0],value];pos=xy;out.push({op:'L',point:xy});}
 }
 if(out.length<2||out[0]?.op!=='M')throw Error('path-empty-hold');return out;
}
const paint=(v:string):Color|null=>{if(v==='none')return null;if(!/^#[0-9a-f]{6}$/i.test(v))throw Error('paint-reference-or-format-hold');return[parseInt(v.slice(1,3),16),parseInt(v.slice(3,5),16),parseInt(v.slice(5,7),16)];};
const opacity=(v:string)=>{const x=zero(v);if(x>1)throw Error('opacity-hold');return x;};
type Style={fill:Color|null;stroke:Color|null;fillAlpha:number;strokeAlpha:number;strokeWidth:number;lineCap:'butt'|'round'|'square';lineJoin:'miter'|'round'|'bevel';dash:readonly number[];fillRule:'nonzero'|'evenodd';fontSize:number;bold:boolean;anchor:'start'|'middle'|'end';baseline:'alphabetic'|'central';paintOrder:'normal'|'stroke fill'};
const DEFAULT:Style={fill:[0,0,0],stroke:null,fillAlpha:1,strokeAlpha:1,strokeWidth:1,lineCap:'butt',lineJoin:'miter',dash:[],fillRule:'nonzero',fontSize:16,bold:false,anchor:'start',baseline:'alphabetic',paintOrder:'normal'};
const STYLE=['fill','stroke','fill-opacity','stroke-opacity','stroke-width','stroke-linecap','stroke-linejoin','stroke-dasharray','fill-rule','font-size','font-weight','text-anchor','dominant-baseline','paint-order'];
const one=<T extends string>(x:string,opts:readonly T[]):T=>{if(!opts.includes(x as T))throw Error('presentation-value-hold');return x as T;};
function style(a:Record<string,string>,parent:Style):Style{
 const s={...parent};
 if(a.fill!==undefined)s.fill=paint(a.fill);if(a.stroke!==undefined)s.stroke=paint(a.stroke);
 if(a['fill-opacity']!==undefined)s.fillAlpha=opacity(a['fill-opacity']);if(a['stroke-opacity']!==undefined)s.strokeAlpha=opacity(a['stroke-opacity']);
 if(a['stroke-width']!==undefined)s.strokeWidth=zero(a['stroke-width']);if(a['stroke-linecap']!==undefined)s.lineCap=one(a['stroke-linecap'],['butt','round','square']);
 if(a['stroke-linejoin']!==undefined)s.lineJoin=one(a['stroke-linejoin'],['miter','round','bevel']);if(a['stroke-dasharray']!==undefined){s.dash=list(a['stroke-dasharray']);if(s.dash.length%2||s.dash.some(v=>v<=0))throw Error('dash-hold');}
 if(a['fill-rule']!==undefined)s.fillRule=one(a['fill-rule'],['nonzero','evenodd']);if(a['font-size']!==undefined)s.fontSize=positive(a['font-size']);
 if(a['font-weight']!==undefined)s.bold=one(a['font-weight'],['normal','bold'])==='bold';
 if(a['text-anchor']!==undefined)s.anchor=one(a['text-anchor'],['start','middle','end']);
 if(a['dominant-baseline']!==undefined)s.baseline=one(a['dominant-baseline'],['alphabetic','central']);
 if(a['paint-order']!==undefined)s.paintOrder=one(a['paint-order'],['normal','stroke fill']);
 return s;
}
type Ref={element:string;attributes:Readonly<Record<string,string>>};
type Base={sourcePath:string;matrix:Matrix;style:Style;clip:boolean;sourceReferences:readonly Ref[]};
type Span={text:string;x?:number;y?:number;role?:string;bold:boolean;fill:Color|null;sourceSpanPath:string};
export type A3YoruDrawOpV1=Base&(
 {kind:'rect';x:number;y:number;width:number;height:number;rx:number}|{kind:'line';from:Point;to:Point}|{kind:'polygon';points:readonly Point[]}|{kind:'path';commands:readonly PathOp[]}|{kind:'ellipse';center:Point;rx:number;ry:number;sourceKind:'circle'|'ellipse'}|{kind:'text';x:number;y:number;spans:readonly Span[]}
);
const allowed=(a:Record<string,string>,keys:readonly string[])=>{for(const k of Object.keys(a))if(!k.startsWith('data-')&&!keys.includes(k))throw Error('unknown-attribute:'+k);};
const attrs=(a:Record<string,string>)=>Object.fromEntries(Object.entries(a).filter(([k])=>k.startsWith('data-')||k==='id'||k==='aria-label'));
const childrenText=(c:SvgNode)=>{if(c.children.some(x=>x.name!=='#text'||x.children.length))throw Error('nested-text-hold');return c.children.map(x=>x.text).join('');};
const countExpected={'rect':40,'line':107,'polygon':36,'path':13,'ellipse':12,'circle':4,'text':64};
const DEFS=['plan-shell-clip','plan-blocked-hatch','plan-ceiling-hatch','plan-void-hatch','plan-retired-footprint-hatch','plan-dim-arrow'];
const FAIL=(issue:string,reason?:string)=>({ok:false as const,issue,reason,nativePdfProduced:false as const,jisCertification:false as const,physicalAdmission:false as const,publicExport:false as const});
export async function compileA3YoruNativeVectorGrammarV1(svg:string,enabled=false){
 if(enabled!==true)return FAIL('private-disabled');
 try{
  if(typeof svg!=='string'||svg.length>350000||await recoverySha(svg)!==A3_YORU_SVG_SHA256)return FAIL('primary-source-svg-unconfirmed');
  const root=parseSvg(svg),a=root.attributes;
  allowed(a,['xmlns','width','height','viewBox','font-family']);
  if(root.name!=='svg'||a.width!=='420mm'||a.height!=='297mm'||a.viewBox!=='0 0 1400 990'||a['data-scale-label']!=='1:100'||a['data-scale-denominator']!=='100'||a['data-physical-mm-per-meter']!=='10.000000'||a['data-drawing-number']!=='FP-01'||a['data-project-id']!=='business-sample-fictional-ramen-yoru'||a['data-level-id']!=='level_ground'||a['data-document-revision']!=='2026-12-27T09:45:08.151Z')return FAIL('primary-sheet-contract-hold');
  const d=root.children.filter(x=>x.name==='defs');if(d.length!==1||d[0]!.children.map(x=>x.attributes.id).join('|')!==DEFS.join('|'))return FAIL('defined-resources-hold');
  const clip=d[0]!.children[0]!;if(clip.name!=='clipPath'||clip.children.length!==1||clip.children[0]!.name!=='path'||clip.children[0]!.attributes['clip-rule']!=='evenodd'||clip.children[0]!.attributes['fill-rule']!=='evenodd')return FAIL('clip-grammar-hold');
  const clipCommands=yoruLinearPathV1(clip.children[0]!.attributes.d!);
  const ops:A3YoruDrawOpV1[]=[],geometryCounts:Record<string,number>={},fontPoints=new Set<number>(),fixtureIds=new Set<string>(),wallIds=new Set<string>(),openingIds=new Set<string>(),zoneMarks=new Set<string>();
  let clipUses=0,spans=0,textCentral=0,textStrokeFirst=0,flatTextRuns=0,mixedStyledTextNodes=0,explicitLineTextNodes=0;const metadata:{sourcePath:string;kind:string;text:string;identifiers:Record<string,string>}[]=[];
  function visit(node:SvgNode,path:string,par:Style,ctm:Matrix,clipped:boolean,refs:readonly Ref[]){
   const v=node.attributes,ids=attrs(v),ref=Object.keys(ids).length?refs.concat({element:node.name,attributes:ids}):refs;
   if(v['data-fixture-id'])fixtureIds.add(v['data-fixture-id']);if(v['data-wall-id'])wallIds.add(v['data-wall-id']);if(v['data-opening-id'])openingIds.add(v['data-opening-id']);if(v['data-zone-label'])zoneMarks.add(v['data-zone-label']);
   if(node.name==='defs'){if(node!==d[0])throw Error('unexpected-defs');return;}
   if(['title','desc','metadata'].includes(node.name)){metadata.push({sourcePath:path,kind:node.name,text:childrenText(node),identifiers:ids});return;}
   const s=style(v,par),m=mul(ctm,yoruOrthogonalTransformV1(v.transform));
   if(v['clip-path']!==undefined){if(node.name!=='g'||v['clip-path']!=='url(#plan-shell-clip)'||clipped||JSON.stringify(m)!==JSON.stringify(ID))throw Error('clip-use-hold');clipped=true;clipUses++;}
   if(node.name==='g'){allowed(v,[...STYLE,'id','aria-label','transform','clip-path']);node.children.forEach((c,i)=>visit(c,path+'/'+i,s,m,clipped,ref));return;}
   const sourcePath=path,base:Base={sourcePath,matrix:m,style:s,clip:clipped,sourceReferences:ref};
   const leaf=(keys:string[])=>{allowed(v,[...STYLE,'transform',...keys]);if(node.children.some(c=>c.name!=='title'))throw Error('geometry-children-hold');for(const [i,c]of node.children.entries())visit(c,path+'/'+i,s,m,clipped,ref);geometryCounts[node.name]=(geometryCounts[node.name]??0)+1;};
   if(node.name==='rect'){leaf(['x','y','width','height','rx']);const bg=v.x===undefined&&v.y===undefined&&v.width==='1400'&&v.height==='990'&&v.fill==='#fcfbf7'&&Object.keys(v).length===3;
    const x=bg?0:n(v.x),y=bg?0:n(v.y),width=positive(v.width),height=positive(v.height),rx=v.rx===undefined?0:zero(v.rx);ops.push({...base,kind:'rect',x,y,width,height,rx});return;}
   if(node.name==='line'){leaf(['x1','y1','x2','y2']);ops.push({...base,kind:'line',from:[n(v.x1),n(v.y1)],to:[n(v.x2),n(v.y2)]});return;}
   if(node.name==='polygon'){leaf(['points']);const q=list(v.points??'');if(q.length<6||q.length%2)throw Error('polygon-hold');const points:Point[]=[];for(let i=0;i<q.length;i+=2)points.push([q[i]!,q[i+1]!]);ops.push({...base,kind:'polygon',points});return;}
   if(node.name==='path'){leaf(['d']);ops.push({...base,kind:'path',commands:yoruLinearPathV1(v.d??'')});return;}
   if(node.name==='ellipse'||node.name==='circle'){leaf(node.name==='circle'?['cx','cy','r']:['cx','cy','rx','ry']);const rx=positive(node.name==='circle'?v.r:v.rx),ry=positive(node.name==='circle'?v.r:v.ry);ops.push({...base,kind:'ellipse',center:[n(v.cx),n(v.cy)],rx,ry,sourceKind:node.name});return;}
   if(node.name==='text'){
    allowed(v,[...STYLE,'x','y','transform']);geometryCounts.text=(geometryCounts.text??0)+1;if(s.baseline==='central')textCentral++;if(s.paintOrder==='stroke fill')textStrokeFirst++;
    const runs:Span[]=[];let explicit=false,mixed=false;
    // YORU alone has nested source tspan rows for D01/W01/W02. Their
    // separately positioned outer row and inline bold ID must be retained.
    // Never flatten the ID into the regular body or invent an advance.
    const rowAddress=(c:SvgNode)=>{const a=c.attributes;if((a.x===undefined)!==(a.y===undefined))throw Error('text-span-position-hold');return a.x===undefined?undefined:{x:n(a.x),y:n(a.y)};};
    function append(c:SvgNode,cs:Style,sp:string,position?:{x:number;y:number},role?:string){
     if(c.name!=='#text'||c.children.length)throw Error('text-leaf-hold');
     if(cs.fontSize!==s.fontSize||cs.stroke!==s.stroke||cs.fillAlpha!==s.fillAlpha||cs.strokeAlpha!==s.strokeAlpha||cs.anchor!==s.anchor||cs.baseline!==s.baseline||cs.paintOrder!==s.paintOrder)throw Error('nested-text-style-hold');
     if(cs.bold!==s.bold||JSON.stringify(cs.fill)!==JSON.stringify(s.fill))mixed=true;
     runs.push({text:c.text,...position,...(role?{role}:{}),bold:cs.bold,fill:cs.fill,sourceSpanPath:sp});
    }
    for(const [i,c]of node.children.entries()){
     const sp=path+'/'+i;
     if(c.name==='#text'){append(c,s,sp);continue;}
     if(c.name!=='tspan')throw Error('text-child-hold');spans++;
     allowed(c.attributes,['x','y']);let position=rowAddress(c);if(position)explicit=true;
     let first=true;
     for(const [j,t]of c.children.entries()){
      const childPath=sp+'/'+j;
      if(t.name==='#text')append(t,s,childPath,first?position:undefined,c.attributes['data-role']);
      else if(t.name==='tspan'){
       spans++;allowed(t.attributes,['font-weight','fill']);
       if(!position||v['data-opening-schedule-row']===undefined||!['D01','W01','W02'].includes(v['data-opening-schedule-row'])||t.attributes['font-weight']!=='bold'||t.attributes.fill!=='#29473f'||t.children.length!==1||t.children[0]!.name!=='#text'||t.children[0]!.text!==v['data-opening-schedule-row'])throw Error('source-specific-nested-span-hold');
       append(t.children[0]!,style(t.attributes,s),childPath+'/0',first?position:undefined,c.attributes['data-role']);
      }else throw Error('nested-span-child-hold');first=false;
     }
    }
    if(explicit)explicitLineTextNodes++;if(mixed)mixedStyledTextNodes++;flatTextRuns+=runs.length;
    if(!runs.length||runs.some(c=>!c.text||/[\u0000-\u001f\u007f]/.test(c.text)))throw Error('text-content-hold');
    for(const run of runs)for(const cp of run.text)fontPoints.add(cp.codePointAt(0)!);
    ops.push({...base,kind:'text',x:n(v.x),y:n(v.y),spans:runs});return;
   }
   throw Error('unsupported-primary-element:'+node.name);
  }
  root.children.forEach((c,i)=>visit(c,String(i),DEFAULT,ID,false,[]));
  if(Object.entries(countExpected).some(([k,v])=>geometryCounts[k]!==v)||Object.keys(geometryCounts).length!==7||ops.length!==276||clipUses!==2||spans!==18||flatTextRuns!==77||mixedStyledTextNodes!==3||explicitLineTextNodes!==4||textCentral!==4||textStrokeFirst!==8||fontPoints.size!==200||fixtureIds.size!==24||wallIds.size!==1||openingIds.size!==3||zoneMarks.size!==4)throw Error('source-inventory-hold:'+JSON.stringify({geometryCounts,ops:ops.length,clipUses,spans,flatTextRuns,mixedStyledTextNodes,explicitLineTextNodes,textCentral,textStrokeFirst,fontPoints:fontPoints.size,fixtureIds:fixtureIds.size,wallIds:wallIds.size,openingIds:openingIds.size,zoneMarks:zoneMarks.size}));
  const font= new Set<number>(A3_VECTOR_FONT_CODEPOINTS_V1);if([...fontPoints].some(c=>!font.has(c)))throw Error('font-coverage-hold');
  return {ok:true as const,profile:A3_YORU_VECTOR_GRAMMAR_V1,sourceSvgSHA256:A3_YORU_SVG_SHA256,sourceDocumentSHA256:'e85f66ab7ce5a68e66d261b12add0f8e51218c124f46802ed3e9bf2cdfc871f1',drawingIdentity:a['data-drawing-identity'],sourceRevision:a['data-document-revision'],scale:A3_YORU_VECTOR_SCALE_V1,geometryCounts,ops,metadata,clip:{rule:'evenodd' as const,commands:clipCommands,uses:clipUses},unusedDeclaredResources:DEFS.slice(1),fontCodepoints:[...fontPoints].sort((a,b)=>a-b),spans,flatTextRuns,mixedStyledTextNodes,explicitLineTextNodes,textCentral,textStrokeFirst,inheritedSourceLimit:{nativeZones:5,visiblePlanMarks:4,unmarkedEntranceZone5SchedulePresent:true,notCorrectedByNativeConversion:true},sourceIds:{fixtureIds:[...fixtureIds],wallIds:[...wallIds],openingIds:[...openingIds],zoneMarks:[...zoneMarks]},nativePdfProduced:false as const,pdfSinkPending:['exact PDF alpha/state and clip','circle/ellipse/rounded-rect curve error bound','Japanese baseline and mixed-font line advance / stroke-first text placement','independent physical scale, source-ID and visual QA'],jisCertification:false as const,physicalAdmission:false as const,publicExport:false as const};
 }catch(e){return FAIL('primary-native-grammar-hold',e instanceof Error?e.message:'unknown');}
}
