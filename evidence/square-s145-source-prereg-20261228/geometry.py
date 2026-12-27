"""Square Terminal current Japanese gen1 v2 S145 exterior reference only, mm.
Manufacturer W86.4 D142.2 H63.5, screen diag139.7, source photo-derived wedge/radii/slots.
No payment circuitry, card reading, receipt mechanism, mounting, wire, UI/logo, or operation.
"""
import math,collections,json
ID='square-terminal-s145-jp-v2-86p4x142p2x63p5-off-reference-UNADOPTED'
LODS={'near':(6,12000),'mid':(3,3000),'far':(1,500)}
MATS={'white_shell':((.78,.79,.80,1),0.,.32),'lower_silver_gray':((.44,.45,.46,1),.12,.36),'screen_border':((.015,.016,.018,1),0.,.31),'off_glass':((.023,.025,.028,1),0.,.16),'dark_slot':((.018,.017,.016,1),0.,.55)}
def sub(a,b):return tuple(x-y for x,y in zip(a,b))
def cross(a,b):return (a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def dot(a,b):return sum(x*y for x,y in zip(a,b))
def tris(v,fs):return [tuple(v[i]for i in (p[0],p[j],p[j+1]))for p in fs for j in range(1,len(p)-1)]
def signed_volume(v,t):
 ref=tuple(math.fsum(p[i]for p in v)/len(v)for i in range(3))
 return math.fsum(dot(sub(a,ref),cross(sub(b,ref),sub(c,ref)))for a,b,c in t)/6
def component(name,mat,v,fs):
 v=[tuple(map(float,p))for p in v];fs=[tuple(p)for p in fs];tt=tris(v,fs);vol=signed_volume(v,tt)
 if vol<0:fs=[p[::-1]for p in fs];tt=tris(v,fs);vol=signed_volume(v,tt)
 assert vol>0,(name,vol)
 # exact per-component closed manifold consistency with triangulated faces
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
 v=[(x,y,z)for z in (z0,z1)for y in (y0,y1)for x in (x0,x1)]
 return component(name,mat,v,[(0,2,3,1),(4,5,7,6),(0,1,5,4),(2,6,7,3),(0,4,6,2),(1,3,7,5)])
def rz(y):return 21.5+(y+71.1)*(63.5-21.5)/142.2
def rounded(w,d,r,n,cx=0,cy=0,split=False):
 x0,x1=cx-w/2,cx+w/2;y0,y1=cy-d/2,cy+d/2;P=[]
 for i,(x,y,a)in enumerate(((x1-r,y0+r,-90),(x1-r,y1-r,0),(x0+r,y1-r,90),(x0+r,y0+r,180))):
  for k in range(n+1):
   t=math.radians(a+90*k/n);P.append((round(x+r*math.cos(t),9),round(y+r*math.sin(t),9)))
  if split and i in (0,2):P.append((round(x1 if i==0 else x0,9),cy))
 return P
def loft(name,mat,P,Q,z0,z1):
 n=len(P);assert len(Q)==n
 v=[(x,y,z0(y))for x,y in P]+[(x,y,z1(y))for x,y in Q];v.extend([(sum(x for x,y in P)/n,sum(y for x,y in P)/n,z0(sum(y for x,y in P)/n)),(sum(x for x,y in Q)/n,sum(y for x,y in Q)/n,z1(sum(y for x,y in Q)/n))]);f=[]
 for i in range(n):
  j=(i+1)%n
  f.extend([(2*n,j,i),(2*n+1,n+i,n+j),(i,j,n+j,n+i)])
 return component(name,mat,v,f)
def upper(lod):
 n,_=LODS[lod];P=rounded(86.4,142.2,8,n,split=True);N=len(P)
 v=[(x,y,7)for x,y in P]+[(x,y,rz(y))for x,y in P]+[(0,0,7),(0,0,rz(0))]
 f=[];holes={}
 # Recesses are purely visible exterior depressions, not through card reader or electronics.
 def recess(outer,inner,delta,tag):
  I=[];J=[]
  for p in inner:I.append(len(v));v.append(p)
  for p in inner:J.append(len(v));v.append(tuple(a+b for a,b in zip(p,delta)))
  for k in range(4):
   q=(k+1)%4;f.append((outer[k],outer[q],I[q],I[k]));f.append((I[k],I[q],J[q],J[k]))
  f.append(tuple(J));holes[tag]=[v[j]for j in J]
 for i in range(N):
  j=(i+1)%N;f.extend([(2*N,j,i),(2*N+1,N+i,N+j)])
  x0,y0=P[i];x1,y1=P[j];outer=[i,j,N+j,N+i]
  if y0==y1==-71.1:
   assert x0<x1
   inner=[(-31.5,-71.1,10.5),(31.5,-71.1,10.5),(31.5,-71.1,13.5),(-31.5,-71.1,13.5)]
   recess(outer,inner,(0,3.5,0),'card_blind')
  elif x0==x1==-43.2 and lod!='far':
   # perimeter left edge proceeds high-Y to low-Y; source left button near low end, USB cue high end.
   assert y0>y1
   if y0>0 and y1==0:
    inner=[(-43.2,52,10),(-43.2,44,10),(-43.2,44,12),(-43.2,52,12)]
    recess(outer,inner,(1.6,0,0),'port_blind')
   elif y0==0 and y1<0:
    inner=[(-43.2,-42,9.5),(-43.2,-56,9.5),(-43.2,-56,13.5),(-43.2,-42,13.5)]
    recess(outer,inner,(1.2,0,0),'power_recess')
   else:f.append(tuple(outer))
  else:f.append(tuple(outer))
 assert set(holes)==({'card_blind','port_blind','power_recess'}if lod!='far'else{'card_blind'})
 C=component('upper_white_shell_blind_recesses','white_shell',v,f);C['holeBacks']=holes;return C
def build(lod):
 n,_=LODS[lod];P=rounded(86.4,142.2,8,n,split=True);B=rounded(79.4,135.2,8,n,split=True);C=[loft('lower_gray_footprint_ref','lower_silver_gray',B,P,lambda y:0.,lambda y:7.),upper(lod)]
 # Black border covers sloped top, interior screen is OFF with no proprietary interface.
 P=rounded(80.4,128,5,n,cy=-3)
 C.append(loft('black_screen_border','screen_border',P,P,lambda y:rz(y),lambda y:rz(y)+.45))
 # Display diagonal 139.7mm; aspect ratio16:9 is inferred, sloped projected length.
 sl=(63.5-21.5)/142.2;w=139.7*9/math.sqrt(337);length=139.7*16/math.sqrt(337);dy=length/math.sqrt(1+sl*sl)
 Q=rounded(w,dy,2.5,n,cy=-3)
 C.append(loft('inactive_screen_glass','off_glass',Q,Q,lambda y:rz(y)+.45,lambda y:rz(y)+.70))
 # Receipt output dark surface cue, not an actual opening or paper path.
 P=rounded(61,2.0,.4,n,cy=65.2)
 C.append(loft('receipt_exit_visual_cue_only','dark_slot',P,P,lambda y:rz(y),lambda y:rz(y)+.25))
 if lod!='far':
  # Flush-ish button inserted into exterior cosmetic recess with visible perimeter gap.
  C.append(box('power_button_closed_visual_ref','white_shell',(-43.10,-55,10),(-42.15,-43,13)))
 return C
def mat_for(c,tr):
 if c['name']=='upper_white_shell_blind_recesses':
  # Only shallow closed back surfaces receive dark cue; never simulate connector interiors.
  if all(abs(p[1]+67.6)<1e-8 for p in tr)and max(abs(p[0])for p in tr)<=31.5+1e-8 and min(p[2]for p in tr)>=10.5-1e-8 and max(p[2]for p in tr)<=13.5+1e-8:return 'dark_slot'
  if all(abs(p[0]+41.6)<1e-8 for p in tr)and min(p[1]for p in tr)>=44-1e-8 and max(p[1]for p in tr)<=52+1e-8 and min(p[2]for p in tr)>=10-1e-8 and max(p[2]for p in tr)<=12+1e-8:return 'dark_slot'
 return c['material']
def stats(lod):
 C=build(lod);p=[q for c in C for q in c['vertices']];lo=list(map(min,zip(*p)));hi=list(map(max,zip(*p)));T=sum(len(c['triangles'])for c in C)
 assert max(abs(a-b)for a,b in zip(lo+hi,[-43.2,-71.1,0,43.2,71.1,63.5]))<1e-8
 assert T<=LODS[lod][1]and len({mat_for(c,t)for c in C for t in c['triangles']})==5
 return {'triangles':T,'componentCount':len(C),'bbox':[lo,hi],'sourceNominalWDH':[86.4,142.2,63.5],'displayDiagonalMm':139.7,'sourceAspectUnknownModeledReference':'16:9','appearanceOnlyBlindCardRecess':True,'receiptExitGraphicCue':True,'sourceMassGReference':417,'powerPortNearMidOnly':lod!='far','noMountWireUIorOperation':True}
if __name__=='__main__':print(json.dumps({l:stats(l)for l in LODS},indent=2))
