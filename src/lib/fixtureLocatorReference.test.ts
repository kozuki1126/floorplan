import {describe,it,expect} from 'vitest';
import type {FloorplanDocument} from '../types';
import {fixtureLocatorExternalLayout,fixtureLocatorSelection} from './fixtureLocatorReference';
const fixture={id:'r-62',levelId:'ground',x:3.1,y:18.075,width:1.825,depth:.6,height:1.2,rotation:0};
const doc=(fixtures:unknown[],levels=[{id:'ground'},{id:'upper'}])=>({fixtures,levels} as unknown as FloorplanDocument);
describe('external fixture locator exact identity and bounded printed leader',()=>{
 it('uses the whole-building order without filtering by floor',()=>{
   const d=doc([{...fixture,id:'upper-a',levelId:'upper'},fixture]);
   expect(fixtureLocatorSelection(d,'ground','r-62')).toEqual({fixture,ordinal:2});
   expect(fixtureLocatorSelection(d,'upper','r-62')).toBeNull();
   expect(fixtureLocatorSelection(d,'missing','r-62')).toBeNull();
   expect(fixtureLocatorSelection(d,'ground','missing')).toBeNull();
 });
 it('rejects duplicate fixture and level identity and unsupported geometry',()=>{
   expect(fixtureLocatorSelection(doc([fixture,{...fixture,levelId:'upper'}]),'ground','r-62')).toBeNull();
   expect(fixtureLocatorSelection(doc([fixture],[{id:'ground'},{id:'ground'}]),'ground','r-62')).toBeNull();
   for(const f of [{...fixture,width:0},{...fixture,x:NaN},{...fixture,rotation:90},{...fixture,height:Infinity}])expect(fixtureLocatorSelection(doc([f]),'ground','r-62')).toBeNull();
 });
 const a={x:290.33333333333337,y:673.1666666666666,width:60.83333333333333,height:20};
 const b={x:362.83333333333337,y:673.1666666666666,width:60.83333333333333,height:20};
 const whiteA={x:306.6166666666667,y:674.4166666666667,width:28.2666666666666,height:1.5};
 const whiteB={x:379.1166666666667,y:674.4166666666667,width:28.2666666666666,height:1.5};
 const zoneTop={x:196.2,y:636.5333333333334,width:291.6,height:1.6};
 const notes=[{x:620,y:8,width:170,height:50},{x:187,y:70,width:600,height:667},a,b];
 it.each([[a,b,320.75],[b,a,393.25]] as const)('places each actual RCS external tag and pointer clear of preserved own white line and zone boundary', (t,other,cx)=>{
   const r=fixtureLocatorExternalLayout(t,[other,whiteA,whiteB,zoneTop],notes);
   expect(r?.side).toBe('above');expect(r!.tag.x+r!.tag.width/2).toBeCloseTo(cx,10);
   expect(r!.tag.y).toBeCloseTo(643.1666666666666,10);expect(r!.tag.height).toBe(18);
   expect(r!.start[1]).toBeCloseTo(661.1666666666666,10);expect(r!.tip[1]).toBeCloseTo(669.1666666666666,10);
   expect(r!.note).toEqual({x:70,y:5,width:530,height:52});
 });
 it('rejects when all four semantic-lane candidates are blocked, not silently overlapping',()=>{
   const coverAbove={x:300,y:640,width:40,height:30};
   const coverBelow={x:300,y:702,width:40,height:30};
   const coverLeft={x:246,y:670,width:40,height:30};
   const coverRight={x:359,y:670,width:40,height:30};
   expect(fixtureLocatorExternalLayout(a,[coverAbove,coverBelow,coverLeft,coverRight],[])).toBeNull();
   expect(fixtureLocatorExternalLayout(a,[],[{x:65,y:0,width:540,height:120}])).toBeNull();
   expect(fixtureLocatorExternalLayout({...a,x:NaN},[],[])).toBeNull();
 });
 it('checks the whole leader corridor, not only its tag',()=>{
   const blocked={x:319,y:665,width:3,height:1};
   const r=fixtureLocatorExternalLayout(a,[blocked],[]);
   expect(r?.side).not.toBe('above');
 });
});
