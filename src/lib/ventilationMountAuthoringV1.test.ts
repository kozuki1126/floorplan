import {describe,it,expect} from 'vitest';
import type {Ceiling,Level,Opening,Wall} from '../types';
import {captureGvfrMountReference,GVFR200_REFERENCE,type GvfrMountReferenceV1,type GvfrMountReferenceScene,type GvfrMountTarget} from './gvfrMountReferenceV1';
import {beginVentilationAuthoring,prepareVentilationAuthoringSave,initialVentilationAuthoringDraft,parseVentilationAuthoringDraft,parseVentilationAuthoringMm,parseVentilationAuthoringHeading,type VentilationAuthoringState,type VentilationAuthoringHost}from './ventilationMountAuthoringV1';
const level:Level={id:'level-2',name:'2F',height:3.2,elevation:4.25,locked:false};
const wall:Wall={id:'wall-a',name:'参考壁',levelId:level.id,start:{x:0,y:0},end:{x:4,y:0},height:3.2,baseOffset:0,thickness:.1,phase:'new',locked:false};
const ceiling:Ceiling={id:'ceiling-a',name:'参考天井',levelId:level.id,x:-1,y:-1,width:6,depth:6,elevation:2.65,thickness:.02,locked:false};
const hostW:VentilationAuthoringHost={mode:'wall-reference',hostId:wall.id},hostC:VentilationAuthoringHost={mode:'ceiling-reference',hostId:ceiling.id};
const targetW:GvfrMountTarget={...hostW,mode:'wall-reference',side:1,stationMm:2000.1,bottomFlMm:2100.2};
const targetC:GvfrMountTarget={...hostC,mode:'ceiling-reference',centerXMm:-300.5,centerYMm:1000.2,headingDeg:37.125};
const opening:Opening={id:'opening-a',name:'既存開口',kind:'window',hostWallId:wall.id,offset:3.3,width:.3,height:.3,sillHeight:1,handing:'left',operation:'fixed',locked:false};
const scene=(patch:Partial<GvfrMountReferenceScene>={}):GvfrMountReferenceScene=>({projectId:'project-a',activeLevelId:level.id,readOnly:false,levels:[level],walls:[wall],ceilings:[ceiling],openings:[],...patch});
function state(p:Partial<VentilationAuthoringState>={}):VentilationAuthoringState{return {scene:scene(),references:undefined,selectedHost:hostW,planViewActive:true,...p};}
function saved(t:GvfrMountTarget,id:string,s=scene()):GvfrMountReferenceV1{
 const r=captureGvfrMountReference({schemaVersion:1,coordinateUnit:'mm',id,projectId:s.projectId,levelId:level.id,
  product:{...GVFR200_REFERENCE},target:t,hostFingerprint:null,cutoutState:'proposed-source-reference',concealedSpaceState:'proposed-reference',evidence:{state:'reference',label:'旧原案の取付予定（未認証）'}},s);
 if(!r.ok)throw Error(r.issue);return r.reference;
}
function begin(s:VentilationAuthoringState,ref?:string){const r=beginVentilationAuthoring(s,ref?{kind:'edit',referenceId:ref}:{kind:'new',newId:'vent-new'});if(!r.ok)throw Error(r.issue);return r.session;}
describe('M-A explicit local authoring of ventilation reference, never a fixture',()=>{
 it('new wall form blank, source exact, no implicit side/zero/selection, no mutation before save',()=>{
  const s=state(),before=JSON.stringify(s),ss=begin(s);
  expect(ss.original).toBeNull();expect(initialVentilationAuthoringDraft(ss)).toEqual({mode:'wall-reference',side:'',station:'',bottomFl:''});
  expect(parseVentilationAuthoringDraft(ss,initialVentilationAuthoringDraft(ss))).toBeNull();
  expect(beginVentilationAuthoring(state({selectedHost:null}),{kind:'new',newId:'new'})).toEqual({ok:false,issue:'host-unselected'});
  expect(JSON.stringify(s)).toBe(before);expect(s.references).toBeUndefined();
  const empty=state({references:[]});begin(empty);expect(empty.references).toEqual([]);
 });
 it('successful explicit wall proposal adds only metadata, keeps other stale rows byte-exact; source 205/5/69 immutable',()=>{
  const stale={...saved(targetC,'old-ceil'),projectId:'foreign'};
  const s=state({references:[stale]}),ss=begin(s),before=JSON.stringify(s);
  const t=parseVentilationAuthoringDraft(ss,{mode:'wall-reference',side:'-1',station:'2000.1',bottomFl:'2100.2'});
  expect(t).toEqual({...targetW,side:-1});
  const r=prepareVentilationAuthoringSave(s,ss,t!);if(!r.ok)throw Error(r.issue);
  expect(r.references).toHaveLength(2);expect(r.references[0]).toEqual(stale);expect(r.nativeAdmission).toBe(false);expect(r.installation).toBe('hold');
  expect(r.reference).toMatchObject({id:'vent-new',projectId:'project-a',levelId:level.id,product:GVFR200_REFERENCE,target:t,cutoutState:'unknown',concealedSpaceState:'unknown',evidence:{state:'unknown'}});
  expect(r.reference.hostFingerprint).toBeTruthy();expect(r.pose).toMatchObject({visibleRoomwardMm:5,concealedHostwardMm:69,sourceCutoutMm:205,nativeMounted:false});
  expect(r.pose.referenceModelBottomFlMm).toBe(2100.2);
  expect(JSON.stringify(s)).toBe(before);
 });
 it('edit same exact current host only; no-op same pose; changed reference resets old site proposal/evidence, preserves IDs/other rows',()=>{
  const a=saved(targetW,'existing-wall'),b=saved(targetC,'other-ceil'),s=state({references:[a,b]}),ss=begin(s,a.id),before=JSON.stringify(s);
  const raw=initialVentilationAuthoringDraft(ss);
  expect(raw).toEqual({mode:'wall-reference',side:'1',station:'2000.1',bottomFl:'2100.2'});
  expect(prepareVentilationAuthoringSave(s,ss,parseVentilationAuthoringDraft(ss,raw)!)).toEqual({ok:false,issue:'unchanged'});
  const r=prepareVentilationAuthoringSave(s,ss,{...targetW,mode:'wall-reference',stationMm:2150});if(!r.ok)throw Error(r.issue);
  expect(r.references[0]).toMatchObject({id:a.id,product:a.product,hostFingerprint:a.hostFingerprint,target:{...targetW,stationMm:2150},cutoutState:'unknown',concealedSpaceState:'unknown',evidence:{state:'unknown'}});
  expect(r.references[1]).toEqual(b);expect(JSON.stringify(s)).toBe(before);
 });
 it('stored stale or uncaptured or foreign source reference must remain HOLD; no recapture through editing or host change',()=>{
  const a=saved(targetW,'old');
  for(const old of [{...a,hostFingerprint:null},{...a,projectId:'else'},{...a,hostFingerprint:'older'}]){
   const s=state({references:[old]});
   expect(beginVentilationAuthoring(s,{kind:'edit',referenceId:'old'})).toMatchObject({ok:false,issue:'reference-hold'});
  }
  expect(beginVentilationAuthoring(state({references:[a],selectedHost:hostC}),{kind:'edit',referenceId:'old'})).toMatchObject({ok:false,issue:'host-mismatch'});
  expect(beginVentilationAuthoring(state({references:[{...a,hostFingerprint:null}]}),{kind:'new',newId:'separate'})).toMatchObject({ok:true});
  expect(beginVentilationAuthoring(state({references:[a]}),{kind:'edit',referenceId:'absent'})).toMatchObject({ok:false,issue:'reference-missing'});
 });
 it('read-only/viewing, lock, nonexistent/foreign/ambiguous/invalid host and invalid collection cannot open',()=>{
  const cases:[VentilationAuthoringState,string][]=[
   [state({planViewActive:false}),'read-only'],[state({scene:scene({readOnly:true})}),'read-only'],
   [state({scene:scene({levels:[{...level,locked:true}]})}),'host-hold'],
   [state({scene:scene({walls:[{...wall,locked:true}]})}),'host-hold'],
   [state({scene:scene({walls:[{...wall,phase:'demolish'}]})}),'host-hold'],
   [state({scene:scene({walls:[wall,wall]})}),'host-hold'],
   [state({scene:scene({walls:[]})}),'host-hold'],
   [state({scene:scene({activeLevelId:'else'})}),'host-hold'],
   [state({selectedHost:{mode:'wall-reference',hostId:ceiling.id}}),'host-hold'],
   [state({references:null}),'invalid-collection'],
  ];
  for(const [s,issue]of cases)expect(beginVentilationAuthoring(s,{kind:'new',newId:'new'})).toMatchObject({ok:false,issue});
  const a=saved(targetW,'duplicate');expect(beginVentilationAuthoring(state({references:[a]}),{kind:'new',newId:'duplicate'})).toMatchObject({ok:false,issue:'duplicate-id'});
  expect(beginVentilationAuthoring(state(),{kind:'new',newId:wall.id})).toMatchObject({ok:false,issue:'invalid-id'});
 });
 it('save current scene drift refused, host/mode cannot change, no writes after cancel or stale',()=>{
  const s=state(),ss=begin(s),before=JSON.stringify(s);
  for(const changed of [
   state({scene:scene({projectId:'other'})}),
   state({scene:scene({walls:[{...wall,thickness:.2}]})}),
   state({scene:scene({walls:[{...wall,start:wall.end,end:wall.start}]})}),
   state({scene:scene({openings:[opening]})}),
   state({scene:scene({levels:[{...level,elevation:4.3}]})}),
   state({references:[]}),state({selectedHost:hostC})
  ])expect(prepareVentilationAuthoringSave(changed,ss,targetW)).toMatchObject({ok:false,issue:'stale'});
  expect(prepareVentilationAuthoringSave(state({scene:scene({readOnly:true})}),ss,targetW)).toMatchObject({ok:false,issue:'read-only'});
  expect(prepareVentilationAuthoringSave(state({scene:scene({levels:[{...level,locked:true}]})}),ss,targetW)).toMatchObject({ok:false,issue:'host-hold',referenceIssue:'locked'});
  expect(prepareVentilationAuthoringSave(s,ss,targetC)).toMatchObject({ok:false,issue:'host-mismatch'});
  expect(prepareVentilationAuthoringSave(s,ss,{...targetW,hostId:'other'})).toMatchObject({ok:false,issue:'host-mismatch'});
  expect(JSON.stringify(s)).toBe(before);
 });
 it('exact capture rejects out-of-wall/outside FL, actual existing opening, extra target payload; no source mutation',()=>{
  const s=state(),ss=begin(s);
  for(const t of [{...targetW,stationMm:107.9},{...targetW,mode:'wall-reference' as const,bottomFlMm:3100}]){
   expect(prepareVentilationAuthoringSave(s,ss,t)).toMatchObject({ok:false,issue:'invalid-draft',referenceIssue:'outside-host'});
  }
  expect(prepareVentilationAuthoringSave(s,ss,{...targetW,extra:'fake source'} as GvfrMountTarget)).toMatchObject({ok:false,issue:'invalid-draft',referenceIssue:'invalid-structure'});
  const withOpening=state({scene:scene({openings:[{...opening,offset:2,sillHeight:2.1}]})}),so=begin(withOpening);
  expect(prepareVentilationAuthoringSave(withOpening,so,targetW)).toMatchObject({ok:false,issue:'invalid-draft',referenceIssue:'opening-conflict'});
 });
 it('ceiling center raw signed 0.1mm and explicit arbitrary heading; no default 0 or inferred host; top/back HOLD reference only',()=>{
  const s=state({selectedHost:hostC}),ss=begin(s);
  expect(initialVentilationAuthoringDraft(ss)).toEqual({mode:'ceiling-reference',centerX:'',centerY:'',heading:''});
  expect(parseVentilationAuthoringDraft(ss,{mode:'ceiling-reference',centerX:'-300.5',centerY:'1000.2',heading:''})).toBeNull();
  expect(parseVentilationAuthoringDraft(ss,{mode:'wall-reference',side:'1',station:'2000',bottomFl:'2100'})).toBeNull();
  const t=parseVentilationAuthoringDraft(ss,{mode:'ceiling-reference',centerX:'-300.5',centerY:'1000.2',heading:'37.125'});
  expect(t).toEqual(targetC);
  const r=prepareVentilationAuthoringSave(s,ss,t!);if(!r.ok)throw Error(r.issue);
  expect(r.pose.referenceModelBottomFlMm).toBeCloseTo(2645,9);expect(r.pose.referenceModelTopFlMm).toBeCloseTo(2719,9);
  expect(r.pose.nativeMounted).toBe(false);
  const tiny=saved({...targetC,mode:'ceiling-reference',headingDeg:1e-8},'tiny'),edit=begin(state({selectedHost:hostC,references:[tiny]}),'tiny');
  expect(initialVentilationAuthoringDraft(edit)).toMatchObject({heading:'0.00000001'});
  expect(parseVentilationAuthoringDraft(edit,initialVentilationAuthoringDraft(edit))).toEqual(tiny.target);
 });
 it('strict numeric text no blank/exponent/coercion/sub-grid/unknown side; heading is explicit 0..360',()=>{
  for(const v of ['', ' ', '1e3','+1','NaN','Infinity','1.05','-1','1.00001','0.00000001','2000000.1'])expect(parseVentilationAuthoringMm(v)).toBeNull();
  expect(parseVentilationAuthoringMm('0')).toBe(0);expect(parseVentilationAuthoringMm('1000.1')).toBe(1000.1);expect(parseVentilationAuthoringMm('1000.100')).toBe(1000.1);expect(parseVentilationAuthoringMm('-0.1',true)).toBe(-.1);
  for(const v of ['',' ','1e2','-1','360','360.00001'])expect(parseVentilationAuthoringHeading(v)).toBeNull();
  expect(parseVentilationAuthoringHeading('0')).toBe(0);expect(parseVentilationAuthoringHeading('37.125')).toBe(37.125);
 });
});
