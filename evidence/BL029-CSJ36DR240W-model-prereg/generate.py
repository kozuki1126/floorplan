#!/usr/bin/env python3
"""Analytic independent CSJ36DR240W closed-OFF reference. Millimetres; no source photo pixels."""
import collections,json,math,sys,hashlib
from pathlib import Path
ID='citizen-csj36dr240w-closed-off-reference'
MATS={'white_coated_shell_proxy':((.61,.64,.66,1),.18,.42),'white_closed_drawer_face_proxy':((.59,.62,.64,1),.18,.42),'silver_center_lock_proxy':((.46,.48,.49,1),.78,.27),'dark_rubber_and_lock_proxy':((.035,.038,.040,1),.08,.70)}
def sub(a,b):return tuple(x-y for x,y in zip(a,b))
def cross(a,b):return(a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def dot(a,b):return sum(x*y for x,y in zip(a,b))
class Mesh:
 def __init__(self):self.v=[];self.f=[];self.idx={}
 def tri(self,a,b,c):
  ids=[]
  for p in (a,b,c):
   p=tuple(round(float(x),9)for x in p)
   if p not in self.idx:self.idx[p]=len(self.v);self.v.append(p)
   ids.append(self.idx[p])
  assert len(set(ids))==3 and dot(cross(sub(b,a),sub(c,a)),cross(sub(b,a),sub(c,a)))>1e-14
  self.f.append(ids)
 def quad(self,a,b,c,d):self.tri(a,b,c);self.tri(a,c,d)
 def strip(self,a,b):
  assert len(a)==len(b)
  for i in range(len(a)):j=(i+1)%len(a);self.quad(a[i],a[j],b[j],b[i])
 def fan(self,p,centre):
  for i in range(len(p)):self.tri(p[i],p[(i+1)%len(p)],centre)
 def oriented(self):
  # Each independent closed component; orientation corrected only from analytic topology.
  es=collections.defaultdict(list)
  for i,t in enumerate(self.f):
   for a,b in zip(t,t[1:]+t[:1]):es[tuple(sorted((a,b)))].append((i,a,b))
  adj=collections.defaultdict(list)
  for k,r in es.items():
   assert len(r)==2,(k,r)
   (i,a,b),(j,c,d)=r;adj[i].append((j,a==c));adj[j].append((i,a==c))
  flips={};parts=[]
  for i in range(len(self.f)):
   if i in flips:continue
   flips[i]=False;stack=[i];comp=[]
   while stack:
    k=stack.pop();comp.append(k)
    for j,flip in adj[k]:
     wanted=flips[k]^flip
     if j in flips:assert flips[j]==wanted
     else:flips[j]=wanted;stack.append(j)
   for k in comp:
    if flips[k]:self.f[k][1],self.f[k][2]=self.f[k][2],self.f[k][1]
   vol=sum(dot(self.v[self.f[k][0]],cross(self.v[self.f[k][1]],self.v[self.f[k][2]]))/6 for k in comp)
   assert abs(vol)>1e-6
   if vol<0:
    for k in comp:self.f[k][1],self.f[k][2]=self.f[k][2],self.f[k][1]
   parts.append(len(comp))
  return parts
def mids(q):
 out=[]
 for a,b in zip(q,q[1:]+q[:1]):out.extend([a,tuple((x+y)/2 for x,y in zip(a,b))])
 return out
def base_rect(x0,x1,z0,z1,y):
 return mids([(x0,y,z0),(x1,y,z0),(x1,y,z1),(x0,y,z1)])
def shell_grid(lod):
 # Full shell nominal body datum W278, D395, Z10..108 plus feet to FL0.
 # Front recess is visual closed-drawer reveal only, not modeled internal clearance.
 # Rear small mounting/security shapes are photograph-backed shallow proxies, exact hole sizes not sourced.
 m=Mesh();xs=[-139,-125,-115,-105,-95,139];zs=[10,20,33,108];yf=-197.5;yr=197.5
 def seq(v):
  return [x for a,b in zip(v,v[1:])for x in (a,(a+b)/2)]+[v[-1]]
 xx=seq(xs);zz=seq(zs)
 base=[(x,10)for x in xx[:-1]]+[(139,z)for z in zz[:-1]]+[(x,108)for x in xx[:0:-1]]+[(-139,z)for z in zz[:0:-1]]
 assert len(base)==32
 if lod=='far':base=[(-139,10),(139,10),(139,108),(-139,108)]
 def ring(y,inner=False):
  return [(x*132/139,y,17+(z-10)*84/98) if inner else (x,y,z)for x,z in base]
 outerF,outerR,innerF,innerBack=ring(yf),ring(yr),ring(yf,True),ring(-187.5,True)
 m.strip(outerF,outerR);m.strip(outerF,innerF);m.strip(innerF,innerBack);m.fan(innerBack,(0,-187.5,59))
 if lod=='far':
  m.fan(outerR,(0,yr,59));return m
 for i,(x0,x1) in enumerate(zip(xs,xs[1:])):
  for j,(z0,z1) in enumerate(zip(zs,zs[1:])):
   p=base_rect(x0,x1,z0,z1,yr);cx=(x0+x1)/2;cz=(z0+z1)/2
   special=(j==1 and i in(1,3) and lod!='far')
   if not special:m.fan(p,(cx,yr,cz));continue
   # Rear right in rear view is x negative. Slot to right of circular hole.
   if i==1:inner=base_rect(cx-2.5,cx+2.5,cz-4,cz+4,yr)
   else:
    inner=[(cx+1.8*math.cos(math.atan2(z-cz,x-cx)),yr,cz+1.8*math.sin(math.atan2(z-cz,x-cx)))for x,_,z in p]
   deep=[(x,yr-1.5,z)for x,_,z in inner]
   m.strip(p,inner);m.strip(inner,deep);m.fan(deep,(cx,yr-1.5,cz))
 return m
def box(m,x0,x1,y0,y1,z0,z1):
 a=[(x0,y0,z0),(x1,y0,z0),(x1,y0,z1),(x0,y0,z1)];b=[(x,y1,z)for x,_,z in a]
 m.strip(a,b);m.quad(*a);m.quad(*b)
def circle(n,x,y,z,r,axis):
 if axis=='y':return [(x+r*math.cos(i*2*math.pi/n),y,z+r*math.sin(i*2*math.pi/n))for i in range(n)]
 return [(x+r*math.cos(i*2*math.pi/n),y+r*math.sin(i*2*math.pi/n),z)for i in range(n)]
def cyl(m,n,x,y,z,r,delta,axis):
 a=circle(n,x,y,z,r,axis);b=circle(n,x,y+delta if axis=='y'else y,z+delta if axis=='z'else z,r,axis)
 m.strip(a,b);m.fan(a,(x,y,z));m.fan(b,(x,y+delta if axis=='y'else y,z+delta if axis=='z'else z))
def lock(m,n):
 # y=-200.0 estimated lock projection, not manufacturer's 395mm maximum.
 # Centered lock and dark recess approximate, no key or operation.
 a=circle(n,0,-196.5,44,7.5,'y');b=circle(n,0,-200,44,6.8,'y');c=circle(n,0,-196.5,44,4.1,'y');d=circle(n,0,-200,44,4.1,'y')
 m.strip(a,b);m.strip(b,d);m.strip(d,c);m.strip(c,a)
def build(lod):
 n={'near':24,'mid':12,'far':8}[lod]
 # 278×395×108 nominal envelope excluding the estimated +2.5 key projection.
 # Feet x±124 from interpreted 248 sketch dimension ONLY a proxy; diameter 15 estimated;
 # Y centers 30 and 382 from documented side datum and pitch.
 result={k:Mesh()for k in MATS};result['white_coated_shell_proxy']=shell_grid(lod)
 box(result['white_closed_drawer_face_proxy'],-130.5,130.5,-196.5,-190.5,19,99)
 lock(result['silver_center_lock_proxy'],n)
 dark=result['dark_rubber_and_lock_proxy']
 for x in (-124,124):
  for y in (-167.5,184.5):cyl(dark,4 if lod=='far' else n,x,y,0,7.5,10,'z')
 cyl(dark,n,0,-198.5,44,3.95,2,'y')
 parts={k:m.oriented()for k,m in result.items()}
 return result,parts
def H(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def main():
 import bpy
 out=Path(sys.argv[sys.argv.index('--')+1]);assert not out.exists();out.mkdir()
 rows=[]
 for lod in ('near','mid','far'):
  bpy.ops.wm.read_factory_settings(use_empty=True);meshes,parts=build(lod)
  root=bpy.data.objects.new(ID,None);bpy.context.scene.collection.objects.link(root)
  root['assetId']=ID;root['sku']='CSJ36DR240W';root['lod']=lod
  root['nominalMm']=[278,395,108];root['modeledReferenceMm']=[278,397.5,108];root['lockProjectionBeyondBodyEstimatedMm']=2.5
  root['footXAndDiameterEstimated']=True;root['rearHolesShallowVisualProxy']=True;root['rearProxyOmittedFar']=lod=='far';root['closedUnloadedOFF']=True;root['notHostOrMounted']=True
  for k,mesh in meshes.items():
   objData=bpy.data.meshes.new(k);objData.from_pydata([tuple(x/1000 for x in v)for v in mesh.v],[],mesh.f);objData.update()
   obj=bpy.data.objects.new(k,objData);bpy.context.scene.collection.objects.link(obj);obj.parent=root
   mat=bpy.data.materials.new(k);mat.use_nodes=True;q=mat.node_tree.nodes.get('Principled BSDF');rgb,metal,rough=MATS[k];q.inputs['Base Color'].default_value=rgb;q.inputs['Metallic'].default_value=metal;q.inputs['Roughness'].default_value=rough;objData.materials.append(mat)
   for p in objData.polygons:p.use_smooth=False
  f=out/f'{ID}-{lod}.blend';glb=out/f'{ID}-{lod}.glb';bpy.ops.wm.save_as_mainfile(filepath=str(f));bpy.ops.export_scene.gltf(filepath=str(glb),export_format='GLB',export_extras=True,export_yup=True,export_texcoords=False,export_normals=True,export_materials='EXPORT')
  rows.append({'lod':lod,'triangles':sum(len(m.f)for m in meshes.values()),'draws':len(meshes),'components':parts,'blend':{'bytes':f.stat().st_size,'sha256':H(f)},'glb':{'bytes':glb.stat().st_size,'sha256':H(glb)}})
 (out/'manifest.json').write_text(json.dumps({'terminal':'CITIZEN_CSJ36DR240W_GENERATION_ONLY','assetId':ID,'nominalMm':[278,395,108],'modeledReferenceMm':[278,397.5,108],'scope':'closed OFF source datum and explicit model projection hypothesis; exact physical maximum, foot diameter/x, panel thickness, hole sizes/assembly, support, electrical, operation, load, installation, authorization unknown; no registry/place','rows':rows},indent=2))
if __name__=='__main__':main()
