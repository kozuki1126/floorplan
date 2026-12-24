import { afterEach, describe, expect, it, vi } from 'vitest';
import { yieldToExportPaint,resolveEquipmentExportSelection } from './ExportPanel';
import { makeDocument } from '../lib/storage';
import { createDefaultProject } from '../data/templates';
import type { Fixture } from '../types';

describe('ExportPanel paint barrier', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('crosses one complete animation frame before synchronous export work resumes', async () => {
    const callbacks: FrameRequestCallback[] = [];
    const requestFrame = vi.fn((callback: FrameRequestCallback) => {
      callbacks.push(callback);
      return callbacks.length;
    });
    vi.stubGlobal('requestAnimationFrame', requestFrame);

    let resumed = false;
    const barrier = yieldToExportPaint().then(() => { resumed = true; });
    expect(requestFrame).toHaveBeenCalledTimes(1);
    expect(resumed).toBe(false);

    callbacks.shift()?.(0);
    await Promise.resolve();
    expect(requestFrame).toHaveBeenCalledTimes(2);
    expect(resumed).toBe(false);

    callbacks.shift()?.(16);
    await barrier;
    expect(resumed).toBe(true);
  });
});


it('requires an explicit current-floor equipment selection and refuses missing height or stale off-level IDs',()=>{
  const a:Fixture={id:'a',name:'fixture',kind:'custom',levelId:'level_ground',x:1,y:1,width:1,depth:.6,height:.8,rotation:0,color:'#ddd',locked:false};
  const d=makeDocument(createDefaultProject('retail'),[],[a,{...a,id:'unknown-h',height:undefined}],[]);
  d.levels.push({...d.levels[0]!,id:'level_second',name:'2階',elevation:3});d.fixtures.push({...a,id:'second',levelId:'level_second'});
  const empty=resolveEquipmentExportSelection(d,'level_ground',{levelId:'',fixtureId:''});expect(empty.enabled).toBe(false);expect(empty.options.map(f=>f.id)).toEqual(['a','unknown-h']);
  expect(resolveEquipmentExportSelection(d,'level_ground',{levelId:'level_ground',fixtureId:'a'}).enabled).toBe(true);
  expect(resolveEquipmentExportSelection(d,'level_ground',{levelId:'level_ground',fixtureId:'unknown-h'})).toMatchObject({enabled:false,error:'登録W/D/H寸法を確認してください'});
  expect(resolveEquipmentExportSelection(d,'level_second',{levelId:'level_ground',fixtureId:'a'})).toMatchObject({enabled:false,equipment:undefined});
  expect(resolveEquipmentExportSelection(d,'level_second',{levelId:'level_second',fixtureId:'second'}).enabled).toBe(true);
});

it('permits exact and legacy lateral envelope output without treating old shape as an error or changing device selection',()=>{
 const ref:Fixture={id:'lateral',name:'61-830-39-2',kind:'shelf',levelId:'level_ground',x:1,y:1,width:.954,depth:.419,height:1.8,rotation:30,assetPresetId:'storeexpress-lateral-showcase-90-180',shapeKey:'lateral-glass-showcase-closed',placementMode:'floor',color:'#222',locked:false};
 const d=makeDocument(createDefaultProject('retail'),[],[ref,{...ref,id:'old',shapeKey:'shelf-glass'}],[]);const before=JSON.stringify(d);
 for(const id of ['lateral','old']){const result=resolveEquipmentExportSelection(d,'level_ground',{levelId:'level_ground',fixtureId:id});expect(result.enabled).toBe(true);expect(result.equipment?.id).toBe(id);expect(result.error).toBeNull();}
 expect(JSON.stringify(d)).toBe(before);
});

it('retains exact and official-body-only MEG equipment selection; both produce only their authored envelope in the correct fixture scope',()=>{
 const m:Fixture={id:'meg',name:'MEG-066',kind:'custom',levelId:'level_ground',x:1,y:1,width:.6,depth:.63,height:.4,rotation:0,assetPresetId:'maruzen-meg066',shapeKey:'electric-griddle-countertop',placementMode:'surface',color:'#ccc',locked:false};const d=makeDocument(createDefaultProject('retail'),[],[m,{...m,id:'body',depth:.6,height:.3}],[]);const before=JSON.stringify(d);
 for(const id of ['meg','body']){const selected=resolveEquipmentExportSelection(d,'level_ground',{levelId:'level_ground',fixtureId:id});expect(selected.enabled).toBe(true);expect(selected.equipment?.id).toBe(id);expect(selected.error).toBeNull();}
 expect(JSON.stringify(d)).toBe(before);
});

