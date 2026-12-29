"""Compare actual worker Node CPU parity outputs; not browser or memory certification."""
from pathlib import Path as P
import argparse,hashlib,json,fitz,numpy as np
H=lambda b:hashlib.sha256(b).hexdigest()
ROOT=P('/tmp')
ARMS=('a0','b','a1')
sha={'a0':'b531e4a12aeea557a385a63c714839af37e477801d087a544951c0eca0d3824c','b':'08bd8f958902991d05aa199acd2b6a159af6041df92fd82e0a895096a7d5c7b5','a1':'b531e4a12aeea557a385a63c714839af37e477801d087a544951c0eca0d3824c'}
NAMES=['source-original.json','source-private-underlay.json','private-underlay.png']+[f'{x}.{e}'for x in ('ordinary','private-underlay')for e in ('svg','dxf','pdf')]
def read(p):assert p.is_file()and not p.is_symlink();return p.read_bytes()
def main(out):
 assert not out.exists()
 roots={a:ROOT/f'a3-worker-raster-parity-v2-{a}'for a in ARMS}
 rows={}
 for a,d in roots.items():
  assert sorted(p.name for p in d.iterdir())==sorted(NAMES+['receipt.json'])
  receipt=json.loads(read(d/'receipt.json'))
  assert receipt['terminal']=='PASS_PRIVATE_NATIVE_CPU_WORKER_SUCCESS_PARITY_ARM_ONLY' and receipt['arm']==a and receipt['source']==sha[a] and receipt['sourceOriginalSHA']=='fbc1456089b1e93a2f6d0e686b2786abb4cb2ca394bd461a0540d9433307845b' and receipt['privateUnderlaySHA']=='1cee8dbc707c91d53cc048c3d5cc0de166d9a1d059e0faa2efa7c067860c33a9' and not receipt['actualBrowser'] and not receipt['nativeImageBitmapClose'] and receipt['normalProjectUnchanged']
  for k,expected in [('ordinary',0),('private-underlay',1)]:
   r=receipt['report'][k];assert r['uniqueHrefs']==r['decodeDelta']==r['closeDelta']==expected
   assert all(H(read(d/f'{k}.{e}'))==r[e+'SHA']for e in ('svg','dxf','pdf'))
   assert len(read(d/f'{k}.pdf'))==r['pdfBytes']
  rows[a]={'receiptSHA':H(read(d/'receipt.json')),'files':{f:{'bytes':len(read(d/f)),'sha256':H(read(d/f))}for f in NAMES}}
 for f in NAMES:
  a0,b,a1=(read(roots[x]/f)for x in ARMS)
  assert a0==b==a1,(f,'strict A0/B/A1 raw drift')
 assert rows['a0']['files']['source-original.json']['sha256']=='fbc1456089b1e93a2f6d0e686b2786abb4cb2ca394bd461a0540d9433307845b'
 def image(file):
  with fitz.open(file)as d:
   assert len(d)==1;page=d[0];imgs=page.get_images(full=True);assert len(imgs)==1,(file,imgs)
   pix=fitz.Pixmap(d,imgs[0][0]);assert (pix.width,pix.height,pix.n)==(3360,2376,3)
   return np.frombuffer(pix.samples,dtype=np.uint8).reshape(pix.height,pix.width,pix.n)
 a=image(roots['a0']/'ordinary.pdf');b=image(roots['a0']/'private-underlay.pdf')
 different=np.any(a!=b,axis=2);count=int(np.sum(different));assert count>0,'underlay contributes no actual PDF pixels'
 report={'terminal':'PASS_A3_PRIVATE_NATIVE_CPU_WORKER_A0_B_A1_RAW_PDF_PARITY_ONLY','rawExact9':True,'underlayActualChangedImagePixels':count,'pdfEmbeddedRgbSHA':{'ordinary':H(a.tobytes()),'privateUnderlay':H(b.tobytes())},'source':sha,'arms':rows,'actualBrowser':False,'memoryQuantity':False,'ordinaryApplicationAdmission':False,'nativeImageBitmapClose':False}
 out.write_text(json.dumps(report,indent=2)+'\n');print(out.read_text())
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--out',type=P,required=True);main(p.parse_args().out)
