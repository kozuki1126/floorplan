import {describe,it,expect} from 'vitest';
import {makeDocument} from './storage';
import {createDefaultProject} from '../data/templates';
import {createFixtureFromPreset,findAssetPreset} from '../data/fixtureAssets';
import {fixturePolygon,orientedSegmentRect} from './geometry';
import {verticalConnectionOccupancyPolygons} from './verticalConnectionPlacement';
import {buildFosPrivateReferenceMap,fosPrivatePointFromScreen,fosReferenceRingPath} from './fosPrivateReferenceMapV1';
import type {Point} from '../types';
const LEVEL='level_ground';
const setup=()=>makeDocument(createDefaultProject('retail'),[],[],[]);
describe('isolated actual-source planar map geometry and screen point',()=>{
 it('exact inverse of CSS/SVG affine screen transform, letterbox and non-finite rejected',()=>{
  const b={x:-1,y:-2,width:12,height:8},x=2.2601,y=2.5002,m={a:14,b:2,c:-3,d:17,e:100,f:50,is2D:true};
  expect(fosPrivatePointFromScreen(m.a*x+m.c*y+m.e,m.b*x+m.d*y+m.f,m,b)).toEqual({xDeciMm:22601,yDeciMm:25002,snap:'point-0.1mm',gridDeciMm:null});
  const scale={a:10,b:0,c:0,d:10,e:80,f:100};
  expect(fosPrivatePointFromScreen(75,90,scale,b)).toMatchObject({xDeciMm:-5000,yDeciMm:-10000});
  expect(fosPrivatePointFromScreen(69,90,scale,b)).toBeNull();
  expect(fosPrivatePointFromScreen(80,79,scale,b)).toBeNull();
  for(const matrix of [null,{...m,a:NaN},{...m,is2D:false},{a:1,b:2,c:2,d:4,e:0,f:0}])expect(fosPrivatePointFromScreen(1,2,matrix,b)).toBeNull();
 });
 it('normal floor obstacles, rotated authored floor fixture, exact wall thickness, core and source unchanged',()=>{
  const d=setup(),f=createFixtureFromPreset(findAssetPreset('rakudana-fos-900-470-1500-single-2shelf')!,3,4,LEVEL);f.rotation=90;d.fixtures.push(f,{...f,id:'demolished',phase:'demolish'});
  d.walls.push({id:'w',name:'wall',levelId:LEVEL,start:{x:1,y:1},end:{x:1,y:4},thickness:.09,height:2.7,baseOffset:0,phase:'new',locked:false});
  d.obstacles.push({id:'obs',name:'column',kind:'column',levelId:LEVEL,x:3,y:3,width:.4,depth:.4,locked:false});
  d.levels.push({id:'upper',name:'upper',elevation:3,height:3,locked:false});
  d.verticalConnections.push({id:'elev',name:'elev',kind:'elevator',fromLevelId:LEVEL,toLevelId:'upper',from:{x:5,y:5},to:{x:5,y:5},width:1.5,depth:1.5,direction:'both',accessible:true,locked:false});
  const before=JSON.stringify(d),g=buildFosPrivateReferenceMap(d,LEVEL);if(!g)throw Error('map HOLD');
  expect(g.blockers.filter(r=>r.kind==='fixture')).toEqual([{kind:'fixture',id:f.id,polygon:fixturePolygon(f)}]);
  expect(g.blockers.find(r=>r.kind==='wall')?.polygon).toEqual(orientedSegmentRect(d.walls[0]!.start,d.walls[0]!.end,.09));
  expect(g.blockers.find(r=>r.kind==='obstacle')?.polygon).toEqual([{x:3,y:3},{x:3.4,y:3},{x:3.4,y:3.4},{x:3,y:3.4}]);
  const cores=verticalConnectionOccupancyPolygons(d.verticalConnections,d.levels).get(LEVEL)??[];expect(cores.length).toBeGreaterThan(0);
  expect(g.blockers.filter(r=>r.kind==='core').map(r=>r.polygon)).toEqual(cores);
  expect(JSON.stringify(d)).toBe(before);expect(buildFosPrivateReferenceMap(d,'missing')).toBeNull();
 });
 it('preserves native outer/hole regions, malformed authority not replaced by legacy shell',()=>{
  const d=setup(),ring=(points:Point[])=>({id:'r-'+points[0]!.x+'-'+points[0]!.y,points});
  d.project.footprint={schemaVersion:4,coordinateUnit:'m',base:{id:'base',regions:[{id:'r',outer:ring([{x:0,y:0},{x:10,y:0},{x:10,y:8},{x:0,y:8}]),holes:[ring([{x:2,y:2},{x:2,y:4},{x:4,y:4},{x:4,y:2}])]}]},levelOverrides:[]};
  const g=buildFosPrivateReferenceMap(d,LEVEL);if(!g)throw Error('hole map HOLD');expect(g.regions[0]!.holes).toHaveLength(1);expect(fosReferenceRingPath(g.regions[0]!.holes[0]!)).toContain('2 2');
  d.project.footprint.base.regions[0]!.outer.points=[{x:0,y:0}];expect(buildFosPrivateReferenceMap(d,LEVEL)).toBeNull();
 });
});
