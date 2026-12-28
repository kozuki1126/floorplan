"""RSC-D150KH nominal closed reference; actual stock SKU dimensions, qualitative family body image. All secondary dimensions authored. No operation/support/load claims."""
import math,collections
def extrude(p,z0,z1):
 assert z1>z0
 n=len(p);v=[(x,y,z)for z in (z0,z1)for x,y in p];f=[]
 for i in range(n):
  k=(i+1)%n;f.extend(((i,k,k+n),(i,k+n,i+n)))
 for i in range(1,n-1):f.extend(((0,i+1,i),(n,n+i,n+i+1)))
 return v,f
def box(x0,x1,y0,y1,z0,z1):return extrude([(x0,y0),(x1,y0),(x1,y1),(x0,y1)],z0,z1)
def rounded(w,d,r,n,z0,z1):
 p=[]
 for cx,cy,start in [(w/2-r,d/2-r,0),(-w/2+r,d/2-r,90),(-w/2+r,-d/2+r,180),(w/2-r,-d/2+r,270)]:
  for i in range(n+1):
   a=math.radians(start+i*90/n);p.append((cx+r*math.cos(a),cy+r*math.sin(a)))
 return extrude(p,z0,z1)
def ring(x,z,y0,y1,n,r1=9,r0=6):
 # Ring along Y, original geometry only; decorative circular handle hypothesis, no through-hole cut.
 v=[]
 for y in (y0,y1):
  for r in (r1,r0):
   v.extend((x+r*math.cos(2*math.pi*i/n),y,z-r*math.sin(2*math.pi*i/n))for i in range(n))
 f=[]
 for i in range(n):
  j=(i+1)%n
  f += [(i,j,j+2*n),(i,j+2*n,i+2*n),(i+n,j+n,j),(i+n,j,i),(i+2*n,j+2*n,j+3*n),(i+2*n,j+3*n,i+3*n),(i+n,i+3*n,j+3*n),(i+n,j+3*n,j+n)]
 return v,f
def groups(lod):
 n={'near':8,'mid':4,'far':2}[lod];h={'near':24,'mid':12,'far':8}[lod]
 return [
 ('top_light_approx','top',rounded(1500,450,14,n,794,800)),
 ('top_dark_edge_approx','edge',rounded(1500,450,14,n,775,794)),
 ('white_case_approx','side_left',box(-730,-712,-205,205,12,775)),
 ('white_case_approx','side_right',box(712,730,-205,205,12,775)),
 ('white_case_approx','rear_panel',box(-712,712,191,205,30,775)),
 ('white_case_approx','lower_deck',box(-712,712,-187,191,32,50)),
 ('white_case_approx','interior_shelf_hypothesis',box(-712,712,-171,191,350,368)),
 ('white_case_approx','bottom_track_hypothesis',box(-712,712,-205,-187,46,57)),
 ('white_case_approx','top_track_hypothesis',box(-712,712,-205,-177,760,775)),
 ('white_case_approx','foot_left_front',box(-730,-712,-201,-174,0,12)),
 ('white_case_approx','foot_left_rear',box(-730,-712,174,201,0,12)),
 ('white_case_approx','foot_right_front',box(712,730,-201,-174,0,12)),
 ('white_case_approx','foot_right_rear',box(712,730,174,201,0,12)),
 ('white_sliding_leaf_approx','left_closed_hypothesis',box(-710,8,-200,-192,57,760)),
 ('white_sliding_leaf_approx','right_closed_hypothesis',box(-8,710,-186,-178,57,760)),
 ('round_pull_metal_approx','left_pull_ring_hypothesis',ring(-675,410,-204,-200,h)),
 ('round_pull_metal_approx','right_pull_ring_hypothesis',ring(675,410,-190,-186,h)),
 ]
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
 assert [hi[k]-lo[k]for k in range(3)]==[1500,450,800]
 body=[p for r,n,(v,f)in groups(lod)if r not in ('top_light_approx','top_dark_edge_approx')for p in v]
 assert [max(p[k]for p in body)-min(p[k]for p in body)for k in range(2)]==[1460,410]
 c=combine(lod);triangles=sum(len(f)for v,f in c.values());assert triangles<={'near':12000,'mid':3000,'far':500}[lod] and len(c)==5,(lod,triangles)
 return dict(lod=lod,triangles=triangles,draws=5,closedComponents=len(result),boundsMM=[lo,hi],bodyWDmm=[1460,410],groups=result,scope='RSC-D150KH exact catalog nominal; closed leaf/shelf/foot/handle/section/finish approximate, no functional or placement claim')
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
checks=[
 ('top',(0,0,820),(0,0,-1),'top_light_approx',20),
 ('dark_edge',(0,-250,785),(0,1,0),'top_dark_edge_approx',25),
 ('left_door',(-300,-250,300),(0,1,0),'white_sliding_leaf_approx',50),
 ('right_door',(300,-250,300),(0,1,0),'white_sliding_leaf_approx',64),
 ('left_pull_ring',(-667.5,-250,410),(0,1,0),'round_pull_metal_approx',46),
 ('right_pull_ring',(682.5,-250,410),(0,1,0),'round_pull_metal_approx',60),
 ('left_pull_center',(-675,-250,410),(0,1,0),'white_sliding_leaf_approx',50),
 ('right_pull_center',(675,-250,410),(0,1,0),'white_sliding_leaf_approx',64),
 ('rear',(0,250,300),(0,-1,0),'white_case_approx',45),
 ('side',(-780,0,300),(1,0,0),'white_case_approx',50),
 ('under_deck',(0,0,-10),(0,0,1),'white_case_approx',42),
 ('left_foot',(-720,-180,-10),(0,0,1),'white_case_approx',10),
 ('right_foot',(720,180,-10),(0,0,1),'white_case_approx',10)]
clear=[((0,-250,10),(0,1,0)),((0,-250,810),(0,1,0)),((755,-250,400),(0,1,0))]
import json
out=[]
for lod in ('near','mid','far'):
 T=[(role,*[v[i]for i in f])for role,name,(v,faces)in groups(lod)for f in faces]
 rays=[]
 for name,o,direction,role,dist in checks:
  z=first(T,o,direction);assert z and z[1]==role and abs(z[0]-dist)<.0001
  rays.append(dict(name=name,firstRole=z[1],distanceMM=z[0]))
 for o,d in clear:assert first(T,o,d) is None
 out.append(dict(check(lod),rays=rays,outsideRaysClear=len(clear)))
print(json.dumps(dict(terminal='PASS_STATIC_NOMINAL_CLOSED_SOURCE_ONLY',results=out),indent=2))
