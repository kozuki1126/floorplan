import {it,expect} from 'vitest';
import {readFileSync,writeFileSync,mkdirSync,readdirSync,lstatSync,existsSync} from 'node:fs';
import {join,relative,resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {parseDocument} from '../src/lib/storage';
import {buildPlanSvg} from '../src/lib/planSvg';
import {buildOpeningLocationReferenceSheetV1} from '../src/lib/openingLocationReferenceSheetV1';
import {jsonBlob,dxfBlob,fixturesCsvBlob,zonesCsvBlob} from '../src/lib/exporters';
const H=(b:Buffer|string|Uint8Array)=>createHash('sha256').update(b).digest('hex');
const root=process.cwd(),out=process.env.FP_OPENING_LOCATION_OUT??'';
const expected=[1303,'ecec28f0e2c1d64754c45681f9ecbd621df65d0e9b81089af3ce5205056c9635'];
function inventory(){
 const paths:string[]=[];const walk=(p:string)=>{for(const e of readdirSync(p)){const f=join(p,e),s=lstatSync(f);expect(s.isSymbolicLink()).toBe(false);if(s.isDirectory())walk(f);else{expect(s.isFile()).toBe(true);paths.push(f);}}};walk(join(root,'src'));
 const h=createHash('sha256');for(const f of paths.sort()){const b=readFileSync(f);h.update(relative(root,f)+'\0'+b.length+'\0'+H(b)+'\n');}return [paths.length,h.digest('hex')];
}
const cases=[
 {id:'fos6',path:'/tmp/localmart-fos6-variant-v1.floorplan.json',sha:'7933813b078442ffeb6623f5dcc39f2ef2f07116be09251c7de7bebbce005f25'},
 {id:'wallpair',path:'/tmp/localmart-fos-wall-pair-variant-v2.floorplan.json',sha:'91bf8bd6fa56dcffd7c53db7d3d22ba99e2acafb739ad932712c4fbe9aec78df'}
];
it('explicit opening position reference on actual exact native source, ordinary output unchanged',async()=>{
 expect(out.startsWith('/tmp/opening-location-reference-actual-')).toBe(true);expect(resolve(out)).toBe(out);expect(existsSync(out)).toBe(false);
 expect(inventory()).toEqual(expected);mkdirSync(out);
 const receipt:Record<string,unknown>={terminal:'HOLD',source:expected,cases:[],primaryPlanRendered:false,drawingSetComplete:false,physicalAdmission:false,ordinaryAdmission:false};
 const save=()=>writeFileSync(join(out,'receipt.json'),JSON.stringify(receipt,null,2)+'\n');save();
 try{
  for(const c of cases){
   const raw=readFileSync(c.path);expect(H(raw)).toBe(c.sha);const doc=parseDocument(raw.toString('utf8'));if(!doc)throw Error('native parse HOLD');
   const before=JSON.stringify(doc),levelId='level_ground',target=join(out,c.id);mkdirSync(target);
   const base=Buffer.from(buildPlanSvg(doc,{levelId,drawingScaleMode:'jis',respectLayerVisibility:false}));
   const prior=readFileSync('/tmp/ceiling-mark-recovery-actual-v3-A0/'+c.id+'/plan.svg');expect(base.equals(prior)).toBe(true);
   const r=await buildOpeningLocationReferenceSheetV1(doc,levelId);
   if(!r.ok)throw Error(c.id+': '+r.issue);
   const files:Record<string,Uint8Array>={'ordinary-plan.svg':base,'opening-location.svg':Buffer.from(r.svg),'opening-location-manifest.json':Buffer.from(JSON.stringify(r.manifest,null,2)+'\n')};
   for(const [name,blob]of Object.entries({'plan.dxf':dxfBlob(doc,{levelId}),'fixtures.csv':fixturesCsvBlob(doc,{levelId}),'zones.csv':zonesCsvBlob(doc,{levelId}),'native.json':jsonBlob(doc)}))files[name]=new Uint8Array(await blob.arrayBuffer());
   for(const n of ['plan.dxf','fixtures.csv','zones.csv','native.json'])expect(Buffer.from(files[n]!).equals(readFileSync('/tmp/ceiling-mark-recovery-actual-v3-A0/'+c.id+'/'+n))).toBe(true);
   for(const [name,bytes]of Object.entries(files))writeFileSync(join(target,name),bytes,{flag:'wx'});
   expect(JSON.stringify(doc)).toBe(before);expect(H(readFileSync(c.path))).toBe(c.sha);expect(inventory()).toEqual(expected);
   (receipt.cases as unknown[]).push({id:c.id,nativeSHA:c.sha,files:Object.fromEntries(Object.entries(files).map(([n,b])=>[n,{sha256:H(b),bytes:b.length}]))});save();
  }
  receipt.terminal='OPENING_LOCATION_REFERENCE_SVG_ACTUAL_WRITTEN_ONLY';save();
 }catch(e){receipt.error=String(e);save();throw e;}
},120000);
