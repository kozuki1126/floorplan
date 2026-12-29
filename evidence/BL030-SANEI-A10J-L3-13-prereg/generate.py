#!/usr/bin/env python3
"""SANEI A10J-L3-13 x300 fixed-pose, unmounted independent visual reference.
Millimetres: x transverse, +y away from rear wall datum, z above outlet lip.
Source datums exact; estimated handle width, lip/pipe bend radius and body profile.
No threads/internal plumbing/install/rotation/flow/load/actual operation certification."""
import math,json,sys,hashlib,collections
from pathlib import Path
ID='sanei-a10j-l3-13-x300-unmounted-static-reference'
ROLES=('wall_seat','connection_stub','cast_body','bonnet','handle','index_cap','spout_union','spout_pipe','outlet_rim')
def sub(a,b):return tuple(x-y for x,y in zip(a,b))
def cross(a,b):return (a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def dot(a,b):return sum(x*y for x,y in zip(a,b))
class Mesh:
 def __init__(self):self.v=[];self.f=[]
 def solid(self,rings,cap=True,closed=False):
  n=len(rings[0]);assert all(len(r)==n for r in rings)
  off=len(self.v);start=len(self.f)
  for r in rings:self.v.extend(r)
  for i in range(len(rings) if closed else len(rings)-1):
   a=off+i*n;b=off+((i+1)%len(rings))*n
   for j in range(n):
    k=(j+1)%n;self.f.extend([(a+j,a+k,b+k),(a+j,b+k,b+j)])
  if cap:
   assert not closed
   for k in (0,len(rings)-1):
    r=rings[k];c=len(self.v);self.v.append(tuple(sum(v[i]for v in r)/n for i in range(3)));a=off+k*n
    for j in range(n):
     l=(j+1)%n;self.f.append((c,a+l,a+j)if k==0 else (c,a+j,a+l))
  v=sum(dot(self.v[a],cross(self.v[b],self.v[c]))for a,b,c in self.f[start:])/6
  assert abs(v)>1e-8
  if v<0:self.f[start:]=[(a,c,b)for a,b,c in self.f[start:]]
 def audit(self):
  E=collections.defaultdict(list)
  for a,b,c in self.f:
   v=cross(sub(self.v[b],self.v[a]),sub(self.v[c],self.v[a]));assert dot(v,v)>1e-12
   for x,y in [(a,b),(b,c),(c,a)]:E[tuple(sorted((x,y)))].append((x,y))
  assert all(len(t)==2 and t[0]==t[1][::-1]for t in E.values())
def circle(n):return [2*math.pi*i/n for i in range(n)]
def ring_y(y,z,r,n,x=0):return [(x+r*math.cos(a),y,z+r*math.sin(a))for a in circle(n)]
def ring_z(y,z,r,n,x=0):return [(x+r*math.cos(a),y+r*math.sin(a),z)for a in circle(n)]
def lathe_z(m,y,profile,n):m.solid([ring_z(y,z,r,n)for z,r in profile])
def lathe_y(m,z,profile,n):m.solid([ring_y(y,z,r,n)for y,r in profile])
def collar(m,y,profile,n):m.solid([ring_z(y,z,r,n)for z,r in profile],cap=False,closed=True)
def sweep_yz(m,points,n):
 rings=[]
 for i,(y,z,r) in enumerate(points):
  if i==0:dy,dz=points[1][0]-y,points[1][1]-z
  elif i==len(points)-1:dy,dz=y-points[i-1][0],z-points[i-1][1]
  else:dy,dz=points[i+1][0]-points[i-1][0],points[i+1][1]-points[i-1][1]
  l=math.hypot(dy,dz);assert l>0;dy/=l;dz/=l
  # For straight vertical ends use exact normal plane; no endpoint rounding.
  if i==0 or i==len(points)-1:
   if abs(dy)<1e-9:dy=0;dz=math.copysign(1,dz)
  rings.append([(r*math.cos(a),y-r*math.sin(a)*dz,z+r*math.sin(a)*dy)for a in circle(n)])
 m.solid(rings)
def handle_rings(m,n):
 # Source top view: triangular rounded three-arm knob. Width56 is an estimate.
 a=circle(n);xy=[((22+7*math.cos(3*(t-math.pi/2)))*math.cos(t),(22+7*math.cos(3*(t-math.pi/2)))*math.sin(t))for t in a]
 sx=28/max(abs(x)for x,y in xy);sy=28/max(abs(y)for x,y in xy)
 rings=[]
 for z,k in [(138,.83),(140,1),(147,.99),(150,.82)]:
  rings.append([(x*sx*k,45+y*sy*k,z)for x,y in xy])
 m.solid(rings)
def make(lod):
 n={'near':32,'mid':16,'far':8}[lod];steps={'near':12,'mid':6,'far':3}[lod]
 m={k:Mesh()for k in ROLES}
 # flange back plane y=0, OD46 exact, thread protrusion -14 (thread not modeled).
 lathe_y(m['wall_seat'],95,[(0,23),(1.2,23),(2,22)],n)
 lathe_y(m['connection_stub'],95,[(-14,9.8),(-12,10.5),(0,10.5)],n)
 # Analytic visual proxy cast contour: valve center y=45, swivel center y=80.
 sweep_yz(m['cast_body'],[(2,95,8),(17,95,9),(35,95,13),(48,95,14),(60,94,13),(75,87,12),(80,76,11),(80,69,10)],n)
 lathe_z(m['cast_body'],45,[(86,14),(102,15),(112,12),(121,12)],n)
 lathe_z(m['bonnet'],45,[(120,12),(121,14),(129,14),(130,11)],6)
 lathe_z(m['handle'],45,[(129,6),(133,7),(137,10),(139,8)],n)
 handle_rings(m['handle'],max(n,12))
 lathe_z(m['index_cap'],45,[(150,6),(152,6),(153,5.6)],n)
 # Pipe union hex, sleeve radius estimated, source PA10J-61X3-16 300-long pipe.
 lathe_z(m['spout_union'],80,[(65,10),(66,14),(73,14),(74,11)],6)
 pts=[(80,68,8),(80,63,8)]
 for i in range(1,steps+1):
  a=(math.pi/2)*i/steps;pts.append((110-30*math.cos(a),63-30*math.sin(a),8))
 pts.append((350,33,8))
 for i in range(1,steps+1):
  a=(math.pi/2)*i/steps;pts.append((350+30*math.sin(a),3+30*math.cos(a),8))
 # Continue vertical to lip seat; exact tangent at lower endpoint.
 pts.append((380,2,8))
 sweep_yz(m['spout_pipe'],pts,n)
 # Visible outlet lip has shallow recess (2mm) only, no through pipe/hydraulic statement.
 collar(m['outlet_rim'],380,[(0,9),(2,9),(4,8),(4,6),(0,6)],n)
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
  for k,v in {'assetId':ID,'sku':'A10J-L3-13','drawingReference':'A10J-L3-13X300','lod':lod,'wallDatumYmm':0,'connectionAxisZmm':95,'threadProjectionMm':14,'seatDiameterMm':46,'valveAxisYmm':45,'swivelAxisYmm':80,'outletAxisYmm':380,'outletLipZmm':0,'drawnTopZmm':153,'pipeCenterDistanceMm':300,'modeledEnvelopeMm':[56,403,153],'estimatedWidthAndOutletLip':True,'handleLiftSourceMm':5,'unmountedStaticNonFunctional':True}.items():root[k]=v
  for k,mesh in meshes.items():
   o=bpy.data.meshes.new(k);o.from_pydata([tuple(x/1000 for x in p)for p in mesh.v],[],mesh.f);o.update();obj=bpy.data.objects.new(k,o);bpy.context.scene.collection.objects.link(obj);obj.parent=root
   mat=bpy.data.materials.new(k);mat.use_nodes=True;q=mat.node_tree.nodes.get('Principled BSDF')
   q.inputs['Base Color'].default_value=(.55,.57,.59,1)if k!='index_cap'else(.025,.27,.60,1)
   q.inputs['Metallic'].default_value=.9 if k!='index_cap'else 0
   q.inputs['Roughness'].default_value=.2 if k!='index_cap'else .35
   o.materials.append(mat)
   # Flat face proof; source-geometry readback, no actual chrome reflectance.
   for p in o.polygons:p.use_smooth=False
  f=out/f'{ID}-{lod}.blend';g=out/f'{ID}-{lod}.glb'
  bpy.ops.wm.save_as_mainfile(filepath=str(f));bpy.ops.export_scene.gltf(filepath=str(g),export_format='GLB',export_extras=True,export_yup=True,export_texcoords=False,export_normals=True,export_materials='EXPORT')
  rows.append({'lod':lod,'triangles':sum(len(m.f)for m in meshes.values()),'draws':len(meshes),'perRoleTriangles':{k:len(v.f)for k,v in meshes.items()},'blend':{'bytes':f.stat().st_size,'sha256':H(f)},'glb':{'bytes':g.stat().st_size,'sha256':H(g)}})
 (out/'manifest.json').write_text(json.dumps({'terminal':'SANEI_A10J_L3_GENERATION_ONLY','assetId':ID,'modeledEnvelopeMm':[56,403,153],'scope':'Uninstalled dry static visual reference; width/OD lip/body and bend radii estimated, source datum axis and drawn lift posture only. No mounted, functional, full swing, thread, load, pressure, flow or fit admission. No registry/native changes.','rows':rows},indent=2))
if __name__=='__main__':main()
