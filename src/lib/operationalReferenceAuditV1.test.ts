import {describe,expect,it} from 'vitest';
import actualRaw from '../../evidence/fictional-retail-tenant-convenience-20261227/localmart.floorplan.json?raw';
import type { FloorplanDocument } from '../types';
import {auditNominalOpeningProjectionV1,auditOpposingFrontBandsV1,OPERATIONAL_REFERENCE_SCOPE_V1,type OperationalProjectionRequestV1,type OperationalFrontRequestV1} from './operationalReferenceAuditV1';

const source=():FloorplanDocument=>JSON.parse(actualRaw) as FloorplanDocument;
const clone=<T,>(v:T):T=>JSON.parse(JSON.stringify(v));
const changed=():FloorplanDocument=>{
 const d=source();
 const stock=d.fixtures.find(f=>f.id==='fx-mart-stock')!,rack=d.fixtures.find(f=>f.id==='fx-mart-receiving-rack')!;
 Object.assign(stock,{x:.175,y:.55,rotation:90});Object.assign(rack,{x:1.85,y:.625,rotation:270});return d;
};
const P:OperationalProjectionRequestV1={levelId:'level_ground',openingId:'opening-mart-receiving',toward:'positive-normal',depthMm:2065,basis:'nominal-opening-cut-from-wall-face'};
const FR:OperationalFrontRequestV1={levelId:'level_ground',
 first:{fixtureId:'fx-mart-stock',presetId:'okamura-63y6am-za75',revision:'0.1.2',basis:'registered-native-plan-negative-y-reference'},
 second:{fixtureId:'fx-mart-receiving-rack',presetId:'tanico-tre-pr-150',revision:'0.1.0',basis:'registered-native-plan-negative-y-reference'}};
