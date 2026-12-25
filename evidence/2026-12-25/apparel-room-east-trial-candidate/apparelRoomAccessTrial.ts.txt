import type { Fixture, Opening, Wall } from '../types';
import type { BusinessSampleManifest, SampleRectMm } from './businessSampleDocument';
import { fixturePolygon, polygonIntersectionArea } from './geometry';

export const ROOM_EAST_TRIAL_ID='apparel-cutaway-room-east-trial';
type PointMm=readonly [number,number];
type WallRow={key:string;name:string;startMm:PointMm;endMm:PointMm;thicknessMm:number;heightMm:number;baseOffsetMm:number};
type OpeningRow={key:string;name:string;hostWallKey:string;offsetMm:number;widthMm:number;heightMm:number;sillMm:number;
 kind:'door';operation:'sliding';handing:'left';purpose:string;interiorRouteKey:string;exteriorRouteKey:string};
export type SampleRoomAccessTrial={state:'concept-only';externalConnection:'unverified';walls:readonly WallRow[];openings:readonly OpeningRow[]};
const validKey=(v:unknown):v is string=>typeof v==='string'&&/^[a-z0-9-]{1,64}$/.test(v);
const mm=(v:unknown):v is number=>typeof v==='number'&&Number.isSafeInteger(v);
const text=(v:unknown):v is string=>typeof v==='string'&&v.trim().length>0&&v.length<=512;
const rectPoly=(r:SampleRectMm)=>[{x:r[0]/1000,y:r[1]/1000},{x:(r[0]+r[2])/1000,y:r[1]/1000},{x:(r[0]+r[2])/1000,y:(r[1]+r[3])/1000},{x:r[0]/1000,y:(r[1]+r[3])/1000}];
const area=(a:SampleRectMm,b:SampleRectMm)=>Math.max(0,Math.min(a[0]+a[2],b[0]+b[2])-Math.max(a[0],b[0]))*Math.max(0,Math.min(a[1]+a[3],b[1]+b[3])-Math.max(a[1],b[1]));
const validRect=(r:SampleRectMm,W:number,D:number)=>Array.isArray(r)&&r.length===4&&r.every(mm)&&r[0]>=0&&r[1]>=0&&r[2]>0&&r[3]>0&&r[0]+r[2]<=W&&r[1]+r[3]<=D;
const deny=(s:string):never=>{throw Error('収納動線参考案の検証要確認: '+s);};

/** Isolated synthetic reference pilot. No implied external wall or entry,
 * installed door, egress, supports, accessibility or validation score change. */
