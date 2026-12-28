/** PRIVATE source pilot only. Restore in isolated current src/lib, not production. */
import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import type {FloorplanDocument,Wall,Opening} from '../types';
import {parseDocument} from './storage';
import {zoneUsesExplicitFrontWallAuthorityV1} from './zoneFrontWallAuthorityV1';
import {deriveExteriorShellOwnership} from './exteriorShellOwnership';
import {analyzeRoomConnectivity} from './roomConnectivity';
import {planningReferenceStatus} from './planningReservationReference';
import {buildOpeningPlanGeometry,splitWallAtOpenings} from './openingGeometry2D';
import {buildPlanSvg} from './planSvg';
import {buildWallElevationSvg} from './wallElevationSvg';
import {fixturesCsvBlob,zonesCsvBlob,dxfBlob} from './exporters';
const Z='zone-fictional-ramen-yoru-kitchen',W='wall-fictional-ramen-yoru-b1-kitchen-front',O='opening-fictional-ramen-yoru-b1-kitchen-passage';
const expected=['c40c6c344e23c54cff0207fbbe0b6d6fed4999a246d0d909848c86a699f62ad8','c8e4ed06dac2d9359ba38334a6ed7566be57b48a7025e56abf874b447a6d6bd7'];
function read(which:'A'|'B'){
 const path=process.env[which==='A'?'YORU_A_NATIVE':'YORU_B_NATIVE'];if(!path)throw Error('exact source path environment required');
 const raw=readFileSync(path);expect(createHash('sha256').update(raw).digest('hex')).toBe(expected[which==='A'?0:1]);
 const doc=parseDocument(raw.toString('utf8'));if(!doc)throw Error('actual native parser HOLD');return doc;
}
const clone=structuredClone;
const zone=(d:FloorplanDocument)=>d.zones.find(z=>z.id===Z)!;
const walls=(d:FloorplanDocument)=>{
 const owned=deriveExteriorShellOwnership({project:d.project,levelId:'level_ground',zones:d.zones,walls:d.walls,openings:d.openings});
 return d.walls.filter(w=>!owned.exteriorAuthoredWallIds.has(w.id));
};
const authority=(d:FloorplanDocument)=>zoneUsesExplicitFrontWallAuthorityV1(zone(d),walls(d),d.openings,d.levels[0].height);
const sameRaw=(a:string,b:string)=>expect(a).toBe(b);
describe('YORU B1 private native authority source/CAD pilot',()=>{
 it('exact native parser, inverse semantic source and canonical reparse, original/edited status',()=>{
  const a=read('A'),b=read('B');expect(a.walls).toHaveLength(1);expect(b.walls).toHaveLength(2);expect(a.openings).toHaveLength(3);expect(b.openings).toHaveLength(4);
  expect(b.fixtures).toHaveLength(24);expect(b.assets).toHaveLength(12);expect(b.project.planningReference?.gaps).toHaveLength(5);
  expect(zone(b).frontWallAuthorityV1).toEqual({wallId:W,openingIds:[O]});
  const inverse=clone(b);delete zone(inverse).frontWallAuthorityV1;inverse.walls=inverse.walls.filter(w=>w.id!==W);inverse.openings=inverse.openings.filter(o=>o.id!==O);
  expect(inverse).toEqual(a);
  expect(parseDocument(JSON.stringify(b))).toEqual(b);
  expect(planningReferenceStatus(a)).toBe('original-layout');expect(planningReferenceStatus(b)).toBe('edited-layout');
 });
 it('new host is interior, explicit positive and independent room graph changes only kitchen',()=>{
  const a=read('A'),b=read('B');expect(authority(a)).toBe(false);expect(walls(b).map(w=>w.id)).toContain(W);expect(authority(b)).toBe(true);
  const ar=analyzeRoomConnectivity(a.zones,a.walls,a.openings).rooms,br=analyzeRoomConnectivity(b.zones,b.walls,b.openings).rooms;
  expect(ar.find(x=>x.zoneId===Z)).toMatchObject({reachable:false,reason:'no-passable-opening',openingIds:[]});
  expect(br.find(x=>x.zoneId===Z)).toMatchObject({reachable:true,reason:'reachable',openingIds:[O],directlyReachesCirculation:true});
  expect(br.filter(x=>x.zoneId!==Z)).toEqual(ar.filter(x=>x.zoneId!==Z));
 });
 it('negative source host/link/geometry conditions never admit implicit authority',()=>{
  const b=read('B'),check=(action:(d:FloorplanDocument,w:Wall,o:Opening)=>void)=>{
   const d=clone(b);action(d,d.walls.find(w=>w.id===W)!,d.openings.find(o=>o.id===O)!);expect(authority(d)).toBe(false);
  };
  check(d=>{delete zone(d).frontWallAuthorityV1;});check(d=>{d.walls=d.walls.filter(w=>w.id!==W);});check(d=>{d.openings=d.openings.filter(o=>o.id!==O);});
  check((_d,w)=>{w.levelId='other-level';});check((_d,w)=>{w.phase='demolish';});check((_d,w)=>{w.height=2.7;});check((_d,w)=>{w.start.y=w.end.y=4;});
  check((d,_w,o)=>{d.openings.push({...o,id:'extra-unlinked'});});check((d)=>{zone(d).kind='storage';});
 });
 it('actual plan/elevation source cut station, width, thickness, zero leaf and source IDs',()=>{
  const a=read('A'),b=read('B'),w=b.walls.find(w=>w.id===W)!,o=b.openings.find(o=>o.id===O)!;
  const p=buildOpeningPlanGeometry(w,o),s=splitWallAtOpenings(w,[o]);if(!p||!s)throw Error('CAD geometry HOLD');
  expect(p.placement).toMatchObject({centerOffsetMm:4000,startOffsetMm:2560,endOffsetMm:5440,requestedWidthMm:2880,placedWidthMm:2880});
  expect(p.semantics).toMatchObject({variant:'passage',leafCount:0});expect(p.leafBodies).toHaveLength(0);expect(p.swingArcs).toHaveLength(0);
  expect(s.frame).toMatchObject({wallId:W,lengthMm:8000,thicknessMm:90});
  expect(s.solids.map(x=>[x.startOffsetMm,x.endOffsetMm])).toEqual([[0,2560],[5440,8000]]);
  expect(s.cuts.map(x=>[x.startOffsetMm,x.endOffsetMm,x.openingIds])).toEqual([[2560,5440,[O]]]);
  const sa=buildPlanSvg(a),sb=buildPlanSvg(b);
  expect(sa).not.toContain('data-opening-id="'+O+'"');expect(sb).toContain('data-opening-id="'+O+'" data-opening-kind="passage"');expect(sb).toContain('data-wall-id="'+W+'"');
  for(const side of [1,-1] as const){const e=buildWallElevationSvg(b,W,side);expect(e).toContain('data-opening-id="'+O+'" data-offset-mm="4000" data-width-mm="2880" data-height-mm="2120" data-bottom-fl-mm="0"');}
  sameRaw(buildPlanSvg(read('A')),sa);
 });
 it('fixtures and zones CSV untouched; ordinary DXF changes only expected source architecture candidate, restored A0 bytes',async()=>{
  const a=read('A'),b=read('B');
  sameRaw(await fixturesCsvBlob(a).text(),await fixturesCsvBlob(b).text());sameRaw(await zonesCsvBlob(a).text(),await zonesCsvBlob(b).text());
  const da=await dxfBlob(a).text(),db=await dxfBlob(b).text();expect(db).not.toBe(da);sameRaw(await dxfBlob(read('A')).text(),da);
  // This test does not claim independent CAD readback; separate DXF entity geometry gate remains required.
 });
});
