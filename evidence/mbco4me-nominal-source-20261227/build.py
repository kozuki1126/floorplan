"""Run only with explicit CPU grant: Blender background. Candidate reference only."""
import bpy,bmesh,sys,os,math,json,sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from geometry import ASSET,LIMITS,MATS,geometry
args=sys.argv[sys.argv.index('--')+1:]
assert len(args)==2 and args[1]=='--nominal-reference-only','explicit provisional scope required'
OUT=Path(args[0]);assert not OUT.exists();OUT.mkdir(parents=True)
for lod in LIMITS:
 bpy.ops.wm.read_factory_settings(use_empty=True)
 parts=geometry(lod)
 sc=bpy.context.scene;sc.unit_settings.system='METRIC'
 sc['assetId']=ASSET;sc['scope']='nominal planning reference only; source projection/appearance/operation HOLD'
 sc['nominalDimensions_mm']='700 x 700 x 580';sc['source']='Maruzen MBCO-4ME official item bakery_090; 2026.7 catalog printed27 image and drawing'
 for name,(rgba,metal,rough) in MATS.items():
  mat=bpy.data.materials.new(name);mat.use_nodes=True;mat.diffuse_color=rgba
  bs=mat.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=rgba;bs.inputs['Metallic'].default_value=metal;bs.inputs['Roughness'].default_value=rough
  if name=='Door_glass_proxy':
   bs.inputs['Transmission Weight'].default_value=.88;bs.inputs['IOR'].default_value=1.45
  vv=[];ff=[];roles=[]
  for p in (p for p in parts if p['mat']==name):
   k=len(vv);vv += [tuple(x*.001 for x in v)for v in p['v']];ff += [tuple(k+i for i in f)for f in p['f']];roles.append(p['role'])
  assert roles
  m=bpy.data.meshes.new(name);m.from_pydata(vv,[],ff);m.update()
  assert not m.validate(verbose=False,clean_customdata=False),name
  bm=bmesh.new();bm.from_mesh(m);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
  assert all(e.is_manifold and e.is_contiguous for e in bm.edges),name
  seen=set();count=0
  for f in bm.faces:
   if f in seen:continue
   cc=set();stack=[f]
   while stack:
    q=stack.pop()
    if q in cc:continue
    cc.add(q);stack+= [r for e in q.edges for r in e.link_faces if r not in cc]
   seen|=cc;count+=1;vs={v for q in cc for v in q.verts}
   ref=tuple(math.fsum(float(v.co[i])for v in vs)/len(vs)for i in range(3))
   terms=[]
   for q in cc:
    u=[tuple(float(v.co[i])-ref[i]for i in range(3))for v in q.verts];a=u[0]
    for j in range(1,len(u)-1):
     b,c=u[j:j+2];terms.append(a[0]*(b[1]*c[2]-b[2]*c[1])+a[1]*(b[2]*c[0]-b[0]*c[2])+a[2]*(b[0]*c[1]-b[1]*c[0]))
   assert math.fsum(terms)/6>0,(lod,name,'non-positive signed volume')
  assert count==len(roles),(name,count,len(roles))
  bm.to_mesh(m);bm.free();m.update()
  o=bpy.data.objects.new(name,m);sc.collection.objects.link(o);o.data.materials.append(mat)
  o['assetId']=ASSET;o['lod']=lod;o['sourceRoles_JSON']=json.dumps(roles);o['scope']='provisional static shape; not occupied envelope, not installation; no registry'
 tri=sum(sum(len(p.vertices)-2 for p in o.data.polygons)for o in sc.objects if o.type=='MESH')
 assert tri<=LIMITS[lod],(lod,tri)
 b=OUT/(ASSET+'-'+lod+'.blend');g=OUT/(ASSET+'-'+lod+'.glb')
 bpy.ops.wm.save_as_mainfile(filepath=str(b))
 bpy.ops.export_scene.gltf(filepath=str(g),export_format='GLB',export_yup=True,export_apply=True,export_animations=False,export_extras=True)
 assert g.stat().st_size<=1048576
 print('NOMINAL_REFERENCE_RAW_NOT_ADOPTED',lod,tri,len(MATS),g.stat().st_size,flush=True)
