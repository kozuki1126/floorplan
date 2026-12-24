import {describe,it,expect} from 'vitest';
import {orderedRayFixtureCandidates,sampleRayPosition,raySampleStillCurrent,rayClientPosition,sameRayCandidates,type CandidateHit,type RaySelection,type RaySampleContext} from './rayOverlapSelection';
const h=(type:RaySelection['type'],id:string,eligible=true):CandidateHit=>({selection:{type,id},eligible});
const root={},fixtures:unknown[]=[],camera={},view={};
const context=():RaySampleContext=>({references:[root,fixtures,camera,view],flags:['level','ghost','viewing','fast',''],cameraWorld:Array(16).fill(1),cameraProjection:Array(16).fill(2),rootChildren:[23,24],cssWidth:320,cssHeight:500,bufferWidth:640,bufferHeight:1000});
const rect={left:20,top:40,width:320,height:500};
describe('3D opt-in depth-ray fixture overlap reducer',()=>{
 it('deduplicates transparent pane hits without reordering or typed-ID collision',()=>{
  expect(orderedRayFixtureCandidates([h('fixture','sar'),h('fixture','sar'),h('fixture','pos'),h('fixture','sar'),h('fixture','pos'),h('fixture','rear')])).toEqual({candidates:[{type:'fixture',id:'sar'},{type:'fixture',id:'pos'},{type:'fixture',id:'rear'}],total:3,truncated:false});
  expect(orderedRayFixtureCandidates([h('fixture','A'),h('wall','A'),h('fixture','behind')]).total).toBe(1);
 });
 it('rejects ineligible hidden/isolated/level hits and stops before any resolved architecture',()=>{
  for(const type of ['wall','opening','obstacle','zone','ceiling'] as const){
   expect(orderedRayFixtureCandidates([h('fixture','hidden',false),h('fixture','A'),h('fixture','isolated-out',false),h(type,'A'),h('fixture','behind')]).candidates).toEqual([{type:'fixture',id:'A'}]);
   expect(orderedRayFixtureCandidates([h(type,'A'),h('fixture','A')]).total).toBe(0);
  }
 });
 it('reports count/truncation rather than silently omitting, and compares ordered candidates',()=>{
  expect(orderedRayFixtureCandidates([{selection:null,eligible:true},h('zone','floor'),h('fixture','one')]).total).toBe(0);
  const a=orderedRayFixtureCandidates([h('fixture','A'),h('fixture','B'),h('fixture','C')],2);
  expect(a).toMatchObject({total:3,truncated:true,candidates:[{type:'fixture',id:'A'},{type:'fixture',id:'B'}]});
  expect(sameRayCandidates(a,orderedRayFixtureCandidates([h('fixture','A'),h('fixture','B'),h('fixture','C')],2))).toBe(true);
  expect(sameRayCandidates(a,orderedRayFixtureCandidates([h('fixture','A'),h('fixture','C'),h('fixture','B')],2))).toBe(false);
 });
 it('copies view matrices and position; page scroll with same CSS dimensions preserves NDC',()=>{
  const c=context(),sample=sampleRayPosition(180,290,rect,'A',c)!;
  expect(raySampleStillCurrent(sample,context(),'A',1)).toBe(true);
  expect(rayClientPosition(sample,{...rect,left:50,top:100})).toEqual({clientX:210,clientY:350});
  const mutable=c.cameraWorld as number[];mutable[0]=9;
  expect(sample.context.cameraWorld[0]).toBe(1);
  expect(raySampleStillCurrent(sample,c,'A',1)).toBe(false);
 });
 it('rejects stale camera, viewport, root, child list, fixture/level/quality/isolation and multi-selection',()=>{
  const sample=sampleRayPosition(180,290,rect,'A',context())!;
  for(const changed of [{...context(),cameraProjection:Array(16).fill(3)},{...context(),cssWidth:390},{...context(),bufferWidth:780},{...context(),references:[{},fixtures,camera,view]},{...context(),rootChildren:[23,25]},{...context(),references:[root,[],camera,view]},{...context(),flags:['other','ghost','viewing','fast','']},{...context(),flags:['level','ghost','viewing','detailed','A']}])
   expect(raySampleStillCurrent(sample,changed,'A',1)).toBe(false);
  expect(raySampleStillCurrent(sample,context(),'B',1)).toBe(false);
  expect(raySampleStillCurrent(sample,context(),'A',2)).toBe(false);
  expect(sampleRayPosition(-1,0,rect,'A',context())).toBeNull();
  expect(sampleRayPosition(180,290,{...rect,width:0},'A',context())).toBeNull();
 });
});
