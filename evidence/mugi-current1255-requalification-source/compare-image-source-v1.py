"""Supplementary actual old browser vs current1255 raw image/graph inspection; no candidate admission."""
import json,struct,pathlib,hashlib,io,numpy as np
from PIL import Image
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest()
A=[]
for s,h in [('/tmp/mugi-xfx-reference-actual/B/cg-passive.glb','b3ff51d1d05c8f04f1559daf1c99e697373e34ef67d6ab5007385090fbcf72b6'),('/tmp/offline-cg-result-mugi-current1255-v1/worker/offline-diagnostic.glb','8d6ad1d2b52ec053a34c5eaedf9a1449e653539560ec17e8328da1bd8075f69a')]:
 b=P(s).read_bytes();assert H(b)==h
 n=struct.unpack_from('<I',b,12)[0];A.append((json.loads(b[20:20+n]),b[28+n:]))
a,x=A[0];b,y=A[1];ia={r['bufferView']for r in a['images']};ib={r['bufferView']for r in b['images']};assert ia==ib
result={'terminal':'MUGI_CURRENT1255_SUPPLEMENTARY_IMAGE_PIXEL_DIAGNOSTIC_ONLY','historicalSHA':'b3ff51d1d05c8f04f1559daf1c99e697373e34ef67d6ab5007385090fbcf72b6','currentSHA':'8d6ad1d2b52ec053a34c5eaedf9a1449e653539560ec17e8328da1bd8075f69a','graphFieldExact':{k:a.get(k)==b.get(k)for k in sorted(set(a)|set(b))},'oldNewCounts':{k:[len(a[k]),len(b[k])]for k in ['materials','textures','images','samplers','nodes','meshes','bufferViews']},'nonImageChangedViewIds':[],'imageRows':[],'rendererAdmission':False,'videoAdmission':False,'qualityAdmission':False}
assert len(a['bufferViews'])==len(b['bufferViews'])
for i,(v,w) in enumerate(zip(a['bufferViews'],b['bufferViews'])):
 s=x[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']];t=y[w.get('byteOffset',0):w.get('byteOffset',0)+w['byteLength']]
 if i not in ia:
  if s!=t:result['nonImageChangedViewIds'].append(i)
  continue
 u0=Image.open(io.BytesIO(s));v0=Image.open(io.BytesIO(t));u=np.asarray(u0);v=np.asarray(v0)
 assert u0.mode==v0.mode=='RGBA'and u.shape==v.shape
 diff=abs(u.astype(np.int16)-v.astype(np.int16));ims={k for k,r in enumerate(b['images'])if r['bufferView']==i};tex={k for k,r in enumerate(b['textures'])if r.get('source')in ims}
 def scan(q,path=()):
  if isinstance(q,dict):
   if 'index'in q and isinstance(q['index'],int)and q['index']in tex and path and 'texture'in path[-1].lower():yield '.'.join(path),q['index']
   for k,v in q.items():yield from scan(v,path+(k,))
  elif isinstance(q,list):
   for k,v in enumerate(q):yield from scan(v,path+(str(k),))
 roles=[{'materialIndex':k,'materialName':r.get('name'),'materialDefinitionId':r.get('extras',{}).get('materialDefinitionId'),'textureRole':p,'textureIndex':z}for k,r in enumerate(b['materials'])for p,z in scan(r)]
 result['imageRows'].append({'bufferView':i,'shape':list(u.shape),'oldEncodedSHA':H(s),'currentEncodedSHA':H(t),'oldDecodedSHA':H(u.tobytes()),'currentDecodedSHA':H(v.tobytes()),'changedComponents':int((diff>0).sum()),'maxDN':int(diff.max()),'meanAbsDN':float(diff.mean()),'materialRoles':roles})
result['decodedImageExactCount']=sum(v['changedComponents']==0 for v in result['imageRows'])
out=P('/tmp/mugi-current1255-image-source-comparison-v1.json');assert not out.exists();out.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
print(result['terminal'],result['decodedImageExactCount'],len(result['imageRows']))
