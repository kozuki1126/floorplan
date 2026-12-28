import {it,expect,vi} from 'vitest';
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {parseDocument} from '../../src/lib/storage';
import {jsonBlob,fixturesCsvBlob} from '../../src/lib/exporters';
import {fixtureSupportPlane} from '../../src/lib/fixturePlacement';
import {walkthroughSourceCanonicalV1} from '../../src/lib/walkthroughPlanV1';
import {admitCheckoutSupportSnapshotV1} from '../../src/lib/checkoutSupportSnapshotAdapterV1';
import {CheckoutSupportReferenceSession,CheckoutSupportReferenceSessionController,type CheckoutSupportSessionScope} from '../../src/components/CheckoutSupportReferenceSession';

const native='/tmp/mugi-bl039-link-v1.floorplan.json',hostId='fixture-fictional-bakery-mugi-20261227-cash',levelId='level_ground';
const sha=(b:string|Uint8Array)=>createHash('sha256').update(b).digest('hex');
const no={nativeAdmission:false,supportAdmission:false,fixtureCreated:false,physicalAdmission:false,rendererAdmission:false,videoAdmission:false};
const HOST='aa53d4ee19006db63b0d1ab9a1fcb8885e37ad247847f936833ec7d4a878e7f2',QT='d3bf40ddd50fe883c67517f370b6a185ecd5739d0d9b474795ac09681354d88c';
it('real MUGI native controller + current snapshot adapter, actual builtin bytes, both roles and delayed close ownership; no UI browser or native mutation',async()=>{
 const out=process.env.MUGI_QT300_CONTROLLER_RECEIPT!;expect(out.startsWith('/tmp/')).toBe(true);expect(existsSync(out)).toBe(false);
 const raw=readFileSync(native);expect(sha(raw)).toBe('fbc1456089b1e93a2f6d0e686b2786abb4cb2ca394bd461a0540d9433307845b');
 const d=parseDocument(raw.toString('utf8'));if(!d)throw Error('official parser did not admit exact native MUGI');
 expect(d.project.id).toBe('fictional-bakery-mugi-20261227');expect(d.fixtures).toHaveLength(30);expect(d.assets).toHaveLength(16);
 const host=d.fixtures.find(f=>f.id===hostId)!;expect(host).toMatchObject({levelId,x:7.05,y:10.7,width:1.2,depth:.6,height:1.1,rotation:180,model:'61-830-18-1'});
 expect(fixtureSupportPlane(host)).toBeNull();expect(d.fixtures.some(f=>f.supportFixtureId===hostId||f.assetPresetId==='toshibatec-qt300-15-white-max419')).toBe(false);
 const canonical=walkthroughSourceCanonicalV1(d);expect(canonical).not.toBeNull();expect(sha(canonical!)).toBe('2bb505687985b92e123b47481fb919fc1ac0b2ba77073f4950d8b53451a515a7');
 const before=JSON.stringify(d),docBytes=await jsonBlob(d).text(),csv=await fixturesCsvBlob(d).text();
 const owner={},present={},presentRef={current:present},replacementRef={current:0},levelGenerationRef={current:0},modeGenerationRef={current:0};
 const scope:CheckoutSupportSessionScope={document:d,owner,present,presentRef,replacementEpoch:0,replacementRef,levelGeneration:0,levelGenerationRef,modeGeneration:0,modeGenerationRef,activeLevelId:levelId,hostId,modeToken:'editing:false:false'};
 const notify=vi.fn(),c=new CheckoutSupportReferenceSessionController(notify);c.bind(scope);
 const real=globalThis.fetch.bind(globalThis),fetched:{sha:string;bytes:number}[]=[];
 let release!:()=>void,entered!:()=>void;const gate=new Promise<void>(r=>{release=r;}),started=new Promise<void>(r=>{entered=r;});
 let delayed=false;
 const io=vi.spyOn(globalThis,'fetch').mockImplementation(async(input,init)=>{
   if(typeof input!=='string'||!input.startsWith('data:'))throw Error('remote/non-data URL forbidden');
   if(delayed){entered();await gate;}
   const v=await real(input,init),b=new Uint8Array(await v.clone().arrayBuffer());fetched.push({sha:sha(b),bytes:b.length});return v;
 });
 try{
  const ui=renderToStaticMarkup(createElement(CheckoutSupportReferenceSession,{scope}));
  expect(ui).toContain('POS参考面（実載置未対応）');expect(ui).not.toContain('参考寸法を照合');expect(ui).not.toContain('<details open');
  expect(admitCheckoutSupportSnapshotV1(d,{activeLevelId:levelId,selectedFixtureIds:[hostId],role:'staff-main-exposed'})).toMatchObject({...no,ok:true,host:{fixtureId:hostId,pose:{xMm:7050,yMm:10700,rotationDeg:180,widthMm:1200,depthMm:600,heightMm:1100}}});
  await c.verify(scope,()=>false);c.toggle(scope,true);expect(c.view(scope).result).toBeNull();expect(io).not.toHaveBeenCalled();
  await c.verify(scope,()=>true);const staff=c.view(scope).result;
  expect(staff).toMatchObject({...no,state:'reference-result',source:{kind:'current-in-memory-export-format-snapshot-not-import-original',label:'現在図面スナップショット（未保存）',canonicalSha256:sha(canonical!),rawNativeSha256:sha(docBytes),byteLength:new TextEncoder().encode(docBytes).length},fixtureId:hostId,levelId,role:'staff-main-exposed',poseLocalMm:{centerX:0,centerY:-100,rotationDeg:0},inspection:{...no,ok:true,status:'reference-projection-contained-only',geometry:{baseFlMm:900,topFlMm:1319,marginsMm:{front:60,rear:60},deviceScreenDirectionPlan:{x:0,y:1}}}});
  if(!staff?.inspection.ok)throw Error('actual staff reference must admit arithmetic only');
  expect(staff.inspection.geometry.marginsMm.left).toBeCloseTo(398.3,9);expect(staff.inspection.geometry.marginsMm.right).toBeCloseTo(398.3,9);
  c.choose(scope,{hostId,role:'customer-small-top'});expect(c.view(scope).result).toBeNull();
  await c.verify(scope,()=>true);const lip=c.view(scope).result;
  expect(lip).toMatchObject({...no,state:'reference-result',source:staff.source,fixtureId:hostId,levelId,role:'customer-small-top',poseLocalMm:{centerX:0,centerY:200,rotationDeg:0},inspection:{...no,ok:false,issue:'overhang',geometry:{baseFlMm:1100,topFlMm:1519,marginsMm:{front:-40,rear:-40}}}});
  expect(fetched).toEqual([{sha:HOST,bytes:85952},{sha:QT,bytes:52540},{sha:HOST,bytes:85952},{sha:QT,bytes:52540}]);
  c.noteClosingIntent(scope);expect(c.view(scope).result).toBeNull();c.toggle(scope,false);c.toggle(scope,true);expect(c.view(scope).result).toBeNull();
  // Actual async adapter uses real exact builtin data URL; close/reopen while host fetch is in-flight.
  delayed=true;const pending=c.verify(scope,()=>true);await Promise.race([started,pending.then(()=>{throw Error('actual stale gate never entered builtin fetch');})]);
  expect(c.view(scope)).toMatchObject({pending:true,busy:true,result:null});c.noteClosingIntent(scope);c.toggle(scope,false);c.toggle(scope,true);expect(c.view(scope).result).toBeNull();
  release();await pending;expect(c.view(scope)).toMatchObject({pending:false,busy:false,result:null});expect(fetched).toEqual([{sha:HOST,bytes:85952},{sha:QT,bytes:52540},{sha:HOST,bytes:85952},{sha:QT,bytes:52540},{sha:HOST,bytes:85952}]);
  expect(io).toHaveBeenCalledTimes(5);expect(io.mock.calls.every(([url])=>typeof url==='string'&&url.startsWith('data:'))).toBe(true);
  expect(JSON.stringify(d)).toBe(before);expect(await jsonBlob(d).text()).toBe(docBytes);expect(await fixturesCsvBlob(d).text()).toBe(csv);expect(sha(readFileSync(native))).toBe(sha(raw));expect(d.fixtures).toHaveLength(30);expect(d.assets).toHaveLength(16);expect(fixtureSupportPlane(host)).toBeNull();
  writeFileSync(out,JSON.stringify({terminal:'PASS_MUGI_QT300_CURRENT_SNAPSHOT_CONTROLLER_REAL_BUILTIN_REFERENCE_ONLY',nativeSHA:sha(raw),canonicalSHA:sha(canonical!),snapshotSha:sha(docBytes),csvSha:sha(csv),nativeBeforeAfter:true,jsonExportBeforeAfter:true,csvExportBeforeAfter:true,fixtureCount:30,assetCount:16,builtinFetches:fetched,networkFetches:0,staleCloseResultAbsent:true,staff,lip,actualBrowser:false,scope:'normal current snapshot adapter and local controller code; SSR closed summary; no browser, native support, placement, price or physical admission'},null,2)+'\n',{flag:'wx'});
 }finally{release();io.mockRestore();c.dispose();}
},30000);
