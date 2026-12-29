import {it,expect} from 'vitest';
import {readFileSync,writeFileSync,mkdirSync,readdirSync,lstatSync,existsSync} from 'node:fs';
import {join,relative} from 'node:path';
import {createHash} from 'node:crypto';
import {historyStateFromDocument} from '../src/App';
import {makeDocument,parseDocument} from '../src/lib/storage';
import {captureCanonicalDocument} from '../src/lib/a3RecoveryCanonicalSource';
import {buildGenericOpeningDetailReferenceV1} from '../src/lib/genericOpeningDetailReferenceV1';
import {prepareGenericOpeningPrivateSvg,GENERIC_OPENING_QUALIFIED_PROJECTIONS,genericOpeningPrivateScope} from '../src/lib/genericOpeningDetailPrivateActionV1';
import {buildPlanSvg} from '../src/lib/planSvg';
import {jsonBlob,dxfBlob,fixturesCsvBlob,zonesCsvBlob} from '../src/lib/exporters';
import type {FloorplanDocument} from '../src/types';
const H=(b:string|Buffer|Uint8Array)=>createHash('sha256').update(b).digest('hex');
const root=process.cwd(),out='/tmp/generic-opening-private-ui-1324-v2-action-actual';
const prior='/tmp/generic-opening-detail-1317-v3-source-actual';
const expected=[1324,'fcf815181141e38456977f6447189da11d4faa4d17518cd6e6890566d5c68b13'];
const oldProj='/tmp/generic-opening-app-projection-1317-v1-actual';
const cases=[
 {id:'atelier',projectId:'fiction-atelier-facility-reference-v1',native:'464a7b04ab0bf52c01ceee51754f0df447aa7769435de5c328759fb6e8ab4dc0',rows:4,reference:'e534c1d558cb64345ab37374ca3b892efd83f6d1e861af7695ae4941cc0881d2'},
 {id:'mugi',projectId:'fictional-bakery-mugi-20261227',native:'86671fdaf5554d081d5b67d19bb2076a744294341c46115627da7ff663749850',rows:6,reference:'71fc2c94ccd719a760001b4f00fcf9a5dd312dabfd594843c55a0c8306175e4b'}
];
const pin=(p:string,sha:string)=>{const b=readFileSync(p);expect(H(b)).toBe(sha);return b};
function inventory(){const files:string[]=[];const walk=(p:string)=>{for(const e of readdirSync(p)){const f=join(p,e),s=lstatSync(f);expect(s.isSymbolicLink()).toBe(false);if(s.isDirectory())walk(f);else{expect(s.isFile()).toBe(true);files.push(f)}}};walk(join(root,'src'));return [files.length,H(files.sort().map(f=>{const b=readFileSync(f);return relative(root,f)+'\0'+b.length+'\0'+H(b)+'\n'}).join(''))];}
const appProjection=(d:FloorplanDocument)=>{const s=historyStateFromDocument(d);
 return {owner:s,document:makeDocument(s.project,s.zones,s.fixtures,s.obstacles,{levels:s.levels,verticalConnections:s.verticalConnections,walls:s.walls,openings:s.openings,ceilings:s.ceilings,fixtureTypes:s.fixtureTypes,materials:s.materials,assets:s.assets,underlays:s.underlays,viewSettings:s.viewSettings})};
};
async function ordinary(doc:FloorplanDocument){
 const bytes:Record<string,Buffer>={'ordinary-plan.svg':Buffer.from(buildPlanSvg(doc,{levelId:'level_ground',drawingScaleMode:'jis',respectLayerVisibility:false}))};
 for(const [k,v] of Object.entries({'plan.dxf':dxfBlob(doc,{levelId:'level_ground'}),'fixtures.csv':fixturesCsvBlob(doc,{levelId:'level_ground'}),'zones.csv':zonesCsvBlob(doc,{levelId:'level_ground'}),'native.json':jsonBlob(doc)}))bytes[k]=Buffer.from(await v.arrayBuffer());
 return bytes;
}
function split(svg:string){
 const all=[...svg.matchAll(/<metadata data-role="generic-opening-reference-contract">([\s\S]*?)<\/metadata>/g)];expect(all).toHaveLength(1);const m=all[0]!,at=m.index!;
 return {outside:svg.slice(0,at)+svg.slice(at+m[0].length),metadata:m[1]!};
}
const evidence:Record<string,unknown>[]=[];
it('actual native current-bound private reference action for exactly two qualified App projections; stale and invalid no blob',async()=>{
 expect(process.env.FP_GENERIC_PRIVATE_ACTION_OUT).toBe(out);expect(existsSync(out)).toBe(false);expect(inventory()).toEqual(expected);
 pin(join(root,'src/App.tsx'),'cd8da255c69ba9b52154ab36572d6972724e5e61ba2eac42a0bface2bcc37601');
 pin(join(root,'src/components/ExportPanel.tsx'),'19de773c9aad4946147498a586233bb33485f872dcd792f3942c41748af7aecd');
 pin(join(root,'src/lib/genericOpeningDetailPrivateActionV1.ts'),'2c56a0909354fff38570f3eb2da25f89744ffef681daccebc2c039bbf9f42c72');
 pin(join(root,'vite.config.ts'),'a999c76eb196daab61bc7a7d2a6a0466c48fc5c6f17de4c17bfb61a1b8650d8e');
 const projection=JSON.parse(pin(join(oldProj,'receipt.json'),'0918af55363710ae8ec691c789595cbd12f34e6da90def091959ac9ab32b1c47').toString());expect(projection.terminal).toBe('APP_PROJECTION_CURRENT_BOUND_LOCAL_REFERENCE_PASS_ONLY');
 expect(GENERIC_OPENING_QUALIFIED_PROJECTIONS.map(p=>[p.projectId,p.rowCount])).toEqual(cases.map(c=>[c.projectId,c.rows]));
 mkdirSync(out);const receipt=()=>writeFileSync(join(out,'receipt.json'),JSON.stringify({terminal:evidence.length===2&&evidence.every(x=>x.pass===true)?'GENERIC_PRIVATE_UI_1324_V2_CURRENT_ACTION_RAW_PASS_ONLY':'GENERIC_PRIVATE_UI_1324_V2_ACTION_HOLD',source:expected,cases:evidence,actualBrowser:false,uiEventActual:false,physicalAdmission:false,publicActivation:false,productionDeployment:false},null,2)+'\n');
 try{
 for(const c of cases){
  const raw=pin(join(prior,'cases',c.id,'input.floorplan.json'),c.native).toString(),old=pin(join(prior,'cases',c.id,'reference.svg'),c.reference).toString();
  const oldP=projection.records.find((x:{case:string})=>x.case===c.id);expect(oldP.pass).toBe(true);
  const d=parseDocument(raw);if(!d)throw Error('native parse');
  const t0=Date.now(),{document:doc,owner}=appProjection(d),t1=Date.now(),cap=captureCanonicalDocument(doc)!;
  expect(Date.parse(doc.updatedAt)).toBeGreaterThanOrEqual(t0);expect(Date.parse(doc.updatedAt)).toBeLessThanOrEqual(t1);expect(doc.updatedAt).not.toBe(oldP.priorRevision);
  expect(H(cap.ownShapeText)).toBe(oldP.currentShapeSHA);expect(doc.openings).toHaveLength(c.rows);
  expect(genericOpeningPrivateScope(doc,'level_ground')).toBe(true);
  let currentOwner=owner,epoch=1,level='level_ground',tab='export',active=true,modeGeneration=0;
  const live=()=>currentOwner===owner&&epoch===1&&level==='level_ground'&&tab==='export'&&active&&modeGeneration===0;
  const row:Record<string,unknown>={case:c.id,pass:false,currentRevision:doc.updatedAt,currentCanonicalSHA:H(cap.canonicalText),currentShapeSHA:H(cap.ownShapeText),actualClockRange:[t0,t1],sourceChanged:false};
  evidence.push(row);receipt();
  const before=await ordinary(doc),b=await buildGenericOpeningDetailReferenceV1(doc,'level_ground');if(!b.ok)throw Error(b.issue);
  const r=await prepareGenericOpeningPrivateSvg(doc,'level_ground',live);if(!r.ok)throw Error(r.issue);
  const bytes=Buffer.from(await r.blob.arrayBuffer()),svg=bytes.toString();
  expect(r.blob.type).toBe('image/svg+xml');expect(svg).toBe(b.svg);expect(r.manifest).toEqual(b.manifest);
  expect(r.manifest.source.revision).toBe(doc.updatedAt);expect(r.manifest.source.documentSHA256).toBe(H(cap.canonicalText));expect(r.manifest.source.documentSHA256).not.toBe(oldP.priorCanonicalSHA);
  expect(H(bytes)).toBe(r.manifest.svgSHA256);expect(r.manifest.bytes).toBe(bytes.length);
  expect(r.referenceOnly).toBe(true);expect(r.manifest.primaryPlanRendered).toBe(false);expect(r.manifest.drawingSetComplete).toBe(false);expect(r.manifest.physicalAdmission).toBe(false);expect(r.manifest.jisCertification).toBe(false);
  const sx=split(svg),ox=split(old);expect(sx.outside).toBe(ox.outside);expect(sx.metadata.replace(doc.updatedAt,oldP.priorRevision).replace(H(cap.canonicalText),oldP.priorCanonicalSHA)).toBe(ox.metadata);
  const r2=await prepareGenericOpeningPrivateSvg(doc,'level_ground',live);if(!r2.ok)throw Error(r2.issue);expect(Buffer.from(await r2.blob.arrayBuffer())).toEqual(bytes);
  const negative:string[]=[];const deny=async(name:string,fn:()=>Promise<Awaited<ReturnType<typeof prepareGenericOpeningPrivateSvg>>>)=>{const v=await fn();expect(v.ok).toBe(false);expect(Object.hasOwn(v,'blob')).toBe(false);negative.push(name);};
  await deny('wrong-level',()=>prepareGenericOpeningPrivateSvg(doc,'other',live));
  await deny('unqualified-project',()=>prepareGenericOpeningPrivateSvg({...doc,project:{...doc.project,id:'unknown'}},'level_ground',live));
  await deny('edited-wall',()=>prepareGenericOpeningPrivateSvg({...doc,walls:doc.walls.map((w,i)=>i===0?{...w,name:w.name+' edited'}:w)},'level_ground',live));
  await deny('edited-opening-dimension',()=>prepareGenericOpeningPrivateSvg({...doc,openings:doc.openings.map((o,i)=>i===0?{...o,width:o.width+.001}:o)},'level_ground',live));
  await deny('old-native-revision',()=>prepareGenericOpeningPrivateSvg({...doc,updatedAt:oldP.priorRevision},'level_ground',live));
  await deny('invalid-revision',()=>prepareGenericOpeningPrivateSvg({...doc,updatedAt:'unknown'},'level_ground',live));
  await deny('pre-stale',()=>prepareGenericOpeningPrivateSvg(doc,'level_ground',()=>false));
  for(const [name,mutate,restore]of [['owner-replaced',()=>{currentOwner={...owner}},()=>{currentOwner=owner}],['epoch-changed',()=>{epoch=2},()=>{epoch=1}],['level-changed',()=>{level='other'},()=>{level='level_ground'}],['tab-departed',()=>{tab='edit'},()=>{tab='export'}],['unmounted',()=>{active=false},()=>{active=true}],['mode-generation',()=>{modeGeneration=1},()=>{modeGeneration=0}]] as const){
   await deny(name,async()=>{const pending=prepareGenericOpeningPrivateSvg(doc,'level_ground',live);mutate();try{return await pending}finally{restore();}});
  }
  expect(negative).toHaveLength(13);expect(live()).toBe(true);
  const after=await ordinary(doc);expect(after).toEqual(before);expect(captureCanonicalDocument(doc)).toEqual(cap);expect(inventory()).toEqual(expected);
  const dest=join(out,c.id);mkdirSync(dest);writeFileSync(join(dest,'current-canonical.json'),cap.canonicalText,{flag:'wx'});writeFileSync(join(dest,'private-action.svg'),bytes,{flag:'wx'});writeFileSync(join(dest,'private-action-manifest.json'),JSON.stringify(r.manifest,null,2)+'\n',{flag:'wx'});
  for(const [phase,files] of [['A0',before],['A1',after]] as const){const dir=join(dest,'ordinary-'+phase);mkdirSync(dir);for(const [k,v]of Object.entries(files))writeFileSync(join(dir,k),v,{flag:'wx'});}
  Object.assign(row,{pass:true,currentSVG_SHA:H(bytes),currentSVGBytes:bytes.length,oneStandaloneBlob:true,repeatExact:true,independentBuilderExact:true,priorOutsideAndMetadataComparisonExact:true,negativeNoBlob:negative,ordinaryFiveExact:Object.fromEntries(Object.entries(before).map(([k,v])=>[k,{bytes:v.length,sha256:H(v)}])),sourceUnchanged:true});receipt();
 }
 }finally{receipt();}
},120000);
