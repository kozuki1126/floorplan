"""Panasonic NNN35002B LE1 black L1200 track-only static OFF nominal reference, not a mounted system."""
import math,collections
def ext(p,z0,z1):
 n=len(p);v=[(x,y,z)for z in (z0,z1)for x,y in p];f=[]
 for i in range(n):
  j=(i+1)%n;f.extend(((i,j,j+n),(i,j+n,i+n)))
 for i in range(1,n-1):f.extend(((0,i+1,i),(n,n+i,n+i+1)))
 return v,f
def box(x0,x1,y0,y1,z0,z1):return ext([(x0,y0),(x1,y0),(x1,y1),(x0,y1)],z0,z1)
def groups(lod):
 out=[]
 def b(role,name,*p):out.append((role,name,box(*p)))
 B='black_aluminium_shell_approx';E='offblack_ASA_end_approx';O='milky_polycarbonate_off_approx';P='mount_plate_t08_reference';A='adapter_lever_envelope_approx'
 # Overall 1200×44×57 body incl ASA end caps (5mm axial length assumed). Underpanel is recessed; exact aperture and profile unknown.
 b(B,'top_shell',-595,595,-22,22,50,57)
 b(B,'side_shell_left',-595,595,-22,-14,0,50)
 b(B,'side_shell_right',-595,595,14,22,0,50)
 b(E,'left_end',-600,-595,-22,22,0,57)
 b(E,'right_end',595,600,-22,22,0,57)
 # Under-panel surrogate L1190 × W28, z1.5..4, non-emissive. These are authored approximations, not source photometric aperture.
 b(O,'off_opal_panel',-595,595,-14,14,1.5,4)
 # Drawing 140 longitudinal exclusion/end adapter zones at x±400 and 40 transverse callout; source mount plate t0.8. Plate actual shape/extent not asserted. No real interface geometry/screw holes or working lever.
 for x in (-400,400):
  b(P,f'plate_{x}',x-70,x+70,-20,20,57,57.8)
  if lod=='far':
   b(A,f'adapter_envelope_{x}',x-55,x+55,-10,10,57.8,64)
  else:
   for i,dx in enumerate((-38,38)):
    b(A,f'adapter_envelope_{x}_{i}',x+dx-18,x+dx+18,-9,9,57.8,62.8)
   b(A,f'lever_axis_proxy_{x}',x-12,x+12,-10,10,57.8,64)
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
 assert [hi[k]-lo[k]for k in range(3)]==[1200,44,64]
 body=[p for r,n,(v,f)in groups(lod)if r in ('black_aluminium_shell_approx','offblack_ASA_end_approx','milky_polycarbonate_off_approx')for p in v]
 assert [max(p[k]for p in body)-min(p[k]for p in body)for k in range(3)]==[1200,44,57]
 names={q['name']:q for q in result};zones=[]
 for x in (-400,400):
  z=names[f'plate_{x}']['boundsMM'];assert z==[[x-70,-20,57],[x+70,20,57.8]]
  zones.append(dict(centerXmm=x,nominalExclusionRangeMM=[x-70,x+70],surrogatePlateBoundsMM=z))
 c=combine(lod);triangles=sum(len(f)for v,f in c.values());assert triangles<={'near':12000,'mid':3000,'far':500}[lod] and len(c)==5,(lod,triangles)
 return dict(lod=lod,triangles=triangles,draws=5,closedComponents=len(result),boundsMM=[lo,hi],bodyLWHmm=[1200,44,57],adapterZones=zones,groups=result,scope='NNN35002B LE1 source nominal black body and full envelope, mount zone and plate thickness reference; optical aperture, profile, adapter shapes and function unknown')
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
checks=[]
for x in (-500,0,500):
 checks.extend([(f'opal_{x}',(x,0,-5),(0,0,1),'milky_polycarbonate_off_approx',6.5),(f'left_edge_{x}',(x,-18,-5),(0,0,1),'black_aluminium_shell_approx',5),(f'right_edge_{x}',(x,18,-5),(0,0,1),'black_aluminium_shell_approx',5),(f'top_body_{x}',(x,0,75),(0,0,-1),'black_aluminium_shell_approx',18),(f'side_left_{x}',(x,-30,30),(0,1,0),'black_aluminium_shell_approx',8),(f'side_right_{x}',(x,30,30),(0,-1,0),'black_aluminium_shell_approx',8)])
for x in (-400,400):
 checks.extend([(f'adapter_envelope_{x}',(x,0,75),(0,0,-1),'adapter_lever_envelope_approx',11),(f'plate_{x}',(x,18,75),(0,0,-1),'mount_plate_t08_reference',17.2)])
checks.extend([('left_end',(-610,0,30),(1,0,0),'offblack_ASA_end_approx',10),('right_end',(610,0,30),(-1,0,0),'offblack_ASA_end_approx',10)])
clear=[((0,-23,-5),(0,0,1)),((0,23,-5),(0,0,1)),((601,0,-5),(0,0,1))]

import json
out=[]
for lod in ('near','mid','far'):
 T=[(role,*[v[i]for i in f]) for role,name,(v,faces)in groups(lod)for f in faces]
 rs=[]
 for name,o,direction,role,dist in checks:
  z=first(T,o,direction);assert z and z[1]==role and abs(z[0]-dist)<.0001,(lod,name,z,dist)
  rs.append(dict(name=name,firstRole=z[1],distanceMM=z[0]))
 for o,d in clear:assert first(T,o,d) is None
 q=check(lod);q['rays']=rs;q['clearRays']=len(clear);out.append(q)
print(json.dumps(dict(terminal='PASS_STATIC_NNN35002B_LE1_NOMINAL_OFF_SOURCE_ONLY',results=out),indent=2))
