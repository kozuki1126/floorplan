#!/usr/bin/env python3
"""Independent HORKOS F1-530S unmounted rigid static visual reference, millimetres.
No hose/cup/blindplate/fire shutter/mount/installation, no airflow or functional certification."""
import collections,json,math,sys,hashlib
from pathlib import Path
ID='horkos-f1-530s-unmounted-rigid-reference'
# Identical reflective proxy for source SUS430 grades; distinct owner material slots, not measured BRDF.
NAMES=['chamber_top_open','chamber_rear_open','chamber_side_pair','chamber_front_header','chamber_front_inclined_frame','oil_pan_bottom_open','oil_pan_front_lip','rigid_drain_reference','F530_primary_frame','F530_secondary_frame','F530_primary_9_blades','F530_secondary_10_blades']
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

def polyarea(p):return sum(x*y2-x2*y for (x,y),(x2,y2)in zip(p,p[1:]+p[:1]))/2
def orient(a,b,c):return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
def triang(p):
 # Ear clipping, no fan across concave sheet profile. Static simple contour only.
 ids=list(range(len(p)))
 if polyarea(p)<0:ids.reverse()
 out=[]
 while len(ids)>3:
  found=False
  for k,j in enumerate(ids):
   i=ids[k-1];l=ids[(k+1)%len(ids)]
   if orient(p[i],p[j],p[l])<=1e-10:continue
   if any(min(orient(p[i],p[j],p[h]),orient(p[j],p[l],p[h]),orient(p[l],p[i],p[h]))>=-1e-10 for h in ids if h not in (i,j,l)):continue
   out.append((i,j,l));ids.pop(k);found=True;break
  assert found,p
 out.append(tuple(ids));return out
def prism(m,p,f,g):
 a=[f(x,y)for x,y in p];b=[g(x,y)for x,y in p];m.strip(a,b)
 for i,j,k in triang(p):m.tri(a[i],a[j],a[k]);m.tri(b[i],b[j],b[k])
def rect(x0,x1,y0,y1):return [(x0,y0),(x1,y0),(x1,y1),(x0,y1)]
def frame(m,outer,inner,f,g):
 a=[f(x,y)for x,y in outer];b=[f(x,y)for x,y in inner];c=[g(x,y)for x,y in outer];d=[g(x,y)for x,y in inner]
 m.strip(a,b);m.strip(c,d);m.strip(a,c);m.strip(b,d)
def bottom(x):return 18+(252.5-x)*11.6/505
Z=355.1
# Side slope is NOT dimensioned by maker. 60° nominal visual hypothesis from A vs P family trend,
# not measured fit; front outer ring 328 sloped, source P300 nominal cartridge 298 actual.
S=.5;C=math.sqrt(3)/2
def face(x,p,q):return (x,p*S+q*C,Z-40-p*C+q*S)
def side_extrude(m,x0,x1,low):
 p=[(0,Z-.6),(270-.6,Z-.6),(270-.6,low+.5),(167,low+.5),(0,Z-40)]
 prism(m,p,lambda y,z:(x0,y,z),lambda y,z:(x1,y,z))
def offset_profile(points,t):
 # Explicit mitered 2D sheet cross-section around polyline; bend radii unspecified.
 def unit(a,b):
  dx=b[0]-a[0];dy=b[1]-a[1];L=math.hypot(dx,dy);return (-dy/L,dx/L)
 ns=[unit(a,b)for a,b in zip(points,points[1:])]
 def shift(i,sign):
  n=ns[0] if i==0 else ns[-1] if i==len(points)-1 else tuple(ns[i-1][j]+ns[i][j]for j in range(2))
  if i not in (0,len(points)-1):
   den=n[0]*ns[i][0]+n[1]*ns[i][1];assert den>1e-6;n=(n[0]/den,n[1]/den)
  return (points[i][0]+sign*t*n[0]/2,points[i][1]+sign*t*n[1]/2)
 return [shift(i,1)for i in range(len(points))]+[shift(i,-1)for i in reversed(range(len(points)))]
