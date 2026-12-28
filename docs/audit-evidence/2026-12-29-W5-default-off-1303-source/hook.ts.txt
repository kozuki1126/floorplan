import {useCallback,useLayoutEffect,useRef} from 'react';
import type {CgGlbExportOptions,FloorplanDocument} from '../types';
import type {WalkthroughSidecarRecord} from './walkthroughSidecarSessionV1';
import {downloadBlob} from './exporters';
import {passiveTargetIdsV4,prepareWalkthroughPassiveHandoffV4} from './walkthroughPassiveHandoffV4';
import {WalkthroughExportLeaseCoordinatorV4,type WalkthroughExportLeaseV4,type WalkthroughExportSnapshotV4} from './walkthroughExportLeaseV4';

export function createWalkthroughPackageBridgeV4(){
 return {coordinator:new WalkthroughExportLeaseCoordinatorV4(),activeLease:null as WalkthroughExportLeaseV4|null,producerOwner:null as object|null,inFlight:0};
}
export type WalkthroughPackageBridgeV4=ReturnType<typeof createWalkthroughPackageBridgeV4>;
/** Ordinary 3D routes remain admitted whenever no package owns the producer.
 * A package request must present the exact active lease and producer token. */
export function canStartWalkthroughAwareThreeExportV4(b:WalkthroughPackageBridgeV4,token?:object,featureEnabled=true):boolean{
 if(!featureEnabled)return token===undefined;
 return token===undefined?!b.coordinator.isBusy():b.coordinator.isBusy()&&b.activeLease?.token===token&&b.producerOwner===token;
}

// OFF must not even read the bridge lock/counter; ordinary export lifecycle is unchanged.
export function trackWalkthroughAwareThreeExportV4(b:WalkthroughPackageBridgeV4,featureEnabled:boolean,delta:1|-1):void{
 if(!featureEnabled)return;
 b.inFlight=Math.max(0,b.inFlight+delta);
}
type Accepted={record:WalkthroughSidecarRecord;checkedDocument:FloorplanDocument};
type Input={
 featureEnabled:boolean;document:FloorplanDocument;historyOwner:object;replacementEpoch:number;activeLevelId:string;scopeAllowed:boolean;
 acceptedRecord:WalkthroughSidecarRecord|null;acceptedPending:boolean;
 readAccepted:(document:FloorplanDocument,epoch:number)=>Accepted|null;
 stillLive:(historyOwner:object,epoch:number,levelId:string)=>boolean;
 bridge:WalkthroughPackageBridgeV4;
 requestProducer:(options:CgGlbExportOptions,historyOwner:object,token:object)=>Promise<Blob>;
};
type Committed={input:Input;generation:number};
const scope=(i:Input)=>i.featureEnabled&&i.scopeAllowed&&!i.document.project.tenantContext&&i.document.levels.length===1&&passiveTargetIdsV4(i.document).length>0;
/** Separate source-only production-input hook. Never renders/video/edits.
 * The shared existing scene export may run only under the exact token. */
export function useWalkthroughPackageExportV4(input:Input){
 const live=useRef<Committed|null>(null),generation=useRef(0);
 const {featureEnabled,document,historyOwner,replacementEpoch,activeLevelId,scopeAllowed,acceptedRecord,acceptedPending,readAccepted,stillLive,bridge,requestProducer}=input;
 useLayoutEffect(()=>{
  if(!featureEnabled){live.current=null;return;}
  const old=bridge.activeLease;if(old)bridge.coordinator.revoke(old);
  const committed:Committed={input:{featureEnabled,document,historyOwner,replacementEpoch,activeLevelId,scopeAllowed,acceptedRecord,acceptedPending,readAccepted,stillLive,bridge,requestProducer},generation:++generation.current};
  live.current=committed;
  return()=>{if(live.current===committed){live.current=null;const lease=bridge.activeLease;if(lease)bridge.coordinator.revoke(lease);}};
 },[featureEnabled,document,historyOwner,replacementEpoch,activeLevelId,scopeAllowed,acceptedRecord,acceptedPending,readAccepted,stillLive,bridge,requestProducer]);
 const snapshot=useCallback(():WalkthroughExportSnapshotV4|null=>{
  const c=live.current;if(!c||!c.input.featureEnabled)return null;const i=c.input;
  const accepted=i.readAccepted(i.document,i.replacementEpoch);
  return {document:i.document,historyOwner:i.historyOwner,owner:{projectId:i.document.project.id,replacementEpoch:i.replacementEpoch},
   checkedDocument:accepted?.checkedDocument??null,acceptedRecord:accepted?.record??null,generation:c.generation,activeLevelId:i.activeLevelId,
   eligibleExportScope:scope(i)&&i.stillLive(i.historyOwner,i.replacementEpoch,i.activeLevelId)&&accepted?.record===i.acceptedRecord,
   sidecarPending:i.acceptedPending,pendingThreeExports:i.bridge.inFlight,producerOwner:i.bridge.producerOwner};
 },[]);
 const requestPackage=useCallback(async():Promise<string>=>{
  const c=live.current,s=snapshot();if(!c||!s)throw Error('現在の撮影計画を確認してください');
  const {bridge:b}=c.input,l=b.coordinator.begin(s);if(!l)throw Error('撮影計画・現在の設計・他の出力を確認してください');
  b.activeLease=l;
  // Cleanup carries exact original snapshot only to prove owner/pending settle;
  // it must never authorize save after committed state disappears.
  const cleanupSnapshot=():WalkthroughExportSnapshotV4=>snapshot()??{...s,eligibleExportScope:false,pendingThreeExports:b.inFlight,producerOwner:b.producerOwner};
  try{
   const output=await prepareWalkthroughPassiveHandoffV4({issued:l.handoff,
    getCurrent:()=>{const v=snapshot();return v?b.coordinator.currentHandoff(l,v):null;},
    getEpoch:()=>snapshot()?.owner.replacementEpoch??-1,
    requestFresh:async request=>{
     const before=snapshot();
     if(!before||request.lease!==l.handoff||!b.coordinator.startProducer(l,before)||b.producerOwner!==null||b.inFlight!==0)throw Error('計画または出力が変更されました');
     b.producerOwner=l.token;
     try{
      const blob=await c.input.requestProducer(request.options,l.historyOwner,l.token);
      const after=snapshot();if(!after||!b.coordinator.completeProducer(l,after))throw Error('CG出力中に設計が変更されました');
      return {request,blob};
     }catch(error){b.coordinator.revoke(l);b.coordinator.settleRevokedProducer(l,cleanupSnapshot());throw error;}
     finally{if(b.producerOwner===l.token&&b.inFlight===0)b.producerOwner=null;}
    }});
   const after=snapshot();
   if(!output.ok||!after||!b.coordinator.canDownload(l,after))throw Error('撮影計画または設計が変更されました。現在の計画から再度出力してください');
   downloadBlob(output.blob,output.filename);
   return '制作素材ZIPを書き出しました（CG参考・未レンダー）';
  }finally{
   b.coordinator.revoke(l);
   if(b.producerOwner===l.token&&b.inFlight===0){b.coordinator.settleRevokedProducer(l,cleanupSnapshot());b.producerOwner=null;}
   if(b.coordinator.finish(l,cleanupSnapshot())&&b.activeLease===l)b.activeLease=null;
  }
 },[snapshot]);
 return {show:scope(input),ready:scope(input)&&!!acceptedRecord&&acceptedRecord.sourceState==='current'&&!acceptedPending,requestPackage};
}
