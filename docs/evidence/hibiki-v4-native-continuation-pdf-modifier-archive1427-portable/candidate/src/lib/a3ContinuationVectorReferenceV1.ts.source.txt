import {jsPDF} from 'jspdf';
import {parseSvg,type SvgNode} from './svgCanvasRenderer';
import {recoverySha} from './a3RecoveryCanonicalSource';
/** Native-only A3 continuation reference pilot. Does not render primary plan,
 * alter ordinary PDF, or claim JIS/construction approval. Exact known SVG input.
 */
export const A3_CONTINUATION_VECTOR_REFERENCE_V1='a3-continuation-native-vector-reference-v1';
export const A3_VECTOR_REFERENCE_MM_PER_SVG=0.3;
const SOURCE='4f75a0c03c8c32809a973ccb5f258bdc26f847709778c1661032c82e2081839c';
const PINS={
 'FP-01-Z01':{sha:'aca0260bed132c5a6fe2f69225d48d21e11d954ad2720f3db13c39c3cc8cbd1b',kind:'zones',rows:9,rect:11,line:41,text:61},
 'FP-01-O01':{sha:'e1792003961a17f2ff1d3ed233d840325ccb3b5bc3cba8d413180bc08ac0b27f',kind:'openings',rows:7,rect:9,line:73,text:97}
}as const;
type Sheet=keyof typeof PINS;
type Color=readonly [number,number,number];
type Row=Readonly<{id:string;sourceId:string;role:string;mark:string;y:number;height:number}>;
type Cell=Readonly<{column:number;sourceValue:string;x:number;width:number}>;
type Rect=Readonly<{kind:'rect';x:number;y:number;width:number;height:number;fill:Color;stroke?:Color;strokeWidth:number;row?:Row}>;
type Line=Readonly<{kind:'line';x1:number;y1:number;x2:number;y2:number;stroke:Color;strokeWidth:number;row?:Row}>;
type Text=Readonly<{kind:'text';x:number;y:number;fontSize:number;bold:boolean;align:'left'|'right';fill:Color;text:string;row?:Row;cell?:Cell}>;
export type A3VectorOpV1=Rect|Line|Text;
export type A3VectorCompiledV1=Readonly<{sheet:Sheet;sheetId:string;svgSHA256:string;sourceDocumentSHA256:string;sourceRevision:string;scale:'NTS';rows:readonly Row[];ops:readonly A3VectorOpV1[];codepoints:readonly number[]}>;
const allowed=(a:Record<string,string>,keys:readonly string[])=>Object.keys(a).every(k=>k.startsWith('data-')||keys.includes(k));
const finite=(s:string|undefined)=>{if(s===undefined||s.trim()===''||!Number.isFinite(Number(s)))throw Error('invalid-number');return Number(s);};
const color=(s:string|undefined):Color=>{if(!s||!/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(s))throw Error('unsupported-paint');const v=s.length===4?'#'+[...s.slice(1)].map(x=>x+x).join(''):s;return [parseInt(v.slice(1,3),16),parseInt(v.slice(3,5),16),parseInt(v.slice(5,7),16)];};
const within=(x:number,y:number)=>x>=0&&x<=1400&&y>=0&&y<=990;
const requireText=(a:Record<string,string>,k:string)=>{const v=a[k];if(!v||v.length>500)throw Error('metadata-hold');return v;};
const FAIL=(issue:string)=>({ok:false as const,issue,nativeVectorReference:false as const,jisCertification:false as const,physicalAdmission:false as const,publicExport:false as const});
/** A closed grammar for only the actual two continuation pages. Unsupported
 * shapes, transforms, clipping, opacity, text runs or unknown XML stay HOLD.
 */
