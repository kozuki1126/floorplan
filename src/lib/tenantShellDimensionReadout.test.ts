import {describe,it,expect} from 'vitest';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {TenantShellDimensionReadout} from '../components/TenantShellDimensionReadout';
import {createDefaultProject} from '../data/templates';
import type {Level,Opening,Wall} from '../types';
import {deriveExteriorShellOwnership} from './exteriorShellOwnership';
import {deriveTenantShellDimensionReadout} from './tenantShellDimensionReadout';
const lid='l2';
const level:Level={id:lid,name:'参考階',elevation:1.2345,height:3.5,locked:false};
const wall=(t=.12):Wall=>({id:'front-wall-authored',name:'登録正面壁',levelId:lid,start:{x:4.2,y:12},end:{x:6.2,y:12},height:2.6,thickness:t,baseOffset:0,phase:'new',locked:false});
const opening:Opening={id:'front-passage-authored',name:'登録開口',hostWallId:'front-wall-authored',kind:'passage',offset:1,width:1.6,height:2.1,sillHeight:0,handing:'left',operation:'none',locked:false};
function source(t=.12):Parameters<typeof deriveTenantShellDimensionReadout>[0]{
 return {project:{...createDefaultProject('retail'),frontage:8,depth:12,ceilingHeight:2.4,shellPolygon:undefined,footprint:undefined},levels:[level],levelId:lid,walls:[wall(t)],openings:[opening],zones:[],selection:{type:'wall',id:'front-wall-authored'}};
}
describe('M12 shared renderer shell reference dimensions',()=>{
 it.each([.12,.3])('uses actual level and exact registered wall %s m',t=>{
  const s=source(t),pre=JSON.stringify(s);
  const owner=deriveExteriorShellOwnership({project:{...s.project,ceilingHeight:level.height,floorElevation:level.elevation},levelId:lid,zones:s.zones,walls:s.walls,openings:s.openings});
  expect([...owner.exteriorAuthoredWallIds]).toEqual([wall(t).id]);expect(owner.wallThickness).toBe(.16);expect(owner.wallHeight).toBe(3.5);expect(owner.exteriorOpeningPlans3D[0].gap.width).toBeCloseTo(1.6,10);
  expect(deriveTenantShellDimensionReadout(s)).toEqual({state:'difference',wallId:wall(t).id,openingId:opening.id,levelId:lid,datumMm:1234.5,registeredThicknessMm:t*1000,normalThicknessMm:160,registeredHeightMm:2600,normalHeightMm:3500,registeredLintelMm:500,normalLintelMm:1400,openingWidthMm:1600,openingHeightMm:2100});
  expect(deriveTenantShellDimensionReadout({...s,selection:{type:'opening',id:opening.id}})).toEqual(deriveTenantShellDimensionReadout(s));expect(JSON.stringify(s)).toBe(pre);
 });
 it('interior absent; near-shell ownership but noncoincident geometry HOLD, not a fake exact comparison',()=>{
  const s=source();
  expect(deriveTenantShellDimensionReadout({...s,walls:[{...wall(),start:{x:4.2,y:9},end:{x:6.2,y:9}}]})).toEqual({state:'hidden'});
  expect(deriveTenantShellDimensionReadout({...s,walls:[{...wall(),start:{x:4.2,y:11.95},end:{x:6.2,y:11.95}}]})).toEqual({state:'hold',reason:'geometry'});
 });
 it('rotated exact exterior is owned by renderer but unsupported readout HOLD',()=>{
  const s=source();
  const rotate=(p:{x:number;y:number})=>({x:(p.x-p.y)/Math.SQRT2+10,y:(p.x+p.y)/Math.SQRT2});
  const rotated={...s,project:{...s.project,shellPolygon:[{x:0,y:0},{x:8,y:0},{x:8,y:12},{x:0,y:12}].map(rotate)},walls:[{...wall(),start:rotate(wall().start),end:rotate(wall().end)}]};
  expect(deriveExteriorShellOwnership({project:rotated.project,levelId:lid,zones:[],walls:rotated.walls,openings:rotated.openings}).exteriorAuthoredWallIds.has(wall().id)).toBe(true);
  expect(deriveTenantShellDimensionReadout(rotated)).toEqual({state:'hold',reason:'geometry'});
 });
 it('compact SSR status has actual selection-specific measurements and no stale interior output',()=>{
  const s=source(.3);const render=(input:ReturnType<typeof source>)=>renderToStaticMarkup(createElement(TenantShellDimensionReadout,{source:input}));
  expect(render(s)).toContain('厚300→160・高2600→3500');
  expect(render({...s,selection:{type:'opening',id:opening.id}})).toContain('開口上部500→1400');
  expect(render({...s,walls:[{...wall(),start:{x:4.2,y:9},end:{x:6.2,y:9}}]})).toBe('');
 });
 it('stale duplicate IDs/wrong level/demolished/invalid level fail closed',()=>{
  const s=source();
  expect(deriveTenantShellDimensionReadout({...s,walls:[]})).toEqual({state:'hold',reason:'source'});
  expect(deriveTenantShellDimensionReadout({...s,walls:[wall(),wall()]})).toEqual({state:'hold',reason:'source'});
  expect(deriveTenantShellDimensionReadout({...s,walls:[{...wall(),levelId:'l1'}]})).toEqual({state:'hidden'});
  expect(deriveTenantShellDimensionReadout({...s,walls:[{...wall(),phase:'demolish'}]})).toEqual({state:'hold',reason:'source'});
  expect(deriveTenantShellDimensionReadout({...s,levels:[{...level,height:NaN}]})).toEqual({state:'hold',reason:'source'});
 });
 it('refuses overlapping wall/second passage, clipped/raised/window opening and missing opening',()=>{
  const s=source();
  expect(deriveTenantShellDimensionReadout({...s,walls:[wall(),{...wall(),id:'second'}]})).toEqual({state:'hold',reason:'geometry'});
  for(const openings of [[],[opening,{...opening,id:'other'}],[{...opening,kind:'window' as const}],[{...opening,sillHeight:.2}],[{...opening,height:3}],[{...opening,width:2.2}]]){
   expect(deriveTenantShellDimensionReadout({...s,openings})).toEqual({state:'hold',reason:'opening'});
  }
 });
 it('unchanged dimensions hide the notice; new source/level recomputed, not stale',()=>{
  const s=source(.16);
  expect(deriveTenantShellDimensionReadout({...s,walls:[{...wall(.16),height:3.5}]})).toEqual({state:'hidden'});
  expect(deriveTenantShellDimensionReadout({...s,levels:[{...level,height:3.1}]})).toMatchObject({state:'difference',normalHeightMm:3100,normalLintelMm:1000});
 });
});