export function buildSampleRoomAccessTrial(sample:BusinessSampleManifest,fixtures:readonly Fixture[]):{walls:Wall[];openings:Opening[]} | undefined {
 const p=sample.roomAccessTrial;
 if(p===undefined){if(sample.id===ROOM_EAST_TRIAL_ID)deny('明示内壁・開口なし');return undefined;}
 if(sample.id!==ROOM_EAST_TRIAL_ID||p.state!=='concept-only'||p.externalConnection!=='unverified'||!Array.isArray(p.walls)||!Array.isArray(p.openings)||p.walls.length!==4||p.openings.length!==2)deny('対象・設計参考schema');
 const [W,D]=sample.footprintMm, wallIds=new Set<string>(),openingIds=new Set<string>(),routeIds=new Set<string>();
 const routes=new Map<string,SampleRectMm>();
 for(const r of sample.routes){
  if(!validKey(r.key)||routeIds.has(r.key)||!validRect(r.rectMm,W,D))deny('動線ID・寸法');
  routeIds.add(r.key);routes.set(r.key,r.rectMm);
 }
 const walls:Wall[]=[],openings:Opening[]=[], solids:SampleRectMm[]=[],thresholds:SampleRectMm[]=[];
 const host=new Map<string,{row:WallRow;horizontal:boolean;length:number;id:string;intervals:{lo:number;hi:number}[]}>();
 const point=(v:PointMm)=>Array.isArray(v)&&v.length===2&&v.every(mm)&&v[0]>=0&&v[0]<=W&&v[1]>=0&&v[1]<=D;
 for(const row of p.walls){
  if(!row||!validKey(row.key)||wallIds.has(row.key)||!text(row.name)||!point(row.startMm)||!point(row.endMm)
   ||row.thicknessMm!==100||row.heightMm!==sample.ceilingHeightMm||row.baseOffsetMm!==0)deny('壁ID・座標・FL');
  const [x,y]=row.startMm,[ex,ey]=row.endMm,horizontal=y===ey&&ex>x,vertical=x===ex&&ey>y;
  if(!horizontal&&!vertical)deny('中心線方向/長さ');
  // This pilot creates only partitions, never inferred exterior shell walls.
  if(horizontal&&(y<=50||y>=D-50)||vertical&&(x<=50||x>=W-50))deny('外周壁は未確定');
  const length=horizontal?ex-x:ey-y,id='wall-'+sample.id+'-'+row.key;
  wallIds.add(row.key);host.set(row.key,{row,horizontal,length,id,intervals:[]});
  walls.push({id,name:row.name,levelId:'level_ground',start:{x:x/1000,y:y/1000},end:{x:ex/1000,y:ey/1000},thickness:.1,height:row.heightMm/1000,baseOffset:0,phase:'new',locked:false});
 }
 for(const row of p.openings){
  if(!row||!validKey(row.key)||openingIds.has(row.key)||!text(row.name)||!text(row.purpose)||!validKey(row.hostWallKey)||row.kind!=='door'||row.operation!=='sliding'||row.handing!=='left'
    ||!mm(row.offsetMm)||row.widthMm!==900||row.heightMm!==2100||row.sillMm!==0||row.heightMm>sample.ceilingHeightMm)deny('開口ID・FL・寸法/操作参考');
  const h=host.get(row.hostWallKey);if(!h)throw Error('収納動線参考案の不明ホスト壁');
  const lo=row.offsetMm-row.widthMm/2,hi=row.offsetMm+row.widthMm/2;
  if(lo<50||hi>h.length-50||h.intervals.some(i=>lo<i.hi&&hi>i.lo))deny('開口範囲/重複');
  const [x,y]=h.row.startMm;
  const r:SampleRectMm=h.horizontal?[x+lo,y-50,row.widthMm,100]:[x-50,y+lo,100,row.widthMm];
  const inside=routes.get(row.interiorRouteKey),outside=routes.get(row.exteriorRouteKey);
  if(!inside||!outside||row.interiorRouteKey===row.exteriorRouteKey)throw Error('収納動線参考案の扉前経路欠損');
  const joins=h.horizontal
   ? inside[1]+inside[3]===r[1]&&outside[1]===r[1]+r[3]&&inside[0]<=r[0]&&inside[0]+inside[2]>=r[0]+r[2]&&outside[0]<=r[0]&&outside[0]+outside[2]>=r[0]+r[2]
   : inside[0]+inside[2]===r[0]&&outside[0]===r[0]+r[2]&&inside[1]<=r[1]&&inside[1]+inside[3]>=r[1]+r[3]&&outside[1]<=r[1]&&outside[1]+outside[3]>=r[1]+r[3];
  if(!joins)deny('明示扉前経路の接続');
  if(!validRect(r,W,D))deny('開口外形');
  openingIds.add(row.key);h.intervals.push({lo,hi});thresholds.push(r);
  openings.push({id:'opening-'+sample.id+'-'+row.key,name:row.name,hostWallId:h.id,offset:row.offsetMm/1000,width:.9,height:2.1,sillHeight:0,kind:'door',operation:'sliding',handing:'left',locked:false});
 }
 for(const h of host.values()){
  const [x,y]=h.row.startMm;let start=0;
  const add=(a:number,b:number)=>{if(b>a)solids.push(h.horizontal?[x+a,y-50,b-a,100]:[x-50,y+a,100,b-a]);};
  for(const span of h.intervals.sort((a,b)=>a.lo-b.lo)){add(start,span.lo);start=span.hi;}
  add(start,h.length);
 }
 // Reference inward half-thickness ONLY for conservative shell checks. These
 // solids are not authored walls and do not create an exterior passage.
 solids.push([0,0,W,50],[0,0,50,D],[W-50,0,50,D],[0,D-50,W,50]);
 for(const r of solids){
  if(fixtures.some(f=>polygonIntersectionArea(rectPoly(r),fixturePolygon(f))>1e-7))deny('什器と仮壁干渉');
  if([...routes.values(),...thresholds].some(route=>area(r,route)>0))deny('動線と仮壁干渉');
  if(sample.gaps.some(g=>g.requiredRectMm&&area(r,g.requiredRectMm)>0))deny('予約と仮壁干渉');
 }
 for(const r of thresholds){
  if(fixtures.some(f=>polygonIntersectionArea(rectPoly(r),fixturePolygon(f))>1e-7)||sample.gaps.some(g=>g.requiredRectMm&&area(r,g.requiredRectMm)>0))deny('扉前通行と什器/予約干渉');
 }
 if(sample.gaps.some(g=>g.requiredRectMm&&[...routes.values()].some(r=>area(r,g.requiredRectMm!)>0)))deny('予約と動線干渉');
 // At minimum each represented internal segment must be connected to the
 // entry-side reference route via a positive shared edge/area; this tests
 // conceptual topology only, not clearance for travel or an exterior exit.
 const links=[...routes.values(),...thresholds],seed=routes.get('room-entry');
 if(!seed)throw Error('収納動線参考案の入口側店内動線欠損');
 const touching=(a:SampleRectMm,b:SampleRectMm)=> {
  const dx=Math.min(a[0]+a[2],b[0]+b[2])-Math.max(a[0],b[0]);
  const dy=Math.min(a[1]+a[3],b[1]+b[3])-Math.max(a[1],b[1]);
  return dx>=0&&dy>=0&&(dx>0||dy>0);
 };
 const seen=new Set<SampleRectMm>([seed]),q=[seed];
 for(let i=0;i<q.length;i++)for(const r of links)if(!seen.has(r)&&touching(q[i],r)){seen.add(r);q.push(r);}
 if(seen.size!==links.length)deny('店内概念動線の分断');
 return {walls,openings};
}
