"""Actual native source/combined BVH mask prereg, no RGB-based choice of regions."""
import numpy as np,json,hashlib,math
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from pathlib import Path
W,H=640,360
def freeze(imported,context,base,pose,out,oldrgb):
 verts=[];tris=[];owners=[];rows=[]
 for o in imported+context:
  if o.type!='MESH':continue
  q=base.object_role(o)if not o.get('presentationContextOnly')else{'object':o.name,'sourceProps':{},'role':'context','sourceRole':o['sourceRole']}
  idx=len(verts);verts.extend(tuple(o.matrix_world@v.co)for v in o.data.vertices);o.data.calc_loop_triangles()
  for t in o.data.loop_triangles:
   mat=o.material_slots[t.material_index].material if len(o.material_slots)>t.material_index else None
   row=(q['object'],mat.name if mat else '',q.get('role'),q.get('sourceRole'),q.get('sourceProps',{}).get('facadeRole'),q.get('sourceProps',{}).get('openingDoorLeaf'))
   if row not in rows:rows.append(row)
   tris.append(tuple(idx+i for i in t.vertices));owners.append(rows.index(row))
 assert len(tris)==191312
 tree=BVHTree.FromPolygons(verts,tris,all_triangles=True)
 eye=Vector(pose['blenderEyeM']);f=Vector(pose['blenderForward']).normalized();up=Vector(pose['blenderUp']).normalized();right=f.cross(up).normalized();hf=math.tan(math.radians(pose['lens']['horizontalFovDeg'])/2);vf=math.tan(math.radians(pose['lens']['verticalFovDeg'])/2)
 code={'sky':0,'glyph':1,'band':2,'door':3,'glazing':4,'side':5,'street':6,'sidewalk':7,'entrance-approach':8,'curb':9,'doorframe':10,'windowframe':11,'other':12}
 def role(row,p):
  name,m,kind,ctx,fr,leaf=row
  if ctx in ('street','sidewalk','entrance-approach','curb'):return ctx
  if fr in ('signage-glyph','signage-glyph-return'):return 'glyph'
  if fr=='sign-band':return 'band'
  if leaf is True:return 'door'
  if fr=='glazing' or kind=='glazing':return 'glazing'
  if p[0]<-4.3 and -p[1]<5.4 and fr in ('bay-panel','assembly-reveal','assembly-spandrel','envelope-plinth','plinth','corner-closure'):return 'side'
  if fr in ('entrance-vertical-frame','entrance-header','entrance-canopy','assembly-canopy-support'):return 'doorframe'
  if fr in ('assembly-frame-jamb','assembly-frame-head','assembly-frame-sill','assembly-gasket','assembly-reveal'):return 'windowframe'
  return 'other'
 ids=np.full((H,W),-1,np.int32);cats=np.zeros((H,W),np.uint8);z=np.zeros((H,W),np.float32)
 for y in range(H):
  for x in range(W):
   d=(f+right*((x+.5)/320-1)*hf+up*(1-(y+.5)/180)*vf).normalized();z[y,x]=d[2];p,n,j,t=tree.ray_cast(eye,d,1000)
   if p is not None:ids[y,x]=owners[j];cats[y,x]=code[role(rows[owners[j]],p)]
 arr={};counts={};g={}
 def pure(k):
  sel=(cats==code[k]);r=sel.copy();r[1:-1,1:-1]&=sel[:-2,1:-1]&sel[2:,1:-1]&sel[1:-1,:-2]&sel[1:-1,2:]
  # Same owner/material all five rays, sky has no owner.
  r[1:-1,1:-1]&=(ids[1:-1,1:-1]==ids[:-2,1:-1])&(ids[1:-1,1:-1]==ids[2:,1:-1])&(ids[1:-1,1:-1]==ids[1:-1,:-2])&(ids[1:-1,1:-1]==ids[1:-1,2:])
  r[0]=r[-1]=False;r[:,0]=r[:,-1]=False;return r
 for k in ['glyph','band','door','glazing','side','street','sidewalk','entrance-approach']:
  sel=pure(k);arr[k]=sel;counts[k]=int(sel.sum());g['mask-'+k]=counts[k]>=30
 sky=pure('sky')
 for k,lo,hi in [('skyHigh',0,32),('skyLow',72,96)]:
  sel=sky.copy();roi=np.zeros_like(sel);roi[lo:hi,32:608]=True;sel &=roi&(z>math.sin(math.radians(2)));arr[k]=sel;counts[k]=int(sel.sum());g['mask-'+k]=counts[k]>=30
 lower=sky&(z<-.005);arr['lowerSky']=lower;counts['lowerSky']=int(lower.sum())
 A=np.frombuffer(oldrgb,dtype=np.uint8).reshape(H,W,3)@np.array([.2126,.7152,.0722])
 for k,one,two in [('sign','glyph','band'),('door','door','doorframe'),('glass','glazing','windowframe'),('road','street','curb')]:
  pts=[]
  for y in range(2,H-3):
   for x in range(2,W-3):
    if cats[y,x]!=code[one]:continue
    for dx,dy in ((1,0),(-1,0),(0,1),(0,-1)):
     if cats[y-dy,x-dx]==code[one] and cats[y+dy,x+dx]==code[two]and cats[y+2*dy,x+2*dx]==code[two]:
      pts.append((x,y,dx,dy))
  if len(pts)>256:pts=[pts[i]for i in np.linspace(0,len(pts)-1,256,dtype=int)]
  E=np.array(pts,dtype=np.int32).reshape(-1,4);arr['edge-'+k]=E;counts['edge-'+k]=len(E);g['edge-'+k]=len(E)>=30
  if len(E):
   x,y,dx,dy=E.T;contrast=float(np.median(A[y+2*dy,x+2*dx]-A[y-dy,x-dx]));g['reference-'+k]=abs(contrast)>=3;counts['reference-'+k]=contrast
  else:g['reference-'+k]=False
 if arr['glyph'].any()and arr['band'].any():contrast=float(abs(np.median(A[arr['glyph']])-np.median(A[arr['band']])));g['signReferenceContrast']=contrast>=12;counts['signReferenceContrast']=contrast
 else:g['signReferenceContrast']=False
 np.savez_compressed(out/'source-masks.npz',owner=ids,category=cats,outwardZ=z,**arr)
 rec={'terminal':'PASS_SKY1_SOURCE_MASKS'if all(g.values())else'HOLD_SKY1_SOURCE_MASKS','gates':{k:bool(v)for k,v in g.items()},'counts':counts,'ownerRows':[list(row)for row in rows],'categoryCodes':code,'sourceMaskSHA':hashlib.sha256((out/'source-masks.npz').read_bytes()).hexdigest(),'lowerSkyObservable':counts['lowerSky']>=30,'scope':'source-based direct first-hit and same owner/material 5-ray masks; old raw A0 reference contrast only, no B selection'}
 (out/'source-mask-receipt.json').write_text(json.dumps(rec,indent=2)+'\n');assert all(g.values()),rec['terminal']+' '+str([k for k,v in g.items()if not v]);return rec
