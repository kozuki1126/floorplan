import type {FloorplanDocument,Opening,Point} from '../types';
import {captureCanonicalDocument,recoverySha} from './a3RecoveryCanonicalSource';
import {buildOpeningPlanGeometry,splitWallAtOpenings,type OpeningPlanGeometry} from './openingGeometry2D';

/** Private reference-only pilot. Native wall/host geometry is the authority; this
 * independent sheet never substitutes an ordinary plan, ZIP, PDF or construction drawing. */
const PROFILE='generic-opening-detail-reference-v1';
type Vec=readonly[number,number];type Box=readonly[number,number,number,number];
type Primitive={owner:string;role:string;points:Vec[];closed:boolean;stroke:number};
type Row={mark:string;openingId:string;hostWallId:string;name:string;wallName:string;hostStart:Vec;hostEnd:Vec;kind:Opening['kind'];sourceOperation:Opening['operation'];sourceLeafCount:1|2|null;sourceOpensToward:Opening['opensToward']|null;sourceHanding:Opening['handing'];symbolLeafCount:0|1|2;symbolOpensToward:string;symbolVariant:string;widthMm:string;heightMm:string;offsetMm:string;sillMm:string;anchor:Vec;gap:readonly[Vec,Vec];normal:Vec;tangent:Vec;lines:readonly string[]};
type Placement={mark:string;anchor:Vec;end:Vec;card:Box;leaderLength:number;otherClearance:number;targetAfter6Clearance:number;cardClearance:number;candidateIndex:number};
const assert=(ok:unknown,why:string)=>{if(!ok)throw Error(why)};
const fail=(issue:string)=>({ok:false as const,issue,referenceSheetComplete:false as const,drawingSetComplete:false as const,physicalAdmission:false as const});
const finite=(n:number)=>Number.isFinite(n);
const near=(a:number,b:number)=>finite(a)&&finite(b)&&Math.abs(a-b)<=1e-9;
const mm=(n:number)=>{const q=Math.round(n*10000);assert(finite(n)&&Math.abs(n*10000-q)<1e-7,'source-decimal-mm-hold');return(q/10).toFixed(q%10===0?0:1)};
const pt=(p:Point):Vec=>[p.x,p.y];
const sub=(a:Vec,b:Vec):Vec=>[a[0]-b[0],a[1]-b[1]];
const add=(a:Vec,b:Vec,k=1):Vec=>[a[0]+b[0]*k,a[1]+b[1]*k];
const length=(v:Vec)=>Math.hypot(...v);
const uniq=(xs:string[])=>xs.length===new Set(xs).size;
const box=(ps:readonly Vec[],pad=0):Box=>[Math.min(...ps.map(p=>p[0]))-pad,Math.min(...ps.map(p=>p[1]))-pad,Math.max(...ps.map(p=>p[0]))+pad,Math.max(...ps.map(p=>p[1]))+pad];
const dist=(a:Box,b:Box)=>Math.hypot(Math.max(a[0]-b[2],b[0]-a[2],0),Math.max(a[1]-b[3],b[1]-a[3],0));
const inside=(a:Box,b:Box)=>a[0]>=b[0]&&a[1]>=b[1]&&a[2]<=b[2]&&a[3]<=b[3];
const escape=(s:string)=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;');
const textWidth=(s:string,px:number)=>[...s].reduce((n,c)=>n+(/^[\x20-\x7e]$/.test(c)?.72:1),0)*px;
const LABELS:Record<Opening['operation'],string>={'swing-in':'開き（内）','swing-out':'開き（外）',sliding:'引戸',fixed:'固定',none:'開口'};
const PLAN:Box=[78,180,790,760];const CARD_W=48,CARD_H=25;
const makeBox=(c:Vec):Box=>[c[0]-24,c[1]-12.5,c[0]+24,c[1]+12.5];

