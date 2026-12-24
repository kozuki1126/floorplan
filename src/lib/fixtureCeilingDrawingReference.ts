import type { Ceiling, Fixture } from '../types';
import { directCeilingReferenceHostElevation, fixturePlacementMode, isDirectCeilingReference, isVisualOnlyXfxLight } from './fixturePlacement';

/** Shared drawing-only direct-ceiling host review. Geometry/reference FL only;
 * no physical fastening, light operation, installation or safety assertion. */
export function fixtureCeilingDrawingReference(fixture:Fixture,storeyHeight:number,ceilings:Ceiling[]){
  const light=isVisualOnlyXfxLight(fixture);
  if(!light&&(fixturePlacementMode(fixture)!=='ceiling'||!isDirectCeilingReference(fixture)))return null;
  const elevation=directCeilingReferenceHostElevation(fixture,storeyHeight,ceilings);
  return {light,valid:elevation!==null,baseMm:elevation===null?null:Math.round((elevation-(light ? .05 : .04))*1000)};
}
