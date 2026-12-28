import type {FloorplanDocument} from '../types';
import {captureCanonicalDocument,recoverySha} from './a3RecoveryCanonicalSource';
import {buildOpeningLocationPairedDrawingSetV1} from './openingLocationPairedDrawingSetV1';

const PROFILE='opening-location-detail-panel-v2';
const esc=(s:string)=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;');
const assert=(ok:unknown,issue:string)=>{if(!ok)throw Error(issue);};
const size=(s:string)=>new TextEncoder().encode(s).length;
const once=(s:string,x:string)=>x.length>0&&s.indexOf(x)>=0&&s.indexOf(x)===s.lastIndexOf(x);
const same=(a:unknown,b:unknown)=>JSON.stringify(a)===JSON.stringify(b);
const width=(s:string,font:number)=>[...s].reduce((n,c)=>n+(c===' '?0.5:1),0)*font;
const mm=(value:number)=>{
 const q=Math.round(value*10000);
 assert(Number.isFinite(value)&&Math.abs(value*10000-q)<=1e-7,'source-mm-precision-unconfirmed');
 return (q/10).toFixed(q%10===0?0:1);
};
const fail=(issue:string)=>({ok:false as const,issue,pairComplete:false as const,drawingSetComplete:false as const,physicalAdmission:false as const});
type Edit={before:string;after:string;role:string};
function group(svg:string,prefix:string){
 const lines=svg.split('\n'),starts=lines.flatMap((x,i)=>x.startsWith(prefix)?[i]:[]);
 assert(starts.length===1,'detail-group-unconfirmed:'+prefix);const at=starts[0]!;let depth=0;
 for(let i=at;i<lines.length;i++){
  for(const m of lines[i]!.matchAll(/<g(?:\s[^>]*|)>|<\/g>/g)){depth+=m[0]==='</g>'?-1:1;assert(depth>=0,'detail-group-nesting');}
  if(depth===0)return lines.slice(at,i+1).join('\n');
 }
 throw Error('detail-group-unclosed');
}
function apply(original:string,edits:readonly Edit[]){
 let output=original;
 for(const e of edits){assert(once(output,e.before)&&!output.includes(e.after),'detail-edit-not-unique:'+e.role);output=output.replace(e.before,()=>e.after);}
 let reverse=output;
 for(const e of [...edits].reverse()){assert(once(reverse,e.after),'detail-inverse-not-unique:'+e.role);reverse=reverse.replace(e.after,()=>e.before);}
 assert(reverse===original,'detail-exact-inverse-failure');return output;
}
function translatedWallName(name:string):string{
 // Source labels translated only for the exact authored naming vocabulary.
 const known:Readonly<Record<string,string>>={'外周計画 back':'外周計画・背面','外周計画 front':'外周計画・正面','外周計画 left':'外周計画・左側','外周計画 right':'外周計画・右側'};
 return known[name]??name;
}
type BasePair=Extract<Awaited<ReturnType<typeof buildOpeningLocationPairedDrawingSetV1>>,{ok:true}>;
type BaseRow=BasePair['manifest']['openings'][number];
function rowFromSource(row:BaseRow,document:FloorplanDocument){
 const o=document.openings.find(x=>x.id===row.openingId),wall=document.walls.find(x=>x.id===row.hostWallId);
 if(!o||!wall||o.hostWallId!==wall.id||!o.name.trim()||!wall.name.trim())throw Error('detail-openings-source-authority');
 assert(same([o.width,o.height,o.offset,o.sillHeight],[row.widthM,row.heightM,row.offsetM,row.sillM])&&o.operation===row.operation,'detail-opening-value-or-operation-mismatch');
 let kindOperation:string;
 if(o.kind==='door'&&row.operation==='sliding'&&row.variant==='sliding'&&(row.leafCount===1||row.leafCount===2)&&o.leafCount===row.leafCount)kindOperation=row.leafCount===1?'扉・片引き':'扉・引違い';
 else if(o.kind==='window'&&row.operation==='fixed'&&row.variant==='window'&&row.leafCount===0)kindOperation='窓・固定';
 else throw Error('detail-operation-label-unconfirmed');
 const w=mm(o.width),h=mm(o.height),offset=mm(o.offset),sill=mm(o.sillHeight),hostX=mm(wall.start.x),hostY=mm(wall.start.y);
 const hostLabel=translatedWallName(wall.name);
 const printed=[o.name,kindOperation+'　開口 '+w+'×'+h,'壁始点→中心 '+offset+'　下端SL '+sill,'壁：'+hostLabel+'　始点 '+hostX+', '+hostY];
 const widths=[width(printed[0]!,16),...printed.slice(1).map(x=>width(x,16))];
 // Badge/name lane 370 SVG units; remaining three rows full 420-unit lane.
 assert(widths[0]!<=370&&widths.slice(1).every(n=>n<=420),'detail-panel-source-text-width-hold');
 assert(printed.every(x=>!(/[\r\n\t]/.test(x))),'detail-panel-control-character-hold');
 return{...row,kind:o.kind,sourceName:o.name,sourceWallName:wall.name,sourceWallStart:{x:wall.start.x,y:wall.start.y},sourceWallEnd:{x:wall.end.x,y:wall.end.y},authoredLeafCount:o.leafCount??null,authoredHanding:o.handing,authoredOpensToward:o.opensToward??null,normalizedOperation:row.operation,normalizedLeafCount:row.leafCount,displayedWallName:hostLabel,mm:{width:w,height:h,wallStartToOpeningCenter:offset,sill,hostStartX:hostX,hostStartY:hostY},printed,widths};
}
type PanelRow=ReturnType<typeof rowFromSource>;
/** Draw only the dedicated right-hand reference table. Width and row spacing
 * validated against exact first-scope A3 panel, no font reduction or clipping. */
