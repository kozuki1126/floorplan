import JSZip from 'jszip';
import type {FloorplanDocument} from '../types';
import {captureCanonicalDocument,recoverySha} from './a3RecoveryCanonicalSource';
import {buildPlanSvg} from './planSvg';
import {buildContinuationScheduleTableReferenceV2,continuationTableTextWidthV2,continuationTableWrapV2} from './continuationScheduleTableReferenceV2';
import {ORDINARY_CONTINUATION_HOLD_V1} from './continuationScheduleReferenceZipV1';

const PINS=Object.freeze({
 projectId:'fictional-mini-super-hibiki-20261227',levelId:'level_ground',revision:'2026-12-27T09:00:00.000Z',
 canonical:'4f75a0c03c8c32809a973ccb5f258bdc26f847709778c1661032c82e2081839c',
 original:'809783d0938725dfc7542c4f35f29ad9171c48ff7a0e0830cd4d3dbf54859af4',
 corrected:'5c6f81648ad242492044f58bf9eeca55428476f607238a6035a04b833358baa4',
 observation:'325839179bb3820a9b1e118d8d2d40b874c407e15e1b331fcd1a11fcfd5f6943',
 primary:'FP-01'
});
export type HibikiLinkedPrimaryEvidenceV3={originalPrefix:string;correctedPrefix:string;observationJson:string};
export interface HibikiLinkedPrimaryReferenceInputV3 {
 expectedCommonPrefix:string;correctedCommonPrefix:string;sourceCanonicalSHA256:string;
 pages:ReadonlyArray<{sheetNumber:string;sheetId:string;kind:'zones'|'openings';sha256:string;rowIds:readonly string[]}>;
}
export type HibikiLinkedPrimaryRendererV3=(document:FloorplanDocument,levelId:string,linked:HibikiLinkedPrimaryReferenceInputV3)=>string;
export type HibikiDenseObserverV3=(document:FloorplanDocument,levelId:string)=>{ok:true;observation:{commonPrefix:string};primaryPlanRendered:false;drawingSetComplete:false}|{ok:false;issue:string};