def blades(m,stage,lod):
 # Source nominal two rows, pitch50, 9 + 10 actual plate counts.
 # Source cross-section includes 42/8 and 44.5/5.5 widths, 45/70-degree folds.
 # Exact bend radii and layer spacing not dimensioned; this is a static readable two-stage proxy only.
 centers=[50*(i-(8 if stage==1 else 9)/2)for i in range(9 if stage==1 else 10)]
 w=44.5 if stage==1 else 42.;sign=1 if stage==1 else -1;qbase=2 if stage==1 else 28
 r=6.;dx=r*math.cos(math.radians(70));dy=r*math.sin(math.radians(70));slope=10
 if lod=='far':pts=[(-w/2,qbase+sign*10),(w/2,qbase+sign*10)] # all stages/width/pitch retained, flattened only Far
 elif lod=='mid':pts=[(-w/2,qbase+sign*slope),(-w/2+slope,qbase),(w/2-slope,qbase),(w/2,qbase+sign*slope)]
 else:pts=[(-w/2+dx,qbase+sign*(slope-dy)),(-w/2,qbase+sign*slope),(-w/2+slope,qbase),(w/2-slope,qbase),(w/2,qbase+sign*slope),(w/2-dx,qbase+sign*(slope-dy))]
 contour=offset_profile(pts,.4)
 # Frame width actual498, stage x shifts. Longitudinal blade length not directly dimensioned: 260mm proxy.
 for x in centers:prism(m,[(u+x,v)for u,v in contour],lambda u,v:face(u,34,v),lambda u,v:face(u,294,v))
def cassette_frame(m,qfront,qback):
 # Source frame t0.4, L-fold reference. Precise flange widths are estimated; full cartridge datum exact.
 d=.4 if qback>qfront else -.4
 O=rect(-249,249,15,313);I=rect(-248.6,248.6,15.4,312.6);F=rect(-247,247,32,296)
 def ring(p,q):return [face(x,y,q)for x,y in p]
 loops=[ring(O,qfront),ring(O,qback),ring(I,qback),ring(I,qfront+d),ring(F,qfront+d),ring(F,qfront)]
 for a,b in zip(loops,loops[1:]+loops[:1]):m.strip(a,b)
def circ_outline(x,y,r,ang):return [(x+r*math.cos(a),y+r*math.sin(a))for a in ang]
def build(lod):
 m={k:Mesh()for k in NAMES}
 # W503 D270 top plate, 423×185 opening, front/rear setback 40/45.
 frame(m[NAMES[0]],rect(-251.5,251.5,0,270),rect(-211.5,211.5,40,225),lambda x,y:(x,y,Z-.6),lambda x,y:(x,y,Z))
 # rear opening source 423×207, upper edge40 below top datum; no blind closure.
 outer=[(-251.5,bottom(-251.5)+.5),(251.5,bottom(251.5)+.5),(251.5,Z-.6),(-251.5,Z-.6)]
 inner=rect(-211.5,211.5,Z-40-207,Z-40)
 frame(m[NAMES[1]],outer,inner,lambda x,z:(x,269.4,z),lambda x,z:(x,270,z))
 side_extrude(m[NAMES[2]],-251.5,-250.9,bottom(-251.5));side_extrude(m[NAMES[2]],250.9,251.5,bottom(251.5))
 # Front header source height40 from top. Source panel thickness 0.6.
 prism(m[NAMES[3]],rect(-251.5,251.5,Z-40,Z-.6),lambda x,z:(x,0,z),lambda x,z:(x,.6,z))
 # Inclined face frame, exact cassette external clearance as visual reference only.
 frame(m[NAMES[4]],rect(-251.5,251.5,0,328),rect(-249.4,249.4,14.6,313.4),lambda x,p:face(x,p,0),lambda x,p:face(x,p,.6))
 # Oil-pan width505, bottom width103, left/right datum slope B/C, real drain aperture.
 # Connector center x=227.5 is 25mm from right edge; y=238 proxy from source lower depth.
 # 21mm outer, 13mm bore estimated G1/2 visual reference; no thread or flow claim.
 dx,dy=227.5,238;outer=rect(-252.5,252.5,167,270);n={'near':24,'mid':16,'far':8}[lod]
 angles=sorted(set([2*math.pi*i/n for i in range(n)]+[math.atan2(y-dy,x-dx)%(2*math.pi)for x,y in outer]))
 edge=[]
 for a in angles:
  cx=math.cos(a);cy=math.sin(a);tx=((252.5 if cx>0 else -252.5)-dx)/cx if abs(cx)>1e-12 else 1e12;ty=((270 if cy>0 else 167)-dy)/cy if abs(cy)>1e-12 else 1e12;k=min(tx,ty)
  edge.append((dx+k*cx,dy+k*cy))
 hole=circ_outline(dx,dy,6.5,angles);rim=circ_outline(dx,dy,10.5,angles)
 frame(m[NAMES[5]],edge,hole,lambda x,y:(x,y,bottom(x)),lambda x,y:(x,y,bottom(x)+.5))
 # Lower front lip between source pan front and approximate lower sloping frame, t0.5.
 p=[(-252.5,165,Z-40-328*C),(252.5,165,Z-40-328*C),(252.5,167,bottom(252.5)),(-252.5,167,bottom(-252.5))]
 q=[(x,y+.5,z)for x,y,z in p];m[NAMES[6]].strip(p,q);m[NAMES[6]].quad(*p);m[NAMES[6]].quad(*q)
 frame(m[NAMES[7]],rim,hole,lambda x,y:(x,y,0),lambda x,y:(x,y,bottom(x)))
 # Actual F-530 external cassette 498×298×30 in its own tilted reference coordinates.
 # Two frames source separate; seam .2mm is visual separation only. Border dimensions estimated.
 for role,q0,q1 in [(NAMES[8],0,14.9),(NAMES[9],30,15.1)]:cassette_frame(m[role],q0,q1)
 blades(m[NAMES[10]],1,lod);blades(m[NAMES[11]],2,lod)
 parts={k:v.oriented()for k,v in m.items()}
 return m,parts
