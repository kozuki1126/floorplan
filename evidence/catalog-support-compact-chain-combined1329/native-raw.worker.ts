import {it,expect} from 'vitest';
import {readFileSync,writeFileSync,mkdirSync,readdirSync,lstatSync,existsSync} from 'node:fs';
import {relative,join} from 'node:path';
import {createHash} from 'node:crypto';
import {parseDocument} from '../src/lib/storage';
import {captureCanonicalDocument} from '../src/lib/a3RecoveryCanonicalSource';
import {buildPlanSvg} from '../src/lib/planSvg';
import {jsonBlob,dxfBlob,fixturesCsvBlob,zonesCsvBlob} from '../src/lib/exporters';
const H=(b:string|Buffer)=>createHash('sha256').update(b).digest('hex');
const root=process.cwd(),isoPrefix='/tmp/catalog-support-compact1319-native-raw-v2',comboPrefix='/tmp/catalog-support-compact-chain-combined1329-native-raw-v2';
const base=[1317,'08bd8f958902991d05aa199acd2b6a159af6041df92fd82e0a895096a7d5c7b5'],compact=[1319,'b265f62c0158a0f59a62e4a74444c1d992d7b79e61830f5ab69bcc5ea772d123'];
const ghost=[1327,"ac2eb0d36dba155b2d612796e79b199d9b83db8b4c27e01385b40cebf4c5f3e7"],combined=[1329,"8f62b4be2e3e5e40dc2180107a4f025de0699c41cbe5016807dd4e5af6acc5af"];
const HOLD_OLD=[{"path":"/tmp/catalog-support-compact1319-native-raw-A0.log","bytes":1506,"sha256":"77c50309e8a94cdda683c4fbd298ecc163daa152da7bf25ff956dfacabf6e98a","git":"e8f829c9f52c1e67e94eab9075304ebffe105c70"},{"path":"/tmp/catalog-support-compact1319-native-raw-B.log","bytes":1116,"sha256":"eb23ce7eedbc17a2df8d4692da7b18b610290be56078910958193d4a847f8397","git":"291de7d0799e6ec60e2b2b02c70ddff6a2ec028f"},{"path":"/tmp/catalog-support-compact1319-native-raw-A0/receipt.json","bytes":1625,"sha256":"6073683822d3d5003e125bed51544a97d3bc0ca209e5a85e798cfd8b14edc5b4","git":"9c2ad827ce67304c3430660480708f2ffcb21ce7"},{"path":"/tmp/catalog-support-compact1319-native-raw-A0/yoru/ordinary-plan.svg","bytes":73154,"sha256":"35ca23fe47cbb01402928b0b9150b859feb77e61ccf14fc142902a63702ee296","git":"e5b80b73b2ea3b7e995f096b3495274067aa44bd"},{"path":"/tmp/catalog-support-compact1319-native-raw-A0/yoru/plan.dxf","bytes":53163,"sha256":"831005b891ceff3673c061dc4c7a81003bcd1b3896b73761734a38c561246802","git":"dd1838edca689944721b0baee455879323a739ae"},{"path":"/tmp/catalog-support-compact1319-native-raw-A0/yoru/native.json","bytes":49032,"sha256":"e85f66ab7ce5a68e66d261b12add0f8e51218c124f46802ed3e9bf2cdfc871f1","git":"3f21638a8d009b7aa16ad5784786c09f4a9fb93c"},{"path":"/tmp/catalog-support-compact1319-native-raw-A0/yoru/fixtures.csv","bytes":9795,"sha256":"09e1a5b3e274f93ff84cb975ab03bd9234d7bdd88f62cb9e2020f3df72e32cb0","git":"cfd760eaf4528cf14ac17537a25b75ea8f75d0e5"},{"path":"/tmp/catalog-support-compact1319-native-raw-A0/yoru/zones.csv","bytes":860,"sha256":"31aa881153c4922833cbe030fb2185670dbbf7572983dc8477ab67a48461564b","git":"53100fb62e713011b2d7ef1b3eec1ac0dacce625"}];
const HIBIKI_ERROR='製図表の収容不可：ゾーン表の続き図面が必要です（出力保留）';
const ATELIER_PRIOR={"ordinary-plan.svg":{"bytes":73739,"sha256":"0c492e37c74da15cfc3d7765b91190deb57304ac8e2b8eb1cad35e207c168c42"},"plan.dxf":{"bytes":42606,"sha256":"9f55616587f20aca76b9e71011c3a32cdd1f36b618840b4cd9e1e5080e6bcaa4"},"fixtures.csv":{"bytes":5417,"sha256":"4cf63e7ed837b09ffd9188a1f1779eac29dfc0dbb465f702d21656e15ec71044"},"zones.csv":{"bytes":1318,"sha256":"7450653271f26060092513b610b36f4af40f461bc974514c2224f4a80f121f4e"},"native.json":{"bytes":36719,"sha256":"e6ef6fea421e53931b98c337ebdab44b599c2ebeaacd1074ecf62f44a02e6bbc"}};
const inputs=[
 {case:'yoru',path:'evidence/fictional-store-audit-20261227/ramen.floorplan.json',sha:'c40c6c344e23c54cff0207fbbe0b6d6fed4999a246d0d909848c86a699f62ad8',bytes:38226,projectId:'business-sample-fictional-ramen-yoru',revision:'2026-12-27T09:45:08.151Z',fixtures:24,svg:'positive'},
 {case:'atelier',path:'assets/samples/fictional-projects/atelier-facility.floorplan.json',sha:'464a7b04ab0bf52c01ceee51754f0df447aa7769435de5c328759fb6e8ab4dc0',bytes:36720,projectId:'fiction-atelier-facility-reference-v1',revision:'2026-12-27T09:40:00.000Z',fixtures:13,svg:'positive'},
 {case:'hibiki',path:'evidence/fictional-bakery-foodretail-20261227/food-retail.project.json',sha:'1b7fec7027a4beaf35c559b470f0f95e8a6090404cdaffeedb02930ed58a7ddd',bytes:55795,projectId:'fictional-mini-super-hibiki-20261227',revision:'2026-12-27T09:00:00.000Z',fixtures:28,svg:'negative'},
]as const;
const four=['plan.dxf','native.json','fixtures.csv','zones.csv']as const;
const flags=['VITE_FLOOR_POINT_PLACEMENT_PILOT','VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE','VITE_WALKTHROUGH_PACKAGE_V4_PRIVATE','VITE_OPENING_LOCATION_PAIRED_DRAWING_V2_PRIVATE','VITE_GENERIC_OPENING_DETAIL_REFERENCE_V1_PRIVATE','VITE_ATELIER_DRAWING_REFERENCE_CHAIN_V1_PRIVATE'];
function inventory(){const files:string[]=[];const walk=(p:string)=>{for(const e of readdirSync(p)){const f=join(p,e),s=lstatSync(f);expect(s.isSymbolicLink()).toBe(false);if(s.isDirectory())walk(f);else{expect(s.isFile()).toBe(true);files.push(f)}}};walk(join(root,'src'));return[files.length,H(files.sort().map(f=>{const b=readFileSync(f);return relative(root,f)+'\0'+b.length+'\0'+H(b)+'\n'}).join(''))]}
function oldgate(){
 for(const x of HOLD_OLD){const b=readFileSync(x.path);expect(b.length).toBe(x.bytes);expect(H(b)).toBe(x.sha256)}
 const old=JSON.parse(readFileSync('/tmp/catalog-support-compact1319-native-raw-A0/receipt.json','utf8'));
 expect(old.terminal).toBe('CATALOG_SUPPORT_COMPACT_1319_NATIVE_RAW_A0_HOLD');expect(old.cases.map((r:{case:string,pass:boolean})=>[r.case,r.pass])).toEqual([['yoru',true],['hibiki',false]]);
 expect(existsSync('/tmp/catalog-support-compact1319-native-raw-B')).toBe(false);
 expect(existsSync('/tmp/catalog-support-compact1319-native-raw-A0/hibiki/ordinary-plan.svg')).toBe(false);
 return old;
}
function terminal(lane:string,mode:string,pass:boolean){return 'CATALOG_SUPPORT_RAW_V2_'+lane.toUpperCase().replaceAll('-','_')+'_'+mode+(pass?'_PASS_ONLY':'_HOLD')}
function readArm(prefix:string,lane:string,mode:string,source:(number|string)[]){
 const dir=prefix+'-'+mode,r=JSON.parse(readFileSync(join(dir,'receipt.json'),'utf8'));
 expect(r.terminal).toBe(terminal(lane,mode,true));expect(r.source).toEqual(source);expect(r.cases.length).toBe(3);expect(r.expectedFiles).toBe(14);
 const map:Record<string,Record<string,Buffer>>={};
 for(const input of inputs){const x=r.cases.find((y:{case:string})=>y.case===input.case);expect(x.pass).toBe(true);expect(x.inputSHA).toBe(input.sha);expect(x.ordinarySVGStatus).toBe(input.svg==='positive'?'SVG_WRITTEN':'EXACT_HOLD_NO_SVG');
  const names=input.svg==='positive'?['ordinary-plan.svg',...four]:[...four];expect(Object.keys(x.files).sort()).toEqual([...names].sort());
  expect(readdirSync(join(dir,input.case)).sort()).toEqual([...names].sort());
  if(input.svg==='negative'){expect(x.errorMessage).toBe(HIBIKI_ERROR);expect(x.noSvgOutput).toBe(true);}
  map[input.case]={};
  for(const name of names){const b=readFileSync(join(dir,input.case,name));expect(b.length).toBe(x.files[name].bytes);expect(H(b)).toBe(x.files[name].sha256);map[input.case]![name]=b;}
 }
 return {receipt:r,files:map};
}
it('chain-inclusive ordinary raw v2: two positive JIS SVG cases, HIBIKI exact unchanged negative, four native outputs for all three; actual source only',async()=>{
 const lane=process.env.FP_CATALOG_SUPPORT_RAW_V2_LANE;expect(lane).toBe('chain-combined');const combo=lane==='chain-combined',prefix=combo?comboPrefix:isoPrefix;
 const mode=process.env.FP_CATALOG_SUPPORT_RAW_V2_MODE;expect(['A0','B','A1']).toContain(mode);const out=prefix+'-'+mode;
 expect(process.env.FP_CATALOG_SUPPORT_RAW_V2_OUT).toBe(out);expect(existsSync(out)).toBe(false);
 for(const f of flags)expect(process.env[f]).toBeUndefined();
 const source=mode==='B'?(combo?combined:compact):(combo?ghost:base);expect(inventory()).toEqual(source);const preserved=oldgate();
 const a0=mode==='A0'?null:readArm(prefix,lane!, 'A0',combo?ghost:base);
 if(mode==='A1'){const b=JSON.parse(readFileSync(join(prefix+'-B','receipt.json'),'utf8'));expect([terminal(lane!,'B',true),terminal(lane!,'B',false)]).toContain(b.terminal);expect(b.source).toEqual(combo?combined:compact);}
 let isolated=null as ReturnType<typeof readArm>|null;
 if(combo){const indep=readFileSync(isoPrefix+'-independent.json');expect(H(indep)).toBe('f73aa0c6ebc55c01b1f30b604bb79f3a5eef7da414a6378f77d8ee29987c7563');const ix=JSON.parse(indep.toString());expect(ix.terminal).toBe('CATALOG_SUPPORT_RAW_V2_ISOLATED_ABA_RAW_PASS_ONLY');expect(ix.actualRawFilesPerArm).toBe(14);expect(ix.directExactA0BA1).toBe(true);
 for(const arm of ['A0','B','A1']){expect(H(readFileSync(join(isoPrefix+'-'+arm,'receipt.json')))).toBe(ix.receipts[arm].receiptSHA256);expect(H(readFileSync(isoPrefix+'-'+arm+'.log'))).toBe(ix.receipts[arm].logSHA256);}
 isolated=readArm(isoPrefix,'isolated','A0',base);for(const arm of ['B','A1']){const z=readArm(isoPrefix,'isolated',arm,arm==='B'?compact:base);for(const input of inputs)for(const k of Object.keys(isolated.files[input.case]!))expect(z.files[input.case]![k]).toEqual(isolated.files[input.case]![k]);}}
 mkdirSync(out);const records:Record<string,unknown>[]=[];let pass=false;
 const receipt=()=>writeFileSync(join(out,'receipt.json'),JSON.stringify({terminal:terminal(lane!,mode!,pass),lane,mode,source,expectedFiles:14,expectedPositiveSVG:2,expectedNegativeSVG:1,oldA0HoldPreserved:true,cases:records,actualBrowser:false,uiEventActual:false,realDownload:false,pdfActual:false,glbActual:false,zipActual:false,publicActivation:false,adoption:false},null,2)+'\n');
 try{
  for(const input of inputs){
   const r:Record<string,unknown>={case:input.case,pass:false,inputSHA:input.sha};records.push(r);receipt();
   const file=join(root,input.path),b=readFileSync(file);expect(H(b)).toBe(input.sha);expect(b.length).toBe(input.bytes);
   const doc=parseDocument(b.toString());if(!doc)throw Error('original native parse');expect(doc.project.id).toBe(input.projectId);expect(doc.updatedAt).toBe(input.revision);expect(doc.fixtures.length).toBe(input.fixtures);
   const cap=captureCanonicalDocument(doc);expect(cap).not.toBeNull();
   const dir=join(out,input.case);mkdirSync(dir);const files:Record<string,Buffer>={};let svg:Buffer|undefined,error:unknown;
   try{svg=Buffer.from(buildPlanSvg(doc,{levelId:'level_ground',drawingScaleMode:'jis',respectLayerVisibility:false}));}catch(e){error=e;}
   r.errorMessage=error instanceof Error?error.message:error===undefined?null:String(error);
   if(input.svg==='positive'){
    expect(error).toBeUndefined();expect(svg).toBeDefined();files['ordinary-plan.svg']=svg!;r.ordinarySVGStatus='SVG_WRITTEN';
   }else{
    expect(error).toBeInstanceOf(Error);expect((error as Error).message).toBe(HIBIKI_ERROR);expect(svg).toBeUndefined();
    r.ordinarySVGStatus='EXACT_HOLD_NO_SVG';r.noSvgOutput=true;
   }
   receipt();
   for(const [k,v]of Object.entries({'plan.dxf':dxfBlob(doc,{levelId:'level_ground'}),'native.json':jsonBlob(doc),'fixtures.csv':fixturesCsvBlob(doc,{levelId:'level_ground'}),'zones.csv':zonesCsvBlob(doc,{levelId:'level_ground'})}))files[k]=Buffer.from(await v.arrayBuffer());
   const names=input.svg==='positive'?['ordinary-plan.svg',...four]:[...four];expect(Object.keys(files).sort()).toEqual([...names].sort());
   for(const name of names)writeFileSync(join(dir,name),files[name]!,{flag:'wx'});
   if(input.svg==='negative')expect(existsSync(join(dir,'ordinary-plan.svg'))).toBe(false);
   const metas=Object.fromEntries(names.map(n=>[n,{bytes:files[n]!.length,sha256:H(files[n]!)}]));
   Object.assign(r,{projectId:input.projectId,nativeRevision:doc.updatedAt,canonicalSHA:H(cap!.canonicalText),files:metas});
   if(input.case==='yoru'){
    const old=preserved.cases[0];expect(old.canonicalSHA).toBe(r.canonicalSHA);for(const n of names){const raw=readFileSync(join('/tmp/catalog-support-compact1319-native-raw-A0/yoru',n));expect(raw.length).toBe(old.files[n].bytes);expect(H(raw)).toBe(old.files[n].sha256);expect(files[n]!).toEqual(raw)}r.firstHoldPositiveYoruRawExact=true;
   }
   if(input.case==='atelier'){
    expect(r.canonicalSHA).toBe('e6ef6fea421e53931b98c337ebdab44b599c2ebeaacd1074ecf62f44a02e6bbc');
    expect(metas).toEqual(ATELIER_PRIOR);r.historicalV3FiveHashExact=true;
   }
   if(a0){const prior=a0.receipt.cases.find((x:{case:string})=>x.case===input.case);expect(prior.canonicalSHA).toBe(r.canonicalSHA);for(const n of names)expect(files[n]!).toEqual(a0.files[input.case]![n]);r.directExactA0=true;}
   if(isolated){const prior=isolated.receipt.cases.find((x:{case:string})=>x.case===input.case);expect(prior.canonicalSHA).toBe(r.canonicalSHA);for(const n of names)expect(files[n]!).toEqual(isolated.files[input.case]![n]);r.directExactIsolatedA0=true;}
   expect(captureCanonicalDocument(doc)).toEqual(cap);expect(readFileSync(file)).toEqual(b);expect(inventory()).toEqual(source);r.sourceUnchanged=true;r.documentUnchanged=true;r.pass=true;receipt();
  }
  expect(records.length).toBe(3);expect(records.every(x=>x.pass===true)).toBe(true);oldgate();pass=true;
 }finally{receipt()}
},120000);
