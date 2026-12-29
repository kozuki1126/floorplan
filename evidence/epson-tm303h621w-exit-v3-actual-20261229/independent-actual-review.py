"""Read-only independent exact position delta/material/scene/actual image review."""
from pathlib import Path
import json,struct,hashlib,copy
import numpy as np
from PIL import Image
D=Path(__file__).resolve().parent;O=D/'actual-v3';G=Path('/tmp/epson-tm303h621w-model/actual-NEW');B=D/'raw-B'
S='epson-tm303h621w-white-upper-discharge-closed-reference-UNADOPTED'
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
r=json.loads((O/'raw-B-receipt.json').read_text());assert r['status']=='PASS_ALL_3_LOD_RAW_CLOSED_MODEL_ONLY'
p=json.loads((D/'patch-preflight.json').read_text());rr=json.loads((O/'patch.log').read_text());assert rr['rows']==p['rows']
rows=[]
def parse(b):
 n=struct.unpack_from('<I',b,12)[0];return json.loads(b[20:20+n]),28+n
for q in r['rows']:
 l=q['lod'];a=G/(S+'-'+l+'.glb');b=B/(S+'-visual-lip-v3-'+l+'.glb');ab=a.read_bytes();bb=b.read_bytes()
 pp=next(x for x in p['rows']if x['lod']==l);assert sha(a)==pp['originalSHA'] and sha(b)==pp['candidateSHA']==q['sha256'] and len(ab)==len(bb)==q['bytes']
 j,base=parse(ab);jb,base2=parse(bb);assert j==jb and base==base2 and ab[:base]==bb[:base]
 rec=next(m for m in j['meshes']if m['name']=='recess')['primitives'][0]
 acc=j['accessors'][rec['attributes']['POSITION']];view=j['bufferViews'][acc['bufferView']];off=base+view.get('byteOffset',0)+acc.get('byteOffset',0)
 changed=[i for i,(x,y)in enumerate(zip(ab,bb))if x!=y];indices=set()
 for i in changed:
  k,sub=divmod(i-off,12);assert 0<=k<acc['count'] and 4<=sub<=7;indices.add(k)
 assert len(indices)==24 and len(changed)==pp['changedActualBytes']
 delta=[]
 for i in indices:
  a0=struct.unpack_from('<fff',ab,off+12*i);b0=struct.unpack_from('<fff',bb,off+12*i)
  assert a0[::2]==b0[::2]
  z=(b0[1]-a0[1])*1000;assert abs(z-5.09)<.00001;delta.append(z)
 assert len(q['rays'])==18 and q['sourceTriangleWindingExactAt0p001Mm'] and q['actualFit'] is None and q['nativeAdmission'] is False
 rows.append({'lod':l,'originalSHA':sha(a),'derivativeSHA':sha(b),'bytes':len(ab),'changedBytes':len(changed),'changedVertices':len(indices),'zDeltaMmMinMax':[min(delta),max(delta)],'allOtherBytesExact':True,'boundsMm':q['actualBoundsMm'],'triangles':sum(q['triangles'].values()),'rays':len(q['rays'])})
run=json.loads((O/'run-receipt.json').read_text());assert run['status'] in ('PASS_LOCAL_SYMBOLIC_ONLY','HOLD')
status=[]
for v in ['A0','B','A1']:
 d=O/(v+'-render');image=d/'actual-studio.png';rr=d/'render-receipt.json';pro=d/'probe.json';pre=O/(v+'-probe')/'probe.json'
 if not image.exists() or not rr.exists():continue
 u=json.loads(rr.read_text());assert u['imageSHA256']==sha(image) and u['imageBytes']==image.stat().st_size
 assert u['resolution']==[480,480] and u['spp']==32 and u['cpuThreads']==1 and not u['denoise']
 a=json.loads(pro.read_text());b=json.loads(pre.read_text());a.pop('phase');b.pop('phase');assert a==b
 status.append({'variant':v,'imageSHA':sha(image),'bytes':image.stat().st_size,'normalizedProbeExact':True})
report={'status':'PASS_INDEPENDENT_EXACT_RAW_AND_AVAILABLE_STILLS_ONLY','rawRows':rows,'actualStills':status,'runnerStatus':run['status'],'runPhases':run['rows'],'wholeVisual':'HOLD','physicalAdmission':False,'nativeAdmission':False,'manufacturerActualExitDepthKnown':False}
if len(status)==3:
 arr=[np.asarray(Image.open(O/(v+'-render')/'actual-studio.png').convert('RGB'))for v in ['A0','B','A1']]
 A,BB,A1=[x.astype(float)@np.array([.2126,.7152,.0722])for x in arr]
 m=np.asarray(Image.open(D/'target-mask.png'))>0;assert m.sum()==175
 delta=A[m]-BB[m]
 report.update({'actualTargetPixels':int(m.sum()),'actualTargetMedianDropDN':float(np.median(delta)),'actualTargetFractionDrop8DN':float((delta>=8).mean()),'A0A1RGBExact':np.array_equal(arr[0],arr[2]),'historicalA0RGBExact':np.array_equal(arr[0],np.asarray(Image.open('/tmp/epson-tm303h621w-model/actual-continuation-v2/render/actual-studio.png').convert('RGB')))})
 if (O/'audit.log').exists():
  au=json.loads((O/'audit.log').read_text());assert abs(au['rows']['target']['medianDropDN']-report['actualTargetMedianDropDN'])<1e-10
  report['originalPreregisteredLocalGate']=au['status']
print(json.dumps(report,indent=2))
