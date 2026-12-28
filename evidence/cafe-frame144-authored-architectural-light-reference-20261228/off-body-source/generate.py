#!/usr/bin/env python3
"""Independent approximate FYY56024K OFF body, exact SKU envelope only.
No real source copied, no hanger/light objects, no photometric/installation claims.
"""
import bpy,math,json,hashlib,argparse,sys
from pathlib import Path
SPEC='3adfe80135b92d0fc591175d060238ad0cd112fce5e16326bf2f85ceb5142774'
ROLES=['Body_Aluminum_Curved_Wings_OFF','Ends_ABS_Silver_OFF','Lower_Steel_Louver_OFF_reference','Lower_Opal_OFF_reference','Upper_Prism_OFF_reference']
MATS=[('silver_aluminum_body_off',(.43,.45,.48),.62,.31),('silver_abs_ends_off',(.40,.42,.45),.20,.42),('silver_steel_louver_off',(.32,.35,.38),.65,.36),('opal_lower_off_reference',(.72,.73,.74),0,.46),('prism_upper_off_reference',(.61,.63,.65),0,.36)]
def need(a,m):
 if not a:raise ValueError(m)
def sha(x):return hashlib.sha256(x).hexdigest()
def mm(v):return v/1000
def clear():
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
 for m in list(bpy.data.meshes):
  if m.users==0:bpy.data.meshes.remove(m)
 for m in list(bpy.data.materials):
  if m.users==0:bpy.data.materials.remove(m)
def material(d):
 n,c,metal,rough=d;m=bpy.data.materials.new(n);m.use_nodes=True;q=m.node_tree.nodes.get('Principled BSDF');q.inputs['Base Color'].default_value=(*c,1);q.inputs['Metallic'].default_value=metal;q.inputs['Roughness'].default_value=rough;q.inputs['Emission Color'].default_value=(0,0,0,1);q.inputs['Emission Strength'].default_value=0.;q.inputs['Alpha'].default_value=1.;m.diffuse_color=(*c,1);return m
class Parts:
 def __init__(self):self.v=[];self.f=[]
 def profile(self,x0,x1,yz):
  need(x1>x0 and len(yz)>=3,'valid profile');n=len(yz);area=sum(yz[i][0]*yz[(i+1)%n][1]-yz[(i+1)%n][0]*yz[i][1]for i in range(n));need(area>0,'CCW profile');o=len(self.v)
  self.v.extend([(mm(x),mm(y),mm(z))for x in (x0,x1)for y,z in yz]);self.f.append(tuple(o+i for i in reversed(range(n))));self.f.append(tuple(o+n+i for i in range(n)))
  for i in range(n):j=(i+1)%n;self.f.append((o+i,o+j,o+n+j,o+n+i))
 def box(self,x0,x1,y0,y1,z0,z1):self.profile(x0,x1,[(y0,z0),(y1,z0),(y1,z1),(y0,z1)])
 def object(self,role,mat,lod):
  m=bpy.data.meshes.new(role);m.from_pydata(self.v,[],self.f);m.validate(verbose=False);m.update();o=bpy.data.objects.new(role,m);bpy.context.collection.objects.link(o);m.materials.append(mat)
  o['physicalRoleReference']=role;o['sourceModel']='FYY56024K LT9';o['lod']=lod;o['sourceQualification']='EXACT_ENVELOPE_ONLY_APPROX_PROFILE_FAMILY_DRAWING';o['staticOff']=True;o['installationVerified']=False;return o
