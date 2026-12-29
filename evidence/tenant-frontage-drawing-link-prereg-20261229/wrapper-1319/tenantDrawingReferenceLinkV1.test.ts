import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {parseDocument} from './storage';
import {captureCanonicalDocument} from './a3RecoveryCanonicalSource';
import {inspectTenantDrawingReferenceLinkV1,buildTenantDrawingReferencePacketV1,type TenantDrawingReferenceSelection,type TenantDrawingReferenceWitness} from './tenantDrawingReferenceLinkV1';
const load=(name='atelier-facility')=>{const d=parseDocument(readFileSync('assets/samples/fictional-projects/'+name+'.floorplan.json','utf8'));if(!d)throw Error('native parse HOLD');return d;};
const selection=():TenantDrawingReferenceSelection=>({projectId:'fiction-atelier-facility-reference-v1',tenantId:'tenant-atelier',levelId:'level_ground',edgeId:'atelier-e2',layoutId:'frontage-atelier',frontWallId:'wall-atelier-front',pairs:[{openingId:'opening-atelier-entry',frontageElementId:'atelier-entry-concept'},{openingId:'opening-atelier-left-glass',frontageElementId:'atelier-glass-left'},{openingId:'opening-atelier-right-glass',frontageElementId:'atelier-glass-right'}]});
describe('tenant primary opening frontage linked reference source-only pilot',()=>{
 it('maps explicit reverse-directed station by source IDs, retains wall ownership and rights unknown',()=>{
  const d=load(),before=captureCanonicalDocument(d),r=inspectTenantDrawingReferenceLinkV1(d,selection());expect(r.ok).toBe(true);if(!r.ok)throw Error(r.issue);
  expect(r.pairs.map(x=>[x.openingMark,x.frontageMark,x.stationStartMm,x.stationEndMm,x.bottomFlMm,x.topFlMm])).toEqual([['W02','E01','300','2700','200','2250'],['P01','E02','3000','5400','0','2250'],['W01','E03','5700','8100','200','2250']]);
  expect(r.pairs.every(x=>x.numericReferenceOnly&&!x.physicalLink&&!x.ownershipConfirmed)).toBe(true);
  expect(r).toMatchObject({edgeOwnerSource:'shared',wallOwnershipConfirmed:false,workRightsConfirmed:false,physicalDatumConfirmed:false,wallNominalHalfThicknessMm:'60',buildingFL0Mm:'4200',heightLimitUnknownCount:1,utilityUnknownCount:1,physicalAdmission:false,referencePacketComplete:false});
  expect(r.unmatchedOpeningIds).toEqual([{id:'opening-atelier-stock',mark:'D01'}]);expect(r.unmatchedConceptIds).toEqual([{id:'atelier-sign-concept',mark:'E04',kind:'sign'}]);expect(captureCanonicalDocument(d)).toEqual(before);
 });
 it('rejects swapped left/right mapping, never nearest matching',()=>{
  const d=load(),s=selection();s.pairs=[s.pairs[0]!,{openingId:'opening-atelier-left-glass',frontageElementId:'atelier-glass-right'},{openingId:'opening-atelier-right-glass',frontageElementId:'atelier-glass-left'}];
  expect(inspectTenantDrawingReferenceLinkV1(d,s)).toMatchObject({ok:false,issue:'numeric-station-or-fl-mismatch'});
 });
 it('rejects missing or duplicate explicit mapping and sign substituted for entrance',()=>{
  const d=load(),s=selection();s.pairs=s.pairs.slice(0,2);expect(inspectTenantDrawingReferenceLinkV1(d,s).ok).toBe(false);
  const dup=selection();dup.pairs=[dup.pairs[0]!,dup.pairs[0]!,dup.pairs[2]!];expect(inspectTenantDrawingReferenceLinkV1(d,dup)).toMatchObject({ok:false,issue:'explicit-pair-roster-hold'});
  const bad=selection();bad.pairs=[{openingId:'opening-atelier-entry',frontageElementId:'atelier-sign-concept'},bad.pairs[1]!,bad.pairs[2]!];expect(inspectTenantDrawingReferenceLinkV1(d,bad)).toMatchObject({ok:false,issue:'pair-kind-hold'});
 });
 it('rejects shifted wall or decimal-millimetre source difference without rounding it away',()=>{
  const d=load(),w=d.walls.find(w=>w.id==='wall-atelier-front')!;w.start.y+=.0001;w.end.y+=.0001;
  expect(inspectTenantDrawingReferenceLinkV1(d,selection())).toMatchObject({ok:false,issue:'numeric-wall-edge-coincidence-hold'});
  const e=load();e.openings.find(x=>x.id==='opening-atelier-entry')!.width+=.0001;
  expect(inspectTenantDrawingReferenceLinkV1(e,selection())).toMatchObject({ok:false,issue:'numeric-station-or-fl-mismatch'});
 });
 it('does not promote unknown edge owner or wrong frontage selection to approved source',()=>{
  const d=load();d.project.tenantContext!.edges.find(x=>x.id==='atelier-e2')!.owner='unknown';expect(inspectTenantDrawingReferenceLinkV1(d,selection()).ok).toBe(false);
  const s=selection();s.edgeId='atelier-e0';expect(inspectTenantDrawingReferenceLinkV1(load(),s)).toMatchObject({ok:false,issue:'tenant-selection-hold'});
 });
 it('standalone bakery remains not-applicable; no generic or ordinary export mutation',()=>{
  const d=load('mugi-xfx-off'),before=captureCanonicalDocument(d);expect(inspectTenantDrawingReferenceLinkV1(d,selection())).toMatchObject({ok:false,issue:'standalone-not-applicable'});expect(captureCanonicalDocument(d)).toEqual(before);
 });
 it('missing actual E01/L01 measurement witness fails closed without any packet or SVG',async()=>{
  const d=load(),before=captureCanonicalDocument(d),r=await buildTenantDrawingReferencePacketV1(d,selection(),null);expect(r).toMatchObject({ok:false,issue:'frontage-and-lease-actual-witness-required',referencePacketComplete:false,publicExport:false});expect(Object.hasOwn(r,'files')).toBe(false);expect(Object.hasOwn(r,'manifest')).toBe(false);expect(captureCanonicalDocument(d)).toEqual(before);
 });
 it('cannot forge actual admission using a syntactically plausible unverified receipt',async()=>{
  const d=load(),s=selection(),before=captureCanonicalDocument(d);
  const witness:TenantDrawingReferenceWitness={profile:'private-reference-source-raster-witness-v1',sourceDocumentSHA256:'e6ef6fea421e53931b98c337ebdab44b599c2ebeaacd1074ecf62f44a02e6bbc',tenantId:s.tenantId,levelId:s.levelId,edgeId:s.edgeId,layoutId:s.layoutId,frontage:{svgSHA256:'1'.repeat(64),receiptSHA256:'2'.repeat(64),actualGlyphAndScaleReferencePass:true},lease:{svgSHA256:'3'.repeat(64),receiptSHA256:'4'.repeat(64),actualGlyphAndScaleReferencePass:true},permitReceiptSHA256:'5'.repeat(64)};
  const r=await buildTenantDrawingReferencePacketV1(d,s,witness);expect(r).toMatchObject({ok:false,issue:'reference-measurement-not-admitted',referencePacketComplete:false,publicExport:false});expect(Object.hasOwn(r,'files')).toBe(false);expect(Object.hasOwn(r,'manifest')).toBe(false);expect(captureCanonicalDocument(d)).toEqual(before);
 });
});
