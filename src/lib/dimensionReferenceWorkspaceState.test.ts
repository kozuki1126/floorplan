import {describe,it,expect} from 'vitest';
import {buildBusinessSampleDocument} from './businessSampleDocument';
import {exportDimensionReferenceSidecar} from './dimensionReferenceSidecar';
import {blankReferenceDraft,entryFromDraft,pilotDraft,draftAtComparison,draftFromEntry,eligibleComparisonFixtures,nextReferenceId,referenceVersionForEntries,referenceVersionFromFile,pushReferenceVersion,undoReferenceVersion,referenceDocumentMatches} from './dimensionReferenceWorkspaceState';
import bakeryText from '../../assets/samples/business-samples-linked.json?raw';
import treText from '../../assets/samples/bakery-tre-nb-width-trial.json?raw';
const bakery=()=>buildBusinessSampleDocument(JSON.parse(bakeryText).scenes.find((s:{id:string})=>s.id==='bakery')).document;
const tre=()=>buildBusinessSampleDocument(JSON.parse(treText)).document;
const value=<T>(r:{ok:true;value:T}|{ok:false;reason:string})=>{if(!r.ok)throw Error(r.reason);return r.value;};
describe('isolated dimension reference UI controller',()=>{
 it('starts blank; pilot is draft only and never mutates base',()=>{
  const doc=bakery(),before=JSON.stringify(doc);expect(blankReferenceDraft('level_ground').candidateKey).toBe('');
  const p=pilotDraft(doc,'bw186n')!;expect(p).toMatchObject({candidateKey:'bw186n',xMm:'1200',yMm:'250',rotationDeg:'0',comparisonId:'fixture-bakery-prep'});
  expect(pilotDraft(doc,'to500-sa1208')).toBeNull();expect(JSON.stringify(doc)).toBe(before);
 });
 it('TO pilot needs proper sample, reference frame exact',()=>{
  const doc=tre(),before=JSON.stringify(doc),p=pilotDraft(doc,'to500-sa1208')!,entry=value(entryFromDraft(p,'ref:r1'));
  expect(entry).toMatchObject({candidateKey:'to500-sa1208',xMm:2800,yMm:3000,rotationDeg:0,frameMm:[2750,2975,520,650]});expect(JSON.stringify(doc)).toBe(before);
  expect(draftFromEntry(entry)).toEqual(p);
 });
 it('rejects blank, exponent and non-finite drafts, uses source ID not free dimensions',()=>{
  const d={...blankReferenceDraft('level_ground'),candidateKey:'bw186n' as const};
  for(const x of ['', ' ', '1e3','NaN','Infinity','1,200'])expect(entryFromDraft({...d,xMm:x},'ref:r1')).toEqual({ok:false,reason:'invalid-pose'});
  expect(entryFromDraft({...d,frameEnabled:true,frameW:''},'ref:r1')).toEqual({ok:false,reason:'invalid-frame'});
  expect(entryFromDraft(blankReferenceDraft('level_ground'),'ref:r1')).toEqual({ok:false,reason:'unknown-candidate'});
  expect(value(entryFromDraft({...d,xMm:'-5.25',rotationDeg:'90'},'ref:r1'))).toMatchObject({xMm:-5.25,rotationDeg:90,nearSha256:'f8c2fb9ffb8c729d5935eb13d9dbdb7e9db9c5556b368d2abc17b47bcff6a054'});
 });
 it('eligible comparison excludes stale/foreign/support targets; preset sets position only',()=>{
  const doc=bakery(),base=blankReferenceDraft('level_ground'),copy=eligibleComparisonFixtures(doc,'level_ground');
  expect(copy.some(f=>f.id==='fixture-bakery-prep')).toBe(true);
  expect(draftAtComparison({...base,comparisonId:'missing'},doc)).toEqual({...base,comparisonId:'missing'});
  doc.fixtures.push({...doc.fixtures[0],id:'child',placementMode:'surface',supportFixtureId:'fixture-bakery-prep'});
  expect(eligibleComparisonFixtures(doc,'level_ground').some(f=>f.id==='fixture-bakery-prep')).toBe(false);expect(eligibleComparisonFixtures(doc,'foreign')).toEqual([]);
 });
 it('isolated add/edit/undo/history and valid sidecar import leave normal JSON exact',async()=>{
  const doc=bakery(),raw=JSON.stringify(doc),entry=value(entryFromDraft(pilotDraft(doc,'bw186n')!,'ref:r1'));
  const empty=value(await referenceVersionForEntries(raw,doc,[])),added=value(await referenceVersionForEntries(raw,doc,[entry])),moved=value(await referenceVersionForEntries(raw,doc,[{...entry,xMm:1300}]));
  let h=pushReferenceVersion([],empty);h=pushReferenceVersion(h,added);h=pushReferenceVersion(h,moved);expect(h).toHaveLength(3);expect(nextReferenceId(added.sidecar.entries)).toBe('ref:r2');
  h=undoReferenceVersion(h);expect(h.at(-1)!.sidecar.entries[0].xMm).toBe(1200);expect(pushReferenceVersion(h,added)).toBe(h);
  const downloaded=value(await exportDimensionReferenceSidecar(added.sidecar,raw,doc));
  const imported=value(await referenceVersionFromFile(downloaded,raw,doc));expect(imported.sidecar).toEqual(added.sidecar);expect(raw).toBe(JSON.stringify(doc));
  const bad={...doc,project:{...doc.project,name:'別図面'}};expect(referenceDocumentMatches(raw,bad)).toBe(false);expect(await referenceVersionFromFile(downloaded,JSON.stringify(bad),bad)).toEqual({ok:false,reason:'base-mismatch'});
 });
});
