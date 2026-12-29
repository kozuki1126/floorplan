import {it,expect} from 'vitest';
import {readFileSync,writeFileSync,mkdirSync,readdirSync,lstatSync,existsSync} from 'node:fs';
import {join,relative} from 'node:path';
import {createHash} from 'node:crypto';
import {historyStateFromDocument} from '../src/App';
import {makeDocument,parseDocument} from '../src/lib/storage';
import {captureCanonicalDocument,canonicalDocumentJson} from '../src/lib/a3RecoveryCanonicalSource';
import {buildGenericOpeningDetailReferenceV1} from '../src/lib/genericOpeningDetailReferenceV1';
import type {FloorplanDocument} from '../src/types';
const H=(b:string|Buffer|Uint8Array)=>createHash('sha256').update(b).digest('hex');
const root=process.cwd(),out='/tmp/generic-opening-app-projection-1317-v1-actual';
const source=[1317,'6ebd063197bf6faedeb4486d15b3860bcbf26472dad92441e0d9bdb2b6955d86'];
const prior='/tmp/generic-opening-detail-1317-v3-source-actual';
const cases=[
 {id:'atelier',native:'464a7b04ab0bf52c01ceee51754f0df447aa7769435de5c328759fb6e8ab4dc0',canonical:'e6ef6fea421e53931b98c337ebdab44b599c2ebeaacd1074ecf62f44a02e6bbc',oldShape:'7f6fd73492be034aa0bf522ff23374cb2470c212cad71c6b0997313b4266b277',revision:'2026-12-27T09:40:00.000Z',projectId:'fiction-atelier-facility-reference-v1',rows:4,svgSHA:'e534c1d558cb64345ab37374ca3b892efd83f6d1e861af7695ae4941cc0881d2',manifestSHA:'c20205de303ba9c57043bfc4e67f6f53dc793e1aad5f607e0936928b8e3096c8'},
 {id:'mugi',native:'86671fdaf5554d081d5b67d19bb2076a744294341c46115627da7ff663749850',canonical:'015ca5c9c0a66392d9f4975bf34781d82a980b41515d1bd6880ddd4d2d62be5e',oldShape:'b2914589a8a8743b6a6c4f288da7b105404652fd98dcd709a831012b22d1815a',revision:'2026-12-27T09:00:00.000Z',projectId:'fictional-bakery-mugi-20261227',rows:6,svgSHA:'71fc2c94ccd719a760001b4f00fcf9a5dd312dabfd594843c55a0c8306175e4b',manifestSHA:'c6af026232d5f5811e4c43ab611f49c05baf583eb9870761c225ab2844e74630'}
];
const pin=(p:string,sha:string)=>{const b=readFileSync(p);expect(H(b)).toBe(sha);return b};
function inventory(){const files:string[]=[];const walk=(p:string)=>{for(const e of readdirSync(p)){const f=join(p,e),s=lstatSync(f);expect(s.isSymbolicLink()).toBe(false);if(s.isDirectory())walk(f);else{expect(s.isFile()).toBe(true);files.push(f)}}};walk(join(root,'src'));return [files.length,H(files.sort().map(f=>{const b=readFileSync(f);return relative(root,f)+'\0'+b.length+'\0'+H(b)+'\n'}).join(''))];}
function diff(a:unknown,b:unknown,path='$'):string[]{
 if(Object.is(a,b))return [];
 if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return[path];
 if(Array.isArray(a)&&Array.isArray(b)&&a.length!==b.length)return[path+'.length'];
 const x=a as Record<string,unknown>,y=b as Record<string,unknown>,ks=[...new Set([...Object.keys(x),...Object.keys(y)])].sort();
 return ks.flatMap(k=>!(k in x)||!(k in y)?[path+'.'+k]:diff(x[k],y[k],path+'.'+k));
}
const appProjection=(d:FloorplanDocument)=>{const s=historyStateFromDocument(d);
 // Exact documentExtras property set and order, verified against App's pinned source.
 return makeDocument(s.project,s.zones,s.fixtures,s.obstacles,{levels:s.levels,verticalConnections:s.verticalConnections,walls:s.walls,openings:s.openings,ceilings:s.ceilings,fixtureTypes:s.fixtureTypes,materials:s.materials,assets:s.assets,underlays:s.underlays,viewSettings:s.viewSettings});
};
function svgSplit(svg:string){
 const re=/<metadata data-role="generic-opening-reference-contract">([\s\S]*?)<\/metadata>/g;
 const all=[...svg.matchAll(re)];expect(all).toHaveLength(1);const m=all[0]!,at=m.index!;
 return{outside:svg.slice(0,at)+svg.slice(at+m[0].length),meta:m[1]!};
}
const records:Record<string,unknown>[]=[];
it('independent App native projection: real revision, only allowed canonical difference, current full SHA and exact outside SVG',async()=>{
 expect(process.env.FP_GENERIC_APP_PROJECTION_OUT).toBe(out);expect(existsSync(out)).toBe(false);expect(inventory()).toEqual(source);
 const app=pin(join(root,'src/App.tsx'),'cd8da255c69ba9b52154ab36572d6972724e5e61ba2eac42a0bface2bcc37601').toString();
 expect(app).toContain('() => makeDocument(project, zones, fixtures, obstacles, documentExtras(history.present))');
 pin(join(root,'src/lib/genericOpeningDetailReferenceV1.ts'),'ccad900223ab25fcab182a06081f670e7a6b4f8f3a7bf471f1908b211012d0d4');
 pin(join(root,'vite.config.ts'),'57f67251a0bba70e11c72aeb8eef7a4d31059155478185754b6b1614f87f1354');
 const actual=JSON.parse(pin(join(prior,'receipt.json'),'bdbf755bcf57b39dbafc654f2baf1089b7f479b8b748f81ac103a1a32621eeb8').toString());expect(actual.terminal).toBe('GENERIC_OPENING_REFERENCE_TWO_CASE_SOURCE_PASS_ONLY');
 const raster=JSON.parse(pin('/tmp/generic-opening-detail-1317-v3-raster-actual/independent-compare.json','601a8851f0885f913671702540cb2e1d4502710b7a3b3b1b7c6c72207d2c96d6').toString());expect(raster.terminal).toBe('GENERIC_OPENING_REFERENCE_LOCAL_RASTER_GLYPH_PASS_ONLY');
 expect(raster.cases.map((x:{case:string})=>x.case)).toEqual(['atelier','mugi']);expect(raster.cases.every((x:{checks:Record<string,boolean>})=>Object.values(x.checks).every(v=>v===true))).toBe(true);
 mkdirSync(out);const receipts=()=>writeFileSync(join(out,'receipt.json'),JSON.stringify({terminal:records.length===2&&records.every(r=>r.pass===true)?'APP_PROJECTION_CURRENT_BOUND_LOCAL_REFERENCE_PASS_ONLY':'APP_PROJECTION_HOLD_NO_UI_ADMISSION',source,records,browserActual:false,physicalAdmission:false,publicActivation:false},null,2)+'\n');
 try{
 for(const c of cases){
  const d=join(prior,'cases',c.id),raw=pin(join(d,'input.floorplan.json'),c.native).toString(),old=pin(join(d,'reference.svg'),c.svgSHA).toString(),oldManifest=JSON.parse(pin(join(d,'reference-manifest.json'),c.manifestSHA).toString());
  const parsed=parseDocument(raw);expect(parsed).not.toBeNull();if(!parsed)throw Error('parse');const cap=captureCanonicalDocument(parsed)!;expect(H(cap.canonicalText)).toBe(c.canonical);expect(H(cap.ownShapeText)).toBe(c.oldShape);
  const t0=Date.now(),now=appProjection(parsed),t1=Date.now();const nowCap=captureCanonicalDocument(now)!;
  const canonicalDiff=diff(JSON.parse(cap.canonicalText),JSON.parse(nowCap.canonicalText));const curSHA=H(nowCap.canonicalText);
  const currentRevision=now.updatedAt;const revisionMs=Date.parse(currentRevision);
  const row:Record<string,unknown>={case:c.id,pass:false,nativeSHA:c.native,priorCanonicalSHA:c.canonical,priorShapeSHA:c.oldShape,priorRevision:c.revision,currentCanonicalSHA:curSHA,currentShapeSHA:H(nowCap.ownShapeText),currentRevision,actualClockRange:[t0,t1],canonicalDiff,noOutput:true};
  records.push(row);receipts();
  // Only actual generated top-level revision is allowed to differ; no source rewriting.
  expect(canonicalDiff).toEqual(['$.updatedAt']);expect(revisionMs).toBeGreaterThanOrEqual(t0);expect(revisionMs).toBeLessThanOrEqual(t1);expect(currentRevision).not.toBe(c.revision);
  const comparisonOnly={...now,updatedAt:c.revision};expect(H(canonicalDocumentJson(comparisonOnly))).toBe(c.canonical);
  expect(now.project.id).toBe(c.projectId);expect(now.levels[0]?.id).toBe('level_ground');expect(now.openings).toHaveLength(c.rows);
  expect(nowCap.canonicalText).toContain(currentRevision);
  const b=await buildGenericOpeningDetailReferenceV1(now,'level_ground');if(!b.ok)throw Error(b.issue);
  const b2=await buildGenericOpeningDetailReferenceV1(now,'level_ground');if(!b2.ok)throw Error(b2.issue);
  expect(b2.svg).toBe(b.svg);expect(b2.manifest).toEqual(b.manifest);
  expect(b.manifest.source).toEqual({projectId:c.projectId,levelId:'level_ground',revision:currentRevision,documentSHA256:curSHA});
  expect(b.manifest.rows).toHaveLength(c.rows);expect(b.referenceSheetComplete).toBe(true);expect(b.drawingSetComplete).toBe(false);expect(b.physicalAdmission).toBe(false);expect(b.manifest.primaryPlanRendered).toBe(false);expect(b.manifest.jisCertification).toBe(false);
  expect(H(b.svg)).toBe(b.manifest.svgSHA256);expect(Buffer.byteLength(b.svg)).toBe(b.manifest.bytes);
  const sv=svgSplit(b.svg),pv=svgSplit(old);expect(sv.outside).toBe(pv.outside);
  // Actual old/new JSON manifest exact except source revision+documentSHA and resulting SVG SHA. Compare only.
  expect(diff(JSON.parse(JSON.stringify(oldManifest)),JSON.parse(JSON.stringify(b.manifest)))).toEqual(['$.source.documentSHA256','$.source.revision','$.svgSHA256']);
  expect(sv.meta.split(currentRevision).length).toBe(2);expect(sv.meta.split(curSHA).length).toBe(2);
  expect(sv.meta.replace(currentRevision,c.revision).replace(curSHA,c.canonical)).toBe(pv.meta);
  expect(captureCanonicalDocument(now)).toEqual(nowCap);expect(captureCanonicalDocument(parsed)).toEqual(cap);expect(inventory()).toEqual(source);
  const dest=join(out,c.id);mkdirSync(dest);writeFileSync(join(dest,'current-canonical.json'),nowCap.canonicalText,{flag:'wx'});writeFileSync(join(dest,'current-reference.svg'),b.svg,{flag:'wx'});writeFileSync(join(dest,'current-reference-manifest.json'),JSON.stringify(b.manifest,null,2)+'\n',{flag:'wx'});
  Object.assign(row,{pass:true,noOutput:false,currentReferenceSHA:b.manifest.svgSHA256,currentReferenceBytes:b.manifest.bytes,outsideSvgByteExact:true,metadataOnlyRevisionAndSHA:true,repeatExact:true,sourceUnchanged:true});receipts();
 }
 }finally{receipts();}
},120000);