type V2=Extract<Awaited<ReturnType<typeof buildContinuationScheduleTableReferenceV2>>,{ok:true}>;
type SourceRow=V2['manifest']['rows'][number];
type Kind='zones'|'openings';
type GeometryRow={sourceId:string;hostWallId:string;mark:string;origin:string;name:string;kind:string;widthM:number;heightM:number;offsetM:number;sillM:number;placedWidthM:number;placedCenterOffsetM:number;wallLengthM:number;operation:string;variant:string;handing:string;opensToward:string;leafCount:number;derivedZoneId:string|null;derivedBoundaryEdgeId:string|null;derivedRole:string|null};
type ZoneObserved={sourceId:string;rowNumber:number;name:string;kind:string;widthM:number;depthM:number;areaM2:number};
type Observation={projectId:string;levelId:string;revision:string;drawingNumber:string;drawingIdentity:string;scale:{mode:string;denominator:number;label:string;svgUnitsPerMeter:number;physicalMillimetersPerMeter:number};plan:Record<string,number>;panel:Record<string,number>;wallPhaseLengthM:Record<string,number>;zoneRows:ZoneObserved[];openingRows:GeometryRow[];fixtureIds:string[];wallIds:string[];verticalCount:number;ceilingCount:number;verticalDiagnosticCount:number};
type Row={original:SourceRow;mark:string;sourceGeometry:ZoneObserved|GeometryRow;cells:string[]};
type Col={label:string;width:number;right?:boolean};
const zoneCols:readonly Col[]=[{label:'No.',width:70},{label:'名称',width:420},{label:'用途',width:270},{label:'W×D（m）',width:295,right:true},{label:'面積（㎡）',width:205,right:true}];
const openingCols:readonly Col[]=[{label:'記号',width:72},{label:'正本区分',width:116},{label:'名称',width:178},{label:'種別',width:80},{label:'W×H（mm）',width:156,right:true},{label:'FL下端（mm）',width:140,right:true},{label:'ホスト',width:168},{label:'中心（mm）',width:120,right:true},{label:'開閉',width:110},{label:'吊元（原本）',width:120}];
const esc=(v:string)=>v.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;');
const text=(x:number,y:number,v:string,a='')=>`<text x="${x}" y="${y}" font-size="14" xml:space="preserve"${a}>${esc(v)}</text>`;
const fail=(issue:string)=>({ok:false as const,issue,referencePageSetComplete:false as const,primaryReferenceRendered:false as const,drawingSetComplete:false as const,publicExport:false as const,jisCertification:false as const,physicalAdmission:false as const});
const same=(a:ReturnType<typeof captureCanonicalDocument>,b:ReturnType<typeof captureCanonicalDocument>)=>a!==null&&b!==null&&a.canonicalText===b.canonicalText&&a.ownShapeText===b.ownShapeText;
const bytes=(s:string)=>new TextEncoder().encode(s),exact=(a:Uint8Array,b:Uint8Array)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
const shaBytes=async(b:Uint8Array)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new Uint8Array(b).buffer)),v=>v.toString(16).padStart(2,'0')).join('');
const crc32=(b:Uint8Array)=>{let c=0xffffffff;for(const x of b){c^=x;for(let j=0;j<8;j++)c=(c>>>1)^((c&1)?0xedb88320:0);}return ((c^0xffffffff)>>>0).toString(16).padStart(8,'0');};
function makeRows(v2:V2,o:Observation):{zones:Row[];openings:Row[]}|null{
 const z=v2.manifest.rows.filter(r=>r.role==='zone-native'),a=v2.manifest.rows.filter(r=>r.role==='opening-native');
 if(z.length!==9||a.length!==7||v2.manifest.rows.length!==16||o.zoneRows.length!==9||o.openingRows.length!==7||JSON.stringify(o.openingRows.map(r=>r.mark))!==JSON.stringify(['D01','D02','W01','W02','D03','P01','P02']))return null;
 const zones:Row[]=[],openings:Row[]=[];
 for(const [i,r]of z.entries()){
  const p=o.zoneRows[i]!;
  if(p.sourceId!==r.sourceId||p.rowNumber!==i+1||p.name!==r.source.name||p.kind!==r.source.kind||p.widthM!==r.source.widthM||p.depthM!==r.source.depthM||p.areaM2!==r.source.areaM2||r.displayCells.length!==5||r.displayCells[0]!.value!==String(i+1))return null;
  zones.push({original:r,mark:String(p.rowNumber),sourceGeometry:p,cells:r.displayCells.map(c=>c.value)});
 }
 for(const [i,r]of a.entries()){
  const p=o.openingRows[i]!;
  if(p.sourceId!==r.sourceId||p.origin!=='registered'||p.name!==r.source.name||p.kind!==r.source.kind||p.hostWallId!==r.source.hostWallId||p.widthM!==r.source.widthM||p.heightM!==r.source.heightM||p.offsetM!==r.source.offsetM||p.sillM!==r.source.sillHeightM||Math.abs(p.placedWidthM-p.widthM)>1e-9||Math.abs(p.placedCenterOffsetM-p.offsetM)>1e-9||r.displayCells.length!==9)return null;
  openings.push({original:r,mark:p.mark,sourceGeometry:p,cells:[p.mark,...r.displayCells.map(c=>c.value)]});
 }
 return {zones,openings};
}
function renderPage(kind:Kind,rows:readonly Row[],o:Observation,projectName:string,levelName:string){
 const cols=kind==='zones'?zoneCols:openingCols,number=kind==='zones'?'FP-01-Z01':'FP-01-O01',sheetId=o.drawingIdentity+':linked-v3:'+kind+':1';
 if(cols.reduce((n,c)=>n+c.width,0)!==1260||cols.some(c=>continuationTableTextWidthV2(c.label)>c.width-24))return null;
 const p=continuationTableWrapV2('店舗：'+projectName,780),l=continuationTableWrapV2('対象階：'+levelName,780);if(!p||!l||p.length>2||l.length>2)return null;
 const out=[
 `<svg xmlns="http://www.w3.org/2000/svg" width="420mm" height="297mm" viewBox="0 0 1400 990" font-family="'Hiragino Sans','Yu Gothic UI',Meiryo,sans-serif" data-drawing-profile="hibiki-linked-continuation-reference-v3" data-sheet-number="${number}" data-sheet-id="${esc(sheetId)}" data-schedule-kind="${kind}" data-primary-drawing-number="FP-01" data-primary-drawing-identity="${esc(o.drawingIdentity)}" data-source-document-sha256="${PINS.canonical}" data-document-revision="${PINS.revision}" data-scale-label="NTS" data-drafting-certification="none">`,
 '<rect width="1400" height="990" fill="#fff"/>',
 '<g data-role="header" fill="#25313a"><text x="70" y="48" font-size="26" font-weight="bold">'+(kind==='zones'?'ゾーン続き表':'開口・建具続き表')+'（参考）</text>',
 `<text x="1330" y="48" font-size="24" text-anchor="end" font-weight="bold">${number}</text>`,
 ...p.map((s,i)=>text(70,80+i*18,s)),...l.map((s,i)=>text(70,116+i*18,s)),
 text(1330,80,'原本更新：'+PINS.revision,' text-anchor="end"'),
 text(1330,105,'本図 FP-01 参照・本表 NTS',' text-anchor="end"'),
 text(1330,130,kind==='zones'?'ページ 2/3':'ページ 3/3',' text-anchor="end"'),'</g>',
 '<g data-role="table-header" fill="#26343d"><rect x="70" y="154" width="1260" height="40" fill="#e7edef" stroke="#77858c"/>'
 ];
 let x=70;
 for(const c of cols){out.push(text(x+12,180,c.label,' font-weight="bold" data-role="column-header"'));if(x>70)out.push(`<line x1="${x}" y1="154" x2="${x}" y2="194" stroke="#a9b3b7"/>`);x+=c.width;}
 out.push('</g>');let y=194;const cellLayout=[];
 for(const r of rows){
  if(r.cells.length!==cols.length)return null;
  const wrapped=r.cells.map((v,i)=>continuationTableWrapV2(v,cols[i]!.width));if(wrapped.some(x=>!x))return null;
  const lines=wrapped as string[][],height=Math.max(60,26+(Math.max(...lines.map(l=>l.length))-1)*20+8);if(y+height>824)return null;
  out.push(`<g data-role="continuation-row" data-row-id="${esc(r.original.rowId)}" data-source-id="${esc(r.original.sourceId)}" data-source-role="${r.original.role}" data-primary-mark="${esc(r.mark)}" data-y="${y}" data-height="${height}" fill="#25313a">`,`<rect x="70" y="${y}" width="1260" height="${height}" fill="#fff" stroke="#a9b3b7"/>`);
  let xx=70;
  for(const [i,c]of cols.entries()){
   if(xx>70)out.push(`<line x1="${xx}" y1="${y}" x2="${xx}" y2="${y+height}" stroke="#c1c9cb"/>`);
   out.push(`<g data-role="table-cell" data-column="${i}" data-value="${esc(r.cells[i]!)}" data-x="${xx}" data-width="${c.width}">`);
   for(const [n,line]of lines[i]!.entries()){
    const baseline=y+26+n*20;if(continuationTableTextWidthV2(line)>c.width-24||baseline-14<y+9||baseline+4>y+height-4)return null;
    out.push(text(c.right?xx+c.width-12:xx+12,baseline,line,(c.right?' text-anchor="end"':'')+` data-role="table-cell-line" data-line-index="${n}"`));
   }
   out.push('</g>');xx+=c.width;
  }
  out.push('</g>');cellLayout.push({rowId:r.original.rowId,sourceId:r.original.sourceId,mark:r.mark,y,height,values:r.cells,lines,source:r.original.source,sourceText:r.original.sourceText,sourceGeometry:r.sourceGeometry});y+=height;
 }
 const note=kind==='zones'?'平面図 FP-01 の番号と一致。原本名称・数値・コードと表示桁は付属記録に区別して保持。':'本図の記号と一致。中心＝壁始点からの距離。※固定・開閉なしの吊元は物理的意味未確認。';
 out.push('<g data-role="footer" fill="#52636b"><line x1="70" y1="858" x2="1330" y2="858" stroke="#77858c"/>',text(70,884,'本図 FP-01 と同じ原本の続き表（参考）・施工／申請用途不可'),text(70,910,note),text(70,936,'原本ID・原本数値・原本コード・本図記号は付属記録に保持'),text(1330,936,'A3 420×297 mm・NTS',' text-anchor="end"'),'</g></svg>');
 return {kind,sheetId,sheetNumber:number,filename:number+'.svg',scale:'NTS' as const,svg:out.join('\n'),rowIds:rows.map(r=>r.original.rowId),columns:cols,rows:cellLayout};
}
const VERIFIED_NARROW_MARKER="<g data-role=\"narrow-zone-boundary-reference\" data-zone-label=\"6\" data-label-mode=\"boundary-reference\" data-source-zone-id=\"zone-fictional-mini-super-hibiki-20261227-queue\" data-source-name=\"レジ待ち queue\" data-source-row-number=\"6\" data-anchor-role=\"zone-top-boundary\" data-source-scale=\"1:100\" data-display-name=\"6. レジ待ち\">\n<path data-role=\"narrow-zone-boundary-leader\" data-zone-leader=\"6\" d=\"M 580 564 L 580 554\" fill=\"none\" stroke=\"#52675f\" stroke-width=\"1.2\" stroke-linecap=\"butt\"/>\n<rect data-role=\"zone-label-knockout\" x=\"548\" y=\"530\" width=\"94\" height=\"24\" rx=\"4\" fill=\"#fffef9\" stroke=\"#75877f\" stroke-width=\"1.2\"/>\n<text data-role=\"narrow-zone-reference-text\" x=\"595\" y=\"542\" text-anchor=\"middle\" dominant-baseline=\"central\" font-size=\"14\" font-weight=\"bold\" fill=\"#26332d\">6. レジ待ち</text>\n</g>";
/** Runtime source evidence from the private-transformed main renderer itself,
 * never an archived fragment or test-only path. Exact known source first. */