export async function compileA3ContinuationVectorReferenceV1(svg:string,sheet:Sheet,enabled=false){
 if(enabled!==true)return FAIL('private-disabled');
 try{
  const pin=PINS[sheet];if(!pin||typeof svg!=='string'||svg.length>100_000||await recoverySha(svg)!==pin.sha)return FAIL('source-svg-unconfirmed');
  const root=parseSvg(svg),a=root.attributes;
  if(root.name!=='svg'||a.width!=='420mm'||a.height!=='297mm'||a.viewBox!=='0 0 1400 990'||a['data-scale-label']!=='NTS'||a['data-sheet-number']!==sheet||a['data-schedule-kind']!==pin.kind||a['data-primary-drawing-number']!=='FP-01'||a['data-source-document-sha256']!==SOURCE||a['data-drafting-certification']!=='none'||a['data-drawing-profile']!=='hibiki-linked-continuation-reference-v3'||!allowed(a,['xmlns','width','height','viewBox','font-family']))return FAIL('sheet-contract-hold');
  const rows:Row[]=[],ops:A3VectorOpV1[]=[];
  function visit(node:SvgNode,inherited:Color,row?:Row,cell?:Cell){
   const v=node.attributes;
   if(node.name==='g'||node.name==='svg'){
    if(node.name==='g'&&!allowed(v,['fill']))throw Error('unknown-group-attribute');
    const fill=v.fill===undefined?inherited:color(v.fill);
    let nextRow=row,nextCell=cell;
    if(v['data-role']==='continuation-row'){
     if(row)throw Error('nested-row');
     nextRow={id:requireText(v,'data-row-id'),sourceId:requireText(v,'data-source-id'),role:requireText(v,'data-source-role'),mark:requireText(v,'data-primary-mark'),y:finite(v['data-y']),height:finite(v['data-height'])};
     if(rows.some(r=>r.id===nextRow!.id||r.sourceId===nextRow!.sourceId)||nextRow.height<=0||!within(0,nextRow.y)||!within(0,nextRow.y+nextRow.height))throw Error('row-identity-hold');
     rows.push(nextRow);
    }else if(v['data-role']==='table-cell'){
     if(!row||cell)throw Error('cell-parent-hold');nextCell={column:finite(v['data-column']),sourceValue:v['data-value']??'',x:finite(v['data-x']),width:finite(v['data-width'])};
     if(!Number.isInteger(nextCell.column)||nextCell.column<0||nextCell.width<=0||!within(nextCell.x,0)||!within(nextCell.x+nextCell.width,0))throw Error('cell-bounds-hold');
    }
    for(const c of node.children)visit(c,fill,nextRow,nextCell);return;
   }
   if(node.name==='rect'){
    if(!allowed(v,['x','y','width','height','fill','stroke'])||node.children.length)throw Error('rect-grammar-hold');
    // Only the exact first root white sheet background omits SVG x/y:
    // SVG rect defaults both to zero. No row/cell/other rect may omit them.
    const pageBackground=node===root.children[0]&&v.x===undefined&&v.y===undefined&&v.width==='1400'&&v.height==='990'&&v.fill==='#fff'&&v.stroke===undefined&&Object.keys(v).length===3;
    const x=pageBackground?0:finite(v.x),y=pageBackground?0:finite(v.y),width=finite(v.width),height=finite(v.height);if(width<=0||height<=0||!within(x,y)||!within(x+width,y+height))throw Error('rect-bounds-hold');
    ops.push({kind:'rect',x,y,width,height,fill:v.fill?color(v.fill):inherited,stroke:v.stroke?color(v.stroke):undefined,strokeWidth:1,row});return;
   }
   if(node.name==='line'){
    if(!allowed(v,['x1','y1','x2','y2','stroke'])||node.children.length||!v.stroke)throw Error('line-grammar-hold');
    const x1=finite(v.x1),y1=finite(v.y1),x2=finite(v.x2),y2=finite(v.y2);if(!within(x1,y1)||!within(x2,y2))throw Error('line-bounds-hold');
    ops.push({kind:'line',x1,y1,x2,y2,stroke:color(v.stroke),strokeWidth:1,row});return;
   }
   if(node.name==='text'){
    if(!allowed(v,['x','y','font-size','font-weight','text-anchor','xml:space'])||node.children.some(c=>c.name!=='#text'||c.children.length))throw Error('text-grammar-hold');
    const x=finite(v.x),y=finite(v.y),fontSize=finite(v['font-size']),text=node.children.map(c=>c.text).join('');
    if(!within(x,y)||![14,24,26].includes(fontSize)||!text||text.length>500||![undefined,'bold'].includes(v['font-weight'])||![undefined,'end'].includes(v['text-anchor'])||![undefined,'preserve'].includes(v['xml:space'])||/[\u0000-\u001F\u007F]/.test(text))throw Error('text-semantics-hold');
    ops.push({kind:'text',x,y,fontSize,bold:v['font-weight']==='bold',align:v['text-anchor']==='end'?'right':'left',fill:inherited,text,row,cell});return;
   }
   throw Error('unsupported-node:'+node.name);
  }
  visit(root,[0,0,0]);
  if(rows.length!==pin.rows||ops.filter(o=>o.kind==='rect').length!==pin.rect||ops.filter(o=>o.kind==='line').length!==pin.line||ops.filter(o=>o.kind==='text').length!==pin.text)return FAIL('native-inventory-hold');
  const codepoints=[...new Set(ops.flatMap(o=>o.kind==='text'?[...o.text].map(c=>c.codePointAt(0)!):[]))].sort((x,y)=>x-y);
  const compiled:A3VectorCompiledV1={sheet,sheetId:requireText(a,'data-sheet-id'),svgSHA256:pin.sha,sourceDocumentSHA256:SOURCE,sourceRevision:requireText(a,'data-document-revision'),scale:'NTS',rows,ops,codepoints};
  return {ok:true as const,compiled,nativeVectorReference:false as const,jisCertification:false as const,physicalAdmission:false as const,publicExport:false as const};
 }catch(error){return {...FAIL('svg-vector-grammar-hold'),reason:error instanceof Error?error.message:'unknown-grammar'};}
}

