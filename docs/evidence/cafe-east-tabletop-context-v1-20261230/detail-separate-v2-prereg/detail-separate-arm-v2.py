"""Use immutable actual V1 source; single arm per fresh Blender process, no threshold changes."""
from pathlib import Path as P
import hashlib
D=P('/tmp/cafe-tabletop-context-v1');p=D/'detail-actual-v1.py';raw=p.read_bytes()
assert hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()=='f8cf5a64996d845458ee0176d88a4a2fad0a8677'
s=raw.decode();prior=s
patches=[
("""args=sys.argv[sys.argv.index('--')+1:];assert len(args)==1 and args[0]in('static','render')
mode=args[0];out=D/('detail-actual-'+mode);assert not out.exists();out.mkdir()""",
"""args=sys.argv[sys.argv.index('--')+1:];assert len(args)==1 and args[0]in('A0','B','A1')
requested_arm=args[0];mode='render';out=D/('detail-actual-separate-v2-'+requested_arm);assert not out.exists();out.mkdir()"""),
("restore=None;original_fp=None","report['separateProcessArm']=requested_arm;report['priorResourceHoldPreserved']=True\nrestore=None;original_fp=None"),
("for arm,on in [('A0',False),('B',True),('A1',False)]:","for arm,on in [(requested_arm,requested_arm=='B')]:"),
("""assert report['frames'][0]['decodedRgbSha256']==report['frames'][2]['decodedRgbSha256']
  report['terminal']='CAPTURED_EAST34_DETAIL_TRIAD_PENDING_INDEPENDENT'""",
"""assert len(report['frames'])==1 and report['frames'][0]['arm']==requested_arm
  report['terminal']='CAPTURED_EAST34_DETAIL_SEPARATE_ARM_PENDING_INDEPENDENT'"""),
]
for before,after in patches:
 assert s.count(before)==1;s=s.replace(before,after)
rev=s
for before,after in reversed(patches):
 assert rev.count(after)==1;rev=rev.replace(after,before)
assert rev==prior
exec(compile(s,str(p),'exec'))
