import {describe,it,expect} from 'vitest';
import type {Ceiling,Level,Opening,Wall} from '../types';
import {captureGvfrMountReference,inspectGvfrMountReference,projectGvfrReferenceLocalMm,GVFR200_REFERENCE,type GvfrMountReferenceScene,type GvfrMountReferenceV1,type GvfrMountTarget} from './gvfrMountReferenceV1';
const level:Level={id:'level-2',name:'2F',elevation:4.2505,height:3.2,locked:false};
const wall:Wall={id:'wall-a',name:'意図した壁',levelId:level.id,start:{x:0,y:0},end:{x:4,y:0},height:3.2,baseOffset:0,thickness:.10,phase:'new',locked:false};
const ceiling:Ceiling={id:'ceiling-a',name:'意図した天井',levelId:level.id,x:0,y:0,width:6,depth:6,elevation:2.65,thickness:.02,locked:false};
const scene=(patch:Partial<GvfrMountReferenceScene>={}):GvfrMountReferenceScene=>({projectId:'project-a',activeLevelId:level.id,readOnly:false,levels:[level],walls:[wall],ceilings:[ceiling],openings:[],...patch});
const wallTarget:GvfrMountTarget={mode:'wall-reference',hostId:wall.id,side:1,stationMm:2000,bottomFlMm:2100};
const ceilingTarget:GvfrMountTarget={mode:'ceiling-reference',hostId:ceiling.id,centerXMm:3000,centerYMm:4000,headingDeg:0};
function draft(target:GvfrMountTarget=wallTarget):GvfrMountReferenceV1{
 return {schemaVersion:1,coordinateUnit:'mm',id:'gvfr-intent-1',projectId:'project-a',levelId:level.id,product:{...GVFR200_REFERENCE},target,
  hostFingerprint:null,cutoutState:'unknown',concealedSpaceState:'unknown',evidence:{state:'unknown'}};
}
function captured(t:GvfrMountTarget=wallTarget,s=scene()){
 const r=captureGvfrMountReference(draft(t),s);expect(r.ok).toBe(true);if(!r.ok)throw Error(r.issue);return r;
}
const near=(a:number,b:number)=>expect(a).toBeCloseTo(b,9);
const xyz=(p:{x:number;y:number;z:number},v:number[])=>{near(p.x,v[0]);near(p.y,v[1]);near(p.z,v[2]);};
const opening:Opening={id:'opening-a',name:'既存開口',kind:'window',hostWallId:wall.id,offset:2,width:.205,height:.205,sillHeight:2.105,handing:'left',operation:'fixed',locked:false};
describe('GV-FR independent M-A explicit recessed reference only',()=>{
 it('exact product/cutout/price/airflow scope and unknowns remain HOLD, no mutation, no normal fixture or export',()=>{
  const d=draft(),s=scene(),before=JSON.stringify([d,s]),r=captureGvfrMountReference(d,s);
  if(!r.ok)throw Error(r.issue);
  expect(r).toMatchObject({state:'reference-only',nativeAdmission:false,installation:'hold',excludedFrom:{fixtureCount:true,budget:true,normalOutput:true,placement:true,geometry:true,hvacCapacity:true},unresolved:['actual-cutout-unverified','concealed-space-unverified','fixing-load-unverified','airflow-unverified','ownership-approval-unverified','not-grease-exhaust']});
  expect(r.reference.product).toMatchObject({nominalDuctWidthMm:200,faceWidthMm:216,faceHeightMm:216,totalDepthMm:74,visibleDepthMm:5,concealedDepthMm:69,sourceCutoutMm:205,sourceSlitPitchMm:23,estimatedBladeCount:7,manufacturerPriceStatus:'unconfirmed',application:'general-return-intake-only'});
  expect(r.reference.hostFingerprint).not.toBeNull();expect(d.hostFingerprint).toBeNull();
  expect(JSON.stringify([d,s])).toBe(before);
  const loaded=JSON.parse(JSON.stringify(r.reference));
  expect(inspectGvfrMountReference(loaded,s)).toEqual(r);
  expect(inspectGvfrMountReference(loaded,{...s,readOnly:true})).toEqual(r); // pure review is not a write
 });
 it('wall side+1 and -1 exact source visible5/hidden69, no conventional full74 roomward offset',()=>{
  const p=captured().pose;
  xyz(p.faceCenterWorldM,[2,.05,6.4585]);xyz(p.frontCenterWorldM,[2,.055,6.4585]);xyz(p.rearCenterWorldM,[2,-.019,6.4585]);
  xyz(p.originWorldM,[2,.018,6.3505]);xyz(p.roomwardNormal,[0,1,0]);
  expect(p.faceBottomFlMm).toBe(2100);expect(p.faceTopFlMm).toBe(2316);
  expect(p.referenceModelBottomFlMm).toBe(2100);expect(p.referenceModelTopFlMm).toBe(2316);
  const q=captured({...wallTarget,side:-1} as GvfrMountTarget).pose;
  xyz(q.faceCenterWorldM,[2,-.05,6.4585]);xyz(q.frontCenterWorldM,[2,-.055,6.4585]);xyz(q.rearCenterWorldM,[2,.019,6.4585]);
  xyz(q.originWorldM,[2,-.018,6.3505]);xyz(q.roomwardNormal,[0,-1,0]);
  near(Math.abs(q.frontCenterWorldM.y-q.faceCenterWorldM.y)*1000,5);
  near(Math.abs(q.rearCenterWorldM.y-q.faceCenterWorldM.y)*1000,69);
 });
 it('wall exact directed diagonal 37.125 degrees, reversed endpoint/side and vertical cases',()=>{
  const theta=37.125*Math.PI/180,tx=Math.cos(theta),ty=Math.sin(theta);
  const w={...wall,start:{x:1,y:2},end:{x:1+4*tx,y:2+4*ty}};
  const s=scene({walls:[w]}),p=captured(wallTarget,s).pose;
  xyz(p.roomwardNormal,[-ty,tx,0]);
  xyz(p.faceCenterWorldM,[1+2*tx-.05*ty,2+2*ty+.05*tx,6.4585]);
  xyz(p.frontCenterWorldM,[1+2*tx-.055*ty,2+2*ty+.055*tx,6.4585]);
  xyz(p.rearCenterWorldM,[1+2*tx+.019*ty,2+2*ty-.019*tx,6.4585]);
  const reverse={...w,start:w.end,end:w.start};
  const q=captured({...wallTarget,side:-1}as GvfrMountTarget,scene({walls:[reverse]})).pose;
  xyz(q.faceCenterWorldM,[p.faceCenterWorldM.x,p.faceCenterWorldM.y,p.faceCenterWorldM.z]);
  xyz(q.roomwardNormal,[p.roomwardNormal.x,p.roomwardNormal.y,p.roomwardNormal.z]);
  const vertical=captured(wallTarget,scene({walls:[{...wall,end:{x:0,y:4}}]})).pose;
  xyz(vertical.frontCenterWorldM,[-.055,2,6.4585]);
 });
 it('ceiling exact host and local rigid transform for heading0/90/37.125; nonzero level added only once',()=>{
  for(const headingDeg of [0,90,37.125]){
   const p=captured({...ceilingTarget,headingDeg}as GvfrMountTarget).pose;
   xyz(p.faceCenterWorldM,[3,4,6.9005]);xyz(p.frontCenterWorldM,[3,4,6.8955]);xyz(p.rearCenterWorldM,[3,4,6.9695]);
   xyz(p.roomwardNormal,[0,0,-1]);near(p.faceBottomFlMm,2650);near(p.referenceModelBottomFlMm,2645);near(p.referenceModelTopFlMm,2719);
   const r=headingDeg*Math.PI/180,t=[Math.cos(r),Math.sin(r)],n=[-Math.sin(r),Math.cos(r)];
   xyz(projectGvfrReferenceLocalMm(p,108,-37,216)!,[3+.108*t[0]-.108*n[0],4+.108*t[1]-.108*n[1],6.8955]);
   xyz(projectGvfrReferenceLocalMm(p,-108,37,0)!,[3-.108*t[0]+.108*n[0],4-.108*t[1]+.108*n[1],6.9695]);
  }
 });
 it('explicit proposed cutout/space and source evidence still cannot make native permission; thin wall is not verified clearance',()=>{
  const d={...draft(),cutoutState:'proposed-source-reference',concealedSpaceState:'proposed-reference',evidence:{state:'reference',label:'資料参照のみ'}} as const;
  const r=captureGvfrMountReference(d,scene({walls:[{...wall,thickness:.025}]}));
  expect(r).toMatchObject({ok:true,nativeAdmission:false,installation:'hold'});
  if(r.ok)expect(r.unresolved).toContain('concealed-space-unverified');
  const c=captured(ceilingTarget,scene({ceilings:[{...ceiling,elevation:level.height}]})); // no known plenum
  expect(c.installation).toBe('hold');near(c.pose.referenceModelTopFlMm,3269);
 });
 it('missing/foreign/ambiguous/wrong type/locked/demolished/read-only host fails closed without pose',()=>{
  const variants:[GvfrMountReferenceV1,GvfrMountReferenceScene,string][]=[
   [draft(),scene({walls:[]}),'missing-host'],
   [draft(),scene({walls:[wall,wall]}),'ambiguous-host'],
   [draft(),scene({ceilings:[{...ceiling,id:wall.id}]}),'ambiguous-host'],
   [draft({...wallTarget,hostId:ceiling.id}as GvfrMountTarget),scene(),'invalid-host'],
   [draft(),scene({projectId:'different'}),'foreign-project'],
   [draft(),scene({activeLevelId:'different'}),'foreign-level'],
   [draft(),scene({levels:[level,level]}),'foreign-level'],
   [draft(),scene({levels:[{...level,locked:true}]}),'locked'],
   [draft(),scene({readOnly:true}),'read-only'],
   [draft(),scene({walls:[{...wall,locked:true}]}),'locked'],
   [draft(),scene({walls:[{...wall,phase:'demolish'}]}),'invalid-host'],
   [draft(),scene({walls:[{...wall,levelId:'else'}]}),'foreign-level'],
   [draft(ceilingTarget),scene({ceilings:[{...ceiling,locked:true}]}),'locked'],
   [draft(ceilingTarget),scene({ceilings:[{...ceiling,levelId:'else'}]}),'foreign-level']
  ];
  for(const [d,s,issue]of variants){const result=captureGvfrMountReference(d,s);expect(result).toEqual({ok:false,state:'hold',issue,nativeAdmission:false,installation:'hold'});expect('pose' in result).toBe(false);}
 });
 it('no malformed source dimensions/alias/grease exhaust/array injection or implicit floor/ceiling host',()=>{
  const d=draft();
  const bad:unknown[]=[{...d,product:{...d.product,model:'GV-FR 300×300'}},{...d,product:{...d.product,sourceCutoutMm:216}},{...d,product:{...d.product,visibleDepthMm:74}},
   {...d,product:{...d.product,application:'grease-exhaust'}},{...d,product:{...d.product,manufacturerPriceStatus:'verified'}},{...d,id:wall.id},
   {...d,placementMode:'floor'},{...d,target:{...wallTarget,mode:'floor'}},{...d,target:{...wallTarget,side:0}},
   {...d,target:{...wallTarget,hostId:null}},{...d,target:{...wallTarget,bottomFlMm:undefined}},{...d,target:{...wallTarget,stationMm:2000.05}},
   {...d,target:{...ceilingTarget,headingDeg:360}},{...d,target:{...ceilingTarget,centerXMm:NaN}},
   {...d,cutoutState:'verified'},{...d,concealedSpaceState:'verified'},{...d,evidence:{state:'unknown',label:'認証済み'}}];
  for(const o of bad)expect(captureGvfrMountReference(o,scene())).toMatchObject({ok:false,issue:'invalid-structure'});
 });
 it('wall bounds 108mm exact endpoints, over-height and existing cutout collision (even exact205 window) rejected',()=>{
  for(const [stationMm,bottomFlMm] of [[107.9,2100],[3892.1,2100],[2000,2984.1]]){
   expect(captureGvfrMountReference(draft({...wallTarget,stationMm,bottomFlMm}as GvfrMountTarget),scene())).toMatchObject({ok:false,issue:'outside-host'});
  }
  for(const stationMm of [108,3892])expect(captureGvfrMountReference(draft({...wallTarget,stationMm}as GvfrMountTarget),scene()).ok).toBe(true);
  expect(captureGvfrMountReference(draft({...wallTarget,bottomFlMm:2984}as GvfrMountTarget),scene()).ok).toBe(true);
  expect(captureGvfrMountReference(draft(),scene({openings:[opening]}))).toMatchObject({ok:false,issue:'opening-conflict'});
  expect(captureGvfrMountReference(draft(),scene({openings:[{...opening,height:NaN}]}))).toMatchObject({ok:false,issue:'invalid-host'});
  expect(captureGvfrMountReference(draft(),scene({openings:[{...opening,offset:3}]})).ok).toBe(true);
 });
 it('ceiling actual polygon containment, ambiguous overlap, invalid ring, off-level and missing host are strict',()=>{
  expect(captureGvfrMountReference(draft({...ceilingTarget,centerXMm:107.9}as GvfrMountTarget),scene())).toMatchObject({ok:false,issue:'outside-host'});
  expect(captureGvfrMountReference(draft({...ceilingTarget,centerXMm:108}as GvfrMountTarget),scene()).ok).toBe(true);
  expect(captureGvfrMountReference(draft(ceilingTarget),scene({ceilings:[ceiling,{...ceiling,id:'second'}]}))).toMatchObject({ok:false,issue:'ceiling-conflict'});
  const concave={...ceiling,polygon:[{x:0,y:0},{x:6,y:0},{x:6,y:3},{x:2,y:3},{x:2,y:6},{x:0,y:6}]};
  expect(captureGvfrMountReference(draft(ceilingTarget),scene({ceilings:[concave]}))).toMatchObject({ok:false,issue:'outside-host'});
  const crossed={...ceiling,polygon:[{x:0,y:0},{x:6,y:6},{x:6,y:0},{x:0,y:6}]};
  expect(captureGvfrMountReference(draft(ceilingTarget),scene({ceilings:[crossed]}))).toMatchObject({ok:false,issue:'invalid-host'});
  expect(captureGvfrMountReference(draft(ceilingTarget),scene({ceilings:[ceiling,{...ceiling,id:'other',x:6}]})).ok).toBe(true);
 });
 it('stale identities: moved/reversed wall, level elevation, new non-conflicting opening or changed ceiling invalidate saved reference without auto-recapture',()=>{
  const a=captured(),s=scene(),before=JSON.stringify(a.reference);
  const changed=[scene({walls:[{...wall,start:{x:0,y:.01},end:{x:4,y:.01}}]}),scene({walls:[{...wall,start:wall.end,end:wall.start}]}),
    scene({levels:[{...level,elevation:4.3}]}),scene({openings:[{...opening,offset:3}]})];
  for(const v of changed)expect(inspectGvfrMountReference(a.reference,v)).toEqual({ok:false,state:'hold',issue:'stale-host',nativeAdmission:false,installation:'hold'});
  expect(captureGvfrMountReference(a.reference,s)).toMatchObject({ok:false,issue:'stale-host'});
  expect(inspectGvfrMountReference(draft(),s)).toMatchObject({ok:false,issue:'uncaptured-host'});
  expect(inspectGvfrMountReference(a.reference,scene({walls:[]}))).toMatchObject({ok:false,issue:'missing-host'});
  const c=captured(ceilingTarget);
  expect(inspectGvfrMountReference(c.reference,scene({ceilings:[{...ceiling,elevation:2.6}]}))).toMatchObject({ok:false,issue:'stale-host'});
  expect(JSON.stringify(a.reference)).toBe(before);
 });
});
