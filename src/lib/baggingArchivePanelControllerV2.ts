import {archiveReferenceSameScope,type ArchiveReadScope,type ArchiveScopeReader} from './archiveGeneratedReferenceSourceV1';
import {ids,metadata,openLease,closeLease,leaseCurrent,copyNear,fetchPrivate,type BaggingId,type BaggingLease,type BaggingScope} from './archiveBaggingReferenceV2/reference-v2.mjs';
import {baggingPrivateTransportFileV2} from './archiveGeneratedPrivateBuildTransformV2';
export type BaggingLoadV2=(id:BaggingId,signal:AbortSignal)=>Promise<Uint8Array>;
export const loadBaggingArchiveV2:BaggingLoadV2=(id,signal)=>fetchPrivate(id,'./'+baggingPrivateTransportFileV2(id),window.location.href,signal);
const invalid:BaggingLoadV2=async()=>{throw Error('private source unavailable');};
/** Single source owner; caller owns exclusive panel mounting. No native callbacks. */
export class BaggingArchivePanelControllerV2{
 private bound:ArchiveReadScope|null=null;private read:ArchiveScopeReader=()=>null;private loader:BaggingLoadV2=invalid;private active=true;private opened=false;private generation=0;private abort:AbortController|null=null;private selected:BaggingId|null=null;private lease:BaggingLease|null=null;private pending=false;private notice:string|null=null;
 constructor(private notify:()=>void){}
 bind(s:ArchiveReadScope,read:ArchiveScopeReader,loader:BaggingLoadV2){const changed=!this.bound||!archiveReferenceSameScope(this.bound,s)||this.loader!==loader;this.read=read;this.loader=loader;if(changed){this.bound=s;this.opened=false;this.reset();}}
 private reset(){this.generation++;this.abort?.abort();this.abort=null;if(this.lease)closeLease(this.lease);this.lease=null;this.selected=null;this.pending=false;this.notice=null;}
 private readCurrent=():BaggingScope|null=>{try{const s=this.read();return this.active&&this.opened&&s?.enabled&&this.bound&&archiveReferenceSameScope(this.bound,s)?Object.freeze({...s,selectionGeneration:this.generation}):null;}catch{return null;}};
 private valid(s:ArchiveReadScope){try{const l=this.read();return this.active&&s.enabled&&!!this.bound&&archiveReferenceSameScope(s,this.bound)&&!!l&&archiveReferenceSameScope(s,l);}catch{return false;}}
 mount(){this.active=true;}
 dispose(){this.active=false;this.opened=false;this.reset();}
 toggle(s:ArchiveReadScope,open:boolean){if(!this.valid(s)||this.opened===open)return;this.opened=open;this.reset();this.notify();}
 closing(s:ArchiveReadScope){if(this.view(s).open){this.reset();this.notify();}}
 close(s:ArchiveReadScope){if(this.valid(s)){this.opened=false;this.reset();this.notify();}}
 view(s:ArchiveReadScope){const open=this.valid(s)&&this.opened,l=open&&this.lease&&leaseCurrent(this.lease,this.readCurrent)?this.lease:null;return{open,selected:open?this.selected:null,pending:open&&this.pending,notice:open?this.notice:null,lease:l};}
 async select(s:ArchiveReadScope,id:BaggingId,isOpen:()=>boolean){if(!this.view(s).open||!isOpen()||!ids.includes(id)||!metadata(id)||(this.selected===id&&(this.pending||this.view(s).lease)))return;this.reset();const g=this.generation,loader=this.loader,a=new AbortController();this.abort=a;this.selected=id;this.pending=true;this.notify();const start=this.readCurrent();if(!start){this.reset();return;}const requested=()=>this.generation===g&&loader===this.loader&&!a.signal.aborted&&isOpen()&&!!this.readCurrent();
  try{const input=await loader(id,a.signal);if(!requested())return;const r=await openLease(id,input,start,this.readCurrent,requested);if(!requested()){if(r.ok)closeLease(r.lease);return;}if(!r.ok){this.notice='原本照合HOLD';return;}if(!leaseCurrent(r.lease,this.readCurrent)){closeLease(r.lease);return;}this.lease=r.lease;}
  catch{if(requested())this.notice='原本を読み込めません（HOLD）';}finally{if(this.generation===g){this.abort=null;this.pending=false;if(this.active)this.notify();}}
 }
 viewerBytes(s:ArchiveReadScope){const l=this.view(s).lease;return l?copyNear(l,this.readCurrent):null;}
 leaseIsLive(l:BaggingLease){return this.lease===l&&leaseCurrent(l,this.readCurrent);}
}