function placeCards(rows:readonly Row[],primitives:readonly Primitive[],bounds:Box):Placement[]{
 const blockers=primitives.map(p=>({owner:p.owner,b:box(p.points,p.stroke/2)}));
 const byRow=rows.map(r=>{
  const candidates:Placement[]=[];
  let idx=0;
  for(const offset of [36,48,60,72,84,96])for(const sign of [1,-1]){
   // Pure normal-axis leaders only. This deliberately conservative pilot cannot
   // certify a general angled line/shape collision from bounding boxes.
   const n:Vec=[r.normal[0]*sign,r.normal[1]*sign],c=add(r.anchor,n,offset),card=makeBox(c);
   const half=Math.abs(n[0])>.999?CARD_W/2:CARD_H/2,end=add(c,n,-half),l=length(sub(end,r.anchor)),i=idx++;
   if(!inside(card,bounds)||l<=6||l>=240)continue;
   const lead=box([r.anchor,end],.625),after=box([add(r.anchor,n,6),end],.625);
   const others=Math.min(Infinity,...blockers.filter(x=>x.owner!==r.openingId).map(x=>dist(lead,x.b)));
   const own=Math.min(Infinity,...blockers.filter(x=>x.owner===r.openingId).map(x=>dist(after,x.b)));
   const clear=Math.min(Infinity,...blockers.map(x=>dist(card,x.b)));
   if(others>=4&&own>=2&&clear>=4)candidates.push({mark:r.mark,anchor:r.anchor,end,card,leaderLength:l,otherClearance:others,targetAfter6Clearance:own,cardClearance:clear,candidateIndex:i});
  }
  return candidates.sort((a,b)=>a.leaderLength-b.leaderLength||a.candidateIndex-b.candidateIndex);
 });
 assert(byRow.every(x=>x.length>0),'reference-card-no-local-candidate');
 const chosen:Placement[]=[];let visits=0;
 const fit=(a:Placement,b:Placement)=>{
  const al=box([a.anchor,a.end],.625),bl=box([b.anchor,b.end],.625);
  return Math.min(dist(a.card,b.card),dist(al,b.card),dist(bl,a.card),dist(al,bl))>=4;
 };
 function solve(i:number):boolean{
  if(++visits>250000)throw Error('reference-card-search-budget');
  if(i===rows.length)return true;
  for(const c of byRow[i]!)if(chosen.every(p=>fit(c,p))){chosen.push(c);if(solve(i+1))return true;chosen.pop()}
  return false;
 }
 assert(solve(0),'reference-card-pairwise-hold');return chosen;
}