def H(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def main():
 import bpy
 out=Path(sys.argv[sys.argv.index('--')+1]);assert not out.exists();out.mkdir()
 rows=[]
 for lod in ('near','mid','far'):
  bpy.ops.wm.read_factory_settings(use_empty=True);meshes,parts=build(lod)
  root=bpy.data.objects.new(ID,None);bpy.context.scene.collection.objects.link(root)
  for k,v in {'assetId':ID,'sku':'F1-530S','lod':lod,'nominalRigidExtentMm':[505,270,355.1],'cartridgeNominalMm':[500,300,30],'cartridgeActualMm':[498,298,30],'cartridgeSourceId':'F-530','slopeDegreesReferenceEstimate':60,'hoseCupBlindplateDamperOmitted':True,'mountHolesOmitted':True,'notMountedOrFunctional':True,'farBladeProfileFlattened':lod=='far','sourcePrimaryBladeCount':9,'sourceSecondaryBladeCount':10}.items():root[k]=v
  for k,mesh in meshes.items():
   o=bpy.data.meshes.new(k);o.from_pydata([tuple(x/1000 for x in p)for p in mesh.v],[],mesh.f);o.update();obj=bpy.data.objects.new(k,o);bpy.context.scene.collection.objects.link(obj);obj.parent=root
   mat=bpy.data.materials.new(k);mat.use_nodes=True;q=mat.node_tree.nodes.get('Principled BSDF');q.inputs['Base Color'].default_value=(.45,.47,.48,1);q.inputs['Metallic'].default_value=.80;q.inputs['Roughness'].default_value=.34;o.materials.append(mat)
   for p in o.polygons:p.use_smooth=False
  f=out/f'{ID}-{lod}.blend';glb=out/f'{ID}-{lod}.glb';bpy.ops.wm.save_as_mainfile(filepath=str(f));bpy.ops.export_scene.gltf(filepath=str(glb),export_format='GLB',export_extras=True,export_yup=True,export_texcoords=False,export_normals=True,export_materials='EXPORT')
  rows.append({'lod':lod,'triangles':sum(len(m.f)for m in meshes.values()),'draws':len(meshes),'components':parts,'blend':{'bytes':f.stat().st_size,'sha256':H(f)},'glb':{'bytes':glb.stat().st_size,'sha256':H(glb)}})
 (out/'manifest.json').write_text(json.dumps({'terminal':'HORKOS_F1_530S_GENERATION_ONLY','assetId':ID,'nominalRigidExtentMm':[505,270,355.1],'scope':'Source dimension assembly and one cassette. Angle/bends/pan lip/recess/drain routing visual hypotheses; no hose, cup, mounting, fire, air flow, installation, placing, registry or safety claim; exact1連 photo not available, whole visual HOLD.','rows':rows},indent=2))
if __name__=='__main__':main()
