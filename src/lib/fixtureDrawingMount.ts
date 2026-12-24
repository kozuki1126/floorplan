import type { Ceiling, Fixture, Opening, Wall } from '../types';
import { fixturePlacementMode, fixturePlacementBaseElevation, isVisualOnlySsu1,isSsc05msdReference,hasGroundedSsc05msdReference,isCimbaliM26Reference,hasGroundedCimbaliM26Reference,isBkw62kOpenReference,isGk2509s3Reference,isJtsb116lhReference,isYh650Reference,isMod2Reference,hasGroundedMod2Reference,isMih02cReference,hasGroundedMih02cReference, hasValidWallFixtureHost, measureSurfaceFixtureSupport } from './fixturePlacement';

/** Drawing information is geometric/reference data, not installation certification. */
export function fixtureDrawingMount(f:Fixture,fixtures:Fixture[],walls:Wall[],ceilings:Ceiling[],storeyHeight:number,openings:Opening[]=[]){
  const mode=fixturePlacementMode(f);
  const host=mode==='wall'?walls.find(w=>w.id===f.hostWallId&&w.levelId===f.levelId):undefined;
  const validWallHost=mode==='wall'&&Boolean(host)&&Number.isFinite(storeyHeight)&&storeyHeight>0&&hasValidWallFixtureHost(f,walls,storeyHeight,ceilings,openings);
  const surface=mode==='surface'?measureSurfaceFixtureSupport(f,fixtures):null;
  const sscInvalid=(isSsc05msdReference(f)&&!hasGroundedSsc05msdReference(f,fixtures))||(isCimbaliM26Reference(f)&&!hasGroundedCimbaliM26Reference(f,fixtures))||((isMod2Reference(f)&&!hasGroundedMod2Reference(f,fixtures))||(isMih02cReference(f)&&!hasGroundedMih02cReference(f,fixtures)));
  const surfaceStatus=mode==='surface'?(sscInvalid?'invalid':surface?.status??'invalid'):null;
  const support=mode==='surface'?fixtures.find(s=>s.id===f.supportFixtureId&&s.levelId===f.levelId):undefined;
  const wallBase=validWallHost&&(!(isBkw62kOpenReference(f)||isGk2509s3Reference(f)||isJtsb116lhReference(f)||isYh650Reference(f))||(Number.isFinite(f.wallMountBaseElevation)&&(f.wallMountBaseElevation??-1)>=0))&&f.height!==undefined&&Number.isFinite(f.height)&&f.height>0?fixturePlacementBaseElevation(f,fixtures,storeyHeight,ceilings):null;
  const base=mode==='surface'&&surfaceStatus==='grounded'?surface?.bottomElevation??null:wallBase;
  const referenceBaseMm=base!==null&&Number.isFinite(base)?(isVisualOnlySsu1(f)||isSsc05msdReference(f)||isCimbaliM26Reference(f)||isBkw62kOpenReference(f)||isGk2509s3Reference(f)||isJtsb116lhReference(f)||isYh650Reference(f)||isMod2Reference(f)||isMih02cReference(f)?Number((base*1000).toFixed(6)):Math.round(base*1000)):null;
  const wallText=mode!=='wall'?'':validWallHost?`壁付: ${host!.name||host!.id} [${host!.id}]${referenceBaseMm===null?' / FL下端要確認':` / FL+${referenceBaseMm}mm（参考下端）`}`:`壁付: 要確認${f.hostWallId?` [${f.hostWallId}]`:''}`;
  const surfaceText=mode!=='surface'?'':surfaceStatus==='grounded'&&referenceBaseMm!==null
    ?`載置: ${support?.name||f.supportFixtureId} [${f.supportFixtureId}] / FL+${referenceBaseMm}mm（参考下端）`
    :`載置: 要確認 [${f.supportFixtureId??'未設定'}] / FL下端要確認`;
  return {mode,surfaceStatus,surfaceText,supportId:mode==='surface'?(f.supportFixtureId??''):'',hostId:mode==='wall'?(f.hostWallId??''):'',hostName:host?.name??'',hostSide:mode==='wall'?(f.hostWallSide??null):null,validWallHost,referenceBaseMm,wallText};
}
