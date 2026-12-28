"""After four independent root builds ONLY; strict byte comparison, no build/browser/source writes."""
from pathlib import Path as P
import sys,json,hashlib
A=P('/tmp/opening-pair-private-ui-1314-v3-private');B=P('/tmp/floorpoint-dirty-1314-private')
OLD=[1314,'7fbb0ac2030a53a36052f594c5d1fcc62d0485fe9f94f49fdd611e9d93632795'];NEW=[1314,'1f33cf367d409f0be273e1fcf2c5d46b073581bdb5862663ca7d6485b668f083']
H=lambda b:hashlib.sha256(b).hexdigest();sha=lambda p:hashlib.file_digest(p.open('rb'),'sha256').hexdigest()
def inventory(r):
 return {f.relative_to(r).as_posix():[f.stat().st_size,sha(f)]for f in r.rglob('*')if f.is_file()}
def source(r):
 assert all(not f.is_symlink()for f in(r/'src').rglob('*'));d=inventory(r/'src')
 return [len(d),H(''.join(f'src/{k}\0{n}\0{h}\n'for k,(n,h)in sorted(d.items())).encode())]
assert source(A)==OLD and source(B)==NEW
assert (A/'vite.config.ts').read_bytes()==(B/'vite.config.ts').read_bytes()and sha(A/'vite.config.ts')=='57f67251a0bba70e11c72aeb8eef7a4d31059155478185754b6b1614f87f1354'
# Exact original byte comparison (not normalized hash-only).
def cmp(a,b):
 if a.stat().st_size!=b.stat().st_size:return False
 with a.open('rb')as x,b.open('rb')as y:
  while p:=x.read(1048576):
   if p!=y.read(1048576):return False
  return not y.read(1)
adopted=P('/tmp/opening-pair-private-ui-1314-v3-dist-off')
OFF=P('/tmp/floorpoint-dirty-1314-dist-off');A0=P('/tmp/floorpoint-dirty-1314-dist-floor-a0');BB=P('/tmp/floorpoint-dirty-1314-dist-floor-b');A1=P('/tmp/floorpoint-dirty-1314-dist-floor-a1')
proof=json.loads(P('/tmp/opening-pair-private-ui-1314-v3-build-off.json').read_bytes())
assert proof['terminal']=='BUILD-OFF_PASS_ONLY' and proof['source']==OLD and proof['all8ByteExact']
d={n:inventory(p)for n,p in [('adopted',adopted),('off',OFF),('a0',A0),('b',BB),('a1',A1)]}
assert d['adopted']==proof['artifacts'] and all(len(v)==8 and set(v)==set(d['adopted'])for v in d.values())
assert d['off']==d['adopted'] and all(cmp(adopted/k,OFF/k)for k in d['adopted'])
assert d['a0']==d['a1'] and all(cmp(A0/k,A1/k)for k in d['a0'])
assert d['a0']['index.html']!=d['b']['index.html'] and all(d['a0'][k]==d['b'][k]and cmp(A0/k,BB/k)for k in d['a0']if k!='index.html')
FLOOR=['図面で配置（試行）','data-floor-point-ghost','data-floor-point-rotation','配置候補を90度回転、現在','90°回転'];DIRTY='座標未確認 · 座標確認を押す'
OTHER=['opening-pair-private-download','walkthrough-input-package-v4','CG資料・読み込み不可']
NORMAL=['GLB 3Dモデル','ZIP一括']
def markers(r):
 # Bounded single index read at a time, no multiple whole-buffer comparison.
 b=(r/'index.html').read_bytes();return {k:b.count(k.encode())for k in [*FLOOR,DIRTY,*OTHER,*NORMAL]}
ms={n:markers(p)for n,p in [('off',OFF),('a0',A0),('b',BB),('a1',A1)]}
assert all(ms['off'][k]==0 for k in [*FLOOR,DIRTY,*OTHER])
assert all(ms['a0'][k]>0 and ms['b'][k]>0 for k in FLOOR)
assert ms['a0'][DIRTY]==0 and ms['b'][DIRTY]==1
assert all(ms[n][k]==0 for n in ['a0','b','a1']for k in OTHER)
assert all(ms[n][k]>0 for n in ms for k in NORMAL)
print(json.dumps({'terminal':'DIRTY_FLOORPOINT_1314_OFF_A0_B_A1_STATIC_BUILD_PASS_ONLY','baseSource':OLD,'candidateSource':NEW,'artifacts':d,'markers':ms,'off8ByteExact':True,'floorA0A1All8Exact':True,'floorBNonIndex7Exact':True,'newDirtyMarkerPrivateOnly':True,'browserActual':False,'publicActivation':False,'nativeRaw4Admission':False},ensure_ascii=False,indent=2))
