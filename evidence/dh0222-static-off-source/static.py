"""DH0222 black 2m bare non-earth Shopline track, source nominal cross section with approximate nonfunctional internal/fastener geometry."""
import math,collections
def ext(p,z0,z1):
 n=len(p);v=[(x,y,z)for z in (z0,z1)for x,y in p];f=[]
 for i in range(n):
  j=(i+1)%n;f.extend(((i,j,j+n),(i,j+n,i+n)))
 for i in range(1,n-1):f.extend(((0,i+1,i),(n,n+i,n+i+1)))
 return v,f
def box(x0,x1,y0,y1,z0,z1):return ext([(x0,y0),(x1,y0),(x1,y1),(x0,y1)],z0,z1)
def ring_patch(cx,half_x,half_y,z0,z1,n,key):
 # Source Ø5 round holes; center daruma slot callout4.5 and 10mm drawing, bulb/cap dimensions and direction authored.
 # Outer patch exactly tiles rectangle, radial ring has closed true mesh hole. No engineering tolerances.
 ang=sorted(set(round(math.atan2(y,x)%(2*math.pi),12)for x in (-half_x,half_x)for y in (-half_y,half_y))|set(round(2*math.pi*i/n,12)for i in range(n)))
 outer=[];inner=[]
 for a in ang:
  dx,dy=math.cos(a),math.sin(a);t=min(half_x/abs(dx)if abs(dx)>1e-10 else 1e9,half_y/abs(dy)if abs(dy)>1e-10 else 1e9)
  x=max(-half_x,min(half_x,t*dx));y=max(-half_y,min(half_y,t*dy))
  if abs(abs(x)-half_x)<1e-8:x=math.copysign(half_x,x)
  if abs(abs(y)-half_y)<1e-8:y=math.copysign(half_y,y)
  outer.append((cx+x,y))
  r=3.5 if key else 2.5
  if key and dx>1e-10:
   # Union of approximate circular head, rectangular throat, rounded termination.
   r=max(r,min(7.75/dx,2.25/abs(dy)if abs(dy)>1e-10 else 1e9))
   discr=2.25**2-(7.75*dy)**2
   if discr>=0:r=max(r,7.75*dx+math.sqrt(discr))
  assert r<t
  inner.append((cx+r*dx,r*dy))
 m=len(ang);v=[(x,y,z)for z in (z0,z1)for p in (outer,inner)for x,y in p];f=[]
 for i in range(m):
  j=(i+1)%m
  f.extend(((i,j,j+2*m),(i,j+2*m,i+2*m),(i+m,j+m,j),(i+m,j,i),(i+2*m,j+2*m,j+3*m),(i+2*m,j+3*m,i+3*m),(i+m,i+3*m,j+3*m),(i+m,j+3*m,j+m)))
 return v,f
def groups(lod):
 out=[]
 def b(role,name,*p):out.append((role,name,box(*p)))
 P='black_pvc_sheath_approx';G='steel_core_cutface_approx';C='copper_visible_strips_approx'
 # Bare body L2000/W33/H19 incl marked side extension. Unmarked H17. Bottom slot14 outer PVC /18 core as drawing; wall thickness approximate.
 # Three mounting holes at source 250/1000/1750 from end, truthfully open through both top layers. No screws or mount.
 n={'near':32,'mid':16,'far':4}[lod]
 for role,hy,z0,z1 in ([(P,16.5,16,19)] if lod=='far' else [(P,16.5,17,19),(G,15.6,16,17)]):
  prev=-1000
  for i,cx in enumerate((-750,0,750)):
   b(role,f'roof_slab_{i}',prev,cx-12,-hy,hy,z0,z1)
   out.append((role,f'roof_hole_{i}',ring_patch(cx,12,hy,z0,z1,n,i==1)))
   prev=cx+12
  b(role,'roof_end_slab',prev,1000,-hy,hy,z0,z1)
 for sign in (-1,1):
  p=str(sign)
  def yy(lo,hi):return (lo,hi)if sign==1 else (-hi,-lo)
  b(P,'outer_side_'+p,-1000,1000,*yy(15.6,16.5),2,16 if lod=='far' else 17)
  b(P,'slot_lip_14_'+p,-1000,1000,*yy(7,15.6),2,3.8)
  b(G,'core_side_'+p,-1000,1000,*yy(14.8,15.6),4.8,16)
  b(G,'core_lip_18_'+p,-1000,1000,*yy(9,15.6),3.8,4.8)
  b(P,'inner_insulator_'+p,-1000,1000,*yy(12.3,14.8),5,13)
  b(C,'visible_strip_'+p,-1000,1000,*yy(11.5,12.3),8,10)
 b(P,'marked_side_surrogate',-1000,1000,14.7,16.3,0,2)
 return out
def combine(lod):
 out={}
 for role,name,(v,f)in groups(lod):
  if role not in out:out[role]=([],[])
  a,b=out[role];i=len(a);a.extend(v);b.extend(tuple(k+i for k in q)for q in f)
 return out
