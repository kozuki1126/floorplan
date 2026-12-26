"""BL047 v011 pair visual source reference; no physical assembly/admission."""
import bpy,argparse,hashlib,json,sys,zipfile,math
from pathlib import Path
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
p=argparse.ArgumentParser();p.add_argument('--archive',type=Path,required=True);p.add_argument('--linked',type=Path,required=True);p.add_argument('--out',type=Path,required=True);a=p.parse_args(sys.argv[sys.argv.index('--')+1:])
sha=lambda b:hashlib.sha256(b).hexdigest()
assert bpy.app.version_string=='4.3.2'
assert sha(a.archive.read_bytes())=='02f20e37758a85a13394b4976e110703aefc119ca189f685d0b744500cdd8543'
ID0='storeexpress-61-651-3-1-black-net-double';ID1='storeexpress-61-651-4-1-black-net-double-linked-reference'
SH0='a836f6044fae49dd78e11647ebb0720b130848b0c57fb1616632eb7c499029dc';SH1='7d51340c68d0f58226f7af352eb77c68605d54b00dae687b108d479a2bd8f028'
q=a.linked/(ID1+'-near.glb');assert sha(q.read_bytes())==SH1
audit=json.loads((a.linked/'linked-raw-audit.json').read_text());assert audit['status'].startswith('PASS raw derivative proxy-only') and audit['registered'] is False and audit['records']['near']['candidateSHA256']==SH1 and audit['records']['near']['exactRetainedOrientedTrianglesAndNormals'] is True and audit['records']['near']['physicalAssemblyHOLD'] is True
assert not list(a.linked.glob('*.blend'))
a.out.mkdir(parents=True,exist_ok=False)
old=zipfile.ZipFile(a.archive).read(ID0+'-near.glb');assert sha(old)==SH0
src=a.out/(ID0+'-near-original.glb');src.write_bytes(old)
R={'scope':'only source-derived static paired geometry visual reference, not actual assembly/attachment/load/install/admission/fulfillment','physicalAssemblyHOLD':True,'priorEditableV010HOLD':True,'newEditableAssetBlend':False,'sourceBodySha256':SH0,'sourceLinkSha256':SH1,'proxyLinkActualWidthMm':899.8,'nominalLinkIncrementMm':900,'pairNominalXShiftMm':900,'proxyGapMm':.2,'sourceAuditSHA256':sha((a.linked/'linked-raw-audit.json').read_bytes()),'normalRegistry':False,'receipt':[],'status':'RUNNING'}
def persist(): (a.out/'visual-receipt.json').write_text(json.dumps(R,indent=2)+'\n')
def import_root(path,id,shift):
 before=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=str(path.resolve()));objs=set(bpy.data.objects)-before
 roots=[o for o in objs if o.get('assetId')==id];assert len(roots)==1
 root=roots[0];assert not root.parent and root.get('lod')=='near'
 root.location.x+=shift;bpy.context.view_layer.update()
 meshes=[o for o in objs if o.type=='MESH'];assert len(meshes)==3
 assert len([m for m in meshes if m.parent==root])==3
 return root,meshes
def measure(meshes):
 pts=[];t=0
 for o in meshes:
  m=o.data;m.calc_loop_triangles();t+=len(m.loop_triangles);pts.extend(o.matrix_world@v.co for v in m.vertices)
 return [[min(p[i]for p in pts)for i in range(3)],[max(p[i]for p in pts)for i in range(3)]],t
