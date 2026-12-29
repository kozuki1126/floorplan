/** Private actual source artifact only; no app/browser/render admission. */
import {test,expect} from 'vitest';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,mkdirSync,existsSync,realpathSync} from 'node:fs';
import {join} from 'node:path';
import {verifySource,verifyBackend,SOURCE_INVENTORY,readPinned} from './contract.mjs';
import {parseDocument} from '../../src/lib/storage';
import {buildPlanSvg} from '../../src/lib/planSvg';
import {dxfBlob,fixturesCsvBlob,zonesCsvBlob} from '../../src/lib/exporters';
import {walkthroughSourceCanonicalV1} from '../../src/lib/walkthroughPlanV1';
import {fixtureCeilingDrawingReference} from '../../src/lib/fixtureCeilingDrawingReference';
import {summarizeManufacturerReferenceBudget} from '../../src/lib/manufacturerReferenceBudget';
const sha=(v:Buffer|string)=>createHash('sha256').update(v).digest('hex');
const pins={a:'464a7b04ab0bf52c01ceee51754f0df447aa7769435de5c328759fb6e8ab4dc0',b:'241bb112e42ccf440687757b1dafd6045be5e379084f38249e341ad8c1df4465',ca:'e05fd22069eebdd71f63f327f55206bd3163447cd64b8d1b9b56335f6e1c92e4',cb:'b795da1d57931a9f42e73af5c2269717369b68c035d663d8372d731fb924e87d'};
const stable=(x:any):any=>Array.isArray(x)?x.map(stable):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,stable(x[k])])):x;
test('ATELIER XFX6 source-only private CAD native readback and budget',async()=>{
 const root=realpathSync(process.cwd());verifySource(root);verifyBackend(root);
 const arm=process.env.FP_ATELIER_ARM!,candidate=arm==='B',native=process.env.FP_ATELIER_NATIVE!,nativeSha=candidate?pins.b:pins.a, out=process.env.FP_ATELIER_OUT!;
 expect(['A0','B','A1']).toContain(arm);expect(/^\/tmp\/atelier-xfx6-native-[a-z0-9-]+$/.test(out)).toBe(true);expect(existsSync(out)).toBe(false);mkdirSync(out);
 const r:any={terminal:'HOLD_ATELIER_XFX6_CAD',arm,nativeSha,sourceInventory:SOURCE_INVENTORY,renderAdmission:false,priceAdmission:false,constructionAdmission:false};
 const rec=()=>writeFileSync(join(out,'receipt.json'),JSON.stringify(r,null,2)+'\n');rec();
 try{
 const bytes=readPinned(native,nativeSha,2*1024*1024),original=JSON.parse(bytes.toString('utf8')),doc=parseDocument(bytes.toString('utf8'));expect(doc).not.toBeNull();if(!doc)throw Error('parse');
 expect(stable(JSON.parse(JSON.stringify(doc)))).toEqual(stable(original));
 const can=walkthroughSourceCanonicalV1(doc)!;expect(sha(can)).toBe(candidate?pins.cb:pins.ca);
 expect(doc.fixtures).toHaveLength(candidate?19:13);expect(doc.assets).toHaveLength(candidate?9:8);expect(doc.walls).toHaveLength(6);expect(doc.openings).toHaveLength(4);expect(doc.ceilings).toHaveLength(1);
 const lights=doc.fixtures.filter(f=>f.id.startsWith('fixture-fictional-atelier-facility-xfx6-'));expect(lights).toHaveLength(candidate?6:0);
 r.lightReferences=lights.map(f=>{const q=fixtureCeilingDrawingReference(f,doc.levels[0].height,doc.ceilings);expect(q).toMatchObject({light:true,valid:true,baseMm:2690});expect([f.width,f.depth,f.height,f.rotation]).toEqual([1.25,.23,.05,0]);return {id:f.id,ref:q};});
 const levelId='level_ground';
 const before=JSON.stringify(doc),emit=async()=>({svg:buildPlanSvg(doc,{levelId}),dxf:await dxfBlob(doc,{levelId}).text(),fixtures:await fixturesCsvBlob(doc,{levelId}).text(),zones:await zonesCsvBlob(doc,{levelId}).text()});
 const A=await emit(),B=await emit();expect(A).toEqual(B);
 expect(JSON.stringify(doc)).toBe(before);expect(sha(readFileSync(native))).toBe(nativeSha);verifySource(root);
 const budget=summarizeManufacturerReferenceBudget(doc.fixtures,[levelId]);r.budget=budget;
 const files={'plan.svg':A.svg,'plan.dxf':A.dxf,'fixtures.csv':A.fixtures,'zones.csv':A.zones,'canonical.json':can,'parsed.json':JSON.stringify(doc,null,2)+'\n','budget.json':JSON.stringify(budget,null,2)+'\n'};
 for(const [k,v]of Object.entries(files))writeFileSync(join(out,k),v,{flag:'wx'});
 r.canonicalSha=sha(can);r.nativeUnchanged=true;r.repeatedCadBytesExact=true;r.files=Object.fromEntries(Object.entries(files).map(([k,v])=>[k,sha(v)]));r.terminal='PASS_ATELIER_XFX6_CAD_ARM_ONLY';rec();
 }catch(e){r.error=String(e);rec();throw e;}
},120000);
