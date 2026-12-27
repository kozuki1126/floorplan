import {SAR_ES90_TRIAL} from './sarEs90TrialDescriptor';
import {referencesSarEs90Trial,rejectSarEs90TrialSupport} from './sarEs90TrialContract';
import {RCS612N_TRIAL} from './rcs612nTrialDescriptor';
import {W900_TRIAL} from './w900TrialDescriptor';
import {referencesTrial,rejectTrialSupport} from './rcs612nTrialContract';
import { FIXTURE_KINDS } from '../data/fixtures';
import { resolveAssetRenderProfile } from '../data/fixtureAssets';
import type { Ceiling, Fixture, FixturePlacementMode, Level, Opening, Point, Wall } from '../types';
import { convexPolygonsOverlap, pointToPolygonBoundaryDistance, fixturePolygon, polygonArea, polygonInsidePolygon, polygonIntersectionArea } from './geometry';
import { placeOpeningOnWall } from './openingGeometry2D';

export function fixturePlacementMode(fixture: Fixture): FixturePlacementMode {
  return fixture.placementMode ?? resolveAssetRenderProfile(fixture.assetPresetId)?.placementMode ?? (fixture.kind === 'aircon' ? 'ceiling' : 'floor');
}

/** Explicit drawing-axis translation only; no implicit changes to attached equipment. */
export function canPreciselyNudgeFixture(fixture:Fixture,fixtures:readonly Fixture[]):boolean {
  return (!isMbk4Reference(fixture)||mbk4ExplicitFloor(fixture))&&(!isMihl10Reference(fixture)||mihl10ExplicitFloor(fixture))&&(!isMrs060Reference(fixture)||mrs060ExplicitFloor(fixture))&&(!isVtb20Reference(fixture)||vtb20ExplicitFloor(fixture))&&(!isNkb120Reference(fixture)||nkb120ExplicitFloor(fixture))&&(!isMpr3Reference(fixture)||mpr3ExplicitFloor(fixture))&&(!isMrycl06Reference(fixture)||mrycl06ExplicitFloor(fixture))&&(!isHr120btReference(fixture)||hr120btExplicitFloor(fixture))&&(!isTreWtNbReference(fixture)||treWtNbExplicitFloor(fixture))&&(!isKzBoardReference(fixture)||kzBoardExplicitFloor(fixture))&&(!isSar350tvcReference(fixture)||sar350tvcExplicitFloor(fixture))&&(!isBs096BgReference(fixture)||bs096BgExplicitFloor(fixture))&&(!isCheckoutSmalltopReference(fixture)||checkoutSmalltopExplicitFloor(fixture))&&(!isCheckoutCutawayReference(fixture)||checkoutCutawayExplicitFloor(fixture))&&(!isMgf18kReference(fixture)||mgf18kExplicitFloor(fixture))&&(!isAs25cReference(fixture)||as25cExplicitFloor(fixture))&&fixturePlacementMode(fixture)==='floor' && !fixture.locked && fixture.phase!=='demolish'
    && !fixture.supportFixtureId && !fixture.hostWallId
    && Number.isFinite(fixture.x) && Number.isFinite(fixture.y)
    && !fixtures.some(child=>child.supportFixtureId===fixture.id);
}
export function preciseFixtureNudge(fixtures:Fixture[],id:string,levelId:string,axis:'x'|'y',millimeters:number):Fixture[]|null {
  const fixture=fixtures.find(item=>item.id===id&&item.levelId===levelId);
  if(!fixture||!canPreciselyNudgeFixture(fixture,fixtures)||!['x','y'].includes(axis)||![1,10,100].includes(Math.abs(millimeters)))return null;
  const coordinate=fixture[axis]+millimeters/1000;
  if(!Number.isFinite(coordinate)||coordinate===fixture[axis])return null;
  return applyFixturePatch(fixtures,id,{[axis]:coordinate},levelId);
}

export const FLOOR_FIXTURE_REFERENCE_DATUMS=['x-center','y-center','x-min','x-max','y-min','y-max'] as const;
export type FloorFixtureReferenceDatum=typeof FLOOR_FIXTURE_REFERENCE_DATUMS[number];
export function isFloorFixtureAlignmentReference(fixture:Fixture,reference:Fixture):boolean {
  return (!isMbk4Reference(reference)||mbk4ExplicitFloor(reference))&&(!isMihl10Reference(reference)||mihl10ExplicitFloor(reference))&&(!isMrs060Reference(reference)||mrs060ExplicitFloor(reference))&&(!isVtb20Reference(reference)||vtb20ExplicitFloor(reference))&&(!isNkb120Reference(reference)||nkb120ExplicitFloor(reference))&&(!isMpr3Reference(reference)||mpr3ExplicitFloor(reference))&&(!isMrycl06Reference(reference)||mrycl06ExplicitFloor(reference))&&(!isHr120btReference(reference)||hr120btExplicitFloor(reference))&&(!isTreWtNbReference(reference)||treWtNbExplicitFloor(reference))&&(!isKzBoardReference(reference)||kzBoardExplicitFloor(reference))&&(!isSar350tvcReference(reference)||sar350tvcExplicitFloor(reference))&&(!isBs096BgReference(reference)||bs096BgExplicitFloor(reference))&&(!isCheckoutSmalltopReference(reference)||checkoutSmalltopExplicitFloor(reference))&&(!isCheckoutCutawayReference(reference)||checkoutCutawayExplicitFloor(reference))&&(!isMgf18kReference(reference)||mgf18kExplicitFloor(reference))&&fixture.id!==reference.id&&fixture.levelId===reference.levelId&&fixturePlacementMode(reference)==='floor'
    &&reference.phase!=='demolish'&&!reference.hostWallId&&!reference.supportFixtureId
    &&[reference.x,reference.y,reference.rotation,reference.width,reference.depth].every(Number.isFinite)
    &&reference.width>0&&reference.depth>0;
}
/** Exact 2D rectangular envelope comparison. No installation or navigation clearance claim. */
export function measureFloorFixturePair(fixture:Fixture,reference:Fixture):{
  gap:number; relation:'separated'|'touching'|'overlapping'; centerDx:number; centerDy:number; centerDistance:number;
}|null {
  if(!isFloorFixtureAlignmentReference(fixture,reference)||!isFloorFixtureAlignmentReference(reference,fixture))return null;
  const a=fixturePolygon(fixture),b=fixturePolygon(reference);
  const overlapping=convexPolygonsOverlap(a,b,1e-9);
  // Do not use polygonDistance's 0.1mm contact tolerance for the ruler.
  const minimum=overlapping?0:Math.min(...a.map(p=>pointToPolygonBoundaryDistance(p,b)),...b.map(p=>pointToPolygonBoundaryDistance(p,a)));
  const centerDx=reference.x+reference.width/2-(fixture.x+fixture.width/2);
  const centerDy=reference.y+reference.depth/2-(fixture.y+fixture.depth/2);
  const centerDistance=Math.hypot(centerDx,centerDy);
  if(![minimum,centerDx,centerDy,centerDistance].every(Number.isFinite))return null;
  return {gap:minimum<=1e-9?0:minimum,relation:overlapping?'overlapping':minimum<=1e-9?'touching':'separated',centerDx,centerDy,centerDistance};
}

/** Finite authored wall rectangle (no joint trim, opening cutout, or construction clearance). */
export function canMeasureFloorFixtureWall(fixture:Fixture,wall:Wall):boolean {
  return fixturePlacementMode(fixture)==='floor'&&fixture.phase!=='demolish'&&!fixture.hostWallId&&!fixture.supportFixtureId
    &&fixture.levelId===wall.levelId&&wall.phase!=='demolish'&&!wall.id.startsWith('za-wall-')
    &&[fixture.x,fixture.y,fixture.rotation,fixture.width,fixture.depth,wall.start.x,wall.start.y,wall.end.x,wall.end.y,wall.thickness,wall.height,wall.baseOffset].every(Number.isFinite)
    &&fixture.width>0&&fixture.depth>0&&wall.thickness>0&&wall.height>0&&Math.abs(wall.baseOffset)<=1e-6
    &&Math.hypot(wall.end.x-wall.start.x,wall.end.y-wall.start.y)>1e-8;
}
export function measureFloorFixtureWall(fixture:Fixture,wall:Wall):{gap:number;relation:'separated'|'touching'|'overlapping';wallLength:number;wallThickness:number}|null {
  if(!canMeasureFloorFixtureWall(fixture,wall))return null;
  const dx=wall.end.x-wall.start.x,dy=wall.end.y-wall.start.y,length=Math.hypot(dx,dy);
  const nx=-dy/length*wall.thickness/2,ny=dx/length*wall.thickness/2;
  const rectangle=[{x:wall.start.x+nx,y:wall.start.y+ny},{x:wall.end.x+nx,y:wall.end.y+ny},{x:wall.end.x-nx,y:wall.end.y-ny},{x:wall.start.x-nx,y:wall.start.y-ny}];
  const footprint=fixturePolygon(fixture);
  const overlapping=convexPolygonsOverlap(footprint,rectangle,1e-9);
  const gap=overlapping?0:Math.min(...footprint.map(point=>pointToPolygonBoundaryDistance(point,rectangle)),...rectangle.map(point=>pointToPolygonBoundaryDistance(point,footprint)));
  if(!Number.isFinite(gap)||!Number.isFinite(length))return null;
  return {gap:gap<=1e-9?0:gap,relation:overlapping?'overlapping':gap<=1e-9?'touching':'separated',wallLength:length,wallThickness:wall.thickness};
}

/** Align one drawing-axis datum of true rotated footprint; the reference never moves. */
export function planFloorFixtureReferenceAlignment(fixture:Fixture,fixtures:readonly Fixture[],reference:Fixture,datum:FloorFixtureReferenceDatum):Partial<Fixture>|null {
  if(!canPreciselyNudgeFixture(fixture,fixtures)||!isFloorFixtureAlignmentReference(fixture,reference)
    ||!FLOOR_FIXTURE_REFERENCE_DATUMS.includes(datum)||![fixture.rotation,fixture.width,fixture.depth].every(Number.isFinite)
    ||fixture.width<=0||fixture.depth<=0)return null;
  const axis=datum.startsWith('x')?'x':'y';
  const point=(item:Fixture)=>{
    if(datum.endsWith('center'))return item[axis]+(axis==='x'?item.width:item.depth)/2;
    const values=fixturePolygon(item).map(vertex=>vertex[axis]);
    return datum.endsWith('min')?Math.min(...values):Math.max(...values);
  };
  const position=fixture[axis]+point(reference)-point(fixture);
  return Number.isFinite(position)?{[axis]:position}:null;
}

export const FLOOR_WALL_GAPS_MM=[0,10,50,100,300] as const;
export function validFloorWallGapMm(value:number):boolean {return Number.isFinite(value)&&value>=0&&value<=3000&&Math.abs(value*10-Math.round(value*10))<1e-7;}
export function parseFloorWallGapMm(input:string):number|null {const value=input.normalize('NFKC').trim();if(!/^(?:[0-9]{1,4}(?:\.[0-9])?|\.[0-9])$/.test(value))return null;const mm=Number(value);return validFloorWallGapMm(mm)?mm:null;}
/** Translate only along the chosen authored wall normal. Distance is from the closest
 * point of the rotated rectangular footprint to the wall face, not a service clearance. */
export function planFloorFixtureWallGap(fixture:Fixture, fixtures:readonly Fixture[],wall:Wall,gapMm:number):Partial<Fixture>|null {
  if(!canPreciselyNudgeFixture(fixture,fixtures)||wall.levelId!==fixture.levelId||wall.phase==='demolish'
    ||wall.id.startsWith('za-wall-')||!validFloorWallGapMm(gapMm)
    ||![fixture.width,fixture.depth,wall.thickness,wall.height].every(value=>Number.isFinite(value)&&value>0)
    ||!Number.isFinite(fixture.rotation)||!Number.isFinite(wall.baseOffset)||Math.abs(wall.baseOffset)>.000001)return null;
  const dx=wall.end.x-wall.start.x,dy=wall.end.y-wall.start.y,length=Math.hypot(dx,dy);
  if(!Number.isFinite(length)||length<=0)return null;
  const tx=dx/length,ty=dy/length,nx=-ty,ny=tx;
  const cx=fixture.x+fixture.width/2-wall.start.x,cy=fixture.y+fixture.depth/2-wall.start.y;
  const centerAcross=cx*nx+cy*ny;
  // Side ambiguity at the wall centre is rejected rather than silently choosing a room.
  if(!Number.isFinite(centerAcross)||Math.abs(centerAcross)<=1e-8)return null;
  const side=centerAcross>0?1:-1;
  const corners=fixturePolygon(fixture).map(point=>({x:point.x-wall.start.x,y:point.y-wall.start.y}));
  const along=corners.map(point=>point.x*tx+point.y*ty);
  if(Math.min(...along)<-1e-8||Math.max(...along)>length+1e-8)return null;
  const nearest=Math.min(...corners.map(point=>side*(point.x*nx+point.y*ny)));
  const delta=side*(wall.thickness/2+gapMm/1000-nearest);
  const x=fixture.x+delta*nx,y=fixture.y+delta*ny;
  if(![x,y].every(Number.isFinite))return null;
  return {x,y};
}

export function isSurfacePlaceable(fixture: Fixture): boolean {
  if(referencesSarEs90Trial(SAR_ES90_TRIAL,fixture))return false;
  if(referencesTrial(RCS612N_TRIAL,fixture))return false;
  if(referencesTrial(W900_TRIAL,fixture))return false;
  return !isMbk4Reference(fixture)&&!isMihl10Reference(fixture)&&!isMrs060Reference(fixture)&&!isNkb120Reference(fixture)&&!isVtb20Reference(fixture)&&!isMpr3Reference(fixture)&&!isMrycl06Reference(fixture)&&!isHr120btReference(fixture)&&!isTreWtNbReference(fixture)&&!isKzBoardReference(fixture)&&!isSar350tvcReference(fixture)&&!isBs096BgReference(fixture)&&!isCheckoutCutawayReference(fixture)&&!isCheckoutSmalltopReference(fixture)&&!isMgf18kReference(fixture)&&fixturePlacementMode(fixture) === 'surface';
}

export const VISUAL_ONLY_RICE_CART_PRESET_ID='maruzen-cr44';
/** CR-44 total H150 includes the raised handle; deck H100 is not the full rectangle.
 * Until a verified usable deck polygon and support-plane contract exist, never use it
 * as a supporting surface, even if an imported or edited kind is ordinarily supportive. */
export function isVisualOnlyRiceCart(fixture:Fixture):boolean {
  return fixture.assetPresetId===VISUAL_ONLY_RICE_CART_PRESET_ID||String(fixture.shapeKey)==='rice-cart-low';
}

export const VISUAL_ONLY_HANDWASH_PRESET_ID='maruzen-bshd064h';
/** Basin H850 and back panel H1250 are not an unobstructed worktop. */
export function isVisualOnlyHandwashStand(fixture:Fixture):boolean {
  return fixture.assetPresetId===VISUAL_ONLY_HANDWASH_PRESET_ID||String(fixture.shapeKey)==='handwash-dispenser-stand';
}

export const VISUAL_ONLY_WASTEBIN_PRESET_ID='yamazaki-yw20lid';
export function isVisualOnlyWastebin(fixture:Fixture):boolean {return fixture.assetPresetId===VISUAL_ONLY_WASTEBIN_PRESET_ID||String(fixture.shapeKey)==='dual-inlet-wastebin';}

export const VISUAL_ONLY_TEA_DISPENSER_PRESET_ID='hoshizaki-pte100h3wb-wh-min840';
export function isVisualOnlyTeaDispenser(fixture:Fixture):boolean {return fixture.assetPresetId===VISUAL_ONLY_TEA_DISPENSER_PRESET_ID||String(fixture.shapeKey)==='tea-dispenser-counter';}

export const VISUAL_ONLY_KNIFE_CABINET_PRESET_ID='maruzen-mcf085b';
export function isVisualOnlyKnifeCabinet(fixture:Fixture):boolean {return fixture.assetPresetId===VISUAL_ONLY_KNIFE_CABINET_PRESET_ID||String(fixture.shapeKey)==='knife-board-cabinet-closed';}

export const VISUAL_ONLY_DISH_DISPENSER_PRESET_ID='maruzen-msdl5151';
export function isVisualOnlyDishDispenser(fixture:Fixture):boolean {return fixture.assetPresetId===VISUAL_ONLY_DISH_DISPENSER_PRESET_ID||String(fixture.shapeKey)==='open-lift-dish-dispenser';}

export const VISUAL_ONLY_X_CART_PRESET_ID='yamazaki-ca387000xmb';
export function isVisualOnlyXCart(fixture:Fixture):boolean {return fixture.assetPresetId===VISUAL_ONLY_X_CART_PRESET_ID||String(fixture.shapeKey)==='x-frame-dust-cart-open';}

export const VISUAL_ONLY_UMBRELLA_STAND_PRESET_ID='yamazaki-ya97lidbl';
export function isVisualOnlyUmbrellaStand(fixture:Fixture):boolean {return fixture.assetPresetId===VISUAL_ONLY_UMBRELLA_STAND_PRESET_ID||String(fixture.shapeKey)==='umbrella-stand-octo-open';}

export const VISUAL_ONLY_GUIDE_POLE_PRESET_ID='yamazaki-yg41lpc';
export function isVisualOnlyGuidePole(fixture:Fixture):boolean {return fixture.assetPresetId===VISUAL_ONLY_GUIDE_POLE_PRESET_ID||String(fixture.shapeKey)==='guide-pole-belt-stowed';}

export const VISUAL_ONLY_SIGN_PRESET_ID='yamazaki-yo52lpc';
export function isVisualOnlySign(fixture:Fixture):boolean {return fixture.assetPresetId===VISUAL_ONLY_SIGN_PRESET_ID||String(fixture.shapeKey)==='sign-brilliant-c-blank';}

export const VISUAL_ONLY_BAKERY_CART_PRESET_ID='maruzen-mbrc620';
export function isVisualOnlyBakeryCart(fixture:Fixture):boolean {return fixture.assetPresetId===VISUAL_ONLY_BAKERY_CART_PRESET_ID||String(fixture.shapeKey)==='bakery-rack-cart-empty';}

export const VISUAL_ONLY_SUPPORT_CHAIR_PRESET_ID='yamazaki-yb173lle-min600';
export function isVisualOnlySupportChair(fixture:Fixture):boolean {return fixture.assetPresetId===VISUAL_ONLY_SUPPORT_CHAIR_PRESET_ID||String(fixture.shapeKey)==='stand-support-chair-min600';}

export const VISUAL_ONLY_THREE_SEAT_BENCH_PRESET_ID='yamazaki-yb168lwn';
export function isVisualOnlyThreeSeatBench(fixture:Fixture):boolean {return fixture.assetPresetId===VISUAL_ONLY_THREE_SEAT_BENCH_PRESET_ID||String(fixture.shapeKey)==='three-seat-plywood-bench';}

export const VISUAL_ONLY_SHOPPING_CART_PRESET_ID='yamato-pvn901ec100';
export function isVisualOnlyShoppingCart(fixture:Fixture):boolean {return fixture.assetPresetId===VISUAL_ONLY_SHOPPING_CART_PRESET_ID||String(fixture.shapeKey)==='shopping-cart-two-tier-empty';}

export const VISUAL_ONLY_FOLDED_BASKET_PRESET_ID='yamato-sl20-red-darkgray-folded';
export function isVisualOnlyFoldedBasket(fixture:Fixture):boolean {return fixture.assetPresetId===VISUAL_ONLY_FOLDED_BASKET_PRESET_ID||String(fixture.shapeKey)==='shopping-basket-perforated-folded';}

export const VISUAL_ONLY_GARMENT_RACK_PRESET_ID='storeexpress-61-818-91-2-black-min1160';
export function isVisualOnlyGarmentRack(fixture:Fixture):boolean {return fixture.assetPresetId===VISUAL_ONLY_GARMENT_RACK_PRESET_ID||String(fixture.shapeKey)==='garment-rack-h-base-min1160';}

export const VISUAL_ONLY_FITTING_ROOM_PRESET_ID='storeexpress-61-427-34-1-white-curtainless';
export function isVisualOnlyFittingRoom(fixture:Fixture):boolean {return fixture.assetPresetId===VISUAL_ONLY_FITTING_ROOM_PRESET_ID||String(fixture.shapeKey)==='fitting-room-curtainless-open-top';}

export const VISUAL_ONLY_SHOE_MIRROR_STOOL_PRESET_ID='storeexpress-61-139-7-1-shoe-mirror-stool';
export function isVisualOnlyShoeMirrorStool(fixture:Fixture):boolean {return fixture.assetPresetId===VISUAL_ONLY_SHOE_MIRROR_STOOL_PRESET_ID||String(fixture.shapeKey)==='shoe-mirror-stool-dual-ended';}

/** Read-only 2D local ±X end reference. Clip neighbour polygons to the
 * longitudinal strip (local ±depth/2) before measuring along X. No ray/visibility
 * or validated user clearance; walls and architectural blockers aren't included. */
export function measureFixtureLongitudinalEndClearance(source:Fixture,fixtures:readonly Fixture[]){
  if(fixturePlacementMode(source)!=='floor'||source.phase==='demolish'||source.supportFixtureId||source.hostWallId
    ||![source.x,source.y,source.width,source.depth,source.rotation].every(Number.isFinite)||source.width<=0||source.depth<=0)return null;
  const cx=source.x+source.width/2,cy=source.y+source.depth/2,rad=source.rotation*Math.PI/180,c=Math.cos(rad),s=Math.sin(rad);
  const local=(p:Point):Point=>({x:(p.x-cx)*c+(p.y-cy)*s,y:-(p.x-cx)*s+(p.y-cy)*c});
  const clip=(poly:Point[],limit:number,above:boolean):Point[]=>{
    const out:Point[]=[];if(!poly.length)return out;
    const within=(p:Point)=>above?p.y>=limit:p.y<=limit;
    for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],aIn=within(a),bIn=within(b);
      if(aIn)out.push(a);
      if(aIn!==bIn){const t=(limit-a.y)/(b.y-a.y);out.push({x:a.x+(b.x-a.x)*t,y:limit});}
    }return out;
  };
  const candidates=fixtures.filter(peer=>isFloorFixtureAlignmentReference(source,peer)).map(peer=>{
    const strip=clip(clip(fixturePolygon(peer).map(local),-source.depth/2,true),source.depth/2,false);
    return strip.length?{peer,min:Math.min(...strip.map(p=>p.x)),max:Math.max(...strip.map(p=>p.x))}:null;
  }).filter((v):v is NonNullable<typeof v>=>v!==null);
  const normalize=(a:number)=>((a%360)+360)%360;
  return ([-1,1] as const).map(sign=>{
    const end=sign*source.width/2;
    const nearest=candidates.map(({peer,min,max})=>{
      const reaches=sign===1?max>=end-1e-9:min<=end+1e-9;
      if(!reaches)return null;
      const raw=sign===1?min-end:end-max;
      return {id:peer.id,name:peer.name,gap:raw<=1e-9?0:raw,relation:raw< -1e-9?'crosses-end' as const:raw<=1e-9?'touching-end' as const:'separated' as const};
    }).filter((v):v is NonNullable<typeof v>=>v!==null).sort((a,b)=>a.gap-b.gap||Number(b.relation==='crosses-end')-Number(a.relation==='crosses-end')||a.id.localeCompare(b.id))[0]??null;
    return {sign,heading:normalize(source.rotation+(sign===1?0:180)),point:{x:cx+c*end,y:cy+s*end},nearest};
  });
}

export const VISUAL_ONLY_DIGITAL_A_FRAME_PRESET_ID='first-comabo-cm691-yellow-open';
export function isVisualOnlyDigitalAFrame(fixture:Fixture):boolean {return fixture.assetPresetId===VISUAL_ONLY_DIGITAL_A_FRAME_PRESET_ID||String(fixture.shapeKey)==='signage-digital-a-frame-open';}

