import {describe,it,expect} from 'vitest';
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import JSZip from 'jszip';
import type {FloorplanDocument} from '../types';
import {buildPlanSvg} from './planSvg';
import {buildPlanSvg as candidateNormal,observeDenseSetPrimaryV1,DENSE_SET_ZONE_HOLD_V1} from './planSvgDenseDrawingSetV1.generated';
import {prepareOrdinaryDenseDrawingSetV1} from './ordinaryDenseDrawingSetV1';
import {canonicalDocumentJson} from './a3RecoveryCanonicalSource';
import {prepareHibikiHierarchyReferenceV1} from './hibikiHierarchyReferenceV1';

const H=(x:string|Uint8Array)=>createHash('sha256').update(x).digest('hex');
const raw=(path:string,sha:string)=>{const b=readFileSync(path);expect(H(b)).toBe(sha);return JSON.parse(b.toString()) as FloorplanDocument;};
const archiveRoot='/tmp/hibiki-h1-private-export-v1-1490-actual';
const samples=[
 [archiveRoot+'/ordinary-native.json','4f75a0c03c8c32809a973ccb5f258bdc26f847709778c1661032c82e2081839c'],
 ['/tmp/mrs060-oriented-sample-candidate-v1/hibiki-mrs060-orientation-v1.floorplan.json','e74d351c967085b28ee04e85a617aaa0640c93e35276dad8a643eb388703bf2f'],
 ['/tmp/hr120bt-hibiki-b1-native-actual-archive-v1/hibiki-mrs060-hr120bt-orientation-v2.floorplan.json','f5274f5a457b04b7b70ccdb167a4721e80625dc292ddc6198e426c721e756be7'],
 ['/tmp/sar350tvc-hibiki-b2-native-worker-actual-archive-v1/hibiki-mrs060-hr120bt-sar350tvc-orientation-v3.floorplan.json','505e0d131affad65c38056d081c84d64799442edd479c6aed32bd8d9348544ca'],
] as const;
const normals=[
 ['/tmp/jwe400-east34-b1-native-worker-actual-v1/output/east34-B-native.json','ccd236bb998c9998500e4eb042a3c08a1dd71d03bc3c26bd1968ba57137b402d'],
 ['/tmp/hr120bt-mugi-native-worker-actual-v1/output/mugi-B-native.json','5505e1c16bf0edde73fce80f63c37664fa033d644b1f292ca3a15c2d44d60846'],
 ['/tmp/yoru-hierarchy-private-v1-compact1470-actual/ordinary-native.json','e85f66ab7ce5a68e66d261b12add0f8e51218c124f46802ed3e9bf2cdfc871f1'],
 ['/workspace/scratch/ccdb7c42ce26/floorplan-restored/evidence/fictional-retail-tenant-convenience-20261227/localmart.floorplan.json','c386f9cf7ae453360be704bf6ed663dd489e4d9380c2030c9fa6ed41715988c0'],
 ['/workspace/scratch/ccdb7c42ce26/floorplan-restored/evidence/fictional-retail-tenant-convenience-20261227/atelier-v2.floorplan.json','c7090c33818523224691d958ac35ee2972c59787b3f989f8af724aca05d6eb17'],
 ['/tmp/floorpoint-coverage-shiori-native.json','19af52d43eafdd823fb705c86f57bf4bd0a8bde8314811933e0cb625a7f526bc'],
] as const;
describe('separate dense drawing set; never a single-sheet replacement',()=>{
 for(const [path,sha] of samples) for(const mode of ['jis','fit'] as const){
  it('fresh complete page index and exact row lineage '+sha.slice(0,8)+' '+mode,async()=>{
   const doc=raw(path,sha),before=canonicalDocumentJson(doc),opt={levelId:'level_ground',drawingScaleMode:mode,respectLayerVisibility:false};
   expect(()=>buildPlanSvg(doc,opt)).toThrow(DENSE_SET_ZONE_HOLD_V1);
   expect(()=>candidateNormal(doc,opt)).toThrow(DENSE_SET_ZONE_HOLD_V1);
   const observed=observeDenseSetPrimaryV1(doc,'level_ground',mode);expect(observed).not.toBeNull();
   const out=await prepareOrdinaryDenseDrawingSetV1(doc,'level_ground',mode,()=>true);
   expect(out).toMatchObject({ok:true,mimeType:'application/zip',pageSetComplete:true,visualAdmission:false,jisCertification:false});
   if(!out.ok||!observed)throw Error('separate set held '+(!out.ok?out.issue:'observation'));
   expect(out.manifest.source.documentSHA256).toBe(H(before));
   expect(out.manifest.counts).toEqual({nativeZones:9,nativeOpenings:7,derivedOpeningReferences:0});
   expect(out.manifest.rows.map(r=>r.sourceId)).toEqual([...doc.zones,...doc.openings].map(o=>o.id));
   expect(out.manifest.rows.map(r=>r.source.name)).toEqual([...doc.zones,...doc.openings].map(o=>o.name));
   expect(out.manifest.rows.every(r=>r.displayCells.every(c=>c.lines.join('')===c.value))).toBe(true);
   expect(observed.openings.map(o=>o.mark)).toEqual(['D01','D02','W01','W02','D03','P01','P02']);
   for(const z of observed.zones){
    const row=out.manifest.rows.find(r=>r.rowId===z.rowId)!;
    expect(row.primaryRow).toEqual(z);expect(row.source).toMatchObject({name:z.name,kind:z.kind,widthM:z.widthM,depthM:z.depthM,areaM2:z.areaM2});
    expect(row.displayCells[1]!.value.startsWith(z.name)).toBe(true);
    if(!z.labelPresent)expect(row.displayCells[1]!.value).toContain('平面札なし・原点');
   }
   for(const o of observed.openings){
    const row=out.manifest.rows.find(r=>r.rowId===o.rowId)!;
    expect(row.primaryRow).toEqual(o);expect(row.source).toMatchObject({name:o.name,kind:o.kind,widthM:o.widthM,heightM:o.heightM,offsetM:o.offsetM,sillHeightM:o.sillM,hostWallId:o.hostWallId,operation:o.operation,handing:o.handing});
    expect(row.displayCells[1]!.value).toBe(o.mark+' '+o.name);expect(row.displayCells[7]!.value.startsWith(o.ordinaryOperation+' / ')).toBe(true);
   }
   expect(out.manifest.missingPlanLabels).toEqual(observed.zones.filter(z=>!z.labelPresent).map(z=>({rowId:z.rowId,number:z.number,xM:z.xM,yM:z.yM})));
   if(mode==='jis')expect(out.manifest.missingPlanLabels.some(z=>z.number===6)).toBe(true);
   const zip=await JSZip.loadAsync(out.archive,{checkCRC32:true});
   expect(Object.keys(zip.files)).toEqual(['README.txt','manifest.json',...out.manifest.pageIndex.map(p=>p.path)]);
   expect(out.manifest.pageIndex.map(p=>p.page)).toEqual(out.manifest.pageIndex.map((_,i)=>i+1));
   expect(out.manifest.pageIndex[0]!.number).toBe('FP-01');
   expect(out.manifest.pageIndex[0]!.scale).toBe(mode==='jis'?'1:100':'NTS');
   expect(out.manifest.pageIndex.slice(1).every(p=>p.scale==='NTS')).toBe(true);
   expect(out.manifest.pageIndex.flatMap(p=>p.rowIds)).toEqual(out.manifest.rows.map(r=>r.rowId));
   for(const p of out.manifest.pageIndex){
    const b=await zip.file(p.path)!.async('uint8array'),svg=new TextDecoder().decode(b);
    expect(H(b)).toBe(p.sha256);expect(b.length).toBe(p.bytes);
    expect(svg).toContain('width="420mm"');expect(svg).toContain('height="297mm"');
    expect(svg).toContain(out.manifest.source.documentSHA256);
    if(p.kind==='primary'){
     expect(svg.startsWith(observed.commonPrefix+'\n')).toBe(true);
     expect(svg).toContain('data-role="phase-legend"');expect(svg).toContain('初期検討用図面（施工・申請用途不可）');
     expect(svg).toContain('垂直動線・天井：原本登録なし');
     for(const other of out.manifest.pageIndex.slice(1))expect(svg).toContain(other.number);
    }else{
     expect(svg).toContain('data-primary-page-required="true"');expect(svg).not.toContain('A-01 未生成');
     expect(svg).toContain('施工・申請用途不可');
    }
   }
   const again=await prepareOrdinaryDenseDrawingSetV1(doc,'level_ground',mode,()=>true);
   expect(again.ok).toBe(true);if(again.ok)expect(again.archive).toEqual(out.archive);
   if(process.env.DENSE_SET_OUT){
    writeFileSync(join(process.env.DENSE_SET_OUT,sha+'-'+mode+'.zip'),out.archive,{flag:'wx'});
    writeFileSync(join(process.env.DENSE_SET_OUT,sha+'-'+mode+'.prefix.svg.txt'),observed.commonPrefix,{flag:'wx'});
   }
   expect(canonicalDocumentJson(doc)).toBe(before);
   expect(()=>buildPlanSvg(doc,opt)).toThrow(DENSE_SET_ZONE_HOLD_V1);
  });
 }
 it('historical H1 binary exact only for original; B1/B2/B3 still refused',async()=>{
  const base=readFileSync(archiveRoot+'/fresh-v4-reference.zip'),expected=readFileSync(archiveRoot+'/private-h1-reference.zip');
  expect(H(base)).toBe('2010d485702431db18f1bedbd1bd6eff8dc7d4a1ed61e73a676cab279efe30f3');
  expect(H(expected)).toBe('a51addebcabdf2d35fc3029cf4c19efaea8938954bba655a6efcf737887b67c5');
  const [original,...others]=samples.map(([p,h])=>raw(p,h));
  const a=await prepareHibikiHierarchyReferenceV1(new Uint8Array(base),canonicalDocumentJson(original!),true);
  expect(a.ok).toBe(true);if(a.ok)expect(Buffer.from(a.archive)).toEqual(expected);
  for(const d of others)expect(await prepareHibikiHierarchyReferenceV1(new Uint8Array(base),canonicalDocumentJson(d),true)).toMatchObject({ok:false,issue:'source-authority-hold'});
 });
 it('non-dense documented source controls keep exact ordinary SVG JIS/fit bytes, or exact existing error if already held',()=>{
  let success=0;
  for(const [path,sha] of normals){
   const doc=raw(path,sha);
   for(const mode of ['jis','fit'] as const){
    const opt={levelId:doc.levels[0]!.id,drawingScaleMode:mode,respectLayerVisibility:false};
    const output=(fn:typeof buildPlanSvg)=>{try{return {svg:fn(doc,opt),hold:null}}catch(e){return {svg:null,hold:e instanceof Error?e.message:String(e)}}};
    const a=output(buildPlanSvg),b=output(candidateNormal);
    expect(b).toEqual(a);if(a.svg)success++;
   }
  }
  expect(success).toBeGreaterThanOrEqual(4);
 });
 it('no fallback on successful ordinary sample, cancellation or unsupported scope',async()=>{
  const [p,h]=normals[0],normal=raw(p,h);
  expect(await prepareOrdinaryDenseDrawingSetV1(normal,normal.levels[0]!.id,'jis',()=>true)).toMatchObject({ok:false,issue:'ordinary-single-sheet-not-held'});
  const [bp,bh]=samples[3],doc=raw(bp,bh);
  expect(await prepareOrdinaryDenseDrawingSetV1(doc,'level_ground','jis',()=>false)).toMatchObject({ok:false,issue:'stale-source'});
  let calls=0;expect(await prepareOrdinaryDenseDrawingSetV1(doc,'level_ground','jis',()=>++calls<3)).toMatchObject({ok:false});
  expect(await prepareOrdinaryDenseDrawingSetV1({...doc,underlays:[{}]} as unknown as FloorplanDocument,'level_ground','jis',()=>true)).toMatchObject({ok:false});
 });
});
