from pathlib import Path as P
import json,hashlib,tarfile,io,struct,zlib
from PIL import Image
import numpy as np
D=P('/tmp/cafe-tabletop-context-v1/connected-archive-readback');H=lambda b:hashlib.sha256(b).hexdigest()
result={'terminal':'PASS_CONNECTED_CAFE_ARCHIVE_READBACK','connectedCommit':'cb6c8682159180628affb7e5b7c935c134ee38af','scope':'Remote connected Git commit raw archive bytes independently fetched, reassembled, and actual member verification. No rerender, no native/physical/quality approval.','archives':{}}
raw={}
for name in ('V5','V2'):
 m=json.loads((D/(name+'-manifest.json')).read_bytes());t=D/(name+'.tar.gz');assert H(t.read_bytes())==m['archiveSHA'] and t.stat().st_size==m['archiveBytes']
 members={}
 with tarfile.open(t)as z:
  assert all(x.isfile()for x in z.getmembers())
  for x in z.getmembers():
   b=z.extractfile(x).read();members[x.name]={'sha256':H(b),'bytes':len(b)};raw[x.name]=b
 assert members==m['members'],name
 rows=[]
 for p in m['parts']:
  n=p['path'].split('/')[-1];b=(D/(name+'-'+n)).read_bytes();assert len(b)==p['bytes']and H(b)==p['sha256']and hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()==p['sha'];rows.append({'part':n,'gitBlob':p['sha'],'bytes':len(b),'sha256':H(b)})
 mb=(D/(name+'-manifest.json')).read_bytes();result['archives'][name]={'manifestGit':hashlib.sha1(b'blob '+str(len(mb)).encode()+b'\0'+mb).hexdigest(),'archiveSHA':m['archiveSHA'],'archiveBytes':m['archiveBytes'],'parts':rows,'allMembersExact':True,'memberCount':len(members),'members':members}
v5=json.loads(raw['detail-actual-separate-v5-independent.json']);assert v5['terminal']=='PASS_EAST34_DETAIL_SEPARATE_PROCESS_LOCAL_PIXEL_ONLY'and all(v5['localGates'].values());r={}
for arm,p in [('A0','detail-actual-separate-v2-A0/'),('B','detail-actual-separate-v2-B/'),('A1','detail-actual-separate-v5-final-A1/')]:
 b=raw[p+arm+'.png'];a=np.asarray(Image.open(io.BytesIO(b)).convert('RGB'));rr=json.loads(raw[p+'receipt.json']);f=rr['frames'][0];assert a.shape==(360,640,3)and f['decodedRgbSha256']==H(a.tobytes())and f['pngSha256']==H(b)
 m=np.load(io.BytesIO(raw[p+'masks.npz']),allow_pickle=False);r[arm]=(b,a,m,rr);assert H(raw[p+'masks.npz'])==rr['maskSHA'];assert rr['privatePrecisionA1Exact'] and all(rr['actualStaticGates'].values())
assert np.array_equal(r['A0'][1],r['A1'][1]);assert all(np.array_equal(r['A0'][2][k],r[a][2][k])for a in ('B','A1')for k in r['A0'][2].files)
def chunks(b):
 i=8;out=[]
 assert b[:8]==b'\x89PNG\r\n\x1a\n'
 while i<len(b):
  n,t=struct.unpack_from('>I4s',b,i);d=b[i+8:i+8+n];crc=struct.unpack_from('>I',b,i+8+n)[0];assert len(d)==n and zlib.crc32(t+d)&0xffffffff==crc;out.append((t,d,crc));i+=12+n
 assert i==len(b) and out[-1][0]==b'IEND';return out
x,y=chunks(r['A0'][0]),chunks(r['A1'][0]);assert [q[0]for q in x]==[q[0]for q in y]
d=[]
for a,b in zip(x,y):
 if a==b:continue
 assert a[0]==b[0]==b'tEXt';n=a[1].split(b'\0',1)[0].decode();assert n==b[1].split(b'\0',1)[0].decode() and n in {'Date','RenderTime','cycles.ViewLayer.total_time','cycles.ViewLayer.render_time','cycles.ViewLayer.synchronization_time'};d.append(n)
m=r['A0'][2];delta=np.max(abs(r['A0'][1].astype(np.int16)-r['B'][1].astype(np.int16)),axis=2);p=m['new']>=0
local={'targetMedianDN':float(np.median(delta[p])),'target20DNFraction':float((delta[p]>=20).mean()),'protected20DNFraction':float((delta[m['protected']]>=20).mean()),'floor20DNFraction':float((delta[m['floor']]>=20).mean()),'retainedTable20DNFraction':float((delta[m['host']&~p]>=20).mean()),'byPropMedianDN':{k:float(np.median(delta[m['new']==i]))for i,k in enumerate(m['propNames'])}}
assert local==v5['localValues']
result.update(actualPNGReadback={k:{'sha256':H(b),'decodedSHA256':H(a.tobytes()),'width':640,'height':360}for k,(b,a,m,rr)in r.items()},oldV2A1ResourceHOLDExact=json.loads(raw['detail-actual-separate-v2-A1/receipt.json'])['error']=="AssertionError(('RESOURCE_HOLD', 4490620, 1718210560))",A0A1DecodedExact=True,A0A1IDATNonvolatileExact=True,predeclaredVolatileMetadataDifferences=d,localOwnerPixels=int(p.sum()),localValues=local,localGates=v5['localGates'],FinalIndependentSHA=H(raw['detail-actual-separate-v5-independent.json']),wholeVisualQualityHOLD=True)
p=D/'connected-archive-verification.json';assert not p.exists();p.write_text(json.dumps(result,indent=2)+'\n');print(result['terminal'],{k:v['memberCount']for k,v in result['archives'].items()},result['localOwnerPixels'],result['localValues'])
