import numpy as np, math,json,hashlib
from mathutils import Vector
from mathutils.bvhtree import BVHTree
def freeze(imported,context,base,pose,out,S,lineage):
 z=np.load(out/'source-masks.npz');m=json.loads((out/'source-mask-receipt.json').read_text());ids=z['owner'];cats=z['category'];rows=m['ownerRows'];names=[q['object']for q in S['leafSource']]
 def tree(objects):
  verts=[];tris=[];owners=[];roster=[]
  for o in objects:
   if o.type!='MESH':continue
   v=len(verts);verts.extend(tuple(o.matrix_world@p.co)for p in o.data.vertices);o.data.calc_loop_triangles();roster.append(o.name)
   for t in o.data.loop_triangles:tris.append(tuple(v+i for i in t.vertices));owners.append(len(roster)-1)
  return BVHTree.FromPolygons(verts,tris,all_triangles=True),owners,roster,len(tris)
 full=tree(imported+context);behind=tree([o for o in imported if o.name not in names]);assert full[3]==191312
 by={q['nodeIndex']:q['object']for q in json.loads(lineage.read_text())['rows']}
 eye=Vector(pose['blenderEyeM']);f=Vector(pose['blenderForward']).normalized();up=Vector(pose['blenderUp']).normalized();r=f.cross(up).normalized();hf=math.tan(math.radians(pose['lens']['horizontalFovDeg'])/2);vf=math.tan(math.radians(pose['lens']['verticalFovDeg'])/2)
 def direction(x,y):return (f+r*((x+.5)/320-1)*hf+up*(1-(y+.5)/180)*vf).normalized()
 def hit(tr,d):
  p,n,j,t=tr[0].ray_cast(eye,d,1000);return None if p is None else (tr[1][j],tr[2][tr[1][j]],p,t)
 def V(p):return Vector((p[0],-p[2],p[1]))
 checks=[]
 for q in S['rays']:
  x,y=q['pixelXY'];d=direction(x,y);a=hit(full,d);b=hit(behind,d);A=q['sourceFirstHit'];B=q['geometricBehindLeafOnlyExcluded']
  ok=all(h is not None and h[1]==by[e['node']] and (h[2]-V(e['pointM'])).length<=2e-5 and abs(h[3]-e['distanceM'])<=2e-5 for h,e in [(a,A),(b,B)])
  checks.append({'xy':[x,y],'ok':ok,'actual':[[h[1],list(h[2]),h[3]]if h else None for h in [a,b]],'raw':q})
 arr={};g={'fixed64SourceBehindRays':len(checks)==64 and all(q['ok']for q in checks)};counts={};bi=np.full(ids.shape,-1,np.int32)
 def pure(k):
  sel=(cats==m['categoryCodes'][k]);t=sel.copy();t[1:-1,1:-1]&=sel[1:-1,:-2]&sel[1:-1,2:]&sel[:-2,1:-1]&sel[2:,1:-1]&(ids[1:-1,1:-1]==ids[1:-1,:-2])&(ids[1:-1,1:-1]==ids[1:-1,2:])&(ids[1:-1,1:-1]==ids[:-2,1:-1])&(ids[1:-1,1:-1]==ids[2:,1:-1]);t[[0,-1]]=False;t[:,[0,-1]]=False;return t
 for i,name in enumerate(names):
  sel=z['door']&np.isin(ids,[j for j,row in enumerate(rows)if row[0]==name]);arr['leaf'+str(i)]=sel;counts['leaf'+str(i)]=int(sel.sum());g['leaf'+str(i)]=sel.sum()>=1000
  for y,x in zip(*np.where(sel)):
   h=hit(behind,direction(x,y))
   if h:bi[y,x]=h[0]
 for k in ['doorframe','windowframe']:
  sel=pure(k);arr[k]=sel;counts[k]=int(sel.sum());g[k]=sel.sum()>=30
 for k in ['glyph','band','glazing','side','street','sidewalk','entrance-approach']:arr[k]=z[k];counts[k]=int(z[k].sum());g[k]=z[k].sum()>=30
 for k in ['sign','glass','road']:arr['edge-'+k]=z['edge-'+k]
 # Exact same leaf/source pixel adjacency, horizontal or vertical, balance direction by matching count separately.
 edge=[];control=[]
 for dx,dy in [(1,0),(0,1)]:
  E=[];C=[]
  for i in range(2):
   s=arr['leaf'+str(i)]
   for y,x in zip(*np.where(s)):
    if y+dy>=360 or x+dx>=640 or not s[y+dy,x+dx]or min(bi[y,x],bi[y+dy,x+dx])<0:continue
    (E if bi[y,x]!=bi[y+dy,x+dx]else C).append([x,y,dx,dy])
  n=min(len(E),len(C))
  for a,t in [(E,edge),(C,control)]:
   if n:t.extend(a[j]for j in np.linspace(0,len(a)-1,n,dtype=int))
 arr.update(boundary=np.array(edge,dtype=np.int32).reshape(-1,4),sameOwner=np.array(control,dtype=np.int32).reshape(-1,4),behindOwner=bi)
 counts.update(boundary=len(edge),sameOwner=len(control),behind=int((bi>=0).sum()));g.update(boundary=len(edge)>=30,sameOwner=len(control)>=30,behind=counts['behind']>=32)
 np.savez_compressed(out/'entry-masks.npz',**arr);g={k:bool(v)for k,v in g.items()};rec={'terminal':'PASS_ENTRY_SOURCE_MASKS'if all(g.values())else'HOLD_ENTRY_SOURCE_MASKS','gates':g,'counts':counts,'rays':checks,'behindRoster':behind[2],'entryMaskSHA':hashlib.sha256((out/'entry-masks.npz').read_bytes()).hexdigest(),'scope':'geometry-only source oracle excludes exactly two leaf meshes, never hides source for rendering'}
 (out/'entry-mask-receipt.json').write_text(json.dumps(rec,indent=2)+'\n');assert all(g.values()),rec['terminal']+str([k for k,v in g.items()if not v]);return rec
