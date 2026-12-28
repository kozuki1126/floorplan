import {captureCanonicalDocument,recoverySha} from './a3RecoveryCanonicalSource';
import {parseDocument} from './storage';
import {walkthroughSourceCanonicalV1} from './walkthroughPlanV1';

/** Exact source-only six-opening reference trial, separate from the five-opening
 * private pair. No ordinary export, runtime activation, physical or JIS approval.
 */
const SOURCE='c70807d89e3b3dfbcf543d3942457c2611a9f65382d5a0cd546587ae052a6a50';
const NATIVE='86671fdaf5554d081d5b67d19bb2076a744294341c46115627da7ff663749850';
const CANONICAL='015ca5c9c0a66392d9f4975bf34781d82a980b41515d1bd6880ddd4d2d62be5e';
// Historical CAD discovery used the versioned walkthrough neutral view/time
// fingerprint, not the full native document. Keep both distinct and exact.
const HISTORICAL_SCENE_CANONICAL='2bb505687985b92e123b47481fb919fc1ac0b2ba77073f4950d8b53451a515a7';
const PROFILE='mugi-six-opening-reference-v1';
const OLD_PROFILE='mugi-compact-zone-reference-v2';
const OLD_ID='floorplan:fictional-bakery-mugi-20261227:level:level_ground:profile:a3-jis-plan:ceiling-hatch-sparse-presentation-v1:'+OLD_PROFILE;
const MARKS=['D01','W01','W02','D02','W03','P01'] as const;
type Mark=typeof MARKS[number];
type Point=readonly[number,number];type Box=readonly[number,number,number,number];
const directions:Record<Mark,Point>={D01:[0,-1],W01:[0,-1],W02:[0,-1],D02:[1,0],W03:[0,-1],P01:[0,1]};
const blockers:ReadonlyArray<readonly[string,string|null,Box]>= [["wall",null,[285.8416666666667,187.17499999999998,607.4916666666668,194.15833333333327]],["wall","wall-centerline",[286.2416666666667,190.24166666666662,607.0916666666667,191.09166666666664]],["wall",null,[280.5083333333333,187.17499999999998,287.4916666666667,251.49166666666662]],["wall","wall-centerline",[283.575,187.57499999999996,284.425,251.09166666666664]],["wall",null,[280.5083333333333,289.84166666666664,287.4916666666667,615.4916666666668]],["wall","wall-centerline",[283.575,290.2416666666666,284.425,615.0916666666667]],["wall",null,[600.5083333333332,192.5083333333333,607.4916666666668,615.4916666666668]],["wall","wall-centerline",[603.575,192.90833333333327,604.425,615.0916666666667]],["wall",null,[280.5083333333333,613.8416666666667,299.825,620.825]],["wall","wall-centerline",[280.9083333333333,616.9083333333334,299.425,617.7583333333333]],["wall",null,[381.5083333333334,613.8416666666667,409.825,620.825]],["wall","wall-centerline",[381.90833333333336,616.9083333333334,409.425,617.7583333333333]],["wall",null,[481.5083333333333,613.8416666666667,506.4916666666667,620.825]],["wall","wall-centerline",[481.9083333333333,616.9083333333334,506.0916666666667,617.7583333333333]],["wall",null,[588.175,613.8416666666667,607.4916666666668,620.825]],["wall","wall-centerline",[588.575,616.9083333333334,607.0916666666667,617.7583333333333]],["wall",null,[285.8416666666667,364.175,321.4916666666667,370.4916666666666]],["wall","wall-centerline",[286.2416666666667,366.9083333333333,321.0916666666667,367.7583333333333]],["wall",null,[419.84166666666664,364.175,526.4916666666668,370.4916666666666]],["wall","wall-centerline",[420.2416666666666,366.9083333333333,526.0916666666667,367.7583333333333]],["wall",null,[571.5083333333333,364.175,602.1583333333333,370.4916666666666]],["wall","wall-centerline",[571.9083333333334,366.9083333333333,601.7583333333332,367.7583333333333]],["D01","opening-jamb",[408.1,613.3666666666667,409.9,621.3000000000001]],["D01","opening-jamb",[481.43333333333334,613.3666666666667,483.2333333333333,621.3000000000001]],["D01","sliding-track",[408.442,617.6086666666667,482.8913333333333,618.7246666666667]],["D01","sliding-track",[408.442,615.942,482.8913333333333,617.058]],["D01","sliding-panel",[408.1,616.6666666666666,447.9,619.6666666666666]],["D01","sliding-panel",[443.4333333333334,615,483.2333333333333,618]],["D01","sliding-motion",[420.1573333333333,617.5906666666667,440.376,618.7426666666668]],["D01","sliding-motion",[420.1573333333333,615.9906666666667,424.6426666666666,618.7426666666668]],["D01","sliding-motion",[420.1573333333333,617.5906666666667,424.6426666666666,620.3426666666667]],["D01","sliding-motion",[450.9573333333333,615.924,471.176,617.076]],["D01","sliding-motion",[466.69066666666663,615.924,471.176,618.676]],["D01","sliding-motion",[466.69066666666663,614.324,471.176,617.076]],["W01","opening-jamb",[298.1,613.3666666666667,299.9,621.3000000000001]],["W01","opening-jamb",[381.4333333333334,613.3666666666667,383.23333333333335,621.3000000000001]],["W01","window-glazing",[298.4,615.9,382.9333333333334,617.1]],["W01","window-glazing",[298.1,616.4333333333334,383.23333333333335,618.2333333333333]],["W01","window-glazing",[298.4,617.5666666666667,382.9333333333334,618.7666666666668]],["W02","opening-jamb",[504.7666666666667,613.3666666666667,506.56666666666666,621.3000000000001]],["W02","opening-jamb",[588.1,613.3666666666667,589.9,621.3000000000001]],["W02","window-glazing",[505.06666666666666,615.9,589.6,617.1]],["W02","window-glazing",[504.7666666666667,616.4333333333334,589.9,618.2333333333333]],["W02","window-glazing",[505.06666666666666,617.5666666666667,589.6,618.7666666666668]],["D02","opening-jamb",[280.03333333333336,249.76666666666662,287.96666666666664,251.56666666666663]],["D02","opening-jamb",[280.03333333333336,289.76666666666665,287.96666666666664,291.5666666666666]],["D02","sliding-track",[282.6086666666667,250.10866666666664,283.7246666666667,291.2246666666666]],["D02","sliding-track",[284.2753333333333,250.10866666666664,285.3913333333333,291.2246666666666]],["D02","sliding-panel",[281.6666666666667,249.76666666666662,284.66666666666663,272.9]],["D02","sliding-panel",[283.33333333333337,268.43333333333334,286.3333333333333,291.5666666666666]],["D02","sliding-motion",[282.59066666666666,256.4906666666666,283.7426666666667,268.04266666666666]],["D02","sliding-motion",[282.59066666666666,256.4906666666666,285.3426666666667,260.976]],["D02","sliding-motion",[280.99066666666664,256.4906666666666,283.7426666666667,260.976]],["D02","sliding-motion",[284.2573333333333,273.2906666666666,285.40933333333334,284.8426666666667]],["D02","sliding-motion",[282.6573333333333,280.35733333333326,285.40933333333334,284.8426666666667]],["D02","sliding-motion",[284.2573333333333,280.35733333333326,287.00933333333336,284.8426666666667]],["W03","opening-jamb",[319.7666666666667,363.7,321.56666666666666,370.9666666666666]],["W03","opening-jamb",[419.76666666666665,363.7,421.5666666666666,370.9666666666666]],["W03","window-glazing",[320.06666666666666,365.8999999999999,421.26666666666665,367.09999999999997]],["W03","window-glazing",[319.7666666666667,366.43333333333334,421.5666666666666,368.2333333333333]],["W03","window-glazing",[320.06666666666666,367.5666666666666,421.26666666666665,368.76666666666665]],["P01","opening-jamb",[524.7666666666668,363.7,526.5666666666667,370.9666666666666]],["P01","opening-jamb",[571.4333333333334,363.7,573.2333333333333,370.9666666666666]],["P01","passage-label",[524.9,336.38,573.1,364.28]]];
// These 64 conservative wall/opening source stroke envelopes were independently
// extracted from the exact SVG. Source SHA guards all unsupported shape drift.
const esc=(s:string)=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const assert=(ok:unknown,issue:string)=>{if(!ok)throw Error(issue);};
const fail=(issue:string)=>({ok:false as const,issue,referencePairComplete:false as const,wholeDrawingSetComplete:false as const,physicalAdmission:false as const});
const once=(s:string,p:string)=>p.length>0&&s.indexOf(p)>=0&&s.indexOf(p)===s.lastIndexOf(p);
const near=(a:number,b:number)=>Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<1e-9;
const eqPoint=(a:Point,b:Point)=>near(a[0],b[0])&&near(a[1],b[1]);
const span=(a:Point,b:Point):Box=>[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[0],b[0]),Math.max(a[1],b[1])];
const gap=(a:Box,b:Box)=>Math.hypot(Math.max(a[0]-b[2],b[0]-a[2],0),Math.max(a[1]-b[3],b[1]-a[3],0));
const points=(p:Point)=>p.join(' ');
const width=(s:string,fs:number)=>[...s].reduce((n,c)=>n+(c===' '?.5:1),0)*fs;
const mm=(n:number)=>{const v=Math.round(n*10000);assert(Number.isFinite(n)&&Math.abs(n*10000-v)<1e-7,'source-mm-unconfirmed');return(v/10).toFixed(v%10===0?0:1);};
function group(s:string,prefix:string){
 const lines=s.split('\n'),idx=lines.flatMap((a,i)=>a.startsWith(prefix)?[i]:[]);
 assert(idx.length===1,'group-anchor-hold:'+prefix);const at=idx[0]!;let depth=0;
 for(let i=at;i<lines.length;i++){for(const a of lines[i]!.matchAll(/<g(?:\s[^>]*|)>|<\/g>/g)){depth+=a[0]==='</g>'?-1:1;assert(depth>=0,'group-depth-hold');}if(depth===0)return lines.slice(at,i+1).join('\n');}
 throw Error('group-unclosed');
}
function line(s:string,prefix:string){
 const xs=s.split('\n').filter(x=>x.startsWith(prefix));assert(xs.length===1,'line-anchor-hold:'+prefix);return xs[0]!;
}
function replaceAllExact(s:string,edits:readonly [string,string][]){
 let out=s;
 for(const [a,b]of edits){assert(once(out,a)&&!out.includes(b),'primary-edit-anchor-hold');out=out.replace(a,()=>b);}
 let inverse=out;
 for(const [a,b]of [...edits].reverse()){assert(once(inverse,b),'primary-inverse-anchor-hold');inverse=inverse.replace(b,()=>a);}
 assert(inverse===s,'primary-inverse-hold');return out;
}
type Placed={mark:Mark;anchor:Point;end:Point;card:Box;direction:Point;leaderLength:number;otherGeometryClearance:number;targetAfter6Clearance:number;cardPhysicalClearance:number};
function place(mark:Mark,a:Point,z:Point):Placed{
 const anchor:Point=[(a[0]+z[0])/2,(a[1]+z[1])/2],direction=directions[mark];
 const c:Point=[anchor[0]+direction[0]*36,anchor[1]+direction[1]*36];
 const card:Box=[c[0]-24,c[1]-12.5,c[0]+24,c[1]+12.5],half=direction[0]?24:12.5;
 const end:Point=[c[0]-direction[0]*half,c[1]-direction[1]*half],lead=span(anchor,end);
 const targetAfter=span([anchor[0]+direction[0]*6,anchor[1]+direction[1]*6],end);
 const otherGeometryClearance=Math.min(...blockers.filter(x=>x[0]!==mark).map(x=>gap(lead,x[2])));
 const targetAfter6Clearance=Math.min(...blockers.filter(x=>x[0]===mark).map(x=>gap(targetAfter,x[2])));
 const cardPhysicalClearance=Math.min(...blockers.map(x=>gap(card,x[2])));
 assert(otherGeometryClearance>=4&&targetAfter6Clearance>=2&&cardPhysicalClearance>=4,'mark-clearance-hold:'+mark);
 assert(card[0]>=288&&card[2]<=600&&card[1]>=194.66666666666663&&card[3]<=613.3333333333334,'mark-outside-sheet-plan');
 return{mark,anchor,end,card,direction,leaderLength:Math.hypot(anchor[0]-end[0],anchor[1]-end[1]),otherGeometryClearance,targetAfter6Clearance,cardPhysicalClearance};
}
export async function buildMugiSixOpeningReferenceV1(sourceSvg:string,parsedNativeRaw:string){
 try{
  if(await recoverySha(sourceSvg)!==SOURCE||await recoverySha(parsedNativeRaw)!==NATIVE)return fail('exact-source-svg-and-native-required');
  const doc=parseDocument(parsedNativeRaw);if(!doc)return fail('native-parse-hold');
  const before=captureCanonicalDocument(doc),scene=walkthroughSourceCanonicalV1(doc);
  if(!before||scene===null||await recoverySha(before.canonicalText)!==CANONICAL||await recoverySha(scene)!==HISTORICAL_SCENE_CANONICAL)return fail('canonical-source-profile-hold');
  assert(doc.project.id==='fictional-bakery-mugi-20261227'&&doc.levels.length===1&&doc.levels[0]!.id==='level_ground'&&doc.openings.length===6&&doc.walls.length===5&&doc.fixtures.length===30,'native-scope-hold');
  assert(sourceSvg.includes('data-scale-mode="jis" data-scale-denominator="100" ')&&sourceSvg.includes('data-drafting-profile="reference-only"'),'source-scale-hold');
  const wg=group(sourceSvg,'<g id="walls"'),og=group(sourceSvg,'<g id="openings"'),legacyLeaders=group(sourceSvg,'<g id="opening-tag-leaders"'),legacyTags=group(sourceSvg,'<g id="opening-tags"');
  const sourceTable=group(sourceSvg,'<g id="zone-schedule"'),dims=group(sourceSvg,'<g data-role="overall-dimensions"'),scaleBar=group(sourceSvg,'<g data-role="scale-bar"');
  assert([...legacyLeaders.matchAll(/data-role="opening-tag-leader" data-opening-tag-leader="([^"]+)"/g)].map(x=>x[1]).join('|')===MARKS.join('|'),'legacy-leader-count-hold');
  assert([...legacyTags.matchAll(/data-role="opening-tag" data-opening-tag="([^"]+)"/g)].map(x=>x[1]).join('|')===MARKS.join('|'),'legacy-tag-count-hold');
  assert([...sourceTable.matchAll(/data-opening-schedule-row="([^"]+)"/g)].map(x=>x[1]).join('|')===MARKS.join('|'),'source-table-six-hold');
  const rows=[];
  for(const mark of MARKS){
   const found=[...og.matchAll(/<g data-opening-id="([^"]+)"[^>]*data-opening-mark="([^"]+)"[^>]*>/g)].filter(x=>x[2]===mark);
   assert(found.length===1,'mark-source-id-hold');const id=found[0]![1]!;
   const o=doc.openings.find(x=>x.id===id),wall=doc.walls.find(w=>w.id===o?.hostWallId);
   if(!o||!wall||wall.levelId!=='level_ground')throw Error('opening-host-hold');
   const raw=group(og,'<g data-opening-id="'+id+'"'),start=found[0]![0],gapRaw=raw.match(/<line data-role="opening-gap" x1="([^"]+)" y1="([^"]+)" x2="([^"]+)" y2="([^"]+)"/);
   if(!gapRaw)throw Error('opening-gap-hold');
   const a:Point=[+gapRaw[1]!,+gapRaw[2]!],z:Point=[+gapRaw[3]!,+gapRaw[4]!];
   const dx=wall.end.x-wall.start.x,dy=wall.end.y-wall.start.y,length=Math.hypot(dx,dy);
   assert(length>0&&o.offset>=o.width/2&&o.offset+o.width/2<=length+1e-9,'opening-host-range-hold');
   const project=(v:number):Point=>[284+(wall.start.x+dx/length*v)*(100/3),190.66666666666663+(wall.start.y+dy/length*v)*(100/3)];
   assert(eqPoint(a,project(o.offset-o.width/2))&&eqPoint(z,project(o.offset+o.width/2)),'opening-native-to-raw-gap-hold:'+mark);
   let label:string,normalizedLeaves:number;
   if(o.kind==='door'&&o.operation==='sliding'&&o.leafCount===2){label='扉・引違い';normalizedLeaves=2;}
   else if(o.kind==='window'&&o.operation==='fixed'){label='窓・固定';normalizedLeaves=0;}
   else if(o.kind==='passage'&&o.operation==='none'){label='通路・開口';normalizedLeaves=0;}
   else throw Error('opening-operation-unknown:'+mark);
   assert(start.includes('data-opening-kind="'+o.kind+'"')&&start.includes('data-operation="'+o.operation+'"')&&start.includes('data-leaf-count="'+normalizedLeaves+'"'),'raw-operation-hold');
   assert(o.name.trim()&&wall.name.trim(),'source-name-hold');
   const rawVariant=start.match(/data-opening-variant="([^"]+)"/)?.[1],rawToward=start.match(/data-opens-toward="([^"]+)"/)?.[1],rawHanding=start.match(/data-handing="([^"]+)"/)?.[1];
   assert(rawVariant&&rawToward&&rawHanding,'normalized-raw-opening-semantics-hold');
   const values={width:mm(o.width),height:mm(o.height),offset:mm(o.offset),sill:mm(o.sillHeight),hostX:mm(wall.start.x),hostY:mm(wall.start.y)};
   const printed=[o.name,label+'　開口 '+values.width+'×'+values.height,'壁始点→中心 '+values.offset+'　下端SL '+values.sill,'壁：'+wall.name+'　始点 '+values.hostX+', '+values.hostY];
   assert(printed.every((x,i)=>!/[\r\n\t]/.test(x)&&width(x,16)<=(i===0?370:420)),'row-width-hold:'+mark);
   const placed=place(mark,a,z);
   rows.push({...placed,openingId:id,hostWallId:wall.id,sourceName:o.name,sourceWallName:wall.name,hostStart:wall.start,hostEnd:wall.end,authoredKind:o.kind,authoredOperation:o.operation,authoredLeafCount:o.leafCount??null,normalizedLeafCount:normalizedLeaves,normalizedRawVariant:rawVariant,normalizedRawOpensToward:rawToward,normalizedRawHanding:rawHanding,sourceHanding:o.handing,authoredOpensToward:o.opensToward??null,sourceGap:[a,z],values,printed});
  }
  for(const [i,a]of rows.entries())for(const z of rows.slice(i+1)){
   const al=span(a.anchor,a.end),zl=span(z.anchor,z.end);
   assert(Math.min(gap(a.card,z.card),gap(al,z.card),gap(zl,a.card),gap(al,zl))>=4,'mark-pairwise-overlap-hold');
  }
  assert(near(rows.reduce((n,r)=>n+r.leaderLength,0),129.5),'leader-total-hold');
  const detailNumber='FP-01-O01';
  const sourceInfo={projectId:doc.project.id,levelId:'level_ground',revision:doc.updatedAt,documentSHA256:CANONICAL,documentCanonicalProfile:'full-native-v4-canonical-json',historicalSceneSHA256:HISTORICAL_SCENE_CANONICAL,historicalSceneCanonicalProfile:'native-v4-scene-no-view-time-sha256-v1',parsedNativeSHA256:NATIVE,compactSourceSvgSHA256:SOURCE};
  const cross='<g data-role="mugi-six-opening-detail-cross-reference"><rect x="248" y="759" width="392" height="33" rx="4" fill="#fffef9" stroke="#75877f"/><text x="444" y="776" text-anchor="middle" dominant-baseline="central" font-size="14" font-weight="bold" fill="#29473f">建具位置・仕様：別図 FP-01-O01（全6件）</text></g>';
  assert(width('建具位置・仕様：別図 FP-01-O01（全6件）',14)<=372,'crossref-width-hold');
  const primaryEdits:[string,string][]=[
   [legacyLeaders,'<g data-role="mugi-opening-leaders-in-detail-reference"><title>登録建具6件の引出線は別図 FP-01-O01</title></g>'],
   [legacyTags,cross],
   ['data-drawing-profile="'+OLD_PROFILE+'"','data-drawing-profile="'+PROFILE+'-primary" data-opening-reference-source-svg-sha256="'+SOURCE+'" data-reference-detail-number="'+detailNumber+'"'],
   ['data-drawing-identity="'+OLD_ID+'"','data-drawing-identity="'+OLD_ID+':'+PROFILE+'-primary" data-reference-source-drawing-identity="'+OLD_ID+'"'],
  ];
  const primary=replaceAllExact(sourceSvg,primaryEdits);
  assert(primary.includes(og)&&primary.includes(wg)&&primary.includes(sourceTable)&&primary.includes(dims),'primary-physical-or-table-hold');
  const defs=sourceSvg.match(/<defs>\n[\s\S]*?\n<\/defs>/)?.[0];if(!defs)throw Error('source-defs-hold');
  const poly=line(sourceSvg,'<path data-role="footprint-floor"'),frontKnock=line(sourceSvg,'<rect data-role="frontage-dimension-knockout"'),front=line(sourceSvg,'<text data-role="frontage-dimension"'),depth=line(sourceSvg,'<text data-role="depth-dimension"');
  const detailInfo={profile:PROFILE,source:sourceInfo,primaryNumber:'FP-01',detailNumber,scale:'1:100',rows,geometrySource:'exact source walls/openings/footprint/overall dimensions/scale groups',rawOpeningAnnotationMetadataHistorical:true,newMarkPlacementClearancesSeparate:true,notOrdinaryExport:true,physicalAdmission:false,jisCertification:false,wholeDrawingSetComplete:false};
  const t=(x:number,y:number,v:string,fs=16,bold=false)=>'<text x="'+x+'" y="'+y+'" font-size="'+fs+'" fill="#34413c"'+(bold?' font-weight="bold"':'')+'>'+esc(v)+'</text>';
  const panel=['<g id="mugi-six-opening-detail-panel" data-row-count="6"><rect x="854" y="70" width="476" height="706" rx="8" fill="#fff" stroke="#aeb7b4"/>',t(874,102,'建具位置・仕様',18,true),'<text x="1308" y="102" text-anchor="end" font-size="14" fill="#52665e">全6件</text>',t(874,126,'単位 mm ／ 幅×高さ ／ 壁始点からの位置',14),'<line x1="874" y1="136" x2="1310" y2="136" stroke="#d4dad7"/>'];
  for(const [i,r]of rows.entries()){
   const y=145+i*96;assert(y+88<=713,'detail-row-bounds-hold');
   panel.push('<g data-opening-detail-row="'+r.mark+'" data-opening-id="'+esc(r.openingId)+'" data-host-wall-id="'+esc(r.hostWallId)+'" data-source-width-mm="'+r.values.width+'" data-source-height-mm="'+r.values.height+'" data-source-wall-start-to-center-mm="'+r.values.offset+'" data-source-sill-mm="'+r.values.sill+'" data-source-operation="'+r.authoredOperation+'" data-row-top="'+y+'" data-row-bottom="'+(y+88)+'">',
    '<rect x="868" y="'+y+'" width="448" height="88" rx="5" fill="'+(i%2===0?'#f7faf9':'#fff')+'" stroke="#d4dad7"/>',
    '<rect x="880" y="'+(y+7)+'" width="44" height="24" rx="3" fill="#29473f"/>',
    '<text x="902" y="'+(y+20)+'" text-anchor="middle" dominant-baseline="central" font-size="14" font-weight="bold" fill="#fffef9">'+r.mark+'</text>',
    t(936,y+24,r.printed[0]!,16,true),t(882,y+44,r.printed[1]!),t(882,y+63,r.printed[2]!),t(882,y+82,r.printed[3]!),'</g>');
  }
  panel.push('<line x1="874" y1="727" x2="1310" y2="727" stroke="#d4dad7"/>',t(874,749,'什器・ゾーン・天井・ファサード注記は主図 FP-01',14,true),t(874,767,'下端SL・壁始点は設計値（施工未確認）',14),'</g>');
  assert(width('什器・ゾーン・天井・ファサード注記は主図 FP-01',14)<=436,'detail-footer-width-hold');
  const labels=['<g id="mugi-six-opening-detail-marks">'];
  for(const r of rows){
   const d='M '+points(r.anchor)+' L '+points(r.end),x=r.card[0],y=r.card[1];
   // No white leader knockout: target gap stroke remains visible, reference
   // stroke starts at the actual center and leaves target geometry within 6px.
   labels.push('<path data-role="detail-opening-leader" data-mark="'+r.mark+'" d="'+d+'" fill="none" stroke="#5c746b" stroke-width="1.25" stroke-linecap="round"/>',
   '<g data-role="detail-opening-mark" data-mark="'+r.mark+'" data-opening-id="'+esc(r.openingId)+'" data-host-wall-id="'+esc(r.hostWallId)+'"><rect x="'+x+'" y="'+y+'" width="48" height="25" rx="4" fill="#fffef9" stroke="#5c746b"/><text x="'+(x+24)+'" y="'+(y+13)+'" text-anchor="middle" dominant-baseline="central" font-size="14" font-weight="bold" fill="#29473f">'+r.mark+'</text></g>');
  }
  labels.push('</g>');
  const detail=[
   '<svg xmlns="http://www.w3.org/2000/svg" width="420mm" height="297mm" viewBox="0 0 1400 990" font-family="\'Hiragino Sans\',\'Yu Gothic UI\',Meiryo,sans-serif" data-drafting-profile="reference-only" data-drawing-profile="'+PROFILE+'-detail" data-drawing-number="'+detailNumber+'" data-parent-drawing-number="FP-01" data-source-document-sha256="'+CANONICAL+'" data-source-svg-sha256="'+SOURCE+'" data-scale-mode="jis" data-scale-denominator="100" data-drawing-set-complete="false">',
   '<title>'+esc(doc.project.name)+' 建具位置参照図</title>','<desc>登録建具6件・主図FP-01と併用する初期検討資料。施工・申請用途不可。</desc>',
   '<metadata data-role="mugi-six-opening-detail-contract">'+esc(JSON.stringify(detailInfo))+'</metadata>',defs,
   '<rect x="0" y="0" width="1400" height="990" fill="#fcfbf7"/>',
   t(80,88,'建具位置参照図（登録6件）',24,true),t(80,113,'別図 FP-01-O01 ／ 主図 FP-01 と併用',16),t(80,136,'尺度 1:100（A3 100%）・開口位置は設計値',14),
   poly,wg,og,labels.join('\n'),dims,frontKnock,front,depth,scaleBar,panel.join('\n'),
   '<rect x="70" y="858" width="1260" height="120" fill="#fff" stroke="#36454a"/>',
   t(90,893,doc.project.name,24,true),t(90,922,'対象階：1階　登録建具6件　単位 mm　尺度1:100',16),
   t(90,949,'主図 FP-01 と併用（施工・申請用途不可）',16,true),
   '<text x="1310" y="922" text-anchor="end" font-size="14" fill="#52665e">図番 FP-01-O01 ／ 初期検討用参考</text>','</svg>',
  ].join('\n');
  assert(detail.includes(wg)&&detail.includes(og)&&detail.includes(dims)&&detail.includes(scaleBar)&&!detail.includes('id="fixtures"')&&!detail.includes('id="ceilings"'),'detail-role-hold');
  const [primarySHA,detailSHA]=await Promise.all([recoverySha(primary),recoverySha(detail)]),after=captureCanonicalDocument(doc);
  assert(after&&after.canonicalText===before.canonicalText&&after.ownShapeText===before.ownShapeText&&walkthroughSourceCanonicalV1(doc)===scene,'source-changed');
  return {ok:true as const,primarySvg:primary,detailSvg:detail,manifest:{...detailInfo,primaryEdits,files:[{name:'FP-01.svg',sha256:primarySHA,bytes:new TextEncoder().encode(primary).length},{name:'FP-01-O01.svg',sha256:detailSHA,bytes:new TextEncoder().encode(detail).length}],referencePairComplete:true,wholeDrawingSetComplete:false},referencePairComplete:true as const,wholeDrawingSetComplete:false as const,physicalAdmission:false as const,publicExport:false as const};
 }catch(e){return fail(e instanceof Error?e.message:'six-opening-reference-hold');}
}
