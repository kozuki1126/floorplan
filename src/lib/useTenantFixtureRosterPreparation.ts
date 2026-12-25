import {useCallback,useEffect,useLayoutEffect,useRef,useState} from 'react';
import type * as THREE from 'three';
import {captureTenantExistingDfgLease,type TenantExistingDfgLease} from './tenantExistingDfgLease';
import {prepareTenantDepthFixtureRosterScene} from './tenantDepthFixtureRosterScene';
import {deriveTenantDepthRosterAdmission,type TenantDepthRosterSource} from './tenantDepthFixtureRosterAdmission';
import type {TenantDepthConceptSelection} from './tenantDepthConceptAdmission';
import type {TenantFrontageGeometryMaster} from './tenantFrontageGeometry';
type Input={source:TenantDepthRosterSource;master:TenantFrontageGeometryMaster;selection:TenantDepthConceptSelection;aspect:number;fixtureIds:readonly string[]};
type Owned=Extract<Awaited<ReturnType<typeof prepareTenantDepthFixtureRosterScene>>,{ok:true}>['owned'];
type Prepared=NonNullable<ReturnType<Owned['take']>>;
export type TenantRosterPrepStatus={stage:'idle'|'preparing'|'ready'|'hold';key?:string;reason?:string};
type Slot={controller:AbortController;key:string;sourceCurrent:()=>boolean;owned?:Owned;lut?:TenantExistingDfgLease};
export const tenantRosterPrepKey=(selection:TenantDepthConceptSelection,fixtureIds:readonly string[])=>JSON.stringify({selection,fixtureIds});
/** Explicit CPU preparation; ordinary renderer keeps drawing. The actual M7
 * lease owner must take once, before activation, and dispose transferred scene. */
export function useTenantFixtureRosterPreparation(){
 const ref=useRef<Slot|null>(null),[status,setStatus]=useState<TenantRosterPrepStatus>({stage:'idle'});
 const cancel=useCallback((reason?:string,unmount=false)=>{
  const slot=ref.current;ref.current=null;if(slot){slot.controller.abort();slot.owned?.dispose();}
  if(!unmount)setStatus(reason?{stage:'hold',reason}:{stage:'idle'});
 },[]);
 useEffect(()=>()=>cancel(undefined,true),[cancel]);
 useLayoutEffect(()=>{const slot=ref.current;if(slot&&(!slot.sourceCurrent()||slot.lut&&!slot.lut.current()))cancel('登録条件または通常3Dの資源が変更されました');});
 const prepare=useCallback(async(input:Input,renderer:THREE.WebGLRenderer,normalRoot:THREE.Object3D,sourceCurrent:()=>boolean)=>{
  cancel();const slot:Slot={controller:new AbortController(),key:tenantRosterPrepKey(input.selection,input.fixtureIds),sourceCurrent};ref.current=slot;setStatus({stage:'preparing',key:slot.key});
  const current=()=>ref.current===slot&&!slot.controller.signal.aborted&&sourceCurrent();
  const fail=(reason:string)=>{if(ref.current===slot)cancel(reason);};
  try{
   const admission=deriveTenantDepthRosterAdmission(input.source,input.master,input.selection,input.aspect,input.fixtureIds);if(!admission.ok)return fail('2点実什器参考準備HOLD：'+admission.reason);
   const lut=await captureTenantExistingDfgLease(renderer,normalRoot,sourceCurrent);if(!current())return fail('準備の登録条件が変更されました');if(!lut)return fail('通常3Dの既存PBR資源を実証できません（未割当の資源は追加しません）');
   slot.lut=lut;const result=await prepareTenantDepthFixtureRosterScene(input,()=>current()&&lut.current(),slot.controller.signal);
   if(!current()||!lut.current()){if(result.ok)result.owned.dispose();return fail('準備の登録条件が変更されました');}
   if(!result.ok)return fail('2点実什器参考準備HOLD：'+result.reason);
   slot.owned=result.owned;setStatus({stage:'ready',key:slot.key});
  }catch{fail('2点実什器参考を準備できません');}
 },[cancel]);
 const take=useCallback((selection:TenantDepthConceptSelection,fixtureIds:readonly string[]):{prepared:Prepared;lut:TenantExistingDfgLease}|null=>{
  const slot=ref.current;
  if(!slot?.owned||!slot.lut||slot.key!==tenantRosterPrepKey(selection,fixtureIds)||!slot.sourceCurrent()||!slot.lut.current()){cancel('現在の登録条件で2点参考を再準備してください');return null;}
  const prepared=slot.owned.take();if(!prepared){cancel('2点参考の準備データが無効です');return null;}
  const lut=slot.lut;ref.current=null;setStatus({stage:'idle'});return {prepared,lut};
 },[cancel]);
 return{status,prepare,take,cancel};
}
