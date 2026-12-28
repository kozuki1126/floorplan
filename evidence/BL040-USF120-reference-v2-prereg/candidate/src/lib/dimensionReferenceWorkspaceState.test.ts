import {describe,it,expect} from 'vitest';
import {buildBusinessSampleDocument} from './businessSampleDocument';
import {parseDocument} from './storage';
import {exportDimensionReferenceSidecar} from './dimensionReferenceSidecar';
import {blankReferenceDraft,entryFromDraft,pilotDraft,draftAtComparison,draftFromEntry,eligibleComparisonFixtures,nextReferenceId,referenceVersionForEntries,referenceVersionFromFile,pushReferenceVersion,undoReferenceVersion,referenceDocumentMatches} from './dimensionReferenceWorkspaceState';
import bakeryText from '../../assets/samples/business-samples-linked.json?raw';
import treText from '../../assets/samples/bakery-tre-nb-width-trial.json?raw';
import hrText from '../../assets/samples/ramen-hr120bt-cold-access-trial.json?raw';
import mrsManifest0 from '../../assets/samples/convenience-open-chilled-trial.json?raw';
import mrsManifest1 from '../../assets/samples/convenience-board-gondola-trial.json?raw';
import mrsManifest2 from '../../assets/samples/convenience-mrs060-closed-freezer-trial.json?raw';
import mrsManifest3 from '../../assets/samples/mini-super-mpr3-receiving-trial.json?raw';
import mrsManifest4 from '../../assets/samples/mini-super-rcs612n-bagging-trial.json?raw';
import mrsManifest5 from '../../assets/samples/mini-super-sar-es90fu-island-trial.json?raw';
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
 it('HR pilot is explicit input only, guarded by real source lineage and exact old fixture placement',()=>{
  const doc=parseDocument(JSON.stringify(buildBusinessSampleDocument(JSON.parse(hrText)).document))!;
  const before=JSON.stringify(doc),p=pilotDraft(doc,'hr120b3')!;
  expect(doc.project.planningReference?.origin.sourceVersion).toBe('manifest-v1-fnv32-c1fb556d-7864');
  expect(p).toMatchObject({candidateKey:'hr120b3',comparisonId:'fixture-ramen-hr120bt-cold-access-trial-fridge',xMm:'250',yMm:'2100',rotationDeg:'0',frameEnabled:true,frameX:'200',frameY:'2050',frameW:'1400',frameD:'750'});
  expect(value(entryFromDraft(p,'ref:r1'))).toMatchObject({candidateKey:'hr120b3',nearSha256:'b2f688dcf495dad59ec294c2b1170a976dc2bd3670deb1980c1e6ba090c6719c',comparisonFixtureId:p.comparisonId,frameMm:[200,2050,1400,750]});
  expect(JSON.stringify(doc)).toBe(before);expect(pilotDraft(bakery(),'hr120b3')).toBeNull();expect(pilotDraft(tre(),'hr120b3')).toBeNull();
  const doc2=structuredClone(doc);doc2.fixtures.find(f=>f.id===p.comparisonId)!.x+=.001;expect(pilotDraft(doc2,'hr120b3')).toBeNull();
  const doc3=structuredClone(doc);doc3.project.planningReference=undefined;expect(pilotDraft(doc3,'hr120b3')).toBeNull();
  const doc4=parseDocument(JSON.stringify(buildBusinessSampleDocument(JSON.parse(hrText)).document))!;doc4.fixtures.find(f=>f.id===p.comparisonId)!.model='HR-120B3';expect(pilotDraft(doc4,'hr120b3')).toBeNull();
 });
 it('MRS pilot draft only on all eight exact original reservations; stale and altered source fail closed',async()=>{
  const manifests=[...JSON.parse(bakeryText).scenes.filter((m:{id:string})=>['convenience','mini-super'].includes(m.id)),...([mrsManifest0,mrsManifest1,mrsManifest2,mrsManifest3,mrsManifest4,mrsManifest5].map(x=>JSON.parse(x)))];
  expect(manifests).toHaveLength(8);
  for(const manifest of manifests){
   const doc=parseDocument(JSON.stringify(buildBusinessSampleDocument(manifest).document))!,before=JSON.stringify(doc),p=pilotDraft(doc,'mrs180fwtr2');expect(p).not.toBeNull();if(!p)throw Error(manifest.id);
   const cvs=manifest.id.startsWith('convenience');
   expect(p).toMatchObject(cvs?{candidateKey:'mrs180fwtr2',xMm:'10425',yMm:'3878.25',rotationDeg:'90',comparisonId:'',frameX:'10900',frameY:'2550',frameW:'850',frameD:'3400'}:{candidateKey:'mrs180fwtr2',xMm:'14800',yMm:'4178.25',rotationDeg:'0',comparisonId:'',frameX:'13800',frameY:'4050',frameW:'3800',frameD:'1000'});
   const e=value(entryFromDraft(p,'ref:r1')),version=value(await referenceVersionForEntries(before,doc,[e]));
   version.measured[0].frame!.sizeResidualMm.forEach((n,i)=>expect(n).toBeCloseTo((cvs?[106.5,1600]:[2000,256.5])[i],6));
   expect(version.measured[0].fulfillment).toBe(false);expect(JSON.stringify(doc)).toBe(before);
   const changed=structuredClone(doc);changed.fixtures[0].x+=.001;expect(pilotDraft(changed,'mrs180fwtr2')).toBeNull();
   const changedRect=structuredClone(doc);const pr=changedRect.project.planningReference!;changedRect.project.planningReference={...pr,gaps:pr.gaps.map(g=>g.key===(cvs?'freezer':'frozen')?{...g,rectMm:[g.rectMm![0],g.rectMm![1],g.rectMm![2]+1,g.rectMm![3]] as const}:g)};expect(pilotDraft(changedRect,'mrs180fwtr2')).toBeNull();
  }
  expect(pilotDraft(bakery(),'mrs180fwtr2')).toBeNull();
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


describe('USF pilot uses only the eight exact original BL040 frames; no new fixture or required quantity',()=>{
 it('reuses source gate, shows 90° CVS vs 0° mini closed/open reference arithmetic without changing MRS pilot',async()=>{
  const manifests=[...JSON.parse(bakeryText).scenes.filter((m:{id:string})=>['convenience','mini-super'].includes(m.id)),...([mrsManifest0,mrsManifest1,mrsManifest2,mrsManifest3,mrsManifest4,mrsManifest5].map(x=>JSON.parse(x)))];expect(manifests).toHaveLength(8);
  for(const manifest of manifests){
   const doc=parseDocument(JSON.stringify(buildBusinessSampleDocument(manifest).document))!,before=JSON.stringify(doc),old=pilotDraft(doc,'mrs180fwtr2')!,p=pilotDraft(doc,'usf120at3');expect(p).not.toBeNull();if(!p)throw Error(manifest.id);
   const cvs=manifest.id.startsWith('convenience');
   expect(old).toMatchObject(cvs?{candidateKey:'mrs180fwtr2',xMm:'10425',yMm:'3878.25',rotationDeg:'90'}:{candidateKey:'mrs180fwtr2',xMm:'14800',yMm:'4178.25',rotationDeg:'0'});
   expect(p).toMatchObject(cvs?{candidateKey:'usf120at3',xMm:'10725',yMm:'3882.5',rotationDeg:'90',comparisonId:'',frameX:'10900',frameY:'2550',frameW:'850',frameD:'3400'}:{candidateKey:'usf120at3',xMm:'15100',yMm:'4182.5',rotationDeg:'0',comparisonId:'',frameX:'13800',frameY:'4050',frameW:'3800',frameD:'1000'});
   const e=value(entryFromDraft(p,'ref:usf')),version=value(await referenceVersionForEntries(before,doc,[e])),m=version.measured[0];
   m.frame!.sizeResidualMm.forEach((n,i)=>expect(n).toBeCloseTo((cvs?[115,2200]:[2600,265])[i],6));expect(m.sourceOpenEnvelopeArithmetic?.frameResidualMm).toEqual(cvs?[-396,2178]:[2578,-246]);
   expect(m.fulfillment).toBe(false);expect(m.defaultExport).toBe(false);expect(JSON.stringify(doc)).toBe(before);expect(pilotDraft(doc,'mrs180fwtr2')).toEqual(old);
   const changed=structuredClone(doc);changed.fixtures[0].x+=.001;expect(pilotDraft(changed,'usf120at3')).toBeNull();
   const changedRect=structuredClone(doc);const pr=changedRect.project.planningReference!;changedRect.project.planningReference={...pr,gaps:pr.gaps.map(g=>g.key===(cvs?'freezer':'frozen')?{...g,rectMm:[g.rectMm![0],g.rectMm![1],g.rectMm![2]+1,g.rectMm![3]] as const}:g)};expect(pilotDraft(changedRect,'usf120at3')).toBeNull();
  }
  expect(pilotDraft(bakery(),'usf120at3')).toBeNull();
 });
});
