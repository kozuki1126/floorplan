import os,sys,time,json,subprocess,shutil,hashlib
from pathlib import Path as P
D=P('/tmp/atelier-oak-image-invariant-source-v1');O=P('/tmp/atelier-oak-image-invariant-fast-actual-v1')
def need(v,msg):
 if not v:raise RuntimeError(msg)
def main():
 need(sys.argv[1:]==['--root-authorized-oak-image-fast-probe'],'explicit root single A0 diagnostic only')
 for l in (D/'pins.txt').read_text().splitlines():
  h,p=l.split('  ',1);need(hashlib.sha256(P(p).read_bytes()).hexdigest()==h,'SHA '+p)
 k=int(next(l.split()[1] for l in P('/proc/meminfo').read_text().splitlines()if l.startswith('MemAvailable:')));need(k>=4194304 and shutil.disk_usage('/tmp').free>=100*1024**2,'4GiB/100MiB prelaunch')
 lim=P('/sys/fs/cgroup/memory.max');cur=P('/sys/fs/cgroup/memory.current')
 if lim.is_file()and cur.is_file()and lim.read_text().strip()!='max':need(int(lim.read_text())-int(cur.read_text())>=4*1024**3,'4GiB cgroup prelaunch')
 O.mkdir(exist_ok=False)
 with (O/'A0-render.log').open('xb')as log:
  cmd=['blender','-b','-t','1','--python-exit-code','23','--python',str(D/'probe-fast.py'),'--','3020cbfb0af0886238cc9609662f36d3289cb73632c98602bdb143fca28d278c','A0'];start=time.monotonic();p=subprocess.Popen(cmd,stdout=log,stderr=subprocess.STDOUT);pid,status,ru=os.wait4(p.pid,0);p.returncode=os.waitstatus_to_exitcode(status);wall=time.monotonic()-start
 row={'arm':'A0','returncode':p.returncode,'exitWasNormal':os.WIFEXITED(status),'childWallSeconds':wall,'peakRssKiB':ru.ru_maxrss,'prelaunchHostAvailableKiB':k};(O/'A0-perf.json').write_text(json.dumps(row,indent=2)+'\n');print(json.dumps(row));return 0 if p.returncode==0 else 2
if __name__=='__main__':sys.exit(main())
