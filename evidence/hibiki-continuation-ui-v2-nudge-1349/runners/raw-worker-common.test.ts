import {it,expect} from 'vitest';
import {readFileSync,writeFileSync,mkdirSync,existsSync,readdirSync} from 'node:fs';
import {relative,join} from 'node:path';
import {createHash} from 'node:crypto';
import {parseDocument} from '../src/lib/storage';
import {captureCanonicalDocument} from '../src/lib/a3RecoveryCanonicalSource';
import {buildPlanSvg} from '../src/lib/planSvg';
import {jsonBlob,dxfBlob,fixturesCsvBlob,zonesCsvBlob} from '../src/lib/exporters';
const ROOT=process.cwd(),MODE=process.env.HIBIKI_CONTINUATION_PRIVATE_RAW_ARM!,OUT='/tmp/hibiki-continuation-ui-v2-nudge-1349-raw-'+MODE,PRIOR='/tmp/catalog-support-compact1319-native-raw-v2-A0';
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
 const source=MODE==='B'?[1349,'bd1642a479598b93e63b049448d8f24bc1074ed19765672bb86a40c6d37b32cd']:[1343,'e7a6a73353749f239ee17a3200c39fa7a97445e4f91597219e979d8933d4b9d0'];expect(inv()).toEqual(source);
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
   for(const [k,v]of Object.entries({'plan.dxf':dxfBlob(d,{levelId:'level_ground'}),'native.json':jsonBlob(d),'fixtures.csv':fixturesCsvBlob(d,{levelId:'level_ground'}),'zones.csv':zonesCsvBlob(d,{levelId:'level_ground'})}))out[k]=Buffer.from(await v.arrayBuffer());
   return out;
  };
  const files=await generate();
  // PRIVATE_ACTION_INSERTION_POINT
  const meta:Record<string,unknown>={};for(const [k,v]of Object.entries(files)){const p=readFileSync(join(PRIOR,name,k));expect(H(p)).toBe(prior.files[k].sha256);expect(v).toEqual(p);expect(v).toEqual(readFileSync(join('/tmp/catalog-support-compact-frozen1337-raw-B',name,k)));writeFileSync(join(dir,k),v,{flag:'wx'});meta[k]={bytes:v.length,sha256:H(v)}}
  expect(captureCanonicalDocument(d)).toEqual(before);expect(inv()).toEqual(source);receipt.cases.push({case:name,filesHash:meta,directHistoricalRawExact:true,negativeNoSvg:name==='hibiki'});save();
 }
 expect(receipt.cases.length).toBe(3);receipt.terminal='HIBIKI_CONTINUATION_UI_NATIVE_RAW_'+MODE+'_PASS_ONLY';save();
 }catch(e){receipt.failure=String(e);save();throw e}
},120000);
