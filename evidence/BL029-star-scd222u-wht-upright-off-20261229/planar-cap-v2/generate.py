"""Star SCD222U WHT upright OFF, source-reference body only, no cable."""
import bpy,math,sys,pathlib,json,hashlib
O=pathlib.Path(sys.argv[sys.argv.index('--')+1])
if O.exists():raise SystemExit('fresh out required')
O.mkdir(parents=True)
# Source official drawing sp07_02_ill_01.png: W141±0.5, panel H65±0.5,
# thickness13±0.5, overall H79±1, base D60±0.5 W114.7±0.5,
# upright solid side view, dashed alternative max40deg. Cable1350 excluded.
# +Y customer-facing, local Z0 support datum only, no auto host.
def material(name,color,rough):
 m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);m.use_nodes=True
 b=m.node_tree.nodes.get('Principled BSDF');b.inputs['Base Color'].default_value=(*color,1)
 b.inputs['Roughness'].default_value=rough
 return m
def mkmat():
 return [material('snow_white_case_estimate',(0.82,.83,.82),.31),
 material('black_gloss_bezel_estimate',(.014,.015,.018),.21),
 material('unlit_LCD_blank_reflectance_estimate',(.055,.066,.090),.29)]
def rr(w,h,r,n,cz=0):
 # x,z CCW. Corner radii are image estimates, not source dimensions.
 a,b=w/2,h/2;out=[]
 for cx,cy,t in [(a-r,b-r,0),(-a+r,b-r,90),(-a+r,-b+r,180),(a-r,-b+r,270)]:
  for j in range(n+1):
   v=math.radians(t+90*j/n);out.append((cx+r*math.cos(v),cy+cz+r*math.sin(v)))
 return out
def panel(mats,n):
 # y-back17 to y-front30, panel source 13mm thickness
 levels=[(17,138,62,4,46.5,0),(18,141,65,5,46.5,0),
         (29,141,65,5,46.5,0),(30,139,63,4,46.5,0),
         (30,137,61,3.7,46.5,1),(30,105,29,1,53,1),
         (29.4,104,28,.8,53,2)]
 rings=[[(x/1000,y/1000,z/1000) for x,z in rr(w,h,r,n,cz)] for y,w,h,r,cz,_ in levels]
 k=len(rings[0]);q=len(rings)
 faces=[tuple(range(k))];materials=[0]
 for i in range(q-1):
  for j in range(k):
   faces.append((i*k+j,(i+1)*k+j,(i+1)*k+(j+1)%k,i*k+(j+1)%k))
   materials.append(levels[i+1][5])
 # V2: explicit convex LCD cap center fan avoids the original Blender near
 # n-gon corner slivers while preserving every boundary vertex and plane.
 verts=sum(rings,[]);center=len(verts);verts.append((0,29.4/1000,53/1000))
 for j in range(k):
  faces.append((center,(q-1)*k+(j+1)%k,(q-1)*k+j));materials.append(2)
 return obj('SCD222U_upright_panel',verts,faces,mats,materials)
def obj(name,v,f,materials,idx):
 m=bpy.data.meshes.new(name);m.from_pydata(v,[],f);m.update()
 if m.validate(verbose=True):raise RuntimeError('unexpected repair')
 o=bpy.data.objects.new(name,m);bpy.context.collection.objects.link(o)
 for a in materials:m.materials.append(a)
 for p,i in zip(m.polygons,idx):p.material_index=i
 return o
def basepoly(w,d):
 # Eight-corner trapezoid estimated from official top/bottom drawing.
 a,b=w/2,d/2
 return [(a-5,-b),(a,-b+5),(.62*a,b-5),(.62*a-5,b),
         (-.62*a+5,b),(-.62*a,b-5),(-a,-b+5),(-a+5,-b)]
def base(mats):
 rings=[[(x/1000,y/1000,z/1000) for x,y in basepoly(w,d)] for w,d,z in
 [(112,58,0),(114.7,60,1.5),(114.7,60,8.5),(112,58,10)]]
 k=8;q=len(rings);f=[tuple(reversed(range(k)))]
 for i in range(q-1):
  for j in range(k):f.append((i*k+j,i*k+(j+1)%k,(i+1)*k+(j+1)%k,(i+1)*k+j))
 f.append(tuple(range((q-1)*k,q*k)))
 return obj('SCD222U_base',sum(rings,[]),f,mats[:1],[0]*len(f))
def support(mats,n):
 # Photo-derived plain central pedestal, exact connection at panel bottom z14,
 # no hinge/pivot assertion. No source load/rotating mechanism.
 loops=[[(x/1000,y/1000,z/1000) for x,y in rr(43,15,2,n,19)] for z in [10,14]]
 k=len(loops[0]);f=[tuple(reversed(range(k)))]
 for j in range(k):f.append((j,(j+1)%k,k+(j+1)%k,k+j))
 f.append(tuple(range(k,2*k)))
 return obj('SCD222U_support',sum(loops,[]),f,mats[:1],[0]*len(f))
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
rows=[]
mats=None
for lod,n in [('near',8),('mid',4),('far',2)]:
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
 if mats is None:
  for m in list(bpy.data.materials):
   if m.users==0:bpy.data.materials.remove(m)
  mats=mkmat()
 # Reuse identical material datablocks across LODs; Blender orphan mesh users
 # otherwise introduce suffixes .001/.002 on stable logical role names.
 objs=[panel(mats,n),base(mats),support(mats,n)]
 bpy.ops.object.select_all(action='DESELECT')
 for o in objs:o.select_set(True)
 bpy.context.view_layer.objects.active=objs[0]
 for o in objs:o['sourceScope']='SCD222U WHT upright unlit body; source sizes; estimated layer profiles; cable and mount excluded'
 p=O/f'star-scd222u-wht-upright-off-{lod}.glb'
 bpy.ops.export_scene.gltf(filepath=str(p),export_format='GLB',use_selection=True,export_yup=True,
 export_apply=False,export_extras=True,export_materials='EXPORT')
 for o in objs:o.data.calc_loop_triangles()
 rows.append(dict(lod=lod,triangles=sum(len(o.data.loop_triangles) for o in objs),bytes=p.stat().st_size,sha256=sha(p),file=p.name))
 if lod=='near':bpy.ops.wm.save_as_mainfile(filepath=str(O/'star-scd222u-wht-upright-off-near.blend'))
(O/'generation.json').write_text(json.dumps({'terminal':'SCD222U_WHT_UPRIGHT_OFF_PLANAR_CAP_V2_SOURCE_REFERENCE_ONLY','sourceEnvelopeMm':[141,60,79],
'panelMm':[141,13,65],'baseMaxWidthMm':114.7,'tiltSourceMaxDeg':40,'modeledTiltDeg':0,'cableReferenceMm':1350,
'actualCableModeled':False,'screenEmission':False,'outputPriceOrText':False,'nativeAdmission':False,'mountAdmission':False,'rows':rows},indent=2)+'\n')
