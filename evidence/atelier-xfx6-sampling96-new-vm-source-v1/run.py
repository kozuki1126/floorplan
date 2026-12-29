"""Root-only new-VM repeat qualification and a separate sampling phase."""
import os,sys,time,json,subprocess,shutil,hashlib
from pathlib import Path as P
D=P('/tmp/atelier-xfx6-sampling96-new-vm-source-v1');O=P('/tmp/atelier-xfx6-sampling96-new-vm-actual-v1')
def need(v,msg):
 if not v:raise RuntimeError(msg)
def prelaunch():
 k=int(next(l.split()[1] for l in P('/proc/meminfo').read_text().splitlines() if l.startswith('MemAvailable:')))
 need(k>=4194304,'HOLD: host MemAvailable <4GiB');need(shutil.disk_usage('/tmp').free>=100*1024**2,'HOLD: <100MiB disk')
 lim=P('/sys/fs/cgroup/memory.max');cur=P('/sys/fs/cgroup/memory.current')
 if lim.is_file() and cur.is_file() and lim.read_text().strip()!='max':need(int(lim.read_text())-int(cur.read_text())>=4*1024**3,'HOLD: cgroup available <4GiB')
 return k
def check_pins():
 for l in (D/'pins.txt').read_text().splitlines():
  h,p=l.split('  ',1);need(hashlib.sha256(P(p).read_bytes()).hexdigest()==h,'SHA '+p)
def audit(phase,option,file):
 cmd=[sys.executable,'-B',str(D/'audit.py')]+([option] if option else []);p=subprocess.run(cmd,capture_output=True,text=True);(O/phase/file).write_text(p.stdout);print(p.stdout,flush=True);need(p.returncode==0,'independent strict HOLD')
def main():
 flags={'--root-authorized-new-vm-repeat':'qualification','--root-authorized-new-vm-sampling96':'sampling'};need(len(sys.argv)==2 and sys.argv[1] in flags,'explicit root phase authorization required');phase=flags[sys.argv[1]]
 check_pins();prelaunch();O.mkdir(exist_ok=True)
 if phase=='sampling':
  need((O/'qualification'/'independent.json').is_file(),'repeat qualification required');q=json.loads((O/'qualification'/'independent.json').read_bytes());need(q['terminal']=='PASS_NEW_VM_REPEAT_ONLY_HISTORICAL_PARITY_HOLD' and q['historicalParity'] is False,'repeat qualification PASS required')
  # Independently recheck both qualified images BEFORE launching any sampling.
  p=subprocess.run([sys.executable,'-B',str(D/'audit.py'),'--qualification-only'],capture_output=True,text=True);need(p.returncode==0 and json.loads(p.stdout)==q,'repeat qualification readback exact')
 (O/phase).mkdir(exist_ok=False)
 for arm in (('A1',) if phase=='qualification' else ('A0','B','A1')):
  k=prelaunch();check_pins()
  with (O/phase/(arm+'-render.log')).open('xb') as log:
   cmd=['blender','-b','-t','1','--python-exit-code','23','--python',str(D/'render.py'),'--','3020cbfb0af0886238cc9609662f36d3289cb73632c98602bdb143fca28d278c',arm,phase]
   start=time.monotonic();p=subprocess.Popen(cmd,stdout=log,stderr=subprocess.STDOUT);pid,status,ru=os.wait4(p.pid,0);p.returncode=os.waitstatus_to_exitcode(status);wall=time.monotonic()-start
   row={'arm':arm,'pid':pid,'returncode':p.returncode,'exitWasNormal':os.WIFEXITED(status),'childWallSeconds':wall,'peakRssKiB':ru.ru_maxrss,'userCpuSeconds':ru.ru_utime,'systemCpuSeconds':ru.ru_stime,'prelaunchHostAvailableKiB':k};(O/phase/(arm+'-perf.json')).write_text(json.dumps(row,indent=2)+'\n');need(p.returncode==0,'child failure '+arm)
  if phase=='sampling' and arm=='A0':audit(phase,'--a0-only','a0-independent.json')
 check_pins();audit(phase,'--qualification-only' if phase=='qualification' else None,'independent.json')
if __name__=='__main__':main()
