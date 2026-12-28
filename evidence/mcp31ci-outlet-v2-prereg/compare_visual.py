"""Independent rear-view exterior-band local signal. No renderer or source changes.
Usage: python -B compare_visual.py A0.png B.png A1.png raw-compare.json
"""
import sys,hashlib,json,struct,zlib,statistics
from pathlib import Path
from PIL import Image
A,B,A1,ra=map(Path,sys.argv[1:])
H=lambda x:hashlib.sha256(x.read_bytes()).hexdigest()
assert H(A)=='d05d7d89799d3d3bf630013fee97999cadf9101e7f29dc4760df2b634ce3493e'
proof=json.loads(ra.read_text());assert proof['terminal']=='PASS_RAW_MCP31CI_OUTLET_ROLE_ONLY_MATERIAL_SCOPE'
n=next(x for x in proof['records']if x['lod']=='near')
old=n['oldSHA'];new=n['newSHA'];assert old=='acbe742ac6710e0e8a79e2c147ccac205daa2ad612631bbb0117c9fec10c4aec'
rec=[json.loads(p.with_suffix('.json').read_text())for p in (A,B,A1)]
for p,r,g in zip((A,B,A1),rec,(old,new,old)):
 assert r['sourceGLBSHA256']==g and r['imageSHA256']==H(p)and r['view']=='rear'and r['camera']==[-.28,.5,.31] and r['target']==[0,0,.0625] and r['scale']==.25 and r['resolution']==[640,640] and r['samples']==64 and r['seed']==310132 and r['render']=='Cycles CPU1 AgX -.25 denoise OFF' and min(r['marginsPx'])>=75
assert rec[0]['sourceRawReceiptSHA256']==rec[2]['sourceRawReceiptSHA256']=='45c2661113a120bbaaa482458a102ec51b2e32d28cd54390da0a2017ab1668c9'
volatile={b'Date',b'RenderTime',b'cycles.ViewLayer.total_time',b'cycles.ViewLayer.render_time',b'cycles.ViewLayer.synchronization_time'}
def chunks(p):
 b=p.read_bytes();assert b[:8]==b'\x89PNG\r\n\x1a\n';q=8;keep=[];vol={}
 while q<len(b):
  l,t=struct.unpack_from('>I4s',b,q);data=b[q+8:q+8+l];crc=struct.unpack_from('>I',b,q+8+l)[0];assert zlib.crc32(t+data)&0xffffffff==crc
  q+=l+12
  if t==b'tEXt' and data.split(b'\0',1)[0]in volatile:
   k,v=data.split(b'\0',1);assert k not in vol;vol[k]=v.decode()
  else:keep.append((t,data))
 assert q==len(b) and set(vol)==volatile
 return keep,vol
x,xa=chunks(A);z,za=chunks(A1);assert x==z,'A0/A1 IDAT or nonvolatile PNG chunk drift'
ims=[Image.open(p).convert('RGBA')for p in (A,B,A1)]
assert all(i.size==(640,640)for i in ims) and ims[0].tobytes()==ims[2].tobytes(),'A0/A1 actual decoded RGBA drift'
assert ims[0].getchannel('A').tobytes()==ims[1].getchannel('A').tobytes()
def med(im,xy):
 x,y=xy;return statistics.median(round(.2126*r+.7152*g+.0722*b,3)for a in range(x-1,x+2)for c in range(y-1,y+2)for r,g,b,_ in [im.getpixel((a,c))])
# Fixed 3x3 patches from exact rear view world plane points. z102.9 target,108 and98 adjacent original shell.
P=[('rearL',(299,302),(299,290),(299,313),12),('rearC',(232,287),(232,275),(232,299),12),('rearR',(165,272),(165,260),(165,284),12),('sideNear',(424,289),(424,277),(424,300),5),('sideFar',(499,236),(499,224),(499,247),5)]
out=[]
for name,p,q,r,mingain in P:
 aa=[med(ims[0],i)for i in (p,q,r)];bb=[med(ims[1],i)for i in (p,q,r)]
 c0=(aa[1]+aa[2])/2-aa[0];cB=(bb[1]+bb[2])/2-bb[0];assert c0>0
 passed=bb[0]-aa[0]>=mingain and abs(cB)<=.5*c0 and max(abs(bb[k]-aa[k])for k in (1,2))<=3
 out.append(dict(name=name,patches=[p,q,r],a0=aa,b=bb,gain=bb[0]-aa[0],oldBandContrast=c0,newBandContrast=cB,pass_=passed))
controls=[]
for name,p in [('lower_back',(232,423)),('lower_side',(467,394)),('top',(320,173)),('base',(236,510)),('bg1',(30,30)),('bg2',(600,100))]:
 a,b=med(ims[0],p),med(ims[1],p);controls.append(dict(name=name,patch=p,a0=a,b=b,absDelta=abs(b-a),pass_=abs(b-a)<=3))
ok=all(a['pass_']for a in out+controls)
print(json.dumps(dict(terminal='PASS_LOCAL_REAR_MATERIAL_BAND_ONLY_NOT_VISUAL_ADOPTION'if ok else 'HOLD_LOCAL_REAR_BAND_OR_CONTROL',imageSHA256=[H(p)for p in (A,B,A1)],a0A1IDATAndNonvolatilePNGExact=True,a0A1DecodedRGBAExact=True,onlyAllowedVolatileTextA0A1=[k.decode()for k in sorted(volatile)],differentVolatileFields=[k.decode()for k in sorted(volatile)if xa[k]!=za[k]],alphaExact=True,roi=out,controls=controls,scope='Material-role exterior vertical layer only, no geometry or source color calibration. Original whole visual HOLD remains; thin seam artifacts/operation/fit/registration remain unverified.'),indent=2))
if not ok:sys.exit(2)
