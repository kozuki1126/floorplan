import type {Fixture} from '../types';
import {isSarOpenGlassReference,sarOpenGlassNominal} from './fixturePlacement';
/** Authored static open top is not a supporting surface. No load, safety,
 * refrigeration or installation certification. Legacy preset untouched. */
export function sarOpenGlassDrawingReference(f:Fixture){
 if(!isSarOpenGlassReference(f))return null;
 return sarOpenGlassNominal(f)?{valid:true as const,innerWidthMm:1090,innerDepthMm:697,trayFloorFromBaseReferenceMm:484}:{valid:false as const};
}
