import {describe,it,expect} from 'vitest';
import {createFixture} from '../data/fixtures';
import {fixtureBehindExpandedWallHit,pointInPhysicalWallBand} from './wallFixtureHit';
const wall={start:{x:.06,y:.06},end:{x:2.94,y:.06},thickness:.12};
const ac={...createFixture('aircon',1.101,.12),id:'nocria',x:1.101,y:.12,width:.798,depth:.396,rotation:180,locked:true};
const peer={...ac,id:'peer'};
const hits=[{type:'wall',id:'wall'},{type:'fixture',id:ac.id}];
describe('physical versus enlarged wall hit band',()=>{
 it('delegates the old center-click regression (37px/m: 655mm hit stroke vs 120mm body)',()=>{
  const p={x:ac.x+ac.width/2,y:ac.y+ac.depth/2};
  expect(pointInPhysicalWallBand(p,wall)).toBe(false);
  expect(fixtureBehindExpandedWallHit(p,[wall],hits,[ac])).toBe(ac);
 });
 it('retains actual wall band including edge, butt end, and other physical wall crossing',()=>{
  expect(pointInPhysicalWallBand({x:.06,y:.12},wall)).toBe(true);
  expect(pointInPhysicalWallBand({x:.059,y:.06},wall)).toBe(false);
  expect(fixtureBehindExpandedWallHit({x:1.4,y:.12},[wall],hits,[ac])).toBeNull();
  expect(fixtureBehindExpandedWallHit({x:1.5,y:.3},[wall,{start:{x:1.5,y:0},end:{x:1.5,y:1},thickness:.1}],hits,[ac])).toBeNull();
 });
 it('never reorders actual paint stack or bypasses openings, obstacles or other visible entities',()=>{
  const p={x:1.5,y:.3};
  expect(fixtureBehindExpandedWallHit(p,[wall],[hits[0],{type:'fixture',id:peer.id},hits[1]],[ac,peer])).toBe(peer);
  for(const type of ['opening','obstacle','zone','ceiling'])expect(fixtureBehindExpandedWallHit(p,[wall],[hits[0],{type,id:'cover'},hits[1]],[ac])).toBeNull();
  expect(fixtureBehindExpandedWallHit(p,[wall],[hits[1]],[ac])).toBeNull();
  expect(fixtureBehindExpandedWallHit(p,[wall],[hits[0]],[ac])).toBeNull();
 });
 it('rejects false AABB hits on rotated fixture, dangling identities, hidden fixture stack and malformed geometry',()=>{
  const rotated={...ac,x:0,y:0,width:2,depth:.2,rotation:45};
  const p={x:.35,y:.65};
  expect(fixtureBehindExpandedWallHit(p,[],hits,[rotated])).toBeNull();
  expect(fixtureBehindExpandedWallHit({x:1,y:.1},[],hits,[rotated])).toBe(rotated);
  expect(fixtureBehindExpandedWallHit({x:1,y:.1},[],hits,[rotated,rotated])).toBeNull();
  expect(fixtureBehindExpandedWallHit({x:1,y:.1},[],hits,[{...rotated,rotation:NaN}])).toBeNull();
 });
 it('handles trimmed diagonal physical solids without extending across an opening',()=>{
  const a={start:{x:0,y:0},end:{x:1,y:1},thickness:.2};
  expect(pointInPhysicalWallBand({x:.5,y:.5},a)).toBe(true);
  expect(pointInPhysicalWallBand({x:1.04,y:1.04},a)).toBe(false);
  expect(pointInPhysicalWallBand({x:.5,y:.7},a)).toBe(false);
 });
});
