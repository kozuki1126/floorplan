// Private current1255 MUGI frozen native source readback; no changes to the native document.
import {test,expect} from 'vitest';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,mkdirSync,existsSync,realpathSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {verifySource,SOURCE_INVENTORY,SOURCE_PINS} from './contract.mjs';
import {measureSurfaceFixtureSupport,isValidFixtureSupport} from '../../src/lib/fixturePlacement';
import {parseDocument} from '../../src/lib/storage';
import {buildPlanSvg} from '../../src/lib/planSvg';
import {dxfBlob,fixturesCsvBlob,zonesCsvBlob} from '../../src/lib/exporters';
import {walkthroughSourceCanonicalV1} from '../../src/lib/walkthroughPlanV1';
const source='/tmp/mugi-bl039-link-v1.floorplan.json',nativeSha='fbc1456089b1e93a2f6d0e686b2786abb4cb2ca394bd461a0540d9433307845b';
const sha=(x:Buffer|string)=>createHash('sha256').update(x).digest('hex');
function stable(x:any):any{return Array.isArray(x)?x.map(stable):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,stable(x[k])])):x;}
function differences(a:any,b:any,path='$',out:any[]=[]){if(JSON.stringify(stable(a))===JSON.stringify(stable(b)))return out;if(a&&b&&typeof a==='object'&&typeof b==='object'&&Array.isArray(a)===Array.isArray(b)){for(const k of [...new Set([...Object.keys(a),...Object.keys(b)])].sort())differences(a[k],b[k],path+'.'+k,out)}else out.push({path,source:a===undefined?{absent:true}:a,parsed:b===undefined?{absent:true}:b});return out;}
test('MUGI frozen native current1255 actual readback and CAD only',async()=>{
 const root=realpathSync(process.cwd());expect(SOURCE_INVENTORY.files).toBe(1266);expect(SOURCE_INVENTORY.sha256).toBe('b3abd53b8bbda8f155ce6d055716bfb2498182836695594223cfbb36ee0586c6');expect(SOURCE_PINS['src/lib/storage.ts']).toBe('8309b764476f6fa84c4b67c09d9d7e78d522e1a8960d750a69b63fd0df4d6d62');verifySource(root);
 const bytes=readFileSync(source);expect(sha(bytes)).toBe(nativeSha);const original=JSON.parse(bytes.toString('utf8')),doc=parseDocument(bytes.toString('utf8'));
 const out=resolve(process.env.MUGI_CURRENT_CAD_OUT!);expect(out.startsWith('/tmp/mugi-current1255-cad-')).toBe(true);expect(existsSync(out)).toBe(false);mkdirSync(out);
 const r:any={terminal:'HOLD_MUGI_CURRENT1255_NATIVE_READBACK',nativeSha,sourceInventory:SOURCE_INVENTORY,storageSourceSha:SOURCE_PINS['src/lib/storage.ts'],rendererAdmission:false,videoAdmission:false,qualityAdmission:false};
 const rec=()=>writeFileSync(join(out,'receipt.json'),JSON.stringify(r,null,2)+'\n');rec();
 try{
  expect(doc).not.toBeNull();if(!doc)throw Error('parse');
  const diff=differences(original,doc);r.criticalStorageParseDiff=diff;r.semanticSourceExact=diff.length===0;rec();
  // No inferred normalization waiver. Any actual parse delta is preserved for separate source audit.
  expect(diff).toEqual([]);
  expect(doc.version).toBe(4);expect(doc.project.id).toBe('fictional-bakery-mugi-20261227');expect(doc.fixtures).toHaveLength(30);expect(doc.assets).toHaveLength(16);expect(doc.walls).toHaveLength(5);expect(doc.openings).toHaveLength(6);expect(doc.ceilings).toEqual(original.ceilings);expect(doc.fixtures.filter(f=>f.placementMode==='ceiling')).toHaveLength(12);
  const f=doc.fixtures.find(x=>x.id==='fixture-fictional-bakery-mugi-BL039-scale-authored-reference-v1')!,host=doc.fixtures.find(x=>x.id===f.supportFixtureId)!,bad=doc.fixtures.find(x=>x.assetPresetId==='tanico-tre-wt150nb')!;
  const m=measureSurfaceFixtureSupport(f,doc.fixtures)!;expect(m.status).toBe('grounded');expect(m.containment).toBe('inside');expect(m.bottomElevation).toBeCloseTo(.85,10);expect([m.margins!.left,m.margins!.right,m.margins!.front,m.margins!.back].map(x=>Math.round(x*1000))).toEqual([776,776,165,165]);
  expect(isValidFixtureSupport(doc.fixtures,f,host)).toBe(true);expect(measureSurfaceFixtureSupport({...f,supportFixtureId:undefined},doc.fixtures)?.status).toBe('missing');expect(isValidFixtureSupport(doc.fixtures,{...f,x:host.x-0.01},host)).toBe(false);expect(isValidFixtureSupport(doc.fixtures,{...f,supportFixtureId:bad.id,x:bad.x+.1,y:bad.y+.1},bad)).toBe(false);r.support=m;r.negativeSupportCases=3;
  const before=JSON.stringify(doc);const levelId='level_ground',can=walkthroughSourceCanonicalV1(doc);expect(can).not.toBeNull();
  const emit=async()=>({svg:buildPlanSvg(doc,{levelId}),dxf:await dxfBlob(doc,{levelId}).text(),fixtures:await fixturesCsvBlob(doc,{levelId}).text(),zones:await zonesCsvBlob(doc,{levelId}).text()});
  const A=await emit(),B=await emit();expect(A).toEqual(B);expect(JSON.stringify(doc)).toBe(before);expect(sha(readFileSync(source))).toBe(nativeSha);verifySource(root);
  const files={'plan.svg':A.svg,'plan.dxf':A.dxf,'fixtures.csv':A.fixtures,'zones.csv':A.zones,'canonical.json':can!,'parsed.json':JSON.stringify(doc,null,2)+'\n'};for(const [k,v]of Object.entries(files))writeFileSync(join(out,k),v,{flag:'wx'});
  r.terminal='MUGI_CURRENT1255_NATIVE_CAD_DISCOVERY_PASS_ONLY';r.canonicalSha=sha(can!);r.fixtureCount=30;r.assetCount=16;r.nativeUnchanged=true;r.repeatedCadBytesExact=true;r.files=Object.fromEntries(Object.entries(files).map(([k,v])=>[k,sha(v)]));rec();
 }catch(e){r.error=String(e);rec();throw e;}
},120000);
