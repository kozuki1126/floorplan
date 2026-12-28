#!/usr/bin/env python3
"""Exact private source-only stage. No tests, browser, or build."""
import pathlib, hashlib, shutil, json
W=pathlib.Path('/workspace/scratch/ccdb7c42ce26')
ROOT=W/'floorplan-recovered-repo'
BASE=W/'sar350-preview-pair-runtime-1244'
REF=W/'view-saved-glb-group-candidate-1244'
OUT=W/'view-saved-glb-group-sar-ui-candidate-1246'
PIN='b701a32b68e8829090d2ee0cf613f89c01bb05d6bc2f0fee18a4a4546dde22a2'
CANDIDATE='ab84a7273a5b8ab6354532a3bf6ef8faebf175bb61a0af5241925e3f7a07bc01'
PATHS={
'src/components/ViewPanel.tsx': ((49668,'ed63b1a43484769b0139b5a091762c39e80c3e982098b7bb1c52c4402aee132b'),(51341,'f284ea00dc1ffd30c4a0607c4f32448cefeaf716ee01771c5f8eed839e4ac32e')),
'src/components/ViewPanelSavedGlbGroup.css': (None,(666,'a1cd234d3a5ec6ce8cf2c2d98837ef7477272649ec337b08895e2f8312038c2c')),
'src/components/ViewPanelSavedGlbGroup.test.ts': (None,(6321,'1a60e6468ee6da182dc961abcbe2d88747518b6871b8a72887ef7e2196d1992e')),
}
PAIR={'scripts/offline-cg/contract.mjs':'39fb31005206220e9ecaa91ce09f870694066c2c7111ca464fd6b9fb0e837b57','scripts/offline-cg/README.md':'ac2e1ff7aecae28b8ae99a4950b347c6200046d7970809345e0c7e47e73af6e7','package-lock.json':'2fa1935afbdf4d32802e55b05903a842f7284c5221ff5027ba5d80be0291ef5d'}
def rec(p): return (p.stat().st_size,hashlib.sha256(p.read_bytes()).hexdigest())
def inventory(r): return {str(p.relative_to(r)):rec(p) for p in (r/'src').rglob('*') if p.is_file()}
def digest(m):return hashlib.sha256(''.join(f'{p}\0{n}\0{h}\n' for p,(n,h) in sorted(m.items())).encode()).hexdigest()
# Source tree must match tested paired stage regardless of local Git mirror metadata.
a=inventory(BASE); assert len(a)==1244 and digest(a)==PIN and inventory(ROOT)==a
v=inventory(REF); assert len(v)==1244 and digest(v)=='46826d43b6587840add90984a9601c58c595f64ce4ceeac3f969cecb992d6fa8'
for p,(old,new) in PATHS.items(): assert a.get(p)==old and v.get(p)==new
for p,h in PAIR.items(): assert rec(BASE/p)[1]==rec(ROOT/p)[1]==h
m=dict(a); m.update({p:new for p,(_,new) in PATHS.items()}); assert len(m)==1246 and digest(m)==CANDIDATE
assert not OUT.exists(), 'fresh candidate only'
# Never copy old dist, stale native output, or a shared node_modules tree.
shutil.copytree(BASE,OUT,symlinks=True,ignore=shutil.ignore_patterns('dist','floorplan-a3-audit.svg'))
for p,(_,new) in PATHS.items():
 dest=OUT/p
 assert not dest.is_symlink() and not dest.parent.is_symlink()
 shutil.copy2(REF/p,dest)
 assert rec(dest)==new
b=inventory(OUT); assert b==m
for p,h in PAIR.items(): assert rec(OUT/p)[1]==h
for p in ('assets','artifacts','docs','evidence','node_modules','public'):
 assert (OUT/p).is_symlink() and (OUT/p).readlink()==(BASE/p).readlink()
assert not (OUT/'dist').exists() and inventory(BASE)==inventory(ROOT)==a
print(json.dumps({'terminal':'SOURCE_ONLY_VIEW1246_PRIVATE_STAGE_EXACT','stage':str(OUT),'base':[1244,PIN],'candidate':[1246,CANDIDATE],'sourceDelta':PATHS,'preservedPair':PAIR,'testsRun':False,'runtimeBuilt':False,'browserRun':False},ensure_ascii=False,indent=2))
