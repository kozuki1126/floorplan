"""mC-Print3 MCP31CI BK JP, nominal closed OFF front-eject silhouette.
Measurable W132 D140 H125. Sub-dimensions qualitative from official 3-view and photos; no mechanisms."""
import math,collections
ID='star-mcprint3-MCP31CI-BK-JP-CLOSED-OFF-OUTLET-ROLE-V2-UNADOPTED'
LODS={'near':(8,12,2500),'mid':(4,8,1000),'far':(2,0,500)}
MATS={'charcoal_moulded_housing':((.043,.047,.050,1),.03,.56),'dark_front_cover':((.026,.029,.031,1),.02,.57),'grey_recessed_plinth':((.205,.225,.235,1),.09,.59),'black_panel_recess':((.009,.011,.013,1),.01,.40),'off_control_buttons':((.060,.063,.068,1),.02,.43)}
def sub(a,b):return tuple(x-y for x,y in zip(a,b))
def cross(a,b):return (a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def dot(a,b):return sum(x*y for x,y in zip(a,b))
def tris(v,fs):return [tuple(v[i]for i in (p[0],p[j],p[j+1]))for p in fs for j in range(1,len(p)-1)]
def component(name,mat,v,fs):
 v=[tuple(map(float,p))for p in v];fs=[tuple(p)for p in fs];tt=tris(v,fs)
 ref=tuple(math.fsum(p[i]for p in v)/len(v)for i in range(3))
 def volume(t):return math.fsum(dot(sub(a,ref),cross(sub(b,ref),sub(c,ref)))for a,b,c in t)/6
 vol=volume(tt)
 if vol<0:fs=[p[::-1]for p in fs];tt=tris(v,fs);vol=volume(tt)
 assert vol>0,(name,vol)
 E=collections.Counter();W=collections.Counter()
 for a,b,c in tt:
  assert math.sqrt(dot(cross(sub(b,a),sub(c,a)),cross(sub(b,a),sub(c,a))))>1e-9
  for p,q in ((a,b),(b,c),(c,a)):
   key=tuple(sorted((p,q)));E[key]+=1;W[key]+=1 if p<q else -1
 assert all(n==2 and W[k]==0 for k,n in E.items()),name
 return dict(name=name,material=mat,vertices=v,faces=fs,triangles=tt,volumeMm3=vol,bbox=[list(map(min,zip(*v))),list(map(max,zip(*v)))])
def box(name,mat,lo,hi):
 assert all(a<b for a,b in zip(lo,hi)),name
 x0,y0,z0=lo;x1,y1,z1=hi
 v=[(x,y,z)for z in(z0,z1)for y in(y0,y1)for x in(x0,x1)]
 return component(name,mat,v,[(0,2,3,1),(4,5,7,6),(0,1,5,4),(2,6,7,3),(0,4,6,2),(1,3,7,5)])

def roundrect(w,d,r,n):
 x=w/2;y=d/2;P=[]
 for cx,cy,b in [(x-r,y-r,0),(-x+r,y-r,90),(-x+r,-y+r,180),(x-r,-y+r,270)]:
  for i in range(n+1):
   a=math.radians(b+90*i/n);P.append((round(cx+r*math.cos(a),9),round(cy+r*math.sin(a),9)))
 return P
def clip(P,axis,val,keep_ge):
 def inside(p):return p[axis]>=val-1e-10 if keep_ge else p[axis]<=val+1e-10
 O=[]
 for a,b in zip(P,P[1:]+P[:1]):
  ia,ib=inside(a),inside(b)
  if ia:O.append(a)
  if ia!=ib:
   t=(val-a[axis])/(b[axis]-a[axis]);q=[a[k]+t*(b[k]-a[k])for k in (0,1)];q[axis]=val;O.append(tuple(q))
 Q=[]
 for p in O:
  if not Q or math.dist(p,Q[-1])>1e-7:Q.append(p)
 if len(Q)>1 and math.dist(Q[0],Q[-1])<1e-7:Q.pop()
 changed=True
 while changed:
  changed=False
  for i,p in enumerate(Q):
   a=Q[i-1];b=Q[(i+1)%len(Q)]
   if abs((p[0]-a[0])*(b[1]-p[1])-(p[1]-a[1])*(b[0]-p[0]))<1e-7:
    Q.pop(i);changed=True;break
 assert len(Q)>=3
 return Q
def extrude(name,mat,P,z0,z1):
 assert z1>z0
 n=len(P);v=[(x,y,z)for z in (z0,z1)for x,y in P];f=[tuple(range(n-1,-1,-1)),tuple(range(n,2*n))]
 for i in range(n):
  j=(i+1)%n;f.append((i,j,j+n,i+n))
 return component(name,mat,v,f)
def disk(name,x,z,r,n):
 P=[(round(x+r*math.cos(math.tau*i/n),9),round(z+r*math.sin(math.tau*i/n),9))for i in range(n)]
 v=[(a,y,b)for y in (-70,-69.82)for a,b in P];f=[tuple(range(n-1,-1,-1)),tuple(range(n,2*n))]
 for i in range(n):
  j=(i+1)%n;f.append((i,j,j+n,i+n))
 return component(name,'off_control_buttons',v,f)
def build(lod):
 n,diskn,_=LODS[lod];P=roundrect(132,140,8,n);C=[]
 H='charcoal_moulded_housing';F='dark_front_cover';B='grey_recessed_plinth';D='black_panel_recess';O='off_control_buttons'
 def E(name,mat,z0,z1,poly=P):C.append(extrude(name,mat,poly,z0,z1))
 def piece(name,mat,poly,z0,z1,cl):
  for axis,val,ge in cl:poly=clip(poly,axis,val,ge)
  E(name,mat,z0,z1,poly)
 def bx(name,mat,lo,hi):C.append(box(name,mat,lo,hi))
 # Source front rounded black shell/external base gray. Sub-dimensions estimated, no wall gauge or feet.
 E('recessed_gray_base',B,0,15,roundrect(126,134,7,n))
 piece('lower_shell_back',H,P,15.2,88,[(1,-57.8,True)])
 piece('closed_front_cover',F,P,15.2,88,[(1,-58,False)])
 # Body cover/front-left lever region independently closed, no hinge or opener engagement.
 piece('mid_shell_back',H,P,88.2,100.5,[(1,-57.8,True)])
 piece('lever_static_left',F,P,88.2,100.5,[(1,-58,False),(0,-43,False)])
 piece('cover_static_front_mid',F,P,88.2,100.5,[(1,-58,False),(0,-42.6,True)])
 # True front paper outlet recess, not through hole, source-derived approximate W84×H4.
 piece('paper_outlet_backwall',D,P,100.7,105.1,[(1,-61.5,True)])
 piece('paper_outlet_left_jamb',F,P,100.7,105.1,[(1,-61.7,False),(0,-35,False)])
 piece('paper_outlet_right_jamb',F,P,100.7,105.1,[(1,-61.7,False),(0,49,True)])
 E('header_lower',H,105.3,110,P)
 # Recess dark OFF panel. No Bluetooth marker for CI; two buttons + two unlit lens positions only.
 piece('header_panel_back',H,P,110.2,121.8,[(1,-68.9,True)])
 piece('header_left',H,P,110.2,121.8,[(1,-69.1,False),(0,-35,False)])
 piece('header_right',H,P,110.2,121.8,[(1,-69.1,False),(0,49,True)])
 bx('off_panel_face',D,(-34.8,-69.8,110.25),(48.8,-69.15,121.75))
 if diskn:
  for name,x,z,r in [('power_button',42,116,2.8),('feed_button',26,116,2.8),('power_lens',-25,116,1.6),('network_lens',-12,116,1.6)]:C.append(disk(name,x,z,r,diskn))
 else:
  # Keep only two button silhouettes, not fine indicator cues, on Far.
  for name,x in [('power_button',42),('feed_button',26)]:bx(name,O,(x-2.5,-70,113.5),(x+2.5,-69.82,118.5))
 E('top_cap',H,122,124.8,P)
 E('inset_top_panel',H,124.9,125,roundrect(124,132,6,n))
 return C
def mat_for(c,tr):
 # Correct ONLY exterior vertical side/back faces of the paper-outlet layer.
 # The inward-facing recess plane, horizontal boundary faces and every other triangle retain A0.
 if c['name']=='paper_outlet_backwall':
  a,b,d=tr;n=cross(sub(b,a),sub(d,a))
  if abs(n[2])<1e-9 and not all(abs(p[1]+61.5)<1e-8 for p in tr):return 'charcoal_moulded_housing'
 return c['material']
def stats(lod):
 C=build(lod);v=[p for c in C for t in c['triangles']for p in t];lo=list(map(min,zip(*v)));hi=list(map(max,zip(*v)));t=sum(len(c['triangles'])for c in C)
 assert lo==[-66.,-70.,0.]and hi==[66.,70.,125.] and t<=LODS[lod][2],(lod,t,lo,hi)
 assert set(c['material']for c in C)==set(MATS)
 for i,a in enumerate(C):
  for b in C[:i]:
   ov=[min(a['bbox'][1][k],b['bbox'][1][k])-max(a['bbox'][0][k],b['bbox'][0][k])for k in range(3)]
   assert min(ov)<=1e-8,(a['name'],b['name'],ov)
 return dict(lod=lod,triangles=t,componentCount=len(C),materials=5,bbox=[lo,hi],sourceWDH=[132,140,125],frontEjectReference=True,approximateSlotWidth=84,approximateSlotRecessDepth=8.5,closed=True,off=True,bluetooth=False,internalMechanism=False,stressVerified=False)
