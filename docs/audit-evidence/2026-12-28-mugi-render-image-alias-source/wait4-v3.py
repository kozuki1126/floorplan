#!/usr/bin/env python3
"""One fresh Blender import arm, external Linux wait4 peak RSS; no render."""
import argparse,hashlib,json,os,pathlib,resource,shutil,subprocess,sys,time
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest()
PINS={'A0':'c8c44ef824794604fc908ff4bee1be57892c54fe4307a571ff729ff746cc9b09','B':'ea741c8af100e2380d3704893445f1f9d9e3173d3e0207f74ecd45ca92b8264e','A1':'c8c44ef824794604fc908ff4bee1be57892c54fe4307a571ff729ff746cc9b09'}
p=argparse.ArgumentParser();p.add_argument('arm',choices=PINS);p.add_argument('input',type=P);p.add_argument('internal',type=P);p.add_argument('external',type=P);p.add_argument('log',type=P);p.add_argument('--worker',type=P,default=P('/tmp/mugi-render-image-alias-import-v3.py'));a=p.parse_args()
assert sys.platform.startswith('linux') and a.input.is_file() and not a.input.is_symlink() and H(a.input.read_bytes())==PINS[a.arm]
assert a.worker.is_file()and not a.worker.is_symlink()and H(a.worker.read_bytes())=='5ae76456846fc93640cf38a41fea175abc822f5f186bf217df8678ea2e771d08'
assert all(str(v).startswith('/tmp/')and not v.exists() for v in (a.internal,a.external,a.log))
blender=shutil.which('blender');assert blender
cmd=[blender,'-b','-t','1','--python',str(a.worker),'--',a.arm,str(a.input),str(a.internal)]
mem=next(int(l.split()[1])for l in P('/proc/meminfo').read_text().splitlines()if l.startswith('MemAvailable:'));assert mem>=4194304
r={'terminal':'HOLD_EXTERNAL_RSS_IMPORT_ARM','arm':a.arm,'command':cmd,'sourceSHA':PINS[a.arm],'prelaunchAvailableKiB':mem,'scope':'actual child Linux wait4 peak RSS including all child execution; internal peak before process exit separate; no GPU/render/production admission'}
t=time.monotonic()
try:
 with a.log.open('xb')as f:
  proc=subprocess.Popen(cmd,stdin=subprocess.DEVNULL,stdout=f,stderr=subprocess.STDOUT,close_fds=True)
  while True:
   try:pid,status,usage=os.wait4(proc.pid,0);break
   except InterruptedError:continue
  proc.returncode=os.waitstatus_to_exitcode(status)
  assert pid==proc.pid
 r.update({'exitCode':proc.returncode,'elapsedSeconds':time.monotonic()-t,'externalPeakRssKiB':usage.ru_maxrss,'externalUserSeconds':usage.ru_utime,'externalSystemSeconds':usage.ru_stime,'logSHA':H(a.log.read_bytes())})
 assert proc.returncode==0 and a.internal.is_file()and not a.internal.is_symlink()
 raw=a.internal.read_bytes();q=json.loads(raw);r['internalReceiptSHA']=H(raw)
 assert q['terminal']=='PASS_RENDER_IMAGE_ALIAS_IMPORT_ONLY' and q['arm']==a.arm and q['rawSHA']==PINS[a.arm]
 r['internalPeakRssKiB']=q['mem']['afterAudit']['ruMaxRssKiB']
 r['externalMinusInternalKiB']=r['externalPeakRssKiB']-r['internalPeakRssKiB']
 # External includes exit/teardown; internal is read inside Blender before it
 # exits. Do not conflate, average or require equality. Preserve both.
 assert r['externalPeakRssKiB']>0 and r['internalPeakRssKiB']>0
 r['terminal']='PASS_EXTERNAL_RSS_IMPORT_ARM_ONLY'
except Exception as e:r['error']=repr(e)
with a.external.open('x')as f:f.write(json.dumps(r,indent=2,sort_keys=True)+'\n')
print(r['terminal']);sys.exit(0 if r['terminal'].startswith('PASS')else 2)