const freeze=<T,>(v:T):T=>{if(v&&typeof v==='object'){Object.values(v).forEach(freeze);Object.freeze(v);}return v;};
describe('operational reference only, LOCAL MART receiving source A → B',()=>{
 it('actual native A and fixed B two fixture edits exclusively; exact original intrusion union 0.4875sqm → 0; no source writes',()=>{
  const a=source(),b=changed(),beforeA=JSON.stringify(a),beforeB=JSON.stringify(b);
  expect(a.project.id).toBe(b.project.id);expect(a.fixtures).toHaveLength(21);expect(a.assets).toHaveLength(10);
  const r=clone(b);for(const id of [FR.first.fixtureId,FR.second.fixtureId]){const f=r.fixtures.find(f=>f.id===id)!,o=a.fixtures.find(f=>f.id===id)!;Object.assign(f,{x:o.x,y:o.y,rotation:o.rotation});}
  expect(r).toEqual(a);
  const pa=auditNominalOpeningProjectionV1(freeze(a),P),pb=auditNominalOpeningProjectionV1(freeze(b),P);
  if(pa.status!=='complete-reference'||pb.status!=='complete-reference')throw Error('actual native scope rejected');
  expect(pa.snapshot).toMatchObject({projectId:a.project.id,levelId:'level_ground',nativeVersion:4,updatedAt:a.updatedAt});
  expect(pa.snapshot.referenceGeometryKey).not.toBe(pb.snapshot.referenceGeometryKey);
  expect(pa.projectionMm).toEqual({minX:1100,minY:75,maxX:2200,maxY:2140});
  expect(pa.opening).toMatchObject({id:'opening-mart-receiving',hostWallId:'wall-mart-back',nominalWidthMm:1100,heightMm:2200,sillFlMm:0});
  expect(pa.hits.map(h=>[h.fixtureId,h.area.exactMm2]).sort()).toEqual([['fx-mart-receiving-rack','330000'],['fx-mart-stock','157500']]);
  expect(pa.knownIntersectionUnion).toMatchObject({mm2:487500,m2:.4875,exactMm2:'487500',exactM2:'0.4875'});
  expect(pa.knownIntersectionSum).toEqual(pa.knownIntersectionUnion);
  expect(pa.evaluatedFixtureIds).toHaveLength(21);expect(pa.unknownFixtures).toEqual([]);
  expect(pb.projectionMm).toEqual(pa.projectionMm);expect(pb.hits).toEqual([]);
  expect(pb.knownIntersectionUnion).toMatchObject({mm2:0,m2:0,exactMm2:'0',exactM2:'0'});
  expect(pb.evaluatedFixtureIds).toEqual(pa.evaluatedFixtureIds);
  expect([pa,pb].map(x=>x.actualOperation)).toEqual(['not-assessed','not-assessed']);
  expect(JSON.stringify(a)).toBe(beforeA);expect(JSON.stringify(b)).toBe(beforeB);
 });
 it('B opposing native fronts exact type planning bands 900mm each, closed gap1300, overlap500×1200=0.6sqm, do not treat as safety',()=>{
  const a=source(),b=changed(),before=JSON.stringify(b);
  expect(auditOpposingFrontBandsV1(a,FR)).toMatchObject({status:'not-assessed',reason:'not-opposing-faces'});
  const r=auditOpposingFrontBandsV1(freeze(b),FR);
  if(r.status!=='reference-only')throw Error('B opposing source rejected');
  expect(r.first).toMatchObject({fixtureId:'fx-mart-stock',frontDirection:'+X',declaredFrontClearanceMm:900,declaredSideClearanceMm:100,bandMm:{minX:1000,minY:175,maxX:1900,maxY:1375}});
  expect(r.second).toMatchObject({fixtureId:'fx-mart-receiving-rack',frontDirection:'-X',declaredFrontClearanceMm:900,declaredSideClearanceMm:100,bandMm:{minX:1400,minY:175,maxX:2300,maxY:1675}});
  expect(r.facingGapMm).toBe(1300);expect(r.overlapMm).toEqual({minX:1400,minY:175,maxX:1900,maxY:1375});
  expect(r.simultaneousReferenceOverlap).toMatchObject({mm2:600000,m2:.6,exactMm2:'600000',exactM2:'0.6'});
  expect(r.firstBandAgainstSecondClosed.mm2).toBe(0);expect(r.secondBandAgainstFirstClosed.mm2).toBe(0);
  expect(r.scope).toBe(OPERATIONAL_REFERENCE_SCOPE_V1);expect(r.actualOperation).toBe('not-assessed');expect(r).not.toHaveProperty('severity');expect(r).not.toHaveProperty('safe');
  expect(JSON.stringify(b)).toBe(before);
 });
});
describe('fail-closed/partial operational reference, separate from ordinary validation',()=>{
 it('positive overlap union does not double count a duplicate footprint; edge contact contributes zero',()=>{
  const a=source(),copy={...a.fixtures.find(f=>f.id==='fx-mart-stock')!,id:'extra-static-rect'};
  a.fixtures.push(copy);
  const r=auditNominalOpeningProjectionV1(a,P);
  if(r.status!=='complete-reference')throw Error('source rejected');
  expect(r.hits).toHaveLength(3);expect(r.knownIntersectionUnion.mm2).toBe(487500);expect(r.knownIntersectionSum.mm2).toBe(645000);
  const b=changed();const f=b.fixtures.find(f=>f.id==='fx-mart-stock')!;f.x+=.1; // rotated maxX1100 exactly touches projection
  const t=auditNominalOpeningProjectionV1(b,P);if(t.status!=='complete-reference')throw Error('source rejected');
  expect(t.knownIntersectionUnion.exactMm2).toBe('0');expect(t.hits).toEqual([]);
 });
 it('unsupported rotation/unknown shape/surface rows make coverage partial; never assert complete zero',()=>{
  const b=changed();
  b.fixtures.find(f=>f.id==='fx-mart-stock')!.rotation=45;
  b.fixtures.find(f=>f.id==='fx-mart-receiving-rack')!.shapeKey=undefined;
  b.fixtures.find(f=>f.id==='fx-mart-cart')!.placementMode='surface';
  const r=auditNominalOpeningProjectionV1(b,P);
  if(r.status!=='partial-reference')throw Error('unknown coverage not identified');
  expect(r.unknownFixtures).toEqual([{fixtureId:'fx-mart-cart',reason:'unsupported-fixture-envelope'},{fixtureId:'fx-mart-receiving-rack',reason:'unsupported-fixture-envelope'},{fixtureId:'fx-mart-stock',reason:'unsupported-orientation'}]);
  expect(r.evaluatedFixtureIds).toHaveLength(18);expect(r.actualOperation).toBe('not-assessed');
 });
 it('demolition explicit excluded, generic legacy phase unknown not silently active or excluded',()=>{
  const a=source();a.fixtures.find(f=>f.id==='fx-mart-stock')!.phase='demolish';a.fixtures.find(f=>f.id==='fx-mart-receiving-rack')!.phase=undefined;
  const r=auditNominalOpeningProjectionV1(a,P);if(r.status!=='partial-reference')throw Error('scope rejected');
  expect(r.excludedDemolitionFixtureIds).toEqual(['fx-mart-stock']);expect(r.unknownFixtures).toEqual([{fixtureId:'fx-mart-receiving-rack',reason:'unsupported-fixture-envelope'}]);
  expect(r.knownIntersectionUnion.mm2).toBe(0);
 });
 it('opening/geometry unknown and raw clamp rejected, no inferred nominal projection',()=>{
  const a=source(),opening=a.openings.find(o=>o.id===P.openingId)!;
  expect(auditNominalOpeningProjectionV1(a,{...P,openingId:'missing'})).toMatchObject({status:'not-assessed',reason:'unknown-opening'});
  expect(auditNominalOpeningProjectionV1(a,{...P,toward:'negative-normal'})).toMatchObject({status:'not-assessed',reason:'projection-outside-footprint'});
  expect(auditNominalOpeningProjectionV1(a,{...P,toward:'unknown'} as unknown as OperationalProjectionRequestV1)).toMatchObject({status:'not-assessed',reason:'unsupported-projection'});
  expect(auditNominalOpeningProjectionV1(a,{...P,depthMm:10000})).toMatchObject({status:'not-assessed',reason:'projection-outside-footprint'});
  opening.offset=.1;expect(auditNominalOpeningProjectionV1(a,P)).toMatchObject({status:'not-assessed',reason:'raw-opening-clamped'});
  opening.offset=1.65;opening.operation='swing-in';expect(auditNominalOpeningProjectionV1(a,P)).toMatchObject({status:'not-assessed',reason:'unsupported-opening'});
  opening.operation='sliding';opening.leafCount=undefined;expect(auditNominalOpeningProjectionV1(a,P)).toMatchObject({status:'not-assessed',reason:'unsupported-opening'});
 });
 it('nonrectangular footprint, duplicate id, wrong level and noncardinal front unresolved',()=>{
  const a=source();a.project.footprint!.base.regions[0].outer.points[2].x=10.7;
  expect(auditNominalOpeningProjectionV1(a,P)).toMatchObject({status:'not-assessed',reason:'unsupported-footprint'});
  const b=changed();b.fixtures.push({...b.fixtures[0]});
  expect(auditNominalOpeningProjectionV1(b,P)).toMatchObject({status:'not-assessed',reason:'ambiguous-id'});
  expect(auditOpposingFrontBandsV1(changed(),{...FR,levelId:'other'})).toMatchObject({status:'not-assessed',reason:'unknown-level'});
  const c=changed();c.fixtures.find(f=>f.id===FR.first.fixtureId)!.rotation=30;
  expect(auditOpposingFrontBandsV1(c,FR)).toMatchObject({status:'not-assessed',reason:'unsupported-orientation'});
 });
 it('unknown direction/mismatched asset/type/unconfirmed dimensions or clearances fail closed',()=>{
  const a=changed();
  expect(auditOpposingFrontBandsV1(a,{...FR,first:{...FR.first,basis:'unknown'}} as unknown as OperationalFrontRequestV1)).toMatchObject({status:'not-assessed',reason:'unknown-front-basis'});
  expect(auditOpposingFrontBandsV1(a,{...FR,first:{...FR.first,revision:'0.0.0'}})).toMatchObject({status:'not-assessed',reason:'native-reference-mismatch'});
  const f=a.fixtures.find(f=>f.id===FR.first.fixtureId)!,t=a.fixtureTypes.find(t=>t.id===f.fixtureTypeId)!;
  f.fixtureTypeId='unknown';expect(auditOpposingFrontBandsV1(a,FR)).toMatchObject({status:'not-assessed',reason:'unknown-fixture-type'});f.fixtureTypeId=t.id;
  f.width+=.001;expect(auditOpposingFrontBandsV1(a,FR)).toMatchObject({status:'not-assessed',reason:'type-dimension-mismatch'});f.width=t.width;
  t.sideClearance=NaN;expect(auditOpposingFrontBandsV1(a,FR)).toMatchObject({status:'not-assessed',reason:'unknown-clearance'});t.sideClearance=.1;
  const asset=a.assets.find(a=>a.id===t.assetModelId)!;asset.byteLength++;expect(auditOpposingFrontBandsV1(a,FR)).toMatchObject({status:'not-assessed',reason:'native-reference-mismatch'});
 });
 it('explicit zero generic front value is only zero reference band, not a safe judgement',()=>{
  const b=changed();const f=b.fixtures.find(f=>f.id===FR.first.fixtureId)!;b.fixtureTypes.find(t=>t.id===f.fixtureTypeId)!.frontClearance=0;
  const r=auditOpposingFrontBandsV1(b,FR);if(r.status!=='reference-only')throw Error('explicit zero source rejected');
  expect(r.first.declaredFrontClearanceMm).toBe(0);expect(r.simultaneousReferenceOverlap.exactMm2).toBe('0');expect(r.actualOperation).toBe('not-assessed');
 });
 it('unsupported source precision is partial; preserve 0.005mm derived edges without rounding source',()=>{
  const b=changed();const f=b.fixtures.find(f=>f.id==='fx-mart-stock')!;
  f.x+=.000001;const r=auditNominalOpeningProjectionV1(b,P);if(r.status!=='partial-reference')throw Error('precision rounded');
  expect(r.unknownFixtures).toContainEqual({fixtureId:f.id,reason:'unsupported-fixture-envelope'});
  const a=source(),s=a.fixtures.find(f=>f.id==='fx-mart-stock')!;s.x=.90001;s.width=.19999; // max 1100.00, valid grid
  const t=auditNominalOpeningProjectionV1(a,P);if(t.status!=='complete-reference')throw Error('0.01mm input rejected');expect(t.hits.some(x=>x.fixtureId===s.id)).toBe(false);
 });
});
