import type { Ceiling, Fixture, Opening, Wall } from '../types';
import { fixturePlacementMode, fixturePlacementBaseElevation, hasValidWallFixtureHost } from './fixturePlacement';

/** Drawing information is geometric/reference data, not installation certification. */
export function fixtureDrawingMount(f:Fixture,fixtures:Fixture[],walls:Wall[],ceilings:Ceiling[],storeyHeight:number,openings:Opening[]=[]){
  const mode=fixturePlacementMode(f);
  const host=mode==='wall'?walls.find(w=>w.id===f.hostWallId&&w.levelId===f.levelId):undefined;
  const validWallHost=mode==='wall'&&Boolean(host)&&Number.isFinite(storeyHeight)&&storeyHeight>0&&hasValidWallFixtureHost(f,walls,storeyHeight,ceilings,openings);
  const base=validWallHost&&f.height!==undefined&&Number.isFinite(f.height)&&f.height>0?fixturePlacementBaseElevation(f,fixtures,storeyHeight,ceilings):null;
  const referenceBaseMm=base!==null&&Number.isFinite(base)?Math.round(base*1000):null;
  const wallText=mode!=='wall'?'':validWallHost?`壁付: ${host!.name||host!.id} [${host!.id}]${referenceBaseMm===null?' / FL下端要確認':` / FL+${referenceBaseMm}mm（参考下端）`}`:`壁付: 要確認${f.hostWallId?` [${f.hostWallId}]`:''}`;
  return {mode,hostId:mode==='wall'?(f.hostWallId??''):'',hostName:host?.name??'',hostSide:mode==='wall'?(f.hostWallSide??null):null,validWallHost,referenceBaseMm,wallText};
}
