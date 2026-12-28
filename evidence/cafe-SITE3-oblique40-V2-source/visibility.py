import pathlib,json,math,hashlib,itertools,numpy as np
P=pathlib.Path;D=P(__file__).parent;h=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest()
p=json.loads((D/'pose.json').read_text());s=json.loads((D/'static.json').read_text());assert s['terminal'].startswith('PASS_')
f=P('/tmp/cafe-cinematic48-SITE3-source/descriptor.json');assert h(f)==s['siteDescriptorSHA'];d=json.loads(f.read_text())
eyes=np.array(p['gltfEyeM']);fw=np.array(p['gltfForward']);rt=np.cross(fw,[0,1,0]);rt/=np.linalg.norm(rt);up=np.cross(rt,fw);ht=18/40;vt=10.125/40
B=np.array(json.loads(P('/tmp/cafe-cinematic48-SITE2-source/static.json').read_text())['rawAllBoundsMm'])/1000
tri=[];roles=[]
for r in d['roles']:
 if r['shape']=='closed-graded-approach-mesh':
  v=np.array(r['meshMm']['vertices'])/1000;q=v[np.array(r['meshMm']['triangles'])];tri.extend(q);roles.extend([r['role']]*len(q));continue
 for b in r['boundsMm']:
  (x,y,z),(X,Y,Z)=np.array(b)/1000
  if r['shape']=='plane':v=np.array([(x,y,z),(x,y,Z),(X,y,Z),(X,y,z)]);T=[(0,1,2),(0,2,3)]
  else:
   v=np.array([(x,y,z),(X,y,z),(X,Y,z),(x,Y,z),(x,y,Z),(X,y,Z),(X,Y,Z),(x,Y,Z)]);T=[]
   for a,c,e,f0 in [(0,1,5,4),(3,7,6,2),(0,3,2,1),(4,5,6,7),(0,4,7,3),(1,2,6,5)]:T.extend([(a,c,e),(a,e,f0)])
  tri.extend(v[T]);roles.extend([r['role']]*len(T))
tri=np.array(tri);assert len(tri)==90;v0=tri[:,0];e1=tri[:,1]-v0;e2=tri[:,2]-v0
def ray(e,d):
 pv=np.cross(d,e2);det=np.einsum('ij,ij->i',e1,pv);good=abs(det)>1e-10;inv=np.zeros_like(det);inv[good]=1/det[good];tv=e-v0;u=np.einsum('ij,ij->i',tv,pv)*inv;q=np.cross(tv,e1);v=np.einsum('ij,j->i',q,d)*inv;t=np.einsum('ij,ij->i',e2,q)*inv;valid=good&(u>=-1e-9)&(v>=-1e-9)&(u+v<=1+1e-9)&(t>1e-6)
 if not np.any(valid):return np.inf,None
 i=int(np.argmin(np.where(valid,t,np.inf)));return float(t[i]),roles[i]
def box(e,d):
 lo,hi=B;zero=abs(d)<1e-12
 if np.any(zero&((e<lo)|(e>hi))):return np.inf
 a=np.divide(lo-e,d,out=np.zeros(3),where=~zero);b=np.divide(hi-e,d,out=np.zeros(3),where=~zero);mn=np.where(zero,-np.inf,np.minimum(a,b));mx=np.where(zero,np.inf,np.maximum(a,b));t0=max(0,np.max(mn));t1=np.min(mx);return float(t0)if t1>=t0 and t1>0 else np.inf
counts={r['role']:0 for r in d['roles']};unknown=0;none=0
for y in range(45):
 for x in range(80):
  q=fw+rt*((x+.5)/40-1)*ht+up*(1-(y+.5)/22.5)*vt;q/=np.linalg.norm(q);t,role=ray(eyes,q);b=box(eyes,q)
  if role is None:none+=1
  elif t+1e-5<b:counts[role]+=1
  else:unknown+=1
assert sum(counts.values())+unknown+none==3600
# All finite source target hits from previous static: no context crossing before target.
rays=[]
for q in s['rawFiniteRays']:
 pt=np.array(q['hit']['pointM']);v=pt-eyes;L=np.linalg.norm(v);t,role=ray(eyes,v/L);ok=t>=L-1e-5;rays.append({'group':q['group'],'sourceHitNode':q['hit']['node'],'contextBeforeSource':not ok})
gates={'guaranteedForeground':all(counts[k]>=3 for k in ('street','sidewalk','entrance-approach','shadow-receiving-ground')),'sourceFiniteRaysNoContext':all(not x['contextBeforeSource'] for x in rays)}
rec={'terminal':'PASS_OBLIQUE40_SITE3_STATIC_CONTEXT_RAYS'if all(gates.values())else'HOLD_OBLIQUE40_SITE3_STATIC_CONTEXT_RAYS','gates':gates,'poseSHA':h(D/'pose.json'),'staticSHA':h(D/'static.json'),'siteDescriptorSHA':h(f),'guaranteedContextFirstBeforeSourceAABB':counts,'possibleSourceAABBOcclusionNotEvaluated':unknown,'noContext':none,'sourceFiniteRays':rays,'scope':'static exact90 context triangles, conservative source AABB; no actual Blender BVH or visual output'}
(D/'visibility.json').write_text(json.dumps(rec,indent=2)+'\n');print(rec['terminal'],counts,unknown,none)
