/** Proposed pure resource-selection policy. Not integrated into repository yet.
 * Never mutates Three's private cache/refcount; caller holds/disposes actual material owners. */
export type LeaseProgram = Readonly<{ id:number; key:string }>;
export type LeaseTexture = Readonly<{ id:string; estimatedBytes:number }>;
export type LeaseCandidate<T> = Readonly<{ id:string; material:T; programs:readonly LeaseProgram[]; textures:readonly LeaseTexture[] }>;
export const SOFTWARE_SHADER_LEASE_CAP=Object.freeze({materials:16,programs:16,textureBytes:16*1024*1024,ttlMs:30_000});
export type LeaseSelection<T>=Readonly<{materials:readonly T[];identities:readonly string[];programIds:readonly number[];programKeys:readonly string[];estimatedTextureBytes:number}>;
export function selectShaderMaterialLease<T>(
  targetPrograms:readonly LeaseProgram[],
  candidates:readonly LeaseCandidate<T>[],
  cap:Readonly<{materials:number;programs:number;textureBytes:number}>=SOFTWARE_SHADER_LEASE_CAP,
):LeaseSelection<T>|null{
  if(![cap.materials,cap.programs,cap.textureBytes].every(v=>Number.isSafeInteger(v)&&v>0))return null;
  const required=new Map<number,string>();
  for(const p of targetPrograms){
    if(!Number.isInteger(p.id)||p.id<0||!p.key||required.has(p.id))return null;
    required.set(p.id,p.key);
  }
  if(required.size===0||required.size>cap.programs||new Set(required.values()).size!==required.size)return null;
  const materialIds=new Set<string>(),byProgram=new Map<number,string>(),byTexture=new Map<string,number>();
  for(const c of candidates){
    if(!c.id||materialIds.has(c.id)||!c.programs.length)return null;materialIds.add(c.id);
    const localPrograms=new Set<number>(),localTextures=new Set<string>();
    for(const p of c.programs){
      if(!Number.isInteger(p.id)||p.id<0||!p.key||localPrograms.has(p.id)||(byProgram.has(p.id)&&byProgram.get(p.id)!==p.key))return null;
      localPrograms.add(p.id);byProgram.set(p.id,p.key);
    }
    for(const t of c.textures){
      if(!t.id||!Number.isSafeInteger(t.estimatedBytes)||t.estimatedBytes<0||localTextures.has(t.id)||(byTexture.has(t.id)&&byTexture.get(t.id)!==t.estimatedBytes))return null;
      localTextures.add(t.id);byTexture.set(t.id,t.estimatedBytes);
    }
  }
  for(const [id,key]of required)if(byProgram.get(id)!==key)return null;
  const chosen:LeaseCandidate<T>[]=[],heldPrograms=new Map<number,string>(),heldTextures=new Map<string,number>();
  const missing=new Set(required.keys());
  while(missing.size){
    const eligible=candidates.filter(c=>!chosen.includes(c)).map(c=>{
      const covers=c.programs.filter(p=>missing.has(p.id)).length;
      const addedProgram=c.programs.filter(p=>!heldPrograms.has(p.id)).length;
      const addedBytes=c.textures.filter(t=>!heldTextures.has(t.id)).reduce((n,t)=>n+t.estimatedBytes,0);
      return {c,covers,addedProgram,addedBytes};
    }).filter(x=>x.covers>0&&heldPrograms.size+x.addedProgram<=cap.programs&&[...heldTextures.values()].reduce((a,b)=>a+b,0)+x.addedBytes<=cap.textureBytes)
      .sort((a,b)=>b.covers-a.covers||a.addedBytes-b.addedBytes||a.addedProgram-b.addedProgram||a.c.id.localeCompare(b.c.id));
    const selected=eligible[0];if(!selected||chosen.length>=cap.materials)return null;
    chosen.push(selected.c);selected.c.programs.forEach(p=>{heldPrograms.set(p.id,p.key);missing.delete(p.id);});selected.c.textures.forEach(t=>heldTextures.set(t.id,t.estimatedBytes));
  }
  if(new Set(heldPrograms.values()).size!==heldPrograms.size)return null;
  return Object.freeze({materials:Object.freeze(chosen.map(c=>c.material)),identities:Object.freeze(chosen.map(c=>c.id)),programIds:Object.freeze([...heldPrograms.keys()]),programKeys:Object.freeze([...heldPrograms.values()]),estimatedTextureBytes:[...heldTextures.values()].reduce((a,b)=>a+b,0)});
}
/** A lease is a one-owner timer/cleanup protocol; disposal must never occur in live proof. */
export function shaderLeaseExpiryAction({now,expiresAt,valid,pendingProof}:{now:number;expiresAt:number;valid:boolean;pendingProof:boolean}):'retain'|'defer-release'|'release'{
  if(valid&&Number.isFinite(now)&&Number.isFinite(expiresAt)&&now<expiresAt)return 'retain';
  return pendingProof?'defer-release':'release';
}
export function releaseShaderMaterialLease<T>(materials:readonly T[],dispose:(m:T)=>void):()=>void{
 let released=false;return ()=>{
  if(released)return;released=true;const failures:unknown[]=[];
  for(const m of new Set(materials)){try{dispose(m)}catch(err){failures.push(err);}}
  if(failures.length)throw new AggregateError(failures,'Shader material lease cleanup failed');
 };
}
