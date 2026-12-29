'''Root-only sequential resource experiment, no rendering if space/headroom unavailable.'''
import os,sys,time,json,subprocess,shutil,hashlib,signal
from pathlib import Path as P
D=P('/tmp/atelier-native-tile-source-v1');O=P('/tmp/atelier-native-tile-actual-v1')
def need(v,m):
 if not v:raise RuntimeError(m)
def limits():
 k=int(next(l.split()[1]for l in P('/proc/meminfo').read_text().splitlines()if l.startswith('MemAvailable:')))
 free=shutil.disk_usage('/tmp').free;need(k>=6*1024**2,'HOLD: host MemAvailable <6GiB')
 need(free>=1536*1024**2,'HOLD: tmp free <1.5GiB, reserve for native tile cache + exact outputs')
 lim=P('/sys/fs/cgroup/memory.max');cur=P('/sys/fs/cgroup/memory.current')
 if lim.is_file() and cur.is_file() and lim.read_text().strip()!='max':need(int(lim.read_text())-int(cur.read_text())>=6*1024**3,'HOLD: cgroup available <6GiB')
 return {'hostAvailableKiB':k,'tmpAvailableBytes':free}
def pins():
 for l in (D/'pins.txt').read_text().splitlines():
  h,p=l.split('  ',1);need(hashlib.sha256(P(p).read_bytes()).hexdigest()==h,'SHA '+p)
def audit(a0=False):
 x=subprocess.run([sys.executable,'-B',str(D/'audit.py')]+(['--a0-only']if a0 else[]),capture_output=True,text=True);(O/('a0-independent.json'if a0 else'independent.json')).write_text(x.stdout);print(x.stdout,flush=True);need(x.returncode==0,'independent A0 or final HOLD')
def main():
 need(sys.argv[1:]==['--root-authorized-native-tile-resource'],'root explicit authorization')
 pins();limits();O.mkdir(exist_ok=False)
 for arm in ('A0','B','A1'):
  before=limits();pins();start=time.monotonic();abort=None
  with (O/(arm+'-render.log')).open('xb')as log:
   p=subprocess.Popen(['blender','-b','-t','1','--python-exit-code','23','--python',str(D/'render.py'),'--','3020cbfb0af0886238cc9609662f36d3289cb73632c98602bdb143fca28d278c',arm],stdout=log,stderr=subprocess.STDOUT,start_new_session=True)
   while True:
    pid,status,ru=os.wait4(p.pid,os.WNOHANG)
    if pid:break
    k=int(next(l.split()[1]for l in P('/proc/meminfo').read_text().splitlines()if l.startswith('MemAvailable:')))
    free=shutil.disk_usage('/tmp').free
    if k<2*1024**2 or free<512*1024**2 or time.monotonic()-start>900:
     abort={'reason':'resource emergency or 900s arm timeout','hostAvailableKiB':k,'tmpAvailableBytes':free};os.killpg(p.pid,signal.SIGTERM);time.sleep(2)
     try:os.killpg(p.pid,signal.SIGKILL)
     except ProcessLookupError:pass
     pid,status,ru=os.wait4(p.pid,0);break
    time.sleep(.5)
   p.returncode=os.waitstatus_to_exitcode(status)
  row={'arm':arm,'returncode':p.returncode,'childWallSeconds':time.monotonic()-start,'peakRssKiB':ru.ru_maxrss,'userCpuSeconds':ru.ru_utime,'systemCpuSeconds':ru.ru_stime,'prelaunch':before,'abort':abort};(O/(arm+'-perf.json')).write_text(json.dumps(row,indent=2)+'\n');need(not abort and p.returncode==0,'resource/child HOLD '+arm)
  if arm=='A0':audit(True)
 pins();audit()
if __name__=='__main__':main()
