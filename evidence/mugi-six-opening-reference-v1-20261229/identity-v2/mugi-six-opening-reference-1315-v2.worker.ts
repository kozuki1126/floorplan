import {it,expect} from 'vitest';
import {readFileSync,writeFileSync,mkdirSync,existsSync,readdirSync,lstatSync,renameSync} from 'node:fs';
import {join,relative,resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {parseDocument} from '../src/lib/storage';
import type {FloorplanDocument} from '../src/types';
import {captureCanonicalDocument,canonicalDocumentJson} from '../src/lib/a3RecoveryCanonicalSource';
import {walkthroughSourceCanonicalV1} from '../src/lib/walkthroughPlanV1';
import {buildMugiSixOpeningReferenceV1} from '../src/lib/mugiSixOpeningReferenceV1';
const H=(b:Buffer|string|Uint8Array)=>createHash('sha256').update(b).digest('hex');
const root=process.cwd(),out=process.env.FP_MUGI_SIX_OPENING_OUT??'';
const expected=[1315,'4db4fc170a257549aae7d72bcd4e991b00876510010f1fd5fe8c70450b758e83'];
const pin=(p:string,h:string)=>{const b=readFileSync(p);expect(H(b)).toBe(h);return b};
const record=(b:Buffer|string)=>({bytes:Buffer.byteLength(b),sha256:H(b)});
const source='/tmp/mugi-compact-zone-reference-1315-source-actual/cases/mugi/B.svg';
const native='/tmp/mugi-current1255-cad-w5-1303-native/parsed.json';
const canonical='/tmp/mugi-current1255-cad-w5-1303-native/canonical.json';
const priorPng='/tmp/mugi-compact-zone-reference-1315-raster-actual/mugi/B.png';
const fosZip='/tmp/opening-pair-private-zip-actual-1314-v3/atomic-archives/fos6/opening-pair-reference.zip';
const fosOrdinary='/tmp/opening-location-panel-actual-quarter1309/atomic-pairs/fos6/ordinary-A0/ordinary-plan.svg';
const mugiOrdinary='/tmp/mugi-current1255-cad-w5-1303-native/plan.svg';
const marks=['D01','W01','W02','D02','W03','P01'];
const expectedMM=[['2200','2300','4850','0'],['2500','2000','1700','450'],['2500','2000','7900','450'],['1200','2200','2400','0'],['3000','1400','2600','950'],['1400','2200','7950','0']];
function inventory(){
 const paths:string[]=[];const walk=(p:string)=>{for(const e of readdirSync(p)){const f=join(p,e),s=lstatSync(f);expect(s.isSymbolicLink()).toBe(false);if(s.isDirectory())walk(f);else{expect(s.isFile()).toBe(true);expect(s.nlink).toBe(1);paths.push(f);}}};walk(join(root,'src'));
 const h=createHash('sha256');for(const f of paths.sort()){const b=readFileSync(f);h.update(relative(root,f)+'\0'+b.length+'\0'+H(b)+'\n');}return [paths.length,h.digest('hex')];
}
it('six opening reference primary and detail sealed together; exact MUGI source and FOS old five ZIP unchanged',async()=>{
 expect(out).toBe('/tmp/mugi-six-opening-reference-1315-v2-source-actual');expect(resolve(out)).toBe(out);expect(existsSync(out)).toBe(false);
 expect(inventory()).toEqual(expected);pin(join(root,'vite.config.ts'),'57f67251a0bba70e11c72aeb8eef7a4d31059155478185754b6b1614f87f1354');
 const r0=pin('/tmp/mugi-compact-zone-reference-1315-source-actual/receipt.json','a401c71d1bb5ad91fa60b7b0a0051c52e078d2b958b240dc51d6d8f4b6a5b904');expect(JSON.parse(r0.toString()).terminal).toBe('MUGI_COMPACT_ZONE_REFERENCE_ACTUAL_SOURCE_PASS_ONLY');
 const r1=pin('/tmp/mugi-compact-zone-reference-1315-raster-actual/render-receipt.json','d6117e17a5d562e97a65d405dd125e2e17366c7245483af1959c4913234c86cb');expect(JSON.parse(r1.toString()).terminal).toBe('ACTUAL_RASTER_7_FILES_AND_GLYPH_QUERY_WRITTEN_ONLY');
 const r2=pin('/tmp/mugi-compact-zone-reference-1315-raster-actual/independent-compare.json','b88d2e588caa03f7c59daa1dd3c7dd01396ebec0e2bd9369a7008f02ea8485c5');expect(JSON.parse(r2.toString()).terminal).toBe('MUGI_COMPACT_ZONE_REFERENCE_LOCAL_RASTER_METRICS_PASS_ONLY');
 const a=pin(source,'c70807d89e3b3dfbcf543d3942457c2611a9f65382d5a0cd546587ae052a6a50').toString('utf8'),n=pin(native,'86671fdaf5554d081d5b67d19bb2076a744294341c46115627da7ff663749850').toString('utf8');
 const canon=pin(canonical,'2bb505687985b92e123b47481fb919fc1ac0b2ba77073f4950d8b53451a515a7');pin(priorPng,'75c554dbbb3b75495e1909b72d28b89d0d9e8b53da79160c671a06c579eca797');
 const zip=pin(fosZip,'b15601ace36c27958c789aba073807b782cb4b9da4a187fee352b9dbf4e22452'),ordinaryF=pin(fosOrdinary,'7b94a153ba55dd7606af6ea72fd70b10a81bdd4512b50f10a7755d942fce3aff'),ordinaryM=pin(mugiOrdinary,'3c536890bbe0119392a9e2751ff5190966967b6564a0b0cf46e436f7c6f855a1');
 // Separate diagnostic before any paired artifact exists. Preserve actual
 // current parser full and historical neutral profile readback even on HOLD.
 const identityOut='/tmp/mugi-six-opening-reference-1315-v2-identity-readback';
 expect(existsSync(identityOut)).toBe(false);mkdirSync(identityOut);
 const rawDoc=JSON.parse(n) as FloorplanDocument,rawFull=canonicalDocumentJson(rawDoc);
 const parsed=parseDocument(n),cap=parsed?captureCanonicalDocument(parsed):null,scene=parsed?walkthroughSourceCanonicalV1(parsed):null;
 writeFileSync(join(identityOut,'raw-full-canonical.json'),rawFull,{flag:'wx'});
 if(cap)writeFileSync(join(identityOut,'current-parser-full-canonical.json'),cap.canonicalText,{flag:'wx'});
 if(scene!==null)writeFileSync(join(identityOut,'current-parser-historical-scene-canonical.json'),scene,{flag:'wx'});
 const identity={terminal:cap&&scene!==null&&H(rawFull)==='015ca5c9c0a66392d9f4975bf34781d82a980b41515d1bd6880ddd4d2d62be5e'&&cap.canonicalText===rawFull&&Buffer.from(scene).equals(canon)?'FULL_AND_HISTORICAL_SCENE_CANONICAL_EXACT_READBACK':'IDENTITY_READBACK_HOLD',rawNativeSHA:H(n),rawFullSHA:H(rawFull),currentParserFullSHA:cap?H(cap.canonicalText):null,currentParserHistoricalSceneSHA:scene===null?null:H(scene),priorHistoricalSceneSHA:H(canon),fullExactRawCanonical:cap?.canonicalText===rawFull,sceneExactHistoricalBytes:scene!==null&&Buffer.from(scene).equals(canon),actualParsedShapeSHA:cap?H(cap.ownShapeText):null,rawUpdatedAt:rawDoc.updatedAt,parsedUpdatedAt:parsed?.updatedAt??null,pairOutputExists:existsSync(out)};
 writeFileSync(join(identityOut,'receipt.json'),JSON.stringify(identity,null,2)+'\n',{flag:'wx'});
 expect(identity.terminal).toBe('FULL_AND_HISTORICAL_SCENE_CANONICAL_EXACT_READBACK');expect(identity.currentParserFullSHA).toBe('015ca5c9c0a66392d9f4975bf34781d82a980b41515d1bd6880ddd4d2d62be5e');expect(identity.currentParserHistoricalSceneSHA).toBe('2bb505687985b92e123b47481fb919fc1ac0b2ba77073f4950d8b53451a515a7');expect(identity.pairOutputExists).toBe(false);
 const identitySHA=H(readFileSync(join(identityOut,'receipt.json')));
 const result=await buildMugiSixOpeningReferenceV1(a,n);if(!result.ok)throw Error(result.issue);
 expect(result.referencePairComplete).toBe(true);expect(result.wholeDrawingSetComplete).toBe(false);expect(result.physicalAdmission).toBe(false);expect(result.publicExport).toBe(false);
 const {manifest,primarySvg,detailSvg}=result;
 expect(manifest.referencePairComplete).toBe(true);expect(manifest.wholeDrawingSetComplete).toBe(false);expect(manifest.source.documentSHA256).toBe(H(rawFull));expect(manifest.source.historicalSceneSHA256).toBe(H(canon));
 expect(H(primarySvg)).toBe('6ffaada10ccefe5ed38f03467a854280561148de722aebaccc05ca2547fc5dea');expect(Buffer.byteLength(primarySvg)).toBe(100887);
 expect(manifest.files.map(f=>f.name)).toEqual(['FP-01.svg','FP-01-O01.svg']);expect(manifest.files.map(f=>f.sha256)).toEqual([H(primarySvg),H(detailSvg)]);
 expect(manifest.rows.map(r=>r.mark)).toEqual(marks);
 expect(manifest.rows.map(r=>[r.values.width,r.values.height,r.values.offset,r.values.sill])).toEqual(expectedMM);
 expect(manifest.rows.map(r=>r.normalizedLeafCount)).toEqual([2,0,0,2,0,0]);expect(manifest.rows.map(r=>r.authoredLeafCount)).toEqual([2,1,1,2,1,1]);expect(manifest.rows[5]!.authoredKind).toBe('passage');expect(manifest.rows[5]!.authoredOperation).toBe('none');
 expect(manifest.rows.reduce((v,r)=>v+r.leaderLength,0)).toBe(129.5);
 expect(manifest.rows.every(r=>r.otherGeometryClearance>=4&&r.targetAfter6Clearance>=2&&r.cardPhysicalClearance>=4)).toBe(true);
 let restored=primarySvg;for(const [old,next]of [...manifest.primaryEdits].reverse()){expect(restored.split(next)).toHaveLength(2);restored=restored.replace(next,()=>old);}expect(restored).toBe(a);
 let c=a;for(const [old]of manifest.primaryEdits.slice(0,2)){expect(c.split(old)).toHaveLength(2);c=c.replace(old,'');}
 const repeat=await buildMugiSixOpeningReferenceV1(a,n);if(!repeat.ok)throw Error(repeat.issue);expect(repeat.primarySvg).toBe(primarySvg);expect(repeat.detailSvg).toBe(detailSvg);expect(repeat.manifest).toEqual(manifest);
 const f=pin('/tmp/mugi-compact-zone-reference-1315-source-actual/cases/fos6/B.svg','19267004e0771bfd1cdc08217093f39cb3f31fe605264e84f05fffab2f715b86').toString('utf8');
 const badNative=pin('/tmp/opening-pair-private-zip-actual-1314-v3/atomic-archives/fos6/input.floorplan.json','7933813b078442ffeb6623f5dcc39f2ef2f07116be09251c7de7bebbce005f25').toString('utf8');
 const negatives=[[f,n],[a+'\n',n],[a,n+'\n'],[primarySvg,n],[a.replace('data-opening-mark="P01"','data-opening-mark="P99"'),n],[a,badNative],[a,n.replace('"width": 1.4','"width": 1.5')]];let count=0;
 for(const [s,d]of negatives){const q=await buildMugiSixOpeningReferenceV1(s!,d!);expect(q.ok).toBe(false);for(const k of ['primarySvg','detailSvg','manifest'])expect(Object.hasOwn(q,k)).toBe(false);count++;}
 expect(count).toBe(7);expect(readFileSync(source,'utf8')).toBe(a);expect(readFileSync(native,'utf8')).toBe(n);expect(readFileSync(canonical).equals(canon)).toBe(true);
 expect(readFileSync(fosZip).equals(zip)).toBe(true);expect(readFileSync(fosOrdinary).equals(ordinaryF)).toBe(true);expect(readFileSync(mugiOrdinary).equals(ordinaryM)).toBe(true);expect(inventory()).toEqual(expected);
 const files={'A0.svg':a,'B-primary.svg':primarySvg,'A1.svg':restored,'C-diagnostic.svg':c,'B-detail.svg':detailSvg,'reference-manifest.json':JSON.stringify(manifest,null,2)+'\n'};
 mkdirSync(out);const partial=join(out,'pair.partial');mkdirSync(partial);for(const [k,v]of Object.entries(files))writeFileSync(join(partial,k),v,{flag:'wx'});renameSync(partial,join(out,'pair'));
 writeFileSync(join(out,'receipt.json'),JSON.stringify({terminal:'MUGI_SIX_OPENING_REFERENCE_ACTUAL_SOURCE_PAIR_PASS_ONLY',source:expected,nativeSHA:H(n),canonicalSHA:H(rawFull),historicalSceneCanonicalSHA:H(canon),identityReadbackReceiptSHA256:identitySHA,sourceSvgSHA:H(a),files:Object.fromEntries(Object.entries(files).map(([k,v])=>[k,record(v)])),negativeNoArtifact:count,primaryInverseExact:true,repeatPairExact:true,legacyFiveZipUnchanged:true,ordinaryFosAndMugiExact:true,referencePairComplete:true,wholeDrawingSetComplete:false,publicExport:false,physicalAdmission:false,jisCertification:false,browser:false},null,2)+'\n',{flag:'wx'});
});