export function inspectGenericOpeningReferenceSourceV1(doc:FloorplanDocument,levelId:string){
 const snapshot=captureCanonicalDocument(doc);
 if(!snapshot)return fail('canonical-source-hold');
 try{
  assert(doc.levels.length===1&&doc.levels[0]!.id===levelId&&doc.verticalConnections.length===0&&doc.underlays.length===0&&doc.ceilings.length<=1,'level-scope-hold');
  assert(doc.openings.length>=1&&doc.openings.length<=6&&doc.walls.length>0&&doc.walls.length<=40&&uniq(doc.openings.map(o=>o.id))&&uniq(doc.walls.map(w=>w.id)),'source-scope-hold');
  const hosts=new Map(doc.walls.map(w=>[w.id,w]));
  for(const w of doc.walls){
   assert(w.levelId===levelId&&w.name.trim()&&w.thickness>0&&w.height>0&&[w.start.x,w.start.y,w.end.x,w.end.y,w.thickness,w.height,w.baseOffset].every(finite),'wall-source-hold');
   const v=sub(pt(w.end),pt(w.start));assert(length(v)>0&&(near(v[0],0)||near(v[1],0)),'axis-aligned-host-pilot-hold');
  }
  const wallCorners=doc.walls.flatMap(w=>[pt(w.start),pt(w.end)]);const model=box(wallCorners);const w=model[2]-model[0],h=model[3]-model[1];
  // Real A3 420 x 297 mm / 1400 x 990. Prefer 1:50 where it fits, otherwise 1:100.
  const scaleDenominator=[50,100].find(n=>(w*1000/n*1400/420)<=PLAN[2]-PLAN[0]-80&&(h*1000/n*1400/420)<=PLAN[3]-PLAN[1]-80);
  if(!scaleDenominator)throw Error('scale-fit-hold');
  const scale=1000/scaleDenominator*1400/420,cx=(PLAN[0]+PLAN[2])/2,cy=(PLAN[1]+PLAN[3])/2;
  const origin:Vec=[cx-(model[0]+model[2])/2*scale,cy-(model[1]+model[3])/2*scale];
  const proj=(p:Point):Vec=>[origin[0]+p.x*scale,origin[1]+p.y*scale];
  const primitives:Primitive[]=[];
  const prim=(owner:string,role:string,points:Point[],closed=false,stroke=.85)=>{
   assert(points.length>=2&&points.every(p=>finite(p.x)&&finite(p.y)),'primitive-hold');
   primitives.push({owner,role,points:points.map(proj),closed,stroke});
  };
  const counters={door:0,window:0,passage:0},rows:Row[]=[];
  const geometries=new Map<string,OpeningPlanGeometry>();
  for(const o of doc.openings){
   const host=hosts.get(o.hostWallId);if(!host||host.levelId!==levelId)throw Error('registered-host-hold');
   assert(o.name.trim()&&[o.width,o.height,o.offset,o.sillHeight].every(finite)&&o.width>0&&o.height>0&&o.offset>=o.width/2&&o.sillHeight>=0&&o.sillHeight+o.height<=host.height+1e-9,'opening-dimension-hold');
   assert(o.operation in LABELS&&((o.kind==='door'&&['sliding','swing-in','swing-out'].includes(o.operation))||(o.kind==='window'&&['fixed','sliding'].includes(o.operation))||(o.kind==='passage'&&o.operation==='none')),'source-operation-hold');
   assert(o.leafCount===undefined||o.leafCount===1||o.leafCount===2,'source-leaf-hold');
   assert(o.opensToward===undefined||o.opensToward==='positive-normal'||o.opensToward==='negative-normal','source-direction-hold');
   assert(o.handing==='left'||o.handing==='right','source-handing-hold');
   const g=buildOpeningPlanGeometry(host,o);if(!g)throw Error('opening-geometry-hold');
   assert(near(g.placement.placedWidthM,o.width)&&near(g.placement.centerOffsetM,o.offset)&&o.offset+o.width/2<=g.placement.frame.lengthM+1e-9,'source-clamp-hold');
   const mark=({door:'D',window:'W',passage:'P'}[o.kind])+String(++counters[o.kind]).padStart(2,'0');
   const widthMm=mm(o.width),heightMm=mm(o.height),offsetMm=mm(o.offset),sillMm=mm(o.sillHeight);
   const role=o.kind==='door'?'扉':o.kind==='window'?'窓':'通路';
   const leaf=o.kind==='door'?(o.leafCount===undefined?'枚数未確認':String(o.leafCount)+'枚'):'';
   const direction=o.kind==='door'&&(o.operation==='swing-in'||o.operation==='swing-out')?(o.opensToward===undefined?'方向未確認':o.opensToward==='positive-normal'?'壁左法線側':'壁右法線側'):'';
   const lines=[o.name,role+'・'+LABELS[o.operation]+' '+leaf+' 開口 '+widthMm+'×'+heightMm,'壁始点→中心 '+offsetMm+'　下端SL '+sillMm,'壁：'+host.name,'始点 '+mm(host.start.x)+', '+mm(host.start.y)+(direction?'　'+direction:'')];
   assert(lines.every((s,i)=>!/[\r\n\t]/.test(s)&&textWidth(s,16)<=(i===0?365:420)),'row-text-width-hold');
   const row:Row={mark,openingId:o.id,hostWallId:host.id,name:o.name,wallName:host.name,hostStart:pt(host.start),hostEnd:pt(host.end),kind:o.kind,sourceOperation:o.operation,sourceLeafCount:o.leafCount??null,sourceOpensToward:o.opensToward??null,sourceHanding:o.handing,symbolLeafCount:g.semantics.leafCount,symbolOpensToward:g.semantics.opensToward,symbolVariant:g.semantics.variant,widthMm,heightMm,offsetMm,sillMm,anchor:proj(g.placement.center),gap:[proj(g.placement.start),proj(g.placement.end)],normal:pt(g.placement.frame.normal),tangent:pt(g.placement.frame.tangent),lines};
   rows.push(row);geometries.set(o.id,g);
   // The wall cut itself is nominal, conventional geometry. Unknown leaf/direction
   // never gets a physical swing assertion; only safe explicit symbol primitives.
   for(const j of g.jambBodies)prim(o.id,j.role,j.outline,true,.9);
   if(o.kind==='window')for(const s of g.glazingLines)prim(o.id,s.role,[s.start,s.end],false,1);
   if(o.kind==='door'&&o.operation==='sliding'&&o.leafCount!==undefined){
    for(const s of g.slidingTracks)prim(o.id,s.role,[s.start,s.end],false,.75);
    for(const s of g.slidingPanels)prim(o.id,s.role,s.outline,true,.9);
   }
   if(o.kind==='door'&&(o.operation==='swing-in'||o.operation==='swing-out')&&o.leafCount!==undefined&&o.opensToward!==undefined){
    for(const b of g.leafBodies)prim(o.id,b.role,b.outline,true,.9);
    for(const b of g.swingArcs)prim(o.id,b.role,b.points,false,.75);
   }
   // Explicit geometric gap witness retained in metadata, not a false wall closure.
  }
  for(const wall of doc.walls){
   const openings=doc.openings.filter(o=>o.hostWallId===wall.id);
   const s=splitWallAtOpenings(wall,openings);if(!s)throw Error('wall-split-hold');
   assert(s.cuts.length===openings.length&&s.cuts.every(c=>c.openingIds.length===1),'wall-cut-merge-hold');
   for(const cut of s.cuts){const g=geometries.get(cut.openingIds[0]!);assert(g&&near(cut.startOffsetM,g.placement.startOffsetM)&&near(cut.endOffsetM,g.placement.endOffsetM),'wall-cut-lineage-hold')}
   for(const z of s.solids)prim(wall.id,'nominal-wall-solid',[z.negativeFace.start,z.negativeFace.end,z.positiveFace.end,z.positiveFace.start],true,1);
  }
  assert(primitives.length>0&&primitives.every(p=>inside(box(p.points,p.stroke/2),PLAN)),'sheet-physical-bounds-hold');
  const placements=placeCards(rows,primitives,PLAN);
  const after=captureCanonicalDocument(doc);assert(after&&after.canonicalText===snapshot.canonicalText&&after.ownShapeText===snapshot.ownShapeText,'source-mutated-hold');
  return {ok:true as const,snapshot,levelId,scaleDenominator,scale,origin,rows,placements,primitives,referenceSheetComplete:true as const,drawingSetComplete:false as const,physicalAdmission:false as const};
 }catch(e){return fail(e instanceof Error?e.message:'reference-source-hold')}
}

