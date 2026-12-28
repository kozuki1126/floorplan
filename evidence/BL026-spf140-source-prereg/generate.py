"""Independent SPF-140 D700/H850 optional source posture unmachined hood BODY only, UNEXECUTED.
No airflow, heat, fire, ducts, machining, mounting, support, functional installation or SKU admission.
"""
import bpy,math,sys,json
from pathlib import Path
OUT=Path(sys.argv[sys.argv.index('--')+1]);OUT.mkdir(parents=True,exist_ok=False)
RECS=[]
MATS={'body2B430':((.36,.39,.40,1),.62,.43),'apron400430':((.47,.49,.51,1),.68,.33),'drain430':((.39,.42,.44,1),.62,.40)}
def clear():
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
 for m in list(bpy.data.meshes):
  if not m.users:bpy.data.meshes.remove(m)
 for m in list(bpy.data.materials):
  if not m.users:bpy.data.materials.remove(m)
def build(lod):
 clear();V={k:[] for k in MATS};F={k:[] for k in MATS};parts=[]
 def add(name,mat,v,f):
  off=len(V[mat]);V[mat]+=v;F[mat]+=[tuple(off+i for i in q) for q in f]
  parts.append(dict(name=name,mat=mat,triangles=sum(len(q)-2 for q in f),bounds=[[min(p[k] for p in v) for k in range(3)],[max(p[k] for p in v) for k in range(3)]]))
 def box(name,mat,x0,x1,y0,y1,z0,z1):
  v=[(x0,y0,z0),(x1,y0,z0),(x1,y1,z0),(x0,y1,z0),(x0,y0,z1),(x1,y0,z1),(x1,y1,z1),(x0,y1,z1)]
  f=[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
  add(name,mat,v,f)
 def xplate(name,mat,x0,x1,yz):
  # CCW in Y,Z -> positive X. Side silhouette estimate from source overall and lower/upper300 runs.
  if sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(yz,yz[1:]+yz[:1]))<0:yz=yz[::-1]
  n=len(yz);v=[(x,y,z) for x in (x0,x1) for y,z in yz]
  f=[tuple(reversed(range(n))),tuple(n+i for i in range(n))]
  for i in range(n):
   k=(i+1)%n;f.append((i,k,n+k,n+i))
  add(name,mat,v,f)
 # Actual unmachined top/closed rear, 1mm sheets. Local bottom Z0 is not floor/fixture mount.
 box('uncut upper sheet 1mm','body2B430',-700,700,-350,350,849,850)
 box('rear sheet 1mm','body2B430',-698.8,698.8,349,350,0,848.8)
 # Rear lower side span300; front apron nominal300 measured to outer top including top seam.
 side=[(50,0),(350,0),(350,848.8),(-350,848.8),(-350,550)]
 xplate('left 1mm side skin','body2B430',-700,-699,side)
 xplate('right 1mm side skin','body2B430',699,700,side)
 box('front upper #400 apron skin 1mm','apron400430',-698.8,698.8,-350,-349,550,848.8)
 # No panel spanning bottom/sloping front opening. Edge bars approximate source drain/fold silhouette only.
 for name,a,b in [('left',-698.8,-685.8),('right',685.8,698.8)]:
  box(name+' lower edge drain strip','drain430',a,b,50.3,329.8,.2,1.2)
  y0,z0=-349.0,550.5;y1,z1=49.7,2.3;norm=math.hypot(y1-y0,z1-z0)
  ny=-(z1-z0)/norm;nz=(y1-y0)/norm
  yz=[(y0,z0),(y1,z1),(y1+ny,z1+nz),(y0+ny,z0+nz)]
  xplate(name+' diagonal edge fold 1mm normal','drain430',a,b,yz)
 box('rear lower edge strip','drain430',-685.6,685.6,330,348.8,.2,1.2)
 box('rear folded short edge lip estimate','drain430',-685.6,685.6,330,331,1.4,11)
 if lod!='far':
  # Pressed detail approximated, not load-support structure.
  for name,x0,x1 in [('left',-698.8,-698.2),('right',698.2,698.8)]:
   for i,(y,z) in enumerate([(25,175),(-65,340),(-180,450)]):
    xplate(name+' shallow rib '+str(i),'body2B430',x0,x1,[(y,z),(y+145,z+200),(y+149,z+197),(y+4,z-3)])
  box('front lower short folded lip estimate','drain430',-685.6,685.6,-348.8,-347.8,550.2,563)
 for mat,(rgba,metal,rough) in MATS.items():
  m=bpy.data.materials.new(mat);m.use_nodes=True;m.diffuse_color=rgba
  bs=m.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=rgba;bs.inputs['Metallic'].default_value=metal;bs.inputs['Roughness'].default_value=rough
  mesh=bpy.data.meshes.new(mat+' independent batch');mesh.from_pydata([[v*.001 for v in p] for p in V[mat]],[],F[mat]);mesh.update()
  ob=bpy.data.objects.new(mat,mesh);bpy.context.collection.objects.link(ob);mesh.materials.append(m)
  ob['assetId']='santa-spf140-d700-h850-unmachined-reference';ob['sku']='SPF-140';ob['source_dimensions_mm']=[1400,700,850];ob['sheetThicknessMm']=1;ob['frontApronMm']=300
  ob['scope']='dry unmachined body reference only, closed roof+rear, true open lower/sloped front; no filter/damper/grille/duct/mount/airflow/hot equipment/fire/installation certification'
  ob.select_set(True)
 bpy.context.view_layer.objects.active=next(iter(bpy.context.selected_objects))
 bpy.ops.wm.save_as_mainfile(filepath=str(OUT/f'spf140-d700-h850-{lod}.blend'))
 bpy.ops.export_scene.gltf(filepath=str(OUT/f'spf140-d700-h850-{lod}.glb'),export_format='GLB',export_yup=True,export_extras=True,use_selection=True)
 tris=sum(r['triangles'] for r in parts);assert tris=={'near':224,'mid':224,'far':140}[lod]
 return dict(lod=lod,triangles=tris,draws=3,sourceWDH=[1400,700,850],sourceSheet=1,sourceFrontApron=300,modelRearLower=300,sideProfile=side,parts=parts)
for lod in ['near','mid','far']:RECS.append(build(lod))
(OUT/'manifest.json').write_text(json.dumps(RECS,indent=2))
