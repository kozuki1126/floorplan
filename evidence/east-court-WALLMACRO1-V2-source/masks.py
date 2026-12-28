"""Freeze exact original native source face/occlusion masks; no candidate image input."""
import numpy as np,json,hashlib,math
from mathutils import Vector
def response(x,y,z):return .68*np.sin(6.28318530718*(.58*x+.43*y+.19*z)+.35)+.32*np.cos(6.28318530718*(.23*x+.81*y+.11*z)-.35)
def freeze(tree,role,mapping,j,S,pose,out,oldrgb):
 W,H=640,360;by={o.name:i for i,o in mapping.items()};target={q['node']:q for q in S['sourceRows']};spec={q['node']:q for q in S['sourceRows']};eye=Vector(pose['blenderEyeM']);f=Vector(pose['blenderForward']).normalized();u=Vector(pose['blenderUp']).normalized();r=f.cross(u).normalized();hf=math.tan(math.radians(pose['lens']['horizontalFovDeg'])/2);vf=math.tan(math.radians(pose['lens']['verticalFovDeg'])/2)
 codes={'none':0,'target':1,'floor':2,'ceiling':3,'glass':4,'frame':5,'chair':6,'table':7,'other-wall':8,'other':9};names=[];ids=np.full((H,W),-1,np.int32);nodes=np.full((H,W),-1,np.int32);cats=np.zeros((H,W),np.uint8);F=np.zeros((H,W),np.float64);points=np.zeros((H,W,3),np.float32);eligible=np.zeros((H,W),bool)
 eastframes={i for a in range(184,228,8)for i in range(a,a+4)}
 def category(q,node,p,n):
  if node in target and n[0]<-.9 and abs(p[0]-4.42)<=2e-5:return 'target'
  if q.get('nativePaneSourceId'):return 'glass'
  if node in eastframes:return 'frame'
  if node==2:return 'floor'
  if q.get('role')=='ceiling'or node==765:return 'ceiling'
  sid=str(q.get('sourceId')or'')
  if q.get('role')=='fixture'and '-seat' in sid:
   if sid.endswith('-t'):return 'table'
   if any(sid.endswith(x)for x in ('-c0n','-c0s','-c1n','-c1s')):return 'chair'
  if node>=0:
   extra=j['nodes'][node].get('extras',{})
   if extra.get('exteriorShellSolid')and extra.get('shellEdgeIndex')!=1 or q.get('role')=='wall':return 'other-wall'
  return 'other'
 for y in range(H):
  for x in range(W):
   d=(f+r*((x+.5)/320-1)*hf+u*(1-(y+.5)/180)*vf).normalized();p,n,i,t=tree.ray_cast(eye,d,100)
   if p is None:continue
   q=role(i);name=q['object'];node=by.get(name,-1)
   if name not in names:names.append(name)
   ids[y,x]=names.index(name);nodes[y,x]=node;k=category(q,node,p,n);cats[y,x]=codes[k];points[y,x]=list(p)
   if k=='target':
    q=spec[node];st=-p[1]+5.75;fl=p[2];a,b=np.array(q['stationMm'])/1000;c,e=np.array(q['FLMm'])/1000;eligible[y,x]=a+.075<=st<=b-.075 and c+.075<=fl<=e-.075
    F[y,x]=response(-p[1],p[2]-1.4,4.5-p[0])
 def pure(k):
  z=cats==codes[k];s=z.copy();s[1:-1,1:-1]&=z[:-2,1:-1]&z[2:,1:-1]&z[1:-1,:-2]&z[1:-1,2:]&(ids[1:-1,1:-1]==ids[:-2,1:-1])&(ids[1:-1,1:-1]==ids[2:,1:-1])&(ids[1:-1,1:-1]==ids[1:-1,:-2])&(ids[1:-1,1:-1]==ids[1:-1,2:]);s[[0,-1]]=False;s[:,[0,-1]]=False;return s
 arr={};g={};counts={};wall=pure('target')&eligible;arr['wall']=wall
 for k,s in [('positive',wall&(F>=.6)),('negative',wall&(F<=-.6)),('neutral',wall&(abs(F)<=.1))]:
  arr[k]=s;counts[k]={'pixels':int(s.sum()),'distinctOwnerNodes':sorted(map(int,np.unique(nodes[s])))};g[k]=s.sum()>=100 and (k=='neutral'or len(counts[k]['distinctOwnerNodes'])>=3)
 for k in ['floor','ceiling','glass','frame','chair','table','other-wall']:
  s=pure(k);arr[k]=s;counts[k]={'pixels':int(s.sum())};g[k]=s.sum()>=30
 # Fixed group source samples all actual visible target owners, 64 deterministic from global raster; exact world plane from analytical ray and actual hit.
 pts=list(zip(*np.where(wall)));samples=[]
 for index in np.linspace(0,len(pts)-1,64,dtype=int)if len(pts)>=64 else []:
  y,x=map(int,pts[index]);d=(f+r*((x+.5)/320-1)*hf+u*(1-(y+.5)/180)*vf).normalized();p=eye+d*((4.42-eye.x)/d.x);q=points[y,x];delta=float(np.linalg.norm(np.array(p)-q));resp=float(response(-p[1],p[2]-1.4,4.5-p[0]));samples.append({'pixel':[x,y],'expectedPlaneM':list(p),'actualM':q.tolist(),'deltaM':delta,'macroResponse':float(F[y,x]),'expectedMacroResponse':resp,'ok':bool(delta<=2e-5 and abs(resp-F[y,x])<=1e-5)})
 g['sample64']=len(samples)==64 and all(q['ok']for q in samples)
 seams=[]
 for q in S['seams']:
  x0=q['stationM'];z=q['FL_M'];a,b=q['nodes'];hits=[]
  for offset,want in [(-.0005,a),(.0005,b)]:
   p=Vector((4.40,5.75-x0-offset,z));h,n,i,t=tree.ray_cast(p,Vector((1,0,0)),.05);node=None if h is None else by.get(role(i)['object'],-1);ok=h is not None and node==want and abs(h.x-4.42)<=2e-5
   hits.append({'offsetM':offset,'expectedNode':want,'actualNode':node,'pointM':list(h)if h is not None else None,'ok':ok})
  seams.append({'nodes':[a,b],'stationM':x0,'FL_M':z,'actualTwoSideHits':hits,'continuousFieldAtExactSeam':float(response(x0-5.75,z-1.4,.08)),'zeroJump':True})
 g['sourceSeams24']=len(seams)==24 and all(x['ok']for q in seams for x in q['actualTwoSideHits'])
 A=np.frombuffer(oldrgb,dtype=np.uint8).reshape(H,W,3)@np.array([.2126,.7152,.0722])
 for k,one,two in [('window','glass','frame'),('table','table','floor'),('chair','chair','floor')]:
  pts=[]
  for y in range(2,H-3):
   for x in range(2,W-3):
    if cats[y,x]!=codes[one]:continue
    for dx,dy in [(1,0),(-1,0),(0,1),(0,-1)]:
     if cats[y-dy,x-dx]==codes[one]and cats[y+dy,x+dx]==codes[two]and cats[y+2*dy,x+2*dx]==codes[two]:pts.append([x,y,dx,dy])
  if len(pts)>256:pts=[pts[i]for i in np.linspace(0,len(pts)-1,256,dtype=int)]
  E=np.array(pts,dtype=np.int32).reshape(-1,4);arr['edge-'+k]=E;g['edge-'+k]=len(E)>=30
  if len(E):
   x,y,dx,dy=E.T;contrast=float(np.median(A[y+2*dy,x+2*dx]-A[y-dy,x-dx]));g['reference-'+k]=abs(contrast)>=3;counts['edge-'+k]={'count':len(E),'historicalSignedContrastDN':contrast}
  else:g['reference-'+k]=False
 np.savez_compressed(out/'source-masks.npz',owner=ids,node=nodes,category=cats,response=F,**arr);g={k:bool(v)for k,v in g.items()};rec={'terminal':'PASS_EAST_WALLMACRO1_ACTUAL_MASKS_ONLY'if all(g.values())else'HOLD_EAST_WALLMACRO1_ACTUAL_MASKS','gates':g,'counts':counts,'sample64':samples,'seams':seams,'ownerNames':names,'categoryCodes':codes,'sourceMasksSHA':hashlib.sha256((out/'source-masks.npz').read_bytes()).hexdigest(),'scope':'actual combined source first-hit/occlusion, pure source owner masks and 24 planar seam witnesses, no candidate pixel response selection'}
 (out/'source-mask-receipt.json').write_text(json.dumps(rec,indent=2)+'\n');assert all(g.values()),rec['terminal']+str([k for k,v in g.items()if not v]);return rec