def near(a,b,t=1e-6):return abs(a-b)<=t
def box_eq(a,b):return all(near(x,y)for u,v in zip(a,b)for x,y in zip(u,v))
try:
 bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene
 parent,pm=import_root(src,ID0,0);link,lm=import_root(q,ID1,.9)
 assert parent.get('revision')=='0.1.0' and link.get('revision')=='0.1.1' and link.get('standaloneAllowed') is False and link.get('placementMode')=='linked-component-reference' and link.get('sourceRawSHA256')==SH0
 be,bt=measure(pm);le,lt=measure(lm)
 assert bt==1376 and lt==1284 and box_eq(be,[[-.463,-.438,0],[.463,.438,1.2]]) and box_eq(le,[[.4632,-.438,0],[1.363,.438,1.2]])
 gap=le[0][0]-be[1][0];assert near(gap,.0002)
 pair,t=measure(pm+lm);assert box_eq(pair,[[-.463,-.438,0],[1.363,.438,1.2]])and t==2660
 R['geometry']={'bodyTriangles':bt,'linkTriangles':lt,'pairTriangles':t,'sixSourceMeshes':True,'bodyBounds':be,'linkBounds':le,'pairBounds':pair,'strictPositiveXGapMm':gap*1000,'disjointXProof':True,'positiveIntercomponentOverlap':0}
 # Actual loaded scene ray evidence at front. No new geometry, no engineering proof.
 dg=bpy.context.evaluated_depsgraph_get()
 rays=[]
 def ray(x,z,role,owner):
  hit,loc,n,i,obj,m=sc.ray_cast(dg,Vector((x,-4,z)),Vector((0,1,0)),distance=8)
  if role=='hole': assert not hit,('open ray',x,z,obj.name if hit else None)
  else:
   assert hit and obj.parent==owner and role in obj.name,('actual loaded ray',x,z,obj.name if hit else None)
  rays.append({'x':x,'z':z,'role':role,'owner':owner.get('assetId') if owner else None,'hit':bool(hit),'object':obj.name if hit else None,'worldHit':list(loc)if hit else None})
 for x,owner in [(-.45,parent),(.45,parent),(1.35,link)]:
  for z in [.4,.7,1.0]:ray(x,z,'Black powder-coated',owner)
 for d,owner in [(0,parent),(.9,link)]:
  for x in [-.4,-.2,.2,.4]:
   for z in [.2,.6,1.0]:ray(x+d,z,'hole',None)
  for x in [-.425,-.225,.175,.375]:
   for z in [.2,.6,1.0]:ray(x+d,z,'Black open net',owner)
 R['actualLoadedRays']=rays;persist()
 sc.render.engine='CYCLES';sc.cycles.samples=32;sc.cycles.use_denoising=False;sc.cycles.device='CPU';sc.cycles.seed=42
 sc.cycles.use_animated_seed=False;sc.render.threads_mode='FIXED';sc.render.threads=1
 sc.view_settings.view_transform='AgX';sc.view_settings.exposure=-.6;sc.render.resolution_x=1000;sc.render.resolution_y=800;sc.render.resolution_percentage=100;sc.render.image_settings.file_format='PNG';sc.render.image_settings.color_mode='RGBA';sc.render.image_settings.color_depth='8';sc.render.use_stamp=False
 sc.world=bpy.data.worlds.new('Studio');sc.world.use_nodes=True;sc.world.node_tree.nodes.get('Background').inputs[0].default_value=(.46,.48,.52,1);sc.world.node_tree.nodes.get('Background').inputs[1].default_value=.28
 def aim(o,t):o.rotation_euler=(Vector(t)-o.location).to_track_quat('-Z','Y').to_euler()
 target=(.45,0,.6)
 lights=[((2.65,-3,3),120,2.4),((-1.95,-2.2,1.6),70,2),((1.65,2.5,2.4),90,2.4)]
 for pos,power,size in lights:
  bpy.ops.object.light_add(type='AREA',location=pos);o=bpy.context.object;o.data.energy=power;o.data.size=size;aim(o,target)
 for name,loc,scale in [('front',(.45,-4.5,.6),2.5),('oblique',(2.95,-3.7,1.7),2.75)]:
  bpy.ops.object.camera_add(location=loc);cam=bpy.context.object;aim(cam,target);cam.data.type='ORTHO';cam.data.ortho_scale=scale;sc.camera=cam;bpy.context.view_layer.update()
  projections=[]
  for rayrow in rays:
   point=Vector(rayrow['worldHit']) if rayrow['hit']else Vector((rayrow['x'],0,rayrow['z']))
   ndc=world_to_camera_view(sc,cam,point);px=[float(ndc.x*1000),float((1-ndc.y)*800)];assert 5<px[0]<995 and 5<px[1]<795
   projections.append({'role':rayrow['role'],'owner':rayrow['owner'],'pixelXY':px})
  srcproof={'name':name,'camera':{'position':loc,'target':target,'orthoScale':scale},'lights':lights,'samples':32,'seed':42,'denoise':False,'threads':1,'resolution':[1000,800],'sourceProjections':projections}
  sc.render.filepath=str((a.out/(name+'.png')).resolve());bpy.ops.render.render(write_still=True)
  assert sha(src.read_bytes())==SH0 and sha(q.read_bytes())==SH1 and sha((a.linked/'linked-raw-audit.json').read_bytes())==R['sourceAuditSHA256']
  srcproof['imageSHA256']=sha((a.out/(name+'.png')).read_bytes());R['receipt'].append(srcproof);persist()
 R['status']='STATIC_RENDER_COMPLETE_PENDING_LOCAL_VISUAL_REVIEW';persist()
except Exception as e:R['status']='HOLD';R['error']=repr(e);persist();raise
