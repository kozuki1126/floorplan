import { describe, expect, it } from 'vitest';
import type { Ceiling, Fixture, Level } from '../types';
import { hasValidDirectCeilingReferenceHost, unconfirmedDirectCeilingReferenceIds } from './fixturePlacement';

describe('direct ceiling reference warning scope', () => {
 const level:Level={id:'ground',name:'1階',elevation:0,height:3,locked:false};
 const upper:Level={...level,id:'upper',name:'2階',elevation:3};
 const light:Fixture={id:'xfx',name:'XFX450DEN LE9',kind:'custom',levelId:level.id,x:.875,y:1.385,width:1.25,depth:.23,height:.05,rotation:30,color:'#e8e7e2',locked:false,assetPresetId:'panasonic-xfx450denle9',shapeKey:'linear-led-base-light-surface',manufacturer:'パナソニック エレクトリックワークス',model:'XFX450DEN LE9',placementMode:'ceiling'};
 const panel:Fixture={...light,id:'mitsu',name:'PLP-P160EWF',kind:'aircon',assetPresetId:'mitsubishi-pl-zrp80ea-plp-p160ewf-panel',shapeKey:'aircon-cassette-panel',manufacturer:'三菱電機',model:'PLP-P160EWF',x:1,y:1,width:.95,depth:.95,height:.04,rotation:0};
 const host:Ceiling={id:'host',name:'天井',levelId:level.id,x:0,y:0,width:3,depth:3,elevation:2.4,thickness:.08,locked:false};
 const ids=(fixtures:Fixture[],ceilings:Ceiling[],levels:Level[]=[level,upper],active=level.id)=>unconfirmedDirectCeilingReferenceIds(fixtures,levels,active,ceilings);
 it('counts neither exact valid XFX nor valid Mitsubishi, without changing the canonical host gate',()=>{
  expect(hasValidDirectCeilingReferenceHost(light,level.height,[host])).toBe(true);
  expect(hasValidDirectCeilingReferenceHost(panel,level.height,[host])).toBe(true);
  expect(ids([light,panel],[host])).toEqual([]);
 });
 it.each([
  ['no host',[]],
  ['partial host',[{...host,width:1}]],
  ['wrong level',[{...host,levelId:upper.id}]],
  ['conflict',[host,{...host,id:'conflict',elevation:2.5}]],
  ['malformed height',[{...host,elevation:NaN}]],
 ] as const)('counts exact XFX for invalid %s',(_,ceilings)=>{
  expect(ids([light],[...ceilings])).toEqual(['xfx']);
 });
 it('retains historical Mitsubishi same-height duplicate-host rule but counts XFX duplicate full as unconfirmed',()=>{
  const both=[host,{...host,id:'duplicate'}];
  expect(hasValidDirectCeilingReferenceHost(panel,level.height,both)).toBe(true);
  expect(hasValidDirectCeilingReferenceHost(light,level.height,both)).toBe(false);
  expect(ids([light,panel],both)).toEqual(['xfx']);
 });
 it('counts XFX changed width, nonmatching identity and wrong placement as unconfirmed without mutating',()=>{
  const variants=[{...light,id:'width',width:1.2505},{...light,id:'maker',manufacturer:'別メーカー'},
    {...light,id:'wrong-kind',kind:'aircon' as const},{...light,id:'wrong-placement',placementMode:'floor' as const},
    {...light,id:'spoof-shape',assetPresetId:undefined}];
  const before=JSON.stringify(variants);
  expect(ids(variants,[host])).toEqual(['width','maker','wrong-kind','wrong-placement','spoof-shape']);
  expect(JSON.stringify(variants)).toBe(before);
 });
 it('only counts active-floor authored references; excludes demolition and unrelated AC; de-duplicates malformed duplicate IDs',()=>{
  const other={...light,id:'upper-light',levelId:upper.id};
  const demolished={...panel,id:'demolished',phase:'demolish' as const};
  const unrelated:Fixture={...panel,id:'generic',assetPresetId:undefined,shapeKey:undefined,placementMode:'ceiling'};
  expect(ids([light,light,panel,other,demolished,unrelated],[])).toEqual(['xfx','mitsu']);
  expect(ids([light,panel,other],[],[level,upper],upper.id)).toEqual(['upper-light']);
 });
 it('fails closed for a missing or invalid selected level rather than borrowing a different floor',()=>{
  expect(ids([light,panel],[host],[upper])).toEqual(['xfx','mitsu']);
  expect(ids([light],[host],[{...level,height:NaN}])).toEqual(['xfx']);
 });
});
