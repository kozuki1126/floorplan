import {archiveReferenceSameScope,type ArchiveReadScope,type ArchiveScopeReader} from './archiveGeneratedReferenceSourceV1';
import {ids,metadata,openLease,closeLease,leaseCurrent,copyLod,fetchPrivate,privateTransportPath,type EquipmentId,type EquipmentLease,type EquipmentLod,type EquipmentScope} from './archiveEquipmentReferenceV3/reference-equipment-v3.mjs';
type Scoped=ArchiveReadScope&Readonly<{selectionGeneration:number}>;
export type PrivateReferenceLoadV3<I extends string>=(id:I,signal:AbortSignal)=>Promise<Uint8Array>;
type Read=()=>Scoped|null;
export type PrivateReferenceProviderV3<I extends string,L>=Readonly<{
 ids:readonly I[];
 metadata:(id:I)=>unknown;
 openLease:(id:I,archive:Uint8Array,scope:Scoped,read:Read,requested?:()=>boolean)=>Promise<{ok:true;lease:L}|{ok:false;reason:'stale'|'source-hold'}>;
 closeLease:(lease:L)=>void;
 leaseCurrent:(lease:L,read:Read)=>boolean;
 copyLod:(lease:L,lod:EquipmentLod,read:Read)=>ArrayBuffer|null;
}>;
/** Provider injection using V2's exact scope, abort/generation and selection lifecycle.
 * V2 existing controller/component source remains unchanged to preserve its build. */
export class ArchiveReferencePanelControllerCoreV3<I extends string,L>{
 private bound:ArchiveReadScope|null=null;private read:ArchiveScopeReader=()=>null;private loader:PrivateReferenceLoadV3<I>=async()=>{throw Error('private source unavailable')};private active=true;private opened=false;private generation=0;private abort:AbortController|null=null;private selected:I|null=null;private lease:L|null=null;private pending=false;private notice:string|null=null;
 constructor(private notify:()=>void,private provider:PrivateReferenceProviderV3<I,L>){}
 bind(s:ArchiveReadScope,read:ArchiveScopeReader,loader:PrivateReferenceLoadV3<I>){const changed=!this.bound||!archiveReferenceSameScope(this.bound,s)||this.loader!==loader;this.read=read;this.loader=loader;if(changed){this.bound=s;this.opened=false;this.reset();}}
 private reset(){this.generation++;this.abort?.abort();this.abort=null;if(this.lease)this.provider.closeLease(this.lease);this.lease=null;this.selected=null;this.pending=false;this.notice=null;}
 private readCurrent=():Scoped|null=>{try{const s=this.read();return this.active&&this.opened&&s?.enabled&&this.bound&&archiveReferenceSameScope(this.bound,s)?Object.freeze({...s,selectionGeneration:this.generation}):null;}catch{return null;}};
 private valid(s:ArchiveReadScope){try{const l=this.read();return this.active&&s.enabled&&!!this.bound&&archiveReferenceSameScope(s,this.bound)&&!!l&&archiveReferenceSameScope(s,l);}catch{return false;}}
 mount(){this.active=true;}
 dispose(){this.active=false;this.opened=false;this.reset();}
 toggle(s:ArchiveReadScope,open:boolean){if(!this.valid(s)||this.opened===open)return;this.opened=open;this.reset();this.notify();}
 closing(s:ArchiveReadScope){if(this.view(s).open){this.reset();this.notify();}}
 close(s:ArchiveReadScope){if(this.valid(s)){this.opened=false;this.reset();this.notify();}}
 view(s:ArchiveReadScope){const open=this.valid(s)&&this.opened,l=open&&this.lease&&this.provider.leaseCurrent(this.lease,this.readCurrent)?this.lease:null;return{open,selected:open?this.selected:null,pending:open&&this.pending,notice:open?this.notice:null,lease:l};}
 async select(s:ArchiveReadScope,id:I,isOpen:()=>boolean){if(!this.view(s).open||!isOpen()||!this.provider.ids.includes(id)||!this.provider.metadata(id)||(this.selected===id&&(this.pending||this.view(s).lease)))return;this.reset();const g=this.generation,loader=this.loader,a=new AbortController();this.abort=a;this.selected=id;this.pending=true;this.notify();const start=this.readCurrent();if(!start){this.reset();return;}const requested=()=>this.generation===g&&loader===this.loader&&!a.signal.aborted&&isOpen()&&!!this.readCurrent();
  try{const input=await loader(id,a.signal);if(!requested())return;const r=await this.provider.openLease(id,input,start,this.readCurrent,requested);if(!requested()){if(r.ok)this.provider.closeLease(r.lease);return;}if(!r.ok){this.notice='原本照合HOLD';return;}if(!this.provider.leaseCurrent(r.lease,this.readCurrent)){this.provider.closeLease(r.lease);return;}this.lease=r.lease;}
  catch{if(requested())this.notice='原本を読み込めません（HOLD）';}finally{if(this.generation===g){this.abort=null;this.pending=false;if(this.active)this.notify();}}
 }
 viewerBytes(s:ArchiveReadScope,lod:EquipmentLod='near'){const l=this.view(s).lease;return l?this.provider.copyLod(l,lod,this.readCurrent):null;}
 leaseIsLive(l:L){return this.lease===l&&this.provider.leaseCurrent(l,this.readCurrent);}
 readLeaseScope=():EquipmentScope|null=>this.readCurrent();
}
export const EQUIPMENT_PROVIDER_V3:PrivateReferenceProviderV3<EquipmentId,EquipmentLease>=Object.freeze({ids,metadata,openLease,closeLease,leaseCurrent,copyLod});
export type EquipmentLoadV3=PrivateReferenceLoadV3<EquipmentId>;
export const loadEquipmentArchiveV3:EquipmentLoadV3=(id,signal)=>fetchPrivate(id,'./'+privateTransportPath(id),window.location.href,signal);
