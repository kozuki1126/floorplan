/** Private offline placement→native + actual ordinary exporter audit.
 * No DOM, no browser, no renderer, no production change. Root grant only. */
import {describe,it,expect,vi} from 'vitest';
import {createHash} from 'node:crypto';
import {readFileSync,readdirSync,mkdirSync,writeFileSync,existsSync} from 'node:fs';
import {resolve,relative} from 'node:path';
import {historyReducer,historyStateFromDocument} from './AppFloorPointPilot';
import {parseDocument,makeDocument} from './lib/storage';
import {beginFloorPointPlacement,previewFloorPointPlacement,floorPointTicksFromNumeric} from './lib/floorPointPlacementIntentV1';
import {walkthroughSourceCanonicalV1} from './lib/walkthroughPlanV1';
import {jsonBlob,dxfBlob,svgBlob,fixturesCsvBlob,zonesCsvBlob} from './lib/exporters';
import {fixtureSpecificationAuditCsvBlob} from './lib/fixtureSpecificationAudit';
import type {FloorplanDocument} from './types';
const SOURCE='5d1c415c754247b6aae0c0fbecabd90b09c1816696526cbbf7e0d95ea1ea0c8f';
const INPUT='c40c6c344e23c54cff0207fbbe0b6d6fed4999a246d0d909848c86a699f62ad8';
const PRESET='hoshizaki-hr120bt-handle683',FIXTURE='private-floor-point-cad-hr-001';
const ASSET='builtin-hoshizaki-hr120bt-handle683-0.1.0-near-53735430e539';
const self='src/FloorPointCadOfflineYoruPrivateActual.test.ts';
const sha=(b:Uint8Array|string)=>createHash('sha256').update(b).digest('hex');
function sourceInventory(){
 const root=process.cwd(),rows:Array<[string,number,string]>=[];
 function walk(dir:string){for(const e of readdirSync(dir,{withFileTypes:true})){const p=resolve(dir,e.name);if(e.isDirectory())walk(p);else if(e.isFile()){const k=relative(root,p).replaceAll('\\','/');if(k!==self){const b=readFileSync(p);rows.push([k,b.length,sha(b)]);}}else throw Error('unexpected source entry '+p);}}
 walk(resolve(root,'src'));rows.sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0);
 return [rows.length,sha(rows.map(([p,n,h])=>p+'\0'+n+'\0'+h+'\n').join(''))];
}
function documentFor(h:ReturnType<typeof historyStateFromDocument>){
 const {project,zones,fixtures,obstacles,levels,verticalConnections,walls,openings,ceilings,fixtureTypes,materials,assets,underlays,viewSettings}=h;
 return makeDocument(project,zones,fixtures,obstacles,{levels,verticalConnections,walls,openings,ceilings,fixtureTypes,materials,assets,underlays,viewSettings});
}
const normalized=(d:FloorplanDocument)=>{const {updatedAt,...rest}=d;return rest;};
async function ordinary(d:FloorplanDocument){const options={levelId:'level_ground'};return {
 json:jsonBlob(d),svg:await svgBlob(d,options),dxf:dxfBlob(d,options),
 'fixtures.csv':fixturesCsvBlob(d,options),'zones.csv':zonesCsvBlob(d,options),'specifications.csv':fixtureSpecificationAuditCsvBlob(d,options),
};}
describe('offline exact source placement CAD diagnostic',()=>{
 it('ordinary A0/B/A1 source export and walkthrough invalidation; independent metadata audit follows',async()=>{
  const out=process.env.FLOOR_POINT_CAD_OUT;
  expect(out).toMatch(/^\/tmp\/[A-Za-z0-9_.-]+$/);if(!out||existsSync(out))throw Error('fresh evidence output required');
  expect(sourceInventory()).toEqual([1271,SOURCE]);mkdirSync(out);
  const raw=readFileSync(resolve('evidence/fictional-store-audit-20261227/ramen.floorplan.json'));
  expect(sha(raw)).toBe(INPUT);
  vi.useFakeTimers({toFake:['Date']});vi.setSystemTime(new Date('2026-12-26T04:35:00.000Z'));
  const receipt:Record<string,unknown>={terminal:'HOLD',source:[1271,SOURCE],sourceInput:INPUT,target:FIXTURE,checks:[],outputs:{},scope:'actual source reducer + ordinary exporter functions; no browser/renderer/certification'};
  const save=()=>writeFileSync(resolve(out,'receipt.json'),JSON.stringify(receipt,null,2)+'\n');
  save();
  try{
   const original=parseDocument(raw.toString('utf8'));if(!original)throw Error('native source parser rejected');
   expect(normalized(original)).toEqual(normalized(JSON.parse(raw.toString('utf8')) as FloorplanDocument));
   expect(original.project.id).toBe('business-sample-fictional-ramen-yoru');expect(original.fixtures).toHaveLength(24);expect(original.assets).toHaveLength(12);
   const h={past:[],present:historyStateFromDocument(original),future:[],lastKey:null,lastTime:0};
   const a0=documentFor(h.present);expect(normalized(a0)).toEqual(normalized(original));
   const a0Text=JSON.stringify(a0),a0Canon=walkthroughSourceCanonicalV1(a0);expect(a0Canon).not.toBeNull();
   const l=beginFloorPointPlacement(a0,PRESET,'level_ground',1);if(!l.ok)throw Error(l.reason);
   const point=floorPointTicksFromNumeric(50001,22002);if(!point)throw Error('exact numeric point rejected');
   const shown=previewFloorPointPlacement(l.lease,a0,1,point);if(!shown.ok)throw Error(shown.reason);
   expect(shown.cornerDeciMm).toEqual([44001,18587]);expect(JSON.stringify(a0)).toBe(a0Text);
   const b=historyReducer(h,{type:'commitFloorPointPilot',requestId:2,expectedHistory:h,epoch:1,lease:l.lease,shown,fixtureId:FIXTURE});
   expect(b.floorPointPilotReceipt).toMatchObject({ok:true,fixtureId:FIXTURE});
   const bd=documentFor(b.present),f=bd.fixtures.find(q=>q.id===FIXTURE);if(!f)throw Error('committed fixture absent');
   expect(f).toMatchObject({x:4.4001,y:1.8587,width:1.2,depth:.683,height:1.91,rotation:0,assetPresetId:PRESET,fixtureTypeId:'type_'+FIXTURE});
   expect(bd.fixtureTypes.find(q=>q.id===f.fixtureTypeId)?.assetModelId).toBe(ASSET);expect(bd.assets).toEqual(a0.assets);
   const back={...bd,fixtures:bd.fixtures.filter(x=>x.id!==FIXTURE),fixtureTypes:bd.fixtureTypes.filter(x=>x.id!==f.fixtureTypeId)};
   expect(normalized(back)).toEqual(normalized(a0));expect(bd.fixtures).toHaveLength(25);expect(bd.assets).toHaveLength(12);
   const bCanon=walkthroughSourceCanonicalV1(bd);expect(bCanon).not.toBeNull();expect(bCanon).not.toBe(a0Canon);
   const undo=historyReducer(b,{type:'undo'}),a1=documentFor(undo.present);
   expect(normalized(a1)).toEqual(normalized(a0));expect(walkthroughSourceCanonicalV1(a1)).toBe(a0Canon);
   const redo=historyReducer(undo,{type:'redo'});expect(normalized(documentFor(redo.present))).toEqual(normalized(bd));
   receipt.checks=['source inventory exact','native parser exact canonical','one committed fixture/type only; asset list exact','native position0.1mm exact','walkthrough canonical stale only on commit','Undo/Redo native exact'];save();
   const bytes:Record<string,Buffer>={};
   for(const [arm,doc]of [['A0',a0],['B',bd],['A1',a1]] as const){
    const before=JSON.stringify(doc);const exports=await ordinary(doc);
    for(const [ext,blob]of Object.entries(exports)){const data=Buffer.from(await blob.arrayBuffer());expect(data.length).toBeGreaterThan(0);
     const key=arm+'.'+ext;writeFileSync(resolve(out,key),data,{flag:'wx'});bytes[key]=data;
     (receipt.outputs as Record<string,unknown>)[key]={bytes:data.length,sha256:sha(data)};save();
    }expect(JSON.stringify(doc)).toBe(before);
   }
   for(const ext of ['json','svg','dxf','fixtures.csv','zones.csv','specifications.csv'])expect(bytes['A1.'+ext]).toEqual(bytes['A0.'+ext]);
   const reloaded=parseDocument(bytes['B.json']!.toString('utf8'));expect(reloaded).not.toBeNull();expect(normalized(reloaded!)).toEqual(normalized(bd));
   expect(sourceInventory()).toEqual([1271,SOURCE]);
   (receipt.checks as string[]).push('all 18 ordinary raw files written without exporter source mutation','A0/A1 ordinary six byte exact','B native exported and parsed exact');
   receipt.terminal='OFFLINE_NATIVE_AND_ORDINARY_RAW_EXPORTS_ONLY';receipt.canonical={A0:sha(a0Canon!),B:sha(bCanon!),A1:sha(walkthroughSourceCanonicalV1(a1)!)};save();
  }catch(e){receipt.failure=String(e);save();throw e;}finally{vi.useRealTimers();}
 },110000);
});
