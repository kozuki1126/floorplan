"""MBKH-5ME source-backed closed nominal static reference; mm. No Blender execution.
Manufacturer drawing06938 (2017.2) + 2026.7 catalog p28, standard left-hinge.
All unlabelled component sizes/appearance are authored estimates, never approval CAD.
"""
import math,collections,json,hashlib,sys
ID='maruzen-mbkh5me-standard-closed-handle835-reference-UNADOPTED'
LODS={'near':(4,12,12000),'mid':(2,8,3000),'far':(1,4,500)}
MATS={'sus_body':((.48,.50,.52,1),.65,.42),'sus_inner':((.39,.42,.45,1),.65,.46),'ruby_panel':((.48,.038,.023,1),.05,.55),'dark_pc_off':((.032,.037,.042,1),0,.62),'glass_proxy':((.83,.88,.90,.22),0,.14)}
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
def rounded(x0,z0,x1,z1,r,n):
 assert 0<r<min(x1-x0,z1-z0)/2
 p=[]
 for cx,cz,start in ((x1-r,z0+r,-90),(x1-r,z1-r,0),(x0+r,z1-r,90),(x0+r,z0+r,180)):
  for i in range(n+1):
   a=math.radians(start+90*i/n);p.append((cx+r*math.cos(a),cz+r*math.sin(a)))
 return p
def ring(name,mat,outer,inner,y0,y1):
 n=len(outer);assert len(inner)==n
 v=[(x,y,z)for y in (y0,y1)for p in (outer,inner)for x,z in p]
 f=[]
 for i in range(n):
  j=(i+1)%n
  f.extend([(i,j,n+j,n+i),(2*n+i,3*n+i,3*n+j,2*n+j),(i,2*n+i,2*n+j,j),(n+i,n+j,3*n+j,3*n+i)])
 return component(name,mat,v,f)
def prism_y(name,mat,poly,y0,y1):
 n=len(poly);v=[(x,y,z)for y in (y0,y1)for x,z in poly];f=[tuple(range(n)),tuple(reversed(range(n,2*n)))]
 f.extend((i,n+i,n+(i+1)%n,(i+1)%n)for i in range(n))
 return component(name,mat,v,f)
def handle_u():
 # Closed one-piece PC pull from 06938: 35mm fixed projection. Other profile dims
 # are estimated from picture, no attachment or exact mounting claim.
 yz=[(-400.2,420),(-435,420),(-435,610),(-400.2,610),(-400.2,595),(-420,595),(-420,435),(-400.2,435)]
 n=len(yz);v=[(x,y,z)for x in (150,170)for y,z in yz]
 # Concave U cap triangulation explicit three rectangles; avoid fan outside polygon.
 cap=[(0,1,6,7),(1,2,5,6),(2,3,4,5)]
 f=cap+[tuple(n+i for i in p[::-1])for p in cap]
 f.extend((i,n+i,n+(i+1)%n,(i+1)%n)for i in range(n))
 return component('door_PC_handle_U_ref','dark_pc_off',v,f)
def foot(x,y,n,k):
 rings=[(0,9),(20,9),(20.2,11),(149.8,29)]
 v=[(x+r*math.cos(j*math.tau/n),y+r*math.sin(j*math.tau/n),z)for z,r in rings for j in range(n)]
 f=[tuple(reversed(range(n))),tuple(range(3*n,4*n))]
 for i in range(3):
  f.extend((i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j)for j in range(n))
 return component('foot_%d_approx'%k,'sus_body',v,f)
