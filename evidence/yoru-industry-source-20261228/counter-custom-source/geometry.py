"""Author-created YORU seated counter concept, mm. Not a SKU or structural design."""
import math, collections, json, struct, zlib, hashlib
ID='custom-yoru-customer-counter-3300x600h900-concept-v1'
LODS={'near':(1.,1024,256,1200),'mid':(1.,512,128,600),'far':(0.,0,0,200)}
MATS={'wood_top_original':((1.,1.,1.,1.),0.,.53),'wood_support_original':((1.,1.,1.,1.),0.,.60),'top_splice_reference':((.035,.018,.009,1.),0.,.65)}
FAR={'wood_top_original':(145,105,68),'wood_support_original':(145,105,68)}
# Relative to native planning center (1950,5100), Blender z=FL. +Y customer.
FINS=[(-1650,-1590),(-1000,-960),(-360,-320),(280,320),(920,960),(1590,1650)]
BAYS=[(-1590,-1000),(-960,-360),(-320,280),(320,920),(960,1590)]
STOOLS=[-1300,-660,-20,620,1260]
def sub(a,b):return tuple(x-y for x,y in zip(a,b))
def cross(a,b):return (a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def dot(a,b):return math.fsum(x*y for x,y in zip(a,b))
def srgb(v):
 q=v/255.;return q/12.92 if q<=.04045 else ((q+.055)/1.055)**2.4
def triangles(v,faces):
 return [(mat,tuple(v[i]for i in (p[0],p[j],p[j+1]))) for mat,p in faces for j in range(1,len(p)-1)]
def box(name,lo,hi):
 x0,y0,z0=lo;x1,y1,z1=hi
 v=[(x,y,z)for z in (z0,z1)for y in (y0,y1)for x in (x0,x1)]
 f=[('wood_support_original',p)for p in ((0,2,3,1),(4,5,7,6),(0,1,5,4),(2,6,7,3),(0,4,6,2),(1,3,7,5))]
 return name,v,f
def top(lod):
 b=LODS[lod][0];p=[(-300,872),(300,872),(300,900),(-300,900)]if b==0 else[(-300,872+b),(-300+b,872),(300-b,872),(300,872+b),(300,900-b),(300-b,900),(-300+b,900),(-300,900-b)]
 # One closed slab. A 0.4mm color seam is an authored visual marker, not a gap,
 # factory seam position or two separate boards. Far preserves material role.
 xs=(-1650.,-.2,.2,1650.);n=len(p)
 v=[(x,y,z) for x in xs for y,z in p]
 f=[('wood_top_original',tuple(reversed(range(n)))),('wood_top_original',tuple(range(3*n,4*n)))]
 for i in range(3):
  for j in range(n):
   k=(j+1)%n
   m='top_splice_reference' if i==1 and p[j][1]==p[k][1]==900 else 'wood_top_original'
   f.append((m,(i*n+j,i*n+k,(i+1)*n+k,(i+1)*n+j)))
 return 'top_single_T28',v,f
def build(lod):
 return [top(lod),box('rear_core_concept',(-1650,-300,0),(1650,-50,872))]+[box('support_fin_%d'%i,(a,-50,0),(b,300,872))for i,(a,b)in enumerate(FINS)]
def volume(v,t):
 ref=tuple(math.fsum(p[i]for p in v)/len(v)for i in range(3))
 return math.fsum(dot(sub(a,ref),cross(sub(b,ref),sub(c,ref)))for _,(a,b,c)in t)/6
def uv(role,tri,p):
 x,y,z=p;a,b,c=tri;n=cross(sub(b,a),sub(c,a));axis=max(range(3),key=lambda i:abs(n[i]))
 if role=='top_single_T28':
  # Physical atlas U=long grain/3300, V=cross grain/600. No texture stretched to edge thickness.
  u=(x+1650)/3300 if axis!=0 else (y+300)/3300
  v=(y+300)/600 if axis==2 else (z-872)/600 if axis==1 else (z-872)/600
 else:
  # vertical veneer reference; same physical texture scale. Explicit tiled UV and role-specific offset.
  off=0.13 if role=='rear_core_concept' else (int(role.rsplit('_',1)[1])+1)*.101
  u=z/3300+off
  v=(x+1650)/600 if axis!=0 else (y+300)/600
 return u,v
def preflight(lod):
 C=build(lod);G={};tot=0;vs=[];vols={}
 for role,v,f in C:
  t=triangles(v,f);G[role]=t;tot+=len(t);vs+=v
  E=collections.Counter();W=collections.Counter()
  for m,(a,b,c)in t:
   q=cross(sub(b,a),sub(c,a));assert dot(q,q)>1e-12
   for a,b in ((a,b),(b,c),(c,a)):
    k=tuple(sorted((a,b)));E[k]+=1;W[k]+=1 if a<b else -1
  assert all(n==2 and W[k]==0 for k,n in E.items()),role
  assert volume(v,t)>0;vols[role]=volume(v,t)
 assert [list(map(min,zip(*vs))),list(map(max,zip(*vs)))]==[[-1650.,-300,0],[1650.,300,900]]
 assert tot<=LODS[lod][3] and set(m for t in G.values()for m,_ in t)==set(MATS)
 # No positive-volume overlap between closed role envelopes (all share faces only).
 for i,(r,v,_)in enumerate(C):
  for s,w,_ in C[i+1:]:
   ov=[min(max(p[k]for p in v),max(p[k]for p in w))-max(min(p[k]for p in v),min(p[k]for p in w))for k in range(3)]
   assert min(ov)<=1e-9,(r,s,ov)
 return dict(lod=lod,triangles=tot,components=len(C),bboxMm=[[-1650,-300,0],[1650,300,900]],topThicknessMm=28,bayWidthsMm=[b-a for a,b in BAYS],bayDepthMm=350,bayHeightMm=872,volumeByRoleMm3=vols,materialDraws=3,scope='authored concept, static geometry only; no supports/load/install/operation/price')
def hash2(x,y,seed):
 n=(x*374761393+y*668265263+seed*2246822519)&0xffffffff;n=((n^(n>>13))*1274126177)&0xffffffff
 return ((n^(n>>16))&0xffffff)/16777215.
def noise(x,y,seed):
 i=math.floor(x);j=math.floor(y);u=x-i;v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v)
 return (1-v)*((1-u)*hash2(i,j,seed)+u*hash2(i+1,j,seed))+v*((1-u)*hash2(i,j+1,seed)+u*hash2(i+1,j+1,seed))
