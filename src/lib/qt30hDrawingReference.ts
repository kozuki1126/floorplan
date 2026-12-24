import type {Fixture} from '../types';
import {isVisualOnlyQt30h,qt30hNominal} from './fixturePlacement';
/** Published fixed 18° display pose, not dynamic range/installed clearance or function. */
export function qt30hDrawingReference(f:Fixture){
 if(!isVisualOnlyQt30h(f))return null;
 return {valid:qt30hNominal(f)};
}