export const VISUAL_ONLY_MSHC_RAMP_PRESET_ID='maruzen-mshc30se-ramp-reference';
/** This depicts only a floor-standing closed cabinet and the drawing ramp reference.
 * Reject tabletop/wall/ceiling use and any load-bearing support on retained identity or shape. */
export function isVisualOnlyMshcRamp(fixture:Fixture):boolean {return fixture.assetPresetId===VISUAL_ONLY_MSHC_RAMP_PRESET_ID||String(fixture.shapeKey)==='cart-in-disinfection-cabinet-ramp-reference';}
/** The body and projected ramp dimensions are reference values, not a certified
 * usable installation clearance or ramp rise. Only the unchanged exact envelope
 * has these model coordinates; no inference on resized/misidentified geometry. */
export function mshcRampNominal(fixture:Fixture){
  if(fixture.assetPresetId!==VISUAL_ONLY_MSHC_RAMP_PRESET_ID||fixture.shapeKey!=='cart-in-disinfection-cabinet-ramp-reference'
    ||fixture.kind!=='custom'||fixture.manufacturer!=='マルゼン'||fixture.model!=='MSHC-30SE'
    ||fixturePlacementMode(fixture)!=='floor'||fixture.phase==='demolish'||fixture.supportFixtureId||fixture.hostWallId
    ||![fixture.width,fixture.depth,fixture.height].every(Number.isFinite)||Math.abs(fixture.width-1.35)>1e-6||Math.abs(fixture.depth-1.3)>1e-6||Math.abs((fixture.height??NaN)-2)>1e-6)return null;
  return {widthMm:1350,depthMm:1300,heightMm:2000,bodyDepthMm:1000,rampDepthMm:300,estimatedRiseMm:25};
}

export const MIH02C_PRESET_ID='maruzen-mih02c-raised135-static';
/** Static OFF induction exterior only, complete projected support geometry, no actual load/heat/operation. */
export function isMih02cReference(fixture:Fixture):boolean {return fixture.assetPresetId===MIH02C_PRESET_ID||fixture.shapeKey==='induction-single-raised-rear-static';}
export function mih02cNominal(fixture:Fixture):boolean {
 return fixture.assetPresetId===MIH02C_PRESET_ID&&fixture.shapeKey==='induction-single-raised-rear-static'
  &&fixture.kind==='custom'&&fixture.manufacturer==='マルゼン'&&fixture.model==='MIH-02C'
  &&fixture.placementMode==='surface'&&fixture.phase!=='demolish'
  &&!fixture.hostWallId&&fixture.hostWallSide===undefined&&fixture.wallMountBaseElevation===undefined
  &&[fixture.x,fixture.y,fixture.rotation,fixture.width,fixture.depth,fixture.height].every(Number.isFinite)
  &&Math.abs(fixture.width-.3)<=1e-9&&Math.abs(fixture.depth-.45)<=1e-9&&Math.abs((fixture.height??0)-.135)<=1e-9;
}
export const MOD2_PRESET_ID='cimbali-mod2-empty-hopper';
/** Static OFF empty-hopper exterior; geometric support only, no functional or load admission. */
export function isMod2Reference(fixture:Fixture):boolean {return fixture.assetPresetId===MOD2_PRESET_ID||fixture.shapeKey==='coffee-grinder-empty-hopper-static';}
export function mod2Nominal(fixture:Fixture):boolean {
 return fixture.assetPresetId===MOD2_PRESET_ID&&fixture.shapeKey==='coffee-grinder-empty-hopper-static'
  &&fixture.kind==='custom'&&fixture.manufacturer==='ラ・チンバリ'&&fixture.model==='MOD-2 (MAGNUM ON DEMAND)'
  &&fixture.placementMode==='surface'&&fixture.phase!=='demolish'
  &&!fixture.hostWallId&&fixture.hostWallSide===undefined&&fixture.wallMountBaseElevation===undefined
  &&[fixture.x,fixture.y,fixture.rotation,fixture.width,fixture.depth,fixture.height].every(Number.isFinite)
  &&Math.abs(fixture.width-.215)<=1e-9&&Math.abs(fixture.depth-.405)<=1e-9&&Math.abs((fixture.height??0)-.625)<=1e-9;
}
export const CIMBALI_M26_PRESET_ID='cimbali-m26dt2cptts-handle600';
/** Drawing shown handle pose only; full envelope geometric support, not actual heat/load/safety. */
export function isCimbaliM26Reference(fixture:Fixture):boolean {return fixture.assetPresetId===CIMBALI_M26_PRESET_ID||fixture.shapeKey==='espresso-two-group-static';}
export function cimbaliM26Nominal(fixture:Fixture):boolean {
 return fixture.assetPresetId===CIMBALI_M26_PRESET_ID&&fixture.shapeKey==='espresso-two-group-static'
  &&fixture.kind==='custom'&&fixture.manufacturer==='ラ・チンバリ'&&fixture.model==='M26-DT/2CPT(TS)'
  &&fixture.placementMode==='surface'&&fixture.phase!=='demolish'
  &&!fixture.hostWallId&&fixture.hostWallSide===undefined&&fixture.wallMountBaseElevation===undefined
  &&[fixture.x,fixture.y,fixture.rotation,fixture.width,fixture.depth,fixture.height].every(Number.isFinite)
  &&Math.abs(fixture.width-.604)<=1e-9&&Math.abs(fixture.depth-.6)<=1e-9&&Math.abs((fixture.height??0)-.558)<=1e-9;
}
export const SSC05MSD_PRESET_ID='maruzen-ssc05msd-fixed740625715';
/** Fixed-component closed drawing reference; whole modeled footprint requires grounded geometric support, not actual load/heat safety. */
export function isSsc05msdReference(fixture:Fixture):boolean {return fixture.assetPresetId===SSC05MSD_PRESET_ID||fixture.shapeKey==='combi-oven-static-glass-closed';}
export function ssc05msdNominal(fixture:Fixture):boolean {
 return fixture.assetPresetId===SSC05MSD_PRESET_ID&&fixture.shapeKey==='combi-oven-static-glass-closed'
  &&fixture.kind==='custom'&&fixture.manufacturer==='マルゼン'&&fixture.model==='SSC-05MSD'
  &&fixture.placementMode==='surface'&&fixture.phase!=='demolish'
  &&!fixture.hostWallId&&fixture.hostWallSide===undefined&&fixture.wallMountBaseElevation===undefined
  &&[fixture.x,fixture.y,fixture.rotation,fixture.width,fixture.depth,fixture.height].every(Number.isFinite)
  &&Math.abs(fixture.width-.74)<=1e-9&&Math.abs(fixture.depth-.625)<=1e-9&&Math.abs((fixture.height??0)-.715)<=1e-9;
}
export const SSU1_PRESET_ID='toshibatec-ssu1-156-20deg';
/** Static portrait terminal at 20 degrees; full envelope support, not base-only. */
export function isVisualOnlySsu1(fixture:Fixture):boolean {return fixture.assetPresetId===SSU1_PRESET_ID||fixture.shapeKey==='pos-portrait-156-fixed20';}
export function ssu1Nominal(fixture:Fixture):boolean {
 return fixture.assetPresetId===SSU1_PRESET_ID&&fixture.shapeKey==='pos-portrait-156-fixed20'
  &&fixture.kind==='register'&&fixture.manufacturer==='東芝テック'&&fixture.model==='WILLPOS-One SS-U1 15.6型 対面POS/セルフレジタイプ'
  &&fixture.placementMode==='surface'&&fixture.phase!=='demolish'
  &&!fixture.hostWallId&&fixture.hostWallSide===undefined&&fixture.wallMountBaseElevation===undefined
  &&[fixture.x,fixture.y,fixture.rotation,fixture.width,fixture.depth,fixture.height].every(Number.isFinite)
  &&Math.abs(fixture.width-.237)<=1e-9&&Math.abs(fixture.depth-.200)<=1e-9&&Math.abs((fixture.height??0)-.6575)<=1e-9;
}
export const QT30H_PRESET_ID='toshibatec-qt30h-12-black-18deg';
/** Independent static black terminal fixed at 18 degrees: not a support surface or operated device. */
export function isVisualOnlyQt30h(fixture:Fixture):boolean {return fixture.assetPresetId===QT30H_PRESET_ID||fixture.shapeKey==='pos-flat-12-fixed18';}
export function qt30hNominal(fixture:Fixture):boolean {
  return fixture.assetPresetId===QT30H_PRESET_ID&&fixture.shapeKey==='pos-flat-12-fixed18'
    &&fixture.kind==='register'&&fixture.manufacturer==='東芝テック'&&fixture.model==='WILLPOS-Touch QT-30H 12.1型'
    &&fixture.placementMode==='surface'&&fixture.phase!=='demolish'
    &&!fixture.hostWallId&&fixture.hostWallSide===undefined&&fixture.wallMountBaseElevation===undefined
    &&[fixture.x,fixture.y,fixture.rotation,fixture.width,fixture.depth,fixture.height].every(Number.isFinite)
    &&Math.abs(fixture.width-.295)<=1e-9&&Math.abs(fixture.depth-.265)<=1e-9&&Math.abs((fixture.height??0)-.142)<=1e-9;
}

export const QT300_PRESET_ID='toshibatec-qt300-15-white-max419';
/** Static terminal, not a load-bearing support surface or authenticated floor/wall/ceiling object. */
export function isVisualOnlyQt300(fixture:Fixture):boolean {return fixture.assetPresetId===QT300_PRESET_ID||fixture.shapeKey==='pos-compact-15-integrated-printer';}
export function qt300Nominal(fixture:Fixture):boolean {
  return fixture.assetPresetId===QT300_PRESET_ID&&fixture.shapeKey==='pos-compact-15-integrated-printer'
    &&fixture.kind==='register'&&fixture.manufacturer==='東芝テック'&&fixture.model==='QT-300'
    &&fixture.placementMode==='surface'&&fixture.phase!=='demolish'
    &&!fixture.hostWallId&&fixture.hostWallSide===undefined&&fixture.wallMountBaseElevation===undefined
    &&[fixture.x,fixture.y,fixture.rotation,fixture.width,fixture.depth,fixture.height].every(Number.isFinite)
    &&Math.abs(fixture.width-.359)<=1e-9&&Math.abs(fixture.depth-.28)<=1e-9&&Math.abs((fixture.height??0)-.419)<=1e-9;
}
/** Native reference only: grounded whole rectangular envelope, unique authored chain.
 * No structural capacity, physical stability, payment, electricity or actual printer functionality. */
function hasGroundedStrictTerminalReference(fixture:Fixture,fixtures:Fixture[]):boolean {
  if(fixture.placementMode!=='surface'||fixture.phase==='demolish'
    ||!Number.isFinite(fixture.height)||fixture.height!<=0||fixtures.filter(item=>item.id===fixture.id).length!==1
    ||!hasGroundedGeometricSupport(fixture,fixtures))return false;
  let child=fixture;const visited=new Set<string>();
  while(fixturePlacementMode(child)==='surface'){
    if(visited.has(child.id)||child.hostWallId||child.hostWallSide!==undefined||child.wallMountBaseElevation!==undefined)return false;
    visited.add(child.id);
    const matches=fixtures.filter(item=>item.id===child.supportFixtureId);
    if(matches.length!==1)return false;
    const parent=matches[0],plane=fixtureSupportPlane(parent);
    if(!plane||!Number.isFinite(parent.height)||parent.height!<=0||![plane.x,plane.y,plane.width,plane.depth,plane.rotation,plane.height].every(Number.isFinite)||plane.width<=0||plane.depth<=0||plane.height<=0
      ||!polygonInsidePolygon(fixturePolygon(child),fixturePolygon({...parent,...plane}),1e-9))return false;
    child=parent;
  }
  return fixturePlacementMode(child)==='floor'&&!child.supportFixtureId&&!child.hostWallId&&child.hostWallSide===undefined&&child.wallMountBaseElevation===undefined;
}
export function hasGroundedQt300Reference(fixture:Fixture,fixtures:Fixture[]):boolean {
  return isVisualOnlyQt300(fixture)&&hasGroundedStrictTerminalReference(fixture,fixtures);
}
export function hasGroundedMih02cReference(fixture:Fixture,fixtures:Fixture[]):boolean {
 return isMih02cReference(fixture)&&hasGroundedStrictTerminalReference(fixture,fixtures);
}
export function hasValidMih02cSupport(fixture:Fixture,fixtures:Fixture[]):boolean {
 return mih02cNominal(fixture)&&hasGroundedMih02cReference(fixture,fixtures);
}
export function hasGroundedMod2Reference(fixture:Fixture,fixtures:Fixture[]):boolean {
 return isMod2Reference(fixture)&&hasGroundedStrictTerminalReference(fixture,fixtures);
}
export function hasValidMod2Support(fixture:Fixture,fixtures:Fixture[]):boolean {
 return mod2Nominal(fixture)&&hasGroundedMod2Reference(fixture,fixtures);
}
export function hasGroundedCimbaliM26Reference(fixture:Fixture,fixtures:Fixture[]):boolean {
 return isCimbaliM26Reference(fixture)&&hasGroundedStrictTerminalReference(fixture,fixtures);
}
export function hasValidCimbaliM26Support(fixture:Fixture,fixtures:Fixture[]):boolean {
 return cimbaliM26Nominal(fixture)&&hasGroundedCimbaliM26Reference(fixture,fixtures);
}
export function hasGroundedSsc05msdReference(fixture:Fixture,fixtures:Fixture[]):boolean {
 return isSsc05msdReference(fixture)&&hasGroundedStrictTerminalReference(fixture,fixtures);
}
export function hasValidSsc05msdSupport(fixture:Fixture,fixtures:Fixture[]):boolean {
 return ssc05msdNominal(fixture)&&hasGroundedSsc05msdReference(fixture,fixtures);
}
export function hasGroundedSsu1Reference(fixture:Fixture,fixtures:Fixture[]):boolean {
  return isVisualOnlySsu1(fixture)&&hasGroundedStrictTerminalReference(fixture,fixtures);
}
export function hasValidSsu1Support(fixture:Fixture,fixtures:Fixture[]):boolean {
  return ssu1Nominal(fixture)&&hasGroundedSsu1Reference(fixture,fixtures);
}
export function hasGroundedQt30hReference(fixture:Fixture,fixtures:Fixture[]):boolean {
  return isVisualOnlyQt30h(fixture)&&hasGroundedStrictTerminalReference(fixture,fixtures);
}
export function hasValidQt30hSupport(fixture:Fixture,fixtures:Fixture[]):boolean {
  return qt30hNominal(fixture)&&hasGroundedQt30hReference(fixture,fixtures);
}
export function hasValidQt300Support(fixture:Fixture,fixtures:Fixture[]):boolean {
  return qt300Nominal(fixture)&&hasGroundedQt300Reference(fixture,fixtures);
}

export const VISUAL_ONLY_WEB_SPEEZA_S_PRESET_ID='teraoka-webspeeza-sl-s';
/** Exact static checkout stand; no separately placed equipment or load-bearing worktop is authenticated. */
export function isVisualOnlyWebSpeezaS(fixture:Fixture):boolean {return fixture.assetPresetId===VISUAL_ONLY_WEB_SPEEZA_S_PRESET_ID||String(fixture.shapeKey)==='pos-checkout-lane-tower';}
export const VISUAL_ONLY_NOCRIA_X_PRESET_ID='fujitsu-as-x404r2';
/** Static wall appliance, not a load-bearing support or tabletop appliance. */
export function isVisualOnlyNocriaX(fixture:Fixture):boolean {return fixture.assetPresetId===VISUAL_ONLY_NOCRIA_X_PRESET_ID||String(fixture.shapeKey)==='aircon-wall-dual-side-pods';}
export const WIRE_WAGON_PRESET_ID='storeexpress-61-753-26-4-black-wire-maxdepth';
/** Static one-tier reference; neither caster geometry nor basket shelf admits load/support. */
export function isWireWagonReference(fixture:Fixture):boolean {return fixture.assetPresetId===WIRE_WAGON_PRESET_ID||fixture.shapeKey==='wire-wagon-single-lowest-reference';}
export function wireWagonNominal(fixture:Fixture):boolean {
 return fixture.assetPresetId===WIRE_WAGON_PRESET_ID&&fixture.shapeKey==='wire-wagon-single-lowest-reference'
  &&fixture.kind==='shelf'&&fixture.manufacturer==='ストア・エキスプレス'&&fixture.model==='61-753-26-4'
  &&fixture.placementMode==='floor'&&fixture.phase!=='demolish'&&!fixture.supportFixtureId&&!fixture.hostWallId
  &&fixture.hostWallSide===undefined&&fixture.wallMountBaseElevation===undefined
  &&[fixture.x,fixture.y,fixture.rotation,fixture.width,fixture.depth,fixture.height].every(Number.isFinite)
  &&Math.abs(fixture.width-.6)<=1e-9&&Math.abs(fixture.depth-.45)<=1e-9&&Math.abs((fixture.height??0)-.86)<=1e-9;
}
export const JCMC310_PRESET_ID='jcm-jcmc310-closed';
/** Static opaque closed reference; neither lid nor casters admit load/support. */
export function isJcmc310ClosedReference(fixture:Fixture):boolean {return fixture.assetPresetId===JCMC310_PRESET_ID||fixture.shapeKey==='chest-freezer-lid-closed';}
export function jcmc310ClosedNominal(fixture:Fixture):boolean {
 return fixture.assetPresetId===JCMC310_PRESET_ID&&fixture.shapeKey==='chest-freezer-lid-closed'
  &&fixture.kind==='fridge'&&fixture.manufacturer==='JCM'&&fixture.model==='JCMC-310'
  &&fixture.placementMode==='floor'&&fixture.phase!=='demolish'&&!fixture.supportFixtureId&&!fixture.hostWallId
  &&fixture.hostWallSide===undefined&&fixture.wallMountBaseElevation===undefined
  &&[fixture.x,fixture.y,fixture.rotation,fixture.width,fixture.depth,fixture.height].every(Number.isFinite)
  &&Math.abs(fixture.width-1.104)<=1e-9&&Math.abs(fixture.depth-.743)<=1e-9&&Math.abs((fixture.height??0)-.852)<=1e-9;
}
export const CL513_PRESET_ID='yamazaki-cl513000xmb-closed';
/** Static opaque closed cleaning locker, no inside inventory, no support or functional admission. */
export function isCl513ClosedReference(fixture:Fixture):boolean {return fixture.assetPresetId===CL513_PRESET_ID||fixture.shapeKey==='cleaning-locker-single-door-closed';}
export function cl513ClosedNominal(fixture:Fixture):boolean {
 return fixture.assetPresetId===CL513_PRESET_ID&&fixture.shapeKey==='cleaning-locker-single-door-closed'
  &&fixture.kind==='custom'&&fixture.manufacturer==='山崎産業'&&fixture.model==='CL513-000X-MB'
  &&fixture.placementMode==='floor'&&fixture.phase!=='demolish'&&!fixture.supportFixtureId&&!fixture.hostWallId
  &&fixture.hostWallSide===undefined&&fixture.wallMountBaseElevation===undefined
  &&[fixture.x,fixture.y,fixture.rotation,fixture.width,fixture.depth,fixture.height].every(Number.isFinite)
  &&Math.abs(fixture.width-.455)<=1e-9&&Math.abs(fixture.depth-.4)<=1e-9&&Math.abs((fixture.height??0)-1.79)<=1e-9;
}
export const BASKET_STAND_PRESET_ID='storeexpress-61-778-61-2-black-net-basket-three-tier';
/** Static three-tier open baskets, no load/support admission or caster motion. */
export function isBasketStandReference(fixture:Fixture):boolean {return fixture.assetPresetId===BASKET_STAND_PRESET_ID||fixture.shapeKey==='basket-stand-three-tier-open';}
export function basketStandNominal(fixture:Fixture):boolean {
 return fixture.assetPresetId===BASKET_STAND_PRESET_ID&&fixture.shapeKey==='basket-stand-three-tier-open'
  &&fixture.kind==='shelf'&&fixture.manufacturer==='ストア・エキスプレス'&&fixture.model==='61-778-61-2'
  &&fixture.placementMode==='floor'&&fixture.phase!=='demolish'&&!fixture.supportFixtureId&&!fixture.hostWallId
  &&fixture.hostWallSide===undefined&&fixture.wallMountBaseElevation===undefined
  &&[fixture.x,fixture.y,fixture.rotation,fixture.width,fixture.depth,fixture.height].every(Number.isFinite)
  &&Math.abs(fixture.width-.32)<=1e-9&&Math.abs(fixture.depth-.345)<=1e-9&&Math.abs((fixture.height??0)-.9)<=1e-9;
}
export const KALLAX_UPRIGHT_PRESET_ID='ikea-kallax-20351884-white-upright';
/** Mandatory manufacturer wall fixation is a warning; geometric floor placement never proves actual attachment. */
export function isKallaxUprightReference(fixture:Fixture):boolean {return fixture.assetPresetId===KALLAX_UPRIGHT_PRESET_ID||fixture.shapeKey==='shelf-cube-eight-open-upright';}
export function kallaxUprightNominal(fixture:Fixture):boolean {
 return fixture.assetPresetId===KALLAX_UPRIGHT_PRESET_ID&&fixture.shapeKey==='shelf-cube-eight-open-upright'
  &&fixture.kind==='shelf'&&fixture.manufacturer==='IKEA'&&fixture.model==='KALLAX 203.518.84'
  &&fixture.placementMode==='floor'&&fixture.phase!=='demolish'&&!fixture.supportFixtureId&&!fixture.hostWallId
  &&fixture.hostWallSide===undefined&&fixture.wallMountBaseElevation===undefined
  &&[fixture.x,fixture.y,fixture.rotation,fixture.width,fixture.depth,fixture.height].every(Number.isFinite)
  &&Math.abs(fixture.width-.765)<=1e-9&&Math.abs(fixture.depth-.39)<=1e-9&&Math.abs((fixture.height??0)-1.465)<=1e-9;
}
export const BILLY_PRESET_ID='ikea-billy-80-202';
/** Same catalog ID, but only an explicitly authored new shape applies the new strict role.
 * Historic shelf-open / missing-shape fixtures retain existing generic placement behavior. */
