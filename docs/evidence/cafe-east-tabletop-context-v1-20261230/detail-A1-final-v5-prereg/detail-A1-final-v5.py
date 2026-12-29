"""Final fresh A1 retry after root's verified duplicate-stage relocation. Exact V4 scratch release, path only."""
import hashlib,sys,json
from pathlib import Path as P
D=P('/tmp/cafe-tabletop-context-v1');assert sys.argv[sys.argv.index('--')+1:]==['A1']
old=D/'detail-actual-separate-v4-scratch-A1/receipt.json';assert hashlib.sha256(old.read_bytes()).hexdigest()=='754b4d52ef11462369fb2711a9124bde97847c0dcbddc5258b67e1e881466813'
v=json.loads(old.read_bytes());assert v['terminal']=='HOLD_EAST34_DETAIL_RENDER'and not v['frames']and all(v['actualStaticGates'].values())and v['privatePrecisionA1Exact']and v['error']=="AssertionError(('RESOURCE_HOLD', 4497220, 1681797120))" and v['scratchRelease']['sourceRigCameraGuardExact']
p=D/'detail-A1-scratch-release-v4.py';raw=p.read_bytes();assert hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()=='4529b916dffb880d2ef2bf542574c3da0e3ac578'
s=raw.decode();before="detail-actual-separate-v4-scratch-";after="detail-actual-separate-v5-final-";assert s.count(before)==1;new=s.replace(before,after);assert new.replace(after,before)==s
exec(compile(new,str(p),'exec'))
