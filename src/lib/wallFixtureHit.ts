import type {Fixture,Point} from '../types';
import {fixturePolygon,pointInPolygon} from './geometry';

export type WallHitBand={start:Point;end:Point;thickness:number};
export type EditorHit={type:string;id:string};
/** Butt-capped physical wall solid, excluding authored openings and joint trimming.
 * Expanded hit strokes are separate from this physical band. */
export function pointInPhysicalWallBand(point:Point,band:WallHitBand):boolean {
  const {start,end,thickness}=band,dx=end.x-start.x,dy=end.y-start.y,length=Math.hypot(dx,dy);
  if(![point.x,point.y,start.x,start.y,end.x,end.y,thickness,length].every(Number.isFinite)||length<=0||thickness<=0)return false;
  const px=point.x-start.x,py=point.y-start.y;
  const along=(px*dx+py*dy)/length,across=Math.abs(px*dy-py*dx)/length;
  const epsilon=1e-7;
  return along>=-epsilon&&along<=length+epsilon&&across<=thickness/2+epsilon;
}
/** Only the transparent extension of a wall hit may yield to an actually hit fixture.
 * The DOM stack is in paint/hit order, including rotation, corner geometry, and
 * visible layers. Never look past an intervening non-wall selectable element. */
export function fixtureBehindExpandedWallHit(point:Point,bands:readonly WallHitBand[],hits:readonly EditorHit[],fixtures:readonly Fixture[]):Fixture|null {
  if(hits[0]?.type!=='wall'||bands.some(band=>pointInPhysicalWallBand(point,band)))return null;
  const target=hits.find(hit=>hit.type!=='wall');
  if(target?.type!=='fixture')return null;
  const matches=fixtures.filter(fixture=>fixture.id===target.id);
  if(matches.length!==1)return null;
  const fixture=matches[0];
  if(![fixture.x,fixture.y,fixture.width,fixture.depth,fixture.rotation].every(Number.isFinite)||fixture.width<=0||fixture.depth<=0)return null;
  return pointInPolygon(point,fixturePolygon(fixture),1e-7)?fixture:null;
}
