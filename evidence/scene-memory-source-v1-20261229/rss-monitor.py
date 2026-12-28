#!/usr/bin/env python3
"""External Linux process RSS monitor for a private single Blender arm only.
Records /proc status at fixed 250ms, actual ru_maxrss, no system tuning or other process changes."""
import sys,time,os,json,signal,subprocess,resource,pathlib
from pathlib import Path as P
out=P(sys.argv[1]);timeout=float(sys.argv[2]);cmd=sys.argv[3:];assert timeout>0 and timeout<=900 and cmd and not out.exists() and out.parent.is_dir()
out.mkdir();log=(out/'child.log').open('xb');start=time.monotonic()
def available():
 for l in P('/proc/meminfo').read_text().splitlines():
  if l.startswith('MemAvailable:'):return int(l.split()[1])
 raise ValueError('MemAvailable missing')
assert available()>=4194304,'start memory >=4GiB'
def status(pid):
 try:
  out={}
  for l in P('/proc/'+str(pid)+'/status').read_text().splitlines():
   k,_,v=l.partition(':')
   if k in ('VmRSS','VmHWM','RssAnon','RssFile','RssShmem','VmSize','Threads'):
    out[k]=int(v.split()[0])
  return out
 except FileNotFoundError:return {}
child=subprocess.Popen(cmd,stdout=log,stderr=subprocess.STDOUT,start_new_session=True)
samples=[];reason=None;interval=.25
with(out/'rss-samples.jsonl').open('x')as f:
 while child.poll() is None:
  now=time.monotonic();s={'seconds':now-start,'monotonicS':now,'pid':child.pid,'MemAvailableKiB':available(),**status(child.pid)}
  samples.append(s);f.write(json.dumps(s,separators=(',',':'))+'\n');f.flush()
  if s['MemAvailableKiB']<2097152:reason='own child stop: MemAvailable<2GiB'
  if s['seconds']>timeout:reason='own child timeout'
  if reason:
   os.killpg(child.pid,signal.SIGTERM)
   try:child.wait(10)
   except subprocess.TimeoutExpired:os.killpg(child.pid,signal.SIGKILL);child.wait()
   break
  time.sleep(interval)
rc=child.wait();log.close()
receipt={'terminal':'PROCESS_RSS_MEASURED_ONLY'if rc==0 and reason is None else'HOLD_PROCESS','pid':child.pid,'exitCode':rc,'stopReason':reason,'elapsedS':time.monotonic()-start,'startMonotonicS':start,'samplingIntervalS':interval,'samples':len(samples),'maxSampleRSSKiB':max((q.get('VmRSS',0)for q in samples),default=0),'maxObservedVmHWMKiB':max((q.get('VmHWM',0)for q in samples),default=0),'ruMaxRSSChildrenKiB':resource.getrusage(resource.RUSAGE_CHILDREN).ru_maxrss,'minAvailableKiB':min((q['MemAvailableKiB']for q in samples),default=0),'scope':'one actual Blender child PID; process RSS and kernel high water mark, no production GPU/memory claim'}
(out/'rss-summary.json').write_text(json.dumps(receipt,indent=2)+'\n');print(receipt['terminal']);raise SystemExit(0 if receipt['terminal']=='PROCESS_RSS_MEASURED_ONLY'else 2)
