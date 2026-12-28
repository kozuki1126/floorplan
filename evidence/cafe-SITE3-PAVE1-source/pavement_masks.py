import numpy as np,math,json,hashlib
from mathutils import Vector
from mathutils.bvhtree import BVHTree
def freeze(imported,context,base,pose,out,S):
 z=np.load(out/'source-masks.npz');m=json.loads((out/'source-mask-receipt.json').read_text());ids=z['owner'];cats=z['category'];rows=m['ownerRows']
 verts=[];tris=[];owners=[]
 for o in imported+context:
  if o.type!='MESH':continue
  v=len(verts);verts.extend(tuple(o.matrix_world@p.co)for p in o.data.vertices);o.data.calc_loop_triangles()
  for t in o.data.loop_triangles:tris.append(tuple(v+i for i in t.vertices));owners.append(o.name)
 assert len(tris)==191312
 tree=BVHTree.FromPolygons(verts,tris,all_triangles=True)
 eye=Vector(pose['blenderEyeM']);f=Vector(pose['blenderForward']).normalized();up=Vector(pose['blenderUp']).normalized();r=f.cross(up).normalized();hf=math.tan(math.radians(pose['lens']['horizontalFovDeg'])/2);vf=math.tan(math.radians(pose['lens']['verticalFovDeg'])/2)
 xy=np.zeros((360,640,2),np.float64);top=np.zeros((360,640),bool);maxHeight=0.;maxDrift=0.;bad=[]
 for y,x in zip(*np.where(z['sidewalk'])):
  d=(f+r*((x+.5)/320-1)*hf+up*(1-(y+.5)/180)*vf).normalized();p,n,j,t=tree.ray_cast(eye,d,1000)
  expect=eye+d*((-.160-eye[2])/d[2]);ok=p is not None and owners[j]=='CINE48_SITE3_sidewalk' and n[2]>.9 and abs(p[2]+.160)<=2e-5 and (p-expect).length<=2e-5
  if not ok:bad.append([int(x),int(y),owners[j]if j is not None else None,list(p)if p is not None else None]);continue
  top[y,x]=True;xy[y,x]=[(p[0]+19.5)/1.25,(-p[1]-5.75)/1.25];maxHeight=max(maxHeight,abs(p[2]+.160));maxDrift=max(maxDrift,(p-expect).length)
 x=xy[:,:,0];y=xy[:,:,1];ix=np.floor(x).astype(int);iy=np.floor(y).astype(int);dist=np.min(np.stack([x%1,1-x%1,y%1,1-y%1]),axis=0)
 interior=top&(dist>.12);arr={'sidewalk':z['sidewalk'],'top':top,'jointDistanceM':dist*1.25,'cellX':ix,'cellY':iy};counts={};g={'allPureTopRays':not bad and int(top.sum())==8291,'groupCount':len(S['groups'])==21,'adjacentPairs':len(S['pairs'])==14}
 for q in S['groups']:
  a,b=q['ij'];k=f'group-{a}-{b}';sel=interior&(ix==a)&(iy==b);arr[k]=sel;counts[k]=int(sel.sum());g[k]=counts[k]==q['count'] and counts[k]>=30
 for k in ['glyph','band','door','glazing','side','street','entrance-approach']:arr[k]=z[k];g[k]=int(z[k].sum())>=30
 for k in ['doorframe','windowframe']:
  sel=cats==m['categoryCodes'][k];t=sel.copy();t[1:-1,1:-1]&=sel[1:-1,:-2]&sel[1:-1,2:]&sel[:-2,1:-1]&sel[2:,1:-1]&(ids[1:-1,1:-1]==ids[1:-1,:-2])&(ids[1:-1,1:-1]==ids[1:-1,2:])&(ids[1:-1,1:-1]==ids[:-2,1:-1])&(ids[1:-1,1:-1]==ids[2:,1:-1]);t[[0,-1]]=False;t[:,[0,-1]]=False;arr[k]=t;g[k]=int(t.sum())>=30
 for k in ['sign','door','glass','road']:arr['edge-'+k]=z['edge-'+k];g['edge-'+k]=len(z['edge-'+k])>=30
 np.savez_compressed(out/'pave-masks.npz',**arr);g={k:bool(v)for k,v in g.items()};rec={'terminal':'PASS_PAVE1_SOURCE_MASKS'if all(g.values())else'HOLD_PAVE1_SOURCE_MASKS','gates':g,'counts':counts,'topRays':int(top.sum()),'badRays':bad,'maxHeightM':maxHeight,'maxPlanarDriftM':maxDrift,'groups':S['groups'],'pairs':S['pairs'],'paveMaskSHA':hashlib.sha256((out/'pave-masks.npz').read_bytes()).hexdigest(),'scope':'native actual direct-hit top sidewalk, source-specific world-coordinate cell mask; no image-based selection'}
 (out/'pave-mask-receipt.json').write_text(json.dumps(rec,indent=2)+'\n');assert all(g.values()),rec['terminal']+str([k for k,v in g.items()if not v]);return rec
