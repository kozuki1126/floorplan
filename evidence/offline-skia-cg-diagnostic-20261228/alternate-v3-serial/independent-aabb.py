import json,hashlib,struct,sys,itertools,math
import numpy as np
root=sys.argv[1];p=root+'/offline-diagnostic.glb';r=open(p,'rb').read();assert hashlib.sha256(r).hexdigest()=='65e92ec78742f2a5f63f0040d0298c97b43681cc6b2342fec11a0b332807ecf5';receipt=json.load(open(root+'/receipt.json'));n=struct.unpack_from('<I',r,12)[0];j=json.loads(r[20:20+n]);bin=r[28+n:]
def local(n):
 if 'matrix'in n:return np.array(n['matrix']).reshape((4,4),order='F')
 t=np.array(n.get('translation',[0,0,0]));s=np.array(n.get('scale',[1,1,1]));x,y,z,w=n.get('rotation',[0,0,0,1]);m=np.eye(4);m[:3,:3]=np.array([[1-2*y*y-2*z*z,2*x*y-2*z*w,2*x*z+2*y*w],[2*x*y+2*z*w,1-2*x*x-2*z*z,2*y*z-2*x*w],[2*x*z-2*y*w,2*y*z+2*x*w,1-2*x*x-2*y*y]])@np.diag(s);m[:3,3]=t;return m
nodes=j['nodes'];parents={}
for i,x in enumerate(nodes):
 for c in x.get('children',[]):assert c not in parents;parents[c]=i
world={}
def w(i):
 if i not in world:world[i]=(w(parents[i]) if i in parents else np.eye(4))@local(nodes[i])
 return world[i]
def corners_minmax(i):
 out=[]
 n=nodes[i]
 if 'mesh' in n:
  for p in j['meshes'][n['mesh']]['primitives']:
   a=j['accessors'][p['attributes']['POSITION']];assert a['type']=='VEC3' and a['componentType']==5126 and len(a['min'])==len(a['max'])==3
   pts=np.array([list(v)+[1] for v in itertools.product(*zip(a['min'],a['max']))]);out.extend((w(i)@pts.T).T[:,:3])
 for c in n.get('children',[]):out.extend(corners_minmax(c))
 return out
frows={x['id']:x for x in receipt['fixtureRows']};results=[]
for i,n in enumerate(nodes):
 e=n.get('extras',{})
 if not(n.get('name','').startswith('Imported_') and e.get('selectableType')=='fixture'):continue
 id=e['selectableId'];f=frows[id];assert e['importedAssetId']==f['asset'] and e['importedAssetVerifiedSha256']==f['sha'] and e['importedAssetUniformScaleMicrounits']==1000000 and e['levelId']==f['levelId']
 pts=np.array(corners_minmax(i));assert len(pts)>0
 # Match Three Box3.setFromObject default: transformed local accessor AABB corners. No physical clearance claim.
 mins=pts.min(0);maxs=pts.max(0);delta=max(np.max(np.abs(mins-f['worldAabbM']['min'])),np.max(np.abs(maxs-f['worldAabbM']['max'])))
 results.append({'id':id,'maxAabbDeltaM':float(delta),'exactSourceAssetSha':e['importedAssetVerifiedSha256'],'minM':mins.tolist(),'maxM':maxs.tolist()})
assert len(results)==len(frows)==40 and {x['id'] for x in results}==set(frows)
assert all(x['maxAabbDeltaM']<=0.0001 for x in results),'0.1mm raw AABB receipt check'
print(json.dumps({'scope':'independent raw GLB imported roots and transformed accessor AABB vs scene receipt; model-only, not building/human/physical operation validation','count':len(results),'maxDeltaM':max(x['maxAabbDeltaM'] for x in results),'thresholdM':.0001,'rows':results},indent=2))