export const A3_VECTOR_FONT_CODEPOINTS_V1=[32,37,43,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,61,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,82,83,84,85,86,87,88,89,90,97,98,99,100,101,102,103,104,105,107,108,109,110,111,112,113,114,115,116,117,118,119,120,121,183,215,8251,9660,12288,12290,12316,12356,12363,12365,12373,12375,12376,12385,12390,12392,12394,12395,12398,12399,12402,12403,12417,12425,12434,12449,12450,12451,12452,12454,12459,12460,12463,12467,12469,12471,12472,12473,12478,12479,12481,12483,12487,12488,12489,12496,12497,12499,12501,12503,12505,12506,12507,12516,12519,12521,12523,12524,12531,12539,12540,13217,19968,19979,19981,20013,20027,20117,20160,20181,20184,20206,20214,20250,20301,20445,20516,20596,20633,20803,20805,20837,20840,20849,20855,20869,20919,20941,20970,20986,20998,20999,21021,21029,21069,21205,21253,21306,21336,21402,21407,21416,21435,21442,21475,21487,21491,21495,21514,21516,21517,21619,21697,22120,22238,22258,22259,22266,22312,22402,22577,22580,22721,22770,22806,22812,22825,22830,22885,22987,23384,23395,23450,23458,23460,23544,23550,23567,23610,23637,23646,24037,24038,24066,24109,24133,24179,24215,24230,24235,24314,24341,24418,24453,24515,24517,24773,24847,24907,25144,25151,25161,25345,25644,25764,25968,26009,26032,26045,26082,26085,26356,26399,26410,26412,26469,26522,26550,26689,26696,26801,26908,26989,27096,27491,27861,28857,29031,29255,29289,29702,29992,30001,30003,30011,30058,30331,30340,30452,30528,30906,31034,31216,31278,31309,31354,31379,31471,31680,31684,31689,32154,32218,32302,32622,32771,33268,33303,34892,34920,34955,35013,35036,35336,35342,35352,35373,35430,35440,35469,35531,35937,36009,36039,36317,36335,36817,36864,36884,36890,36938,36947,36949,37197,37682,37857,38281,38283,38291,38542,38563,38626,38754,38920,39135,39154,40634,65288,65289,65295,65306,65309,65372] as const;
/** Build-time reviewed font specification is required; until its actual pack
 * generation & audit, the dormant PDF assembler remains fail-closed.
 */
