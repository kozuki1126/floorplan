"""Reuse existing MBK-4M V2 actual raw only, no new 3D generation."""
import hashlib,io,zipfile,json,base64
from pathlib import Path
D=Path(__file__).parent;R=Path('/tmp/mbk4m-ref')
A=R/'MBK4M-04184-v1-HOLD-v2-reference-exact.zip'
ASSET='maruzen-mbk-4m-04184-empty-stand-reference-UNADOPTED'
sha=lambda b:hashlib.sha256(b).hexdigest()
def git(b):return hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()
ARCH=(693046,'a65fc37c472188cd819581101079b3ce3abb9026f3f1b37719e2d12235969203')
PINS={'near.glb':(89212,'0cfdb205b35909e1b358dc2742d899ecae876f5f9d580330b152c2569267b3f1'),'mid.glb':(58104,'e31d43af9f9c6fa7cd044b3f788dc0821a965c378c94e6639ea90797a1d98274'),'far.glb':(47736,'54d88e20f40b02a1010257decd1fa657cec990f5ecddc4b1e71e95e95dd5e736')}
def build(archive):
 assert (len(archive),sha(archive))==ARCH
 proof=json.loads((D/'existing-raw-branch-proof.json').read_text());assert proof['status']=='PASS_PINNED_BRANCH_EXISTING_MBK4M_RAW_AND_PAIR_EVIDENCE_EXACT'
 parts=sorted(R.glob(A.name+'.b64.part-*'));assert len(parts)==10
 pmap={q['path'].split('/')[-1]:q['oid']for q in proof['entries']};assert all(git(p.read_bytes())==pmap[p.name]for p in parts)
 assert base64.b64decode(''.join(p.read_text()for p in parts),validate=True)==archive
 with zipfile.ZipFile(io.BytesIO(archive))as z:
  assert z.testzip()is None
  data={'raw.json':z.read('raw-v2-receipt.json')}
  for lod in ('near','mid','far'):data[lod+'.glb']=z.read('v2/'+ASSET+'-'+lod+'.glb')
 assert sha(data['raw.json'])=='1178929cfa1ed05e01050faf61b8aed8f9f80672b36f161a4d6dd4010458e735' and b'/tmp/'not in data['raw.json']and b'/workspace/'not in data['raw.json']
 raw=json.loads(data['raw.json']);assert raw['terminal']=='PASS_MBK4M_04184_RAW_REFERENCE_ONLY_NOT_ADOPTED'
 for lod,q in zip(('near','mid','far'),raw['rows']):
  k=lod+'.glb';v=data[k];assert (len(v),sha(v))==PINS[k]==(q['bytes'],q['sha256'])and q['lod']==lod
  assert all(q['checks'].values())and len(q['checks'])==13 and q['draws']==5
 out=io.BytesIO()
 with zipfile.ZipFile(out,'w',compression=zipfile.ZIP_STORED)as z:
  for n,b in data.items():
   i=zipfile.ZipInfo(n,(2026,12,30,0,0,0));i.external_attr=0o100644<<16;z.writestr(i,b)
 b=out.getvalue()
 with zipfile.ZipFile(io.BytesIO(b))as z:
  assert z.testzip()is None and z.namelist()==list(data)and all(z.read(n)==v for n,v in data.items())
 return b,data
if __name__=='__main__':
 b,data=build(A.read_bytes());p=D/'maruzen-mbk-4m-04184-reference.zip';assert not p.exists();p.write_bytes(b);assert build(A.read_bytes())[0]==p.read_bytes()
 print(json.dumps({'status':'PASS_EXACT_EXISTING_MBK4M_PRIVATE_TRANSPORT_ONLY','bytes':len(b),'sha256':sha(b),'gitBlob':git(b),'members':{n:{'bytes':len(v),'sha256':sha(v)}for n,v in data.items()},'sourceArchive':{'bytes':ARCH[0],'sha256':ARCH[1],'existingManifestPath':'evidence/maruzen-mbk-4m-04184-reference-20261229/manifest.json','manifestGit':'750014db2542cf81ffeb6cd96a0f9026a20f0bbd','branchExact10Chunks':True},'normalRegistryMutation':False,'nativePlacement':False,'priceAdmission':False,'vendorFilesIncluded':False,'newModelGeneration':False},indent=2))
