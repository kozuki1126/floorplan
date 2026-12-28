from geometry import mesh,check,ROLE

def key(p):return tuple(round(x,5)for x in p)
def tri(p):
 a,b,c=map(key,p);return min((a,b,c),(b,c,a),(c,a,b))
def cross(a,b):return(a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def sub(a,b):return tuple(x-y for x,y in zip(a,b))
def dot(a,b):return sum(x*y for x,y in zip(a,b))
def first(T,o,d):
 hits=[]
 for role,a,b,c in T:
  e1=sub(b,a);e2=sub(c,a);h=cross(d,e2);det=dot(e1,h)
  if abs(det)<1e-9:continue
  inv=1/det;s=sub(o,a);u=dot(s,h)*inv;q=cross(s,e1);v=dot(d,q)*inv;t=dot(e2,q)*inv
  if u>=-1e-8 and v>=-1e-8 and u+v<=1+1e-8 and t>=0:hits.append((t,role))
 return min(hits)if hits else None

import json
out=[]
for lod in ('near','mid','far'):
 p,f,n=mesh(lod);T=[(ROLE,*[p[i]for i in face])for face in f]
 tests=[('side_X',(50,0,60),(-1,0,0),17),('side_Y',(0,-50,60),(0,1,0),17),('inert_top',(0,0,130),(0,0,-1),9.2),('closed_bottom',(0,0,-10),(0,0,1),11.2),('top_rim',(30.7,0,130),(0,0,-1),8)]
 hits=[]
 for name,o,d,e in tests:
  h=first(T,o,d);assert h and h[1]==ROLE and abs(h[0]-e)<.0001,(lod,name,h,e);hits.append(dict(name=name,distanceMM=h[0]))
 clear=[((34,0,-5),(0,0,1)),((0,34,-5),(0,0,1)),((50,0,123),(-1,0,0))];assert all(first(T,o,d)is None for o,d in clear)
 out.append(dict(check(lod),roleRays=hits,outsideRaysClear=len(clear)))
print(json.dumps(out,indent=2))
