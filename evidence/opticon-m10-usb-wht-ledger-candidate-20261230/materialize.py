"""Isolated minimal reference transport with exact existing archive source. No model generation."""
import hashlib,tarfile,io,zipfile,json
from pathlib import Path
D=Path(__file__).parent
A=Path('/tmp/opticon-m10-source/actual-exact.tar.xz')
ASSET='opticon-m10-usb-wht-upright-off-reference-UNADOPTED'
sha=lambda b:hashlib.sha256(b).hexdigest()
ARCHIVE=(408804,'c0e2fd3fd57d201bf2b4b04afaa28897940110a67484845d578efea86c6b3379')
PINS={'raw.json':None,'near.glb':(25992,'5b704202e331d1b434f3ab007e5d42752e513d428b141b63adb3be5c13de973a'),'mid.glb':(21960,'9a6882f6632b3d9fb088c33e6e2f18897e02369922dc871ee4ab56308d9fc89d'),'far.glb':(19944,'8cb2fb6764cb22f4e13e24dbd139df9d3f09d044a0000b6e1c5017970eefca56')}
def build(archive):
 assert (len(archive),sha(archive))==ARCHIVE
 with tarfile.open(fileobj=io.BytesIO(archive),mode='r:xz')as t:
  data={'raw.json':t.extractfile('actual-run/raw-receipt.json').read()}
  for lod in ('near','mid','far'):data[lod+'.glb']=t.extractfile('actual-NEW/'+ASSET+'-'+lod+'.glb').read()
 assert len(data['raw.json'])==15788 and b'/tmp/'not in data['raw.json'] and b'/workspace/'not in data['raw.json']
 raw=json.loads(data['raw.json']);assert raw['status']=='PASS_ALL_3_LOD_RAW_NOMINAL_REFERENCE_ONLY'
 for lod,q in zip(('near','mid','far'),raw['rows']):
  k=lod+'.glb';v=data[k];assert (len(v),sha(v))==PINS[k]==(q['bytes'],q['sha256'])and q['lod']==lod
  assert q['sourceTriangleWindingExactAt0p001Mm']and q['noExternalResources'] and q['nativeAdmission'] is False and len(q['rays'])==18 and q['draws']==5
 out=io.BytesIO()
 with zipfile.ZipFile(out,'w',compression=zipfile.ZIP_STORED)as z:
  for n,b in data.items():
   info=zipfile.ZipInfo(n,(2026,12,30,0,0,0));info.external_attr=0o100644<<16;z.writestr(info,b)
 b=out.getvalue()
 with zipfile.ZipFile(io.BytesIO(b))as z:
  assert z.testzip()is None and z.namelist()==list(data)and all(z.read(n)==v for n,v in data.items())
 return b,data
if __name__=='__main__':
 b,data=build(A.read_bytes());out=D/'opticon-m10-usb-wht-reference.zip';assert not out.exists();out.write_bytes(b);assert build(A.read_bytes())[0]==out.read_bytes()
 print(json.dumps({'status':'PASS_EXACT_PRIVATE_TRANSPORT_MATERIALIZED_ONLY','bytes':len(b),'sha256':sha(b),'members':{n:{'bytes':len(v),'sha256':sha(v)}for n,v in data.items()},'sourceArchive':{'bytes':ARCHIVE[0],'sha256':ARCHIVE[1],'actualManifestGit':'bba282b397b3d0fb6ddd4db93f9a7714dea665b3'},'normalRegistryMutation':False,'nativePlacement':False,'priceAdmission':False,'vendorFilesIncluded':False},indent=2))