def pixel(x,y):
 # Original nonperiodic anisotropic reference veneer, no photo/brand/sample calibration.
 warp=(noise(x/420,y/50,12)-.5)*8+(noise(x/100,y/28,10)-.5)*2.5
 g=noise(x/620,(y+warp)/3.2,6)-.5
 g2=noise(x/180,(y+warp)/.95,8)-.5
 broad=noise(x/880,y/33,9)-.5
 fine=noise(x/25,y/5,24)-.5
 d=22*g+8*g2+20*broad+3*fine
 return bytes(max(0,min(255,round(a+d*b)))for a,b in zip((145,105,68),(1.0,.91,.75)))
def texture(lod):
 _,w,h,_=LODS[lod];assert w and h
 # png stored exact sRGB values, no Blender scene-linear image write.
 rgb=b''.join(b'\0'+b''.join(pixel((x+.5)*3300/w,(y+.5)*600/h)for x in range(w))for y in range(h))
 def chunk(k,b):return struct.pack('>I',len(b))+k+b+struct.pack('>I',zlib.crc32(k+b)&0xffffffff)
 return b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',w,h,8,2,0,0,0))+chunk(b'sRGB',b'\0')+chunk(b'IDAT',zlib.compress(rgb,9))+chunk(b'IEND',b'')
if __name__=='__main__':
 print(json.dumps([preflight(l) for l in LODS],indent=2))