export async function deriveHibikiLinkedPrimaryFreshEvidenceV3(document:FloorplanDocument,observer:HibikiDenseObserverV3,privateEnabled=false){
 if(privateEnabled!==true)return fail('private-disabled');
 try{
  const before=captureCanonicalDocument(document);if(!before||await recoverySha(before.canonicalText)!==PINS.canonical)return fail('source-unconfirmed');
  const clone=structuredClone(document),captured=captureCanonicalDocument(clone);if(!same(before,captured))return fail('clone-unconfirmed');
  const result=observer(clone,PINS.levelId);if(!result.ok||result.primaryPlanRendered||result.drawingSetComplete)return fail('fresh-observer-hold');
  const {commonPrefix,...o}=result.observation,observationJson=JSON.stringify(o,null,2)+'\n',correctedPrefix=commonPrefix+'\n'+VERIFIED_NARROW_MARKER;
  if(await recoverySha(commonPrefix)!==PINS.original||await recoverySha(observationJson)!==PINS.observation||await recoverySha(correctedPrefix)!==PINS.corrected||!same(before,captureCanonicalDocument(document))||!same(captured,captureCanonicalDocument(clone)))return fail('fresh-evidence-pin-hold');
  return {ok:true as const,evidence:{originalPrefix:commonPrefix,correctedPrefix,observationJson},primaryReferenceRendered:false as const,drawingSetComplete:false as const};
 }catch{return fail('fresh-observer-hold')}
}
/** Exact known source only; complete primary + continuation references generated
 * all-or-nothing in isolated source variant, never ordinary exporter fallback. */
