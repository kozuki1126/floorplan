import type {Fixture} from '../types';
import {billyNominal,isBillyKnownFamily} from './fixturePlacement';
/** Manufacturer requires secure wall anchoring. No actual anchoring inferred
 * from model, wall adjacency or registered floor placement (including legacy). */
export const BILLY_ANCHOR_WARNING='BILLY: 壁固定必須・未確認';
export function billyDrawingReference(f:Fixture){
 if(!isBillyKnownFamily(f))return null;
 return {valid:billyNominal(f),anchoringRequired:true as const,anchoringStatus:'unverified' as const};
}
