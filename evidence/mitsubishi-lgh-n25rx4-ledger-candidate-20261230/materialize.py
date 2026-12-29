"""Exact existing LGH nominal layout model transport, no new generation."""
import hashlib,tarfile,io,zipfile,json,base64
from pathlib import Path
D=Path(__file__).parent;R=Path('/tmp/mitsubishi-lgh-n25rx4-source')
A=R/'actual-exact.tar.xz';ASSET='mitsubishi-lgh-n25rx4-closed-layout-reference-UNADOPTED'
sha=lambda b:hashlib.sha256(b).hexdigest()
git=lambda b:hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()
ARCH=(380964,'11067fa36501133fdb75a2e997d1191389e91db90a32d16669368de2716880f0')
PINS={'near.glb':(43936,'cbee829a4ccb185685b9ffbeabd82ca56f2e1cdbc925aa05854268ab239e0982'),'mid.glb':(33180,'2af9aad1d0d2cc6400af636ba1652baa33487235c750fbe357fdad31903e3c9d'),'far.glb':(22428,'c2eb80ae6e858a87ff3c9c1fc321aa5f77afc16d988833f8c93f8b543537e132')}
def build(archive):
 assert (len(archive),sha(archive))==ARCH
 proof=json.loads((D/'existing-archive-head-proof.json').read_text());assert proof['status']=='PASS_PINNED_BRANCH_LGH_ORIGINAL_ARCHIVE_EXACT'
 parts=sorted((R/'actual-git-chunks').glob('actual.*.b64'));assert len(parts)==6
 pmap={q['path'].split('/')[-1]:q['oid']for q in proof['rows']};assert all(git(p.read_bytes())==pmap[p.name]for p in parts)
 assert base64.b64decode(''.join(p.read_text()for p in parts),validate=True)==archive
 with tarfile.open(fileobj=io.BytesIO(archive),mode='r:xz')as t:
  receipt=json.loads((R/'actual-archive-receipt.json').read_text());assert len(receipt['members'])==20
  assert t.getnames()==[q['path']for q in receipt['members']]
  for q in receipt['members']:
   b=t.extractfile(q['path']).read();assert len(b)==q['bytes']and sha(b)==q['sha256']
  data={'raw.json':t.extractfile('actual-run/raw-receipt.json').read()}
  for lod in ('near','mid','far'):data[lod+'.glb']=t.extractfile('actual-NEW/'+ASSET+'-'+lod+'.glb').read()
 assert len(data['raw.json'])==19781 and b'/tmp/'not in data['raw.json']and b'/workspace/'not in data['raw.json']
 raw=json.loads(data['raw.json']);assert raw['status']=='PASS_ALL_3_LOD_RAW_NOMINAL_REFERENCE_ONLY'
 for lod,q in zip(('near','mid','far'),raw['rows']):
  k=lod+'.glb';v=data[k];assert (len(v),sha(v))==PINS[k]==(q['bytes'],q['sha256'])and q['lod']==lod
  assert q['sourceTriangleWindingExactAt0p001Mm']and q['noExternalResources']and q['nativeAdmission']is False and q['visualAdmission']is False and len(q['rays'])==23 and q['draws']==5
 out=io.BytesIO()
 with zipfile.ZipFile(out,'w',compression=zipfile.ZIP_STORED)as z:
  for n,b in data.items():
   info=zipfile.ZipInfo(n,(2026,12,30,0,0,0));info.external_attr=0o100644<<16;z.writestr(info,b)
 b=out.getvalue()
 with zipfile.ZipFile(io.BytesIO(b))as z:
  assert z.testzip()is None and z.namelist()==list(data)and all(z.read(n)==v for n,v in data.items())
 return b,data
if __name__=='__main__':
 b,data=build(A.read_bytes());p=D/'mitsubishi-lgh-n25rx4-reference.zip';assert not p.exists();p.write_bytes(b);assert build(A.read_bytes())[0]==p.read_bytes()
 print(json.dumps({'status':'PASS_EXACT_EXISTING_LGH_PRIVATE_TRANSPORT_ONLY','bytes':len(b),'sha256':sha(b),'gitBlob':git(b),'members':{n:{'bytes':len(v),'sha256':sha(v)}for n,v in data.items()},'sourceArchive':{'bytes':ARCH[0],'sha256':ARCH[1],'manifestGit':'ea4e1f600ad495de436aab4deae13dbf209665ce','branchExact6Chunks':True,'all20MembersExact':True},'normalRegistryMutation':False,'nativePlacement':False,'priceAdmission':False,'vendorFilesIncluded':False,'newModelGeneration':False},indent=2))
