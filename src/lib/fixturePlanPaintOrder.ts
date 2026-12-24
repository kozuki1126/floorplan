import type { Fixture } from '../types';
import { fixturePlacementMode, hasGroundedGeometricSupport } from './fixturePlacement';

/** SVG paints later siblings on top. Draw only valid grounded support chains above
 * floor fixtures, in ascending chain depth, retaining original order within each layer.
 * Do not change authored arrays, keyboard navigation order, selection or coordinates. */
export function orderedPlanFixtures(fixtures: Fixture[]): Fixture[] {
  const byId=new Map(fixtures.map(fixture=>[fixture.id,fixture]));
  const ranked=fixtures.map((fixture,index)=>{
    let depth=0;
    let child=fixture;
    if(fixture.supportFixtureId && hasGroundedGeometricSupport(fixture,fixtures)){
      const visited=new Set<string>();
      while(fixturePlacementMode(child)==='surface' && child.supportFixtureId && !visited.has(child.id)){
        visited.add(child.id);
        const parent=byId.get(child.supportFixtureId);
        if(!parent)break;
        depth++;
        child=parent;
      }
    }
    return {fixture,index,depth};
  });
  return ranked.sort((a,b)=>a.depth-b.depth || a.index-b.index).map(item=>item.fixture);
}
