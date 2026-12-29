"""Exact V2 one-arm runner reused, only new A1 directory. Prior V2 memory HOLD immutable."""
import hashlib,sys,json
from pathlib import Path as P
D=P('/tmp/cafe-tabletop-context-v1');assert sys.argv[sys.argv.index('--')+1:]==['A1']
r=D/'detail-actual-separate-v2-A1/receipt.json';h=hashlib.sha256(r.read_bytes()).hexdigest();assert h=='e81db1adb0ce68c40c661874d21a20309b1e7d5ed34cc0bd6d2ffb34135e2ca5'
v=json.loads(r.read_bytes());assert v['terminal']=='HOLD_EAST34_DETAIL_RENDER'and not v['frames']and all(v['actualStaticGates'].values())and v['privatePrecisionA1Exact']and v['error']=="AssertionError(('RESOURCE_HOLD', 4490620, 1718210560))"
p=D/'detail-separate-arm-v2.py';raw=p.read_bytes();assert hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()=='3da12829d6d874800fad7e9fdd88cec8793a0d05'
s=raw.decode();before="out=D/('detail-actual-separate-v2-'+requested_arm)";after="out=D/('detail-actual-separate-v3-retry-'+requested_arm)"
assert s.count(before)==1;new=s.replace(before,after);assert new.replace(after,before)==s
exec(compile(new,str(p),'exec'))