export function isBillyAnchoringReference(fixture:Fixture):boolean {return fixture.shapeKey==='bookcase-six-bay-anchoring-reference';}
export function isBillyKnownFamily(fixture:Fixture):boolean {return fixture.assetPresetId===BILLY_PRESET_ID||isBillyAnchoringReference(fixture);}
export function billyNominal(fixture:Fixture):boolean {
  return fixture.assetPresetId===BILLY_PRESET_ID&&isBillyAnchoringReference(fixture)
    &&fixture.kind==='shelf'&&fixture.manufacturer==='IKEA'&&fixture.model==='BILLY 005.220.47 / white'
    &&fixture.placementMode==='floor'&&fixture.phase!=='demolish'&&!fixture.supportFixtureId&&!fixture.hostWallId
    &&fixture.hostWallSide===undefined&&fixture.wallMountBaseElevation===undefined
    &&[fixture.x,fixture.y,fixture.rotation,fixture.width,fixture.depth,fixture.height].every(Number.isFinite)
    &&Math.abs(fixture.width-.8)<=1e-9&&Math.abs(fixture.depth-.28)<=1e-9&&Math.abs((fixture.height??0)-2.02)<=1e-9;
}
export const BKW62K_PRESET_ID='combiwith-bkw62k-open-reference';
/** Static open visual reference only, no guest seating or physical installation certification. */
export function isBkw62kOpenReference(fixture:Fixture):boolean {
 return fixture.assetPresetId===BKW62K_PRESET_ID||fixture.shapeKey==='baby-seat-wall-open-reference';
}
export function bkw62kOpenNominal(fixture:Fixture):boolean {
 return fixture.assetPresetId===BKW62K_PRESET_ID&&fixture.shapeKey==='baby-seat-wall-open-reference'
  &&fixture.kind==='custom'&&fixture.manufacturer==='コンビウィズ'&&fixture.model==='BK-W62K'
  &&fixture.placementMode==='wall'&&fixture.phase!=='demolish'&&!fixture.supportFixtureId
  &&[fixture.x,fixture.y,fixture.rotation,fixture.width,fixture.depth,fixture.height].every(Number.isFinite)
  &&Math.abs(fixture.width-.286)<=1e-9&&Math.abs(fixture.depth-.28)<=1e-9&&Math.abs((fixture.height??0)-.676)<=1e-9;
}
export const GK2509S3_PRESET_ID='mitsubishi-gk2509s3-wall-reference';
/** Static horizontal wall air-curtain geometry; no physical airflow / installation certification. */
export function isGk2509s3Reference(fixture:Fixture):boolean {
 return fixture.assetPresetId===GK2509S3_PRESET_ID||fixture.shapeKey==='air-curtain-wall-horizontal-static';
}
export function gk2509s3Nominal(fixture:Fixture):boolean {
 return fixture.assetPresetId===GK2509S3_PRESET_ID&&fixture.shapeKey==='air-curtain-wall-horizontal-static'
  &&fixture.kind==='aircon'&&fixture.manufacturer==='三菱電機'&&fixture.model==='GK-2509S3'
  &&fixture.placementMode==='wall'&&fixture.phase!=='demolish'&&!fixture.supportFixtureId
  &&[fixture.x,fixture.y,fixture.rotation,fixture.width,fixture.depth,fixture.height].every(Number.isFinite)
  &&Math.abs(fixture.width-.9)<=1e-9&&Math.abs(fixture.depth-.215)<=1e-9&&Math.abs((fixture.height??0)-.153)<=1e-9;
}
export const JTSB116LH_PRESET_ID='mitsubishi-jtsb116lh-wall-reference';
/** Static upright side-open wall hand dryer; no physical airflow or hand clearance certification. */
export function isJtsb116lhReference(fixture:Fixture):boolean {
 return fixture.assetPresetId===JTSB116LH_PRESET_ID||fixture.shapeKey==='hand-dryer-wall-open-static';
}
export function jtsb116lhNominal(fixture:Fixture):boolean {
 return fixture.assetPresetId===JTSB116LH_PRESET_ID&&fixture.shapeKey==='hand-dryer-wall-open-static'
  &&fixture.kind==='custom'&&fixture.manufacturer==='三菱電機'&&fixture.model==='JT-SB116LH-W'
  &&fixture.placementMode==='wall'&&fixture.phase!=='demolish'&&!fixture.supportFixtureId
  &&[fixture.x,fixture.y,fixture.rotation,fixture.width,fixture.depth,fixture.height].every(Number.isFinite)
  &&Math.abs(fixture.width-.3)<=1e-9&&Math.abs(fixture.depth-.221)<=1e-9&&Math.abs((fixture.height??0)-.755)<=1e-9;
}
export const YH650_PRESET_ID='toto-yh650-white-empty-wall';
/** Static empty dual paper holder; no physical operations, shelf load or installation certification. */
export function isYh650Reference(fixture:Fixture):boolean {
 return fixture.assetPresetId===YH650_PRESET_ID||fixture.shapeKey==='paper-holder-dual-empty-wall-static';
}
export function yh650Nominal(fixture:Fixture):boolean {
 return fixture.assetPresetId===YH650_PRESET_ID&&fixture.shapeKey==='paper-holder-dual-empty-wall-static'
  &&fixture.kind==='custom'&&fixture.manufacturer==='TOTO'&&fixture.model==='YH650#NW1'
  &&fixture.placementMode==='wall'&&fixture.phase!=='demolish'&&!fixture.supportFixtureId
  &&[fixture.x,fixture.y,fixture.rotation,fixture.width,fixture.depth,fixture.height].every(Number.isFinite)
  &&Math.abs(fixture.width-.325)<=1e-9&&Math.abs(fixture.depth-.110)<=1e-9&&Math.abs((fixture.height??0)-.097)<=1e-9;
}
export const DAIKIN_CLOSED_PRESET_ID='daikin-f40ztep-w-indoor-closed';
/** Closed indoor body reference, not plate, open panel, installation or support. */
export function isDaikinClosedReference(fixture:Fixture):boolean {return fixture.assetPresetId===DAIKIN_CLOSED_PRESET_ID||fixture.shapeKey==='aircon-wall-closed-rounded';}
export function daikinClosedNominal(fixture:Fixture):boolean {
 return fixture.assetPresetId===DAIKIN_CLOSED_PRESET_ID&&fixture.shapeKey==='aircon-wall-closed-rounded'
  &&fixture.kind==='aircon'&&fixture.manufacturer==='ダイキン工業'&&fixture.model==='F40ZTEP-W'
  &&fixture.placementMode==='wall'&&fixture.phase!=='demolish'&&!fixture.supportFixtureId
  &&[fixture.x,fixture.y,fixture.rotation,fixture.width,fixture.depth,fixture.height].every(Number.isFinite)
  &&Math.abs(fixture.width-.770)<=1e-9&&Math.abs(fixture.depth-.233)<=1e-9&&Math.abs((fixture.height??0)-.285)<=1e-9;
}
export const TRE3S120_BG_PRESET_ID='tanico-tre3s120-bg1000';
/** Standard worktop850 plus fixed BG150, dry three-bowl reference only. */
export function isTre3s120BgReference(fixture:Fixture):boolean {return fixture.assetPresetId===TRE3S120_BG_PRESET_ID||fixture.shapeKey==='sink-triple-backguard-open';}
export function tre3s120BgNominal(fixture:Fixture):boolean {
 return fixture.assetPresetId===TRE3S120_BG_PRESET_ID&&fixture.shapeKey==='sink-triple-backguard-open'
  &&fixture.kind==='sink'&&fixture.manufacturer==='タニコー'&&fixture.model==='TRE-3S-120'
  &&fixture.placementMode==='floor'&&fixture.phase!=='demolish'&&!fixture.supportFixtureId&&!fixture.hostWallId
  &&fixture.hostWallSide===undefined&&fixture.wallMountBaseElevation===undefined
  &&[fixture.x,fixture.y,fixture.rotation,fixture.width,fixture.depth,fixture.height].every(Number.isFinite)
  &&Math.abs(fixture.width-1.2)<=1e-9&&Math.abs(fixture.depth-.6)<=1e-9&&Math.abs((fixture.height??0)-1)<=1e-9;
}
export const MBK4_PRESET_ID='maruzen-mbk4-stand770645850';
export const MBK4_SHAPE='stand-seven-rail-open-bay-reference';
/** Either dedicated token excludes top support and surface/wall/ceiling placement after edits. */
export function isMbk4Reference(f:Fixture):boolean {
 return f.assetPresetId===MBK4_PRESET_ID||f.shapeKey===MBK4_SHAPE;
}
export function mbk4ExplicitFloor(f:Fixture):boolean {
 return f.placementMode==='floor'&&f.phase!=='demolish'
  &&f.supportFixtureId===undefined&&f.hostWallId===undefined
  &&f.hostWallSide===undefined&&f.wallMountBaseElevation===undefined;
}
export function mbk4Identity(f:Fixture):boolean {
 return f.assetPresetId===MBK4_PRESET_ID&&f.shapeKey===MBK4_SHAPE
  &&f.kind==='custom'&&f.manufacturer==='マルゼン'&&f.model==='MBK-4';
}
/** Original independent empty stand envelope only; never qualifies as an assembled oven/support. */
export function mbk4Nominal(f:Fixture):boolean {
 return mbk4Identity(f)&&mbk4ExplicitFloor(f)&&f.adjustment===undefined
  &&typeof f.levelId==='string'&&f.levelId.length>0
  &&[f.x,f.y,f.rotation,f.width,f.depth,f.height].every(Number.isFinite)
  &&Math.abs(f.width-.770)<=1e-9&&Math.abs(f.depth-.645)<=1e-9&&Math.abs((f.height??0)-.850)<=1e-9;
}
export const MIHL10_PRESET_ID='maruzen-mihl10-back1325-reference';
export const MIHL10_SHAPE='induction-floor-single-plate-tall-backguard-static-reference';
/** Either dedicated token excludes top support and surface/wall/ceiling placement after edits. */
export function isMihl10Reference(f:Fixture):boolean {
 return f.assetPresetId===MIHL10_PRESET_ID||f.shapeKey===MIHL10_SHAPE;
}
export function mihl10ExplicitFloor(f:Fixture):boolean {
 return f.placementMode==='floor'&&f.phase!=='demolish'
  &&f.supportFixtureId===undefined&&f.hostWallId===undefined
  &&f.hostWallSide===undefined&&f.wallMountBaseElevation===undefined;
}
export function mihl10Identity(f:Fixture):boolean {
 return f.assetPresetId===MIHL10_PRESET_ID&&f.shapeKey===MIHL10_SHAPE
  &&f.kind==='custom'&&f.manufacturer==='マルゼン'&&f.model==='MIHL-10'
  &&f.sourceUrl==='https://www.maruzen-kitchen.co.jp/pdf/syouninzu/MIHL-10.pdf';
}
/** Exact independent planning reference including an estimated front 15mm projection; not nominal or installed dimensions. */
export function mihl10Nominal(f:Fixture):boolean {
 return mihl10Identity(f)&&mihl10ExplicitFloor(f)&&f.adjustment===undefined
  &&typeof f.levelId==='string'&&f.levelId.length>0
  &&[f.x,f.y,f.rotation,f.width,f.depth,f.height].every(Number.isFinite)
  &&Math.abs(f.width-.600)<=1e-9&&Math.abs(f.depth-.765)<=1e-9&&Math.abs((f.height??0)-1.325)<=1e-9;
}
export const MRS060_PRESET_ID='galilei-mrs060fwsr2-15-closed-rear7435-reference';
export const MRS060_SHAPE='freezer-single-glass-door-six-shelf-closed-reference';
/** Either dedicated token excludes top support and surface/wall/ceiling placement after edits. */
export function isMrs060Reference(f:Fixture):boolean {
 return f.assetPresetId===MRS060_PRESET_ID||f.shapeKey===MRS060_SHAPE;
}
export function mrs060ExplicitFloor(f:Fixture):boolean {
 return f.placementMode==='floor'&&f.phase!=='demolish'
  &&f.supportFixtureId===undefined&&f.hostWallId===undefined
  &&f.hostWallSide===undefined&&f.wallMountBaseElevation===undefined;
}
export function mrs060Identity(f:Fixture):boolean {
 return f.assetPresetId===MRS060_PRESET_ID&&f.shapeKey===MRS060_SHAPE
  &&f.kind==='fridge'&&f.manufacturer==='フクシマガリレイ株式会社'&&f.model==='MRS-060FWSR2-15'
  &&f.sourceUrl==='https://www.galilei.co.jp/Files/siyozu/MRS-060FWSR2-15.pdf';
}
/** Exact independent planning reference closed front and rear drawn reference; not nominal or installed dimensions. */
export function mrs060Nominal(f:Fixture):boolean {
 return mrs060Identity(f)&&mrs060ExplicitFloor(f)&&f.adjustment===undefined
  &&typeof f.levelId==='string'&&f.levelId.length>0
  &&[f.x,f.y,f.rotation,f.width,f.depth,f.height].every(Number.isFinite)
  &&Math.abs(f.width-.602)<=1e-9&&Math.abs(f.depth-.7435)<=1e-9&&Math.abs((f.height??0)-1.500)<=1e-9;
}
export const NKB120_PRESET_ID='aichi-display-nkb120-back-open-box-shelf-reference';
export const NKB120_SHAPE='shelf-back-open-two-box-sliding-storage-reference';
/** Either dedicated token excludes support/alternate mounting after edits. */
export function isNkb120Reference(f:Fixture):boolean {return f.assetPresetId===NKB120_PRESET_ID||f.shapeKey===NKB120_SHAPE;}
export function nkb120ExplicitFloor(f:Fixture):boolean {return f.placementMode==='floor'&&f.phase!=='demolish'&&f.supportFixtureId===undefined&&f.hostWallId===undefined&&f.hostWallSide===undefined&&f.wallMountBaseElevation===undefined;}
export function nkb120Identity(f:Fixture):boolean {return f.assetPresetId===NKB120_PRESET_ID&&f.shapeKey===NKB120_SHAPE&&f.kind==='shelf'&&f.manufacturer==='愛知ディスプレイ製作所'&&f.model==='NKB-120'&&f.sourceUrl==='https://www.aichi-display.co.jp/item/nkb-mokuseiboxhitosyunou';}
/** Fixed static catalog-envelope reference, no support, mobility, load or install certification. */
export function nkb120Nominal(f:Fixture):boolean {return nkb120Identity(f)&&nkb120ExplicitFloor(f)&&f.adjustment===undefined&&typeof f.levelId==='string'&&f.levelId.length>0&&[f.x,f.y,f.rotation,f.width,f.depth,f.height].every(Number.isFinite)&&Math.abs(f.width-1.2)<=1e-9&&Math.abs(f.depth-.6)<=1e-9&&Math.abs((f.height??0)-1.5)<=1e-9;}
export const VTB20_PRESET_ID='glory-vtb20-closed-ticket-reference-d360-estimated';
export const VTB20_SHAPE='ticket-vender-64keys-closed-static-reference';
/** Either dedicated token excludes alternate mount and support even after edits. */
export function isVtb20Reference(f:Fixture):boolean {return f.assetPresetId===VTB20_PRESET_ID||f.shapeKey===VTB20_SHAPE;}
export function vtb20ExplicitFloor(f:Fixture):boolean {
 return f.placementMode==='floor'&&f.phase!=='demolish'&&f.supportFixtureId===undefined&&f.hostWallId===undefined&&f.hostWallSide===undefined&&f.wallMountBaseElevation===undefined;
}
export function vtb20Identity(f:Fixture):boolean {
 return f.assetPresetId===VTB20_PRESET_ID&&f.shapeKey===VTB20_SHAPE&&f.kind==='custom'&&f.manufacturer==='グローリー株式会社'&&f.model==='VT-B20'&&f.sourceUrl==='https://www.glory.co.jp/files/topics/59_ext_24_0.pdf';
}
/** Exact modeled reference (not manufacturer verified max). No automatic scale/operation/host permission. */
export function vtb20Nominal(f:Fixture):boolean {
 return vtb20Identity(f)&&vtb20ExplicitFloor(f)&&f.adjustment===undefined&&typeof f.levelId==='string'&&f.levelId.length>0&&[f.x,f.y,f.rotation,f.width,f.depth,f.height].every(Number.isFinite)&&Math.abs(f.width-.600)<=1e-9&&Math.abs(f.depth-.360)<=1e-9&&Math.abs((f.height??0)-1.600)<=1e-9;
}
export const MPR3_PRESET_ID='makitech-mpr3-c-cage-8576561700-reference';
export const MPR3_SHAPE='rollbox-cage-deployed-closed-bar-reference';
/** Either dedicated token excludes top support and surface/wall/ceiling placement after edits. */
export function isMpr3Reference(f:Fixture):boolean {
 return f.assetPresetId===MPR3_PRESET_ID||f.shapeKey===MPR3_SHAPE;
}
export function mpr3ExplicitFloor(f:Fixture):boolean {
 return f.placementMode==='floor'&&f.phase!=='demolish'
  &&f.supportFixtureId===undefined&&f.hostWallId===undefined
  &&f.hostWallSide===undefined&&f.wallMountBaseElevation===undefined;
}
export function mpr3Identity(f:Fixture):boolean {
 return f.assetPresetId===MPR3_PRESET_ID&&f.shapeKey===MPR3_SHAPE
  &&f.kind==='custom'&&f.manufacturer==='株式会社マキテック'&&f.model==='MPR-3'
  &&f.sourceUrl==='https://www.makitech.co.jp/support/download?id=9999';
}
/** Exact independent planning reference closed front and rear drawn reference; not nominal or installed dimensions. */
export function mpr3Nominal(f:Fixture):boolean {
 return mpr3Identity(f)&&mpr3ExplicitFloor(f)&&f.adjustment===undefined
  &&typeof f.levelId==='string'&&f.levelId.length>0
  &&[f.x,f.y,f.rotation,f.width,f.depth,f.height].every(Number.isFinite)
  &&Math.abs(f.width-.857)<=1e-9&&Math.abs(f.depth-.656)<=1e-9&&Math.abs((f.height??0)-1.700)<=1e-9;
}
export const MRYCL06_PRESET_ID='maruzen-mrycl06-fixed-lift1190';
export const MRYCL06_SHAPE='noodle-boiler-auto-lift-closed-shutter-reference';
/** Either dedicated token retains floor-only and no-support contract after edits. */
export function isMrycl06Reference(f:Fixture):boolean {
 return f.assetPresetId===MRYCL06_PRESET_ID||f.shapeKey===MRYCL06_SHAPE;
}
export function mrycl06ExplicitFloor(f:Fixture):boolean {
 return f.placementMode==='floor'&&f.phase!=='demolish'
  &&f.supportFixtureId===undefined&&f.hostWallId===undefined
  &&f.hostWallSide===undefined&&f.wallMountBaseElevation===undefined;
}
export function mrycl06Identity(f:Fixture):boolean {
 return f.assetPresetId===MRYCL06_PRESET_ID&&f.shapeKey===MRYCL06_SHAPE
  &&f.kind==='custom'&&f.manufacturer==='マルゼン'&&f.model==='MRY-CL06';
}
/** Fixed conservative lift envelope, not operating machine or manual/different SKU. */
export function mrycl06Nominal(f:Fixture):boolean {
 return mrycl06Identity(f)&&mrycl06ExplicitFloor(f)&&f.adjustment===undefined
  &&typeof f.levelId==='string'&&f.levelId.length>0
  &&[f.x,f.y,f.rotation,f.width,f.depth,f.height].every(Number.isFinite)
  &&Math.abs(f.width-.600)<=1e-9&&Math.abs(f.depth-.700)<=1e-9&&Math.abs((f.height??0)-1.190)<=1e-9;
}
export const HR120BT_PRESET_ID='hoshizaki-hr120bt-handle683';
export const HR120BT_SHAPE='fridge-four-door-single-refrigerator-closed';
/** Either dedicated token retains floor-only and no-support contract after edits. */
export function isHr120btReference(f:Fixture):boolean {
 return f.assetPresetId===HR120BT_PRESET_ID||f.shapeKey===HR120BT_SHAPE;
}
export function hr120btExplicitFloor(f:Fixture):boolean {
 return f.placementMode==='floor'&&f.phase!=='demolish'
  &&f.supportFixtureId===undefined&&f.hostWallId===undefined
  &&f.hostWallSide===undefined&&f.wallMountBaseElevation===undefined;
}
export function hr120btIdentity(f:Fixture):boolean {
 return f.assetPresetId===HR120BT_PRESET_ID&&f.shapeKey===HR120BT_SHAPE
  &&f.kind==='fridge'&&f.manufacturer==='ホシザキ'&&f.model==='HR-120BT';
}
/** Separate closed four-door refrigerator, not the split freezer or ML model. */
export function hr120btNominal(f:Fixture):boolean {
 return hr120btIdentity(f)&&hr120btExplicitFloor(f)&&f.adjustment===undefined
  &&typeof f.levelId==='string'&&f.levelId.length>0
  &&[f.x,f.y,f.rotation,f.width,f.depth,f.height].every(Number.isFinite)
  &&Math.abs(f.width-1.200)<=1e-9&&Math.abs(f.depth-.683)<=1e-9&&Math.abs((f.height??0)-1.910)<=1e-9;
}
export const TRE_WT90NB_PRESET_ID='tanico-tre-wt90nb';
export const TRE_WT150NB_PRESET_ID='tanico-tre-wt150nb';
export const TRE_WT_NB_SHAPE='worktable-no-backguard-removable-slat-reference';
export function isTreWtNbPresetId(id:string|undefined):boolean {
 return id===TRE_WT90NB_PRESET_ID||id===TRE_WT150NB_PRESET_ID;
}
/** Either dedicated token retains floor-only and no-support contract after edits. */
export function isTreWtNbReference(f:Fixture):boolean {
 return isTreWtNbPresetId(f.assetPresetId)||f.shapeKey===TRE_WT_NB_SHAPE;
}
export function treWtNbExplicitFloor(f:Fixture):boolean {
 return f.placementMode==='floor'&&f.phase!=='demolish'
  &&f.supportFixtureId===undefined&&f.hostWallId===undefined
  &&f.hostWallSide===undefined&&f.wallMountBaseElevation===undefined;
}
export function treWtNbIdentity(f:Fixture):boolean {
 return f.kind==='counter'&&f.manufacturer==='タニコー'&&f.shapeKey===TRE_WT_NB_SHAPE
  &&((f.assetPresetId===TRE_WT90NB_PRESET_ID&&f.model==='TRE-WT-90NB')
   ||(f.assetPresetId===TRE_WT150NB_PRESET_ID&&f.model==='TRE-WT-150NB'));
}
/** Distinct no-BG floor units with fixed reference lower slats; no support or load certification. */
export function treWtNbNominal(f:Fixture):boolean {
 return treWtNbIdentity(f)&&treWtNbExplicitFloor(f)&&f.adjustment===undefined
  &&typeof f.levelId==='string'&&f.levelId.length>0
  &&[f.x,f.y,f.rotation,f.width,f.depth,f.height].every(Number.isFinite)
  &&Math.abs(f.width-(f.assetPresetId===TRE_WT90NB_PRESET_ID ? .900 : 1.500))<=1e-9
  &&Math.abs(f.depth-.600)<=1e-9&&Math.abs((f.height??0)-.850)<=1e-9;
}
export const KZ_BOARD_DOUBLE_PRESET_ID='storeexpress-61-535-29-1-black-board-double';
export const KZ_BOARD_SINGLE_PRESET_ID='storeexpress-61-26-5-1-white-board-single';
export const KZ_BOARD_DOUBLE_SHAPE='gondola-double-board-empty-static';
export const KZ_BOARD_SINGLE_SHAPE='gondola-single-board-empty-static';
export function isKzBoardPresetId(id:string|undefined):boolean {
 return id===KZ_BOARD_DOUBLE_PRESET_ID||id===KZ_BOARD_SINGLE_PRESET_ID;
}
/** Either variant token retains the no-support floor-only contract even after edits. */
export function isKzBoardReference(f:Fixture):boolean {
 return isKzBoardPresetId(f.assetPresetId)||f.shapeKey===KZ_BOARD_DOUBLE_SHAPE||f.shapeKey===KZ_BOARD_SINGLE_SHAPE;
}
/** Authored floor envelope only, never physical fixing, shelf fitting or load certification. */
export function kzBoardExplicitFloor(f:Fixture):boolean {
 return f.placementMode==='floor'&&f.phase!=='demolish'
  &&f.supportFixtureId===undefined&&f.hostWallId===undefined
  &&f.hostWallSide===undefined&&f.wallMountBaseElevation===undefined;
}
export function kzBoardIdentity(f:Fixture):boolean {
 return f.kind==='shelf'&&f.manufacturer==='ストア・エキスプレス'
  &&((f.assetPresetId===KZ_BOARD_DOUBLE_PRESET_ID&&f.shapeKey===KZ_BOARD_DOUBLE_SHAPE&&f.model==='61-535-29-1')
   ||(f.assetPresetId===KZ_BOARD_SINGLE_PRESET_ID&&f.shapeKey===KZ_BOARD_SINGLE_SHAPE&&f.model==='61-26-5-1'));
}
/** Dedicated opaque-board single/double floor units; no shelves/assembly/load certification. */
export function kzBoardNominal(f:Fixture):boolean {
 return kzBoardIdentity(f)&&kzBoardExplicitFloor(f)&&f.adjustment===undefined
  &&typeof f.levelId==='string'&&f.levelId.length>0
  &&[f.x,f.y,f.rotation,f.width,f.depth,f.height].every(Number.isFinite)
  &&Math.abs(f.width-(f.assetPresetId===KZ_BOARD_DOUBLE_PRESET_ID ? 1.226 : .926))<=1e-9
  &&Math.abs(f.depth-(f.assetPresetId===KZ_BOARD_DOUBLE_PRESET_ID ? .876 : .478))<=1e-9&&Math.abs((f.height??0)-1.200)<=1e-9;
}
export const SAR350TVC_PRESET_ID='panasonic-sar350tvc-open-three-shelf-glass-sides';
export const SAR350TVC_SHAPE='refrigerated-open-three-shelf-glass-sides-reference';
/** Either dedicated token retains the no-support floor-only contract after edits. */
export function isSar350tvcReference(f:Fixture):boolean {
 return f.assetPresetId===SAR350TVC_PRESET_ID||f.shapeKey===SAR350TVC_SHAPE;
}
/** Authored floor envelope only; no physical stability, assembly or load approval. */
export function sar350tvcExplicitFloor(f:Fixture):boolean {
 return f.placementMode==='floor'&&f.phase!=='demolish'
  &&f.supportFixtureId===undefined&&f.hostWallId===undefined
  &&f.hostWallSide===undefined&&f.wallMountBaseElevation===undefined;
}
export function sar350tvcIdentity(f:Fixture):boolean {
 return f.assetPresetId===SAR350TVC_PRESET_ID&&f.shapeKey===SAR350TVC_SHAPE
  &&f.kind==='fridge'&&f.manufacturer==='パナソニック'&&f.model==='SAR-350TVC';
}
/** Standalone open case, three fixed reference shelves and side glass; no thermal or mounting proof. */
export function sar350tvcNominal(f:Fixture):boolean {
 return sar350tvcIdentity(f)&&sar350tvcExplicitFloor(f)&&f.adjustment===undefined
  &&typeof f.levelId==='string'&&f.levelId.length>0
  &&[f.x,f.y,f.rotation,f.width,f.depth,f.height].every(Number.isFinite)
  &&Math.abs(f.width-.890)<=1e-9&&Math.abs(f.depth-.600)<=1e-9&&Math.abs((f.height??0)-1.500)<=1e-9;
}
export const BS1096_BG_PRESET_ID='maruzen-bs1096-bg950';
export const BS2096_BG_PRESET_ID='maruzen-bs2096-bg950';
export const BS1096_BG_SHAPE='sink-single-bg950-reference';
export const BS2096_BG_SHAPE='sink-double-bg950-reference';
export function isBs096BgPresetId(id:string|undefined):boolean {
 return id===BS1096_BG_PRESET_ID||id===BS2096_BG_PRESET_ID;
}
/** Either variant token retains the no-support floor-only contract even after edits. */
export function isBs096BgReference(f:Fixture):boolean {
 return isBs096BgPresetId(f.assetPresetId)||f.shapeKey===BS1096_BG_SHAPE||f.shapeKey===BS2096_BG_SHAPE;
}
/** Authored floor envelope only, never physical plumbing or load certification. */
export function bs096BgExplicitFloor(f:Fixture):boolean {
 return f.placementMode==='floor'&&f.phase!=='demolish'
  &&f.supportFixtureId===undefined&&f.hostWallId===undefined
  &&f.hostWallSide===undefined&&f.wallMountBaseElevation===undefined;
}
export function bs096BgIdentity(f:Fixture):boolean {
 return f.kind==='sink'&&f.manufacturer==='マルゼン'
  &&((f.assetPresetId===BS1096_BG_PRESET_ID&&f.shapeKey===BS1096_BG_SHAPE&&f.model==='BS1-096')
   ||(f.assetPresetId===BS2096_BG_PRESET_ID&&f.shapeKey===BS2096_BG_SHAPE&&f.model==='BS2-096'));
}
/** Dedicated single/double dry bowl variants, same envelope does not mean interchangeable. */
export function bs096BgNominal(f:Fixture):boolean {
 return bs096BgIdentity(f)&&bs096BgExplicitFloor(f)&&f.adjustment===undefined
  &&typeof f.levelId==='string'&&f.levelId.length>0
  &&[f.x,f.y,f.rotation,f.width,f.depth,f.height].every(Number.isFinite)
  &&Math.abs(f.width-.900)<=1e-9&&Math.abs(f.depth-.600)<=1e-9&&Math.abs((f.height??0)-.950)<=1e-9;
}
export const CHECKOUT_CUTAWAY_PRESET_ID='storeexpress-61-830-2-1-white-cutaway-h900-reference';
export const CHECKOUT_CUTAWAY_SHAPE='checkout-cutaway-open-reference';
/** Either dedicated token prohibits alternate mounting/support even after edits. */
export function isCheckoutCutawayReference(f:Fixture):boolean {return f.assetPresetId===CHECKOUT_CUTAWAY_PRESET_ID||f.shapeKey===CHECKOUT_CUTAWAY_SHAPE;}
export function checkoutCutawayExplicitFloor(f:Fixture):boolean {return f.placementMode==='floor'&&f.phase!=='demolish'&&f.supportFixtureId===undefined&&f.hostWallId===undefined&&f.hostWallSide===undefined&&f.wallMountBaseElevation===undefined;}
export function checkoutCutawayIdentity(f:Fixture):boolean {return f.assetPresetId===CHECKOUT_CUTAWAY_PRESET_ID&&f.shapeKey===CHECKOUT_CUTAWAY_SHAPE&&f.kind==='counter'&&f.manufacturer==='ストア・エキスプレス'&&f.model==='61-830-2-1'&&f.sourceUrl==='https://www.store-express.com/shop/g/g61-830-2-1/';}
/** Dedicated fixed reference only, no support plane or edited-dimension native scale. */
export function checkoutCutawayNominal(f:Fixture):boolean {return checkoutCutawayIdentity(f)&&checkoutCutawayExplicitFloor(f)&&f.adjustment===undefined&&typeof f.levelId==='string'&&f.levelId.length>0&&[f.x,f.y,f.rotation,f.width,f.depth,f.height].every(Number.isFinite)&&Math.abs(f.width-1.2)<=1e-9&&Math.abs(f.depth-.6)<=1e-9&&Math.abs((f.height??0)-.9)<=1e-9;}
export const CHECKOUT_SMALLTOP_PRESET_ID='storeexpress-61-830-18-1-white-smalltop-open-h1100';
export const CHECKOUT_SMALLTOP_SHAPE='checkout-smalltop-open-reference';
/** Either dedicated token retains the no-support floor-only contract after edits. */
export function isCheckoutSmalltopReference(f:Fixture):boolean {
 return f.assetPresetId===CHECKOUT_SMALLTOP_PRESET_ID||f.shapeKey===CHECKOUT_SMALLTOP_SHAPE;
}
/** Authored floor envelope only; no physical stability, assembly or load approval. */
export function checkoutSmalltopExplicitFloor(f:Fixture):boolean {
 return f.placementMode==='floor'&&f.phase!=='demolish'
  &&f.supportFixtureId===undefined&&f.hostWallId===undefined
  &&f.hostWallSide===undefined&&f.wallMountBaseElevation===undefined;
}
export function checkoutSmalltopIdentity(f:Fixture):boolean {
 return f.assetPresetId===CHECKOUT_SMALLTOP_PRESET_ID&&f.shapeKey===CHECKOUT_SMALLTOP_SHAPE
  &&f.kind==='counter'&&f.manufacturer==='ストア・エキスプレス'&&f.model==='61-830-18-1';
}
/** Fixed open white model. Staff H900 and customer small-top H1100 are source values, never support planes. */
export function checkoutSmalltopNominal(f:Fixture):boolean {
 return checkoutSmalltopIdentity(f)&&checkoutSmalltopExplicitFloor(f)&&f.adjustment===undefined
  &&typeof f.levelId==='string'&&f.levelId.length>0
  &&[f.x,f.y,f.rotation,f.width,f.depth,f.height].every(Number.isFinite)
  &&Math.abs(f.width-1.2)<=1e-9&&Math.abs(f.depth-.6)<=1e-9&&Math.abs((f.height??0)-1.1)<=1e-9;
}
export const MGF18K_PRESET_ID='maruzen-mgf18k-bg-chimney1015';
export const MGF18K_SHAPE='gas-fryer-open-empty-closed-controls-reference';
/** Either dedicated token retains floor-only/no-support protection after edits. */
export function isMgf18kReference(f:Fixture):boolean {
 return f.assetPresetId===MGF18K_PRESET_ID||f.shapeKey===MGF18K_SHAPE;
}
/** Authored floor envelope only, never operating or installed safety. */
export function mgf18kExplicitFloor(f:Fixture):boolean {
 return f.placementMode==='floor'&&f.phase!=='demolish'
  &&f.supportFixtureId===undefined&&f.hostWallId===undefined
  &&f.hostWallSide===undefined&&f.wallMountBaseElevation===undefined;
}
export function mgf18kIdentity(f:Fixture):boolean {
 return f.assetPresetId===MGF18K_PRESET_ID&&f.shapeKey===MGF18K_SHAPE
  &&f.kind==='custom'&&f.manufacturer==='マルゼン'&&f.model==='MGF-18K';
}
/** Static empty model with fixed chimney; removable oil-board/supply excluded. */
export function mgf18kNominal(f:Fixture):boolean {
 return mgf18kIdentity(f)&&mgf18kExplicitFloor(f)&&f.adjustment===undefined
  &&typeof f.levelId==='string'&&f.levelId.length>0
  &&[f.x,f.y,f.rotation,f.width,f.depth,f.height].every(Number.isFinite)
  &&Math.abs(f.width-.430)<=1e-9&&Math.abs(f.depth-.600)<=1e-9&&Math.abs((f.height??0)-1.015)<=1e-9;
}
export const AS25C_PRESET_ID='aicohsha-as25c-closed';
export const AS25C_SHAPE='spiral-mixer-closed-empty-reference';
/** Even after identity/geometry edits, neither a support plane nor a different
 * host/legacy proxy may be inferred from the dedicated SKU or its shape. */