function panel(rows:readonly PanelRow[]){
 assert(rows.length===5,'detail-panel-five-rows');
 const header='建具位置・仕様',sub='単位 mm ／ 幅×高さ ／ 壁始点からの位置',footer='ゾーン・什器・天井・凡例は主図 FP-01',footer2='下端SL・壁始点は設計値（施工未確認）';
 assert(width(header,18)+width('全5件',14)+24<=436&&width(sub,14)<=436&&width(footer,14)<=436&&width(footer2,14)<=436,'detail-panel-fixed-text-width-hold');
 const t=(x:number,y:number,s:string,font:number,color:string,bold=false)=>'<text x="'+x+'" y="'+y+'" font-size="'+font+'" fill="'+color+'"'+(bold?' font-weight="bold"':'')+'>'+esc(s)+'</text>';
 const lines=['<g id="opening-location-detail-panel" data-profile="'+PROFILE+'" data-row-count="5" data-panel-x="854" data-panel-y="70" data-panel-width="476" data-panel-height="706">',
  '<rect x="854" y="70" width="476" height="706" rx="8" fill="#ffffff" stroke="#aeb7b4" stroke-width="1.2"/>',
  t(874,102,header,18,'#24312d',true),
  '<text x="1308" y="102" text-anchor="end" font-size="14" fill="#52665e">全5件</text>',
  t(874,126,sub,14,'#51615b'),
  '<line x1="874" y1="136" x2="1310" y2="136" stroke="#d4dad7"/>'];
 for(const [i,r]of rows.entries()){
  const y=145+i*116;assert(y+108<=717,'detail-panel-row-height-hold');
  lines.push('<g data-opening-detail-row="'+r.mark+'" data-opening-id="'+esc(r.openingId)+'" data-host-wall-id="'+esc(r.hostWallId)+'" data-source-width-mm="'+r.mm.width+'" data-source-height-mm="'+r.mm.height+'" data-source-wall-start-to-center-mm="'+r.mm.wallStartToOpeningCenter+'" data-source-sill-mm="'+r.mm.sill+'" data-source-operation="'+r.normalizedOperation+'" data-row-top="'+y+'" data-row-bottom="'+(y+108)+'">',
    '<title>'+esc(r.mark+' '+r.sourceName+' / '+r.sourceWallName+' / '+r.normalizedOperation)+'</title>',
    '<rect x="868" y="'+y+'" width="448" height="108" rx="5" fill="'+(i%2===0?'#f7faf9':'#ffffff')+'" stroke="#d4dad7"/>',
    '<rect x="880" y="'+(y+9)+'" width="44" height="25" rx="3" fill="#29473f"/>',
    '<text data-role="opening-detail-mark" x="902" y="'+(y+22)+'" text-anchor="middle" dominant-baseline="central" font-size="14" font-weight="bold" fill="#fffef9">'+r.mark+'</text>',
    t(936,y+28,r.printed[0]!,16,'#26332d',true),
    t(882,y+49,r.printed[1]!,16,'#34413c'),
    t(882,y+71,r.printed[2]!,16,'#34413c'),
    t(882,y+93,r.printed[3]!,16,'#52665e'),
    '</g>');
 }
 lines.push('<line x1="874" y1="727" x2="1310" y2="727" stroke="#d4dad7"/>',t(874,749,footer,14,'#29473f',true),t(874,767,footer2,14,'#65726c'),'</g>');
 return lines.join('\n');
}
/** Optional V2 sealed pair: same exact V1 primary, focused O01 right panel.
 * All removed detail tables/legends must be byte-identical in complete primary.
 * No default drawing change, no physical/JIS approval, no standalone partial output.
 */