def build(lod):
 N,F,cap=LODS[lod];out=[]
 B=lambda name,mat,lo,hi:out.append(box(name,mat,lo,hi))
 # Body datum W700 D800 H880, exact historic outer closed handle projection D835.
 # FL150 base leg line, FL190 approximate sill upper; 642 door and 45 top cap,
 # 3 mm drawing chain residual left as front top seam, not summed nominal.
 B('top_cap_FL880','sus_body',(-350,-400,835),(350,400,880))
 B('base_sill_FL150','sus_body',(-350,-400,150),(350,400,190))
 B('left_shell','sus_body',(-350,-399.8,190.2),(-332,399.8,834.8))
 B('right_shell','sus_body',(332,-399.8,190.2),(350,399.8,834.8))
 B('rear_shell','sus_body',(-331.8,380,190.2),(331.8,400,834.8))
 # The source chamber nominal W490 D715 H550 is a reference only. Interior
 # origin is estimated; empty cavity/rails behind closed glass, no operational load.
 B('chamber_left_liner','sus_inner',(-331,-365,270),(-325,350,820))
 B('chamber_right_liner','sus_inner',(165,-365,270),(171,350,820))
 B('chamber_back_liner','sus_inner',(-324.8,350.2,270),(164.8,355,820))
 B('chamber_floor_liner','sus_inner',(-324.8,-365,266),(164.8,350,270))
 B('chamber_ceiling_liner','sus_inner',(-324.8,-365,820.2),(164.8,350,824))
 # Left hinge, right red control, standard not L. Door window 350x477 inferred
 # from drawing/photo; rounding/door/optical thickness are not actual dimensions.
 outer=rounded(-331.8,190.2,184.8,832,3,N);inner=rounded(-235,275,115,752,18,N)
 out.append(ring('closed_door_frame_GLASS_OPENING','sus_body',outer,inner,-400,-370))
 gl=rounded(-234,276,114,751,17,N);out.append(prism_y('closed_glass_proxy','glass_proxy',gl,-390,-385))
 B('ruby_control_panel','ruby_panel',(185,-399.7,190.2),(331.8,-365,832))
 B('inactive_control_window','dark_pc_off',(210,-400,565),(309,-399.8,765))
 out.append(handle_u())
 if lod!='far':
  for i,(z0,z1)in enumerate(((650,760),(250,360))):
   B('left_hinge_cue_%d'%i,'dark_pc_off',(-349.6,-400,z0),(-332.2,-399.9,z1))
  # 8 source positions 65 pitch; absolute first FL305 is authored reference.
  # Empty rails only, no tray/stack/operation certification.
  for i in range(8):
   zz=305+65*i
   for j,(a,b)in enumerate(((-324.8,-306.8),(146.8,164.8))):
    B('shelf_rail_%d_%d'%(i,j),'sus_inner',(a,-354.8,zz-3),(b,344.8,zz+3))
 for k,(x,y)in enumerate(((x,y)for x in (-295,295)for y in (-306,345))):out.append(foot(x,y,F,k))
 # Far retains all exterior silhouette, door/glass/control/handle/feet, no
 # fine internal rails/hinge cues. Never imply simplified Far is load/appearance.
 return out
def stats(lod):
 c=build(lod);v=[p for x in c for p in x['vertices']];ts=sum(len(x['triangles'])for x in c);m=set(x['material']for x in c)
 lo=list(map(min,zip(*v)));hi=list(map(max,zip(*v)))
 assert max(abs(a-b)for a,b in zip(lo+hi,[-350,-435,0,350,400,880]))<1e-8
 assert ts<=LODS[lod][2] and len(m)==5
 assert sum(x['name'].startswith('foot_')for x in c)==4
 assert sum(x['name'].startswith('shelf_rail_')for x in c)==(0 if lod=='far'else 16)
 pairs=[]
 for i,a in enumerate(c):
  for b in c[:i]:
   if all(min(a['bbox'][1][k],b['bbox'][1][k])-max(a['bbox'][0][k],b['bbox'][0][k])>1e-8 for k in range(3)):
    pairs.append({a['name'],b['name']})
 assert pairs==[{'closed_glass_proxy','closed_door_frame_GLASS_OPENING'}]
 # Ring inner and glass outer have identical arc centers, 1mm radial and
 # straight-segment inset at each corner/edge (not measured pane thickness).
 N=LODS[lod][0];hole=rounded(-235,275,115,752,18,N);glass=rounded(-234,276,114,751,17,N)
 assert all(abs(math.dist(a,b)-1)<1e-8 for a,b in zip(hole,glass))
 return dict(lod=lod,triangles=ts,materials=sorted(m),componentCount=len(c),bbox=[lo,hi],components=[{k:v for k,v in x.items()if k not in ('vertices','faces','triangles')}|{'triangles':len(x['triangles'])}for x in c])
if __name__=='__main__':
 rows=[stats(lod)for lod in LODS];print(json.dumps(dict(terminal='PASS_STATIC_MBK5ME_CLOSED_REFERENCE_PREFLIGHT_NOT_BLENDER',id=ID,records=rows,sourceScope='Nominal historical drawing reference, not installed envelope, no source real load/electrical/temperature/stack/operation/registration'),indent=2))