export type A3VectorFontSpecV1=Readonly<{bytes:number;sha256:string}>;
const fontBrand:unique symbol=Symbol('verified-a3-native-vector-font-v1');
type VerifiedFont=Readonly<{[fontBrand]:true;regularBase64:string;boldBase64:string;sha256:string}>;
async function verifyFont(raw:ArrayBuffer,spec?:A3VectorFontSpecV1):Promise<VerifiedFont|null>{
 const subtle=globalThis.crypto?.subtle;
 if(!spec||!Number.isInteger(spec.bytes)||spec.bytes<1||spec.bytes>1024*1024||raw.byteLength!==spec.bytes||!/^[0-9a-f]{64}$/.test(spec.sha256)||!subtle)return null;
 try{
  const h=Array.from(new Uint8Array(await subtle.digest('SHA-256',raw)),v=>v.toString(16).padStart(2,'0')).join('');
  if(h!==spec.sha256)return null;
  const p=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(raw))as Record<string,unknown>;
  if(p.schemaVersion!==1||p.profile!=='floorplan-a3-native-vector-bounded-332-v1'||p.license!=='SIL OFL-1.1'||typeof p.licenseText!=='string'||!p.licenseText.includes('SIL OPEN FONT LICENSE Version 1.1')||JSON.stringify(p.codepoints)!==JSON.stringify(A3_VECTOR_FONT_CODEPOINTS_V1))return null;
  const b64=(x:unknown):x is string=>typeof x==='string'&&x.length>1000&&x.length<500000&&/^[A-Za-z0-9+/]+={0,2}$/.test(x);
  if(!b64(p.regularBase64)||!b64(p.boldBase64))return null;
  return Object.freeze({[fontBrand]:true as const,regularBase64:p.regularBase64,boldBase64:p.boldBase64,sha256:h});
 }catch{return null;}
}
const mm=(n:number)=>n*A3_VECTOR_REFERENCE_MM_PER_SVG;
const family=(bold:boolean)=>bold?'FloorplanA3VectorJP-Bold':'FloorplanA3VectorJP-Regular';
function install(pdf:jsPDF,font:VerifiedFont,labels:readonly Text[]):boolean{
 for(const bold of [false,true]){
  const name=family(bold)+'.ttf';pdf.addFileToVFS(name,bold?font.boldBase64:font.regularBase64);pdf.addFont(name,family(bold),'normal');pdf.setFont(family(bold),'normal');
  if(!pdf.getFontList()[family(bold)]?.includes('normal'))return false;
  const f=pdf.getFont()as unknown as {metadata?:{characterToGlyph?:(cp:number)=>number}};if(!f.metadata?.characterToGlyph)return false;
  const seen=new Map<number,number>();
  for(const label of labels.filter(x=>x.bold===bold))for(const c of label.text){const cp=c.codePointAt(0)!,id=f.metadata.characterToGlyph(cp);if(!Number.isInteger(id)||id<=0||seen.has(id)&&seen.get(id)!==cp)return false;seen.set(id,cp);}
 }
 return true;
}
/** Explicit native reference only. Font pack spec is intentionally injected
 * for a future *pinned, reviewed* private caller, with no default output.
 */
