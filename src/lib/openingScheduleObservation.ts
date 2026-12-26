import {observePlanOpeningSchedule,type PlanOpeningScheduleObservation} from './planSvg';
import {parseSvg,collectImageHrefs,type SvgNode} from './svgCanvasRenderer';
import type {FloorplanDocument} from '../types';
type Row=PlanOpeningScheduleObservation['rows'][number];
const all=(n:SvgNode):SvgNode[]=>[n,...n.children.flatMap(all)];
const assert=(v:unknown,msg:string)=>{if(!v)throw Error(msg)};
const eq=(a:Record<string,string>,b:Record<string,string>)=>Object.keys(a).length===Object.keys(b).length&&Object.entries(b).every(([k,v])=>a[k]===v);
const one=(list:SvgNode[],label:string)=>{assert(list.length===1,'unique '+label);return list[0]!};
const matchesText=(n:SvgNode|undefined,t:string)=>n?.name==='#text'&&n.text===t;
export type ObservedNativeCandidate={ok:true;svg:string;observation:PlanOpeningScheduleObservation;rasterRoot:SvgNode;rows:readonly Row[]}|{ok:false;reason:string};
/** Explicit opt-in pure source admission only. Coverage is supplied by an independently
 * verified future companion; no PDF/font/native claims here. No arbitrary SVG input. */