export function isAs25cReference(f:Fixture):boolean {
 return f.assetPresetId===AS25C_PRESET_ID||f.shapeKey===AS25C_SHAPE;
}
/** Allows an authored floor envelope after dimension edits; it is NOT a product
 * match, structural fixing, installation, guard safety or clearance approval. */
export function as25cExplicitFloor(f:Fixture):boolean {
 return f.placementMode==='floor'&&f.phase!=='demolish'
  &&f.supportFixtureId===undefined&&f.hostWallId===undefined
  &&f.hostWallSide===undefined&&f.wallMountBaseElevation===undefined;
}
export function as25cIdentity(f:Fixture):boolean {
 return f.assetPresetId===AS25C_PRESET_ID&&f.shapeKey===AS25C_SHAPE
  &&f.kind==='custom'&&f.manufacturer==='愛工舎'&&f.model==='AS25C';
}
/** Fixed closed empty bowl. Guard-open height1315 is source-only. */
export function as25cNominal(f:Fixture):boolean {
 return as25cIdentity(f)&&as25cExplicitFloor(f)&&f.adjustment===undefined
  &&typeof f.levelId==='string'&&f.levelId.length>0
  &&[f.x,f.y,f.rotation,f.width,f.depth,f.height].every(Number.isFinite)
  &&Math.abs(f.width-.566)<=1e-9&&Math.abs(f.depth-.847)<=1e-9&&Math.abs((f.height??0)-1.055)<=1e-9;
}
export const CHECKOUT_FLAT_PRESET_ID='storeexpress-61-838-6-1-black-flat-open-h910-reference';
export const MBKH4E_PRESET_ID='maruzen-mbkh4e-handle680-closed';
/** Fixed floor-only authored reference; H910 vs manufacturer's H900 product
 * listing is an unresolved reference difference, not a certified adjustment. */
export function isCheckoutFlatReference(f:Fixture):boolean {
 return f.assetPresetId===CHECKOUT_FLAT_PRESET_ID||f.shapeKey==='checkout-flat-open-storage-reference';
}
/** MBKH4E closed case includes 35mm handle. MBCO stacking/support is not admitted. */
export function isMbkh4eReference(f:Fixture):boolean {
 return f.assetPresetId===MBKH4E_PRESET_ID||f.shapeKey==='proofer-ten-rail-closed-reference';
}
export function isStrictCheckoutProoferReference(f:Fixture):boolean {
 return isCheckoutFlatReference(f)||isMbkh4eReference(f);
}
function explicitCheckoutProoferFloor(f:Fixture):boolean {
 return f.placementMode==='floor'&&f.phase!=='demolish'
  &&f.supportFixtureId===undefined&&f.hostWallId===undefined
  &&f.hostWallSide===undefined&&f.wallMountBaseElevation===undefined;
}
function strictCheckoutProoferGeometry(f:Fixture,width:number,depth:number,height:number):boolean {
 return explicitCheckoutProoferFloor(f)&&f.adjustment===undefined&&typeof f.levelId==='string'&&f.levelId.length>0
  &&[f.x,f.y,f.rotation,f.width,f.depth,f.height].every(Number.isFinite)
  &&Math.abs(f.width-width)<=1e-9&&Math.abs(f.depth-depth)<=1e-9&&Math.abs((f.height??0)-height)<=1e-9;
}
export function checkoutFlatNominal(f:Fixture):boolean {
 return f.assetPresetId===CHECKOUT_FLAT_PRESET_ID&&f.shapeKey==='checkout-flat-open-storage-reference'
  &&f.kind==='counter'&&f.manufacturer==='ストア・エキスプレス'&&f.model==='61-838-6-1'
  &&strictCheckoutProoferGeometry(f,1.2,.6,.91);
}
export function mbkh4eNominal(f:Fixture):boolean {
 return f.assetPresetId===MBKH4E_PRESET_ID&&f.shapeKey==='proofer-ten-rail-closed-reference'
  &&f.kind==='custom'&&f.manufacturer==='マルゼン'&&f.model==='MBKH-4E'
  &&strictCheckoutProoferGeometry(f,.77,.68,1);
}
export function strictCheckoutProoferNominal(f:Fixture):boolean {
 return checkoutFlatNominal(f)||mbkh4eNominal(f);
}
export const BW126_BG_PRESET_ID='maruzen-bw126-bg950';
/** Standard worktop800 plus fixed BG150, model deck not an app support plane. */
export function isBw126BgReference(fixture:Fixture):boolean {return fixture.assetPresetId===BW126_BG_PRESET_ID||fixture.shapeKey==='worktable-backguard-shelf-open';}
export function bw126BgNominal(fixture:Fixture):boolean {
 return fixture.assetPresetId===BW126_BG_PRESET_ID&&fixture.shapeKey==='worktable-backguard-shelf-open'
  &&fixture.kind==='counter'&&fixture.manufacturer==='マルゼン'&&fixture.model==='BW-126'
  &&fixture.placementMode==='floor'&&fixture.phase!=='demolish'&&!fixture.supportFixtureId&&!fixture.hostWallId
  &&fixture.hostWallSide===undefined&&fixture.wallMountBaseElevation===undefined
  &&[fixture.x,fixture.y,fixture.rotation,fixture.width,fixture.depth,fixture.height].every(Number.isFinite)
  &&Math.abs(fixture.width-1.2)<=1e-9&&Math.abs(fixture.depth-.6)<=1e-9&&Math.abs((fixture.height??0)-.95)<=1e-9;
}
export const BW096_BG_PRESET_ID='maruzen-bw096-bg950';
export const BW156_BG_PRESET_ID='maruzen-bw156-bg950';
export const BW_WIDTH_VARIANT_SHAPE='worktable-backguard-shelf-open-width-variant';
/** Separate fixed-width family, not a scaled BW-126 and not an approved support
 * surface. ID OR shape recognizes the restricted family even after invalid edits;
 * native admission below always checks ID, shape, model and width together. */
export function isBwWidthVariantReference(f:Fixture):boolean {
 return f.assetPresetId===BW096_BG_PRESET_ID||f.assetPresetId===BW156_BG_PRESET_ID||f.shapeKey===BW_WIDTH_VARIANT_SHAPE;
}
function explicitBwWidthVariantFloor(f:Fixture):boolean {
 return f.placementMode==='floor'&&f.phase!=='demolish'
  &&f.supportFixtureId===undefined&&f.hostWallId===undefined
  &&f.hostWallSide===undefined&&f.wallMountBaseElevation===undefined;
}
export function bwWidthVariantNominal(f:Fixture):boolean {
 const identity=f.assetPresetId===BW096_BG_PRESET_ID?{model:'BW-096',width:.9}
  :f.assetPresetId===BW156_BG_PRESET_ID?{model:'BW-156',width:1.5}:null;
 return !!identity&&f.shapeKey===BW_WIDTH_VARIANT_SHAPE
  &&f.kind==='counter'&&f.manufacturer==='マルゼン'&&f.model===identity.model
  &&explicitBwWidthVariantFloor(f)&&f.adjustment===undefined&&typeof f.levelId==='string'&&f.levelId.length>0
  &&[f.x,f.y,f.rotation,f.width,f.depth,f.height].every(Number.isFinite)
  &&Math.abs(f.width-identity.width)<=1e-9&&Math.abs(f.depth-.6)<=1e-9&&Math.abs((f.height??0)-.95)<=1e-9;
}
export const FT90_CLOSED_PRESET_ID='hoshizaki-ft90snj-handle626';
/** Closed body D600 plus pull26; no upper support or installation certification. */
export function isFt90ClosedReference(fixture:Fixture):boolean {return fixture.assetPresetId===FT90_CLOSED_PRESET_ID||fixture.shapeKey==='coldtable-single-left-unit-closed';}
export function ft90ClosedNominal(fixture:Fixture):boolean {
 return fixture.assetPresetId===FT90_CLOSED_PRESET_ID&&fixture.shapeKey==='coldtable-single-left-unit-closed'
  &&fixture.kind==='freezer'&&fixture.manufacturer==='ホシザキ'&&fixture.model==='FT-90SNJ'
  &&fixture.placementMode==='floor'&&fixture.phase!=='demolish'&&!fixture.supportFixtureId&&!fixture.hostWallId
  &&fixture.hostWallSide===undefined&&fixture.wallMountBaseElevation===undefined
  &&[fixture.x,fixture.y,fixture.rotation,fixture.width,fixture.depth,fixture.height].every(Number.isFinite)
  &&Math.abs(fixture.width-.9)<=1e-9&&Math.abs(fixture.depth-.626)<=1e-9&&Math.abs((fixture.height??0)-.8)<=1e-9;
}
export const RTS90_PRESET_ID='hoshizaki-rts90std-front459';
export const HRF120_PRESET_ID='hoshizaki-hrf120bt3-handle683';
/** Dedicated static closed reference shapes: the authored occupied envelope includes
 * the cited forward projection. No support surface or installation certification.
 * Recognition is deliberately OR, so ID or shape edits cannot inherit a support
 * affordance. Native admission requires every identity/dimension condition. */
export function isRts90Reference(f:Fixture):boolean {
 return f.assetPresetId===RTS90_PRESET_ID||f.shapeKey==='showcase-sliding-glass-left-unit-closed';
}
export function isHrf120Reference(f:Fixture):boolean {
 return f.assetPresetId===HRF120_PRESET_ID||f.shapeKey==='fridge-four-door-split-freezer-closed';
}
export const RT150_MNCJ_PRESET_ID='hoshizaki-rt150mncj-handle626';
/** Different fixed-width closed table refrigerator from the existing RT120
 * MNCG-ML support model. ID OR shape detects altered identity for fail-closed use. */
