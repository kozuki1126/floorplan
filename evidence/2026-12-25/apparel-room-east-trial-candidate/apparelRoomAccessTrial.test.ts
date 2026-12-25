import { describe,it,expect,vi } from 'vitest';
import trialText from '../../assets/samples/apparel-cutaway-room-east-trial.json?raw';
import oldText from '../../assets/samples/apparel-cutaway-checkout.json?raw';
import {buildBusinessSampleDocument,type BusinessSampleManifest} from './businessSampleDocument';
import {BUSINESS_SAMPLE_CHOICES,loadBusinessSample} from './businessSampleLibrary';
import {parseDocument} from './storage';
import {planningReferenceStatus} from './planningReservationReference';
import {validateDesignScope} from './validate';
import {fixtureSupportPlane} from './fixturePlacement';
import {analyzeRoomConnectivity} from './roomConnectivity';
const source=()=>JSON.parse(trialText) as BusinessSampleManifest;
const old=()=>JSON.parse(oldText) as BusinessSampleManifest;
const root='apparel-cutaway-room-east-trial';
const canonical=(d:ReturnType<typeof buildBusinessSampleDocument>['document'])=>JSON.stringify(d,(k,v)=>k==='updatedAt'?undefined:v);
describe('26th apparel room access conceptual sample',()=>{
 it('retains old source identities/counts, distinct trial, and all unfulfilled requests',()=>{
  const a=old(),b=source();
  const rows=(r:BusinessSampleManifest)=>r.fixtures.map(f=>[f.key,f.presetId,f.nominalMm,f.rotationDeg,f.placement,f.modelState,f.supportKey]);
  expect(rows(b)).toEqual(rows(a));expect(b.gaps.slice(1)).toEqual(a.gaps.slice(1));expect(b.routes.slice(0,2)).toEqual(a.routes);
  expect(b.gaps[0]).toMatchObject({backlogIds:['BL-005','BL-007'],placementState:'unplaced',requiredRectMm:[6400,1000,600,600]});
  expect(b.planningMemos?.slice(0,a.planningMemos?.length??0)).toEqual(a.planningMemos??[]);
  expect(b.zones.find(z=>z.key==='z1')?.rectMm).toEqual([0,0,3900,2800]);
  expect(b.fixtures.find(f=>f.key==='cutaway-checkout')?.rectMm).toEqual([5200,1000,1200,600]);
  expect(b.roomAccessTrial?.externalConnection).toBe('unverified');
  expect(BUSINESS_SAMPLE_CHOICES.slice(-2)).toMatchObject([{id:'apparel-cutaway-checkout',fixtureCount:17,gapCount:4},{id:root,fixtureCount:17,gapCount:4}]);
 });
 it('emits actual internal wall/door objects with correct host/datum, no inferred exterior passage',()=>{
  const {document:d,diagnostics}=buildBusinessSampleDocument(source());
  expect(diagnostics.issues).toEqual([]);expect(diagnostics.placed).toBe(17);
  expect(diagnostics.unplaced).toHaveLength(4);expect(diagnostics.routes).toHaveLength(9);
  expect(diagnostics.routes.every(r=>r.occupiedBy.length===0&&r.plannedWidthMm>=r.designMinMm)).toBe(true);
  expect(d.walls).toHaveLength(4);expect(d.openings).toHaveLength(2);
  const wall=(key:string)=>'wall-'+root+'-'+key;
  expect(d.walls.map(w=>[w.id,w.start,w.end,w.thickness,w.height,w.baseOffset,w.levelId])).toEqual([
   [wall('stock-east'),{x:3.9,y:0},{x:3.9,y:2.8},.1,2.8,0,'level_ground'],
   [wall('stock-south'),{x:0,y:2.8},{x:3.9,y:2.8},.1,2.8,0,'level_ground'],
   [wall('fit-west'),{x:7.3,y:0},{x:7.3,y:2.4},.1,2.8,0,'level_ground'],
   [wall('fit-south'),{x:7.3,y:2.4},{x:10,y:2.4},.1,2.8,0,'level_ground']
  ]);
  expect(d.openings.map(o=>[o.hostWallId,o.offset,o.width,o.height,o.sillHeight,o.kind,o.operation])).toEqual([
   [wall('stock-east'),1.65,.9,2.1,0,'door','sliding'],[wall('fit-south'),1.9,.9,2.1,0,'door','sliding']]);
  const imported=parseDocument(JSON.stringify(d))!;
  expect(imported.walls).toEqual(d.walls);expect(imported.openings).toEqual(d.openings);
  expect(imported.project.planningReference?.gaps).toHaveLength(4);
  expect(imported.project.planningReference?.gaps.every(g=>g.state==='unplaced-reference')).toBe(true);
  expect(planningReferenceStatus(imported)).toBe('original-layout');
  expect(d.project.notes).toContain('外周壁・入口開口は自動生成しない');
  expect(d.project.notes).toContain('10.26㎡');
  expect(d.fixtures.some(f=>f.kind==='register')).toBe(false);
  expect(fixtureSupportPlane(d.fixtures.find(f=>f.id.endsWith('cutaway-checkout'))!)).toBeNull();
  const rooms=analyzeRoomConnectivity(d.zones,d.walls,d.openings).rooms;
  expect(rooms.filter(r=>r.reachable)).toHaveLength(2); // internal concept, not external egress
  expect(validateDesignScope(imported).result.issues.some(i=>i.ruleId==='equipment.fixture.required-checkout')).toBe(true);
 });
 it('does not backfill new walls or change documents from existing source manifests',async()=>{
  const expected=[['apparel',16],['apparel-smalltop-checkout',17],['apparel-cutaway-checkout',17]] as const;
  for(const [id,n] of expected){
   const cb=vi.fn((raw:string)=>{const d=parseDocument(raw)!;expect(d.fixtures).toHaveLength(n);expect(d.walls).toEqual([]);expect(d.openings).toEqual([]);return true;});
   expect(await loadBusinessSample(id,false,cb)).toBe(true);
  }
  const before=canonical(buildBusinessSampleDocument(old()).document);
  buildBusinessSampleDocument(source());
  expect(canonical(buildBusinessSampleDocument(old()).document)).toBe(before);
 });
 it('fails on missing/foreign architecture, wrong host, overlapping/duplicate rows or disconnected doorway',()=>{
  const missing=source();delete missing.roomAccessTrial;expect(()=>buildBusinessSampleDocument(missing)).toThrow();
  const foreign={...source(),id:'foreign'};expect(()=>buildBusinessSampleDocument(foreign)).toThrow();
  const a=source(),p=a.roomAccessTrial!;
  const edited=(patch:Partial<typeof p>)=>({...a,roomAccessTrial:{...p,...patch}});
  const op=p.openings[0],w=p.walls[0];
  expect(()=>buildBusinessSampleDocument(edited({openings:[{...op,hostWallKey:'missing'},p.openings[1]]}))).toThrow();
  expect(()=>buildBusinessSampleDocument(edited({openings:[{...op,offsetMm:100},p.openings[1]]}))).toThrow();
  expect(()=>buildBusinessSampleDocument(edited({openings:[{...op,exteriorRouteKey:'route1'},p.openings[1]]}))).toThrow();
  expect(()=>buildBusinessSampleDocument(edited({openings:[op,{...op}]}))).toThrow();
  expect(()=>buildBusinessSampleDocument(edited({walls:[w,{...w},...p.walls.slice(2)]}))).toThrow();
  expect(()=>buildBusinessSampleDocument(edited({walls:[{...w,thicknessMm:0},...p.walls.slice(1)]}))).toThrow();
  expect(()=>buildBusinessSampleDocument(edited({walls:[{...w,startMm:[0,0],endMm:[0,2800]},...p.walls.slice(1)]}))).toThrow();
  expect(()=>buildBusinessSampleDocument({...a,routes:a.routes.map(r=>r.key==='room-entry'?{...r,rectMm:[9000,11000,900,900]}:r)})).toThrow();
 });
});
