"""Root-only sequential fresh Blender children. Explicit approval token; no native mutations."""
import os,sys,time,json,subprocess,shutil,hashlib
from pathlib import Path as P
D=P('/tmp/atelier-adaptive-policy-screen-source-v1');O=P('/tmp/atelier-adaptive-policy-screen-actual-v1')
def need(v,msg):
 if not v:raise RuntimeError(msg)
def prelaunch():
 k=int(next(l.split()[1] for l in P('/proc/meminfo').read_text().splitlines() if l.startswith('MemAvailable:')))
 need(k>=4194304,'HOLD: host MemAvailable <4GiB')
 need(shutil.disk_usage('/tmp').free>=100*1024**2,'HOLD: <100MiB disk')
 # cgroup v2 local limit, when exposed; host gate remains mandatory.
 lim=P('/sys/fs/cgroup/memory.max');cur=P('/sys/fs/cgroup/memory.current')
 if lim.is_file() and cur.is_file() and lim.read_text().strip()!='max':
  need(int(lim.read_text())-int(cur.read_text())>=4*1024**3,'HOLD: cgroup available <4GiB')
 return k
def check_pins():
 for l in (D/'pins.txt').read_text().splitlines():
  h,p=l.split('  ',1);need(hashlib.sha256(P(p).read_bytes()).hexdigest()==h,'SHA '+p)
def check_audit(a0=False):
 cmd=[sys.executable,'-B',str(D/'audit.py')]+(['--a0-only'] if a0 else [])
 p=subprocess.run(cmd,capture_output=True,text=True);(O/('a0-independent.json' if a0 else 'independent.json')).write_text(p.stdout);print(p.stdout,flush=True);need(p.returncode==0,'independent strict HOLD')
def main():
 need(sys.argv[1:]==['--root-authorized-adaptive-policy-screen'],'explicit root execution authorization required')
 check_pins();prelaunch();O.mkdir(exist_ok=False)
 for arm in ('A0','C05','C10','A1'):
  k=prelaunch();check_pins()
  with (O/(arm+'-render.log')).open('xb') as log:
   command=['blender','-b','-t','1','--python-exit-code','23','--python',str(D/'render.py'),'--','3020cbfb0af0886238cc9609662f36d3289cb73632c98602bdb143fca28d278c',arm]
   start=time.monotonic();p=subprocess.Popen(command,stdout=log,stderr=subprocess.STDOUT);pid,status,ru=os.wait4(p.pid,0);p.returncode=os.waitstatus_to_exitcode(status);wall=time.monotonic()-start
   row={'arm':arm,'pid':pid,'returncode':p.returncode,'exitWasNormal':os.WIFEXITED(status),'childWallSeconds':wall,'peakRssKiB':ru.ru_maxrss,'userCpuSeconds':ru.ru_utime,'systemCpuSeconds':ru.ru_stime,'prelaunchHostAvailableKiB':k};(O/(arm+'-perf.json')).write_text(json.dumps(row,indent=2)+'\n');need(p.returncode==0,'child failure '+arm)
  if arm=='A0':check_audit(True)
 check_pins();check_audit()
if __name__=='__main__':main()
