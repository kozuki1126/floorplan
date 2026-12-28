"""NTS00207B LE1 source head phi75 x149 horizontal static OFF, approximate nonfunctional mounting and optic geometry."""
import math,collections
def ext(p,z0,z1):
 n=len(p);v=[(x,y,z)for z in (z0,z1)for x,y in p];f=[]
 for i in range(n):
  j=(i+1)%n;f.extend(((i,j,j+n),(i,j+n,i+n)))
 for i in range(1,n-1):f.extend(((0,i+1,i),(n,n+i,n+i+1)))
 return v,f
def box(x0,x1,y0,y1,z0,z1):return ext([(x0,y0),(x1,y0),(x1,y1),(x0,y1)],z0,z1)
def disk_z(r,z0,z1,n):return ext([(r*math.cos(2*math.pi*i/n),r*math.sin(2*math.pi*i/n))for i in range(n)],z0,z1)
def disk_x(r,x0,x1,n):
 v,f=disk_z(r,x0,x1,n);return [(z,x,y+37.5)for x,y,z in v],f
def tube_x(ro,ri0,ri1,x0,x1,n):
 # CCW in Y/Z viewed from +X; ring true aperture, inner taper approximate.
 v=[]
 for x,ri in ((x0,ri0),(x1,ri1)):
  for r in (ro,ri):
   v.extend((x,r*math.cos(2*math.pi*i/n),37.5+r*math.sin(2*math.pi*i/n))for i in range(n))
 f=[]
 for i in range(n):
  j=(i+1)%n
  f.extend(((i,j,j+2*n),(i,j+2*n,i+2*n),(i+n,j+n,j),(i+n,j,i),(i+2*n,j+2*n,j+3*n),(i+2*n,j+3*n,i+3*n),(i+n,i+3*n,j+3*n),(i+n,j+3*n,j+n)))
 return v,f
def groups(lod):
 n={'near':48,'mid':24,'far':8}[lod];out=[]
 H='black_diecast_shell_arm_approx';R='black_pbt_rotor_approx';P='black_pc_plug_approx';O='transparent_acrylic_off_proxy';L='inactive_lens_reflector_proxy'
 # All circular body elements use common phi75 exact nominal. Two shade sections and front rotor are visible but actual axial seam/inner diameters unmeasured.
 # source horizontal head front relative to construction axis -118, rear+31, center FL37.5. Lower dashed drawing reference FL138.5, pivot marker FL59.5 (not a real hinge).
 out += [(R,'front_rotor_ring',tube_x(37.5,32,33.5,-118,-111.5,n)),
         (H,'front_shade',tube_x(37.5,33.5,33,-111.5,-70.2,n)),
         (H,'rear_shade',tube_x(37.5,33,33,-70,29.5,n)),
         (H,'rear_cap',disk_x(37.5,29.5,31,n))]
 # Authored inactive acrylic disk and soft lens reflector; actual source lens profile/diameter/optical surfaces unknown. No emitted light.
 out += [(O,'inactive_acrylic_panel',disk_x(31.2,-114,-112.8,n)),
         (L,'inactive_lens_proxy',disk_x(27.8,-110,-106,n)),
         (L,'inactive_reflector_annulus',tube_x(31.2,28.4,28.4,-111,-105.8,n))]
 # Support arm proxy tangent to top shell at FL75; source width/depth/seat/real pivot unverified. No device dynamics.
 out += [(H,'support_arm_proxy',box(-10.5,10.5,-6.5,6.5,75,102.5)),
         (P,'plug_black_envelope',disk_z(16,102.5,138.5,n)),
         (P,'plug_top_projection_proxy',box(-10,10,-8,8,138.5,144.5))]
 return out
def combine(lod):
 out={}
 for role,name,(v,f)in groups(lod):
  if role not in out:out[role]=([],[])
  a,b=out[role];i=len(a);a.extend(v);b.extend(tuple(k+i for k in q)for q in f)
 return out