export function inspectOpeningScheduleCandidate(doc:FloorplanDocument,levelId:string,covered:ReadonlySet<number>):ObservedNativeCandidate{
 try{
  assert(!!levelId&&doc.levels.filter(l=>l.id===levelId).length===1,'level identity');
  assert(new Set(doc.walls.map(w=>w.id)).size===doc.walls.length&&new Set(doc.openings.map(o=>o.id)).size===doc.openings.length,'duplicate host/opening source');
  assert(doc.openings.every(o=>doc.walls.some(w=>w.id===o.hostWallId)),'invalid registered host');
  assert(!doc.underlays.some(u=>u.levelId===levelId),'underlay unsupported');
  const {svg,observation:obs}=observePlanOpeningSchedule(doc,{levelId,drawingScaleMode:'jis'});
  if(!obs)throw Error('schedule unavailable');
  assert(obs.projectId===doc.project.id&&obs.levelId===levelId&&obs.revision===doc.updatedAt,'source scope');
  assert(obs.rows.length>0&&obs.rows.length<=12&&obs.allPlans===obs.geometryEntries&&obs.geometryEntries===obs.rows.length,'source incomplete or empty');
  assert(obs.rowStep===21&&obs.openingColumns===1,'dense/multi-column schedule HOLD');
  assert(new Set(obs.rows.map(r=>r.mark)).size===obs.rows.length&&new Set(obs.rows.map(r=>r.openingId)).size===obs.rows.length,'duplicate row source');
  const root=parseSvg(svg),nodes=all(root),a=root.attributes;
  assert(a.width==='420mm'&&a.height==='297mm'&&a.viewBox==='0 0 1400 990'&&a['data-drawing-profile']==='a3-jis-plan'&&a['data-scale-mode']==='jis'&&['50','100'].includes(a['data-scale-denominator']??'')&&a['data-level-id']===levelId&&a['data-project-id']===doc.project.id&&a['data-document-revision']===doc.updatedAt,'physical A3/source scope');
  assert(collectImageHrefs(root).length===0,'image/underlay unsupported');
  const arch=one(nodes.filter(n=>n.attributes.id==='architectural-schedules'),'architectural schedules');
  const group=one(nodes.filter(n=>n.attributes.id==='opening-schedule'),'opening schedule');
  assert(arch.children.includes(group)&&eq(group.attributes,{id:'opening-schedule'})&&!arch.attributes.transform&&arch.attributes['data-opening-columns']==='1'&&arch.attributes['data-row-step']==='21','schedule hierarchy');
  const header=group.children[0];assert(header?.name==='text'&&header.attributes.y===String(obs.headerY)&&header.attributes['font-size']==='14'&&header.attributes['font-weight']==='bold','header lane');
  const separator=arch.children[arch.children.indexOf(group)+1];assert(separator?.name==='line'&&separator.attributes.y1===String(obs.separatorY)&&separator.attributes.y2===String(obs.separatorY),'separator lane');
  const rowNodes=nodes.filter(n=>n.attributes['data-opening-schedule-row']!==undefined),openingNodes=nodes.filter(n=>n.attributes['data-opening-mark']!==undefined);
  assert(rowNodes.length===obs.rows.length&&openingNodes.length===obs.rows.length&&group.children.length===obs.rows.length+1,'row/source bijection');
  let prev=-Infinity;
  for(const [i,r] of obs.rows.entries()){
   // Protect source vs actual plan geometry. Existing solver clamps to wall;
   // native export cannot treat clamped placement as equivalent to source.
   assert([r.placedWidthM,r.placedCenterOffsetM,r.wallLengthM].every(Number.isFinite)&&r.wallLengthM>0&&r.widthM===r.placedWidthM&&r.offsetM===r.placedCenterOffsetM&&Math.round(r.widthM*1000)===Math.round(r.placedWidthM*1000)&&Math.round(r.offsetM*1000)===Math.round(r.placedCenterOffsetM*1000),'clamped geometry differs from source HOLD');
   assert(r.visibleLines.length===1&&r.visibleLines[0]!.text===r.sourceText,'wrapped or altered row HOLD');
   assert([...r.sourceText].every(c=>covered.has(c.codePointAt(0)!)),'unknown glyph HOLD');
   assert([r.widthM,r.heightM,r.offsetM,r.sillM,r.x,r.y,r.safeRight].every(Number.isFinite)&&r.widthM>0&&r.heightM>0&&r.offsetM>=0&&r.sillM>=0,'invalid source dimensions');
   assert(r.y-prev>=21&&r.y-14*1.16>=obs.headerY+14*.288&&r.y+14*.288<obs.separatorY&&r.safeRight>r.x&&r.x>=0&&r.safeRight<=1400,'source lane');
   prev=r.y;
   if(r.origin==='registered'){
    const o=doc.openings.filter(o=>o.id===r.openingId&&o.hostWallId===r.hostWallId);
    assert(o.length===1&&doc.walls.some(w=>w.id===r.hostWallId&&w.levelId===levelId)&&!r.derivedZoneId&&!r.derivedBoundaryEdgeId&&!r.derivedRole&&/^[DWP]\d+$/.test(r.mark),'registered source');
    assert(o[0]!.kind===r.kind&&o[0]!.width===r.widthM&&o[0]!.height===r.heightM&&o[0]!.offset===r.offsetM&&o[0]!.sillHeight===r.sillM,'registered dimensions');
   }else{
    assert(!doc.openings.some(o=>o.id===r.openingId)&&!!r.derivedZoneId&&!!r.derivedBoundaryEdgeId&&!!r.derivedRole&&/^[ER]\d+$/.test(r.mark)&&doc.zones.some(z=>z.id===r.derivedZoneId&&z.levelId===levelId&&z.kind===r.derivedRole),'derived source');
   }
   const src=one(openingNodes.filter(n=>n.attributes['data-opening-mark']===r.mark),'opening mark source');
   assert(src.attributes['data-opening-id']===r.openingId&&src.attributes['data-opening-kind']===r.kind&&src.attributes['data-operation']===r.operation&&src.attributes['data-opening-variant']===r.variant&&src.attributes['data-handing']===r.handing&&src.attributes['data-opens-toward']===r.opensToward&&src.attributes['data-leaf-count']===String(r.leafCount),'source semantics');
   assert(r.origin==='derived'?src.attributes['data-role']===(r.derivedRole==='receiving'?'derived-service-opening':'derived-storefront-opening')&&src.attributes['data-exterior-zone-id']===r.derivedZoneId:!src.attributes['data-exterior-zone-id'],'source role identity');
   const n=rowNodes[i]!;assert(group.children[i+1]===n&&n.name==='text'&&eq(n.attributes,{'data-opening-schedule-row':r.mark,'data-source-text':r.sourceText,'data-line-count':'1','data-safe-right':String(r.safeRight),'data-row-bottom':String(r.rowBottom),x:String(r.x),y:String(r.y),'font-size':'14',fill:'#4c5c55'})&&n.children.length===1,'exact source row');
   const line=n.children[0]!;assert(line.name==='tspan'&&eq(line.attributes,{'data-role':'opening-schedule-line','data-line-text':r.sourceText,'data-estimated-width':r.visibleLines[0]!.estimatedWidth.toFixed(2),x:String(r.x),y:String(r.y)})&&line.children.length===2,'exact source line');
   const mark=line.children[0]!,tail=line.children[1]!;
   assert(mark.name==='tspan'&&eq(mark.attributes,{'font-weight':'bold',fill:'#29473f'})&&mark.children.length===1&&matchesText(mark.children[0],r.mark)&&matchesText(tail,r.sourceText.slice(r.mark.length)),'source mixed style');
  }
  const remove=new Set(rowNodes);
  const clone=(n:SvgNode):SvgNode=>({...n,children:n.children.filter(c=>!remove.has(c)).map(clone)});
  return {ok:true,svg,observation:obs,rasterRoot:clone(root),rows:obs.rows};
 }catch(e){return {ok:false,reason:String(e)}}
}