it('can select static Nocria and independent D401 or legacy envelope without mutating model',()=>{
 const f:Fixture={id:'nocria',name:'AS-X404R2W',kind:'aircon',levelId:'level_ground',x:1,y:1,width:.798,depth:.396,height:.293,rotation:0,assetPresetId:'fujitsu-as-x404r2',shapeKey:'aircon-wall-dual-side-pods',placementMode:'wall',color:'#ccc',locked:false};
 const d=makeDocument(createDefaultProject('retail'),[],[f,{...f,id:'installed',depth:.401},{...f,id:'old',shapeKey:'aircon-wall'}],[]),before=JSON.stringify(d);
 for(const id of ['nocria','installed','old']){const selected=resolveEquipmentExportSelection(d,'level_ground',{levelId:'level_ground',fixtureId:id});expect(selected.enabled).toBe(true);expect(selected.equipment?.id).toBe(id);}
 expect(JSON.stringify(d)).toBe(before);
});

it('can select standalone checkout and separate legacy envelope without rewriting identity',()=>{
 const f:Fixture={id:'checkout',name:'WebSpeezaSL-S',kind:'register',levelId:'level_ground',x:1,y:1,width:1.7,depth:.45,height:1.38,rotation:0,assetPresetId:'teraoka-webspeeza-sl-s',shapeKey:'pos-checkout-lane-tower' as Fixture['shapeKey'],placementMode:'floor',color:'#ccc',locked:false};
 const d=makeDocument(createDefaultProject('retail'),[],[f,{...f,id:'legacy',assetPresetId:'teraoka-webspeeza-sl',shapeKey:'pos-self-checkout'}],[]),before=JSON.stringify(d);for(const id of ['checkout','legacy'])expect(resolveEquipmentExportSelection(d,'level_ground',{levelId:'level_ground',fixtureId:id}).equipment?.id).toBe(id);expect(JSON.stringify(d)).toBe(before);
});

it('keeps equipment CAD scope distinct from building DXF and refuses stale floor target',async()=>{
 const {equipmentDrawingDxfBlob}=await import('../lib/fixtureDrawingDxf');
 const f:Fixture={id:'cad-entity',name:'機器',kind:'custom',levelId:'level_ground',x:1,y:2,width:.8,depth:.5,height:.9,rotation:30,color:'#bbb',locked:false};
 const d=makeDocument(createDefaultProject('retail'),[],[f],[]);const selection=resolveEquipmentExportSelection(d,'level_ground',{levelId:'level_ground',fixtureId:f.id});
 expect(selection.enabled).toBe(true);expect(await equipmentDrawingDxfBlob(d,selection.equipment!.id).text()).toContain('1 UNIT = 1 MM');expect(resolveEquipmentExportSelection(d,'level_second',{levelId:'level_ground',fixtureId:f.id}).enabled).toBe(false);
});

it('keeps non-associative equipment dimensional-object DXF an independent selection-scoped preview',async()=>{
 const {equipmentDrawingDimensionDxfBlob}=await import('../lib/fixtureDrawingDxfDimension');
 const {equipmentDrawingDxfBlob}=await import('../lib/fixtureDrawingDxf');
 const f:Fixture={id:'dim-object',name:'機器',kind:'custom',levelId:'level_ground',x:1,y:2,width:.8,depth:.5,height:.9,rotation:30,color:'#bbb',locked:false};
 const d=makeDocument(createDefaultProject('retail'),[],[f],[]),before=JSON.stringify(d),selection=resolveEquipmentExportSelection(d,'level_ground',{levelId:'level_ground',fixtureId:f.id});
 expect(selection.enabled).toBe(true);
 const base=await equipmentDrawingDxfBlob(d,selection.equipment!.id).text(),dim=await equipmentDrawingDimensionDxfBlob(d,selection.equipment!.id).text();
 expect(dim).toContain('PROFILE_VARIANT=R12_DIMENSION_OBJECT_PREVIEW');expect(dim).toContain('ASSOCIATIVITY=NON_ASSOCIATIVE');expect(base).not.toContain('PROFILE_VARIANT=R12_DIMENSION_OBJECT_PREVIEW');
 expect(await equipmentDrawingDxfBlob(d,f.id).text()).toBe(base);expect(JSON.stringify(d)).toBe(before);
 expect(resolveEquipmentExportSelection(d,'level_second',{levelId:'level_ground',fixtureId:f.id}).enabled).toBe(false);
});
