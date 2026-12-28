// Private current1255 MUGI frozen native source readback; no changes to the native document.
import {test,expect} from 'vitest';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,mkdirSync,existsSync,realpathSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {verifySource,SOURCE_INVENTORY,SOURCE_PINS} from './contract.mjs';
import {parseDocument} from '../../src/lib/storage';
import {buildPlanSvg} from '../../src/lib/planSvg';
import {dxfBlob,fixturesCsvBlob,zonesCsvBlob} from '../../src/lib/exporters';
import {walkthroughSourceCanonicalV1} from '../../src/lib/walkthroughPlanV1';
const source='/tmp/mugi-xfx-reference-prereg/bakery-D-xfx-OFF-reference.floorplan.json',nativeSha='1d57f37ae36c3cf6a0f8a26932e0cef24deb93e8782f796ce6f1c6e45050f858';
const sha=(x:Buffer|string)=>createHash('sha256').update(x).digest('hex');
function stable(x:any):any{return Array.isArray(x)?x.map(stable):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,stable(x[k])])):x;}
function differences(a:any,b:any,path='$',out:any[]=[]){if(JSON.stringify(stable(a))===JSON.stringify(stable(b)))return out;if(a&&b&&typeof a==='object'&&typeof b==='object'&&Array.isArray(a)===Array.isArray(b)){for(const k of [...new Set([...Object.keys(a),...Object.keys(b)])].sort())differences(a[k],b[k],path+'.'+k,out)}else out.push({path,source:a===undefined?{absent:true}:a,parsed:b===undefined?{absent:true}:b});return out;}
test('MUGI frozen native current1255 actual readback and CAD only',async()=>{
 const root=realpathSync(process.cwd());expect(SOURCE_INVENTORY.files).toBe(1255);expect(SOURCE_INVENTORY.sha256).toBe('f128aef2c3f0b6df2e03bab15e7899454b630177875e9ac5304a76b509d0d1eb');expect(SOURCE_PINS['src/lib/storage.ts']).toBe('8309b764476f6fa84c4b67c09d9d7e78d522e1a8960d750a69b63fd0df4d6d62');verifySource(root);
 const bytes=readFileSync(source);expect(sha(bytes)).toBe(nativeSha);const original=JSON.parse(bytes.toString('utf8')),doc=parseDocument(bytes.toString('utf8'));
 const out=resolve(process.env.MUGI_CURRENT_CAD_OUT!);expect(out.startsWith('/tmp/mugi-current1255-cad-')).toBe(true);expect(existsSync(out)).toBe(false);mkdirSync(out);
 const r:any={terminal:'HOLD_MUGI_CURRENT1255_NATIVE_READBACK',nativeSha,sourceInventory:SOURCE_INVENTORY,storageSourceSha:SOURCE_PINS['src/lib/storage.ts'],rendererAdmission:false,videoAdmission:false,qualityAdmission:false};
 const rec=()=>writeFileSync(join(out,'receipt.json'),JSON.stringify(r,null,2)+'\n');rec();
 try{
  expect(doc).not.toBeNull();if(!doc)throw Error('parse');
  const diff=differences(original,doc);r.criticalStorageParseDiff=diff;r.semanticSourceExact=diff.length===0;rec();
  // No inferred normalization waiver. Any actual parse delta is preserved for separate source audit.
  expect(diff).toEqual([]);
  expect(doc.version).toBe(4);expect(doc.project.id).toBe('fictional-bakery-mugi-20261227');expect(doc.fixtures).toHaveLength(29);expect(doc.assets).toHaveLength(15);expect(doc.walls).toHaveLength(5);expect(doc.openings).toHaveLength(6);expect(doc.ceilings).toEqual(original.ceilings);expect(doc.fixtures.filter(f=>f.placementMode==='ceiling')).toHaveLength(12);
  const before=JSON.stringify(doc);const levelId='level_ground',can=walkthroughSourceCanonicalV1(doc);expect(can).not.toBeNull();
  const emit=async()=>({svg:buildPlanSvg(doc,{levelId}),dxf:await dxfBlob(doc,{levelId}).text(),fixtures:await fixturesCsvBlob(doc,{levelId}).text(),zones:await zonesCsvBlob(doc,{levelId}).text()});
  const A=await emit(),B=await emit();expect(A).toEqual(B);expect(JSON.stringify(doc)).toBe(before);expect(sha(readFileSync(source))).toBe(nativeSha);verifySource(root);
  const files={'plan.svg':A.svg,'plan.dxf':A.dxf,'fixtures.csv':A.fixtures,'zones.csv':A.zones,'canonical.json':can!,'parsed.json':JSON.stringify(doc,null,2)+'\n'};for(const [k,v]of Object.entries(files))writeFileSync(join(out,k),v,{flag:'wx'});
  r.terminal='MUGI_CURRENT1255_NATIVE_CAD_DISCOVERY_PASS_ONLY';r.canonicalSha=sha(can!);r.fixtureCount=29;r.assetCount=15;r.nativeUnchanged=true;r.repeatedCadBytesExact=true;r.files=Object.fromEntries(Object.entries(files).map(([k,v])=>[k,sha(v)]));rec();
 }catch(e){r.error=String(e);rec();throw e;}
},120000);
