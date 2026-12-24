import type { Ceiling, Fixture } from '../types';
import { directCeilingReferenceHostElevation, fixturePlacementMode, isDirectCeilingReference, isVisualOnlyXfxLight,isByfpVisibleReference } from './fixturePlacement';

/** Shared drawing-only direct-ceiling host review. Geometry/reference FL only;
 * no physical fastening, light operation, installation or safety assertion. */
export function fixtureCeilingDrawingReference(fixture:Fixture,storeyHeight:number,ceilings:Ceiling[]){
  const light=isVisualOnlyXfxLight(fixture),byfp=isByfpVisibleReference(fixture);
  if(!light&&!byfp&&(fixturePlacementMode(fixture)!=='ceiling'||!isDirectCeilingReference(fixture)))return null;
  const elevation=directCeilingReferenceHostElevation(fixture,storeyHeight,ceilings);
  return {light,byfp,valid:elevation!==null,baseMm:elevation===null?null:byfp?Number(((elevation-.008)*1000).toFixed(6)):Math.round((elevation-(light ? .05 : .04))*1000),topMm:byfp&&elevation!==null?Number((elevation*1000).toFixed(6)):null};
}
