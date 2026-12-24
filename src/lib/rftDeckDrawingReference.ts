import type {Fixture} from '../types';
import { fixtureSupportPlane,isRftColdFreezerReference } from './fixturePlacement';
/** RFT registered occupied envelope and verified geometric support deck are
 * distinct. No structural/load or installation claim. Old RT/MNCJ unchanged. */
export function rftDeckDrawingReference(f:Fixture){
  if(!isRftColdFreezerReference(f))return null;
  const plane=fixtureSupportPlane(f);
  return plane?{valid:true as const,widthMm:Math.round(plane.width*1000),depthMm:Math.round(plane.depth*1000),topMm:Math.round(plane.height*1000),rearOffsetMm:13,excludedHandleMm:26}:{valid:false as const};
}