export async function buildGenericOpeningDetailReferenceV1(doc:FloorplanDocument,levelId:string){
 const model=inspectGenericOpeningReferenceSourceV1(doc,levelId);if(!model.ok)return model;
 try{
  const sourceSHA=await recoverySha(model.snapshot.canonicalText);
  const source={projectId:doc.project.id,levelId,revision:doc.updatedAt,documentSHA256:sourceSHA};
  const rowLayout={revision:'header-separated-v2',rowTop:145,pitch:model.rows.length<=4?140:model.rows.length===5?120:104,height:model.rows.length<=4?124:model.rows.length===5?112:100,bodyStep:model.rows.length<=4?18:model.rows.length===5?17:16,firstBodyBaseline:46};
  assert(rowLayout.rowTop+(model.rows.length-1)*rowLayout.pitch+rowLayout.height<=776,'panel-row-layout-hold');
  const manifest={profile:PROFILE,source,rowLayout,scaleDenominator:model.scaleDenominator,svgUnitsPerMetre:model.scale,origin:model.origin,rows:model.rows,placements:model.placements,geometry:model.primitives,referenceSheetComplete:true as const,primaryPlanRendered:false as const,drawingSetComplete:false as const,physicalAdmission:false as const,jisCertification:false as const};
  const t=(s:string,x:number,y:number,px=16,bold=false)=>'<text x="'+x+'" y="'+y+'" font-size="'+px+'"'+(bold?' font-weight="bold"':'')+' fill="#30423c">'+escape(s)+'</text>';
  const pl=model.primitives.map(p=>'<'+(p.closed?'polygon':'polyline')+' data-owner="'+escape(p.owner)+'" data-role="'+escape(p.role)+'" points="'+p.points.map(v=>v.join(',')).join(' ')+'" fill="'+(p.closed?'#d9e0d9':'none')+'" stroke="#324d46" stroke-width="'+p.stroke+'"/>').join('\n');
  const marks=model.placements.map(p=>'<g data-mark="'+p.mark+'"><path d="M '+p.anchor.join(' ')+' L '+p.end.join(' ')+'" stroke="#5c746b" stroke-width="1.25" fill="none"/><rect x="'+p.card[0]+'" y="'+p.card[1]+'" width="48" height="25" rx="4" fill="#fff" stroke="#57746a"/>'+t(p.mark,p.card[0]+8,p.card[1]+17,14,true)+'</g>').join('\n');
  const table=model.rows.map((r,i)=>{const y=rowLayout.rowTop+i*rowLayout.pitch;return '<g data-opening-detail-row="'+r.mark+'" data-opening-id="'+escape(r.openingId)+'" data-host-wall-id="'+escape(r.hostWallId)+'"><rect x="868" y="'+y+'" width="448" height="'+rowLayout.height+'" rx="5" fill="'+(i%2?'#ffffff':'#f0f4f2')+'" stroke="#bccdc5"/><rect x="880" y="'+(y+6)+'" width="44" height="24" rx="4" fill="#31574a"/><text x="889" y="'+(y+23)+'" font-size="14" fill="#fff" font-weight="bold">'+r.mark+'</text>'+r.lines.map((s,j)=>t(s,j===0?936:882,y+(j===0?23:rowLayout.firstBodyBaseline+(j-1)*rowLayout.bodyStep),16,j===0)).join('')+'</g>'}).join('\n');
  const bar=model.scale,seg=bar;
  const scaleBar=Array.from({length:5},(_,i)=>'<rect x="'+(110+i*seg)+'" y="805" width="'+seg+'" height="8" fill="'+(i%2?'#fff':'#30423c')+'" stroke="#30423c"/>').join('');
  assert(110+bar*5<=790,'scale-bar-fit-hold');
  assert(textWidth(doc.project.name,21)<=1260,'project-title-width-hold');
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="420mm" height="297mm" viewBox="0 0 1400 990" font-family="Hiragino Sans,Yu Gothic UI,Meiryo,sans-serif" data-drawing-profile="'+PROFILE+'" data-drafting-profile="reference-only" data-scale-denominator="'+model.scaleDenominator+'"><title>'+escape(doc.project.name)+' 建具位置参照図</title><metadata data-role="generic-opening-reference-contract">'+escape(JSON.stringify(manifest))+'</metadata><rect width="1400" height="990" fill="#f9f8f4"/>'+t('建具位置参照図（登録'+model.rows.length+'件）',80,88,24,true)+t('尺度 1:'+model.scaleDenominator+'（A3 100%）／ホスト壁・開口の正本設計値',80,116,16)+'<g id="nominal-wall-opening-geometry">'+pl+'</g><g id="opening-detail-marks">'+marks+'</g><g id="opening-detail-schedule"><rect x="854" y="70" width="476" height="706" rx="8" fill="#fff" stroke="#aeb7b4"/>'+t('建具位置・仕様　全'+model.rows.length+'件',874,106,20,true)+t('単位 mm ／ 幅×高さ ／ 壁始点からの位置',874,128,14)+table+'</g><g data-role="scale-bar">'+t('縮尺バー',110,796,14,true)+scaleBar+t('0',110,835,14)+t('5m',110+bar*5,835,14)+'</g><rect x="70" y="858" width="1260" height="116" fill="#fff" stroke="#30423c"/>'+t(doc.project.name,90,894,21,true)+t('扉枚数・開方向は正本の明示値のみ。未記載・施工条件・実有効幅は未確認。',90,924,15)+t('初期検討用・単独参照図（主図未生成／施工・申請用途不可）',90,952,16,true)+'</svg>';
  const svgSHA=await recoverySha(svg),after=captureCanonicalDocument(doc);
  assert(after&&after.canonicalText===model.snapshot.canonicalText&&after.ownShapeText===model.snapshot.ownShapeText,'source-changed-during-output-hold');
  return {ok:true as const,svg,manifest:{...manifest,svgSHA256:svgSHA,bytes:new TextEncoder().encode(svg).length},referenceSheetComplete:true as const,drawingSetComplete:false as const,physicalAdmission:false as const};
 }catch(e){return fail(e instanceof Error?e.message:'reference-output-hold')}
}
