import sys,subprocess,os,time,json,hashlib,shutil
from pathlib import Path as P
D=P('/tmp/atelier-u4-96-reference-source-v1');O=P('/tmp/atelier-u4-96-reference-actual-v1')
assert sys.argv[1:]==['--root-authorized-u4-fixed96-reference']
assert not O.exists()
for l in (D/'pins.txt').read_text().splitlines():
 h,p=l.split('  ',1);assert hashlib.sha256(P(p).read_bytes()).hexdigest()==h,p
k=int(next(l.split()[1]for l in P('/proc/meminfo').read_text().splitlines()if l.startswith('MemAvailable:')));assert k>=5242880 and shutil.disk_usage('/tmp').free>=1024**3,'resource HOLD'
log=P('/tmp/atelier-u4-96-reference-actual-v1.log');start=time.monotonic()
with log.open('xb')as f:
 p=subprocess.Popen(['blender','-b','-t','1','--python-exit-code','23','--python',str(D/'capture.py'),'--','3020cbfb0af0886238cc9609662f36d3289cb73632c98602bdb143fca28d278c'],stdout=f,stderr=subprocess.STDOUT)
 pid,status,ru=os.wait4(p.pid,0);p.returncode=os.waitstatus_to_exitcode(status)
P('/tmp/atelier-u4-96-reference-actual-v1-perf.json').write_text(json.dumps({'returncode':p.returncode,'wallSeconds':time.monotonic()-start,'peakRssKiB':ru.ru_maxrss,'prelaunchMemAvailableKiB':k},indent=2)+'\n');assert p.returncode==0,'capture HOLD'
q=subprocess.run([sys.executable,'-B',str(D/'audit.py')],capture_output=True,text=True);(O/'independent.json').write_text(q.stdout);print(q.stdout,flush=True);assert q.returncode==0,'independent raw HOLD'
subprocess.run(['blender','-b','-t','1','--python-exit-code','23','--python',str(D/'display.py')],check=True)
subprocess.run([sys.executable,'-B',str(D/'compare.py')],check=True)