def check(lod):
 result=[];allv=[];boxes=[];nested=[];partData={name:v for role,name,(v,f)in groups(lod)}
 allowed={frozenset(('inactive_acrylic_panel','front_rotor_ring')):('inactive_acrylic_panel','front_rotor_ring',31.2,32),frozenset(('inactive_lens_proxy','front_shade')):('inactive_lens_proxy','front_shade',27.8,33),frozenset(('inactive_lens_proxy','inactive_reflector_annulus')):('inactive_lens_proxy','inactive_reflector_annulus',27.8,28.4),frozenset(('inactive_reflector_annulus','front_shade')):('inactive_reflector_annulus','front_shade',31.2,33)}
 for role,name,(v,f)in groups(lod):
  e=collections.Counter();ed=collections.Counter();vol=[];minA=1e9;ref=tuple(sum(p[i]for p in v)/len(v)for i in range(3))
  for a,b,c in f:
   for i,j in ((a,b),(b,c),(c,a)):e[tuple(sorted((i,j)))]+=1;ed[(i,j)]+=1
   p,q,r=[tuple(v[j][k]-ref[k]for k in range(3))for j in (a,b,c)];u=[q[k]-p[k]for k in range(3)];w=[r[k]-p[k]for k in range(3)];cr=(u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]);minA=min(minA,math.hypot(*cr)/2)
   vol.append(sum(p[i]*(q[(i+1)%3]*r[(i+2)%3]-q[(i+2)%3]*r[(i+1)%3])for i in range(3))/6)
  assert all(n==2 for n in e.values()) and all(ed[(i,j)]==ed[(j,i)]==1 for i,j in e) and minA>0 and math.fsum(vol)>0,(name,math.fsum(vol),minA)
  lo=[min(p[k]for p in v)for k in range(3)];hi=[max(p[k]for p in v)for k in range(3)]
  for other,a,b in boxes:
   if all(min(x,y)-max(u,w)>1e-8 for u,x,w,y in zip(lo,hi,a,b)):
    key=frozenset((name,other));assert key in allowed,(name,other);innerPart,outerPart,outer,inner=allowed[key];assert outer<inner
    radius=lambda p:math.hypot(p[1],p[2]-37.5)
    assert abs(max(map(radius,partData[innerPart]))-outer)<1e-8 and abs(min(map(radius,partData[outerPart]))-inner)<1e-8
    angles=lambda vs:{round(math.atan2(p[2]-37.5,p[1]),8)for p in vs if radius(p)>1e-8}
    assert angles(partData[innerPart])==angles(partData[outerPart])
    # Concentric same-angle polygon cross sections: homothetic centerlines maintain positive clearance at every azimuth, not overlapping material.
    nested.append(dict(parts=sorted(key),outerRadiusMM=outer,minimumContainingInnerRadiusMM=inner,sameAnglePolygonGapMM=(inner-outer)*math.cos(math.pi/{'near':48,'mid':24,'far':8}[lod])))
  boxes.append((name,lo,hi))
  allv+=v;result.append(dict(role=role,name=name,triangles=len(f),boundsMM=[lo,hi],minimumAreaMM2=minA,signedVolumeMM3=math.fsum(vol)))
 lo=[min(p[k]for p in allv)for k in range(3)];hi=[max(p[k]for p in allv)for k in range(3)]
 assert [hi[k]-lo[k]for k in range(3)]==[149,75,144.5]
 body=[p for r,n,(v,f)in groups(lod)if n not in ('support_arm_proxy','plug_black_envelope','plug_top_projection_proxy')for p in v]
 assert [max(p[k]for p in body)-min(p[k]for p in body)for k in range(3)]==[149,75,75]
 assert len(nested)==4
 plug=[p for role,name,(v,f)in groups(lod)if role=='black_pc_plug_approx'for p in v];assert max(p[1]for p in plug)-min(p[1]for p in plug)==32
 assert abs(138.5-37.5-101)<1e-9 and abs(138.5-59.5-79)<1e-9 and abs(lo[0]+118)<1e-9
 c=combine(lod);triangles=sum(len(f)for v,f in c.values());assert triangles<={'near':12000,'mid':3000,'far':500}[lod] and len(c)==5,(lod,triangles)
 return dict(lod=lod,triangles=triangles,draws=5,closedComponents=len(result),boundsMM=[lo,hi],headLWDHmm=[149,75,75],sourceDrawingDatumFLmm=138.5,sourcePivotMarkerFLmm=59.5,sourceArmConstructionXmm=0,sourcePlugWidthMM=32,modeledOverallHeightMM=144.5,groups=result,concentricNestedAabbPairs=nested,scope='NTS00207B LE1 source head phi75×149, axis relationship and plug width32, approximate arm/plug top/optic; not installed envelope or operational pivot')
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
 H='black_diecast_shell_arm_approx';R='black_pbt_rotor_approx';P='black_pc_plug_approx';O='transparent_acrylic_off_proxy';L='inactive_lens_reflector_proxy'
 checks=[('inactive_panel_center',(-130,0,37.5),(1,0,0),O,16),('rotor_rim',(-130,36,37.5),(1,0,0),R,12),
 ('internal_lens',(-112.5,0,37.5),(1,0,0),L,2.5),('reflector_ring',(-112.5,29.6,37.5),(1,0,0),L,1.5),
 ('front_shade_L',(-100,-50,37.5),(0,1,0),H,12.5),('front_shade_R',(-100,50,37.5),(0,-1,0),H,12.5),
 ('rear_shade_L',(-10,-50,37.5),(0,1,0),H,12.5),('rear_shade_R',(-10,50,37.5),(0,-1,0),H,12.5),
 ('head_top',(-50,0,89),(0,0,-1),H,14),('head_bottom',(-50,0,-10),(0,0,1),H,10),
 ('rear_cap',(45,0,37.5),(-1,0,0),H,14),('arm',(-30,0,90),(1,0,0),H,19.5),
 ('plug_width_L',(0,-25,120),(0,1,0),P,9),('plug_width_R',(0,25,120),(0,-1,0),P,9),
 ('plug_top_proxy',(0,0,155),(0,0,-1),P,10.5)]
 clear=[((-100,38,-5),(0,0,1)),((-119,0,-5),(0,0,1)),((-100,-50,-1),(0,1,0))]
 return checks,clear

import json
out=[]
for lod in ('near','mid','far'):
 T=[(role,*[v[i]for i in f]) for role,name,(v,faces)in groups(lod)for f in faces]
 checks,clear=check_rays(lod);rays=[]
 for name,o,direction,role,dist in checks:
  z=first(T,o,direction);assert z and z[1]==role and abs(z[0]-dist)<.0001,(lod,name,z,dist)
  rays.append(dict(name=name,firstRole=z[1],distanceMM=z[0]))
 for o,d in clear:assert first(T,o,d) is None
 q=check(lod);q['rays']=rays;q['clearRays']=len(clear);out.append(q)
print(json.dumps(dict(terminal='PASS_STATIC_NTS00207B_LE1_HORIZONTAL_OFF_SOURCE_ONLY',results=out),indent=2))
