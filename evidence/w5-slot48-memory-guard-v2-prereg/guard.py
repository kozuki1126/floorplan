#!/usr/bin/env python3
"""Private W5 slot48 memory guard. No renderer quality change, no system tuning."""
import argparse,hashlib,json,os,pathlib,resource,signal,subprocess,time,traceback
P=pathlib.Path
START=4*1024**2;RESERVE=2*1024**2;OWN=2*1024**2;DISK=256*1024;INTERVAL=.25;TIMEOUT=1200
D=P('/tmp/w5-v4-slot48-benchmark-source');RUN=D/'run.sh';RUN_SHA='31b93be914be6867b74006db498120db0a55ccaae983036f0fb240972524bc1c'
PROBE=P('/tmp/w5-v4-slot48-probe-actual/receipt.json');PROBE_SHA='c6a68f9015386a9a0118d04a2599c132c8814378d4c3e49422a855dfe9c045ed'
BENCHMARK=P('/tmp/w5-v4-slot48-render-actual')
FLAGS={'rendererAdmission':False,'videoAdmission':False,'qualityAdmission':False,'frameCompletion':None}
def H(p):return hashlib.sha256(P(p).read_bytes()).hexdigest()
def need(v,c):
 if not v:raise ValueError(c)
def meminfo(text):
 q={}
 for ln in text.splitlines():
  k,sep,v=ln.partition(':')
  if sep and k in ('MemTotal','MemAvailable','SwapTotal','SwapFree'):
   f=v.split();need(len(f)==2 and f[1]=='kB' and f[0].isdigit(),'meminfo-unit');q[k]=int(f[0])
 need(set(q)=={'MemTotal','MemAvailable','SwapTotal','SwapFree'}and 0<=q['MemAvailable']<=q['MemTotal'] and 0<=q['SwapFree']<=q['SwapTotal'],'meminfo-shape')
 return q
def cgroup_observation():
 # This namespace may not expose its cgroup mount. Never claim a kernel hard limit.
 root=P('/sys/fs/cgroup');files=('memory.max','memory.current','memory.events')
 if not all((root/k).is_file()for k in files):return {'observable':False,'scope':'cgroup v2 memory files not exposed; no hard-limit guarantee'}
 try:
  cap=(root/'memory.max').read_text().strip();cur=int((root/'memory.current').read_text().strip());events=dict((k,int(v))for k,v in (ln.split()for ln in (root/'memory.events').read_text().splitlines()))
  need(cur>=0 and (cap=='max'or int(cap)>=cur),'cgroup-memory-shape')
  return {'observable':True,'maxBytes':None if cap=='max'else int(cap),'currentBytes':cur,'events':events,'scope':'mount-root observation only; not a private hard limit'}
 except (OSError,ValueError):return {'observable':False,'scope':'cgroup observation inaccessible/invalid; no hard-limit guarantee'}
