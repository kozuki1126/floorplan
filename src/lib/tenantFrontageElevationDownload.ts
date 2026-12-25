import type {Level} from '../types';
import {sanitizeTenantContextV1} from './tenantContextV1';
import {buildTenantFrontageElevationSvg,type TenantFrontageElevationResult} from './tenantFrontageElevationSvg';

export const TENANT_CONCEPT_SVG_LABEL='概念・施工承認未確認';
export type TenantElevationDownloadInput={context:unknown;levels:readonly Pick<Level,'id'|'height'|'elevation'>[];activeLevelId:string;selectedEdgeId:string|null;layouts:unknown};
type Hold=Extract<TenantFrontageElevationResult,{ok:false}>|{ok:false;issue:'active-level-hold';reason?:string};
type Ready=Extract<TenantFrontageElevationResult,{ok:true}>&{filename:string};
export type TenantElevationDownloadResult=Hold|Ready;
const safeName=(id:string)=>encodeURIComponent(id).replace(/%/g,'_').slice(0,56);

/** Current explicit plan selection only; no primary fallback, unsaved draft,
 * unrelated active room, layout inference, file-system action or normal export. */
export function prepareTenantElevationDownload(input:TenantElevationDownloadInput):TenantElevationDownloadResult{
 if(!input.selectedEdgeId)return {ok:false,issue:'invalid-selection'};
 const c=sanitizeTenantContextV1(input.context);
 if(!c)return {ok:false,issue:'invalid-context'};
 if(!input.activeLevelId||c.levelId!==input.activeLevelId||input.levels.filter(l=>l.id===input.activeLevelId).length!==1)return {ok:false,issue:'active-level-hold'};
 const r=buildTenantFrontageElevationSvg(c,input.levels,input.layouts,input.selectedEdgeId);
 if(!r.ok)return r;
 return {...r,filename:`tenant-frontage_${safeName(input.activeLevelId)}_${safeName(r.edgeId)}_A3_1-${r.scale}_${TENANT_CONCEPT_SVG_LABEL}.svg`};
}

/** Recheck from the live committed document on the actual user click. The
 * injected save callback must be the ordinary existing downloadBlob API.
 * It is never invoked for HOLD; no asynchronous race or draft fallback. */
export function downloadTenantElevationSvg(input:TenantElevationDownloadInput,save:(blob:Blob,filename:string)=>void):TenantElevationDownloadResult{
 const r=prepareTenantElevationDownload(input);
 if(r.ok)save(new Blob([r.svg],{type:'image/svg+xml;charset=utf-8'}),r.filename);
 return r;
}
