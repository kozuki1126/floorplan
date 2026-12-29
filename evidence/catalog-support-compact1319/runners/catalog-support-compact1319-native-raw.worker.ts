import {it,expect} from 'vitest';
import {readFileSync,writeFileSync,mkdirSync,readdirSync,lstatSync,existsSync} from 'node:fs';
import {relative,join} from 'node:path';
import {createHash} from 'node:crypto';
import {parseDocument} from '../src/lib/storage';
import {captureCanonicalDocument} from '../src/lib/a3RecoveryCanonicalSource';
import {buildPlanSvg} from '../src/lib/planSvg';
import {jsonBlob,dxfBlob,fixturesCsvBlob,zonesCsvBlob} from '../src/lib/exporters';
const H=(b:string|Buffer)=>createHash('sha256').update(b).digest('hex');
const root=process.cwd(),prefix='/tmp/catalog-support-compact1319-native-raw';
const base=[1317,"08bd8f958902991d05aa199acd2b6a159af6041df92fd82e0a895096a7d5c7b5"],candidate=[1319,"b265f62c0158a0f59a62e4a74444c1d992d7b79e61830f5ab69bcc5ea772d123"];
const inputs=[
 {case:'yoru',path:'evidence/fictional-store-audit-20261227/ramen.floorplan.json',sha:'c40c6c344e23c54cff0207fbbe0b6d6fed4999a246d0d909848c86a699f62ad8',bytes:38226,projectId:'business-sample-fictional-ramen-yoru',revision:'2026-12-27T09:45:08.151Z',fixtures:24},
 {case:'hibiki',path:'evidence/fictional-bakery-foodretail-20261227/food-retail.project.json',sha:'1b7fec7027a4beaf35c559b470f0f95e8a6090404cdaffeedb02930ed58a7ddd',bytes:55795,projectId:'fictional-mini-super-hibiki-20261227',revision:'2026-12-27T09:00:00.000Z',fixtures:28},
]as const;
const names=['ordinary-plan.svg','plan.dxf','native.json','fixtures.csv','zones.csv']as const;
const flags=['VITE_FLOOR_POINT_PLACEMENT_PILOT','VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE','VITE_WALKTHROUGH_PACKAGE_V4_PRIVATE','VITE_OPENING_LOCATION_PAIRED_DRAWING_V2_PRIVATE','VITE_GENERIC_OPENING_DETAIL_REFERENCE_V1_PRIVATE'];
function inventory(){const files:string[]=[];const walk=(p:string)=>{for(const e of readdirSync(p)){const f=join(p,e),s=lstatSync(f);expect(s.isSymbolicLink()).toBe(false);if(s.isDirectory())walk(f);else{expect(s.isFile()).toBe(true);files.push(f)}}};walk(join(root,'src'));return[files.length,H(files.sort().map(f=>{const b=readFileSync(f);return relative(root,f)+'\0'+b.length+'\0'+H(b)+'\n'}).join(''))]}
it('exact current source ordinary native five-file A0/B/A1 data-only parity across two original fictional stores',async()=>{
 const mode=process.env.FP_CATALOG_SUPPORT_RAW_MODE;expect(['A0','B','A1']).toContain(mode);const out=prefix+'-'+mode;
 expect(process.env.FP_CATALOG_SUPPORT_RAW_OUT).toBe(out);expect(existsSync(out)).toBe(false);
 for(const f of flags)expect(process.env[f]).toBeUndefined();
 const source=mode==='B'?candidate:base;expect(inventory()).toEqual(source);
 const prior=mode==='A0'?null:JSON.parse(readFileSync(join(prefix+'-A0','receipt.json'),'utf8'));
 if(prior){expect(prior.terminal).toBe('CATALOG_SUPPORT_COMPACT_1319_NATIVE_RAW_A0_PASS_ONLY');expect(prior.source).toEqual(base);expect(prior.cases.length).toBe(2);}
 if(mode==='A1'){const b=JSON.parse(readFileSync(join(prefix+'-B','receipt.json'),'utf8'));expect(['CATALOG_SUPPORT_COMPACT_1319_NATIVE_RAW_B_PASS_ONLY','CATALOG_SUPPORT_COMPACT_1319_NATIVE_RAW_B_HOLD']).toContain(b.terminal);expect(b.source).toEqual(candidate);}
 mkdirSync(out);const records:Record<string,unknown>[]=[];let pass=false;
 const receipt=()=>writeFileSync(join(out,'receipt.json'),JSON.stringify({terminal:pass?'CATALOG_SUPPORT_COMPACT_1319_NATIVE_RAW_'+mode+'_PASS_ONLY':'CATALOG_SUPPORT_COMPACT_1319_NATIVE_RAW_'+mode+'_HOLD',mode,source,cases:records,actualBrowser:false,uiEventActual:false,realDownload:false,pdfActual:false,glbActual:false,zipActual:false,publicActivation:false,adoption:false},null,2)+'\n');
 try{
  for(const input of inputs){
   const r:Record<string,unknown>={case:input.case,pass:false};records.push(r);receipt();
   const p=join(root,input.path),b=readFileSync(p);expect(H(b)).toBe(input.sha);expect(b.length).toBe(input.bytes);
   const doc=parseDocument(b.toString());if(!doc)throw Error('original native parse');
   expect(doc.project.id).toBe(input.projectId);expect(doc.updatedAt).toBe(input.revision);expect(doc.fixtures.length).toBe(input.fixtures);
   const cap=captureCanonicalDocument(doc);expect(cap).not.toBeNull();
   const dir=join(out,input.case);mkdirSync(dir);
   const files:Record<string,Buffer>={'ordinary-plan.svg':Buffer.from(buildPlanSvg(doc,{levelId:'level_ground',drawingScaleMode:'jis',respectLayerVisibility:false}))};
   for(const [k,v]of Object.entries({'plan.dxf':dxfBlob(doc,{levelId:'level_ground'}),'native.json':jsonBlob(doc),'fixtures.csv':fixturesCsvBlob(doc,{levelId:'level_ground'}),'zones.csv':zonesCsvBlob(doc,{levelId:'level_ground'})}))files[k]=Buffer.from(await v.arrayBuffer());
   expect(Object.keys(files).sort()).toEqual([...names].sort());for(const name of names)writeFileSync(join(dir,name),files[name]!,{flag:'wx'});
   const metas=Object.fromEntries(names.map(n=>[n,{bytes:files[n]!.length,sha256:H(files[n]!)}]));
   Object.assign(r,{inputSHA:input.sha,projectId:input.projectId,nativeRevision:doc.updatedAt,canonicalSHA:H(cap!.canonicalText),files:metas});
   if(prior){const a=prior.cases.find((x:{case:string})=>x.case===input.case);expect(a.pass).toBe(true);expect(a.inputSHA).toBe(input.sha);expect(a.canonicalSHA).toBe(H(cap!.canonicalText));
    for(const name of names){const raw=readFileSync(join(prefix+'-A0',input.case,name));expect(raw.length).toBe(a.files[name].bytes);expect(H(raw)).toBe(a.files[name].sha256);expect(files[name]!).toEqual(raw);}r.directExactA0=true;}
   expect(captureCanonicalDocument(doc)).toEqual(cap);expect(readFileSync(p)).toEqual(b);
   expect(inventory()).toEqual(source);r.sourceUnchanged=true;r.documentUnchanged=true;r.pass=true;receipt();
  }
  pass=records.length===2&&records.every(r=>r.pass===true);expect(pass).toBe(true);
 }finally{receipt()}
},120000);