export async function prepareHibikiLinkedPrimaryReferenceZipV3(document:FloorplanDocument,evidence:HibikiLinkedPrimaryEvidenceV3,privateEnabled=false,renderPrimary?:HibikiLinkedPrimaryRendererV3){
 if(privateEnabled!==true)return fail('private-disabled');
 if(!renderPrimary)return fail('private-renderer-unconfirmed');
 try{
  const before=captureCanonicalDocument(document);if(!before||await recoverySha(before.canonicalText)!==PINS.canonical)return fail('source-unconfirmed');
  const clone=structuredClone(document),captured=captureCanonicalDocument(clone);if(!same(before,captured))return fail('clone-unconfirmed');
  const current=()=>same(before,captureCanonicalDocument(document))&&same(captured,captureCanonicalDocument(clone));
  if(clone.project.id!==PINS.projectId||clone.updatedAt!==PINS.revision||clone.levels.length!==1||clone.levels[0]!.id!==PINS.levelId||clone.verticalConnections.length||clone.ceilings.length)return fail('source-scope-hold');
  if(await recoverySha(evidence.originalPrefix)!==PINS.original||await recoverySha(evidence.correctedPrefix)!==PINS.corrected||await recoverySha(evidence.observationJson)!==PINS.observation||!evidence.correctedPrefix.startsWith(evidence.originalPrefix+'\n')||!current())return fail('linked-evidence-hold');
  const o=JSON.parse(evidence.observationJson) as Observation;if(o.projectId!==PINS.projectId||o.levelId!==PINS.levelId||o.revision!==PINS.revision||o.drawingNumber!==PINS.primary||o.scale.mode!=='jis'||o.scale.denominator!==100||o.scale.svgUnitsPerMeter!==33.333333333333336||o.scale.physicalMillimetersPerMeter!==10||o.verticalCount||o.ceilingCount||o.verticalDiagnosticCount)return fail('observation-scope-hold');
  let held=false;try{buildPlanSvg(clone,{levelId:PINS.levelId});}catch(e){if(e instanceof Error&&e.message===ORDINARY_CONTINUATION_HOLD_V1)held=true;else return fail('ordinary-other-hold');}
  if(!held)return fail('ordinary-primary-not-held');
  const v2=await buildContinuationScheduleTableReferenceV2(clone,PINS.levelId);if(!v2.ok||!current()||v2.manifest.source.documentSHA256!==PINS.canonical)return fail('continuation-source-hold');
  const rows=makeRows(v2,o);if(!rows)return fail('row-lineage-hold');
  const z=renderPage('zones',rows.zones,o,clone.project.name,clone.levels[0]!.name),a=renderPage('openings',rows.openings,o,clone.project.name,clone.levels[0]!.name);if(!z||!a)return fail('linked-page-layout-hold');
  const pages=[] as Array<NonNullable<ReturnType<typeof renderPage>> & {bytes:number;sha256:string}>;
  for(const p of [z,a]){pages.push({...p,bytes:bytes(p.svg).length,sha256:await recoverySha(p.svg)});if(!current())return fail('source-stale');}
  const linked:HibikiLinkedPrimaryReferenceInputV3={expectedCommonPrefix:evidence.originalPrefix,correctedCommonPrefix:evidence.correctedPrefix,sourceCanonicalSHA256:PINS.canonical,pages:pages.map(p=>({sheetId:p.sheetId,sheetNumber:p.sheetNumber,kind:p.kind,sha256:p.sha256,rowIds:p.rowIds}))};
  const primary=renderPrimary(clone,PINS.levelId,linked);
  if(!current()||!primary.startsWith(evidence.correctedPrefix+'\n')||!primary.endsWith('</svg>')||primary.includes('data-opening-schedule-row=')||!primary.includes('data-role="linked-continuation-sheet-index"')||!primary.includes('data-role="phase-legend"')||!primary.includes('data-role="title-block"')||!primary.includes('初期検討用図面（施工・申請用途不可）'))return fail('primary-reference-contract-hold');
  const primaryMeta={filename:'FP-01.svg',sheetNumber:'FP-01',sheetId:o.drawingIdentity,scale:'1:100',paperMm:[420,297],svgUnitsPerMeter:o.scale.svgUnitsPerMeter,physicalMillimetersPerMeter:o.scale.physicalMillimetersPerMeter,bytes:bytes(primary).length,sha256:await recoverySha(primary),sourceCommonPrefixSHA:PINS.original,correctedCommonPrefixSHA:PINS.corrected,continuationRefs:linked.pages};
  const manifest={profile:'hibiki-linked-primary-reference-zip-v3',source:v2.manifest.source,primary:primaryMeta,continuation:pages.map(({svg,...p})=>p),sourceRowCount:16,counts:v2.manifest.counts,sourceObservation:o,referencePageSetComplete:true as const,primaryReferenceRendered:true as const,drawingSetComplete:false as const,ordinaryPrimaryHold:ORDINARY_CONTINUATION_HOLD_V1,publicExport:false as const,jisCertification:false as const,physicalAdmission:false as const};
  const readme='平面図・続き表ZIP（参考）\n\n本図 FP-01（A3 1:100）と、ゾーン・開口続き表 FP-01-Z01／FP-01-O01（A3 NTS）を収録。\n全16行の原本と本図記号を付属記録に保持。本図は通常の単一図面出力では続き表必要のため出力保留のままです。\n施工・申請用途不可、JIS適合・物理的施工性は未認証。正本のバックアップではありません。\n';
  const members=[{path:'README.txt',data:readme},{path:'manifest.json',data:JSON.stringify(manifest,null,2)+'\n'},{path:'sheets/FP-01.svg',data:primary},...pages.map(p=>({path:'sheets/'+p.filename,data:p.svg}))];
  if(members.reduce((n,m)=>n+bytes(m.data).length,0)>4*1024*1024||!current())return fail('package-budget-hold');
  const zip=new JSZip(),date=new Date(Date.UTC(1980,0,1));for(const m of members)zip.file(m.path,bytes(m.data),{date,createFolders:false,unixPermissions:0o100644});
  const archive=await zip.generateAsync({type:'uint8array',compression:'STORE',platform:'UNIX'});if(!current()||archive.length>4*1024*1024)return fail('archive-hold');
  const restored=await JSZip.loadAsync(archive,{checkCRC32:true});if(Object.keys(restored.files).join('\n')!==members.map(m=>m.path).join('\n'))return fail('member-coverage-hold');
  const memberProofs=[] as Array<{path:string;bytes:number;sha256:string;crc32:string}>;
  for(const m of members){const f=restored.file(m.path);if(!f||f.dir)return fail('member-missing');const b=await f.async('uint8array');if(!exact(b,bytes(m.data))||!current())return fail('member-byte-hold');memberProofs.push({path:m.path,bytes:b.length,sha256:await shaBytes(b),crc32:crc32(b)});}
  const archiveSha256=await shaBytes(archive);if(!current())return fail('source-stale');
  try{buildPlanSvg(clone,{levelId:PINS.levelId});return fail('ordinary-primary-guard-regression');}catch(e){if(!(e instanceof Error)||e.message!==ORDINARY_CONTINUATION_HOLD_V1)return fail('ordinary-primary-guard-regression');}
  if(!current())return fail('source-stale');
  return {ok:true as const,terminal:'HIBIKI_LINKED_PRIMARY_REFERENCE_ZIP_V3_ONLY' as const,filename:'FP-01-平面図・続き表-参考.zip',mimeType:'application/zip' as const,archive,archiveSha256,memberProofs,manifest,primarySvg:primary,continuationSvgs:pages.map(p=>({filename:p.filename,svg:p.svg})),referencePageSetComplete:true as const,primaryReferenceRendered:true as const,drawingSetComplete:false as const,publicExport:false as const,jisCertification:false as const,physicalAdmission:false as const};
 }catch{return fail('linked-primary-reference-package-hold')}
}