export function isRt150MncjReference(f:Fixture):boolean {
 return f.assetPresetId===RT150_MNCJ_PRESET_ID||f.shapeKey==='coldtable-double-right-doors-left-unit-closed';
}
export function isStrictRefrigerationReference(f:Fixture):boolean {
 return isRts90Reference(f)||isHrf120Reference(f)||isRt150MncjReference(f);
}
function explicitRefrigerationFloor(f:Fixture):boolean {
 return f.placementMode==='floor'&&f.phase!=='demolish'
  &&f.supportFixtureId===undefined&&f.hostWallId===undefined
  &&f.hostWallSide===undefined&&f.wallMountBaseElevation===undefined;
}
function strictRefrigerationGeometry(f:Fixture,width:number,depth:number,height:number):boolean {
 return explicitRefrigerationFloor(f)&&f.adjustment===undefined&&typeof f.levelId==='string'&&f.levelId.length>0
  &&[f.x,f.y,f.rotation,f.width,f.depth,f.height].every(Number.isFinite)
  &&Math.abs(f.width-width)<=1e-9&&Math.abs(f.depth-depth)<=1e-9&&Math.abs((f.height??0)-height)<=1e-9;
}
export function rts90Nominal(f:Fixture):boolean {
 return f.assetPresetId===RTS90_PRESET_ID&&f.shapeKey==='showcase-sliding-glass-left-unit-closed'
  &&f.kind==='fridge'&&f.manufacturer==='ホシザキ'&&f.model==='RTS-90STD'
  &&strictRefrigerationGeometry(f,.9,.459,.8);
}
export function hrf120Nominal(f:Fixture):boolean {
 return f.assetPresetId===HRF120_PRESET_ID&&f.shapeKey==='fridge-four-door-split-freezer-closed'
  &&f.kind==='freezer'&&f.manufacturer==='ホシザキ'&&f.model==='HRF-120BT3'
  &&strictRefrigerationGeometry(f,1.2,.683,1.91);
}
export function rt150MncjNominal(f:Fixture):boolean {
 return f.assetPresetId===RT150_MNCJ_PRESET_ID&&f.shapeKey==='coldtable-double-right-doors-left-unit-closed'
  &&f.kind==='fridge'&&f.manufacturer==='ホシザキ'&&f.model==='RT-150MNCJ'
  &&strictRefrigerationGeometry(f,1.5,.626,.8);
}
export function strictRefrigerationNominal(f:Fixture):boolean {
 return rts90Nominal(f)||hrf120Nominal(f)||rt150MncjNominal(f);
}
export const H80_OPEN_DRAWER_PRESET_ID='ikea-metod-h80-5-open-drawers';
/** Body without rail, static three drawers, mandatory wall fixing not certified. */
export function isH80OpenDrawerReference(fixture:Fixture):boolean {return fixture.assetPresetId===H80_OPEN_DRAWER_PRESET_ID||fixture.shapeKey==='cabinet-open-three-drawers';}
export function h80OpenDrawerNominal(fixture:Fixture):boolean {
 return fixture.assetPresetId===H80_OPEN_DRAWER_PRESET_ID&&fixture.shapeKey==='cabinet-open-three-drawers'
  &&fixture.kind==='shelf'&&fixture.manufacturer==='IKEA'&&fixture.model==='METOD H80-5 open storage combination'
  &&fixture.placementMode==='floor'&&fixture.phase!=='demolish'&&!fixture.supportFixtureId&&!fixture.hostWallId
  &&fixture.hostWallSide===undefined&&fixture.wallMountBaseElevation===undefined
  &&[fixture.x,fixture.y,fixture.rotation,fixture.width,fixture.depth,fixture.height].every(Number.isFinite)
  &&Math.abs(fixture.width-.8)<=1e-9&&Math.abs(fixture.depth-.405)<=1e-9&&Math.abs((fixture.height??0)-2.08)<=1e-9;
}
export const OKAMURA_6H_SINGLE_PRESET_ID='okamura-6h75lg-za75-single1240';
/** Single-unit medium rack, adjustable five-shelf reference pose, no support/load/installation certification. */
export function isOkamura6hSingleReference(fixture:Fixture):boolean {return fixture.assetPresetId===OKAMURA_6H_SINGLE_PRESET_ID||fixture.shapeKey==='rack-five-level-open-medium';}
export function okamura6hSingleNominal(fixture:Fixture):boolean {
 return fixture.assetPresetId===OKAMURA_6H_SINGLE_PRESET_ID&&fixture.shapeKey==='rack-five-level-open-medium'
  &&fixture.kind==='shelf'&&fixture.manufacturer==='オカムラ'&&fixture.model==='6H75LG ZA75'
  &&fixture.placementMode==='floor'&&fixture.phase!=='demolish'&&!fixture.supportFixtureId&&!fixture.hostWallId
  &&fixture.hostWallSide===undefined&&fixture.wallMountBaseElevation===undefined
  &&[fixture.x,fixture.y,fixture.rotation,fixture.width,fixture.depth,fixture.height].every(Number.isFinite)
  &&Math.abs(fixture.width-1.24)<=1e-9&&Math.abs(fixture.depth-.45)<=1e-9&&Math.abs((fixture.height??0)-2.1)<=1e-9;
}
export const EPD_CLOSED_PRESET_ID='chiyoda-epd0945c-m-closed';
/** Closed glass display counter static OFF, interior height reference, not support or functional installation. */
export function isEpdClosedReference(fixture:Fixture):boolean {return fixture.assetPresetId===EPD_CLOSED_PRESET_ID||fixture.shapeKey==='frameless-glass-counter-closed';}
export function epdClosedNominal(fixture:Fixture):boolean {
 return fixture.assetPresetId===EPD_CLOSED_PRESET_ID&&fixture.shapeKey==='frameless-glass-counter-closed'
  &&fixture.kind==='shelf'&&fixture.manufacturer==='チヨダディステム'&&fixture.model==='EPD0945C-M'
  &&fixture.placementMode==='floor'&&fixture.phase!=='demolish'&&!fixture.supportFixtureId&&!fixture.hostWallId
  &&fixture.hostWallSide===undefined&&fixture.wallMountBaseElevation===undefined
  &&[fixture.x,fixture.y,fixture.rotation,fixture.width,fixture.depth,fixture.height].every(Number.isFinite)
  &&Math.abs(fixture.width-.9)<=1e-9&&Math.abs(fixture.depth-.45)<=1e-9&&Math.abs((fixture.height??0)-.9)<=1e-9;
}
export const VEDBO_PRESET_ID='ikea-vedbo-10417456-white';
/** Dedicated table only; no chairs, load claim or inferred rounded tabletop support. */
export function isVedboWhiteReference(fixture:Fixture):boolean {return fixture.assetPresetId===VEDBO_PRESET_ID||fixture.shapeKey==='dining-table-rounded-splayed';}
export function vedboWhiteNominal(fixture:Fixture):boolean {
 return fixture.assetPresetId===VEDBO_PRESET_ID&&fixture.shapeKey==='dining-table-rounded-splayed'
  &&fixture.kind==='table4'&&fixture.manufacturer==='IKEA'&&fixture.model==='VEDBO 104.174.56 white'
  &&fixture.placementMode==='floor'&&fixture.phase!=='demolish'&&!fixture.supportFixtureId&&!fixture.hostWallId
  &&fixture.hostWallSide===undefined&&fixture.wallMountBaseElevation===undefined
  &&[fixture.x,fixture.y,fixture.rotation,fixture.width,fixture.depth,fixture.height].every(Number.isFinite)
  &&Math.abs(fixture.width-1.6)<=1e-9&&Math.abs(fixture.depth-.95)<=1e-9&&Math.abs((fixture.height??0)-.75)<=1e-9;
}
export const AGV_G390X_PRESET_ID='sdrs-agvg390x-handle4745';
/** Closed envelope includes fixed handle, not the door swing, installation or load. */
export function isAgvG390xReference(fixture:Fixture):boolean {return fixture.assetPresetId===AGV_G390X_PRESET_ID||fixture.shapeKey==='showcase-three-glass-mirror-closed';}
export function agvG390xNominal(fixture:Fixture):boolean {
 return fixture.assetPresetId===AGV_G390X_PRESET_ID&&fixture.shapeKey==='showcase-three-glass-mirror-closed'
  &&fixture.kind==='fridge'&&fixture.manufacturer==='ＳＤＲＳ'&&fixture.model==='AGV-G390X'
  &&fixture.placementMode==='floor'&&fixture.phase!=='demolish'&&!fixture.supportFixtureId&&!fixture.hostWallId
  &&fixture.hostWallSide===undefined&&fixture.wallMountBaseElevation===undefined
  &&[fixture.x,fixture.y,fixture.rotation,fixture.width,fixture.depth,fixture.height].every(Number.isFinite)
  &&Math.abs(fixture.width-.423)<=1e-9&&Math.abs(fixture.depth-.4745)<=1e-9&&Math.abs((fixture.height??0)-1.378)<=1e-9;
}
export const KZ1200_PRESET_ID='storeexpress-61-651-3-1-black-net-double';
export const KZ1650_PRESET_ID='storeexpress-61-651-3-4-black-net-double';
export function isKzPresetId(id:string|undefined):boolean{return id===KZ1200_PRESET_ID||id===KZ1650_PRESET_ID;}
export function isKzDoubleReference(f:Fixture):boolean{return isKzPresetId(f.assetPresetId)||f.shapeKey==='gondola-double-net-empty-static';}
export function kzDoubleNominal(f:Fixture):boolean {
 const h=f.assetPresetId===KZ1200_PRESET_ID?1.2:f.assetPresetId===KZ1650_PRESET_ID?1.65:NaN;
 const model=f.assetPresetId===KZ1200_PRESET_ID?'61-651-3-1':f.assetPresetId===KZ1650_PRESET_ID?'61-651-3-4':null;
 return model!==null&&f.shapeKey==='gondola-double-net-empty-static'&&f.kind==='shelf'&&f.manufacturer==='ストア・エキスプレス'&&f.model===model
 &&f.placementMode==='floor'&&f.phase!=='demolish'&&!f.supportFixtureId&&!f.hostWallId&&f.hostWallSide===undefined&&f.wallMountBaseElevation===undefined
 &&[f.x,f.y,f.rotation,f.width,f.depth,f.height].every(Number.isFinite)
 &&Math.abs(f.width-.926)<=1e-9&&Math.abs(f.depth-.876)<=1e-9&&Math.abs((f.height??0)-h)<=1e-9;
}
export const ZAP_A25706_PRESET_ID='zap-a25706-single-mesh-925515';
/** Standalone S envelope, supplied base only. Model openings are independently approximated, not a load contract. */
export function isZapA25706Reference(fixture:Fixture):boolean {return fixture.assetPresetId===ZAP_A25706_PRESET_ID||fixture.shapeKey==='gondola-single-mesh-base';}
export function zapA25706Nominal(fixture:Fixture):boolean {
 return fixture.assetPresetId===ZAP_A25706_PRESET_ID&&fixture.shapeKey==='gondola-single-mesh-base'
  &&fixture.kind==='shelf'&&fixture.manufacturer==='ZAP'&&fixture.model==='A25706 片面メッシュ スタート'
  &&fixture.placementMode==='floor'&&fixture.phase!=='demolish'&&!fixture.supportFixtureId&&!fixture.hostWallId
  &&fixture.hostWallSide===undefined&&fixture.wallMountBaseElevation===undefined
  &&[fixture.x,fixture.y,fixture.rotation,fixture.width,fixture.depth,fixture.height].every(Number.isFinite)
  &&Math.abs(fixture.width-.925)<=1e-9&&Math.abs(fixture.depth-.515)<=1e-9&&Math.abs((fixture.height??0)-1.2)<=1e-9;
}
export const FOS_SINGLE_PRESET_ID='rakudana-fos-900-470-1500-single-2shelf';
/** Official nominal footprint; visual adjustable shelf pose is not a support contract. */
export function isFosSingleReference(fixture:Fixture):boolean {return fixture.assetPresetId===FOS_SINGLE_PRESET_ID||fixture.shapeKey==='gondola-single-two-shelves';}
export function fosSingleNominal(fixture:Fixture):boolean {
 return fixture.assetPresetId===FOS_SINGLE_PRESET_ID&&fixture.shapeKey==='gondola-single-two-shelves'
  &&fixture.kind==='shelf'&&fixture.manufacturer==='楽棚'&&fixture.model==='FOS片面・基本タイプ H1500×W900×D470 棚板2枚構成'
  &&fixture.placementMode==='floor'&&fixture.phase!=='demolish'&&!fixture.supportFixtureId&&!fixture.hostWallId
  &&fixture.hostWallSide===undefined&&fixture.wallMountBaseElevation===undefined
  &&[fixture.x,fixture.y,fixture.rotation,fixture.width,fixture.depth,fixture.height].every(Number.isFinite)
  &&Math.abs(fixture.width-.9)<=1e-9&&Math.abs(fixture.depth-.47)<=1e-9&&Math.abs((fixture.height??0)-1.5)<=1e-9;
}
export const FRBC121EB_CLOSED_PRESET_ID='fujimak-frbc121eb-closed';
/** Official nominal closed envelope; components are illustrative only. */
export function isFrbc121ebClosedReference(fixture:Fixture):boolean {return fixture.assetPresetId===FRBC121EB_CLOSED_PRESET_ID||fixture.shapeKey==='blast-chiller-handleless-split-closed';}
export function frbc121ebClosedNominal(fixture:Fixture):boolean {
 return fixture.assetPresetId===FRBC121EB_CLOSED_PRESET_ID&&fixture.shapeKey==='blast-chiller-handleless-split-closed'
  &&fixture.kind==='freezer'&&fixture.manufacturer==='フジマック'&&fixture.model==='FRBC121EB'
  &&fixture.placementMode==='floor'&&fixture.phase!=='demolish'&&!fixture.supportFixtureId&&!fixture.hostWallId
  &&fixture.hostWallSide===undefined&&fixture.wallMountBaseElevation===undefined
  &&[fixture.x,fixture.y,fixture.rotation,fixture.width,fixture.depth,fixture.height].every(Number.isFinite)
  &&Math.abs(fixture.width-.84)<=1e-9&&Math.abs(fixture.depth-.88)<=1e-9&&Math.abs((fixture.height??0)-1.95)<=1e-9;
}
export const BSM126R_BG_PRESET_ID='maruzen-bsm1-126r-bg950';
/** Exact static sink/backguard envelope, no assumed use as a support plane. */
export function isBsm126rBgReference(fixture:Fixture):boolean {return fixture.assetPresetId===BSM126R_BG_PRESET_ID||fixture.shapeKey==='sink-drainboard-right-backguard';}
export function bsm126rBgNominal(fixture:Fixture):boolean {
 return fixture.assetPresetId===BSM126R_BG_PRESET_ID&&fixture.shapeKey==='sink-drainboard-right-backguard'
  &&fixture.kind==='sink'&&fixture.manufacturer==='マルゼン'&&fixture.model==='BSM1-126R'
  &&fixture.placementMode==='floor'&&fixture.phase!=='demolish'&&!fixture.supportFixtureId&&!fixture.hostWallId
  &&fixture.hostWallSide===undefined&&fixture.wallMountBaseElevation===undefined
  &&[fixture.x,fixture.y,fixture.rotation,fixture.width,fixture.depth,fixture.height].every(Number.isFinite)
  &&Math.abs(fixture.width-1.2)<=1e-9&&Math.abs(fixture.depth-.6)<=1e-9&&Math.abs((fixture.height??0)-.95)<=1e-9;
}
export const MEHX_CLOSED_PRESET_ID='maruzen-mehx-t126-closed632';
/** Closed static body+handle reference, not open-door/installed envelope or support worktop. */
export function isMehxClosedReference(fixture:Fixture):boolean {return fixture.assetPresetId===MEHX_CLOSED_PRESET_ID||fixture.shapeKey==='hot-storage-glass-double-closed';}
export function mehxClosedNominal(fixture:Fixture):boolean {
 return fixture.assetPresetId===MEHX_CLOSED_PRESET_ID&&fixture.shapeKey==='hot-storage-glass-double-closed'
  &&fixture.kind==='custom'&&fixture.manufacturer==='マルゼン'&&fixture.model==='MEHX-T126'
  &&fixture.placementMode==='floor'&&fixture.phase!=='demolish'&&!fixture.supportFixtureId&&!fixture.hostWallId
  &&fixture.hostWallSide===undefined&&fixture.wallMountBaseElevation===undefined
  &&[fixture.x,fixture.y,fixture.rotation,fixture.width,fixture.depth,fixture.height].every(Number.isFinite)
  &&Math.abs(fixture.width-1.2)<=1e-9&&Math.abs(fixture.depth-.632)<=1e-9&&Math.abs((fixture.height??0)-.8)<=1e-9;
}
export const MGTX_NOMINAL_PRESET_ID='maruzen-mgtx126f-backguard1000';
/** Nominal published body and fixed backguard only; actual front projection, usable
 * support surface, operation, heat, gas connection and clearance are unverified. */
export function isMgtxNominalReference(fixture:Fixture):boolean {
  return fixture.assetPresetId===MGTX_NOMINAL_PRESET_ID||fixture.shapeKey==='gas-table-four-ring-backguard-nominal';
}
export function mgtxNominal(fixture:Fixture):boolean {
  return fixture.assetPresetId===MGTX_NOMINAL_PRESET_ID&&fixture.shapeKey==='gas-table-four-ring-backguard-nominal'
    &&fixture.kind==='stove'&&fixture.manufacturer==='マルゼン'&&fixture.model==='MGTX-126F'
    &&fixture.placementMode==='floor'&&fixture.phase!=='demolish'&&!fixture.supportFixtureId&&!fixture.hostWallId
    &&fixture.hostWallSide===undefined&&fixture.wallMountBaseElevation===undefined
    &&[fixture.x,fixture.y,fixture.rotation,fixture.width,fixture.depth,fixture.height].every(Number.isFinite)
    &&Math.abs(fixture.width-1.2)<=1e-9&&Math.abs(fixture.depth-.6)<=1e-9&&Math.abs((fixture.height??0)-1)<=1e-9;
}
export const SAR_OPEN_GLASS_PRESET_ID='panasonic-sar-es120fu-open-glass';
/** Static open island showcase; no inferred upper support or cover, even if edited to a load-bearing kind. */
export function isSarOpenGlassReference(fixture:Fixture):boolean {
  return fixture.assetPresetId===SAR_OPEN_GLASS_PRESET_ID||fixture.shapeKey==='showcase-island-open-glass';
}
export function sarOpenGlassNominal(fixture:Fixture):boolean {
  return fixture.assetPresetId===SAR_OPEN_GLASS_PRESET_ID&&fixture.shapeKey==='showcase-island-open-glass'
    &&fixture.kind==='fridge'&&fixture.manufacturer==='パナソニック'&&fixture.model==='SAR-ES120FU'
    &&fixture.placementMode==='floor'&&fixture.phase!=='demolish'&&!fixture.supportFixtureId&&!fixture.hostWallId
    &&fixture.hostWallSide===undefined&&fixture.wallMountBaseElevation===undefined
    &&[fixture.x,fixture.y,fixture.rotation,fixture.width,fixture.depth,fixture.height].every(Number.isFinite)
    &&Math.abs(fixture.width-1.17)<=1e-9&&Math.abs(fixture.depth-.87)<=1e-9&&Math.abs((fixture.height??0)-.83)<=1e-9;
}

export const VISUAL_ONLY_LATERAL_SHOWCASE_PRESET_ID='storeexpress-lateral-showcase-90-180';
/** Deliberately no asserted glass-top support capacity; fail closed on either retained identity or new exact shape. */
export function isVisualOnlyLateralShowcase(fixture:Fixture):boolean {return fixture.assetPresetId===VISUAL_ONLY_LATERAL_SHOWCASE_PRESET_ID||String(fixture.shapeKey)==='lateral-glass-showcase-closed';}

export const VISUAL_ONLY_ELECTRIC_GRIDDLE_PRESET_ID='maruzen-meg066';
/** The griddle cooking plate / guard is not a load-bearing fixture support. Fail
 * closed for either retained identity or shape, including misclassified counters. */
export function isVisualOnlyElectricGriddle(fixture:Fixture):boolean {return fixture.assetPresetId===VISUAL_ONLY_ELECTRIC_GRIDDLE_PRESET_ID||String(fixture.shapeKey)==='electric-griddle-countertop';}

export const VISUAL_ONLY_DOUBLE_BOWL_SINK_PRESET_ID='maruzen-bs2-126n';
export function isVisualOnlyDoubleBowlSink(fixture:Fixture):boolean {return fixture.assetPresetId===VISUAL_ONLY_DOUBLE_BOWL_SINK_PRESET_ID||String(fixture.shapeKey)==='sink-double-no-backguard';}
/** Published nominal bowl dimensions are only shown for the matching catalog identity and envelope. */
export function doubleBowlSinkNominal(fixture:Fixture){
  if(fixture.assetPresetId!==VISUAL_ONLY_DOUBLE_BOWL_SINK_PRESET_ID||String(fixture.shapeKey)!=='sink-double-no-backguard'||Math.abs(fixture.width-1.2)>1e-6||Math.abs(fixture.depth-.6)>1e-6||Math.abs((fixture.height??NaN)-.8)>1e-6||![fixture.width,fixture.depth,fixture.height].every(Number.isFinite))return null;
  return {count:2,widthMm:545,depthMm:460,heightMm:250};
}

/** BS2-126N v0.1.1 authored illustrative reference points (not installation dimensions).
 * GLB original center offsets X ±287.5/±290, Z 0/-25mm. The verified asset
 * receives the fixed 180° front correction; in the plan basis the nominal
 * mouth is Y=0 and the modeled drain fitting Y=+25mm, not local front (-Y).
 * Convert only the exact floor fixture envelope, without inferring plumbing. */
export function measureDoubleBowlSinkReferencePoints(fixture:Fixture){
  if(!doubleBowlSinkNominal(fixture)||fixturePlacementMode(fixture)!=='floor'||fixture.phase==='demolish'||fixture.supportFixtureId||fixture.hostWallId||![fixture.x,fixture.y,fixture.rotation].every(Number.isFinite))return null;
  const cx=fixture.x+fixture.width/2,cy=fixture.y+fixture.depth/2;
  const rad=(fixture.rotation%360)*Math.PI/180,c=Math.cos(rad),s=Math.sin(rad);
  const rotate=(x:number,y:number):Point=>({x:cx+c*x-s*y,y:cy+s*x+c*y});
  const points=[-1,1].map(side=>({side,mouth:rotate(side*.2875,0),fitting:rotate(side*.290,.025)}));
  return points.every(({mouth,fitting})=>[mouth.x,mouth.y,fitting.x,fitting.y].every(Number.isFinite))?points:null;
}

/** Plan-authored front is local -Y, not screen visibility. Rotate the measurement
 * coordinate frame -90° with swapped dimensions, preserving the exact footprint. */
export function measureFixtureFrontProjection(source:Fixture,fixtures:readonly Fixture[]){
  const centerX=source.x+source.width/2,centerY=source.y+source.depth/2;
  const frame={...source,x:centerX-source.depth/2,y:centerY-source.width/2,width:source.depth,depth:source.width,rotation:source.rotation-90};
  return measureFixtureLongitudinalEndClearance(frame,fixtures)?.find(end=>end.sign===1)??null;
}

export const RFT_COLD_FREEZER_PRESET_ID='hoshizaki-rft120mtcj-handle476';
export function isRftColdFreezerReference(fixture:Fixture):boolean {
  return fixture.assetPresetId===RFT_COLD_FREEZER_PRESET_ID||fixture.shapeKey==='cold-freezer-worktable-closed';
}
export function rftColdFreezerNominal(fixture:Fixture):boolean {
  return fixture.assetPresetId===RFT_COLD_FREEZER_PRESET_ID&&fixture.shapeKey==='cold-freezer-worktable-closed'
    &&fixture.kind==='freezer'&&fixture.manufacturer==='ホシザキ'&&fixture.model==='RFT-120MTCJ'
    &&fixture.placementMode==='floor'&&fixture.phase!=='demolish'&&!fixture.supportFixtureId&&!fixture.hostWallId
    &&fixture.hostWallSide===undefined&&fixture.wallMountBaseElevation===undefined
    &&[fixture.x,fixture.y,fixture.rotation,fixture.width,fixture.depth,fixture.height].every(Number.isFinite)
    &&Math.abs(fixture.width-1.2)<=1e-9&&Math.abs(fixture.depth-.476)<=1e-9&&Math.abs((fixture.height??0)-.8)<=1e-9;
}
export const COLD_WORKTABLE_PRESET_ID='hoshizaki-rt120mncgml';
export function isColdWorktableFixture(fixture:Fixture):boolean {
  return fixture.assetPresetId===COLD_WORKTABLE_PRESET_ID||String(fixture.shapeKey)==='cold-worktable-closed';
}
/** Separate geometric support plane from the full external envelope. RT-120MNCG-ML
 * body/deck D600 excludes 26mm front handle protrusion. Exact ID/dimensions only. */
