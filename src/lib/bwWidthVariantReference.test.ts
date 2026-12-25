import {describe,it,expect} from 'vitest';
import type {Ceiling,Fixture,Wall} from '../types';
import {createFixtureFromPreset,findAssetPreset,resolveAssetRenderProfile} from '../data/fixtureAssets';
import {createFixture} from '../data/fixtures';
import {createDefaultProject} from '../data/templates';
import {makeDocument,parseDocument} from './storage';
import {fixtureSpecificationAudit} from './fixtureSpecificationAudit';
import {
 BW096_BG_PRESET_ID,BW156_BG_PRESET_ID,BW_WIDTH_VARIANT_SHAPE,
 isBwWidthVariantReference,bwWidthVariantNominal,isBw126BgReference,bw126BgNominal,
 fixtureSupportPlane,isValidFixtureSupport,findSupportFixture,placeFixtureOnSupport,applyFixturePatch,
 measureFixtureAuthoredEnvelope,measureSurfaceFixtureSupport,hasGroundedGeometricSupport,
 planWallFixturePlacement,hasValidWallFixtureHost,ceilingPanelHostElevation,
 directCeilingReferenceHostElevation,fixturePlacementBaseElevation
} from './fixturePlacement';

const cases=[
 {id:BW096_BG_PRESET_ID,model:'BW-096',w:.9,drawing:'08242',pitch:834,otherId:BW156_BG_PRESET_ID,otherModel:'BW-156',otherWidth:1.5},
 {id:BW156_BG_PRESET_ID,model:'BW-156',w:1.5,drawing:'08245',pitch:1434,otherId:BW096_BG_PRESET_ID,otherModel:'BW-096',otherWidth:.9},
] as const;
type C=typeof cases[number];
function fixture(c:C):Fixture {
 return {...createFixtureFromPreset(findAssetPreset(c.id)!,2,2),id:c.id,x:1.1235,y:1.5432,rotation:37.125,phase:'new'};
}
const wall:Wall={id:'wall',name:'wall',levelId:'level_ground',start:{x:0,y:1},end:{x:10,y:1},thickness:.1,height:3.2,baseOffset:0,phase:'existing',locked:false};
const ceiling:Ceiling={id:'ceiling',name:'ceiling',levelId:'level_ground',x:-10,y:-10,width:20,depth:20,elevation:3.2,thickness:.15,locked:false};
describe('Independent BW-096/BW-156 backguard width presets',()=>{
 it.each(cases)('authored occupancy and source per exact width, not scaled BW126: $id',c=>{
  const f=fixture(c),p=findAssetPreset(c.id)!;
  expect(resolveAssetRenderProfile(c.id)).toEqual({shapeKey:BW_WIDTH_VARIANT_SHAPE,placementMode:'floor'});
  expect(f).toMatchObject({assetPresetId:c.id,model:c.model,manufacturer:'マルゼン',kind:'counter',shapeKey:BW_WIDTH_VARIANT_SHAPE,width:c.w,depth:.6,height:.95,placementMode:'floor'});
  expect(p.sourceUrl).toContain(c.model+'.pdf');expect(p.sourceNote).toContain(c.drawing);
  expect(p.sourceNote).toContain('脚φ38ピッチ'+c.pitch+'×495');
  expect(p.sourceNote).toContain('公称天面D540');expect(p.sourceNote).toContain('独立モデル平坦面D530');
  expect(p.sourceNote).toContain('載置支持・耐荷重');
  expect(isBwWidthVariantReference(f)).toBe(true);expect(bwWidthVariantNominal(f)).toBe(true);
  expect(isBw126BgReference(f)).toBe(false);expect(bw126BgNominal(f)).toBe(false);
  expect(fixtureSupportPlane(f)).toBeNull();
  const q=measureFixtureAuthoredEnvelope(f,[f],3.2)!;
  expect(q.fl).toMatchObject({bottom:0,top:.95,reference:'floor'});
  const t=f.rotation*Math.PI/180;
  expect(q.spanX).toBeCloseTo(c.w*Math.abs(Math.cos(t))+.6*Math.abs(Math.sin(t)),10);
  expect(q.spanY).toBeCloseTo(c.w*Math.abs(Math.sin(t))+.6*Math.abs(Math.cos(t)),10);
  expect(bwWidthVariantNominal({...f,phase:'existing',rotation:-370})).toBe(true);
 });
 it.each(cases)('strict ID+width+model, shape, finite values and no adjustments: $id',c=>{
  const f=fixture(c);
  const invalid:Partial<Fixture>[]=[
   {assetPresetId:c.otherId},{model:c.otherModel},{width:c.otherWidth},{width:1.2,model:'BW-126'},
   {assetPresetId:'maruzen-bw126-bg950',model:'BW-126',width:1.2},
   {shapeKey:'worktable-backguard-shelf-open'},{shapeKey:'worktable-open'},{shapeKey:undefined},
   {assetPresetId:undefined},{kind:'sink'},{manufacturer:'other'},{model:'BW-106'},{levelId:''},
   {width:c.w+.0001},{depth:.6001},{height:.8},{height:.9501},{height:undefined},
   {x:NaN},{y:Infinity},{rotation:NaN},
   {adjustment:{kind:'custom-dimension',referencePresetId:c.id,reason:'同寸法の独立調整'}}
  ];
  for(const p of invalid){
   const g={...f,...p};
   expect(isBwWidthVariantReference(g),JSON.stringify(p)).toBe(true);
   expect(bwWidthVariantNominal(g),JSON.stringify(p)).toBe(false);
   expect(bw126BgNominal(g),JSON.stringify(p)).toBe(false);
   expect(fixtureSupportPlane(g),JSON.stringify(p)).toBeNull();
  }
  const edited={...f,height:.9505};expect(measureFixtureAuthoredEnvelope(edited,[edited],3.2)?.fl?.top).toBeCloseTo(.9505,10);
  const resized:Fixture={...f,width:c.otherWidth,adjustment:{kind:'custom-dimension',referencePresetId:c.id,reason:'別幅へ変更'}};
  expect(bwWidthVariantNominal(resized)).toBe(false);
  const audit=fixtureSpecificationAudit(resized);
  expect(audit).toMatchObject({referencePresetId:c.id,dimensionStatus:'changed',identityStatus:'match',adjustmentStatus:'authored-adjustment'});
  expect(audit.dimensions.find(d=>d.axis==='width')).toMatchObject({registeredMm:c.w*1000,authoredMm:c.otherWidth*1000,deltaMm:(c.otherWidth-c.w)*1000});
 });
 it.each(cases)('explicit floor only; no unsupported vertical mounting or false FL: $id',c=>{
  const f=fixture(c);
  const invalid:Partial<Fixture>[]=[
   {placementMode:'surface'},{placementMode:'wall'},{placementMode:'ceiling'},{placementMode:undefined},
   {phase:'demolish'},{supportFixtureId:'desk'},{supportFixtureId:''},
   {hostWallId:'wall'},{hostWallId:''},{hostWallSide:1},{wallMountBaseElevation:0}
  ];
  for(const p of invalid){
   const g={...f,...p};expect(bwWidthVariantNominal(g),JSON.stringify(p)).toBe(false);
   expect(measureFixtureAuthoredEnvelope(g,[g],3.2,[ceiling],[wall])?.fl,JSON.stringify(p)).toBeNull();
   expect(fixturePlacementBaseElevation(g,[g],3.2,[ceiling]),JSON.stringify(p)).toBe(0);
  }
  const wallSpoof:Fixture={...f,placementMode:'wall',hostWallId:wall.id,hostWallSide:1,wallMountBaseElevation:.8};
  expect(planWallFixturePlacement(wallSpoof,wall,3.2)).toBeUndefined();
  expect(hasValidWallFixtureHost(wallSpoof,[wall],3.2)).toBe(false);
  const ceilSpoof:Fixture={...f,shapeKey:'aircon-cassette-panel',kind:'aircon',placementMode:'ceiling',width:.95,depth:.95,height:.04};
  expect(ceilingPanelHostElevation(ceilSpoof,3.2,[ceiling])).toBeNull();
  expect(directCeilingReferenceHostElevation(ceilSpoof,3.2,[ceiling])).toBeNull();
 });
 it.each(cases)('no child or upper support even counter spoof/old worktable profile: $id',c=>{
  const f=fixture(c);
  const desk:Fixture={...createFixture('counter',2,2),id:'desk',x:0,y:0,width:5,depth:5,height:.8,placementMode:'floor'};
  const child:Fixture={...createFixture('register',2,2),id:'child',x:f.x+.1,y:f.y+.1,width:.1,depth:.1,height:.1,placementMode:'surface'};
  const idSpoof:Fixture={...f,shapeKey:'worktable-open'};
  const shapeSpoof:Fixture={...f,assetPresetId:'maruzen-bw126'};
  for(const support of [f,idSpoof,shapeSpoof]){
   expect(fixtureSupportPlane(support)).toBeNull();
   expect(isValidFixtureSupport([support,child],child,support)).toBe(false);
   expect(placeFixtureOnSupport(child,support)).toEqual({supportFixtureId:undefined});
  }
  const attached:Fixture={...f,placementMode:'surface',supportFixtureId:desk.id};
  expect(isValidFixtureSupport([desk,attached],attached,desk)).toBe(false);
  expect(findSupportFixture([desk,attached],attached)).toBeUndefined();
  expect(placeFixtureOnSupport(attached,desk)).toEqual({supportFixtureId:undefined});
  expect(hasGroundedGeometricSupport(attached,[desk,attached])).toBe(false);
  expect(measureSurfaceFixtureSupport(attached,[desk,attached])?.status).toBe('invalid');
  const patched=applyFixturePatch([desk,f],f.id,{placementMode:'surface',supportFixtureId:desk.id},f.levelId).find(x=>x.id===f.id)!;
  expect(patched).toMatchObject({x:f.x,y:f.y,supportFixtureId:undefined});
 });
 it('BW-126 verified/legacy/support contract remains separate through v4 JSON',()=>{
  const variants=cases.map(fixture);
  const verified={...createFixtureFromPreset(findAssetPreset('maruzen-bw126-bg950')!,4,3),id:'existing-bw126',rotation:30,phase:'new' as const};
  const old={...createFixtureFromPreset(findAssetPreset('maruzen-bw126')!,5,3),id:'legacy-bw126',rotation:90,phase:'new' as const};
  expect(verified).toMatchObject({width:1.2,depth:.6,height:.95,shapeKey:'worktable-backguard-shelf-open',model:'BW-126',kind:'counter'});
  expect(old).toMatchObject({width:1.2,depth:.6,height:.8,shapeKey:'worktable-open',model:'BW-126',kind:'counter'});
  expect(isBw126BgReference(verified)).toBe(true);expect(bw126BgNominal(verified)).toBe(true);
  expect(isBw126BgReference(old)).toBe(false);expect(bw126BgNominal(old)).toBe(false);
  for(const f of [verified,old]){expect(isBwWidthVariantReference(f)).toBe(false);expect(bwWidthVariantNominal(f)).toBe(false);}
  expect(fixtureSupportPlane(verified)).toBeNull();expect(fixtureSupportPlane(old)).not.toBeNull();
  const all=[...variants,verified,old],doc=makeDocument(createDefaultProject('retail'),[],all,[]);
  const got=parseDocument(JSON.stringify(doc))!;
  expect(got.fixtures).toHaveLength(all.length);
  for(let i=0;i<all.length;i++){
   const f=all[i],g=got.fixtures[i];
   expect(g).toMatchObject({id:f.id,assetPresetId:f.assetPresetId,manufacturer:f.manufacturer,model:f.model,shapeKey:f.shapeKey,placementMode:'floor',width:f.width,depth:f.depth,height:f.height,x:f.x,y:f.y,rotation:f.rotation});
  }
  expect(got.fixtures.slice(0,2).every(bwWidthVariantNominal)).toBe(true);
  expect(bw126BgNominal(got.fixtures[2])).toBe(true);expect(fixtureSupportPlane(got.fixtures[3])).not.toBeNull();
 });
});
