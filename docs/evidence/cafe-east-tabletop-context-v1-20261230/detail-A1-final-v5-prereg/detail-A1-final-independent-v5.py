"""Exact V4 independent verifier with V5 A1 and newly named final receipt only."""
import hashlib,json
from pathlib import Path as P
D=P('/tmp/cafe-tabletop-context-v1');old=D/'detail-actual-separate-v4-scratch-A1/receipt.json';assert hashlib.sha256(old.read_bytes()).hexdigest()=='754b4d52ef11462369fb2711a9124bde97847c0dcbddc5258b67e1e881466813';v=json.loads(old.read_bytes());assert v['terminal']=='HOLD_EAST34_DETAIL_RENDER'and not v['frames']and all(v['actualStaticGates'].values())and v['error']=="AssertionError(('RESOURCE_HOLD', 4497220, 1681797120))"
p=D/'detail-A1-scratch-independent-v4.py';raw=p.read_bytes();assert hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()=='6af2197964dbf304d2a85e0ec147b4aad58af7f6';s=raw.decode();prior=s
changes=[
("detail-actual-separate-v4-scratch-","detail-actual-separate-v5-final-",3),
("detail-actual-separate-v4-independent.json","detail-actual-separate-v5-independent.json",1),
("'A1OnlyScratchRelease':True}","'A1OnlyScratchRelease':True,'priorV4ResourceHoldReceiptSHA':'754b4d52ef11462369fb2711a9124bde97847c0dcbddc5258b67e1e881466813','finalFreshA1Only':True}",1)]
for a,b,n in changes:assert s.count(a)==n,(a,s.count(a));s=s.replace(a,b)
rev=s
for a,b,n in reversed(changes):assert rev.count(b)==n;rev=rev.replace(b,a)
assert rev==prior
exec(compile(s,str(p),'exec'))