export type FixtureSupportPlane={x:number;y:number;width:number;depth:number;rotation:number;height:number;strict:boolean};
export function fixtureSupportPlane(fixture:Fixture):FixtureSupportPlane|null {
  if(referencesSarEs90Trial(SAR_ES90_TRIAL,fixture))return null;
  if(referencesTrial(RCS612N_TRIAL,fixture))return null;
  if(referencesTrial(W900_TRIAL,fixture))return null;
  if(isMbk4Reference(fixture))return null;
  if(isMihl10Reference(fixture))return null;
  if(isMrs060Reference(fixture))return null;
  if(isNkb120Reference(fixture))return null;
  if(isVtb20Reference(fixture))return null;
  if(isMpr3Reference(fixture))return null;
  if(isMrycl06Reference(fixture))return null;
  if(isHr120btReference(fixture))return null;
  if(isTreWtNbReference(fixture))return null;
  if(isKzBoardReference(fixture))return null;
  if(isSar350tvcReference(fixture))return null;
  if(isBs096BgReference(fixture))return null;
  if(isCheckoutCutawayReference(fixture))return null;
  if(isCheckoutSmalltopReference(fixture))return null;
  if(isMgf18kReference(fixture))return null;
  if(isAs25cReference(fixture))return null;
  if(isStrictCheckoutProoferReference(fixture))return null;
  if(isBwWidthVariantReference(fixture))return null;
  if(isStrictRefrigerationReference(fixture))return null;
  if(isVisualOnlyRiceCart(fixture)||isVisualOnlyHandwashStand(fixture)||isVisualOnlyWastebin(fixture)||isVisualOnlyTeaDispenser(fixture)||isVisualOnlyKnifeCabinet(fixture)||isVisualOnlyDishDispenser(fixture)||isVisualOnlyXCart(fixture)||isVisualOnlyUmbrellaStand(fixture)||isVisualOnlyGuidePole(fixture)||isVisualOnlySign(fixture)||isVisualOnlyBakeryCart(fixture)||isVisualOnlySupportChair(fixture)||isVisualOnlyThreeSeatBench(fixture)||isVisualOnlyShoppingCart(fixture)||isVisualOnlyFoldedBasket(fixture)||isVisualOnlyGarmentRack(fixture)||isVisualOnlyFittingRoom(fixture)||isVisualOnlyShoeMirrorStool(fixture)||isVisualOnlyDigitalAFrame(fixture)||isVisualOnlyDoubleBowlSink(fixture)||isVisualOnlyElectricGriddle(fixture)||isVisualOnlyLateralShowcase(fixture)||isVisualOnlyNocriaX(fixture)||isVisualOnlyWebSpeezaS(fixture)||isVisualOnlyMshcRamp(fixture)||isVisualOnlyXfxLight(fixture)||isByfpVisibleReference(fixture)||isVisualOnlyQt300(fixture)||isVisualOnlyQt30h(fixture)||isVisualOnlySsu1(fixture)||isSsc05msdReference(fixture)||isCimbaliM26Reference(fixture)||isMod2Reference(fixture)||isMih02cReference(fixture)||isSarOpenGlassReference(fixture)||isMgtxNominalReference(fixture)||isBillyAnchoringReference(fixture)||isMehxClosedReference(fixture)||isBsm126rBgReference(fixture)||isFrbc121ebClosedReference(fixture)||isFosSingleReference(fixture)||isZapA25706Reference(fixture)||isKzDoubleReference(fixture)||isAgvG390xReference(fixture)||isKallaxUprightReference(fixture)||isBasketStandReference(fixture)||isCl513ClosedReference(fixture)||isBkw62kOpenReference(fixture)||isGk2509s3Reference(fixture)||isJtsb116lhReference(fixture)||isYh650Reference(fixture)||isJcmc310ClosedReference(fixture)||isWireWagonReference(fixture)||isVedboWhiteReference(fixture)||isTre3s120BgReference(fixture)||isBw126BgReference(fixture)||isFt90ClosedReference(fixture)||isH80OpenDrawerReference(fixture)||isOkamura6hSingleReference(fixture)||isEpdClosedReference(fixture)||isDaikinClosedReference(fixture)||fixture.phase==='demolish')return null;
  const mode=fixturePlacementMode(fixture);
  if(mode==='wall'||mode==='ceiling')return null;
  if(isRftColdFreezerReference(fixture)){
    if(!rftColdFreezerNominal(fixture))return null;
    const angle=fixture.rotation*Math.PI/180;
    const cx=fixture.x+fixture.width/2-.013*Math.sin(angle),cy=fixture.y+fixture.depth/2+.013*Math.cos(angle);
    // Nominal drawing-based geometric support only: load and actual installation remain unverified.
    return {x:cx-.6,y:cy-.225,width:1.2,depth:.45,rotation:fixture.rotation,height:.8,strict:true};
  }
  if(isColdWorktableFixture(fixture)){
    if(fixture.assetPresetId!==COLD_WORKTABLE_PRESET_ID||mode!=='floor'||fixture.supportFixtureId||fixture.hostWallId
      ||!Number.isFinite(fixture.x)||!Number.isFinite(fixture.y)||!Number.isFinite(fixture.rotation)
      ||Math.abs(fixture.width-1.2)>1e-8||Math.abs(fixture.depth-.626)>1e-8||Math.abs((fixture.height??0)-.8)>1e-8
      ||![fixture.width,fixture.depth,fixture.height].every(Number.isFinite))return null;
    const angle=fixture.rotation*Math.PI/180;
    const cx=fixture.x+fixture.width/2-.013*Math.sin(angle),cy=fixture.y+fixture.depth/2+.013*Math.cos(angle);
    return {x:cx-.6,y:cy-.3,width:1.2,depth:.6,rotation:fixture.rotation,height:.8,strict:true};
  }
  const supportsLoad=['table2','table4','counter'].includes(fixture.kind)||fixture.shapeKey==='worktable-open';
  if(!supportsLoad)return null;
  return {x:fixture.x,y:fixture.y,width:fixture.width,depth:fixture.depth,rotation:fixture.rotation,height:fixtureHeight(fixture),strict:false};
}
/** Non-mutating 2D emphasis of the certified geometric deck and excluded handle strip. */
export function coldWorktableDeckOverlay(fixtures:Fixture[],selectedFixtureId:string):{
  supportId:string;deck:Point[];handleStrip:Point[];deckDepthMm:number;selectedChild:boolean;fit:'inside'|'touching'|'overhang'|'unverified'|null;
}|null {
  const selected=fixtures.find(item=>item.id===selectedFixtureId);
  if(!selected)return null;
  const support=(isColdWorktableFixture(selected)||isRftColdFreezerReference(selected))?selected:fixtures.find(item=>item.id===selected.supportFixtureId&&item.levelId===selected.levelId);
  if(!support||(!isColdWorktableFixture(support)&&!isRftColdFreezerReference(support)))return null;
  const plane=fixtureSupportPlane(support);
  if(!plane?.strict)return null;
  const angle=support.rotation*Math.PI/180;
  const hx=support.x+support.width/2+(plane.depth/2)*Math.sin(angle),hy=support.y+support.depth/2-(plane.depth/2)*Math.cos(angle);
  const deck=fixturePolygon({...support,...plane});
  const handleStrip=fixturePolygon({...support,x:hx-.6,y:hy-.013,width:1.2,depth:.026});
  const selectedChild=selected.id!==support.id;
  const measured=selectedChild?measureSurfaceFixtureSupport(selected,fixtures):null;
  const fit=selectedChild?(measured?.status==='grounded'?measured.containment??'unverified':'unverified'):null;
  return {supportId:support.id,deck,handleStrip,deckDepthMm:Math.round(plane.depth*1000),selectedChild,fit};
}

export function isSupportFixture(fixture: Fixture): boolean {return fixtureSupportPlane(fixture)!==null;}

export function fixtureHeight(fixture: Fixture): number {
  return fixture.height ?? FIXTURE_KINDS[fixture.kind].height;
}

export function fixtureBaseElevation(fixture: Fixture, fixtures: Fixture[], visited = new Set<string>()): number {
  if (!fixture.supportFixtureId || visited.has(fixture.id)) return 0;
  const support = fixtures.find((item) => item.id === fixture.supportFixtureId);
  if (!support || !isValidFixtureSupport(fixtures, fixture, support)) return 0;
  visited.add(fixture.id);
  return fixtureBaseElevation(support, fixtures, visited) + (fixtureSupportPlane(support)?.height??0);
}

export const CEILING_PANEL_PRESET_ID='mitsubishi-pl-zrp80ea-plp-p160ewf-panel';
export function isCeilingPanelFixture(fixture:Fixture):boolean { return fixture.assetPresetId===CEILING_PANEL_PRESET_ID; }
export const XFX_LIGHT_PRESET_ID='panasonic-xfx450denle9';
export function isVisualOnlyXfxLight(fixture:Fixture):boolean {return fixture.assetPresetId===XFX_LIGHT_PRESET_ID||String(fixture.shapeKey)==='linear-led-base-light-surface';}
export function xfxLightNominal(fixture:Fixture):boolean {
  return fixture.assetPresetId===XFX_LIGHT_PRESET_ID&&String(fixture.shapeKey)==='linear-led-base-light-surface'
    &&fixture.kind==='custom'&&fixture.manufacturer==='パナソニック エレクトリックワークス'&&fixture.model==='XFX450DEN LE9'
    &&fixture.placementMode==='ceiling'&&fixture.phase!=='demolish'
    &&!fixture.supportFixtureId&&!fixture.hostWallId&&fixture.hostWallSide===undefined&&fixture.wallMountBaseElevation===undefined
    &&[fixture.x,fixture.y,fixture.rotation,fixture.width,fixture.depth,fixture.height].every(Number.isFinite)
    &&Math.abs(fixture.width-1.25)<=1e-9&&Math.abs(fixture.depth-.23)<=1e-9&&Math.abs((fixture.height??0)-.05)<=1e-9;
}
export const BYFP_VISIBLE_PRESET_ID='daikin-byfp56d-visible8';
export function isByfpVisibleReference(fixture:Fixture):boolean {return fixture.assetPresetId===BYFP_VISIBLE_PRESET_ID||String(fixture.shapeKey)==='ceiling-cassette-compact-panel-visible';}
export function byfpVisibleNominal(fixture:Fixture):boolean {
  return fixture.assetPresetId===BYFP_VISIBLE_PRESET_ID&&String(fixture.shapeKey)==='ceiling-cassette-compact-panel-visible'
    &&fixture.kind==='aircon'&&fixture.manufacturer==='ダイキン工業'&&fixture.model==='BYFP56D フレッシュホワイト'
    &&fixture.placementMode==='ceiling'&&fixture.phase!=='demolish'
    &&!fixture.supportFixtureId&&!fixture.hostWallId&&fixture.hostWallSide===undefined&&fixture.wallMountBaseElevation===undefined
    &&[fixture.x,fixture.y,fixture.rotation,fixture.width,fixture.depth,fixture.height].every(Number.isFinite)
    &&Math.abs(fixture.width-.62)<=1e-9&&Math.abs(fixture.depth-.62)<=1e-9&&Math.abs((fixture.height??0)-.008)<=1e-9;
}
/** No implicit floor slab, fastening, cutout, maintenance clearance or electrical claims. */
function authoredCeilingContactElevation(fixture:Fixture,storeyHeight:number,ceilings:Ceiling[],requiredHeight:number,uniqueFullHost=false):number|null {
  if(!Number.isFinite(storeyHeight)||storeyHeight<=0)return null;
  const footprint=fixturePolygon(fixture),area=polygonArea(footprint);
  const intersecting:Array<{elevation:number;full:boolean}>=[];
  for(const ceiling of ceilings){
    if(ceiling.levelId!==fixture.levelId)continue;
    if(![ceiling.x,ceiling.y,ceiling.width,ceiling.depth].every(Number.isFinite)||ceiling.width<=0||ceiling.depth<=0
      ||(ceiling.polygon!==undefined&&(ceiling.polygon.length<3||!ceiling.polygon.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)))))return null;
    const polygon=ceilingFootprint2D(ceiling);
    if(polygonArea(polygon)<=1e-8)return null;
    const overlap=polygonIntersectionArea(footprint,polygon);
    if(!Number.isFinite(overlap))return null;
    if(overlap<=1e-10)continue;
    if(!Number.isFinite(ceiling.elevation)||!Number.isFinite(ceiling.thickness)||ceiling.thickness<=0
       ||ceiling.elevation<requiredHeight||ceiling.elevation>storeyHeight+1e-8)return null;
    intersecting.push({elevation:ceiling.elevation,full:overlap>=area-1e-8&&polygonInsidePolygon(footprint,polygon,1e-7)});
  }
  const host=intersecting.find(item=>item.full);
  if(!host||(uniqueFullHost&&intersecting.filter(item=>item.full).length!==1)||intersecting.some(item=>Math.abs(item.elevation-host.elevation)>1e-8))return null;
  return host.elevation;
}
/** Existing Mitsubishi panel contract intentionally retained. */
export function ceilingPanelHostElevation(fixture:Fixture,storeyHeight:number,ceilings:Ceiling[]=[]):number|null {
  if(isMbk4Reference(fixture))return null;
  if(isMihl10Reference(fixture))return null;
  if(isMrs060Reference(fixture))return null;
  if(isNkb120Reference(fixture))return null;
  if(isVtb20Reference(fixture))return null;
  if(isMpr3Reference(fixture))return null;
  if(isMrycl06Reference(fixture))return null;
  if(isHr120btReference(fixture))return null;
  if(isTreWtNbReference(fixture))return null;
  if(isKzBoardReference(fixture))return null;
  if(isSar350tvcReference(fixture))return null;
  if(isBs096BgReference(fixture))return null;
  if(isCheckoutCutawayReference(fixture))return null;
  if(isCheckoutSmalltopReference(fixture))return null;
  if(isMgf18kReference(fixture))return null;
  if(isAs25cReference(fixture))return null;
  if(isStrictCheckoutProoferReference(fixture))return null;
  if(isBwWidthVariantReference(fixture))return null;
  if(isStrictRefrigerationReference(fixture))return null;
  if(!isCeilingPanelFixture(fixture)||fixturePlacementMode(fixture)!=='ceiling'||fixture.phase==='demolish'
    ||fixture.supportFixtureId||fixture.hostWallId
    ||![fixture.x,fixture.y,fixture.rotation,fixture.width,fixture.depth,fixture.height].every(Number.isFinite)
    ||Math.abs(fixture.width-.95)>1e-8||Math.abs(fixture.depth-.95)>1e-8||Math.abs((fixture.height??0)-.04)>1e-8)return null;
  return authoredCeilingContactElevation(fixture,storeyHeight,ceilings,.04);
}
export function hasValidCeilingPanelHost(fixture:Fixture,storeyHeight:number,ceilings:Ceiling[]=[]):boolean {
  return ceilingPanelHostElevation(fixture,storeyHeight,ceilings)!==null;
}
export function isDirectCeilingReference(fixture:Fixture):boolean {return isCeilingPanelFixture(fixture)||isVisualOnlyXfxLight(fixture)||isByfpVisibleReference(fixture);}
export function directCeilingReferenceHostElevation(fixture:Fixture,storeyHeight:number,ceilings:Ceiling[]=[]):number|null {
  if(isMbk4Reference(fixture))return null;
  if(isMihl10Reference(fixture))return null;
  if(isMrs060Reference(fixture))return null;
  if(isNkb120Reference(fixture))return null;
  if(isVtb20Reference(fixture))return null;
  if(isMpr3Reference(fixture))return null;
  if(isMrycl06Reference(fixture))return null;
  if(isHr120btReference(fixture))return null;
  if(isTreWtNbReference(fixture))return null;
  if(isKzBoardReference(fixture))return null;
  if(isSar350tvcReference(fixture))return null;
  if(isBs096BgReference(fixture))return null;
  if(isCheckoutCutawayReference(fixture))return null;
  if(isCheckoutSmalltopReference(fixture))return null;
  if(isMgf18kReference(fixture))return null;
  if(isAs25cReference(fixture))return null;
  if(isStrictCheckoutProoferReference(fixture))return null;
  if(isBwWidthVariantReference(fixture))return null;
  if(isStrictRefrigerationReference(fixture))return null;
  if(isVisualOnlyXfxLight(fixture))return xfxLightNominal(fixture)?authoredCeilingContactElevation(fixture,storeyHeight,ceilings,.05,true):null;
  if(isByfpVisibleReference(fixture))return byfpVisibleNominal(fixture)?authoredCeilingContactElevation(fixture,storeyHeight,ceilings,.008,true):null;
  return ceilingPanelHostElevation(fixture,storeyHeight,ceilings);
}
export function hasValidDirectCeilingReferenceHost(fixture:Fixture,storeyHeight:number,ceilings:Ceiling[]=[]):boolean {
  return directCeilingReferenceHostElevation(fixture,storeyHeight,ceilings)!==null;
}

/** Read-only authored scope for the placement warning. This is not native-render readiness,
 * geometry/export mutation, or a construction/installation compliance score. */
export function unconfirmedDirectCeilingReferenceIds(
  fixtures: readonly Fixture[],
  levels: readonly Level[],
  activeLevelId: string,
  ceilings: Ceiling[] = [],
): string[] {
  const level=levels.find(item=>item.id===activeLevelId);
  return [...new Set(fixtures
    .filter(fixture=>fixture.levelId===activeLevelId&&fixture.phase!=='demolish'&&isDirectCeilingReference(fixture)
      &&(!level||!hasValidDirectCeilingReferenceHost(fixture,level.height,ceilings)))
    .map(fixture=>fixture.id))];
}


/**
 * FL基準の3D・検証共通設置高さを返す。
 * floorはFL、surfaceは有効な支持連鎖の上端、ceiling/wallは階高内の既定クリアランスに配置する。
 */
export function fixturePlacementBaseElevation(fixture: Fixture, fixtures: Fixture[], storeyHeight: number, ceilings: Ceiling[] = []): number {
  if(isMbk4Reference(fixture))return 0; // Floor proxy origin, never assembled/confirmed support.
  if(isMihl10Reference(fixture))return 0; // Floor proxy origin, never heat/support/installation certification.
  if(isMrs060Reference(fixture))return 0; // Floor proxy origin, never cooling/support/installation certification.
  if(isNkb120Reference(fixture))return 0; // Floor proxy, not certified installation.
  if(isVtb20Reference(fixture))return 0; // Floor proxy origin; no actual operating/installation certification.
  if(isMpr3Reference(fixture))return 0; // Floor proxy origin, never cooling/support/installation certification.
  if(isMrycl06Reference(fixture))return 0; // Floor proxy origin, never a confirmed installation.
  if(isHr120btReference(fixture))return 0; // Floor proxy origin, never a confirmed installation.
  if(isTreWtNbReference(fixture))return 0; // Floor proxy origin, never a confirmed installation.
  if(isKzBoardReference(fixture))return 0; // Floor proxy origin, never a confirmed installation.
  if(isSar350tvcReference(fixture))return 0; // Floor proxy origin, never a confirmed installation.
  if(isBs096BgReference(fixture))return 0; // Floor proxy origin, never a confirmed installation.
  if(isCheckoutCutawayReference(fixture))return 0; // Static floor proxy, not certified support.
  if(isCheckoutSmalltopReference(fixture))return 0; // Floor proxy origin, never a confirmed installation.
  if(isMgf18kReference(fixture))return 0; // Floor proxy origin, never a confirmed installation.
  if(isAs25cReference(fixture))return 0; // Authored proxy origin, never physical installation approval.
  if(isStrictCheckoutProoferReference(fixture))return 0; // Floor proxy origin only; FL confirmation is separate.
  if(isBwWidthVariantReference(fixture))return 0; // Floor proxy origin only; FL confirmation is separate.
  if(isStrictRefrigerationReference(fixture))return 0; // Floor proxy origin only; FL confirmation is separate.
  const placementMode = fixturePlacementMode(fixture);
  if (placementMode === 'surface') return fixtureBaseElevation(fixture, fixtures);
  if (placementMode === 'floor') return 0;
  if (placementMode==='wall' && fixture.wallMountBaseElevation!==undefined && Number.isFinite(fixture.wallMountBaseElevation) && fixture.wallMountBaseElevation>=0) return fixture.wallMountBaseElevation;
  if(isBkw62kOpenReference(fixture)||isGk2509s3Reference(fixture)||isJtsb116lhReference(fixture)||isYh650Reference(fixture))return 0; // Unconfirmed proxy origin only, never a confirmed FL.
  const safeStoreyHeight = Number.isFinite(storeyHeight) ? Math.max(0, storeyHeight) : 0;
  const mountingHeight = fixtureMountingHeight(fixture, ceilings, safeStoreyHeight);
  const height = Math.max(0, fixtureHeight(fixture));
  const highestBaseWithTopClearance = Math.max(0, mountingHeight - height - 0.05);
  if (placementMode === 'ceiling') {
    const panelTop=directCeilingReferenceHostElevation(fixture,storeyHeight,ceilings);
    return panelTop===null?highestBaseWithTopClearance:panelTop-height;
  }
  const nearCeilingBase = Math.max(0, mountingHeight - height - 0.22);
  return Math.min(highestBaseWithTopClearance, Math.max(1.9, nearCeilingBase));
}

/** Wall alignment is a geometric relationship only, not a manufacturer mounting certificate. */
function wallFixtureBasis(fixture:Fixture, wall:Wall) {
  if(isMbk4Reference(fixture))return null;
  if(isMihl10Reference(fixture))return null;
  if(isMrs060Reference(fixture))return null;
  if(isNkb120Reference(fixture))return null;
  if(isVtb20Reference(fixture))return null;
  if(isMpr3Reference(fixture))return null;
  if(isMrycl06Reference(fixture))return null;
  if(isHr120btReference(fixture))return null;
  if(isTreWtNbReference(fixture))return null;
  if(isKzBoardReference(fixture))return null;
  if(isSar350tvcReference(fixture))return null;
  if(isBs096BgReference(fixture))return null;
  if(isCheckoutCutawayReference(fixture))return null;
  if(isCheckoutSmalltopReference(fixture))return null;
  if(isMgf18kReference(fixture))return null;
  if(isAs25cReference(fixture))return null;
  if(isStrictCheckoutProoferReference(fixture))return null;
  if(isBwWidthVariantReference(fixture))return null;
  if(isStrictRefrigerationReference(fixture))return null;
  if((isBkw62kOpenReference(fixture)||isGk2509s3Reference(fixture)||isJtsb116lhReference(fixture)||isYh650Reference(fixture))&&(fixture.placementMode!=='wall'||fixture.supportFixtureId||!Number.isFinite(fixture.height)||(fixture.height??0)<=0||![fixture.x,fixture.y,fixture.rotation,fixture.width,fixture.depth].every(Number.isFinite)))return null;
  if(isDaikinClosedReference(fixture)&&(fixture.placementMode!=='wall'||fixture.supportFixtureId||!Number.isFinite(fixture.height)||(fixture.height??0)<=0||![fixture.x,fixture.y,fixture.rotation,fixture.width,fixture.depth].every(Number.isFinite)))return null;
  if(isVisualOnlyWebSpeezaS(fixture)||isVisualOnlyMshcRamp(fixture)||isVisualOnlyXfxLight(fixture)||isByfpVisibleReference(fixture)||isVisualOnlyQt300(fixture)||isVisualOnlyQt30h(fixture)||isVisualOnlySsu1(fixture)||isSsc05msdReference(fixture)||isCimbaliM26Reference(fixture)||isMod2Reference(fixture)||isMih02cReference(fixture)||isRftColdFreezerReference(fixture)||isSarOpenGlassReference(fixture)||isMgtxNominalReference(fixture)||isBillyAnchoringReference(fixture)||isMehxClosedReference(fixture)||isBsm126rBgReference(fixture)||isFrbc121ebClosedReference(fixture)||isFosSingleReference(fixture)||isZapA25706Reference(fixture)||isKzDoubleReference(fixture)||isAgvG390xReference(fixture)||isKallaxUprightReference(fixture)||isBasketStandReference(fixture)||isCl513ClosedReference(fixture)||isJcmc310ClosedReference(fixture)||isWireWagonReference(fixture)||isVedboWhiteReference(fixture)||isTre3s120BgReference(fixture)||isBw126BgReference(fixture)||isFt90ClosedReference(fixture)||isH80OpenDrawerReference(fixture)||isOkamura6hSingleReference(fixture)||isEpdClosedReference(fixture)||fixturePlacementMode(fixture)!=='wall'||fixture.levelId!==wall.levelId||fixture.phase==='demolish'||wall.phase==='demolish')return null;
  const dx=wall.end.x-wall.start.x,dy=wall.end.y-wall.start.y,length=Math.hypot(dx,dy);
  if(![fixture.width,fixture.depth,fixtureHeight(fixture),wall.thickness,wall.height,length].every(v=>Number.isFinite(v)&&v>0)
    ||!Number.isFinite(wall.baseOffset)||length+1e-8<fixture.width)return null;
  const tx=dx/length,ty=dy/length,nx=-ty,ny=tx;
  return {length,tx,ty,nx,ny};
}
function wallFixtureRotation(tx:number,ty:number,side:-1|1):number {
  return ((Math.atan2(ty,tx)*180/Math.PI+(side===1?180:0))%360+360)%360;
}

/** Only the authored void projection is checked: no frame, operating-swing or safe-service
 * clearance certification. Malformed openings on this wall fail closed. */
function wallFixtureIntersectsOpening(wall:Wall,along:number,width:number,base:number,top:number,openings:readonly Opening[]):boolean {
  const fixtureStart=along-width/2, fixtureEnd=along+width/2;
  // Ignore merely touching mathematical edges (sub-millimetre numerical tolerance).
  const epsilon=.000001;
  return openings.some(opening=>{
    if(opening.hostWallId!==wall.id)return false;
    if(![opening.offset,opening.width,opening.height,opening.sillHeight].every(Number.isFinite)
        ||opening.width<=0||opening.height<=0||opening.sillHeight<0)return true;
    const placement=placeOpeningOnWall(wall,opening);
    if(!placement)return true;
    const bottom=wall.baseOffset+opening.sillHeight, upper=bottom+opening.height;
    return Math.min(fixtureEnd,placement.endOffsetM)-Math.max(fixtureStart,placement.startOffsetM)>epsilon
      && Math.min(top,upper)-Math.max(base,bottom)>epsilon;
  });
}