export async function buildOpeningLocationPairedDrawingSetV2(document:FloorplanDocument,levelId:string){
 const before=captureCanonicalDocument(document);if(!before)return fail('source-unconfirmed');
 const unchanged=()=>{const c=captureCanonicalDocument(document);return c!==null&&c.canonicalText===before.canonicalText&&c.ownShapeText===before.ownShapeText;};
 try{
  const base=await buildOpeningLocationPairedDrawingSetV1(document,levelId);if(!base.ok)return fail('base-pair:'+base.issue);
  assert(unchanged(),'source-changed-after-base-pair');
  assert(base.manifest.files.length===2&&base.manifest.files[0]!.name==='FP-01.svg'&&base.manifest.files[1]!.name==='FP-01-O01.svg','base-pair-contract-unconfirmed');
  const oldPanel=group(base.detailSvg,'<g id="zone-schedule"');
  const oldLegend=group(base.detailSvg,'<g font-size="14" fill="#414c53">');
  assert(oldPanel===group(base.primarySvg,'<g id="zone-schedule"')&&oldLegend===group(base.primarySvg,'<g font-size="14" fill="#414c53">'),'detail-redundant-tables-not-exact-in-primary');
  assert(oldPanel.includes('<rect x="854" y="70" width="476" height="706" rx="8" fill="#ffffff" stroke="#aeb7b4" stroke-width="1.2"/>'),'detail-original-panel-bounds-unconfirmed');
  const rows=base.manifest.openings.map(r=>rowFromSource(r,document));
  const oldOpeningMarks=[...oldPanel.matchAll(/data-opening-schedule-row="([^"]+)"/g)].map(m=>m[1]!);
  const zoneCount=[...oldPanel.matchAll(/data-schedule-zone="/g)].length,ceilingCount=[...oldPanel.matchAll(/data-ceiling-schedule-row="/g)].length,zoneLegendSwatches=[...oldLegend.matchAll(/data-print-zone-swatch="footer"/g)].length;
  assert(same(oldOpeningMarks,rows.map(r=>r.mark))&&zoneCount===document.zones.length&&ceilingCount===document.ceilings.length&&zoneLegendSwatches>0,'detail-source-row-coverage-unconfirmed');
  const [primarySHA,priorDetailSHA,sourceSHA,oldPanelSHA,oldLegendSHA]=await Promise.all([recoverySha(base.primarySvg),recoverySha(base.detailSvg),recoverySha(before.canonicalText),recoverySha(oldPanel),recoverySha(oldLegend)]);
  assert(unchanged()&&primarySHA===base.manifest.files[0]!.sha256&&priorDetailSHA===base.manifest.files[1]!.sha256&&sourceSHA===base.manifest.source.documentSHA256,'base-pair-source-hash-mismatch');
  const content=panel(rows);
  const sourcePanel={profile:PROFILE,source:base.manifest.source,primaryNumber:'FP-01',detailNumber:'FP-01-O01',rows,panelBounds:[854,70,476,706],rowTop:145,rowStep:116,rowHeight:108,minimumFontPx:14,bodyFontPx:16,primaryRedundantTablesRetainedExact:true as const,legacyDetailZoneRows:zoneCount,legacyDetailCeilingRows:ceilingCount,legacyFooterZoneSwatches:zoneLegendSwatches,oldPanelSHA256:oldPanelSHA,oldLegendSHA256:oldLegendSHA,wholeDrawingSetComplete:false as const};
  const contract=[...base.detailSvg.matchAll(/<metadata data-role="opening-location-paired-contract">[^<]*<\/metadata>/g)];assert(contract.length===1,'base-pair-detail-contract-unconfirmed');
  const oldIdentity=[...base.detailSvg.matchAll(/data-drawing-identity="([^"]+:opening-location-paired-detail-v1)"/g)];assert(oldIdentity.length===1,'base-pair-detail-identity-unconfirmed');
  const newMeta='<metadata data-role="opening-location-detail-panel-contract">'+esc(JSON.stringify(sourcePanel))+'</metadata>';
  const edits:Edit[]=[
   {role:'detail-panel-profile',before:'data-drawing-profile="opening-location-paired-detail-v1"',after:'data-drawing-profile="opening-location-paired-detail-v2" data-opening-location-detail-panel="'+PROFILE+'"'},
   {role:'detail-panel-identity',before:oldIdentity[0]![0],after:oldIdentity[0]![0].replace(':opening-location-paired-detail-v1"',':opening-location-paired-detail-v2"')},
   {role:'detail-panel-contract',before:contract[0]![0],after:contract[0]![0]+'\n'+newMeta},
   {role:'detail-dedicated-panel',before:oldPanel,after:content},
   {role:'detail-redundant-footer-zone-legend',before:oldLegend,after:'<g data-role="opening-location-detail-main-legend-reference"><title>ゾーン凡例は本図 FP-01 に収録</title></g>'},
  ];
  const detailSvg=apply(base.detailSvg,edits);
  assert(!detailSvg.includes('id="zone-schedule"')&&!detailSvg.includes('data-print-zone-swatch="footer"')&&detailSvg.includes('data-row-count="5"')&&detailSvg.includes('本図 FP-01 と併用（施工・申請用途不可）'),'detail-panel-scope-unconfirmed');
  const detailSHA=await recoverySha(detailSvg);assert(unchanged(),'source-changed-after-detail-panel');
  const manifest={...base.manifest,files:[base.manifest.files[0]!,{name:'FP-01-O01.svg',sha256:detailSHA,bytes:size(detailSvg)}],detailPanel:sourcePanel,previousPairedDetailSHA256:priorDetailSHA,detailPanelExactInverse:true as const,detailPanelChangedRoles:edits.map(e=>e.role),primaryByteExactV1:true as const};
  return{ok:true as const,terminal:'OPENING_LOCATION_PAIRED_DETAIL_PANEL_V2_SVG_ONLY' as const,primarySvg:base.primarySvg,detailSvg,manifest,pairComplete:true as const,drawingSetComplete:false as const,physicalAdmission:false as const};
 }catch(e){return fail(e instanceof Error?e.message:'detail-panel-hold');}
}
