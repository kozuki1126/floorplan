import type {Fixture} from '../types';
import {isMgtxNominalReference,mgtxNominal} from './fixturePlacement';
export const MGTX_DIMENSION_SCOPE='nominal-body-with-fixed-backguard-front-projection-unverified';
/** Static nominal display, not full actual occupied envelope, no upper support. */
export function mgtxDrawingReference(f:Fixture){
 if(!isMgtxNominalReference(f))return null;
 return {valid:mgtxNominal(f),scope:MGTX_DIMENSION_SCOPE};
}
