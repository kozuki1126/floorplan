import {it,expect} from 'vitest';
import {readFileSync,writeFileSync,mkdirSync,readdirSync,lstatSync,existsSync,renameSync} from 'node:fs';
import {join,relative} from 'node:path';
import {createHash} from 'node:crypto';
import {parseDocument} from '../src/lib/storage';
import {captureCanonicalDocument,canonicalDocumentJson} from '../src/lib/a3RecoveryCanonicalSource';
import {buildGenericOpeningDetailReferenceV1} from '../src/lib/genericOpeningDetailReferenceV1';
import {buildPlanSvg} from '../src/lib/planSvg';
import {jsonBlob,dxfBlob,fixturesCsvBlob,zonesCsvBlob} from '../src/lib/exporters';
import type {FloorplanDocument} from '../src/types';
const H=(b:string|Buffer|Uint8Array)=>createHash('sha256').update(b).digest('hex');
const root=process.cwd(),out='/tmp/generic-opening-detail-1317-v3-source-actual',identityOut='/tmp/generic-opening-detail-1317-v3-identity-actual';
const expected=[1317,'6ebd063197bf6faedeb4486d15b3860bcbf26472dad92441e0d9bdb2b6955d86'];
const pin=(p:string,sha:string)=>{const b=readFileSync(p);expect(H(b)).toBe(sha);return b};
const record=(b:Buffer|string|Uint8Array)=>({bytes:typeof b==='string'?Buffer.byteLength(b):b.length,sha256:H(b)});
const cases=[
 {id:'atelier',path:join(root,'assets/samples/fictional-projects/atelier-facility.floorplan.json'),native:'464a7b04ab0bf52c01ceee51754f0df447aa7769435de5c328759fb6e8ab4dc0',canonical:'e6ef6fea421e53931b98c337ebdab44b599c2ebeaacd1074ecf62f44a02e6bbc',marks:['D01','P01','W01','W02'],mm:[['1100','2100','1650','0'],['2400','2250','4200','0'],['2400','2050','1500','200'],['2400','2050','6900','200']],normalized:[1,0,0,0],authored:[1,1,1,1],maxLeader:94,walls:6},
 {id:'mugi',path:'/tmp/mugi-current1255-cad-w5-1303-native/parsed.json',native:'86671fdaf5554d081d5b67d19bb2076a744294341c46115627da7ff663749850',canonical:'015ca5c9c0a66392d9f4975bf34781d82a980b41515d1bd6880ddd4d2d62be5e',marks:['D01','W01','W02','D02','W03','P01'],mm:[['2200','2300','4850','0'],['2500','2000','1700','450'],['2500','2000','7900','450'],['1200','2200','2400','0'],['3000','1400','2600','950'],['1400','2200','7950','0']],normalized:[2,0,0,2,0,0],authored:[2,1,1,2,1,1],maxLeader:129.5,walls:5}
];
function inventory(){
 const paths:string[]=[];const walk=(p:string)=>{for(const e of readdirSync(p)){const f=join(p,e),s=lstatSync(f);expect(s.isSymbolicLink()).toBe(false);if(s.isDirectory())walk(f);else{expect(s.isFile()).toBe(true);expect(s.nlink).toBe(1);paths.push(f)}}};walk(join(root,'src'));
 const h=createHash('sha256');for(const f of paths.sort()){const b=readFileSync(f);h.update(relative(root,f)+'\0'+b.length+'\0'+H(b)+'\n')}return [paths.length,h.digest('hex')];
}
async function ordinary(doc:FloorplanDocument,levelId:string){
 const raw:Record<string,Buffer>={};
 let svgHold:string|null=null;
 try{raw['ordinary-plan.svg']=Buffer.from(buildPlanSvg(doc,{levelId,drawingScaleMode:'jis',respectLayerVisibility:false}))}
 catch(e){svgHold=e instanceof Error?e.message:String(e)}
 for(const [k,b]of Object.entries({'plan.dxf':dxfBlob(doc,{levelId}),'fixtures.csv':fixturesCsvBlob(doc,{levelId}),'zones.csv':zonesCsvBlob(doc,{levelId}),'native.json':jsonBlob(doc)}))raw[k]=Buffer.from(await b.arrayBuffer());
 return {raw,svgHold};
}
it('generic source-only standalone actual two-case reference, full native identity, ordinary exact before/after',async()=>{
 expect(process.env.FP_GENERIC_OPENING_OUT).toBe(out);expect(existsSync(out)).toBe(false);expect(existsSync(identityOut)).toBe(false);expect(inventory()).toEqual(expected);
 pin(join(root,'vite.config.ts'),'57f67251a0bba70e11c72aeb8eef7a4d31059155478185754b6b1614f87f1354');
 const prior=pin('/tmp/mugi-six-opening-reference-1315-v5-raster-actual/independent-compare.json','31042d822b80a5213e4bdfccc99c2848e5530879812c2214d71f7fddacab5303');expect(JSON.parse(prior.toString()).terminal).toBe('MUGI_SIX_OPENING_REFERENCE_LOCAL_RASTER_AND_GLYPH_PASS_ONLY');
 const zips=[['fos6','b15601ace36c27958c789aba073807b782cb4b9da4a187fee352b9dbf4e22452'],['wallpair','8c5ebf10137efff4f5660b02fdf68ea6d7fa0883567ede57c2088f9b35d36230']].map(([id,sha])=>({path:'/tmp/opening-pair-private-zip-actual-1314-v3/atomic-archives/'+id+'/opening-pair-reference.zip',sha:sha!}));
 zips.forEach(x=>pin(x.path,x.sha));
 mkdirSync(identityOut);
 const v2Hold=pin('/tmp/generic-opening-detail-1317-v2-actual.log','5ecf3aafdea26d0f67affae0c4e223c97f637c8e4d08b6f00de2d37713eedac7');
 expect(v2Hold.toString()).toContain('normal');expect(v2Hold.toString()).toContain('-0');
 const oldRoot='/tmp/generic-opening-detail-1317-source-actual';
 const oldReceipt=pin(join(oldRoot,'receipt.json'),'c809c78e7c0860619f762c02c8034eb0c3985331b55cd1f896fe51132023c101');
 const original=JSON.parse(oldReceipt.toString());expect(original.terminal).toBe('GENERIC_OPENING_REFERENCE_TWO_CASE_SOURCE_PASS_ONLY');
 const oldHold=pin('/tmp/generic-opening-detail-1317-raster-actual/independent-compare.json','88cb0466d0d31aca0afeb0d4fd0e21a8e3d354a40d040ae1e020a6d2bb43cbd6');
 expect(JSON.parse(oldHold.toString()).terminal).toBe('GENERIC_OPENING_REFERENCE_LOCAL_RASTER_GLYPH_HOLD');
 const block=(s:string,start:string,end:string)=>{const i=s.indexOf(start);expect(i).toBeGreaterThanOrEqual(0);expect(s.indexOf(start,i+1)).toBe(-1);const j=s.indexOf(end,i);expect(j).toBeGreaterThan(i);return s.slice(i,j+end.length);};
 const staged:{id:string;files:Record<string,Buffer|string>;witness:Record<string,unknown>}[]=[];
 for(const c of cases){
  const raw=pin(c.path,c.native),native=JSON.parse(raw.toString())as FloorplanDocument,canonical=canonicalDocumentJson(native),doc=parseDocument(raw.toString()),cap=doc?captureCanonicalDocument(doc):null;
  const dir=join(identityOut,c.id);mkdirSync(dir);writeFileSync(join(dir,'raw-full-canonical.json'),canonical,{flag:'wx'});if(cap)writeFileSync(join(dir,'parsed-full-canonical.json'),cap.canonicalText,{flag:'wx'});
  const reading={terminal:cap&&cap.canonicalText===canonical&&H(canonical)===c.canonical?'FULL_NATIVE_CANONICAL_EXACT':'NATIVE_CANONICAL_HOLD',nativeSHA:c.native,expectedFull:c.canonical,actualRawFull:H(canonical),actualParsedFull:cap?H(cap.canonicalText):null,ownShapeSHA:cap?H(cap.ownShapeText):null,rawOpeningIds:native.openings.map(x=>x.id),parsedOpeningIds:doc?.openings.map(x=>x.id),rawOptionalDirectionAbsent:native.openings.every(x=>!Object.hasOwn(x,'opensToward')),parsedOptionalDirectionUndefined:doc?.openings.every(x=>x.opensToward===undefined),anyDeliverableWritten:existsSync(out)};
  writeFileSync(join(dir,'receipt.json'),JSON.stringify(reading,null,2)+'\n',{flag:'wx'});expect(reading.terminal).toBe('FULL_NATIVE_CANONICAL_EXACT');expect(reading.rawOptionalDirectionAbsent).toBe(true);expect(reading.parsedOptionalDirectionUndefined).toBe(true);if(!doc||!cap)throw Error('native HOLD');
  expect(doc.walls).toHaveLength(c.walls);expect(doc.openings).toHaveLength(c.marks.length);const level=doc.levels[0]!.id;
  const a0=await ordinary(doc,level);const r=await buildGenericOpeningDetailReferenceV1(doc,level);if(!r.ok)throw Error(c.id+': '+r.issue);
  expect(r.manifest.source.documentSHA256).toBe(c.canonical);expect(r.manifest.rows.map(x=>x.mark)).toEqual(c.marks);expect(r.manifest.rows.map(x=>x.openingId)).toEqual(native.openings.map(x=>x.id));
  expect(r.manifest.rows.map(x=>[x.widthMm,x.heightMm,x.offsetMm,x.sillMm])).toEqual(c.mm);expect(r.manifest.rows.map(x=>x.sourceLeafCount)).toEqual(c.authored);expect(r.manifest.rows.map(x=>x.symbolLeafCount)).toEqual(c.normalized);expect(r.manifest.rows.every(x=>x.sourceOpensToward===null)).toBe(true);expect(r.manifest.scaleDenominator).toBe(100);
  expect(r.manifest.placements.every(p=>p.otherClearance>=4&&p.targetAfter6Clearance>=2&&p.cardClearance>=4)).toBe(true);expect(r.manifest.placements.reduce((n,p)=>n+p.leaderLength,0)).toBeLessThanOrEqual(c.maxLeader);
  const oldCase=original.cases.find((x:{id:string})=>x.id===c.id);expect(oldCase.nativeSHA).toBe(c.native);
  const oldBase=join(oldRoot,'cases',c.id),priorSvg=pin(join(oldBase,'reference.svg'),oldCase.files['reference.svg'].sha256).toString(),priorManifest=JSON.parse(pin(join(oldBase,'reference-manifest.json'),oldCase.files['reference-manifest.json'].sha256).toString());
  const {rowLayout,svgSHA256:_,bytes:__,...v2Body}=r.manifest;const {svgSHA256:___,bytes:____,...v1Body}=priorManifest;
  // JSON writes signed zero as 0. Do not normalize any other numeric value.
  // Exact finite IEEE-754 witness paths are independently fixed from host tangents:
  // all ATELIER horizontal hosts; five MUGI horizontal hosts, not D02.
  const permitted=c.id==='atelier'?['rows.0.normal.0','rows.1.normal.0','rows.2.normal.0','rows.3.normal.0']:['rows.0.normal.0','rows.1.normal.0','rows.2.normal.0','rows.4.normal.0','rows.5.normal.0'];
  const signedZeroPaths:string[]=[];
  function exactExceptDeclaredSignedZero(a:unknown,b:unknown,path=''){
   if(Object.is(a,b))return;
   if(typeof a==='number'&&typeof b==='number'){
    expect(Object.is(a,-0)&&Object.is(b,0)&&permitted.includes(path),path).toBe(true);signedZeroPaths.push(path);return;
   }
   expect(a!==null&&b!==null&&typeof a==='object'&&typeof b==='object',path).toBe(true);
   const aa=a as Record<string,unknown>,bb=b as Record<string,unknown>;expect(Array.isArray(a)).toBe(Array.isArray(b));expect(Object.keys(aa)).toEqual(Object.keys(bb));
   for(const k of Object.keys(aa))exactExceptDeclaredSignedZero(aa[k],bb[k],path?path+'.'+k:k);
  }
  exactExceptDeclaredSignedZero(v2Body,v1Body);expect(signedZeroPaths).toEqual(permitted);
  expect(JSON.stringify(v2Body)).toBe(JSON.stringify(v1Body));
  expect(rowLayout).toEqual({revision:'header-separated-v2',rowTop:145,pitch:c.id==='atelier'?140:104,height:c.id==='atelier'?124:100,bodyStep:c.id==='atelier'?18:16,firstBodyBaseline:46});
  const meta=(s:string)=>block(s,'<metadata data-role="generic-opening-reference-contract">','</metadata>');
  // Table group ends immediately before the original scale-bar start; only
  // schedule row layout and its metadata can differ. Exact reverse entire SVG.
  const panel=(s:string)=>{const a=s.indexOf('<g id="opening-detail-schedule">'),b=s.indexOf('<g data-role="scale-bar">',a);expect(a).toBeGreaterThanOrEqual(0);expect(b).toBeGreaterThan(a);return s.slice(a,b)};
  const restored=r.svg.replace(meta(r.svg),()=>meta(priorSvg)).replace(panel(r.svg),()=>panel(priorSvg));expect(restored).toBe(priorSvg);
  for(const [name,b]of Object.entries(a0.raw))expect(b.equals(pin(join(oldBase,'ordinary-A0',name),oldCase.files['ordinary-A0/'+name].sha256))).toBe(true);
  expect(r.manifest.primaryPlanRendered).toBe(false);expect(r.manifest.drawingSetComplete).toBe(false);expect(r.manifest.physicalAdmission).toBe(false);expect(r.manifest.jisCertification).toBe(false);expect(r.manifest.svgSHA256).toBe(H(r.svg));
  const repeat=await buildGenericOpeningDetailReferenceV1(doc,level);expect(repeat).toEqual(r);
  const a1=await ordinary(doc,level);expect(a1.svgHold).toBe(a0.svgHold);expect(Object.keys(a1.raw)).toEqual(Object.keys(a0.raw));for(const [k,v]of Object.entries(a0.raw))expect(a1.raw[k]!.equals(v)).toBe(true);
  expect(captureCanonicalDocument(doc)).toEqual(cap);expect(pin(c.path,c.native).equals(raw)).toBe(true);
  const files:Record<string,Buffer|string>={'input.floorplan.json':raw,'reference.svg':r.svg,'reference-manifest.json':JSON.stringify(r.manifest,null,2)+'\n'};
  for(const [k,v]of Object.entries(a0.raw)){files['ordinary-A0/'+k]=v;files['ordinary-A1/'+k]=a1.raw[k]!}
  staged.push({id:c.id,files,witness:{id:c.id,nativeSHA:c.native,fullCanonicalSHA:c.canonical,identityReceiptSHA:H(readFileSync(join(dir,'receipt.json'))),marks:c.marks,ordinarySVGStatus:a0.svgHold??'SVG_WRITTEN',ordinaryBeforeAfterExact:true,repeatReferenceExact:true,priorV1ExactInverseExceptRowLayout:true,oldOrdinaryBytesExact:true,signedZeroPaths,rowLayout,leaderTotal:r.manifest.placements.reduce((n,p)=>n+p.leaderLength,0),rowCount:r.manifest.rows.length,files:Object.fromEntries(Object.entries(files).map(([k,v])=>[k,record(v)]))}});
 }
 const raw=pin(cases[0]!.path,cases[0]!.native),mk=()=>{const d=parseDocument(raw.toString());if(!d)throw Error('negative parse');return d};
 const missing=mk();missing.openings[0]!.hostWallId='missing';const overlap=mk();overlap.openings[2]!.offset=overlap.openings[1]!.offset;const bad=mk();bad.openings[0]!.offset=999;const duplicate=mk();duplicate.openings[1]!.id=duplicate.openings[0]!.id;
 const dense=parseDocument(readFileSync(join(root,'assets/samples/fictional-projects/hibiki-original.floorplan.json'),'utf8'));if(!dense)throw Error('dense parse');
 const negatives=[missing,overlap,bad,duplicate,dense];for(const d of negatives){const before=captureCanonicalDocument(d),v=await buildGenericOpeningDetailReferenceV1(d,d.levels[0]!.id);expect(v.ok).toBe(false);expect(Object.hasOwn(v,'svg')).toBe(false);expect(Object.hasOwn(v,'manifest')).toBe(false);expect(captureCanonicalDocument(d)).toEqual(before)}
 const stale=mk(),p=buildGenericOpeningDetailReferenceV1(stale,stale.levels[0]!.id);stale.updatedAt='2026-12-29T01:00:00.000Z';const v=await p;expect(v.ok).toBe(false);expect(Object.hasOwn(v,'svg')).toBe(false);
 expect(inventory()).toEqual(expected);zips.forEach(x=>pin(x.path,x.sha));expect(existsSync(out)).toBe(false);
 mkdirSync(out);const partial=join(out,'cases.partial');mkdirSync(partial);
 for(const c of staged){const d=join(partial,c.id);mkdirSync(d);mkdirSync(join(d,'ordinary-A0'));mkdirSync(join(d,'ordinary-A1'));for(const [k,b]of Object.entries(c.files))writeFileSync(join(d,k),b,{flag:'wx'})}
 renameSync(partial,join(out,'cases'));writeFileSync(join(out,'receipt.json'),JSON.stringify({terminal:'GENERIC_OPENING_REFERENCE_TWO_CASE_SOURCE_PASS_ONLY',source:expected,cases:staged.map(c=>c.witness),negativeNoArtifact:6,priorV1ExactInverseExceptRowLayout:true,oldOrdinaryBytesExact:true,priorV1ReceiptSHA:H(oldReceipt),priorV1GlyphHoldSHA:H(oldHold),priorV2SignedZeroHoldSHA:H(v2Hold),oldSealedZIPBytesUnchanged:true,ordinaryBeforeAfterExact:true,referenceSheetComplete:true,primaryPlanRendered:false,drawingSetComplete:false,physicalAdmission:false,jisCertification:false,publicActivation:false,browser:false},null,2)+'\n',{flag:'wx'});
});