export function hasValidWallFixtureHost(fixture:Fixture,walls:Wall[],storeyHeight:number,ceilings:Ceiling[]=[],openings:readonly Opening[]=[]):boolean {
  if(isDaikinClosedReference(fixture)&&walls.filter(w=>w.id===fixture.hostWallId).length!==1)return false;
  if((isBkw62kOpenReference(fixture)||isGk2509s3Reference(fixture)||isJtsb116lhReference(fixture)||isYh650Reference(fixture))&&(!fixture.hostWallId||walls.filter(w=>w.id===fixture.hostWallId).length!==1
    ||fixture.wallMountBaseElevation===undefined||!Number.isFinite(fixture.wallMountBaseElevation)||fixture.wallMountBaseElevation<0))return false;
  const wall=walls.find(item=>item.id===fixture.hostWallId);
  const side=fixture.hostWallSide;
  if(!wall||(side!==1&&side!==-1)||!Number.isFinite(storeyHeight)||storeyHeight<=0)return false;
  if(fixture.wallMountBaseElevation!==undefined&&(!Number.isFinite(fixture.wallMountBaseElevation)||fixture.wallMountBaseElevation<0))return false;
  const basis=wallFixtureBasis(fixture,wall);
  if(!basis)return false;
  const {length,tx,ty,nx,ny}=basis;
  const cx=fixture.x+fixture.width/2-wall.start.x,cy=fixture.y+fixture.depth/2-wall.start.y;
  const along=cx*tx+cy*ty,across=cx*nx+cy*ny;
  const angle=wallFixtureRotation(tx,ty,side);
  const angleError=Math.abs(((fixture.rotation-angle+540)%360)-180);
  const base=fixturePlacementBaseElevation(fixture,[],storeyHeight,ceilings);
  const top=base+fixtureHeight(fixture);
  const epsilon=(isBkw62kOpenReference(fixture)||isGk2509s3Reference(fixture)||isJtsb116lhReference(fixture)||isYh650Reference(fixture))?1e-8:.002;
  const angleTolerance=(isBkw62kOpenReference(fixture)||isGk2509s3Reference(fixture)||isJtsb116lhReference(fixture)||isYh650Reference(fixture))?1e-6:.01;
  return Number.isFinite(along)&&Number.isFinite(across)&&Number.isFinite(angleError)
    && along>=fixture.width/2-epsilon && along<=length-fixture.width/2+epsilon
    && Math.abs(across-side*(wall.thickness+fixture.depth)/2)<=epsilon
    && angleError<=angleTolerance
    && base>=wall.baseOffset-epsilon && top<=wall.baseOffset+wall.height+epsilon
    && top<=fixtureMountingHeight(fixture,ceilings,storeyHeight)+epsilon
    && !wallFixtureIntersectsOpening(wall,along,fixture.width,base,top,openings);
}

export function hasValidBkw62kWallReference(fixture:Fixture,walls:Wall[],storeyHeight:number,ceilings:Ceiling[]=[],openings:readonly Opening[]=[]):boolean {
 return isBkw62kOpenReference(fixture)&&hasValidWallFixtureHost(fixture,walls,storeyHeight,ceilings,openings);
}

export function hasValidGk2509s3WallReference(fixture:Fixture,walls:Wall[],storeyHeight:number,ceilings:Ceiling[]=[],openings:readonly Opening[]=[]):boolean {
 return isGk2509s3Reference(fixture)&&hasValidWallFixtureHost(fixture,walls,storeyHeight,ceilings,openings);
}

export function hasValidJtsb116lhWallReference(fixture:Fixture,walls:Wall[],storeyHeight:number,ceilings:Ceiling[]=[],openings:readonly Opening[]=[]):boolean {
 return isJtsb116lhReference(fixture)&&hasValidWallFixtureHost(fixture,walls,storeyHeight,ceilings,openings);
}

export function hasValidYh650WallReference(fixture:Fixture,walls:Wall[],storeyHeight:number,ceilings:Ceiling[]=[],openings:readonly Opening[]=[]):boolean {
 return isYh650Reference(fixture)&&hasValidWallFixtureHost(fixture,walls,storeyHeight,ceilings,openings);
}

export function hasValidDaikinWallReference(fixture:Fixture,walls:Wall[],storeyHeight:number,ceilings:Ceiling[]=[],openings:readonly Opening[]=[]):boolean {
  return isDaikinClosedReference(fixture)&&hasValidWallFixtureHost(fixture,walls,storeyHeight,ceilings,openings);
}

export function planWallFixturePlacement(fixture:Fixture,wall:Wall,storeyHeight:number,ceilings:Ceiling[]=[],openings:readonly Opening[]=[]):Fixture|undefined {
  const basis=wallFixtureBasis(fixture,wall);
  if(!basis)return undefined;
  const {length,tx,ty,nx,ny}=basis;
  const cx=fixture.x+fixture.width/2-wall.start.x,cy=fixture.y+fixture.depth/2-wall.start.y;
  const side:-1|1=(cx*nx+cy*ny)<0?-1:1;
  const along=Math.max(fixture.width/2,Math.min(length-fixture.width/2,cx*tx+cy*ty));
  const offset=side*(wall.thickness+fixture.depth)/2;
  const round=(v:number)=>(isBkw62kOpenReference(fixture)||isGk2509s3Reference(fixture)||isJtsb116lhReference(fixture)||isYh650Reference(fixture))?v:Math.round(v*1000)/1000;
  const candidate={...fixture,hostWallId:wall.id,hostWallSide:side,
    x:round(wall.start.x+tx*along+nx*offset-fixture.width/2),
    y:round(wall.start.y+ty*along+ny*offset-fixture.depth/2),
    rotation:round(wallFixtureRotation(tx,ty,side))%360};
  return hasValidWallFixtureHost(candidate,[wall],storeyHeight,ceilings,openings)?candidate:undefined;
}

/** A wall move/delete may invalidate a reference. Never silently move or resize the appliance. */
export function normalizeFixtureWallHosts(fixtures:Fixture[],walls:Wall[],levels:Level[],ceilings:Ceiling[]=[],openings:readonly Opening[]=[]):Fixture[] {
  let changed=false;
  const next=fixtures.map(fixture=>{
    if(fixture.hostWallId===undefined&&fixture.hostWallSide===undefined)return fixture;
    const level=levels.find(item=>item.id===fixture.levelId);
    if(level&&hasValidWallFixtureHost(fixture,walls,level.height,ceilings,openings))return fixture;
    changed=true;
    return {...fixture,hostWallId:undefined,hostWallSide:undefined};
  });
  return changed?next:fixtures;
}

/** Lowest authored ceiling underside overlapping the fixture, capped by the level height. */
export function fixtureMountingHeight(fixture: Fixture, ceilings: Ceiling[], storeyHeight: number): number {
  const safeStoreyHeight = Number.isFinite(storeyHeight) ? Math.max(0, storeyHeight) : 0;
  const footprint = fixturePolygon(fixture);
  const local = ceilings
    .filter((ceiling) => ceiling.levelId === fixture.levelId && polygonIntersectionArea(footprint, ceilingFootprint2D(ceiling)) > 0.0001)
    .map((ceiling) => ceiling.elevation)
    .filter((elevation) => Number.isFinite(elevation) && elevation > 0);
  return local.length > 0 ? Math.min(safeStoreyHeight, ...local) : safeStoreyHeight;
}

export function ceilingFootprint2D(ceiling: Ceiling): Point[] {
  if (ceiling.polygon && ceiling.polygon.length >= 3) {
    return ceiling.polygon.map((point) => ({ x: ceiling.x + point.x, y: ceiling.y + point.y }));
  }
  return [
    { x: ceiling.x, y: ceiling.y },
    { x: ceiling.x + ceiling.width, y: ceiling.y },
    { x: ceiling.x + ceiling.width, y: ceiling.y + ceiling.depth },
    { x: ceiling.x, y: ceiling.y + ceiling.depth },
  ];
}

export function placeFixtureOnSupport(fixture: Fixture, support: Fixture): Partial<Fixture> {
  const plane=fixtureSupportPlane(support);
  if (!isSurfacePlaceable(fixture) || fixture.levelId !== support.levelId || !plane) return { supportFixtureId: undefined };
  const precise=(value:number)=>plane.strict?value:round3(value);
  const placed = {
    x: precise(plane.x + plane.width / 2 - fixture.width / 2),
    y: precise(plane.y + plane.depth / 2 - fixture.depth / 2),
    supportFixtureId: support.id,
  };
  const candidate = { ...fixture, ...placed };
  if (isValidFixtureSupport([fixture, support], candidate, support)) return placed;
  const aligned = { ...candidate, rotation: support.rotation };
  return isValidFixtureSupport([fixture, support], aligned, support)
    ? { ...placed, rotation: support.rotation }
    : { supportFixtureId: undefined };
}

export function findSupportFixture(fixtures: Fixture[], fixture: Fixture): Fixture | undefined {
  if (!isSurfacePlaceable(fixture)) return undefined;
  return fixtures
    .filter((candidate) => isValidFixtureSupport(fixtures, fixture, candidate))
    .sort((a, b) => {const pa=fixtureSupportPlane(a)!,pb=fixtureSupportPlane(b)!;return pa.width*pa.depth-pb.width*pb.depth;})[0];
}

/** surface子・支持可能親・同階・実フットプリント包含・DAGを一括検証する。 */
export function isValidFixtureSupport(fixtures: Fixture[], child: Fixture, support: Fixture): boolean {
  if(rejectSarEs90TrialSupport(SAR_ES90_TRIAL,child,support))return false;
  if(rejectTrialSupport(RCS612N_TRIAL,child,support))return false;
  if(rejectTrialSupport(W900_TRIAL,child,support))return false;
  if(isMbk4Reference(child)||isMbk4Reference(support))return false;
  if(isMihl10Reference(child)||isMihl10Reference(support))return false;
  if(isMrs060Reference(child)||isMrs060Reference(support))return false;
  if(isNkb120Reference(child)||isNkb120Reference(support))return false;
  if(isVtb20Reference(child)||isVtb20Reference(support))return false;
  if(isMpr3Reference(child)||isMpr3Reference(support))return false;
  if(isMrycl06Reference(child)||isMrycl06Reference(support))return false;
  if(isHr120btReference(child)||isHr120btReference(support))return false;
  if(isTreWtNbReference(child)||isTreWtNbReference(support))return false;
  if(isKzBoardReference(child)||isKzBoardReference(support))return false;
  if(isSar350tvcReference(child)||isSar350tvcReference(support))return false;
  if(isBs096BgReference(child)||isBs096BgReference(support))return false;
  if(isCheckoutCutawayReference(child)||isCheckoutCutawayReference(support))return false;
  if(isCheckoutSmalltopReference(child)||isCheckoutSmalltopReference(support))return false;
  if(isMgf18kReference(child)||isMgf18kReference(support))return false;
  if(isAs25cReference(child)||isAs25cReference(support))return false;
  if(isStrictCheckoutProoferReference(child)||isStrictCheckoutProoferReference(support))return false;
  if(isBwWidthVariantReference(child)||isBwWidthVariantReference(support))return false;
  if(isStrictRefrigerationReference(child)||isStrictRefrigerationReference(support))return false;
  if (child.id === support.id) return false;
  const plane=fixtureSupportPlane(support);
  if (!isSurfacePlaceable(child) || !plane || child.levelId !== support.levelId || ((isVisualOnlyElectricGriddle(child)||isVisualOnlyQt300(child)||isVisualOnlyQt30h(child)||isVisualOnlySsu1(child)||isSsc05msdReference(child)||isCimbaliM26Reference(child)||isMod2Reference(child)||isMih02cReference(child))&&child.phase==='demolish') || isVisualOnlyLateralShowcase(child) || isVisualOnlyNocriaX(child) || isVisualOnlyWebSpeezaS(child) || isVisualOnlyMshcRamp(child) || isVisualOnlyXfxLight(child) || isByfpVisibleReference(child) || isRftColdFreezerReference(child) || isSarOpenGlassReference(child) || isMgtxNominalReference(child) || isBillyAnchoringReference(child) || isMehxClosedReference(child) || isBsm126rBgReference(child) || isFrbc121ebClosedReference(child) || isFosSingleReference(child) || isZapA25706Reference(child) || isKzDoubleReference(child) || isAgvG390xReference(child) || isKallaxUprightReference(child) || isBasketStandReference(child) || isCl513ClosedReference(child) || isBkw62kOpenReference(child) || isGk2509s3Reference(child) || isJtsb116lhReference(child) || isYh650Reference(child) || isJcmc310ClosedReference(child) || isWireWagonReference(child) || isVedboWhiteReference(child) || isTre3s120BgReference(child) || isBw126BgReference(child) || isFt90ClosedReference(child) || isH80OpenDrawerReference(child) || isOkamura6hSingleReference(child) || isEpdClosedReference(child) || isDaikinClosedReference(child)) return false;
  if (createsSupportCycle(fixtures, child.id, support.id)) return false;
  if((plane.strict||isVisualOnlyQt300(child)||isVisualOnlyQt30h(child)||isVisualOnlySsu1(child)||isSsc05msdReference(child)||isCimbaliM26Reference(child)||isMod2Reference(child)||isMih02cReference(child))&&(![child.x,child.y,child.width,child.depth,child.rotation].every(Number.isFinite)||child.width<=0||child.depth<=0))return false;
  return polygonInsidePolygon(fixturePolygon(child), fixturePolygon({...support,...plane}), (isVisualOnlyQt300(child)||isVisualOnlyQt30h(child)||isVisualOnlySsu1(child)||isSsc05msdReference(child)||isCimbaliM26Reference(child)||isMod2Reference(child)||isMih02cReference(child))?1e-9:plane.strict?1e-8:0.002);
}

/** Read-only geometry inspection of the exact authored support, not a placement solver. */
export function measureSurfaceFixtureSupport(child:Fixture,fixtures:Fixture[]):{
  status:'missing'|'invalid'|'grounded'; supportId?:string; bottomElevation:number|null;
  margins:null|{left:number;right:number;front:number;back:number;minimum:number}; containment:null|'inside'|'touching'|'overhang';
}|null {
  if(!isSurfacePlaceable(child))return null;
  const support=fixtures.find(item=>item.id===child.supportFixtureId);
  const empty={bottomElevation:null,margins:null,containment:null} as const;
  if(!child.supportFixtureId)return {status:'missing',...empty};
  if(!support||support.id===child.id||support.levelId!==child.levelId||!isSupportFixture(support)||child.phase==='demolish'
    ||![child,support].every(item=>[item.x,item.y,item.width,item.depth,item.rotation].every(Number.isFinite)&&item.width>0&&item.depth>0))return {status:'invalid',supportId:child.supportFixtureId,...empty};
  const plane=fixtureSupportPlane(support)!;
  const radians=plane.rotation*Math.PI/180,c=Math.cos(radians),s=Math.sin(radians);
  const cx=plane.x+plane.width/2,cy=plane.y+plane.depth/2;
  const local=fixturePolygon(child).map(p=>({x:(p.x-cx)*c+(p.y-cy)*s,y:-(p.x-cx)*s+(p.y-cy)*c}));
  const left=Math.min(...local.map(p=>p.x))+plane.width/2,right=plane.width/2-Math.max(...local.map(p=>p.x));
  const front=Math.min(...local.map(p=>p.y))+plane.depth/2,back=plane.depth/2-Math.max(...local.map(p=>p.y));
  const minimum=Math.min(left,right,front,back);
  if(![left,right,front,back,minimum].every(Number.isFinite))return {status:'invalid',supportId:support.id,...empty};
  const grounded=isMih02cReference(child)?hasGroundedMih02cReference(child,fixtures):isMod2Reference(child)?hasGroundedMod2Reference(child,fixtures):isCimbaliM26Reference(child)?hasGroundedCimbaliM26Reference(child,fixtures):isSsc05msdReference(child)?hasGroundedSsc05msdReference(child,fixtures):isVisualOnlySsu1(child)?hasGroundedSsu1Reference(child,fixtures):isVisualOnlyQt30h(child)?hasGroundedQt30hReference(child,fixtures):isVisualOnlyQt300(child)?hasGroundedQt300Reference(child,fixtures):hasGroundedGeometricSupport(child,fixtures);
  const base=grounded?fixtureBaseElevation(child,fixtures):null;
  const margins={left,right,front,back,minimum};
  const valid=grounded&&base!==null&&Number.isFinite(base)&&base>0;
  return {status:valid?'grounded':'invalid',supportId:support.id,bottomElevation:valid?base:null,margins,
    containment:minimum< -1e-9?'overhang':minimum<=1e-9?'touching':'inside'};
}

export type SurfaceSiblingSpacing={fixture:Fixture;gap:number;relation:'separated'|'touching'|'overlapping'};
/** Same authored support and FL only; unverified siblings are counted, never silently treated as clear. */
export function measureSurfaceSiblingSpacing(child:Fixture,fixtures:Fixture[]):{siblings:SurfaceSiblingSpacing[];unverifiedCount:number}|null {
  const measured=measureSurfaceFixtureSupport(child,fixtures);
  if(measured?.status!=='grounded'||!child.supportFixtureId)return null;
  const footprint=fixturePolygon(child),siblings:SurfaceSiblingSpacing[]=[];
  let unverifiedCount=0;
  for(const sibling of fixtures){
    if(sibling.id===child.id||sibling.supportFixtureId!==child.supportFixtureId||sibling.phase==='demolish')continue;
    const other=measureSurfaceFixtureSupport(sibling,fixtures);
    if(other?.status!=='grounded'||other.bottomElevation!==measured.bottomElevation||sibling.levelId!==child.levelId){unverifiedCount++;continue;}
    const polygon=fixturePolygon(sibling);
    const overlap=convexPolygonsOverlap(footprint,polygon,1e-9);
    const minimum=overlap?0:Math.min(...footprint.map(p=>pointToPolygonBoundaryDistance(p,polygon)),...polygon.map(p=>pointToPolygonBoundaryDistance(p,footprint)));
    if(!Number.isFinite(minimum)){unverifiedCount++;continue;}
    siblings.push({fixture:sibling,gap:minimum<=1e-9?0:minimum,relation:overlap?'overlapping':minimum<=1e-9?'touching':'separated'});
  }
  const priority={overlapping:0,touching:1,separated:2};
  siblings.sort((a,b)=>priority[a.relation]-priority[b.relation]||a.gap-b.gap||a.fixture.id.localeCompare(b.fixture.id));
  return {siblings,unverifiedCount};
}

export const SURFACE_ALIGN_MODES=['center','left','right','front','back'] as const;
export type SurfaceAlignMode=typeof SURFACE_ALIGN_MODES[number];
export const SURFACE_ALIGN_GAPS_MM=[0,10,30,50,100] as const;
/** Explicit placement on the same support: no automatic search, rotation, resizing or reparent. */
export function planSurfaceFixtureEdgeAlignment(child:Fixture,fixtures:Fixture[],mode:SurfaceAlignMode,gapMm:number):Fixture|null {
  if(child.locked||child.phase==='demolish'||!SURFACE_ALIGN_MODES.includes(mode)||!SURFACE_ALIGN_GAPS_MM.some(g=>g===gapMm)
    ||fixtures.some(item=>item.supportFixtureId===child.id))return null;
  const measured=measureSurfaceFixtureSupport(child,fixtures);
  const support=fixtures.find(item=>item.id===child.supportFixtureId);
  if(!support||measured?.status!=='grounded'||!measured.margins)return null;
  const {left,right,front,back}=measured.margins;
  const gap=gapMm/1000;
  let dx=0,dy=0;
  if(mode==='center'){dx=(right-left)/2;dy=(back-front)/2;}
  else if(mode==='left')dx=gap-left;
  else if(mode==='right')dx=right-gap;
  else if(mode==='front')dy=gap-front;
  else dy=back-gap;
  const radians=support.rotation*Math.PI/180,c=Math.cos(radians),s=Math.sin(radians);
  const candidate={...child,x:child.x+dx*c-dy*s,y:child.y+dx*s+dy*c};
  const next=fixtures.map(item=>item.id===child.id?candidate:item);
  const after=measureSurfaceFixtureSupport(candidate,next);
  if(after?.status!=='grounded'||!after.margins||after.margins.minimum< -1e-9||after.bottomElevation!==measured.bottomElevation)return null;
  const polygon=fixturePolygon(candidate);
  for(const sibling of fixtures){
    if(sibling.id===child.id||sibling.supportFixtureId!==support.id||sibling.levelId!==support.levelId||sibling.phase==='demolish')continue;
    if(![sibling.x,sibling.y,sibling.width,sibling.depth,sibling.rotation].every(Number.isFinite)||sibling.width<=0||sibling.depth<=0)return null;
    if(convexPolygonsOverlap(polygon,fixturePolygon(sibling),1e-9))return null;
  }
  return candidate;
}

export const SURFACE_DUPLICATE_SIDES=['left','right','front','back'] as const;
export type SurfaceDuplicateSide=typeof SURFACE_DUPLICATE_SIDES[number];
/** Duplicate at one explicit side/gap in support axes. No search or fallback. The gap
 * is between projected envelopes on that axis (not equipment service clearance). */
export function planSurfaceFixtureSideDuplicate(source:Fixture,fixtures:Fixture[],id:string,side:SurfaceDuplicateSide,gapMm:number):Fixture|null {
  if(!id||fixtures.some(item=>item.id===id)||source.locked||source.phase==='demolish'||fixtures.some(item=>item.supportFixtureId===source.id)
    ||!SURFACE_DUPLICATE_SIDES.includes(side)||!SURFACE_ALIGN_GAPS_MM.some(g=>g===gapMm))return null;
  const support=fixtures.find(item=>item.id===source.supportFixtureId);
  const measured=measureSurfaceFixtureSupport(source,fixtures);
  if(!support||measured?.status!=='grounded'||!measured.margins||measured.margins.minimum< -1e-9)return null;
  const angle=(source.rotation-support.rotation)*Math.PI/180;
  const spanX=Math.abs(Math.cos(angle))*source.width+Math.abs(Math.sin(angle))*source.depth;
  const spanY=Math.abs(Math.sin(angle))*source.width+Math.abs(Math.cos(angle))*source.depth;
  const gap=gapMm/1000;
  const dx=side==='left'?-(spanX+gap):side==='right'?spanX+gap:0;
  const dy=side==='front'?-(spanY+gap):side==='back'?spanY+gap:0;
  const radians=support.rotation*Math.PI/180,c=Math.cos(radians),s=Math.sin(radians);
  const clone={...source,id,locked:false,x:source.x+dx*c-dy*s,y:source.y+dx*s+dy*c};
  const after=measureSurfaceFixtureSupport(clone,[...fixtures,clone]);
  if(after?.status!=='grounded'||!after.margins||after.margins.minimum< -1e-9||after.bottomElevation!==measured.bottomElevation)return null;
  const polygon=fixturePolygon(clone);
  for(const sibling of fixtures){
    if(sibling.supportFixtureId!==support.id||sibling.levelId!==support.levelId||sibling.phase==='demolish')continue;
    if(![sibling.x,sibling.y,sibling.width,sibling.depth,sibling.rotation].every(Number.isFinite)||sibling.width<=0||sibling.depth<=0)return null;
    if(convexPolygonsOverlap(polygon,fixturePolygon(sibling),1e-9))return null;
  }
  return clone;
}

/** Exact transfer to the explicitly chosen different support center. Unlike auto placement,
 * this never searches another point, rotates the equipment, or changes identity/type. */