def low(q):return 56*((q-16)/118)**1.75
def high(q):return 61-3*((q-16)/118)**2
def make(lod):
 clear();mat=[material(d)for d in MATS];body,ends,louver,lower,upper=[Parts()for _ in ROLES]
 n={'near':24,'mid':12,'far':6}[lod];pos=[16+118*i/n for i in range(n+1)]
 for yy in [pos,[-q for q in reversed(pos)]]:
  yz=[(y,low(abs(y)))for y in yy]+[(y,high(abs(y)))for y in reversed(yy)]
  body.profile(-572,572,yz)
 # Central top cover split around two family-reference opaque optics; no emissive mesh.
 for x0,x1 in [(-572,-480),(-80,80),(480,572)]:body.box(x0,x1,-16,16,59,61)
 for x0,x1 in [(-480,-80),(80,480)]:
  upper.box(x0,x1,-12,12,59,61)
  body.box(x0,x1,-16,-12,59,61);body.box(x0,x1,12,16,59,61)
 # End reference profile closes body; cap thickness is illustrative, not exact SKU drawing.
 allY=[-q for q in reversed(pos)]+pos
 yzl=[(y,0 if abs(y)<=16 else low(abs(y)))for y in allY]
 yzh=[(y,61 if abs(y)<=16 else high(abs(y)))for y in reversed(allY)]
 for x0,x1 in [(-578,-572),(572,578)]:ends.profile(x0,x1,yzl+yzh)
 lower.box(-552,552,-15,15,8,10)
 if lod in ('near','mid'):
  # Adjacent FYY56020K drawing 31.6mm pitch & .6mm steel thickness; exact K24 count/profile unknown.
  for i in range(-17,18):x=31.6*i;louver.box(x-.3,x+.3,-16,16,0,7.8)
  louver.box(-572,-552,-16,16,0,7.8);louver.box(552,572,-16,16,0,7.8)
 else:
  # Explicit far-only visual proxy, not actual physical louver count or gap geometry.
  louver.box(-572,572,-16,16,0,1)
 objs=[a.object(role,m,lod)for a,role,m in zip((body,ends,louver,lower,upper),ROLES,mat)]
 for ob in objs:ob.select_set(True)
 bpy.context.view_layer.objects.active=objs[0]
 need(len(bpy.context.scene.objects)==5 and all(o.type=='MESH'for o in objs),'exact five meshes, no fixture emission or hanger objects')
 for ob in objs:
  ob.data.calc_loop_triangles();need(all(p.area>0 for p in ob.data.polygons),'no degenerate profile faces')
 return objs
def main():
 p=argparse.ArgumentParser();p.add_argument('--spec',type=Path,required=True);p.add_argument('--out',type=Path,required=True);a=p.parse_args(sys.argv[sys.argv.index('--')+1:]);b=a.spec.read_bytes();need(sha(b)==SPEC,'source spec exact');s=json.loads(b);need(s['stockFacts']['lengthMm']==1156 and s['stockFacts']['widthMm']==268 and s['stockFacts']['heightMm']==61,'exact catalog envelope');need(not a.out.exists()and not a.out.is_symlink(),'fresh output');a.out.mkdir(parents=True);rows=[]
 bpy.context.scene.unit_settings.system='METRIC';bpy.context.scene.unit_settings.scale_length=1
 for lod,budget in [('near',12000),('mid',3000),('far',500)]:
  objs=make(lod);n=sum(len(o.data.loop_triangles)for o in objs);need(n<=budget,'tri budget');pts=[o.matrix_world@v.co for o in objs for v in o.data.vertices];lo=[min(v[k]for v in pts)for k in range(3)];hi=[max(v[k]for v in pts)for k in range(3)];need(all(abs(x-y)<1e-6 for x,y in zip(lo,[-.578,-.134,0]))and all(abs(x-y)<1e-6 for x,y in zip(hi,[.578,.134,.061])),'exact local body envelope')
  path=a.out/(lod+'.glb');bpy.ops.export_scene.gltf(filepath=str(path),export_format='GLB',use_selection=True,export_yup=True,export_apply=True,export_extras=True,export_materials='EXPORT')
  bb=path.read_bytes();need(len(bb)<=1048576,'glb budget');rows.append({'lod':lod,'trianglesBlender':n,'boundsBlenderM':[lo,hi],'glbSha256':sha(bb),'bytes':len(bb),'roles':ROLES,'sourceScope':'body envelope exact, source appearance approximation; OFF no installation'})
 q={'terminal':'FYY56024K_OFF_BODY_GENERATION_PENDING_INDEPENDENT_RAW_GATE','sourceSpecSha256':SPEC,'generatorSha256':sha(Path(__file__).read_bytes()),'blenderVersion':bpy.app.version_string,'rows':rows,'registration':False,'qualityAdmission':False,'appearance':'HOLD_EXACT_APPROVED_DRAWING_MISSING','photometry':'UNKNOWN','installationVerified':False}
 (a.out/'generation-receipt.json').write_text(json.dumps(q,indent=2,ensure_ascii=False)+'\n');print(q['terminal'])
if __name__=='__main__':main()
