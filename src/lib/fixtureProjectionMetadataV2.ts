import {fixtureCsvProjectedMm} from './fixtureCsvPrecisionReference';
import type {Rect} from './geometry';

/** Explicit metadata representation of the native analytic XY AABB only.
 * Not DXF serialized geometry accuracy, manufacturer tolerances or installed clearance. */
export type FixtureProjectionMetadataProfile='source-aabb-decimal-v2';
/** Precision metadata is explicitly an SVG/DXF record profile, never a
 * raster/PDF/package option. Undefined retains all historical behavior. */
export function assertSvgDxfPrecisionOnly(options:unknown):void{
 if(options!==null&&(typeof options==='object'||typeof options==='function')&&'fixtureProjectionMetadata' in options&&
    (options as {fixtureProjectionMetadata?:unknown}).fixtureProjectionMetadata!==undefined)
  throw new RangeError('精密座標メタデータV2はSVG/DXF専用です（PDF/PNG/ZIP出力保留）');
}

export function sourceAabbMetadataEnabled(value:unknown):boolean{
 if(value===undefined)return false;
 if(value==='source-aabb-decimal-v2')return true;
 throw new RangeError('未対応の什器座標メタデータ形式です');
}
export const SOURCE_AABB_METADATA_V2_KEYS=Object.freeze([
 'SOURCE_AABB_PROFILE','SOURCE_AABB_UNIT','SOURCE_AABB_AXES','SOURCE_AABB_SCOPE','SOURCE_AABB_MAX_DECIMALS',
 'SOURCE_AABB_X_MIN_MM','SOURCE_AABB_Y_MIN_MM','SOURCE_AABB_X_WIDTH_MM','SOURCE_AABB_Y_WIDTH_MM',
 'SOURCE_AABB_DXF_LINE_DECIMALS_M',
] as const);
export function sourceAabbMetadataV2(bounds:Readonly<Rect>):Record<string,string>{
 if(![bounds.x,bounds.y,bounds.width,bounds.depth].every(Number.isFinite)||bounds.width<0||bounds.depth<0)
  throw new RangeError('正本投影範囲が不正のため精密座標メタデータを出力できません');
 return {
  SOURCE_AABB_PROFILE:'SOURCE-AABB-MM-DECIMAL-V2',SOURCE_AABB_UNIT:'MM',SOURCE_AABB_AXES:'X_RIGHT_Y_DOWN',
  SOURCE_AABB_SCOPE:'NATIVE_ANALYTIC_FIXTURE_PLAN_AABB',SOURCE_AABB_MAX_DECIMALS:'3',
  SOURCE_AABB_X_MIN_MM:fixtureCsvProjectedMm(bounds.x*1000,'正本投影Xmin'),
  SOURCE_AABB_Y_MIN_MM:fixtureCsvProjectedMm(bounds.y*1000,'正本投影Ymin'),
  SOURCE_AABB_X_WIDTH_MM:fixtureCsvProjectedMm(bounds.width*1000,'正本投影X幅'),
  SOURCE_AABB_Y_WIDTH_MM:fixtureCsvProjectedMm(bounds.depth*1000,'正本投影Y幅'),
 };
}
/** Exactly the established DXF XDATA cap; ordinary omissions stay unchanged.
 * New required explicit metadata may never be silently omitted. */
export function sourceAabbXdataFieldFits(field:string,encodedLength:number,budget:number):boolean{
 const fits=encodedLength<=1024&&budget+encodedLength<=6000;
 if(!fits&&(SOURCE_AABB_METADATA_V2_KEYS as readonly string[]).includes(field))throw new RangeError('精密座標XDATAの容量不足：'+field+'（出力保留）');
 return fits;
}
export function sourceAabbDxfMetadataV2(bounds:Readonly<Rect>,lineDecimalsM:number):Record<string,string>{
 if(![3,4,6].includes(lineDecimalsM))throw new RangeError('DXF行座標の桁数が未確認です');
 return {...sourceAabbMetadataV2(bounds),SOURCE_AABB_DXF_LINE_DECIMALS_M:String(lineDecimalsM)};
}
