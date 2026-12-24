import { describe, expect, it } from 'vitest';
import { createFixture } from '../data/fixtures';
import type { Fixture } from '../types';
import { planFixtureOverlapCandidates } from './fixtureOverlapSelection';

const level='level_ground';
const base=(id:string,patch:Partial<Fixture>={}):Fixture=>({...createFixture('custom',0,0),id,levelId:level,x:0,y:0,width:1,depth:1,height:.5,rotation:0,...patch});
const rft=base('parent-rft',{width:1.2,depth:.476});
const qt=base('child-qt',{x:.42,y:.08,width:.359,depth:.28,placementMode:'surface',supportFixtureId:rft.id});
const select=(fixtures:Fixture[],id:string)=>planFixtureOverlapCandidates(fixtures,id,level).map(({fixture,relation})=>[fixture.id,relation]);
describe('read-only plan fixture overlap chooser',()=>{
  it('finds underlying RFT through QT and reciprocal child without changing fixture arrays',()=>{
    const fixtures=[rft,qt];const before=JSON.stringify(fixtures);
    expect(select(fixtures,qt.id)).toEqual([[rft.id,'registered-support']]);
    expect(select(fixtures,rft.id)).toEqual([[qt.id,'registered-child']]);
    expect(JSON.stringify(fixtures)).toBe(before);
  });
  it('returns top to bottom in reverse paint order for positive area only',()=>{
    const left=base('left',{x:-.5}),right=base('right',{x:.5}),touch=base('touch',{x:1});
    const center=base('center');expect(select([left,center,right,touch],center.id)).toEqual([['right','plan-overlap'],['left','plan-overlap']]);
  });
  it('rejects rotated AABB-only overlap, finds actual rotated shape overlap',()=>{
    const long=base('rotated',{width:2,depth:.2,rotation:45});
    const corner=base('corner',{x:.21,y:.67,width:.08,depth:.08});
    const crossing=base('crossing',{x:.97,y:.07,width:.08,depth:.08});
    expect(select([long,corner,crossing],long.id)).toEqual([['crossing','plan-overlap']]);
  });
  it('fails closed for duplicate source/candidate IDs, nonfinite shape and wrong level',()=>{
    const selected=base('selected'),dup=base('dup'),foreign=base('foreign',{levelId:'level_upper'}),bad=base('bad',{rotation:NaN}),zero=base('zero',{depth:0});
    expect(select([selected,dup,{...dup},foreign,bad,zero],'selected')).toEqual([]);
    expect(select([selected,{...selected},base('other')],'selected')).toEqual([]);
    expect(select([foreign,base('other')],foreign.id)).toEqual([]);
  });
  it('labels invalid mutual registration honestly, includes visibly retired/locked fixtures',()=>{
    const one=base('one',{supportFixtureId:'two'}),two=base('two',{supportFixtureId:'one',locked:true,phase:'demolish'});
    expect(select([one,two],one.id)).toEqual([['two','registered-cycle']]);
  });
});
