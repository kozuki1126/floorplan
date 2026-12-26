import {useCallback,useEffect,useLayoutEffect,useRef,useState} from 'react';
import {prepareTenantDepthEntranceRevealSceneV2} from './tenantDepthEntranceRevealOpaqueClip';
import {deriveTenantDepthEntranceRevealAdmission,type TenantEntranceRevealChoice} from './tenantDepthEntranceRevealAdmission';
import type {TenantDepthAuthoredCeilingSource} from './tenantDepthAuthoredCeilingAdmission';
import type {TenantDepthConceptSelection} from './tenantDepthConceptAdmission';
import type {TenantFrontageGeometryMaster} from './tenantFrontageGeometry';
type Input={source:TenantDepthAuthoredCeilingSource;master:TenantFrontageGeometryMaster;selection:TenantDepthConceptSelection;aspect:number;choice:TenantEntranceRevealChoice};
type Owned=Extract<Awaited<ReturnType<typeof prepareTenantDepthEntranceRevealSceneV2>>,{ok:true}>['owned'];
type Prepared=NonNullable<ReturnType<Owned['take']>>;
export type TenantRevealPrepStatus={stage:'idle'|'preparing'|'ready'|'hold';key?:string;reason?:string};
type Slot={controller:AbortController;key:string;sourceCurrent:()=>boolean;owned?:Owned};
export const tenantRevealPrepKey=(selection:TenantDepthConceptSelection,choice:TenantEntranceRevealChoice)=>JSON.stringify({selection,choice});
/** Explicit CPU candidate only. No PBR material or renderer resources are added. */
export function useTenantEntranceRevealPreparation(){
 const ref=useRef<Slot|null>(null),[status,setStatus]=useState<TenantRevealPrepStatus>({stage:'idle'});
 const cancel=useCallback((reason?:string,unmount=false)=>{
  const slot=ref.current;ref.current=null;if(slot){slot.controller.abort();slot.owned?.dispose();}
  if(!unmount)setStatus(reason?{stage:'hold',reason}:{stage:'idle'});
 },[]);
 useEffect(()=>()=>cancel(undefined,true),[cancel]);
 useLayoutEffect(()=>{const slot=ref.current;if(slot&&(!slot.sourceCurrent()))cancel('登録条件または通常3Dの資源が変更されました');});
 const prepare=useCallback(async(input:Input,sourceCurrent:()=>boolean)=>{
  cancel();const slot:Slot={controller:new AbortController(),key:tenantRevealPrepKey(input.selection,input.choice),sourceCurrent};ref.current=slot;setStatus({stage:'preparing',key:slot.key});
  const current=()=>ref.current===slot&&!slot.controller.signal.aborted&&sourceCurrent();
  const fail=(reason:string)=>{if(ref.current===slot)cancel(reason);};
  try{
   const admission=deriveTenantDepthEntranceRevealAdmission(input.source,input.master,input.selection,input.aspect,input.choice);if(!admission.ok)return fail('登録入口壁参考準備HOLD：'+admission.reason);
   const valid=current;
   const result=await prepareTenantDepthEntranceRevealSceneV2(input,valid,slot.controller.signal);
   if(!valid()){if(result.ok)result.owned.dispose();return fail('準備の登録条件が変更されました');}
   if(!result.ok)return fail('登録入口壁参考準備HOLD：'+result.reason);
   slot.owned=result.owned;setStatus({stage:'ready',key:slot.key});
  }catch{fail('登録入口壁参考を準備できません');}
 },[cancel]);
 const take=useCallback((selection:TenantDepthConceptSelection,choice:TenantEntranceRevealChoice):{prepared:Prepared}|null=>{
  const slot=ref.current;
  if(!slot?.owned||slot.key!==tenantRevealPrepKey(selection,choice)||!slot.sourceCurrent()){cancel('現在の登録条件で入口壁参考を再準備してください');return null;}
  const prepared=slot.owned.take();if(!prepared){cancel('入口壁参考の準備データが無効です');return null;}
  ref.current=null;setStatus({stage:'idle'});return {prepared};
 },[cancel]);
 return{status,prepare,take,cancel};
}
