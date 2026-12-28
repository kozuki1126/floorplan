import type {FloorplanDocument} from '../types';
import {captureCanonicalDocument,recoverySha} from './a3RecoveryCanonicalSource';
import {observePlanOpeningSchedule} from './planSvg';

const PROFILE='opening-location-reference-v1';
const esc=(s:string)=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;');
type Failure={ok:false;issue:string;primaryPlanRendered:false;drawingSetComplete:false};
const fail=(issue:string):Failure=>({ok:false,issue,primaryPlanRendered:false,drawingSetComplete:false});
const uniq=(xs:readonly string[])=>xs.length===new Set(xs).size;
const near=(a:number,b:number)=>Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<=1e-9;
const replaceOne=(s:string,from:string,to:string)=>{
 if(s.indexOf(from)<0||s.indexOf(from)!==s.lastIndexOf(from))throw Error('reference label ambiguity');
 return s.replace(from,to);
};
type Box={mark:string;x:number;y:number;w:number;h:number};
const overlap=(a:Box,b:Box)=>Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));
/** Separate explicit opening-location view. No ordinary fallback or main plan suppression.
 * First slice: one level, max one ceiling, no vertical connections, all authored opening hosts,
 * standard 1:50. Layer mask changes presentation only; native source is never mutated. */
export async function buildOpeningLocationReferenceSheetV1(document:FloorplanDocument,levelId:string){
 const before=captureCanonicalDocument(document);if(!before)return fail('source-unconfirmed');
 if(document.levels.length!==1||document.levels[0]!.id!==levelId||document.verticalConnections.length!==0||document.ceilings.length>1)return fail('unsupported-level-or-ceiling-scope');
 if(!document.openings.length||document.openings.length>12||!uniq(document.openings.map(x=>x.id))||!uniq(document.walls.map(x=>x.id)))return fail('opening-identities-unconfirmed');
 const hosts=new Map(document.walls.map(w=>[w.id,w]));
 if(document.openings.some(o=>hosts.get(o.hostWallId)?.levelId!==levelId))return fail('opening-host-unconfirmed');
 const sourceSHA=await recoverySha(before.canonicalText);
 const layers={...document.viewSettings.layers,spaces:false,fixtures:false,obstacles:false,ceilings:false,underlays:false,walls:true,openings:true,annotations:true};
 const view={...document,viewSettings:{...document.viewSettings,layers}};
 try{
  const rendered=observePlanOpeningSchedule(view,{levelId,drawingScaleMode:'jis',respectLayerVisibility:true});
  const observation=rendered.observation;
  if(!observation||observation.projectId!==document.project.id||observation.levelId!==levelId||observation.allPlans!==document.openings.length||observation.geometryEntries!==document.openings.length||observation.rows.length!==document.openings.length)return fail('opening-schedule-unconfirmed');
  if(!uniq(observation.rows.map(r=>r.mark)))return fail('mark-identity-conflict');
  const byId=new Map(document.openings.map(o=>[o.id,o]));
  for(const r of observation.rows){
   const o=byId.get(r.openingId);
   if(!o||r.origin!=='registered'||r.hostWallId!==o.hostWallId||r.kind!==o.kind||!near(r.widthM,o.width)||!near(r.heightM,o.height)||!near(r.offsetM,o.offset)||!near(r.sillM,o.sillHeight)||!near(r.placedWidthM,o.width)||!near(r.placedCenterOffsetM,o.offset))return fail('opening-source-or-geometry-mismatch');
  }
  const svg=rendered.svg;
  if(!svg.includes('data-scale-mode="jis" data-scale-denominator="50" ')||svg.includes('data-footprint-failure-mode="fail-closed"'))return fail('reference-scale-or-footprint-unconfirmed');
  const boxes:Box[]=[...svg.matchAll(/data-role="opening-tag" data-opening-tag="([^"]+)"[^>]*data-tag-screen-x="([^"]+)" data-tag-screen-y="([^"]+)" data-tag-screen-width="([^"]+)" data-tag-screen-height="([^"]+)"/g)].map(m=>({mark:m[1]!,x:+m[2]!,y:+m[3]!,w:+m[4]!,h:+m[5]!}));
  const marks=observation.rows.map(r=>r.mark);
  if(boxes.length!==marks.length||!uniq(boxes.map(x=>x.mark))||boxes.some(x=>!marks.includes(x.mark)||![x.x,x.y,x.w,x.h].every(Number.isFinite)))return fail('mark-coverage-unconfirmed');
  for(const [i,box]of boxes.entries())for(const other of boxes.slice(i+1))if(overlap(box,other)>.25)return fail('mark-overlap');
  const leaders=[...svg.matchAll(/data-role="opening-tag-leader" data-opening-tag-leader="([^"]+)" d="M ([^ ]+) ([^ ]+) L ([^ ]+) ([^"]+)"/g)];
  const leaderLength=(m:RegExpMatchArray)=>Math.hypot(Number(m[2])-Number(m[4]),Number(m[3])-Number(m[5]));
  if(leaders.length!==marks.length||!uniq(leaders.map(x=>x[1]!))||leaders.some(m=>!marks.includes(m[1]!)||!Number.isFinite(leaderLength(m))||leaderLength(m)>=240))return fail('mark-leader-unconfirmed');
  const number=svg.match(/data-drawing-number="([^"]+)"/)?.[1],identity=svg.match(/data-drawing-identity="([^"]+)"/)?.[1];
  const metadata=svg.match(/<metadata data-role="drawing-output-contract">[^<]*<\/metadata>/)?.[0];
  const title=svg.match(/<title>[^<]*<\/title>/)?.[0],desc=svg.match(/<desc>[^<]*<\/desc>/)?.[0];
  if(!number||!/^FP-\d+$/.test(number)||!identity||!metadata||!title||!desc)return fail('drawing-identity-unconfirmed');
  const sheetNumber=number+'-O01';
  const manifest={profile:PROFILE,source:{projectId:document.project.id,levelId,revision:document.updatedAt,documentSHA256:sourceSHA},sheetNumber,parentDrawingNumber:number,scale:'1:50',layers,rows:observation.rows,primaryPlanRendered:false as const,drawingSetComplete:false as const,physicalAdmission:false as const,jisCertification:false as const};
  let output=svg;
  output=replaceOne(output,'data-drafting-profile="jis-aligned" data-drawing-profile="a3-jis-plan"',`data-drafting-profile="reference-only" data-drawing-profile="${PROFILE}" data-source-document-sha256="${sourceSHA}" data-primary-plan-rendered="false" data-drawing-set-complete="false"`);
  output=replaceOne(output,`data-drawing-number="${number}"`,`data-drawing-number="${sheetNumber}"`);
  output=replaceOne(output,`data-drawing-identity="${identity}"`,`data-drawing-identity="${identity}:opening-location-reference-v1"`);
  output=replaceOne(output,title,`<title>${esc(document.project.name)} 建具位置参照図</title>`);
  output=replaceOne(output,desc,'<desc>建具位置参照図。什器・ゾーン・天井等は別図。登録開口のみ。本図未生成。施工・申請用途不可。</desc>');
  output=replaceOne(output,metadata,`<metadata data-role="opening-location-reference-contract">${esc(JSON.stringify(manifest))}</metadata>`);
  output=replaceOne(output,'<tspan data-role="drawing-title">図名 平面図</tspan>','<tspan data-role="drawing-title">図名 建具位置参照図</tspan>');
  output=replaceOne(output,`<tspan data-role="drawing-number">図番 ${number}</tspan>`,`<tspan data-role="drawing-number">図番 ${sheetNumber}</tspan>`);
  output=replaceOne(output,'初期検討用図面（施工・申請用途不可）','本図未生成・什器/天井別図（施工不可）');
  const outputSHA=await recoverySha(output),after=captureCanonicalDocument(document);
  if(!after||after.canonicalText!==before.canonicalText||after.ownShapeText!==before.ownShapeText)return fail('source-changed-during-render');
  return {ok:true as const,terminal:'OPENING_LOCATION_REFERENCE_SVG_ONLY' as const,svg:output,manifest:{...manifest,outputSHA256:outputSHA,bytes:new TextEncoder().encode(output).length},drawingAdmission:false as const,primaryPlanRendered:false as const,drawingSetComplete:false as const};
 }catch{return fail('opening-reference-layout-hold');}
}
