"""Readonly nominal basket appearance feasibility in existing exact MUGI cameras.
No scene editing, no props moved or removed, no actual render or placement.
"""
import hashlib,json,math,sys
from pathlib import Path
from itertools import product
import numpy as np
p=Path('/tmp/mugi-shelf-dressing-prereg-20261228/raw_support.py')
assert hashlib.sha256(p.read_bytes()).hexdigest()=='7cd6d768da2deb8cd02ef22735a4f755897b852c3f9ddb51d54457df16408d0a'
s=p.read_text().split('# Exactly two broad')[0].replace('/tmp/mugi-xfx-reference-actual/B/baseline.json','/tmp/mugi-xfx-reference-prereg/bakery-D-xfx-OFF-reference.floorplan.json').replace('bad7ed5d20438214a35db27a425ebd98553eeeab3359f0d36d87ab9b50cf6db2','1d57f37ae36c3cf6a0f8a26932e0cef24deb93e8782f796ce6f1c6e45050f858')
exec(compile(s,'source_raw','exec'))
fit=Path('/tmp/bb4025bk-source/fit-receipt.json');assert hashlib.sha256(fit.read_bytes()).hexdigest()=='f763dccfac78c090bf3651d2d6db214b74a546657ed4a0120e2ea1edbc8e6c0a'
fits=json.loads(fit.read_text())['rows']
q=Path('/tmp/mugi-shelf-dressing-close-actual-NEW/receipt.json');qsha=hashlib.sha256(q.read_bytes()).hexdigest();close=json.loads(q.read_text());assert qsha=='e4170c1f5cbe7ca62769632a91757e19261c5aeaddfaf016451dfed290ca390c' and close['sourceGLBSHA']==SHA
assert close['independentCamera']['planXYZm']==[4.45,9.25,1.55] and close['independentCamera']['planTargetXYZm']==[3.6,7.3,1.18] and close['lensMm']==35
sys.path.insert(0,'/tmp/bb4025bk-source');import geometry as bg
assert hashlib.sha256(Path(bg.__file__).read_bytes()).hexdigest()=='a174127ef640b9b303f13946a87eeb75837b151146cf86938f74ac675cadedaa'
geomV,geomF=bg.geometry('near');v=np.array(geomV)/1000.;v=v[:,[0,2,1]]*np.array([1,1,-1]);geomF=np.array(geomF)
def firstSmall(T,o,d): 
 a=T[:,0];e1=T[:,1]-a;e2=T[:,2]-a;h=np.cross(np.broadcast_to(d,e2.shape),e2);det=np.einsum('ij,ij->i',e1,h);valid=np.abs(det)>1e-12;iv=np.zeros_like(det);iv[valid]=1/det[valid];s=o-a;u=np.einsum('ij,ij->i',s,h)*iv;q=np.cross(s,e1);w=q@d*iv;dist=np.einsum('ij,ij->i',e2,q)*iv
 hits=np.flatnonzero(valid&(u>=-1e-8)&(w>=-1e-8)&(u+w<=1+1e-8)&(dist>0))
 if not len(hits):return None
 i=hits[np.argmin(dist[hits])];return float(dist[i])
def world(plan):return np.array([plan[0]-4.8,plan[2],plan[1]-6.4])
def checkcam(name,eye,target,lens):
 eye=world(eye);target=world(target);f=(target-eye)/np.linalg.norm(target-eye);right=np.cross(f,(0,1,0));right/=np.linalg.norm(right);up=np.cross(right,f);tan=36/(2*lens)
 def px(p):
  x=p-eye;dep=x@f
  assert dep>0
  return np.array([320+320*(x@right)/(dep*tan),180-320*(x@up)/(dep*tan)])
 result=[]
 for row in [r for r in fits if r['host'].endswith('bread-b')]:
  a,b=np.array(row['referenceBoxGlTF']);pos=np.array([(a[0]+b[0])/2,a[1],(a[2]+b[2])/2]);V=v+pos;T=V[geomF]
  assert np.max(abs(V.min(0)-a))<1e-7 and np.max(abs(V.max(0)-b))<1e-7
  pts=np.array([px(p)for p in V]);box=np.stack([pts.min(0),pts.max(0)]);rays=[]
  for x,z in product([-.12,0,.12],[-.07,0,.07]):
   p=pos+[x,.008,z];d=p-eye;dist=np.linalg.norm(d);d/=dist;own=firstSmall(T,eye,d);assert own is not None
   source=first(eye,d,dist-.001)
   # Floor target only: candidate rim may self-occlude. Existing 4 props overlap each and are not removed/placed.
   rays.append(dict(point=p.tolist(),projectedPx=px(p).tolist(),sourceBlocker=source,ownFirstDistance=own,targetDistance=float(dist),floorVisible=bool(source is None and abs(own-dist)<1e-5)))
  p=pos+[0,.008,0]
  # Authoring approximate 8mm horizontal and 10mm depth cells, projected geometric sampling scale only.
  weave=[float(np.linalg.norm(px(p+[.008,0,0])-px(p))),float(np.linalg.norm(px(p+[0,0,.010])-px(p)))]
  result.append(dict(host=row['host'],deckFLmm=row['platformFLmm'],candidateCenter=pos.tolist(),projectedExtentPx=box.tolist(),bboxWHpx=(box[1]-box[0]).tolist(),allVerticesInFrame=bool(np.all(box[0]>=0)&np.all(box[1]<=[640,360])),counterfactualEmptySourceFloorRaysVisible=sum(r['floorVisible'] for r in rays),rays=rays,approxWeaveCellProjectedPxAt640=weave,scaledAt1920=[3*v for v in weave],oldPropsOverlapCount=len(row['oldPresentationPropAABBOverlap'])))
 return dict(name=name,result=result,scope='counterfactual empty shelf visibility only; actual previously authored props remain and overlap, not a layout or placement')
print(json.dumps(dict(terminal='STATIC_COUNTERFACTUAL_BASKET_VISIBILITY_NO_SCENE_EDIT_NOT_ACTUAL',sourceGLBSHA=SHA,sourceCloseActualReceiptSHA=qsha,sourceNearGLBSHA='99382f68c9e5296be0cbc3b1640111c010b43cae3698ed47795461ff10c487f2',close=checkcam('existing independent close shelf', [4.45,9.25,1.55],[3.6,7.3,1.18],35),overview=checkcam('existing t6.5 customer sales aisle', [4.85,11.725454097148024,1.62],[4.85,7.6,1.45],26),scope='No actual source scene mutation, stock, placement, safety or new renderer. Current 48 props remain; separate empty presentation would require explicit authorization, actual source rays and admission.'),indent=2))
