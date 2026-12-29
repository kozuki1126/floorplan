"""Read-only projection audit; no Blender, no rendering, no new native inventory."""
import json,hashlib,pathlib,numpy as np
P=pathlib.Path;D=P('/tmp/atelier-w1-rack-density-source-v1');H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
R=P('/tmp/atelier-right2-rich-v1/mesh-recipe.json');W=P('/tmp/atelier-right2-successor-v1/plan.json');O=P('/tmp/atelier-right2-successor-w1-v1-actual/successor-owners.npz');m=json.loads(R.read_bytes());plan=json.loads(W.read_bytes());z=np.load(O,allow_pickle=False);roles=[str(x)for x in z['roles']];mask=z['wideOwner'];assert H(O)=='12aea56c927905b94eab4315db5980228f9d675a1a4df80ed42fd04cde1632f1'
clothcodes=[i+1 for i,r in enumerate(roles)if r.endswith('_cloth')];old=[o for o in m['objects']if 'JACKET'in o['name']];assert len(old)==4

def body(x):
 out=[]
 for o in old:
  v=np.array(o['verticesM'],float);v[:,0]+=x-2.215
  if o['name'].endswith('_cloth'):
   t=np.clip((5.22-v[:,2])/(5.22-4.73),0,1);v[:,1]=-.735+(v[:,1]+.735)*(1-.18*t);v[:,2]=np.where(v[:,2]<5.18,5.18-(5.18-v[:,2])*.76,v[:,2]);
  out.append((o,v))
 return out

def project(v,verts):
 e=np.array(v['position']);f=np.array(v['aim'])-e;f/=np.linalg.norm(f);rr=np.cross(f,[0,0,1]);rr/=np.linalg.norm(rr);up=np.cross(rr,f);h=verts-e;d=h@f;assert d.min()>0;return np.column_stack([(h@rr/(d*36/(2*v['lens']))+1)*160,(1-h@up/(d*20.25/(2*v['lens'])))*90])

def fill(p,tri,arr):
 q=p[np.asarray(tri)];lo=np.maximum(np.floor(q.min(0)).astype(int),0);hi=np.minimum(np.ceil(q.max(0)).astype(int),[320,180]);
 if np.any(hi<=lo):return
 xx,yy=np.meshgrid(np.arange(lo[0],hi[0])+.5,np.arange(lo[1],hi[1])+.5);u=q[1]-q[0];v=q[2]-q[0];det=u[0]*v[1]-u[1]*v[0]
 if abs(det)<1e-12:return
 dx=xx-q[0,0];dy=yy-q[0,1];a=(dx*v[1]-dy*v[0])/det;b=(u[0]*dy-u[1]*dx)/det;arr[lo[1]:hi[1],lo[0]:hi[0]]|=(a>=-1e-12)&(b>=-1e-12)&(a+b<=1+1e-12)

res=[]
for x in [2.64,2.65,2.66,2.67,2.68,2.69]:
 rows=[]
 for i,v in enumerate(plan['wide']['frames']):
  silhouette=np.zeros((180,320),bool);full=np.zeros((180,320),bool);allp=[]
  for o,verts in body(x):
   p=project(v,verts);allp.append(p);target=silhouette if o['name'].endswith('_cloth')else full
   for tri in o['triangles']:fill(p,tri,target)
  full|=silhouette;bb=np.concatenate(allp);rows.append({'frame':i,'bbox':[bb.min(0).tolist(),bb.max(0).tolist()],'fullyInFrame':bool((bb.min(0)>=0).all()and(bb.max(0)<[320,180]).all()),'clothProjectedPixelCount':int(silhouette.sum()),'fullProjectedPixelCount':int(full.sum()),'oldClothOwnerIntersectUpperBound':int((full&np.isin(mask[i],clothcodes)).sum()),'oldOwnerCountsUnderCandidateProjection':{r:int((full&(mask[i]==j+1)).sum())for j,r in enumerate(roles)if (full&(mask[i]==j+1)).any()}})
 res.append({'centerX':x,'frames':rows,'allInFrame':all(x['fullyInFrame']for x in rows),'maxOldClothIntersectUpperBound':max(x['oldClothOwnerIntersectUpperBound']for x in rows),'minProjectedClothPixels':min(x['clothProjectedPixelCount']for x in rows)})
(D/'projected-audit.json').write_text(json.dumps({'status':'SOURCE_PROJECTION_ONLY_NO_OCCLUSION_OR_PHYSICAL_ADMISSION','sourceRecipeSHA':H(R),'sourcePlanSHA':H(W),'actualOwnerMaskSHA':H(O),'sourceTriangleCount':71516,'candidates':res},indent=2)+'\n');print([(x['centerX'],x['allInFrame'],x['maxOldClothIntersectUpperBound'],x['minProjectedClothPixels'])for x in res])