def env():
 q=meminfo(P('/proc/meminfo').read_text());s=os.statvfs('/tmp')
 return {'memKiB':q,'tmpFreeKiB':s.f_bavail*s.f_frsize//1024,'cgroup':cgroup_observation()}
def gate(e,start):
 m=e['memKiB']['MemAvailable'];g=e['cgroup'];disk=e['tmpFreeKiB']
 need(m>=(START if start else RESERVE),'host-memory-start'if start else'host-memory-reserve')
 need(disk>=DISK,'tmp-space-reserve')
 if g['observable'] and g['maxBytes']is not None:need(g['maxBytes']-g['currentBytes']>=(START if start else RESERVE)*1024,'cgroup-memory-headroom')
def statparse(txt):
 # /proc/<pid>/stat comm is arbitrary and may contain spaces/parentheses.
 n=txt.index('(');z=txt.rindex(')');pid=int(txt[:n].strip());f=txt[z+2:].split()
 need(len(f)>=20,'proc-stat-shape')
 return {'pid':pid,'state':f[0],'ppid':int(f[1]),'pgid':int(f[2]),'sid':int(f[3]),'startTicks':int(f[19])}
def statusparse(txt):
 q={}
 for ln in txt.splitlines():
  k,sep,v=ln.partition(':')
  if sep and k in ('VmRSS','VmHWM','RssAnon','RssFile','RssShmem'):
   a=v.split();need(len(a)==2 and a[1]=='kB'and a[0].isdigit(),'proc-status-unit');q[k]=int(a[0])
 return q
def tree(rows,leader,known):
 # Existing session/group ownership plus parent links; no commandline scan.
 member={p for p,r in rows.items()if r['pgid']==r['sid']==leader}
 roots={p for p,r in rows.items()if known.get(p)==r['startTicks']}|member
 descendants=set(roots)
 while True:
  more={p for p,r in rows.items()if r['ppid']in descendants}
  new=descendants|more
  if new==descendants:break
  descendants=new
 escaped=sorted(p for p in descendants if p not in member and rows[p]['state']!='Z')
 return member,escaped
def proc_snapshot(leader,known):
 rows={}
 for p in P('/proc').iterdir():
  if not p.name.isdigit():continue
  try:r=statparse((p/'stat').read_text());rows[r['pid']]=r
  except FileNotFoundError:continue
  except ProcessLookupError:continue
  except PermissionError:raise ValueError('proc-identity-unreadable')
 member,escaped=tree(rows,leader,known)
 live=[]
 for pid in sorted(member):
  r=rows[pid]
  if r['state']=='Z':continue
  try:
   q=statusparse((P('/proc')/str(pid)/'status').read_text())
   again=statparse((P('/proc')/str(pid)/'stat').read_text())
  except (FileNotFoundError,ProcessLookupError):continue
  need((again['startTicks'],again['pgid'],again['sid'])==(r['startTicks'],leader,leader),'proc-identity-race')
  if again['state']=='Z':continue
  need('VmRSS'in q and 'VmHWM'in q,'proc-live-rss-missing')
  live.append({**r,**q});known[pid]=r['startTicks']
 return live,escaped
def check_observation(obs,elapsed):
 live,escaped,e,tot=obs
 need(not escaped,'own-process-escaped-session')
 gate(e,False);need(tot<=OWN,'own-concurrent-rss-soft-ceiling')
 need(elapsed<=TIMEOUT,'own-timeout')
 return live
def post_poll_exit(observe,elapsed):
 # A pre-poll sample can include the direct child that poll() just reaped.
 # Use exactly one fresh full snapshot after poll, with ALL same gates.
 # No grace-period/retry to wait away genuinely live descendants.
 live=check_observation(observe(),elapsed())
 need(not live,'own-child-exited-with-live-descendants')
def emit(f,x):
 f.write(json.dumps(x,sort_keys=True,separators=(',',':'),allow_nan=False)+'\n');f.flush()
def write(p,x):
 with p.open('x')as f:json.dump(x,f,sort_keys=True,indent=2,allow_nan=False);f.write('\n');f.flush();os.fsync(f.fileno())
def check_paths():
 need(H(RUN)==RUN_SHA and H(PROBE)==PROBE_SHA,'slot48-pin')
 need(not BENCHMARK.exists()and not BENCHMARK.is_symlink(),'fresh-render-output')
def preflight():
 check_paths();e=env()
 try:gate(e,True);terminal='PASS_RESOURCE_PREFLIGHT_ONLY'
 except ValueError as x:terminal='HOLD_RESOURCE_PREFLIGHT';reason=str(x)
 return {'terminal':terminal,'reason':None if terminal.startswith('PASS')else reason,'environment':e,'thresholdKiB':{'start':START,'reserve':RESERVE,'ownConcurrentRSSSoft':OWN,'tmpReserve':DISK},'limits':'sampled soft stop only; not a kernel hard cap/OOM guarantee; no renderer execution',**FLAGS}
def validate_permit(path,h):
 need(H(path)==h,'permit-sha');r=json.loads(PROBE.read_bytes());q=json.loads(path.read_bytes())
 expected={'schema':'floorplan-private-v4-one-frame-local-permit-v1','action':'capture-one-private-benchmark-not-ledger','jobFingerprintSha256':r['jobFingerprintSha256'],'frameManifestSha256':r['frameManifestSha256'],'frameIdentitySha256':r['frameIdentitySha256'],'probeSha256':PROBE_SHA,'driverSha256':H(D/'actual.py'),'blenderBinarySha256':r['blenderBinarySha256'],'configurationSha256':r['configurationSha256']}
 need(q==expected,'permit-contract')
def watch(path,permit,h):
 out=path;need(out==P('/tmp/w5-v4-slot48-memory-guard-v2-actual')and not out.exists()and not out.is_symlink(),'fresh-monitor-output');out.mkdir()
 s=preflight();write(out/'preflight.json',s)
 if not s['terminal'].startswith('PASS'):return 2
 try:
  validate_permit(permit,h)
  e=env();gate(e,True)
 except Exception as x:
  write(out/'summary.json',{'terminal':'HOLD_W5_SLOT48_PRELAUNCH','stopReason':str(x),'childStarted':False,**FLAGS});return 2
 cmd=['bash',str(RUN),'render',str(PROBE),PROBE_SHA,str(permit),h]
 before=resource.getrusage(resource.RUSAGE_CHILDREN);start=time.monotonic();known={};max_sum=max_hwm=max_single=0;minimum=e['memKiB']['MemAvailable'];count=0;reason=None;survivors=[];hwm={};rc=None;child=None
 with (out/'child.log').open('xb')as log,(out/'rss-samples.jsonl').open('x')as samples:
  def observe():
   nonlocal max_sum,max_hwm,max_single,minimum,count
   live,escaped=proc_snapshot(child.pid,known);e=env();tot=sum(x['VmRSS']for x in live)
   max_sum=max(max_sum,tot);max_single=max(max_single,max((x['VmRSS']for x in live),default=0));max_hwm=max(max_hwm,max((x['VmHWM']for x in live),default=0));minimum=min(minimum,e['memKiB']['MemAvailable'])
   for x in live:
    k=str(x['pid'])+':'+str(x['startTicks']);hwm[k]=max(hwm.get(k,0),x['VmHWM'])
   count+=1;emit(samples,{'sequence':count,'elapsedS':time.monotonic()-start,'processes':live,'escapedObservedPids':escaped,'sumConcurrentRSSKiB':tot,'environment':e})
   return live,escaped,e,tot
  def terminate_owned():
   # Only our fresh session's process group. No global kill, no escaped process kill.
   for sig,wait in ((signal.SIGTERM,3.0),(signal.SIGKILL,3.0)):
    try:
     live,escaped,e,tot=observe()
     if not live:return escaped
     os.killpg(child.pid,sig)
    except ProcessLookupError:return []
    except Exception:
     # Verify the direct owned Popen child via kernel session/group before fallback.
     # Never speculate on another group or PID; if proof unavailable, direct child only.
     if child.poll()is None:
      try:
       if os.getpgid(child.pid)==os.getsid(child.pid)==child.pid:os.killpg(child.pid,sig)
       else:child.send_signal(sig)
      except ProcessLookupError:pass
    end=time.monotonic()+wait
    while time.monotonic()<end:
     try:
      live,escaped,e,tot=observe()
      if not live:return escaped
     except Exception:pass
     time.sleep(INTERVAL)
   try:live,escaped,e,tot=observe();return [x['pid']for x in live]+escaped
   except Exception:return ['unknown']
  def interrupted(signum,frame):raise RuntimeError('supervisor-signal-'+str(signum))
  prior_signals={sig:signal.signal(sig,interrupted)for sig in (signal.SIGTERM,signal.SIGINT)}
  try:
   child=subprocess.Popen(cmd,stdout=log,stderr=subprocess.STDOUT,start_new_session=True)
   while True:
    check_observation(observe(),time.monotonic()-start)
    rc=child.poll()
    if rc is not None:
     post_poll_exit(observe,lambda:time.monotonic()-start)
     break
    time.sleep(INTERVAL)
  except BaseException as x:
   # Finish bounded cleanup even if a second external signal arrives.
   for sig in prior_signals:signal.signal(sig,signal.SIG_IGN)
   reason=str(x)or type(x).__name__
   emit(samples,{'event':'stop-requested','reason':reason,'elapsedS':time.monotonic()-start})
   if child is not None:
    survivors=terminate_owned()
    try:rc=child.wait(timeout=4)
    except subprocess.TimeoutExpired:survivors.append(child.pid)
  finally:
   for sig,handler in prior_signals.items():signal.signal(sig,handler)
  if child is not None and rc is None:rc=child.poll()
 after=resource.getrusage(resource.RUSAGE_CHILDREN)
 ok=reason is None and rc==0 and count>0 and not survivors
 result={'terminal':'CHILD_EXIT0_MEMORY_OBSERVATION_ONLY'if ok else'HOLD_W5_SLOT48_RESOURCE_OR_CHILD','exitCode':rc,'stopReason':reason,'possibleSurvivors':survivors,'elapsedS':time.monotonic()-start,'sampleIntervalS':INTERVAL,'samples':count,'maxSampleConcurrentGroupRSSKiB':max_sum,'maxObservedIndividualRSSKiB':max_single,'maxObservedIndividualVmHWMKiB':max_hwm,'perObservedProcessVmHWMKiB':hwm,'ruMaxRSSChildrenKiBBefore':before.ru_maxrss,'ruMaxRSSChildrenKiBAfter':after.ru_maxrss,'minAvailableKiB':minimum,'scope':'sampled tree RSS may double-count shared pages; individual HWM and ru_maxrss are independent, not aggregate; peaks between polls can be missed; capture/quality audit separate; partial outputs retained',**FLAGS}
 write(out/'summary.json',result);print(result['terminal']);return 0 if ok else 2
def main():
 p=argparse.ArgumentParser();s=p.add_subparsers(dest='mode',required=True);s.add_parser('preflight');w=s.add_parser('watch');w.add_argument('out',type=P);w.add_argument('permit',type=P);w.add_argument('permit_sha');a=p.parse_args()
 if a.mode=='preflight':
  try:q=preflight()
  except Exception as x:q={'terminal':'HOLD_RESOURCE_PREFLIGHT','reason':str(x),**FLAGS}
  print(json.dumps(q,sort_keys=True));return 0 if q['terminal'].startswith('PASS')else 2
 return watch(a.out,a.permit,a.permit_sha)
if __name__=='__main__':raise SystemExit(main())
