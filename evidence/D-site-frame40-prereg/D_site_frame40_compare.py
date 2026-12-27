"""Exact D source comparison of initial A0/B/A1 stills, no video."""
import json,hashlib,sys
from pathlib import Path
from PIL import Image,ImageChops
base=Path(sys.argv[1]);dirs=[Path(x) for x in sys.argv[2:]]
def H(p):return hashlib.sha256(p.read_bytes()).hexdigest()
old=json.loads((base/'walkthrough-receipt.json').read_text())
assert H(base/'walkthrough-receipt.json')=="3645cb948326dc2580fb6a0336b23bb12d46b577d7413e433e2bf4abfddfe3d2"
def load(d,mode,idx):
 r=json.loads((d/'walkthrough-receipt.json').read_text());h=r['header'];assert r['terminal']=="PASS_D_SITE_FRAME40_TECHNICAL_STILLS_ONLY" and h['mode']==mode and [x['frame'] for x in r['frames']]==idx
 assert h['sourceFingerprint']==old['header']['sourceFingerprint'] and h['sourceSupplementaryFingerprint']==old['header']['sourceSupplementaryFingerprint']
 for k in ('projectSHA','glbSHA','rawReceiptSHA','renderer','backendConfig','resolution','samples','fps','durationSeconds','cutSeconds','lightingPlanSHA','unchangedExternalLights','proposedInternalLights'):
  assert h[k]==old['header'][k],k
 for row in r['frames']:
  p=d/row['file'];assert H(p)==row['sha256'] and row['sourceFingerprintUnchanged'] and row['sourceSupplementaryFingerprintUnchanged'] and row['contextFingerprintUnchanged']
  with Image.open(p) as im:assert im.size==(320,180)
 return r
def compare(a,b):
 with Image.open(a) as x,Image.open(b) as y:
  d=ImageChops.difference(x.convert("RGB"),y.convert("RGB"));assert d.size==(320,180);hist=d.histogram()
  return {'changedPixels':sum(p!=(0,0,0) for p in d.getdata()),'maxChannelDelta':max(t[1] for t in d.getextrema()),'meanAbsChannelDelta':sum((i%256)*v for i,v in enumerate(hist))/(320*180*3)}
a0=load(dirs[0],"A0",[0]);d0=compare(base/'frame-000000.png',dirs[0]/'frame-000000.png');assert d0['changedPixels']==0
out={"historicalA0":d0,"technical":"PASS_INTERMEDIATE","visualReview":"PENDING"}
if len(dirs)>1:
 b=load(dirs[1],"B",[0,9,11]);h=b['header']
 assert h['addedGeometryCount']==6 and h['actualPathProjectionVisibility']['minimumExteriorMarginFraction']>=.08 and h['actualPathProjectionVisibility']['exteriorSampleCount']==201 and h['cameraBvh']['meshTriangles']==199568 and h['cameraBvh']['segments']==520 and h['cameraBvh']['nearFrustumProbes']==2610
 assert h['contextActual']['sourceAabbPairChecks']==6588
 assert all(q['counts']['forbiddenSourceOcclusion']==0 for q in h['actualPathProjectionVisibility']['primaryVisibilitySamples'])
 assert [row['actualLensMm'] for row in b['frames']]==[40,40,26]
 assert all(b['frames'][2]['camera'][k]==v for k,v in old['frames'][11]['camera'].items())
 out['BvsOld']={str(i):compare(base/f'frame-{i:06d}.png',dirs[1]/f'frame-{i:06d}.png') for i in (0,9,11)}
 assert all(out['BvsOld'][str(i)]['changedPixels']>0 for i in (0,9))
if len(dirs)>2:
 a1=load(dirs[2],"A1",[0]);out['A0A1']=compare(dirs[0]/'frame-000000.png',dirs[2]/'frame-000000.png');assert out['A0A1']['changedPixels']==0
 out['technical']='PASS_D_SITE_FRAME40_STILLS_TECHNICAL_NOT_VISUAL'
print(json.dumps(out,indent=2))
