import {it,expect} from 'vitest';
import {readFileSync,writeFileSync,mkdirSync,existsSync,readdirSync} from 'node:fs';
import {relative,join} from 'node:path';
import {createHash} from 'node:crypto';
import {parseDocument,makeDocument} from '../src/lib/storage';
import {captureHibikiContinuationReferenceNativeSourceV2,createHibikiContinuationReferenceActionControllerV2,type HibikiContinuationReferenceScopeV2} from '../src/lib/hibikiContinuationReferenceSessionV2';
import {captureCanonicalDocument} from '../src/lib/a3RecoveryCanonicalSource';
import {createHibikiNativeContinuationPdfActionControllerV1} from '../src/lib/hibikiNativeContinuationPdfSessionV1';
import {createHibikiFullNativePdfActionControllerV2} from '../src/lib/hibikiFullNativePdfSessionV2';
import {loadA3NativeVectorFontV1} from '../src/lib/a3NativeVectorFontLoaderV1';
import {createHibikiLinkedPrimaryReferenceActionControllerV4} from '../src/lib/hibikiLinkedPrimaryReferenceSessionV4';
import {createHibikiLinkedPrimaryReferenceActionControllerV3} from '../src/lib/hibikiLinkedPrimaryReferenceSessionV3';
import {buildPlanSvg,observeDensePrimaryLayoutV1,buildPrivateHibikiLinkedPrimaryReferenceV3} from '../src/lib/planSvg';
import {jsonBlob,dxfBlob,fixturesCsvBlob,zonesCsvBlob} from '../src/lib/exporters';
import {fixtureSpecificationAuditCsvBlob} from '../src/lib/fixtureSpecificationAudit';
const ROOT=process.cwd(),MODE=process.env.HIBIKI_CONTINUATION_PRIVATE_RAW_ARM!,OUT='/workspace/scratch/ccdb7c42ce26/hibiki-native-full-pdf-v2-keyboard1436-work/raw-'+MODE,PRIOR='/tmp/catalog-support-compact1319-native-raw-v2-A0';
const H=(b:string|Buffer)=>createHash('sha256').update(b).digest('hex');
const CASES=[
 ['yoru','evidence/fictional-store-audit-20261227/ramen.floorplan.json','c40c6c344e23c54cff0207fbbe0b6d6fed4999a246d0d909848c86a699f62ad8'],
 ['atelier','assets/samples/fictional-projects/atelier-facility.floorplan.json','464a7b04ab0bf52c01ceee51754f0df447aa7769435de5c328759fb6e8ab4dc0'],
 ['hibiki','assets/samples/fictional-projects/hibiki-original.floorplan.json','1b7fec7027a4beaf35c559b470f0f95e8a6090404cdaffeedb02930ed58a7ddd']
]as const;
const ERROR='製図表の収容不可：ゾーン表の続き図面が必要です（出力保留）';
function inv(){const rows:Array<[string,number,string]>=[];function walk(p:string){for(const e of readdirSync(p,{withFileTypes:true})){const q=join(p,e.name);if(e.isDirectory())walk(q);else if(e.isFile()){const b=readFileSync(q);rows.push([relative(ROOT,q),b.length,H(b)])}else throw Error('nonregular src')}}walk(ROOT+'/src');rows.sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0);return[rows.length,H(rows.map(([p,n,h])=>p+'\0'+n+'\0'+h+'\n').join(''))]}
it('actual ordinary native raw parity against historical compact baseline; HIBIKI negative preserved',async()=>{
 expect(['A0','B','A1']).toContain(MODE);expect(existsSync(OUT)).toBe(false);
 const source=MODE==='B'?[1450,'00f1c041a6f113d4db8e0553f9eee806057061a426d5628bad4f55b4d2984236']:[1436,'be6518b0b846dd9c3704e9dcbcbe345de5c01181cd828ba846d8ef3b801e7915'];expect(inv()).toEqual(source);
 for(const k of ['VITE_FLOOR_POINT_PLACEMENT_PILOT','VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE','VITE_WALKTHROUGH_PACKAGE_V4_PRIVATE','VITE_OPENING_LOCATION_PAIRED_DRAWING_V2_PRIVATE','VITE_GENERIC_OPENING_DETAIL_REFERENCE_V1_PRIVATE','VITE_ATELIER_DRAWING_REFERENCE_CHAIN_V1_PRIVATE','VITE_CONTINUATION_SCHEDULE_REFERENCE_PACKAGE_V1_PRIVATE','VITE_CONTINUATION_SCHEDULE_REFERENCE_PACKAGE_V2_PRIVATE','VITE_HIBIKI_LINKED_PRIMARY_REFERENCE_PACKAGE_V3_PRIVATE','VITE_FOS_DOUBLE_PRIVATE_REFERENCE_V1','VITE_ARCHIVE_GENERATED_REFERENCE_PANEL_V1','VITE_HIBIKI_LINKED_PRIMARY_REFERENCE_PACKAGE_V4_PRIVATE','VITE_FLOOR_POINT_EXTENDED_PRESETS_V2','VITE_HIBIKI_NATIVE_CONTINUATION_PDF_V1','VITE_HIBIKI_FULL_NATIVE_PDF_V2','VITE_BUILTIN_EXTERNAL_DELIVERY_V1','VITE_ARCHIVE_GENERATED_REFERENCE_PANEL_V2','VITE_FLOOR_POINT_KEYBOARD_ANCHOR_V1'])expect(process.env[k]).toBeUndefined();
 const old=JSON.parse(readFileSync(PRIOR+'/receipt.json','utf8'));expect(old.terminal).toBe('CATALOG_SUPPORT_RAW_V2_ISOLATED_A0_PASS_ONLY');
 mkdirSync(OUT);const receipt:any={terminal:'HOLD',mode:MODE,source,cases:[],actualBrowser:false,realDownload:false,pdfActual:false,glbActual:false,zipActual:false,privateActionSimulated:false,adoption:false};const save=()=>writeFileSync(OUT+'/receipt.json',JSON.stringify(receipt,null,2)+'\n');save();
 try{
 for(const [name,path,pin]of CASES){
  const raw=readFileSync(join(ROOT,path));expect(H(raw)).toBe(pin);
  const d=parseDocument(raw.toString('utf8'));if(!d)throw Error('native parse HOLD');const before=captureCanonicalDocument(d);
  const prior=old.cases.find((x:any)=>x.case===name);expect(prior.pass).toBe(true);
  const dir=join(OUT,name);mkdirSync(dir);
  const generate=async()=>{
   const out:Record<string,Buffer>={};let svg:string|undefined,err:unknown;
   try{svg=buildPlanSvg(d,{levelId:'level_ground',drawingScaleMode:'jis',respectLayerVisibility:false})}catch(e){err=e}
   if(name==='hibiki'){expect(err).toBeInstanceOf(Error);expect((err as Error).message).toBe(ERROR);expect(svg).toBeUndefined()}
   else{expect(err).toBeUndefined();out['ordinary-plan.svg']=Buffer.from(svg!)}
   for(const [k,v]of Object.entries({'plan.dxf':dxfBlob(d,{levelId:'level_ground'}),'native.json':jsonBlob(d),'fixtures.csv':fixturesCsvBlob(d,{levelId:'level_ground'}),'zones.csv':zonesCsvBlob(d,{levelId:'level_ground'}),'specification.csv':fixtureSpecificationAuditCsvBlob(d,{levelId:'level_ground'})}))out[k]=Buffer.from(await v.arrayBuffer());
   return out;
  };
  const files=await generate();
  if(name==='hibiki'){
   const source=captureHibikiContinuationReferenceNativeSourceV2(d,'confirmed-import',1,raw.toString('utf8'));if(!source)throw Error('authentic input HOLD');
   const live=makeDocument(d.project,d.zones,d.fixtures,d.obstacles,{levels:d.levels,verticalConnections:d.verticalConnections,walls:d.walls,openings:d.openings,ceilings:d.ceilings,fixtureTypes:d.fixtureTypes,materials:d.materials,assets:d.assets,underlays:d.underlays,viewSettings:d.viewSettings});
   const scope:HibikiContinuationReferenceScopeV2={source,liveDocument:live,owner:{},presentOwner:{},replacementEpoch:1,levelId:'level_ground',levelGeneration:1,modeGeneration:1,interactionMode:'viewing',viewMode:'plan',scopeAllowed:true,startAllowed:true};
   const captured:Array<{blob:Blob;filename:string}>=[];let consent=0;
   const c=createHibikiContinuationReferenceActionControllerV2({enabled:true,readScope:()=>scope,stillLive:()=>true,confirm:async()=>{consent++;return true},save:(blob,filename)=>captured.push({blob,filename})});
   const result=await c.request();expect(result.state).toBe('saved');expect(consent).toBe(1);expect(captured).toHaveLength(1);
   const data=Buffer.from(await captured[0]!.blob.arrayBuffer());expect(H(data)).toBe('555ae7f236df1ddbe1cdda1806076badce754add8a592093fd953ae695df1fef');expect(data).toEqual(readFileSync('/tmp/hibiki-zip-v2-compact-1341-actual/continuation-full-width-v2.zip'));expect(captured[0]!.filename).toBe('A-01-全幅続き表のみ-参考.zip');expect(data).toEqual(readFileSync('/tmp/hibiki-continuation-ui-v2-nudge-1349-raw-B/private-continuation-reference.zip'));expect(data).toEqual(readFileSync('/tmp/fos-near-reuse-rebase-20261229-typed/raw-B/private-continuation-reference.zip'));
   expect(data).toEqual(readFileSync('/tmp/fos-private-reference-ui-after-search1360/raw-B/private-continuation-reference.zip'));expect(data).toEqual(readFileSync('/workspace/scratch/ccdb7c42ce26/floor-point-extended-presets-v2-work/raw-B/private-continuation-reference.zip'));expect(data).toEqual(readFileSync('/workspace/scratch/ccdb7c42ce26/hibiki-linked-primary-reference-v4-floor1401-work/raw-B/private-continuation-reference.zip'));expect(data).toEqual(readFileSync('/workspace/scratch/ccdb7c42ce26/archive-bagging-private-panel-v2-typed-work/raw-B/private-continuation-reference.zip'));expect(data).toEqual(readFileSync('/workspace/scratch/ccdb7c42ce26/floor-point-anchor-keyboard1432-work/raw-B/private-continuation-reference.zip'));writeFileSync(join(OUT,'private-continuation-reference.zip'),data,{flag:'wx'});receipt.privateActionSimulated=true;receipt.privateRawArchiveProduced=true;receipt.privateArchiveSHA=H(data);
   const linked:Array<{blob:Blob;filename:string}>=[];let linkedConsent=0;
   const lc=createHibikiLinkedPrimaryReferenceActionControllerV3({enabled:true,readScope:()=>scope,stillLive:()=>true,runtime:{observer:observeDensePrimaryLayoutV1,renderer:buildPrivateHibikiLinkedPrimaryReferenceV3},confirm:async()=>{linkedConsent++;return true},save:(blob,filename)=>linked.push({blob,filename})});
   const lr=await lc.request();expect(lr.state).toBe('saved');expect(linkedConsent).toBe(1);expect(linked).toHaveLength(1);
   const linkedData=Buffer.from(await linked[0]!.blob.arrayBuffer());expect(linkedData.length).toBe(237931);expect(H(linkedData)).toBe('c02bc90df4eb4a6f2927a5a25fdb46c1026706e6ffdfc9ba3a68146cd786227f');expect(linkedData).toEqual(readFileSync('/tmp/hibiki-linked-primary-v3-1352-actual/linked-primary-reference-v3.zip'));expect(linked[0]!.filename).toBe('FP-01-平面図・続き表-参考.zip');
   writeFileSync(join(OUT,'private-linked-primary-reference.zip'),linkedData,{flag:'wx'});receipt.privateLinkedActionSimulated=true;receipt.privateLinkedArchiveSHA=H(linkedData);
   const revised:Array<{blob:Blob;filename:string}>=[];let revisedConsent=0;
   const v4=createHibikiLinkedPrimaryReferenceActionControllerV4({enabled:true,readScope:()=>scope,stillLive:()=>true,runtime:{observer:observeDensePrimaryLayoutV1,renderer:buildPrivateHibikiLinkedPrimaryReferenceV3},confirm:async()=>{revisedConsent++;return true},save:(blob,filename)=>revised.push({blob,filename})});
   const vr=await v4.request();expect(vr.state).toBe('saved');expect(revisedConsent).toBe(1);expect(revised).toHaveLength(1);
   const v4Data=Buffer.from(await revised[0]!.blob.arrayBuffer());expect(v4Data.length).toBe(238196);expect(H(v4Data)).toBe('2010d485702431db18f1bedbd1bd6eff8dc7d4a1ed61e73a676cab279efe30f3');expect(v4Data).toEqual(readFileSync('/tmp/hibiki-linked-primary-reference-v4-prediction/predicted-v4.zip'));expect(revised[0]!.filename).toBe('FP-01-平面図・続き表-参考-改訂4.zip');
   writeFileSync(join(OUT,'private-linked-primary-reference-v4.zip'),v4Data,{flag:'wx'});receipt.privateRevisedActionSimulated=true;receipt.privateRevisedArchiveSHA=H(v4Data);
   const packageSaved:Array<{blob:Blob;filename:string}>=[];let packageConsent=0,fetchCount=0;
   const font=new Uint8Array(readFileSync('/workspace/scratch/ccdb7c42ce26/hibiki-native-full-pdf-v2-keyboard1436-work/dist-full/a3-vector-fonts/v1.floorplan-a3-native-vector-fontpack.json'));
   const loader=(signal:AbortSignal)=>loadA3NativeVectorFontV1('https://private.example.test/','https://private.example.test/',signal,async()=>{fetchCount++;return new Response(font,{headers:{'content-length':String(font.length)}})});
   const mc=createHibikiNativeContinuationPdfActionControllerV1({enabled:true,readScope:()=>scope,stillLive:()=>true,runtime:{observer:observeDensePrimaryLayoutV1,renderer:buildPrivateHibikiLinkedPrimaryReferenceV3},loadFont:loader,confirm:async()=>{packageConsent++;return true},save:(blob,filename)=>packageSaved.push({blob,filename})});
   expect(fetchCount).toBe(0);const mr=await mc.request();expect(mr.state).toBe('saved');expect(packageConsent).toBe(1);expect(fetchCount).toBe(1);expect(packageSaved).toHaveLength(1);
   const mb=Buffer.from(await packageSaved[0]!.blob.arrayBuffer());expect(mb.length).toBe(346090);expect(H(mb)).toBe('a82789ed5a067ea51e4aa25588fcbeda0324084e5a928cf96065ed2bc41a26d8');expect(mb).toEqual(readFileSync('/tmp/hibiki-v4-native-continuation-pdf-modifier-prediction/predicted.zip'));expect(packageSaved[0]!.filename).toBe('FP-01-平面図SVG・続き表PDF付き-参考.zip');
   writeFileSync(join(OUT,'private-v4-native-continuation-pdf-package.zip'),mb,{flag:'wx'});receipt.privateNativePdfActionSimulated=true;receipt.privateNativePdfArchiveSHA=H(mb);
   expect(mb).toEqual(readFileSync('/workspace/scratch/ccdb7c42ce26/hibiki-v4-native-continuation-pdf-modifier-archive1427-work/raw-B/private-v4-native-continuation-pdf-package.zip'));
   const fullSaved:Array<{blob:Blob;filename:string}>=[];let fullConsent=0,fullFetch=0,accept=false;
   const fullLoad=(signal:AbortSignal)=>loadA3NativeVectorFontV1('https://private.example.test/','https://private.example.test/',signal,async()=>{fullFetch++;return new Response(font,{headers:{'content-length':String(font.length)}})});
   const fc=createHibikiFullNativePdfActionControllerV2({enabled:true,readScope:()=>scope,stillLive:()=>true,runtime:{observer:observeDensePrimaryLayoutV1,renderer:buildPrivateHibikiLinkedPrimaryReferenceV3},loadFont:fullLoad,confirm:async()=>{fullConsent++;return accept},save:(blob,filename)=>fullSaved.push({blob,filename})});
   expect(fullFetch).toBe(0);expect((await fc.request()).state).toBe('cancelled');expect(fullConsent).toBe(1);expect(fullFetch).toBe(0);expect(fullSaved).toHaveLength(0);
   accept=true;const fr=await fc.request();expect(fr.state).toBe('saved');expect(fullConsent).toBe(2);expect(fullFetch).toBe(1);expect(fullSaved).toHaveLength(1);
   const fb=Buffer.from(await fullSaved[0]!.blob.arrayBuffer());expect(fb.length).toBe(486617);expect(H(fb)).toBe('5fd54d04617f15ba1da0320ec5b6dc4de0a015114bed3d3e94e68bc320fec630');expect(fb).toEqual(readFileSync('/tmp/hibiki-native-full-pdf-v2-prediction/predicted.zip'));expect(fullSaved[0]!.filename).toBe('FP-01-平面図・続き表PDF3枚-参考.zip');
   writeFileSync(join(OUT,'private-full-native-pdf-v2-package.zip'),fb,{flag:'wx'});receipt.privateFullNativePdfActionSimulated=true;receipt.fullNativePdfArchiveSHA=H(fb);receipt.fullNativePdfCancelledBeforeFetch=true;receipt.fullNativePdfAcceptedFetchedOnce=true;
   const after=await generate();expect(after).toEqual(files);
  }
  const meta:Record<string,unknown>={};for(const [k,v]of Object.entries(files)){if(k!=='specification.csv'){const p=readFileSync(join(PRIOR,name,k));expect(H(p)).toBe(prior.files[k].sha256);expect(v).toEqual(p);expect(v).toEqual(readFileSync(join('/tmp/catalog-support-compact-frozen1337-raw-B',name,k)));expect(v).toEqual(readFileSync(join('/tmp/hibiki-continuation-ui-v2-nudge-1349-raw-B',name,k)));}expect(v).toEqual(readFileSync(join('/tmp/fos-near-reuse-rebase-20261229-typed/raw-B',name,k)));expect(v).toEqual(readFileSync(join('/tmp/fos-private-reference-ui-after-search1360/raw-B',name,k)));expect(v).toEqual(readFileSync(join('/workspace/scratch/ccdb7c42ce26/floor-point-extended-presets-v2-work/raw-B',name,k)));expect(v).toEqual(readFileSync(join('/workspace/scratch/ccdb7c42ce26/hibiki-linked-primary-reference-v4-floor1401-work/raw-B',name,k)));expect(v).toEqual(readFileSync(join('/workspace/scratch/ccdb7c42ce26/archive-bagging-private-panel-v2-typed-work/raw-B',name,k)));expect(v).toEqual(readFileSync(join('/workspace/scratch/ccdb7c42ce26/floor-point-anchor-keyboard1432-work/raw-B',name,k)));writeFileSync(join(dir,k),v,{flag:'wx'});meta[k]={bytes:v.length,sha256:H(v)}}
  expect(captureCanonicalDocument(d)).toEqual(before);expect(inv()).toEqual(source);receipt.cases.push({case:name,filesHash:meta,directHistoricalRawExact:true,negativeNoSvg:name==='hibiki'});save();
 }
 expect(receipt.cases.length).toBe(3);expect(receipt.cases.reduce((n:number,x:any)=>n+Object.keys(x.filesHash).length,0)).toBe(17);expect(receipt.privateRawArchiveProduced).toBe(true);receipt.terminal='HIBIKI_FULL_NATIVE_PDF_V2_1450_RAW_'+MODE+'_PASS_ONLY';save();
 }catch(e){receipt.failure=String(e);save();throw e}
},120000);
