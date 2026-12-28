import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import type { Fixture } from '../types';
import { resolveSurfaceQuickRotation, surfaceQuickRotationDraftKey, SurfaceQuickRotationControls } from './SurfaceQuickRotationControls';
import { measureSurfaceFixtureSupport, planSurfaceFixtureInPlaceRotation } from '../lib/fixturePlacement';

function makeFixture(patch:Partial<Fixture>&Pick<Fixture,'id'>):Fixture{
  const {id,...rest}=patch;
  return {id,name:id,kind:'custom',levelId:'level_ground',x:0,y:0,width:.3,depth:.3,height:.2,rotation:0,color:'#888888',locked:false,...rest};
}
const support=makeFixture({id:'support',kind:'counter',x:1,y:1,width:1.8,depth:.6,height:.85,rotation:30});
const child=makeFixture({id:'hmn',placementMode:'surface',supportFixtureId:support.id,x:1.689,y:1.062,width:.422,depth:.476,height:.337,rotation:30,fixtureTypeId:'hmn-type'});
describe('surface quick rotation remains an explicit scoped intent',()=>{
  it('ready only for a different feasible exact 30° angle; same angle and arbitrary input cannot commit',()=>{
    const fixtures=[support,child],before=JSON.stringify(fixtures);
    expect(resolveSurfaceQuickRotation(child,fixtures,120,false)).toEqual({state:'ready',canConfirm:true});
    expect(resolveSurfaceQuickRotation(child,fixtures,30,false)).toEqual({state:'current',canConfirm:false});
    expect(resolveSurfaceQuickRotation(child,fixtures,31,false)).toEqual({state:'blocked',canConfirm:false});
    expect(resolveSurfaceQuickRotation(child,fixtures,120,true)).toEqual({state:'blocked',canConfirm:false});
    const arbitrary={...child,rotation:37.125};
    expect(resolveSurfaceQuickRotation(arbitrary,[support,arbitrary],37.125,false)).toEqual({state:'current-arbitrary',canConfirm:false});
    expect(planSurfaceFixtureInPlaceRotation(child,fixtures,120)).toEqual({...child,rotation:120});
    expect(measureSurfaceFixtureSupport(child,fixtures)?.bottomElevation).toBe(.85);
    expect(JSON.stringify(fixtures)).toBe(before);
  });
  it('uses existing geometry gates without moving, including overhang, sibling, missing host, lock, and dependent child',()=>{
    const narrow={...support,depth:.5,y:1.05},wide={...support,depth:.8,y:.9};
    const sibling={...child,id:'sibling',x:child.x+.445*Math.cos(Math.PI/6),y:child.y+.445*Math.sin(Math.PI/6)};
    expect(resolveSurfaceQuickRotation(child,[narrow,child],60,false).canConfirm).toBe(false);
    expect(resolveSurfaceQuickRotation(child,[wide,child],60,false).canConfirm).toBe(true);
    expect(resolveSurfaceQuickRotation(child,[wide,child,sibling],60,false).canConfirm).toBe(false);
    expect(resolveSurfaceQuickRotation(child,[child],120,false).canConfirm).toBe(false);
    expect(resolveSurfaceQuickRotation({...child,locked:true},[support,child],120,false).canConfirm).toBe(false);
    expect(resolveSurfaceQuickRotation(child,[support,child,{...sibling,supportFixtureId:child.id}],120,false).canConfirm).toBe(false);
  });
  it('draft key differs for selection, level, support, stored rotation, precise geometry or permissions; stable for unchanged source',()=>{
    const key=surfaceQuickRotationDraftKey(child,false);
    expect(surfaceQuickRotationDraftKey({...child},false)).toBe(key);
    if(child.height==null)throw new Error('test fixture height missing');
    for(const patch of [{id:'another'},{levelId:'upper'},{supportFixtureId:'new'},{rotation:120},{x:child.x+.0001},{height:child.height+.0001},{locked:true}]){
      expect(surfaceQuickRotationDraftKey({...child,...patch},false)).not.toBe(key);
    }
    expect(surfaceQuickRotationDraftKey(child,true)).not.toBe(key);
  });
  it('native initial select keeps the existing angle including arbitrary value; no initial confirmation or source mutation',()=>{
    let calls=0;const fixtures=[support,child],before=JSON.stringify(fixtures);
    const render=(fixture:Fixture,disabled=false)=>renderToStaticMarkup(<SurfaceQuickRotationControls fixture={fixture} fixtures={[support,fixture]} disabled={disabled} onCommit={()=>{calls++;}}/>);
    const html=render(child);
    expect(html).toContain('aria-label="台上指定回転角"');
    expect(html).toContain('value="30" selected=""');
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*>同じ位置で回転<\/button>/);
    expect(html).toContain('現在の角度を保持');
    expect(html).toContain('施工・操作条件は未認証');
    const arbitrary=render({...child,rotation:37.125});
    expect(arbitrary).toContain('37.125°（現在値保持）');
    expect(arbitrary).toContain('value="37.125" selected=""');
    expect(render(child,true)).toContain('<fieldset class="property-fields" disabled="">');
    expect(calls).toBe(0);expect(JSON.stringify(fixtures)).toBe(before);
  });
});
