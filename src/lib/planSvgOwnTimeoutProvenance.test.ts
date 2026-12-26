import {afterEach,describe,expect,it,vi} from 'vitest';
import type {PlanExportWorkerRequest,PlanExportWorkerResponse} from './planSvgWorkerProtocol';
import {createDefaultProject} from '../data/templates';
import {makeDocument} from './storage';
import {PlanSvgWorkerClient,buildDrawingPdfAsync,isDiscardedOwnA3TimeoutCurrent,prewarmPlanExportWorker,type OwnA3TimeoutProof,type DiscardedOwnA3TimeoutProof,type PlanSvgWorkerLike} from './planSvgAsync';

const mock=vi.hoisted(()=>({workers:[] as Array<any>}));
vi.mock('./planSvg.worker?worker&inline',()=>({default:class{
 onmessage:any=null;onmessageerror:any=null;onerror:any=null;requests:any[]=[];terminations=0;
 constructor(){mock.workers.push(this);}
 postMessage(value:any){this.requests.push(structuredClone(value));}
 terminate(){this.terminations++;}
 respond(data:any){this.onmessage?.({data});}
}}));
class Fake implements PlanSvgWorkerLike{
 onmessage:PlanSvgWorkerLike['onmessage']=null;onmessageerror:PlanSvgWorkerLike['onmessageerror']=null;onerror:PlanSvgWorkerLike['onerror']=null;
 requests:PlanExportWorkerRequest[]=[];terminations=0;throwPost=false;
 postMessage(q:PlanExportWorkerRequest){if(this.throwPost)throw Error('SVG worker request 1 exceeded 15000ms');this.requests.push(structuredClone(q));}
 terminate(){this.terminations++;}
 respond(data:PlanExportWorkerResponse){this.onmessage?.({data} as MessageEvent<PlanExportWorkerResponse>);}
}
const doc=makeDocument(createDefaultProject('retail'),[],[],[]);
const opt={levelId:doc.levels[0]!.id,drawingScaleMode:'jis' as const};
const metadata={fileId:'0123456789abcdef0123456789abcdef',title:'A3 title',subject:'A3 subject',keywords:'scope',creator:'floorplan v3.0'};
const date="D:20260810000000+00'00'";
const pending=(c:PlanSvgWorkerClient,obs?:(v:OwnA3TimeoutProof)=>void,vector=false,gray=false,options=opt)=>c.buildDrawingPdf(doc,options,date,metadata,vector,gray,obs);
const fail=(p:Promise<unknown>)=>p.then(()=>{throw Error('unexpected success');},e=>e as Error);
const success=(id:number):PlanExportWorkerResponse=>({id,kind:'a3-pdf',ok:true,buffer:Uint8Array.of(37,80,68,70).buffer,buildDurationMs:2,rasterDurationMs:3,pdfDurationMs:4});
afterEach(()=>{vi.useRealTimers();vi.unstubAllGlobals();});
describe('own ordinary A3 private timer provenance only',()=>{
 it('14999 no observer/termination; 15000 same original Error and API termination before observer',async()=>{
  vi.useFakeTimers();const w=new Fake(),c=new PlanSvgWorkerClient(w),proofs:OwnA3TimeoutProof[]=[];
  const p=fail(pending(c,x=>{expect(w.terminations).toBe(1);proofs.push(x);}));
  expect(w.requests[0]).toEqual({id:1,kind:'a3-pdf',document:doc,options:opt,creationDate:date,metadata});
  await vi.advanceTimersByTimeAsync(14999);expect(proofs).toHaveLength(0);expect(w.terminations).toBe(0);
  await vi.advanceTimersByTimeAsync(1);const error=await p;expect(error.message).toBe('SVG worker request 1 exceeded 15000ms');
  expect(proofs).toHaveLength(1);expect(proofs[0]).toMatchObject({client:c,requestId:1,requestKind:'a3-pdf',cause:error,timeoutMs:15000,terminateReturned:true,collateralPending:false});expect(proofs[0]!.cause).toBe(error);
  w.respond(success(1));await vi.advanceTimersByTimeAsync(30000);c.dispose();expect(w.terminations).toBe(1);expect(proofs).toHaveLength(1);
 });
 it('success and default request bytes/events are unchanged, observer never invoked',async()=>{
  vi.useFakeTimers();const w=new Fake(),sink=vi.fn(),c=new PlanSvgWorkerClient(w,{telemetrySink:sink}),obs=vi.fn();
  const a=pending(c),b=pending(c,obs);expect(w.requests[0]).toEqual({...w.requests[1],id:1});
  w.respond(success(1));w.respond(success(2));expect(new Uint8Array(await a)).toEqual(new Uint8Array(await b));expect(sink).toHaveBeenCalledTimes(2);await vi.advanceTimersByTimeAsync(15000);expect(obs).not.toHaveBeenCalled();expect(w.terminations).toBe(0);
 });
 it('own timeout with another pending A3 has no observer, same shared failure preserved',async()=>{
  vi.useFakeTimers();const w=new Fake(),c=new PlanSvgWorkerClient(w),a=vi.fn(),b=vi.fn();
  const p=fail(pending(c,a)),q=fail(pending(c,b));await vi.advanceTimersByTimeAsync(15000);expect(await p).toBe(await q);expect(w.terminations).toBe(1);expect(a).not.toHaveBeenCalled();expect(b).not.toHaveBeenCalled();
 });
 it.each(['warmup','svg'] as const)('other %s trigger causes collateral A3 failure, not own proof',async kind=>{
  vi.useFakeTimers();const w=new Fake(),c=new PlanSvgWorkerClient(w),obs=vi.fn();
  const p=fail(kind==='warmup'?c.prewarm():c.build(doc,opt)),q=fail(pending(c,obs));await vi.advanceTimersByTimeAsync(15000);expect(await p).toBe(await q);expect((await q).message).toBe('SVG worker request 1 exceeded 15000ms');expect(obs).not.toHaveBeenCalled();expect(w.terminations).toBe(1);
 });
 it.each([[true,false],[false,true]] as const)('preview/gray does not report even if observer requested',async(vector,gray)=>{
  vi.useFakeTimers();const w=new Fake(),c=new PlanSvgWorkerClient(w),obs=vi.fn(),p=fail(pending(c,obs,vector,gray));await vi.advanceTimersByTimeAsync(15000);expect((await p).message).toContain('15000ms');expect(obs).not.toHaveBeenCalled();
 });
 it.each(['fit','missing-level','short-timeout'] as const)('unsupported scope %s never issues',async type=>{
  vi.useFakeTimers();const w=new Fake(),c=new PlanSvgWorkerClient(w,type==='short-timeout'?{requestTimeoutMs:25}:{}),obs=vi.fn();
  const options={...opt,...(type==='fit'?{drawingScaleMode:'fit'}:type==='missing-level'?{levelId:''}:{})} as typeof opt;
  const p=fail(pending(c,obs,false,false,options));await vi.advanceTimersByTimeAsync(15000);expect((await p).message).toContain('exceeded');expect(obs).not.toHaveBeenCalled();
 });
 it.each(['response-error','worker-error','clone-error','post-throw','dispose'] as const)('non-timer %s same text cannot spoof proof',async type=>{
  vi.useFakeTimers();const w=new Fake();w.throwPost=type==='post-throw';const c=new PlanSvgWorkerClient(w),obs=vi.fn(),p=fail(pending(c,obs));const fake='SVG worker request 1 exceeded 15000ms';
  if(type==='response-error')w.respond({id:1,kind:'a3-pdf',ok:false,message:fake});
  if(type==='worker-error')w.onerror?.({message:fake} as ErrorEvent);
  if(type==='clone-error')w.onmessageerror?.({data:null} as MessageEvent<unknown>);
  if(type==='dispose')c.dispose();
  expect(await p).toBeInstanceOf(Error);await vi.advanceTimersByTimeAsync(15000);expect(obs).not.toHaveBeenCalled();
 });
 it('throwing observer cannot replace original error/termination',async()=>{
  vi.useFakeTimers();const w=new Fake(),c=new PlanSvgWorkerClient(w),obs=vi.fn(()=>{throw Error('observer error');}),p=fail(pending(c,obs));await vi.advanceTimersByTimeAsync(15000);expect((await p).message).toBe('SVG worker request 1 exceeded 15000ms');expect(obs).toHaveBeenCalledOnce();expect(w.terminations).toBe(1);
 });
 it('wrapper only after exact discard, weak identity and shared generation invalidated by replacement',async()=>{
  vi.useFakeTimers();vi.stubGlobal('window',{dispatchEvent:vi.fn()});vi.stubGlobal('Worker',class{});
  const owner={},notified:DiscardedOwnA3TimeoutProof[]=[];const capture={ownerInvocation:owner,onDiscardedOwnTimeout:(proof:DiscardedOwnA3TimeoutProof)=>{notified.push(proof);}};
  const p=fail(buildDrawingPdfAsync(doc,opt,date,metadata,false,false,capture));const w=mock.workers.at(-1)!;
  expect(w.requests[0]).toEqual({id:1,kind:'a3-pdf',document:doc,options:opt,creationDate:date,metadata});
  await vi.advanceTimersByTimeAsync(15000);const error=await p;expect(notified).toHaveLength(1);const proof=notified[0]!;
  expect(proof.cause).toBe(error);expect(proof.ownerInvocation).toBe(owner);expect(proof.discarded).toBe(true);expect(w.terminations).toBe(1);expect(isDiscardedOwnA3TimeoutCurrent(proof)).toBe(true);expect(isDiscardedOwnA3TimeoutCurrent({...proof})).toBe(false);
  prewarmPlanExportWorker();const next=mock.workers.at(-1)!;expect(next).not.toBe(w);expect(isDiscardedOwnA3TimeoutCurrent(proof)).toBe(false);
  next.respond({id:1,kind:'warmup',ok:true,durationMs:1});
  // Re-discard new client to establish old proof cannot revive with null client.
  const q=fail(buildDrawingPdfAsync(doc,opt,date,metadata,false,false,capture));await vi.advanceTimersByTimeAsync(15000);await q;
  expect(notified).toHaveLength(2);expect(isDiscardedOwnA3TimeoutCurrent(proof)).toBe(false);expect(isDiscardedOwnA3TimeoutCurrent(notified[1]!)).toBe(true);
  // A successful normal request never emits and shares same original telemetry and bytes.
  const s=buildDrawingPdfAsync(doc,opt,date,metadata,false,false,capture);const third=mock.workers.at(-1)!;third.respond(success(1));expect(new Uint8Array(await(await s).arrayBuffer())).toEqual(Uint8Array.of(37,80,68,70));expect(notified).toHaveLength(2);
  // End shared client with spoof message/actual ordinary failure without proof.
  const z=fail(buildDrawingPdfAsync(doc,opt,date,metadata,false,false,capture));third.respond({id:2,kind:'a3-pdf',ok:false,message:'SVG worker request 2 exceeded 15000ms'});await z;expect(notified).toHaveLength(2);
 });
 it('malformed optional eligibility preserves ordinary Worker error, requests and discard; no proof',async()=>{
  vi.useFakeTimers();vi.stubGlobal('window',{dispatchEvent:vi.fn()});vi.stubGlobal('Worker',class{});
  const obs=vi.fn(),owner={};const capture={ownerInvocation:owner,onDiscardedOwnTimeout:obs};
  const malformed={...doc,levels:null} as unknown as typeof doc;
  const run=async(withCapture:boolean)=>{
   const p=fail(buildDrawingPdfAsync(malformed,opt,date,metadata,false,false,withCapture?capture:undefined));
   const w=mock.workers.at(-1)!;
   const q=w.requests[0];expect(q).toEqual({id:1,kind:'a3-pdf',document:malformed,options:opt,creationDate:date,metadata});
   w.respond({id:1,kind:'a3-pdf',ok:false,message:'ordinary source invalid'});
   const error=await p;expect(error).toBeInstanceOf(Error);expect(error.message).toBe('ordinary source invalid');expect(w.terminations).toBe(1);return {q,errorName:error.name};
  };
  expect(await run(true)).toEqual(await run(false));expect(obs).not.toHaveBeenCalled();
 });
 it('malformed levels access throws only at original postMessage; same default error/lifecycle, no observer',async()=>{
  vi.useFakeTimers();vi.stubGlobal('window',{dispatchEvent:vi.fn()});vi.stubGlobal('Worker',class{});
  const obs=vi.fn(),owner={};const capture={ownerInvocation:owner,onDiscardedOwnTimeout:obs};
  const malformed=Object.defineProperty({...doc},'levels',{enumerable:true,get(){throw new TypeError('original structured clone source getter');}});
  const run=async(withCapture:boolean)=>{
   const p=fail(buildDrawingPdfAsync(malformed,opt,date,metadata,false,false,withCapture?capture:undefined));
   const w=mock.workers.at(-1)!;const error=await p;expect(error).toBeInstanceOf(TypeError);expect(error.message).toBe('original structured clone source getter');expect(w.terminations).toBe(1);expect(w.requests).toHaveLength(0);return error.name;
  };
  expect(await run(true)).toBe(await run(false));expect(obs).not.toHaveBeenCalled();
 });
 it('duplicate/missing levels or malformed capture never issues, natural own timeout remains original',async()=>{
  vi.useFakeTimers();vi.stubGlobal('window',{dispatchEvent:vi.fn()});vi.stubGlobal('Worker',class{});
  const obs=vi.fn(),owner={};const good={ownerInvocation:owner,onDiscardedOwnTimeout:obs};
  const badCapture=Object.defineProperty({ownerInvocation:owner},'onDiscardedOwnTimeout',{get(){throw Error('malformed optional capture');}}) as typeof good;
  const cases=[{d:{...doc,levels:[]},cap:good},{d:{...doc,levels:[doc.levels[0]!,doc.levels[0]!]},cap:good},{d:doc,cap:badCapture}];
  for(const {d,cap} of cases){
   const p=fail(buildDrawingPdfAsync(d,opt,date,metadata,false,false,cap));const w=mock.workers.at(-1)!;expect(w.requests).toHaveLength(1);
   await vi.advanceTimersByTimeAsync(14999);expect(w.terminations).toBe(0);await vi.advanceTimersByTimeAsync(1);
   const error=await p;expect(error.message).toBe('SVG worker request 1 exceeded 15000ms');expect(w.terminations).toBe(1);
  }
  expect(obs).not.toHaveBeenCalled();
 });
});