export async function buildA3ContinuationNativeVectorPdfV1(svg:string,sheet:Sheet,fontBytes:ArrayBuffer,spec?:A3VectorFontSpecV1,enabled=false){
 if(!enabled)return FAIL('private-disabled');
 const parsed=await compileA3ContinuationVectorReferenceV1(svg,sheet,true);if(!parsed.ok)return parsed;
 const c=parsed.compiled,font=await verifyFont(fontBytes,spec);if(!font)return FAIL('font-integrity-hold');
 const supported=new Set<number>(A3_VECTOR_FONT_CODEPOINTS_V1);if(c.codepoints.some(n=>!supported.has(n)))return FAIL('font-glyph-hold');
 try{
  const pdf=new jsPDF({unit:'mm',format:[420,297],orientation:'landscape',compress:true,precision:12,floatPrecision:12,putOnlyUsedFonts:true});
  if(Math.abs(pdf.internal.pageSize.getWidth()-420)>1e-6||Math.abs(pdf.internal.pageSize.getHeight()-297)>1e-6)return FAIL('pdf-paper-hold');
  const labels=c.ops.filter((o):o is Text=>o.kind==='text');if(!install(pdf,font,labels))return FAIL('font-embedding-hold');
  pdf.setFileId(c.svgSHA256.slice(0,32));pdf.setCreationDate("D:20000101000000+00'00'");
  pdf.setProperties({title:'Continuation reference '+c.sheet,subject:A3_CONTINUATION_VECTOR_REFERENCE_V1+'; A3 NTS; source='+c.sourceDocumentSHA256+'; sheet='+c.sheetId+'; svg='+c.svgSHA256+'; no construction submission or certification',keywords:'native vector reference; no raster fallback; source linked; NTS',creator:'floorplan'});
  const cellMargins:number[]=[];
  for(const o of labels){
   pdf.setFont(family(o.bold),'normal');pdf.setFontSize(mm(o.fontSize)*72/25.4);
   const advance=pdf.getTextWidth(o.text)/A3_VECTOR_REFERENCE_MM_PER_SVG,left=o.align==='right'?o.x-advance:o.x,right=left+advance;
   if(!Number.isFinite(advance)||advance<0||left<0||right>1400||o.y-o.fontSize<0||o.y+o.fontSize/2>990)return FAIL('text-bounds-hold');
   if(o.row&&o.cell){
    const margin=Math.min(left-o.cell.x,o.cell.x+o.cell.width-right);
    if(margin<3)return FAIL('text-cell-margin-hold');cellMargins.push(margin);
   }
  }
  for(const o of c.ops){
   if(o.kind==='text'){pdf.setFont(family(o.bold),'normal');pdf.setFontSize(mm(o.fontSize)*72/25.4);pdf.setTextColor(...o.fill);pdf.text(o.text,mm(o.x),mm(o.y),{align:o.align,baseline:'alphabetic'});continue;}
   pdf.setLineWidth(mm(o.strokeWidth));pdf.setLineDashPattern([],0);
   if(o.kind==='line'){pdf.setDrawColor(...o.stroke);pdf.line(mm(o.x1),mm(o.y1),mm(o.x2),mm(o.y2));continue;}
   pdf.setFillColor(...o.fill);if(o.stroke)pdf.setDrawColor(...o.stroke);
   pdf.rect(mm(o.x),mm(o.y),mm(o.width),mm(o.height),o.stroke?'FD':'F');
  }
  const buffer=pdf.output('arraybuffer');if(!buffer.byteLength||buffer.byteLength>2*1024*1024)return FAIL('pdf-budget-hold');
  return {ok:true as const,buffer,filename:c.sheet+'_A3-native-vector-reference.pdf',manifest:{profile:A3_CONTINUATION_VECTOR_REFERENCE_V1,sheet:c.sheet,sheetId:c.sheetId,sourceDocumentSHA256:c.sourceDocumentSHA256,sourceRevision:c.sourceRevision,sourceSvgSHA256:c.svgSHA256,fontSHA256:font.sha256,paperMm:[420,297],scale:'NTS',rows:c.rows,vectorOps:c.ops.length-labels.length,textOps:labels.length,declaredImageOps:0,minNativeAdvanceCellMarginSvg:cellMargins.length?Math.min(...cellMargins):null,independentPdfActualRequired:true,publicExport:false,jisCertification:false,physicalAdmission:false},nativeVectorReference:true as const,jisCertification:false as const,physicalAdmission:false as const,publicExport:false as const};
 }catch{return FAIL('pdf-native-hold');}
}
