"""Root-only external fresh import ABA; no render/save; exact child wait4 RSS."""
import sys,os,json,hashlib,shutil,subprocess,time
from pathlib import Path as P
H=lambda b:hashlib.sha256(b).hexdigest()
ROOT=P('/tmp/east34-preimport-alias-importonly-v1')
ORIG=P('/tmp/east34-entry-source-v1/actual-static-v3/private-import-only.glb');ALIAS=P('/workspace/scratch/ccdb7c42ce26/east34-v5-preimport-alias-v1/materialized-scene/private-image-alias.glb')
PINS={'A0':(ORIG,'b2168f37c7bf1c4d7509d5229d41a9a4211d892108d60567c23634ae119a2755'),'B':(ALIAS,'93311613b762e15ee06843de3f2b90ab061501772ed8073aa67367d445828791')}
PINS['A1']=PINS['A0']
def mem():return int(next(l.split()[1]for l in P('/proc/meminfo').read_text().splitlines()if l.startswith('MemAvailable:')))
def guard():
 m=mem();assert m>=4500000 and min(shutil.disk_usage('/tmp').free,shutil.disk_usage('/workspace/scratch/ccdb7c42ce26').free)>=300*1024**2,('RESOURCE_HOLD',m);return m
def main():
 assert sys.argv[1:]==['root-authorized-east34-preimport-alias-importonly-v1']and len(os.sched_getaffinity(0))==1 and not ROOT.exists()
 worker=P('/tmp/east34-preimport-alias-importonly-v1-worker.py');assert H(worker.read_bytes())=='74cd6f0abc826aacd2636cb8d377f0864b5227e8d689bf50cbee3a501eecd5e8'
 mat=P('/workspace/scratch/ccdb7c42ce26/east34-v5-preimport-alias-v1/materialized-scene/receipt.json');assert H(mat.read_bytes())=='713ed275fc8c94363cde9546c4f5d14fcb9df4598b02a5b8fc530334a2f955aa'
 blender=shutil.which('blender');assert blender and H(P(blender).read_bytes())=='0dfe9af0f3e67643ecf15327fa5e14e7315f61d1a81afdcafe76a71b1918e2b4'
 guard();ROOT.mkdir()
 for arm,(source,sha)in PINS.items():
  assert source.is_file()and not source.is_symlink()and H(source.read_bytes())==sha
  internal=ROOT/(arm+'-internal.json');external=ROOT/(arm+'-external.json');log=ROOT/(arm+'.log')
  cmd=[blender,'-b','-t','1','--python-exit-code','23','--python',str(worker),'--',arm,str(source),str(internal)]
  r={'terminal':'HOLD_EAST34_EXTERNAL_IMPORT_ONLY_ARM','arm':arm,'command':cmd,'sourceSHA':sha,'noRenderNoSave':True,'trace':[]}
  t=time.monotonic();proc=None;done=False
  try:
   r['prelaunchAvailableKiB']=guard()
   with log.open('xb')as f:
    proc=subprocess.Popen(cmd,stdin=subprocess.DEVNULL,stdout=f,stderr=subprocess.STDOUT,close_fds=True)
    while True:
     try:pid,status,usage=os.wait4(proc.pid,os.WNOHANG)
     except InterruptedError:continue
     if pid:
      done=True;proc.returncode=os.waitstatus_to_exitcode(status);break
     now=mem();r['trace'].append(now)
     if now<3145728 or time.monotonic()-t>180:
      proc.terminate()
      try:pid,status,usage=os.wait4(proc.pid,0);done=True;proc.returncode=os.waitstatus_to_exitcode(status)
      except ChildProcessError:done=True
      raise RuntimeError('host memory floor or import timeout')
     time.sleep(.2)
   assert pid==proc.pid and proc.returncode==0 and internal.is_file()and r['trace'] and min(r['trace'])>=3145728
   q=json.loads(internal.read_bytes());assert q['terminal']=='PASS_EAST34_PREIMPORT_ALIAS_IMPORT_ONLY'and q['arm']==arm and q['rawSHA']==sha
   r.update(exitCode=proc.returncode,elapsedSeconds=time.monotonic()-t,externalPeakRssKiB=usage.ru_maxrss,internalPeakRssKiB=q['mem']['afterAudit']['ruMaxRssKiB'],internalReceiptSHA=H(internal.read_bytes()),logSHA=H(log.read_bytes()),minimumAvailableKiB=min(r['trace']),terminal='PASS_EAST34_EXTERNAL_IMPORT_ONLY_ARM')
   assert H(source.read_bytes())==sha
  except Exception as e:
   r['error']=repr(e)
   if proc and not done:
    proc.kill()
    try:os.wait4(proc.pid,0)
    except ChildProcessError:pass
  with external.open('x')as f:json.dump(r,f,indent=2,allow_nan=False);f.write('\n')
  print(r['terminal'],arm,flush=True)
  if r['terminal']!='PASS_EAST34_EXTERNAL_IMPORT_ONLY_ARM':return 2
 return 0
if __name__=='__main__':raise SystemExit(main())
