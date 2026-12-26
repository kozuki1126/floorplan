import {describe,it,expect,vi} from 'vitest';
import {readFileSync} from 'node:fs';
import {createFixtureFromPreset,findAssetPreset} from '../data/fixtureAssets';
import {createDefaultProject} from '../data/templates';
import type {Fixture} from '../types';
import {makeDocument} from './storage';
import {MGF18K_DRAWING} from './mgf18kDrawingReference';
import {prepareEquipmentTitleNativeAction,performEquipmentTitleNativeAction,type EquipmentTitleInput} from './equipmentTitleNativePdfAction';
import {verifyEquipmentTitleFontPack} from './equipmentTitleFontPack';
import {loadHostedEquipmentTitleFontPack,loadSelectedEquipmentTitleFontPack} from './equipmentTitleFontLoader';
import {EQUIPMENT_TITLE_FONT_PACK_PATH} from './equipmentTitleFontCoverage';
import {EQUIPMENT_TITLE_FONT_PACK_BYTES} from './equipmentTitleFontIntegrity';
import {EQUIPMENT_TITLE_NATIVE_PROFILE} from './equipmentTitleNativeSplit';
import type {EquipmentTitleNativeResult} from './equipmentTitleNativePdf';
const mgf=()=>({...createFixtureFromPreset(findAssetPreset(MGF18K_DRAWING.id)!,3,2),id:'mgf18k',rotation:37.125,phase:'new'} as Fixture);
const bs=():Fixture=>({id:'sink-1',name:'BS2-126N',kind:'custom',levelId:'level_ground',x:1,y:1,width:1.2,depth:.6,height:.8,rotation:30,color:'#ddd',locked:false,manufacturer:'マルゼン',model:'BS2-126N',assetPresetId:'maruzen-bs2-126n',shapeKey:'sink-double-no-backguard',placementMode:'floor'});
const input=(f=mgf()):EquipmentTitleInput=>({document:makeDocument(createDefaultProject('restaurant'),[],[f],[]),activeLevelId:f.levelId,selection:{levelId:f.levelId,fixtureId:f.id},filenameStem:'QA_equipment_'+f.id});
const ready=(i:EquipmentTitleInput)=>{const p=prepareEquipmentTitleNativeAction(i);if(!p.ok)throw Error(p.issue+':'+p.reason);return p;};
const raw=()=>Uint8Array.from(readFileSync('public/'+EQUIPMENT_TITLE_FONT_PACK_PATH)).buffer;
const pack=()=>verifyEquipmentTitleFontPack(raw());
const fakePdf=(p:ReturnType<typeof ready>):EquipmentTitleNativeResult=>({ok:true,profile:EQUIPMENT_TITLE_NATIVE_PROFILE,sourceFileId:p.sourceFileId,fileId:'DIFFERENT-PREVIEW-ID',scale:p.scale,addedNativeLabels:8,referenceShapes:46,buffer:new TextEncoder().encode('%PDF-test-mock').buffer});
describe('strict selected pilot title-text PDF opt-in',()=>{
 it('both actual-tested exact products only, explicit registered selection and source lineage',()=>{
  for(const f of [mgf(),bs()]){const i=input(f),before=JSON.stringify(i.document),p=ready(i);expect(p).toMatchObject({ok:true,fixtureId:f.id,levelId:f.levelId,filename:`QA_equipment_${f.id}_a3_searchable_title_preview.pdf`});expect(JSON.stringify(i.document)).toBe(before);}
 });
 it('missing/duplicate/off-level selection, other model, changed dimensions or source metadata hold, never first fallback',()=>{
  const i=input(),f=i.document.fixtures[0]!;const cases=[{...i,activeLevelId:'unknown'},{...i,selection:{levelId:f.levelId,fixtureId:''}},{...i,document:{...i.document,fixtures:[f,f]}},{...i,document:{...i.document,levels:[...i.document.levels,i.document.levels[0]!]}},input({...f,assetPresetId:'other'}),input({...f,manufacturer:'Other'}),input({...f,height:1.015001}),input({...f,placementMode:'surface'}),{...i,filenameStem:'../bad'}];
  for(const x of cases)expect(prepareEquipmentTitleNativeAction(x).ok).toBe(false);
 });
 it('actual bounded source glyph preflight, unknown fixture id remains HOLD and no replacement',()=>{const x=input({...mgf(),id:'mgf-𠮷🧪'});expect(prepareEquipmentTitleNativeAction(x)).toMatchObject({ok:false,issue:'font-glyph-hold',missing:['𠮷','🧪']});});
 it('one explicit verified save, fresh source unchanged; mock engine contract only, not actual PDF',async()=>{
  const i=input(),p=ready(i),before=JSON.stringify(i.document),loadFonts=vi.fn(pack),engine=vi.fn(async()=>fakePdf(p)),loadEngine=vi.fn(async()=>engine),save=vi.fn();
  expect(await performEquipmentTitleNativeAction({expected:p,getLive:()=>i,loadFonts,loadEngine,save})).toEqual({ok:true,filename:p.filename});expect(loadFonts).toHaveBeenCalledTimes(1);expect(engine).toHaveBeenCalledExactlyOnceWith(i.document,i.selection.fixtureId,expect.anything());expect(save).toHaveBeenCalledTimes(1);expect(JSON.stringify(i.document)).toBe(before);
 });
 it('stale after parent paint, font, import or writer awaits cannot save; exact revision/filename check',async()=>{
  const i=input(),p=ready(i),different={...i,document:{...i.document,updatedAt:'2000-01-01T00:00:00.000Z'}},save=vi.fn();let live:EquipmentTitleInput|null=i;
  const normalEngine=vi.fn(async()=>fakePdf(p)),normalLoad=vi.fn(async()=>normalEngine),normalPack=vi.fn(pack);
  live=different;expect(await performEquipmentTitleNativeAction({expected:p,getLive:()=>live,loadFonts:normalPack,loadEngine:normalLoad,save})).toMatchObject({ok:false,issue:'selection-changed',reason:'before-font'});expect(normalPack).not.toHaveBeenCalled();
  live=i;expect(await performEquipmentTitleNativeAction({expected:p,getLive:()=>live,loadFonts:async()=>{live=different;return pack();},loadEngine:normalLoad,save})).toMatchObject({ok:false,issue:'selection-changed',reason:'after-font'});expect(normalLoad).not.toHaveBeenCalled();
  live=i;expect(await performEquipmentTitleNativeAction({expected:p,getLive:()=>live,loadFonts:pack,loadEngine:async()=>{live=null;return normalEngine;},save})).toMatchObject({ok:false,issue:'selection-changed',reason:'after-engine'});expect(normalEngine).not.toHaveBeenCalled();
  live=i;expect(await performEquipmentTitleNativeAction({expected:p,getLive:()=>live,loadFonts:pack,loadEngine:async()=>async()=>{live={...i,filenameStem:'new-stem'};return fakePdf(p);},save})).toMatchObject({ok:false,issue:'selection-changed',reason:'after-generation'});expect(save).not.toHaveBeenCalled();
 });
 it('failed/unverified pack, invalid writer output/profile/source do not fallback or save',async()=>{
  const i=input(),p=ready(i),loadEngine=vi.fn(),save=vi.fn();
  expect(await performEquipmentTitleNativeAction({expected:p,getLive:()=>i,loadFonts:async()=>({ok:false,reason:'pack-digest'}),loadEngine,save})).toMatchObject({ok:false,issue:'font-hold'});expect(loadEngine).not.toHaveBeenCalled();
  expect(await performEquipmentTitleNativeAction({expected:p,getLive:()=>i,loadFonts:async()=>({ok:true,fonts:{} as never}),loadEngine,save})).toMatchObject({ok:false,issue:'font-hold'});expect(loadEngine).not.toHaveBeenCalled();
  const valid=fakePdf(p);if(!valid.ok)throw Error();for(const bad of [{...valid,sourceFileId:'wrong'},{...valid,fileId:p.sourceFileId},{...valid,buffer:new ArrayBuffer(100)}])expect(await performEquipmentTitleNativeAction({expected:p,getLive:()=>i,loadFonts:pack,loadEngine:async()=>async()=>bad,save})).toMatchObject({ok:false,issue:'pdf-hold'});expect(save).not.toHaveBeenCalled();
 });
});
describe('bounded companion loader independent from tenant pack',()=>{
 it('exact selected file; wrong size avoids any read, same-size tampered rejects',async()=>{const read=vi.fn(async()=>raw());expect(await loadSelectedEquipmentTitleFontPack({size:1,arrayBuffer:read})).toMatchObject({ok:false,reason:'pack-size'});expect(read).not.toHaveBeenCalled();expect((await loadSelectedEquipmentTitleFontPack({size:EQUIPMENT_TITLE_FONT_PACK_BYTES,arrayBuffer:read})).ok).toBe(true);const bad=raw();new Uint8Array(bad)[12]^=1;expect(await loadSelectedEquipmentTitleFontPack({size:EQUIPMENT_TITLE_FONT_PACK_BYTES,arrayBuffer:async()=>bad})).toMatchObject({ok:false,reason:'pack-digest'});});
 it('explicit same-origin hosted, forbidden protocols/foreign base before fetch, bounded and tamper failure',async()=>{const fetcher=vi.fn(async()=>new Response(raw()));expect(await loadHostedEquipmentTitleFontPack('file:///index.html','file:///index.html',undefined,fetcher)).toMatchObject({ok:false,reason:'pack-origin'});expect(await loadHostedEquipmentTitleFontPack('https://example.invalid/','https://other.invalid/',undefined,fetcher)).toMatchObject({ok:false,reason:'pack-origin'});expect(fetcher).not.toHaveBeenCalled();expect((await loadHostedEquipmentTitleFontPack('https://example.invalid/app/index.html','https://example.invalid/app/index.html',undefined,fetcher)).ok).toBe(true);expect(fetcher).toHaveBeenCalledExactlyOnceWith('https://example.invalid/app/'+EQUIPMENT_TITLE_FONT_PACK_PATH,{credentials:'same-origin',cache:'no-cache',redirect:'error',signal:undefined});expect(await loadHostedEquipmentTitleFontPack('https://example.invalid/','https://example.invalid/',undefined,vi.fn(async()=>new Response(new Uint8Array(EQUIPMENT_TITLE_FONT_PACK_BYTES+1))))).toMatchObject({ok:false,reason:'pack-size'});});
});
