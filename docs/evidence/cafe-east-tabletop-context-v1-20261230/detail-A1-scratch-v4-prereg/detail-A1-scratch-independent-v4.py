"""Exact unchanged V2 independent controls, only V4 A1 path plus scratch release evidence."""
import hashlib,json
from pathlib import Path as P
D=P('/tmp/cafe-tabletop-context-v1');H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
for loc,h,expected in [('detail-actual-separate-v2-A1','e81db1adb0ce68c40c661874d21a20309b1e7d5ed34cc0bd6d2ffb34135e2ca5','4490620, 1718210560'),('detail-actual-separate-v3-retry-A1','4be51d5cf7845593e3640ba785801be044b5b40ec0e95eb50c137da44adf60c1','4461832, 1704185856')]:
 p=D/loc/'receipt.json';assert H(p)==h;v=json.loads(p.read_bytes());assert v['terminal']=='HOLD_EAST34_DETAIL_RENDER'and not v['frames']and all(v['actualStaticGates'].values())and v['error']==f"AssertionError(('RESOURCE_HOLD', {expected}))"
r=json.loads((D/'detail-actual-separate-v4-scratch-A1/receipt.json').read_bytes());a=r['scratchRelease'];assert a['sourceRigCameraGuardExact'] and a['staticMaskSHA']==r['maskSHA']==H(D/'detail-actual-static/masks.npz')and a['staticReceiptSHA']==H(D/'detail-actual-static/receipt.json') and len(a['released'])==29
assert set(a['before'])==set(a['after'])=={'memAvailableKiB','processRSSKiB'} and all(isinstance(v,int)and v>0 for x in (a['before'],a['after'])for v in x.values())
p=D/'detail-separate-independent-v2.py';raw=p.read_bytes();assert hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()=='7ece112bf9b9e7a89880658e2cb6c9fbc28f3fdd'
s=raw.decode();prior=s
changes=[
("folder=D/('detail-actual-separate-v2-'+arm);r=J(folder/'receipt.json')","folder=D/(('detail-actual-separate-v4-scratch-' if arm=='A1' else 'detail-actual-separate-v2-')+arm);r=J(folder/'receipt.json')"),
("'visualReviewPending':True}","'visualReviewPending':True,'previousV2A1ResourceHOLD':'e81db1adb0ce68c40c661874d21a20309b1e7d5ed34cc0bd6d2ffb34135e2ca5','previousV3A1ResourceHOLD':'4be51d5cf7845593e3640ba785801be044b5b40ec0e95eb50c137da44adf60c1','scratchReleaseA1':J(D/'detail-actual-separate-v4-scratch-A1/receipt.json')['scratchRelease'],'A1OnlyScratchRelease':True}"),
("p=D/'detail-actual-separate-v2-independent.json'","p=D/'detail-actual-separate-v4-independent.json'")]
for a,b in changes:assert s.count(a)==1;s=s.replace(a,b)
rev=s
for a,b in reversed(changes):assert rev.count(b)==1;rev=rev.replace(b,a)
assert rev==prior
exec(compile(s,str(p),'exec'))