def check(lod):
 result=[];allv=[];boxes=[]
 for role,name,(v,f)in groups(lod):
  e=collections.Counter();ed=collections.Counter();vol=[];minA=1e9;ref=tuple(sum(p[i]for p in v)/len(v)for i in range(3))
  for a,b,c in f:
   for i,j in ((a,b),(b,c),(c,a)):e[tuple(sorted((i,j)))]+=1;ed[(i,j)]+=1
   p,q,r=[tuple(v[j][k]-ref[k]for k in range(3))for j in (a,b,c)];u=[q[k]-p[k]for k in range(3)];w=[r[k]-p[k]for k in range(3)];cr=(u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]);minA=min(minA,math.hypot(*cr)/2)
   vol.append(sum(p[i]*(q[(i+1)%3]*r[(i+2)%3]-q[(i+2)%3]*r[(i+1)%3])for i in range(3))/6)
  assert all(n==2 for n in e.values()) and all(ed[(i,j)]==ed[(j,i)]==1 for i,j in e) and minA>0 and math.fsum(vol)>0,(name,math.fsum(vol),minA)
  lo=[min(p[k]for p in v)for k in range(3)];hi=[max(p[k]for p in v)for k in range(3)]
  for other,a,b in boxes:assert not all(min(x,y)-max(u,w)>1e-8 for u,x,w,y in zip(lo,hi,a,b)),(name,other)
  boxes.append((name,lo,hi))
  allv+=v;result.append(dict(role=role,name=name,triangles=len(f),boundsMM=[lo,hi],minimumAreaMM2=minA,signedVolumeMM3=math.fsum(vol)))
 lo=[min(p[k]for p in allv)for k in range(3)];hi=[max(p[k]for p in allv)for k in range(3)]
 assert [hi[k]-lo[k]for k in range(3)]==[2000,33,19]
 body=[p for r,n,(v,f)in groups(lod)if n!='marked_side_surrogate'for p in v]
 assert [max(p[k]for p in body)-min(p[k]for p in body)for k in range(3)]==[2000,33,17]
 c=combine(lod);triangles=sum(len(f)for v,f in c.values());assert triangles<={'near':12000,'mid':3000,'far':500}[lod] and len(c)==3,(lod,triangles)
 return dict(lod=lod,triangles=triangles,draws=3,closedComponents=len(result),boundsMM=[lo,hi],unmarkedBodyLWHmm=[2000,33,17],groups=result,scope='DH0222 bare nominal source, slot widths source; approximate layer thickness/contacts/marker/keyhole geometry; no rail fit or mounting')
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
def check_rays(lod):
 P='black_pvc_sheath_approx';G='steel_core_cutface_approx';C='copper_visible_strips_approx'
 roof=P if lod=='far'else G
 checks=[('top',(-600,0,25),(0,0,-1),P,6),('open_slot',(-600,0,-5),(0,0,1),roof,21),
 ('slot_inner_L',(-600,-6.99,-5),(0,0,1),roof,21),('slot_inner_R',(-600,6.99,-5),(0,0,1),roof,21),
 ('slot_lip_L',(-600,-7.01,-5),(0,0,1),P,7),('slot_lip_R',(-600,7.01,-5),(0,0,1),P,7),
 ('unmarked_bottom',(-600,-15,-5),(0,0,1),P,7),('marked_bottom',(-600,15,-5),(0,0,1),P,5),
 ('left_outer',(-600,-25,10),(0,1,0),P,8.5),('right_outer',(-600,25,10),(0,-1,0),P,8.5),
 ('inside_copper_L',(-600,0,9),(0,-1,0),C,11.5),('inside_copper_R',(-600,0,9),(0,1,0),C,11.5),
 ('cut_end_roof',(-1010,0,18),(1,0,0),P,10),('cut_end_core_L',(-1010,-15.2,12),(1,0,0),G,10)]
 # True holes; outside round nominal5 boundary top PVC hit, inner center and cardinal2.4mm checks remain clear.
 for x in (-750,750):checks.append((f'hole_outer_{x}',(x,2.6,25),(0,0,-1),P,6))
 clear=[((x,0,25),(0,0,-1))for x in (-750,0,750,8)]+[((x,2.4,25),(0,0,-1))for x in (-750,750)]+[((-1010,0,9),(1,0,0)),((1001,0,25),(0,0,-1)),((0,17,25),(0,0,-1))]
 return checks,clear

import json
out=[]
for lod in ('near','mid','far'):
 T=[(role,*[v[i]for i in f]) for role,name,(v,faces)in groups(lod)for f in faces]
 checks,clear=check_rays(lod);rr=[]
 for name,o,direction,role,dist in checks:
  z=first(T,o,direction);assert z and z[1]==role and abs(z[0]-dist)<.0001,(lod,name,z,dist)
  rr.append(dict(name=name,firstRole=z[1],distanceMM=z[0]))
 for o,d in clear:assert first(T,o,d) is None
 q=check(lod);q['rays']=rr;q['clearRays']=len(clear);out.append(q)
print(json.dumps(dict(terminal='PASS_STATIC_DH0222_NOMINAL_BARE_OFF_SOURCE_ONLY',results=out),indent=2))
