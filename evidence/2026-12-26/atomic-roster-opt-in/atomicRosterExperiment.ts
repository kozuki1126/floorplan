/** Isolated developer experiment: compile-time AND explicit URL opt-in.
 * Default builds, normal URL and ambiguous query values never participate.
 * No WebGL/renderer access or timing calls in this module. */
export type AtomicRosterExperimentMode='off'|'direct'|'atomic';
export function atomicRosterExperimentMode(buildFlag:unknown,search:string):AtomicRosterExperimentMode{
 if(buildFlag!=='1')return 'off';
 const values=new URLSearchParams(search).getAll('exactAtomicRosterPilot');
 return values.length===1&&(values[0]==='direct'||values[0]==='atomic')?values[0]:'off';
}
type ActiveMode=Exclude<AtomicRosterExperimentMode,'off'>;
export type NativeRosterTimingInput=Readonly<{mode:ActiveMode;requested:readonly string[];published:readonly string[];current:boolean;fulfilled:boolean;startedAt:number|null;finishedAt:number|null}>;
/** A measurement only. Never a native admission/strict gate or ready signal.
 * Incomplete/error/stale traces have no successful elapsed value. */
export function nativeRosterTimingReceipt(p:NativeRosterTimingInput){
 const base={version:1,scope:'isolated-native-lifecycle' as const,mode:p.mode,requestedCount:p.requested.length,publishedCount:p.published.length};
 if(!p.current)return {...base,state:'failed' as const,reason:'stale-or-cancelled'};
 if(!p.fulfilled)return {...base,state:'failed' as const,reason:'native-proof-incomplete'};
 if(p.requested.length<3||p.requested.length>11||new Set(p.requested).size!==p.requested.length
  ||p.published.length!==p.requested.length||p.requested.some((id,i)=>!id||id!==p.published[i]))return {...base,state:'failed' as const,reason:'native-roster-incomplete'};
 if(p.startedAt===null||p.finishedAt===null||!Number.isFinite(p.startedAt)||!Number.isFinite(p.finishedAt)||p.startedAt<0||p.finishedAt<p.startedAt)return {...base,state:'failed' as const,reason:'timing-unavailable'};
 return {...base,state:'complete' as const,startedAtMs:p.startedAt,finishedAtMs:p.finishedAt,elapsedMs:p.finishedAt-p.startedAt};
}
