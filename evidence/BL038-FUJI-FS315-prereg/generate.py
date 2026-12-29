#!/usr/bin/env python3
"""Fuji Impulse FS-315 2017-style, current 2026 catalogue fixed rest-state visual model.
Millimetres, x transverse, y front table edge to rear, z from tabletop contact.
No energized mechanism, bag, cord, heater internals, moving clearance or mounting claim."""
import math,sys,json,hashlib,collections
from pathlib import Path
ID='fujiimpulse-fs315-off-rest-reference'
ROLES=('base_shell','rubber_feet','rear_body','work_table','pressure_carrier','upper_pad','lower_sheet_proxy','control_face','timer_knob','status_lens_off')
def sub(a,b):return tuple(x-y for x,y in zip(a,b))
def cross(a,b):return(a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def dot(a,b):return sum(x*y for x,y in zip(a,b))
class Mesh:
 def __init__(self):self.v=[];self.f=[]
 def solid(self,rings):
  n=len(rings[0]);assert len(rings)>=2 and all(len(r)==n for r in rings)
  off=len(self.v);start=len(self.f)
  for r in rings:self.v.extend(r)
  for i in range(len(rings)-1):
   a=off+i*n;b=a+n
   for j in range(n):
    k=(j+1)%n;self.f.extend([(a+j,a+k,b+k),(a+j,b+k,b+j)])
  for k in (0,len(rings)-1):
   r=rings[k];c=len(self.v);self.v.append(tuple(sum(v[i]for v in r)/n for i in range(3)));a=off+k*n
   for j in range(n):
    l=(j+1)%n;self.f.append((c,a+l,a+j)if k==0 else (c,a+j,a+l))
  vol=sum(dot(self.v[a],cross(self.v[b],self.v[c]))for a,b,c in self.f[start:])/6
  assert abs(vol)>1e-8
  if vol<0:self.f[start:]=[(a,c,b)for a,b,c in self.f[start:]]
 def audit(self):
  E=collections.defaultdict(list)
  for a,b,c in self.f:
   g=cross(sub(self.v[b],self.v[a]),sub(self.v[c],self.v[a]));assert dot(g,g)>1e-12
   for x,y in [(a,b),(b,c),(c,a)]:E[tuple(sorted((x,y)))].append((x,y))
  assert all(len(t)==2 and t[0]==t[1][::-1] for t in E.values())
def rounded(x0,x1,y0,y1,r,k):
 assert 0<r<min(x1-x0,y1-y0)/2
 p=[]
 for x,y,a0 in [(x1-r,y0+r,-90),(x1-r,y1-r,0),(x0+r,y1-r,90),(x0+r,y0+r,180)]:
  for i in range(k+1):
   a=math.radians(a0+90*i/k);p.append((x+r*math.cos(a),y+r*math.sin(a)))
 return p
def slab(m,x0,x1,y0,y1,z0,z1,r,k,slope=0):
 q=rounded(x0,x1,y0,y1,r,k)
 m.solid([[(x,y,z0+slope*(y-y0))for x,y in q],[(x,y,z1+slope*(y-y0))for x,y in q]])
def profile(m,x0,x1,p):m.solid([[(x0,y,z)for y,z in p],[(x1,y,z)for y,z in p]])
def cyl(m,x,y,prof,n):
 m.solid([[(x+r*math.cos(2*math.pi*i/n),y+r*math.sin(2*math.pi*i/n),z)for i in range(n)]for z,r in prof])
def make(lod):
 k={'near':4,'mid':2,'far':1}[lod];n={'near':24,'mid':12,'far':8}[lod]
 m={k:Mesh()for k in ROLES}
 # Base depth 240 (drawing); thickness, rounding, tapered edge from current photos are estimates.
 # Complete product rear y376, front table y0, base y136..376.
 rings=[]
 for z,x,y0,y1,r in [(8,166,140,372,7),(12,174,136,376,10),(30,174,136,376,10),(34,168,140,372,8)]:
  rings.append([(a,b,z)for a,b in rounded(-x,x,y0,y1,r,k)])
 m['base_shell'].solid(rings)
 # Four pads inferred from front and side silhouettes; footprint and diameter not manufacturer datum.
 for x in (-147,147):
  for y in (159,352):cyl(m['rubber_feet'],x,y,[(0,9),(1,10),(10,10)],n)
 # Rear body/central rounded crest exactly reaches drawing H198 (rest posture as pictured).
 slab(m['rear_body'],-172,172,203,374,34,122,10,k)
 # Sloped lateral rear covers; profile is visible housing only, not internal components.
 for x0,x1 in [(-170,-68),(68,170)]:
  profile(m['rear_body'],x0,x1,[(205,122),(212,147),(244,151),(320,144),(370,113),(370,86),(205,86)])
 profile(m['rear_body'],-67.5,67.5,[(207,119),(213,160),(230,181),(251,195),(270,198),(294,194),(330,175),(370,137),(370,118)])
 # Table footprint W317 x D180 exactly; thickness, tilt and absolute height estimates.
 slab(m['work_table'],-158.5,158.5,0,180,91,104,10,k,slope=.08)
 # Side bracket total product W365, lower support with real central front access opening.
 for x0,x1 in [(-182.5,-164),(164,182.5)]:
  slab(m['pressure_carrier'],x0,x1,163,200,100,137,3,k)
 # Upper carrier and separate pad, real static gap (not mechanism clearance).
 slab(m['pressure_carrier'],-168,168,164,188,145,174,4,k)
 for x in (-111,111):slab(m['pressure_carrier'],x-9,x+9,187.5,219,155,169,3,k)
 slab(m['upper_pad'],-161,161,165,187,139,145.2,2,k)
 # Source seal length300mm; visual sheet face dimension only, not exposed 5mm heater.
 slab(m['lower_sheet_proxy'],-150,150,170,190,119,125,2,k)
 # Non-emissive timer and indicator, no invented text/cert logo or power switch.
 slab(m['control_face'],88,158,251,299,148,151,3,k,slope=-.08)
 cyl(m['timer_knob'],135,271,[(149,8),(153,8),(160,7),(161,6)],n)
 cyl(m['status_lens_off'],105,270,[(149,3),(152,3)],n)
 for a in m.values():a.audit()
 return m
def H(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def main():
 import bpy
 out=Path(sys.argv[sys.argv.index('--')+1]);assert not out.exists();out.mkdir()
 rows=[]
 for lod in ('near','mid','far'):
  bpy.ops.wm.read_factory_settings(use_empty=True);meshes=make(lod)
  root=bpy.data.objects.new(ID,None);bpy.context.scene.collection.objects.link(root)
  for k,v in {'assetId':ID,'sku':'FS-315','lod':lod,'sourceEdition':'2026.08 Ver7.09.1J','nominalTableAttachedMm':[365,376,198],'workTablePlanReferenceMm':[317,180],'sourceBaseDepthMm':240,'sourceSealLengthMm':300,'sourceSealWidthsMm':[5,2],'sourceTableRestReference':True,'offNoBagNoCord':True,'tableAngleAndHousingDimensionsEstimated':True,'noSupportOrOperationAdmission':True}.items():root[k]=v
  for k,mesh in meshes.items():
   ob=bpy.data.meshes.new(k);ob.from_pydata([tuple(x/1000 for x in p)for p in mesh.v],[],mesh.f);ob.update();obj=bpy.data.objects.new(k,ob);bpy.context.scene.collection.objects.link(obj);obj.parent=root
   m=bpy.data.materials.new(k);m.use_nodes=True;q=m.node_tree.nodes.get('Principled BSDF')
   color=(.81,.78,.70,1);rough=.4;met=0
   if k in ('rubber_feet','timer_knob'):color=(.045,.043,.04,1);rough=.58
   elif k=='upper_pad':color=(.35,.38,.4,1);rough=.54
   elif k=='lower_sheet_proxy':color=(.40,.30,.20,1);rough=.65
   elif k=='control_face':color=(.62,.63,.60,1);rough=.42
   elif k=='status_lens_off':color=(.12,.17,.18,1);rough=.3
   q.inputs['Base Color'].default_value=color;q.inputs['Roughness'].default_value=rough;q.inputs['Metallic'].default_value=met
   ob.materials.append(m)
   for p in ob.polygons:p.use_smooth=False
  f=out/f'{ID}-{lod}.blend';g=out/f'{ID}-{lod}.glb'
  bpy.ops.wm.save_as_mainfile(filepath=str(f));bpy.ops.export_scene.gltf(filepath=str(g),export_format='GLB',export_extras=True,export_yup=True,export_texcoords=False,export_normals=True,export_materials='EXPORT')
  rows.append({'lod':lod,'triangles':sum(len(a.f)for a in meshes.values()),'draws':len(meshes),'perRoleTriangles':{k:len(a.f)for k,a in meshes.items()},'blend':{'bytes':f.stat().st_size,'sha256':H(f)},'glb':{'bytes':g.stat().st_size,'sha256':H(g)}})
 (out/'manifest.json').write_text(json.dumps({'terminal':'FUJI_FS315_GENERATION_ONLY','assetId':ID,'scope':'Fixed unpowered illustrated rest reference, table attached. Approximate housing, feet, sheet, dark indicator and controls; no heater internals, cable, bag, actual operation or support admission; no native/registry change.','rows':rows},indent=2))
if __name__=='__main__':main()
