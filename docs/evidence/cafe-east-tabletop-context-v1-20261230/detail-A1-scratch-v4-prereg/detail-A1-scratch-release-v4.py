"""A1 only: exact V2 runner with fresh path and explicit verification scratch release. No scene change."""
import hashlib,sys,json
from pathlib import Path as P
D=P('/tmp/cafe-tabletop-context-v1');assert sys.argv[sys.argv.index('--')+1:]==['A1']
for ver,h,expected,loc in [('V2','e81db1adb0ce68c40c661874d21a20309b1e7d5ed34cc0bd6d2ffb34135e2ca5','4490620, 1718210560','detail-actual-separate-v2-A1'),('V3','4be51d5cf7845593e3640ba785801be044b5b40ec0e95eb50c137da44adf60c1','4461832, 1704185856','detail-actual-separate-v3-retry-A1')]:
 p=D/loc/'receipt.json';assert hashlib.sha256(p.read_bytes()).hexdigest()==h;v=json.loads(p.read_bytes());assert v['terminal']=='HOLD_EAST34_DETAIL_RENDER'and all(v['actualStaticGates'].values())and v['privatePrecisionA1Exact']and not v['frames']and v['error']==f"AssertionError(('RESOURCE_HOLD', {expected}))"
p=D/'detail-separate-arm-v2.py';raw=p.read_bytes();assert hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()=='3da12829d6d874800fad7e9fdd88cec8793a0d05'
s=raw.decode();original=s
a="out=D/('detail-actual-separate-v2-'+requested_arm)";b="out=D/('detail-actual-separate-v4-scratch-'+requested_arm)";assert s.count(a)==1;s=s.replace(a,b)
tail="exec(compile(s,str(p),'exec'))";assert s.count(tail)==1
newtail='''# Underlying transformed V1: release only geometry verification scratch,
# after exact actual static proof/mask matching and before original mem gate.
before="""for arm,on in [(requested_arm,requested_arm=='B')]:
   mem()"""
after="""import gc
  def mem_observe():
   avail=int(next(x.split()[1]for x in P('/proc/meminfo').read_text().splitlines()if x.startswith('MemAvailable:')))
   rss=int(next(x.split()[1]for x in P('/proc/self/status').read_text().splitlines()if x.startswith('VmRSS:')))
   return {'memAvailableKiB':avail,'processRSSKiB':rss}
  release_before=mem_observe()
  # No bpy object/mesh/material/light/image/world/camera mutation/removal,
  # no caches of renderer or scene state touched. BVHs/triangle arrays and
  # independently verified read-only import/mask scratch references only.
  released=['sb','so','st','pb','po','pt','volume','overlaps','lo','hi','vv','dep','xy','native','new','pix','host','protected','floor','intercept','prior','z','m','j','buf','mapping','refs','lines','proof0']
  prior.close();z.close();m.close()
  del sb,so,st,pb,po,pt,volume,overlaps,lo,hi,vv,dep,xy,native,new,pix,host,protected,floor,intercept,prior,z,m,j,buf,mapping,refs,lines,proof0
  ncollected=gc.collect()
  guard(False)
  release_after=mem_observe()
  report['scratchRelease']={'scope':'Verification-only Python arrays/BVH/cache references; no scene datablock mutation, no threshold change','released':released,'before':release_before,'after':release_after,'gcCollected':ncollected,'sourceRigCameraGuardExact':True,'staticMaskSHA':H(out/'masks.npz'),'staticReceiptSHA':H(D/'detail-actual-static/receipt.json')}
  put(out/'receipt.json',report)
  for arm,on in [(requested_arm,requested_arm=='B')]:
   mem()"""
assert s.count(before)==1
changed=s.replace(before,after);assert changed.replace(after,before)==s
exec(compile(changed,str(p),'exec'))'''
new=s.replace(tail,newtail);assert new.replace(newtail,tail).replace(b,a)==original
exec(compile(new,str(p),'exec'))