export function planSurfaceFixtureCenterTransfer(source:Fixture,target:Fixture,fixtures:Fixture[]):Fixture|null {
  if(source.locked||source.phase==='demolish'||source.id===target.id||source.supportFixtureId===target.id
    ||source.levelId!==target.levelId||!fixtures.some(item=>item.id===target.id)||!isSupportFixture(target)
    ||fixtures.some(item=>item.supportFixtureId===source.id)||measureSurfaceFixtureSupport(source,fixtures)?.status!=='grounded'
    ||target.hostWallId||(fixturePlacementMode(target)==='floor'&&target.supportFixtureId)
    ||![target.x,target.y,target.width,target.depth,target.rotation].every(Number.isFinite)||target.width<=0||target.depth<=0)return null;
  const plane=fixtureSupportPlane(target)!;
  const candidate={...source,supportFixtureId:target.id,x:plane.x+(plane.width-source.width)/2,y:plane.y+(plane.depth-source.depth)/2};
  const next=fixtures.map(item=>item.id===source.id?candidate:item);
  const measured=measureSurfaceFixtureSupport(candidate,next);
  if(measured?.status!=='grounded'||!measured.margins||measured.margins.minimum< -1e-9||measured.bottomElevation===null)return null;
  const polygon=fixturePolygon(candidate);
  for(const sibling of fixtures){
    if(sibling.id===source.id||sibling.supportFixtureId!==target.id||sibling.levelId!==target.levelId||sibling.phase==='demolish')continue;
    if(![sibling.x,sibling.y,sibling.width,sibling.depth,sibling.rotation].every(Number.isFinite)||sibling.width<=0||sibling.depth<=0)return null;
    if(convexPolygonsOverlap(polygon,fixturePolygon(sibling),1e-9))return null;
  }
  return candidate;
}

export const SURFACE_ROTATION_ANGLES=Array.from({length:12},(_,index)=>index*30);
/** Quick rotations remain explicitly constrained to the original 30-degree grid. */
export function planSurfaceFixtureInPlaceRotation(source:Fixture,fixtures:Fixture[],rotation:number):Fixture|null {
  return SURFACE_ROTATION_ANGLES.includes(rotation)?planSurfaceFixtureRotationAt(source,fixtures,rotation):null;
}

/** Explicit decimal heading at the current center; no snap, inferred host, or move.
 * The *entire* final rotated footprint must fit on the same valid support plane,
 * clear every sibling, and retain FL. This is not a swept-volume/installation check. */
export function planPreciseSurfaceFixtureInPlaceRotation(source:Fixture,fixtures:Fixture[],rotation:number):Fixture|null {
  if(!Number.isFinite(rotation)||rotation<0||rotation>360||Math.abs(rotation*1000-Math.round(rotation*1000))>1e-7)return null;
  return planSurfaceFixtureRotationAt(source,fixtures,rotation===360?0:rotation);
}

function planSurfaceFixtureRotationAt(source:Fixture,fixtures:Fixture[],rotation:number):Fixture|null {
  if(source.locked||source.phase==='demolish'
    ||fixtures.some(item=>item.supportFixtureId===source.id))return null;
  const before=measureSurfaceFixtureSupport(source,fixtures);
  if(before?.status!=='grounded'||!source.supportFixtureId)return null;
  const candidate={...source,rotation};
  const next=fixtures.map(item=>item.id===source.id?candidate:item);
  const after=measureSurfaceFixtureSupport(candidate,next);
  if(after?.status!=='grounded'||!after.margins||after.margins.minimum< -1e-9||after.bottomElevation!==before.bottomElevation)return null;
  const polygon=fixturePolygon(candidate);
  for(const sibling of fixtures){
    if(sibling.id===source.id||sibling.supportFixtureId!==source.supportFixtureId||sibling.levelId!==source.levelId||sibling.phase==='demolish')continue;
    if(![sibling.x,sibling.y,sibling.width,sibling.depth,sibling.rotation].every(Number.isFinite)||sibling.width<=0||sibling.depth<=0)return null;
    if(convexPolygonsOverlap(polygon,fixturePolygon(sibling),1e-9))return null;
  }
  return candidate;
}

/** Resolve protected rotation from gesture-start data only; an interim preview must
 * never become authority for the support ID, position, or sibling relationships. */
export function planSupportedFixtureRotationGesture(baseFixtures:Fixture[],fixtureId:string,levelId:string,rotation:number):{
  status:'not-applicable'|'rejected'|'unchanged'|'accepted';fixtures:Fixture[];
} {
  const source=baseFixtures.find(item=>item.id===fixtureId&&item.levelId===levelId);
  if(!source||!isSurfacePlaceable(source)||!source.supportFixtureId)return {status:'not-applicable',fixtures:baseFixtures};
  if(rotation===source.rotation)return {status:'unchanged',fixtures:baseFixtures};
  const candidate=planSurfaceFixtureInPlaceRotation(source,baseFixtures,rotation);
  if(!candidate)return {status:'rejected',fixtures:baseFixtures};
  return {status:'accepted',fixtures:baseFixtures.map(item=>item.id===source.id?candidate:item)};
}

/** Precisely translate on the current support's local axes; no snap or automatic alternate fit. */
export function planSurfaceFixtureLocalNudge(source:Fixture,fixtures:Fixture[],axis:'x'|'y',millimeters:number):Fixture|null {
  if(source.locked||source.phase==='demolish'||!['x','y'].includes(axis)||![1,10,100].includes(Math.abs(millimeters))
    ||fixtures.some(item=>item.supportFixtureId===source.id))return null;
  const support=fixtures.find(item=>item.id===source.supportFixtureId);
  const before=measureSurfaceFixtureSupport(source,fixtures);
  if(!support||before?.status!=='grounded')return null;
  const delta=millimeters/1000,dx=axis==='x'?delta:0,dy=axis==='y'?delta:0;
  const angle=support.rotation*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle);
  const candidate={...source,x:source.x+dx*c-dy*s,y:source.y+dx*s+dy*c};
  const next=fixtures.map(item=>item.id===source.id?candidate:item);
  const measured=measureSurfaceFixtureSupport(candidate,next);
  if(measured?.status!=='grounded'||!measured.margins||measured.margins.minimum< -1e-9||measured.bottomElevation!==before.bottomElevation)return null;
  const polygon=fixturePolygon(candidate);
  for(const sibling of fixtures){
    if(sibling.id===source.id||sibling.supportFixtureId!==support.id||sibling.levelId!==support.levelId||sibling.phase==='demolish')continue;
    if(![sibling.x,sibling.y,sibling.width,sibling.depth,sibling.rotation].every(Number.isFinite)||sibling.width<=0||sibling.depth<=0)return null;
    if(convexPolygonsOverlap(polygon,fixturePolygon(sibling),1e-9))return null;
  }
  return candidate;
}

/** 保存・import境界で不正な支持参照を安全に解除する。座標は勝手に変更しない。 */
export function normalizeFixtureSupportGraph(fixtures: Fixture[]): Fixture[] {
  let next = fixtures;
  // 参照を順に外すことで、壊れた連鎖や循環を決定論的にDAGへ収束させる。
  for (let pass = 0; pass < fixtures.length + 1; pass += 1) {
    let changed = false;
    const byId = new Map(next.map((fixture) => [fixture.id, fixture]));
    const normalized = next.map((fixture) => {
      if (!fixture.supportFixtureId) return fixture;
      const support = byId.get(fixture.supportFixtureId);
      if (!support || !isValidFixtureSupport(next, fixture, support)) {
        changed = true;
        return { ...fixture, supportFixtureId: undefined };
      }
      return fixture;
    });
    next = normalized;
    if (!changed) break;
  }
  return next;
}

/**
 * 什器更新を一元化する。支持什器の移動追従と、卓上機器の自動載置・解除を同時に処理する。
 */
export function applyFixturePatch(fixtures: Fixture[], id: string, patch: Partial<Fixture>, levelId?: string): Fixture[] {
  const matchesTarget = (fixture: Fixture) => fixture.id === id && (levelId === undefined || fixture.levelId === levelId);
  const previous = fixtures.find(matchesTarget);
  if (!previous) return fixtures;
  let updated: Fixture = { ...previous, ...patch };
  if (updated.supportFixtureId) {
    const support = fixtures.find((fixture) => fixture.id === updated.supportFixtureId);
    if (!support || !isValidFixtureSupport(fixtures, updated, support)) {
      updated = { ...updated, supportFixtureId: undefined };
    }
  }
  let next = fixtures.map((fixture) => (matchesTarget(fixture) ? updated : fixture));

  const supportGeometryChanged = ['x', 'y', 'width', 'depth', 'rotation', 'levelId', 'kind', 'shapeKey', 'phase', 'placementMode', 'assetPresetId']
    .some((key) => Object.prototype.hasOwnProperty.call(patch, key)) || ((isRftColdFreezerReference(previous)||isRftColdFreezerReference(updated))
      &&rftColdFreezerNominal(previous)!==rftColdFreezerNominal(updated));
  if (supportGeometryChanged && (isSupportFixture(previous) || isSupportFixture(updated))) {
    next = reconcileSupportedDescendants(next, previous, updated);
  }

  const explicitSupport = Object.prototype.hasOwnProperty.call(patch, 'supportFixtureId');
  const placementChanged = ['x', 'y', 'width', 'depth', 'rotation', 'levelId', 'placementMode', 'kind', 'shapeKey', 'assetPresetId']
    .some((key) => Object.prototype.hasOwnProperty.call(patch, key));
  if (isSurfacePlaceable(updated) && placementChanged && !explicitSupport) {
    const current = next.find(matchesTarget) ?? updated;
    const support = findSupportFixture(next, current);
    next = next.map((fixture) => (matchesTarget(fixture) ? { ...fixture, supportFixtureId: support?.id } : fixture));
  }

  return next;
}

export function createsSupportCycle(fixtures: Fixture[], fixtureId: string, supportId: string): boolean {
  const byId = new Map(fixtures.map((fixture) => [fixture.id, fixture]));
  const visited = new Set([fixtureId]);
  let currentId: string | undefined = supportId;
  while (currentId) {
    if (visited.has(currentId)) return true;
    visited.add(currentId);
    currentId = byId.get(currentId)?.supportFixtureId;
  }
  return false;
}

function reconcileSupportedDescendants(fixtures: Fixture[], previousSupport: Fixture, updatedSupport: Fixture): Fixture[] {
  let next = fixtures;
  const queue: Array<{ previous: Fixture; updated: Fixture }> = [{ previous: previousSupport, updated: updatedSupport }];
  const visited = new Set<string>();
  while (queue.length > 0) {
    const pair = queue.shift()!;
    if (visited.has(pair.previous.id)) continue;
    visited.add(pair.previous.id);
    const children = next.filter((fixture) => fixture.supportFixtureId === pair.previous.id);
    children.forEach((child) => {
      const previousChild = child;
      let candidate = transformSupportedFixture(previousChild, pair.previous, pair.updated);
      if (!isSupportFixture(pair.updated) || !isValidFixtureSupport(next, candidate, pair.updated)) {
        const centeredPatch = placeFixtureOnSupport(previousChild, pair.updated);
        candidate = { ...previousChild, ...centeredPatch };
      }
      if (!candidate.supportFixtureId || !isValidFixtureSupport(next, candidate, pair.updated)) {
        candidate = { ...previousChild, supportFixtureId: undefined };
      }
      next = next.map((fixture) => fixture === previousChild ? candidate : fixture);
      if (isSupportFixture(previousChild) || isSupportFixture(candidate)) queue.push({ previous: previousChild, updated: candidate });
    });
  }
  return normalizeFixtureSupportGraph(next);
}

function transformSupportedFixture(child: Fixture, previousSupport: Fixture, updatedSupport: Fixture): Fixture {
  if (previousSupport.levelId !== updatedSupport.levelId) return { ...child, supportFixtureId: undefined };
  const previousCenter = { x: previousSupport.x + previousSupport.width / 2, y: previousSupport.y + previousSupport.depth / 2 };
  const updatedCenter = { x: updatedSupport.x + updatedSupport.width / 2, y: updatedSupport.y + updatedSupport.depth / 2 };
  const childCenter = { x: child.x + child.width / 2, y: child.y + child.depth / 2 };
  const scaleX = previousSupport.width > 0 ? updatedSupport.width / previousSupport.width : 1;
  const scaleY = previousSupport.depth > 0 ? updatedSupport.depth / previousSupport.depth : 1;
  const previousRadians = -previousSupport.rotation * Math.PI / 180;
  const offsetX = childCenter.x - previousCenter.x;
  const offsetY = childCenter.y - previousCenter.y;
  const localX = (offsetX * Math.cos(previousRadians) - offsetY * Math.sin(previousRadians)) * scaleX;
  const localY = (offsetX * Math.sin(previousRadians) + offsetY * Math.cos(previousRadians)) * scaleY;
  const deltaDegrees = updatedSupport.rotation - previousSupport.rotation;
  const radians = updatedSupport.rotation * Math.PI / 180;
  const rotatedX = localX * Math.cos(radians) - localY * Math.sin(radians);
  const rotatedY = localX * Math.sin(radians) + localY * Math.cos(radians);
  return {
    ...child,
    levelId: updatedSupport.levelId,
    x: round3(updatedCenter.x + rotatedX - child.width / 2),
    y: round3(updatedCenter.y + rotatedY - child.depth / 2),
    rotation: round3((child.rotation + deltaDegrees + 360) % 360),
    supportFixtureId: updatedSupport.id,
  };
}

export function detachChildren(fixtures: Fixture[], supportId: string, levelId?: string): Fixture[] {
  return fixtures.map((fixture) => (
    fixture.supportFixtureId === supportId && (levelId === undefined || fixture.levelId === levelId)
      ? { ...fixture, supportFixtureId: undefined }
      : fixture
  ));
}

function round3(value: number): number {
  return Math.round(value * 1000) / 1000;
}

/** Known native tabletop display models require a grounded geometric support chain.
 * This only proves a scene relationship, not structural capacity or installation safety.
 * General authored surface fixtures retain their existing editing behavior.
 */
export function hasGroundedGeometricSupport(fixture: Fixture, fixtures: Fixture[]): boolean {
  if (fixturePlacementMode(fixture)!=='surface') return false;
  const visited=new Set<string>();
  let child=fixture;
  while(fixturePlacementMode(child)==='surface'){
    if(visited.has(child.id)||!child.supportFixtureId)return false;
    visited.add(child.id);
    const support=fixtures.find(item=>item.id===child.supportFixtureId);
    if(!support||!isValidFixtureSupport(fixtures,child,support))return false;
    const height=fixtureSupportPlane(support)?.height??0;
    if(!Number.isFinite(height)||height<=0)return false;
    child=support;
  }
  return fixturePlacementMode(child)==='floor';
}

/** Read-only authored rotated rectangular envelope in drawing axes. Do not report
 * a provisional fallback mount height as a confirmed FL range. */
export function measureFixtureAuthoredEnvelope(fixture:Fixture,fixtures:Fixture[],storeyHeight:number|undefined,ceilings:Ceiling[]=[],walls:Wall[]=[],openings:readonly Opening[]=[]):{
  xMin:number;xMax:number;yMin:number;yMax:number;centerX:number;centerY:number;spanX:number;spanY:number;height:number;
  fl:null|{bottom:number;top:number;reference:'floor'|'surface'|'wall'|'ceiling';withinStorey:boolean|null};
}|null {
  const height=fixtureHeight(fixture);
  if(![fixture.x,fixture.y,fixture.width,fixture.depth,fixture.rotation,height].every(Number.isFinite)||fixture.width<=0||fixture.depth<=0||height<=0)return null;
  const polygon=fixturePolygon(fixture),xs=polygon.map(p=>p.x),ys=polygon.map(p=>p.y);
  const xMin=Math.min(...xs),xMax=Math.max(...xs),yMin=Math.min(...ys),yMax=Math.max(...ys);
  if(![xMin,xMax,yMin,yMax,xMax-xMin,yMax-yMin].every(Number.isFinite))return null;
  let fl:{bottom:number;top:number;reference:'floor'|'surface'|'wall'|'ceiling';withinStorey:boolean|null}|null=null;
  const mode=fixturePlacementMode(fixture);
  let bottom:number|null=null;
  if(isNkb120Reference(fixture)){
    if(nkb120ExplicitFloor(fixture))bottom=0;
  }else if(isVtb20Reference(fixture)){
    if(vtb20ExplicitFloor(fixture))bottom=0;
  }else if(isMpr3Reference(fixture)){
    if(mpr3ExplicitFloor(fixture))bottom=0;
  }else if(isMrs060Reference(fixture)){
    if(mrs060ExplicitFloor(fixture))bottom=0;
  }else if(isMihl10Reference(fixture)){
    if(mihl10ExplicitFloor(fixture))bottom=0;
  }else if(isMbk4Reference(fixture)){
    if(mbk4ExplicitFloor(fixture))bottom=0;
  }else if(isMrycl06Reference(fixture)){
    if(mrycl06ExplicitFloor(fixture))bottom=0;
  }else if(isHr120btReference(fixture)){
    if(hr120btExplicitFloor(fixture))bottom=0;
  }else if(isTreWtNbReference(fixture)){
    if(treWtNbExplicitFloor(fixture))bottom=0;
  }else if(isKzBoardReference(fixture)){
    if(kzBoardExplicitFloor(fixture))bottom=0;
  }else if(isSar350tvcReference(fixture)){
    if(sar350tvcExplicitFloor(fixture))bottom=0;
  }else if(isBs096BgReference(fixture)){
    if(bs096BgExplicitFloor(fixture))bottom=0;
  }else if(isCheckoutCutawayReference(fixture)){
    if(checkoutCutawayExplicitFloor(fixture))bottom=0;
  }else if(isCheckoutSmalltopReference(fixture)){
    if(checkoutSmalltopExplicitFloor(fixture))bottom=0;
  }else if(isMgf18kReference(fixture)){
    if(mgf18kExplicitFloor(fixture))bottom=0;
  }else if(isAs25cReference(fixture)){
    if(as25cExplicitFloor(fixture))bottom=0;
  }else if(isStrictCheckoutProoferReference(fixture)){
    if(explicitCheckoutProoferFloor(fixture))bottom=0;
  }else if(isBwWidthVariantReference(fixture)){
    if(explicitBwWidthVariantFloor(fixture))bottom=0;
  }else if(isStrictRefrigerationReference(fixture)){
    if(explicitRefrigerationFloor(fixture))bottom=0;
  }else if(fixture.phase!=='demolish'&&(!isVisualOnlyElectricGriddle(fixture)||mode==='surface')&&(!isVisualOnlyLateralShowcase(fixture)||mode==='floor')&&(!isVisualOnlyNocriaX(fixture)||mode==='wall')&&(!isVisualOnlyWebSpeezaS(fixture)||mode==='floor')&&(!isVisualOnlyMshcRamp(fixture)||mode==='floor')&&(!isVisualOnlyXfxLight(fixture)||mode==='ceiling')&&(!isByfpVisibleReference(fixture)||mode==='ceiling')&&(!isVisualOnlyQt300(fixture)||mode==='surface')&&(!isVisualOnlyQt30h(fixture)||mode==='surface')&&(!isVisualOnlySsu1(fixture)||mode==='surface')&&(!isSsc05msdReference(fixture)||mode==='surface')&&(!isCimbaliM26Reference(fixture)||mode==='surface')&&(!isMod2Reference(fixture)||mode==='surface')&&(!isMih02cReference(fixture)||mode==='surface')&&(!isRftColdFreezerReference(fixture)||mode==='floor')&&(!isSarOpenGlassReference(fixture)||mode==='floor')&&(!isMgtxNominalReference(fixture)||mode==='floor')&&(!isBillyAnchoringReference(fixture)||mode==='floor')&&(!isMehxClosedReference(fixture)||mode==='floor')&&(!isBsm126rBgReference(fixture)||mode==='floor')&&(!isFrbc121ebClosedReference(fixture)||mode==='floor')&&(!isFosSingleReference(fixture)||mode==='floor')&&(!isZapA25706Reference(fixture)||mode==='floor')&&(!isKzDoubleReference(fixture)||mode==='floor')&&(!isAgvG390xReference(fixture)||mode==='floor')&&(!isKallaxUprightReference(fixture)||mode==='floor')&&(!isBasketStandReference(fixture)||mode==='floor')&&(!isCl513ClosedReference(fixture)||mode==='floor')&&(!isJcmc310ClosedReference(fixture)||mode==='floor')&&(!isWireWagonReference(fixture)||mode==='floor')&&(!isVedboWhiteReference(fixture)||mode==='floor')&&(!isTre3s120BgReference(fixture)||mode==='floor')&&(!isBw126BgReference(fixture)||mode==='floor')&&(!isFt90ClosedReference(fixture)||mode==='floor')&&(!isH80OpenDrawerReference(fixture)||mode==='floor')&&(!isOkamura6hSingleReference(fixture)||mode==='floor')&&(!isEpdClosedReference(fixture)||mode==='floor')&&(!isDaikinClosedReference(fixture)||mode==='wall')&&(!isBkw62kOpenReference(fixture)||mode==='wall')&&(!isGk2509s3Reference(fixture)||mode==='wall')&&(!isJtsb116lhReference(fixture)||mode==='wall')&&(!isYh650Reference(fixture)||mode==='wall')){
    if(mode==='floor'&&!fixture.supportFixtureId&&!fixture.hostWallId&&((!isSarOpenGlassReference(fixture)&&!isMgtxNominalReference(fixture)&&!isBillyAnchoringReference(fixture)&&!isMehxClosedReference(fixture)&&!isBsm126rBgReference(fixture)&&!isFrbc121ebClosedReference(fixture)&&!isFosSingleReference(fixture)&&!isZapA25706Reference(fixture)&&!isKzDoubleReference(fixture)&&!isAgvG390xReference(fixture)&&!isKallaxUprightReference(fixture)&&!isBasketStandReference(fixture)&&!isCl513ClosedReference(fixture)&&!isJcmc310ClosedReference(fixture)&&!isWireWagonReference(fixture)&&!isVedboWhiteReference(fixture)&&!isTre3s120BgReference(fixture)&&!isBw126BgReference(fixture)&&!isFt90ClosedReference(fixture)&&!isH80OpenDrawerReference(fixture)&&!isOkamura6hSingleReference(fixture)&&!isEpdClosedReference(fixture))||(fixture.placementMode==='floor'&&fixture.hostWallSide===undefined&&fixture.wallMountBaseElevation===undefined)))bottom=0;
    else if(mode==='surface'&&!fixture.hostWallId&&(!isVisualOnlyQt300(fixture)||hasGroundedQt300Reference(fixture,fixtures))&&(!isVisualOnlyQt30h(fixture)||hasGroundedQt30hReference(fixture,fixtures))&&(!isVisualOnlySsu1(fixture)||hasGroundedSsu1Reference(fixture,fixtures))&&(!isSsc05msdReference(fixture)||hasGroundedSsc05msdReference(fixture,fixtures))&&(!isCimbaliM26Reference(fixture)||hasGroundedCimbaliM26Reference(fixture,fixtures))&&(!isMod2Reference(fixture)||hasGroundedMod2Reference(fixture,fixtures))&&(!isMih02cReference(fixture)||hasGroundedMih02cReference(fixture,fixtures))){
      const measured=measureSurfaceFixtureSupport(fixture,fixtures);
      if(measured?.status==='grounded'&&measured.margins&&measured.margins.minimum>=-1e-9)bottom=measured.bottomElevation;
    }else if(mode==='wall'&&storeyHeight!==undefined&&hasValidWallFixtureHost(fixture,walls,storeyHeight,ceilings,openings))bottom=fixturePlacementBaseElevation(fixture,fixtures,storeyHeight,ceilings);
    else if(mode==='ceiling'&&storeyHeight!==undefined){
      const top=directCeilingReferenceHostElevation(fixture,storeyHeight,ceilings);if(top!==null)bottom=top-height;
    }
  }
  if(bottom!==null&&Number.isFinite(bottom)&&Number.isFinite(bottom+height)&&bottom>=0){
    const top=bottom+height;
    fl={bottom,top,reference:mode,withinStorey:storeyHeight!==undefined&&Number.isFinite(storeyHeight)?top<=storeyHeight+1e-9:null};
  }
  return {xMin,xMax,yMin,yMax,centerX:fixture.x+fixture.width/2,centerY:fixture.y+fixture.depth/2,spanX:xMax-xMin,spanY:yMax-yMin,height,fl};
}
