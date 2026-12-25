import {useCallback,useEffect,useLayoutEffect,useRef,useState} from 'react';
import type * as THREE from 'three';
import {captureTenantExistingDfgLease,type TenantExistingDfgLease} from './tenantExistingDfgLease';
import {prepareTenantDepthAuthoredCeilingScene} from './tenantDepthAuthoredCeilingScene';
import {deriveTenantDepthAuthoredCeilingAdmission,type TenantDepthAuthoredCeilingSource,type TenantDepthAuthoredCeilingChoice} from './tenantDepthAuthoredCeilingAdmission';
import type {TenantDepthConceptSelection} from './tenantDepthConceptAdmission';
import type {TenantFrontageGeometryMaster} from './tenantFrontageGeometry';
type Input={source:TenantDepthAuthoredCeilingSource;master:TenantFrontageGeometryMaster;selection:TenantDepthConceptSelection;aspect:number;choice:TenantDepthAuthoredCeilingChoice};
type Owned=Extract<Awaited<ReturnType<typeof prepareTenantDepthAuthoredCeilingScene>>,{ok:true}>['owned'];
type Prepared=NonNullable<ReturnType<Owned['take']>>;
export type TenantCeilingPrepStatus={stage:'idle'|'preparing'|'ready'|'hold';key?:string;reason?:string};
type Slot={controller:AbortController;key:string;sourceCurrent:()=>boolean;owned?:Owned;lut?:TenantExistingDfgLease};
export const tenantCeilingPrepKey=(selection:TenantDepthConceptSelection,choice:TenantDepthAuthoredCeilingChoice)=>JSON.stringify({selection,choice});
/** Explicit CPU candidate only. Empty source creates no PBR material;
 * exact pair requires a demonstrably already-live normal DFG handle. */
export function useTenantAuthoredCeilingPreparation(){
 const ref=useRef<Slot|null>(null),[status,setStatus]=useState<TenantCeilingPrepStatus>({stage:'idle'});
 const cancel=useCallback((reason?:string,unmount=false)=>{
  const slot=ref.current;ref.current=null;if(slot){slot.controller.abort();slot.owned?.dispose();}
  if(!unmount)setStatus(reason?{stage:'hold',reason}:{stage:'idle'});
 },[]);
 useEffect(()=>()=>cancel(undefined,true),[cancel]);
 useLayoutEffect(()=>{const slot=ref.current;if(slot&&(!slot.sourceCurrent()||slot.lut&&!slot.lut.current()))cancel('登録条件または通常3Dの資源が変更されました');});
 const prepare=useCallback(async(input:Input,renderer:THREE.WebGLRenderer,normalRoot:THREE.Object3D,sourceCurrent:()=>boolean)=>{
  cancel();const slot:Slot={controller:new AbortController(),key:tenantCeilingPrepKey(input.selection,input.choice),sourceCurrent};ref.current=slot;setStatus({stage:'preparing',key:slot.key});
  const current=()=>ref.current===slot&&!slot.controller.signal.aborted&&sourceCurrent();
  const fail=(reason:string)=>{if(ref.current===slot)cancel(reason);};
  try{
   const admission=deriveTenantDepthAuthoredCeilingAdmission(input.source,input.master,input.selection,input.aspect,input.choice);if(!admission.ok)return fail('登録天井参考準備HOLD：'+admission.reason);
   if(admission.manifest.roster){
    const lut=await captureTenantExistingDfgLease(renderer,normalRoot,sourceCurrent);if(!current())return fail('準備の登録条件が変更されました');if(!lut)return fail('通常3Dの既存PBR資源を実証できません（未割当の資源は追加しません）');slot.lut=lut;
   }
   const valid=()=>current()&&(!slot.lut||slot.lut.current());
   const result=await prepareTenantDepthAuthoredCeilingScene(input,valid,slot.controller.signal);
   if(!valid()){if(result.ok)result.owned.dispose();return fail('準備の登録条件が変更されました');}
   if(!result.ok)return fail('登録天井参考準備HOLD：'+result.reason);
   slot.owned=result.owned;setStatus({stage:'ready',key:slot.key});
  }catch{fail('登録天井参考を準備できません');}
 },[cancel]);
 const take=useCallback((selection:TenantDepthConceptSelection,choice:TenantDepthAuthoredCeilingChoice):{prepared:Prepared;lut?:TenantExistingDfgLease}|null=>{
  const slot=ref.current;
  if(!slot?.owned||slot.key!==tenantCeilingPrepKey(selection,choice)||!slot.sourceCurrent()||(choice.fixtureIds.length===2&&!slot.lut)||slot.lut&&!slot.lut.current()){cancel('現在の登録条件で天井参考を再準備してください');return null;}
  const prepared=slot.owned.take();if(!prepared){cancel('天井参考の準備データが無効です');return null;}
  const lut=slot.lut;ref.current=null;setStatus({stage:'idle'});return {prepared,lut};
 },[cancel]);
 return{status,prepare,take,cancel};
}
