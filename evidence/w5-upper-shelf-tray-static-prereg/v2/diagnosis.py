"""Separate read-only diagnosis of actual static visibility HOLD, no retune."""
import hashlib,json,pathlib
import numpy as np
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest()
p=P('/tmp/w5-bread-upper-tray-v2-source/static-receipt.json');b=p.read_bytes();assert H(b)=='e5b0e305ef37ee5daa855ae56712b25d293c7d47ee0e102c379debde07500055'
r=json.loads(b);assert r['terminal']=='HOLD_UPPER_TRAY_STATIC'and r['staticFrontVisibilitySampleCounts']['CG_ONLY_UPPER_TRAY_c1']==2
s=json.load(open('/tmp/mugi-rimg-sales-bread1-source/static-V2-receipt.json'));old=P('/tmp/mugi-rimg-sales-bread1-source/static-support-V2.py');assert H(old.read_bytes())=='1c45fa9ad7eeea1f95e80288464ac4254dbc5919da3a10330af700c7cf28f06d'
cut='# Exactly two broad top surface triangles each shelf; source bounds and support FL.';ns={};exec(compile(old.read_text().split(cut)[0],str(old),'exec'),ns)
cam=s['visibility']['camera'];eye=np.array([cam['blenderEyeM'][0],cam['blenderEyeM'][2],-cam['blenderEyeM'][1]])
t=next(q for q in r['trays']if q['presentationGroupId'].endswith('c1'));x,y,z=t['centerGltfM'];f=t['partBoxes']['front'];out=[]
for u in (-.4,0,.4):
 for v in (.22,.5,.78):
  point=[x+u*.34,1.405+v*(.048-.004),f[1][2]];ray=np.array(point)-eye;hit=ns['first'](eye,ray,np.linalg.norm(ray)-.003);out.append({'candidatePoint':point,'firstSourceHit':hit})
assert sum(q['firstSourceHit']is None for q in out)==2
tris={}
for i in [45122,45206,45207]:
 a=ns['t'][i];tris[str(i)]={'vertices':a.tolist(),'min':a.min(0).tolist(),'max':a.max(0).tolist()}
print(json.dumps({'terminal':'PASS_SOURCE_OCCLUSION_CAUSAL_DIAGNOSIS_ONLY_KEEP_TRAY_HOLD','holdReceiptSHA':H(b),'sourceOcclusionSamples':out,'sourceFrameTriangles':tris,'frontRailFLmm':[1400.500059,1429.999948],'leftPostFLmm':[600.499988,1500.0],'scope':'exact source first-hit frame explains failure; no gate changes, new candidate or renderer'},indent=2,sort_keys=True,default=lambda v:v.item()))
