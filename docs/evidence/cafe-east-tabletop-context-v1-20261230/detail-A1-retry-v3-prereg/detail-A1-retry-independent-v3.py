"""Independent exact V2 verifier reused with V3 A1 path only and prior HOLD pin."""
import hashlib,json
from pathlib import Path as P
D=P('/tmp/cafe-tabletop-context-v1');hold=D/'detail-actual-separate-v2-A1/receipt.json';h=hashlib.sha256(hold.read_bytes()).hexdigest();assert h=='e81db1adb0ce68c40c661874d21a20309b1e7d5ed34cc0bd6d2ffb34135e2ca5'
v=json.loads(hold.read_bytes());assert v['terminal']=='HOLD_EAST34_DETAIL_RENDER'and not v['frames']and all(v['actualStaticGates'].values())and v['error']=="AssertionError(('RESOURCE_HOLD', 4490620, 1718210560))"
p=D/'detail-separate-independent-v2.py';raw=p.read_bytes();assert hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()=='7ece112bf9b9e7a89880658e2cb6c9fbc28f3fdd'
s=raw.decode();prior=s
changes=[
("folder=D/('detail-actual-separate-v2-'+arm);r=J(folder/'receipt.json')","folder=D/(('detail-actual-separate-v3-retry-' if arm=='A1' else 'detail-actual-separate-v2-')+arm);r=J(folder/'receipt.json')"),
("'visualReviewPending':True}","'visualReviewPending':True,'priorV2A1MemoryHoldReceiptSHA':'e81db1adb0ce68c40c661874d21a20309b1e7d5ed34cc0bd6d2ffb34135e2ca5','A1RetryOnly':True}"),
("p=D/'detail-actual-separate-v2-independent.json'","p=D/'detail-actual-separate-v3-independent.json'")]
for a,b in changes:assert s.count(a)==1;s=s.replace(a,b)
rev=s
for a,b in reversed(changes):assert rev.count(b)==1;rev=rev.replace(b,a)
assert rev==prior
exec(compile(s,str(p),'exec'))
