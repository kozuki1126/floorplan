import {describe,expect,it,vi} from 'vitest';
import {loadBusinessSample} from './businessSampleLibrary';
import {parseDocument} from './storage';
import {planFastBuiltinFixtureImports} from '../components/ThreePreview';
import {isExactNkb11AtomicPilot} from './nkb11AtomicPilot';
import {stageAtomicNativePreview,validateNativeBatchPlan,verifyNativeBatchEvidence} from './atomicNativePreview';

async function exact(){
 let result:ReturnType<typeof parseDocument>=null;
 expect(await loadBusinessSample('bakery-nkb120-display-trial',false,raw=>{result=parseDocument(raw);return true;})).toBe(true);
 if(!result)throw Error('missing exact source fixture');
 const source=result as NonNullable<ReturnType<typeof parseDocument>>;
 const plan=planFastBuiltinFixtureImports(source.fixtures,source.fixtureTypes,source.assets,'level_ground',
  {walls:source.walls,levels:source.levels,ceilings:source.ceilings,openings:source.openings,defaultStoreyHeight:source.project.ceilingHeight});
 return {source,plan};
}
const admits=(v:Awaited<ReturnType<typeof exact>>,key='viewing:fast:work')=>isExactNkb11AtomicPilot(v.source,v.plan.requests,v.plan,key);

describe('isolated exact NKB11 atomic experiment',()=>{
 it('admits only the measured full roster from the actual built-in loader plan',async()=>{
  const v=await exact();
  expect(v.plan.requests).toHaveLength(11);
  expect(v.plan.requests.reduce((n,r)=>n+(r.asset?.byteLength??0),0)).toBe(336412);
  expect(admits(v)).toBe(true);
  for(const key of ['editing:fast:work','viewing:fast:presentation','viewing:detailed:work'])expect(admits(v,key)).toBe(false);
 });
 it.each(['project','origin','geometry','pose','sku','shape','source','support','adjustment','type','asset-id','asset-key','asset-bytes','asset-mime','missing','duplicate','order','skip','extra'] as const)('rejects %s without changing the regular fallback',async mode=>{
  const v=await exact(),{source,plan}=v,r=plan.requests[0];
  switch(mode){
   case 'project':source.project.id+='-copy';break;
   case 'origin':source.project.planningReference={...source.project.planningReference!,origin:{...source.project.planningReference!.origin,sourceVersion:'manifest-v1-fnv32-00000000-1'}};break;
   case 'geometry':source.project.frontage+=.001;break;
   case 'pose':r.fixture={...r.fixture,x:r.fixture.x+.001};break;
   case 'sku':r.fixture={...r.fixture,model:'different'};break;
   case 'shape':r.fixture={...r.fixture,shapeKey:'shelf-open'};break;
   case 'source':r.fixture={...r.fixture,sourceUrl:'https://example.invalid/'};break;
   case 'support':r.fixture={...r.fixture,supportFixtureId:'other'};break;
   case 'adjustment':r.fixture={...r.fixture,adjustment:{kind:'custom-dimension',reason:'edited'}};break;
   case 'type':r.type={...r.type,assetModelId:'unverified'};break;
   case 'asset-id':r.asset={...r.asset!,id:'wrong'};break;
   case 'asset-key':r.asset={...r.asset!,storageKey:'wrong'};break;
   case 'asset-bytes':r.asset={...r.asset!,byteLength:r.asset!.byteLength+1};break;
   case 'asset-mime':r.asset={...r.asset!,mimeType:'image/png'};break;
   case 'missing':plan.requests.pop();break;
   case 'duplicate':plan.requests[1]={...r};plan.duplicateFixtureIds.push(r.fixture.id);break;
   case 'order':plan.requests.reverse();break;
   case 'skip':plan.budgetSkippedFixtureIds.push('unknown');break;
   case 'extra':plan.requests.push({...r});break;
  }
  expect(admits(v)).toBe(false);
 });
 it.each(['decode','stale','commit','pre-gl','post-gl','lost','mesh','draw'] as const)('existing atomic transaction rejects all 11 and rolls back on %s',async mode=>{
  let current=true;const ids=Array.from({length:11},(_,i)=>String(i));
  const rollback=vi.fn(),published=vi.fn();
  const result=await stageAtomicNativePreview(ids,async id=>{
   if(id==='5'&&mode==='decode')throw Error('decode');
   if(id==='5'&&mode==='stale')current=false;
   return id;
  },()=>current,roots=>{
   if(mode==='commit')throw Error('commit');
   const observed=new Map(roots.map(id=>[id,1])),expected=new Map(observed),draws=new Map(observed);
   if(mode==='mesh')observed.delete('5');
   if(mode==='draw')draws.set('5',2);
   if(!verifyNativeBatchEvidence(expected,observed,draws,11,50,mode==='pre-gl'?1282:0,mode==='post-gl'?1282:0,mode==='lost'))throw Error('proof');
   published();
  },rollback);
  expect(result).toHaveLength(11);expect(result.every(x=>x.status==='rejected')).toBe(true);
  expect(published).not.toHaveBeenCalled();
  expect(rollback).toHaveBeenCalledWith(ids.slice(0,mode==='decode'?5:mode==='stale'?6:11));
 });
 it('existing transaction budget permits exactly 11 roots without raising any cap',()=>{
  const ids=Array.from({length:11},(_,i)=>String(i));
  const rows=ids.map(id=>({id,bytes:30000,triangles:400,draws:5}));
  const budget={models:12,bytes:384*1024,triangles:5000,draws:100};
  expect(validateNativeBatchPlan(rows,ids,budget)).toBe(true);
  expect(validateNativeBatchPlan([{...rows[0],triangles:1001},...rows.slice(1)],ids,budget)).toBe(false);
 });
});
