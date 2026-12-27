"""Static direct, unrefracted orthographic visibility and frozen pixel-control receipt.
No Blender execution. Source CAD proxy only; dielectric image may refract by ~1 px.
Usage: python -B ray_gate.py <source-dir> <roi.json> <old-oblique.png>
"""
import sys,math,collections,json,hashlib
import pathlib,numpy as np
from PIL import Image
source,roiFile,oldFile=map(pathlib.Path,sys.argv[1:]);sys.path.insert(0,str(source))
assert hashlib.sha256((source/'geometry.py').read_bytes()).hexdigest()=='6bdcc9639ef299959d2276a6d4782f0e4f1a0a39ad14846d906e2407c3ff087a'
assert hashlib.sha256(oldFile.read_bytes()).hexdigest()=='c8b2381b1edf7bb05cbe033b7eecde23c105545af15d6051e14abb8955d6b143'
from geometry import build
C=build('near');T=np.array([t for c in C for t in c['triangles']],float);role=[c['name']for c in C for t in c['triangles']];p0=T[:,0];e1=T[:,1]-p0;e2=T[:,2]-p0
target=np.array([0,-17.5,440]);eye=np.array([1450,-2250,1250]);d=eye-target;d/=np.linalg.norm(d);right=np.cross([0,0,1],d);right/=np.linalg.norm(right);up=np.cross(d,right)
def ray(o,d):
 p=np.cross(d,e2);det=np.sum(e1*p,axis=1);mask=np.abs(det)>1e-10;inv=np.zeros_like(det);inv[mask]=1/det[mask];tv=o-p0;u=np.sum(tv*p,axis=1)*inv;q=np.cross(tv,e1);v=np.sum(d*q,axis=1)*inv;t=np.sum(e2*q,axis=1)*inv
 ix=np.where(mask&(u>=-1e-8)&(v>=-1e-8)&(u+v<=1+1e-8)&(t>1e-4))[0];return [role[i]for i in sorted(ix,key=lambda i:t[i])]
def pix(x,y):
 orig=target+5000*d+right*((x+.5)/640-.5)*1500+up*(.5-(y+.5)/640)*1500;hits=ray(orig,-d)
 return hits[0]if hits else None,next((h for h in hits if h!='closed_glass_proxy'),None)
def sample(d):
 rows={}
 for c in C:
  if not c['name'].startswith('shelf_rail_'):continue
  lo,hi=map(np.array,c['bbox']);count=0
  for q in np.linspace(.1,.9,9):
   for r in np.linspace(.2,.8,3):
    for o in ([hi[0]if d[0]>0 else lo[0],lo[1]+q*(hi[1]-lo[1]),lo[2]+r*(hi[2]-lo[2])],[lo[0]+r*(hi[0]-lo[0]),lo[1]+q*(hi[1]-lo[1]),hi[2]],[lo[0]+q*(hi[0]-lo[0]),lo[1],lo[2]+r*(hi[2]-lo[2])]):
     hits=ray(np.array(o)+d*.0002,d);opaque=[h for h in hits if h!='closed_glass_proxy'];count+=int(not opaque and 'closed_glass_proxy'in hits)
  rows[c['name']]=count
 return rows
r=sample(d);df=np.array([0,-2800,1000])-target;df/=np.linalg.norm(df);rf=sample(df)
assert all(v==0 for v in rf.values())
assert all(r[f'shelf_rail_{i}_1']==0 for i in range(8))
assert [r[f'shelf_rail_{i}_0']for i in range(8)]==[42,42,42,42,30,18,0,0]
roi=json.loads(roiFile.read_text());Y=np.asarray(Image.open(oldFile).convert('RGB'),float)@np.array([.2126,.7152,.0722]);rows={}
for l in range(6):
 name=f'shelf_rail_{l}_0';tr=[]
 for x in range(156,270,4):
  yy=373-((x-162)*.453)-26.6*l;hits=[]
  for y in range(round(yy)-4,round(yy)+5):
   if pix(x,y)==('closed_glass_proxy',name) and all(pix(x,y+dy)==('closed_glass_proxy','chamber_left_liner')for dy in (-4,4)):hits.append(y)
  if hits:
   y=hits[len(hits)//2];tr.append([[x,y],[x,y-4],[x,y+4]])
 vals=[abs(Y[y,x]-(Y[y1,x1]+Y[y2,x2])/2)for ((x,y),(x1,y1),(x2,y2))in tr];old=float(np.median(vals))
 assert tr==roi['rolePixels'][name]['pixels'] and abs(old-roi['rolePixels'][name]['oldContrastDN'])<1e-8
 rows[name]={'n':len(tr),'oldMedianAbsContrastDN':old}
controls=[('background',30,30,None),('top',275,125,'top_cap_FL880'),('side',450,300,'right_shell'),('panel',325,405,'ruby_control_panel')]
for name,x,y,expect in controls:
 assert all(pix(a,b)==(expect,expect)for a in range(x-4,x+5)for b in range(y-4,y+5)),(name,collections.Counter(pix(a,b)for a in range(x-4,x+5)for b in range(y-4,y+5)))
print(json.dumps({'terminal':'PASS_STATIC_DIRECT_RAY_ROI_NOT_ACTUAL_OPTICAL','frontRailThroughGlass':rf,'obliqueRailThroughGlass':r,'pixelRoles':rows,'controlPatches':controls},indent=2))
