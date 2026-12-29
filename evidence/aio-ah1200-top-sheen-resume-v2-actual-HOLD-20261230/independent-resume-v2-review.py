"""Read-only independent source token and actual available still audit; no render."""
import struct,json,hashlib,copy
from pathlib import Path
import numpy as np
from PIL import Image
D=Path(__file__).resolve().parent;M=Path('/tmp/aio-ah1200-model');O=D/'actual-resume-v2';H=D/'actual-ab';G=M/'actual-NEW';B=D/'raw-B';S='aio-ah1200-serving-table-reference-UNADOPTED'
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
p=json.loads((D/'patch-preflight.json').read_text());r=json.loads((B/'material-derivative-receipt.json').read_text());assert r['rows']==p['rows']
def parse(b):
 n=struct.unpack_from('<I',b,12)[0];return json.loads(b[20:20+n]),28+n
rows=[]
for q in r['rows']:
 l=q['lod'];a=G/(S+'-'+l+'.glb');b=B/(S+'-top-sheen-'+l+'.glb');ab=a.read_bytes();bb=b.read_bytes();j,at=parse(ab);k,bt=parse(bb)
 assert at==bt and ab[at:]==bb[bt:] and sha(a)==q['A_sha256'] and sha(b)==q['B_candidateSha256'] and len(ab)==len(bb)==q['A_bytes']==q['B_bytes']
 u=next(x for x in j['materials']if x['name']=='top')['pbrMetallicRoughness'];v=next(x for x in k['materials']if x['name']=='top')['pbrMetallicRoughness'];assert abs(u['roughnessFactor']-.34)<1e-6 and v['roughnessFactor']==.24
 v['roughnessFactor']=u['roughnessFactor'];assert k==j
 diff=[i for i,(x,y)in enumerate(zip(ab,bb))if x!=y];assert diff==q['changedByteOffsets'] and len(diff)==9 and all(i<at for i in diff)
 rows.append({'lod':l,'A_SHA':sha(a),'B_SHA':sha(b),'length':len(ab),'changedBytes':len(diff),'BINExact':True,'allNonTargetJsonExact':True})
run=json.loads((O/'run-receipt.json').read_text());assert run['status'] in ('PASS_LOCAL_ONLY','HOLD')
images=[];status=[]
for v in ('A0','B','A1'):
 folder=(H if v=='A0'else O)/(v+'-render');f=folder/'actual-studio.png';p=folder/'render-receipt.json'
 if not f.exists()or not p.exists():continue
 q=json.loads(p.read_text());assert q['variant']==v and q['imageSHA256']==sha(f)and q['imageBytes']==f.stat().st_size
 assert q['resolution']==[520,520]and q['spp']==32 and q['cpuThreads']==1 and not q['denoise']
 status.append({'variant':v,'imageSHA':sha(f),'imageBytes':f.stat().st_size,'metadata':q});images.append(np.asarray(Image.open(f).convert('RGB')))
q={'status':'PASS_EXACT_ACTUAL_AVAILABLE_OUTPUTS_ONLY','runnerStatus':run['status'],'rawRows':rows,'actualStills':[{k:v for k,v in a.items()if k!='metadata'}for a in status],'runPhases':run['rows'],'wholeVisual':'HOLD','manufacturerFinishCertified':False,'physicalAdmission':False,'nativeAdmission':False}
if len(images)==3:
 A,B,A1=[x.astype(float)@np.array([.2126,.7152,.0722])for x in images]
 m=json.loads((D/'frozen-mask-receipt.json').read_text());blocks=m['blocks'];assert len(blocks)==197
 def spread(Y):
  v=np.array([Y[y:y+8,x:x+8].mean()for y,x in blocks]);return float(np.quantile(v,.9)-np.quantile(v,.1))
 sa,sb=spread(A),spread(B);q.update({'actualA0A1RGBExact':np.array_equal(images[0],images[2]),'historicalA0RGBExact':np.array_equal(images[0],np.asarray(Image.open(M/'actual-run/render/actual-studio.png').convert('RGB'))),'topSheetFrozenBlockSpreadA0':sa,'topSheetFrozenBlockSpreadB':sb,'topSheetFrozenBlockSpreadDelta':sb-sa})
 if (O/'audit.log').exists():
  au=json.loads((O/'audit.log').read_text());assert abs(au['topSheetFrozen197BlockSpread']['deltaDN']-(sb-sa))<1e-10
  q['preRegisteredAuditStatus']=au['status'];q['failedGates']=[k for k,v in au['checks'].items()if not v]
print(json.dumps(q,indent=2))
