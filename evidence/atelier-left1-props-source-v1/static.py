"""Actual static geometry, 16 target support rays and fixed ownership mask; no render."""
import bpy,json,pathlib,hashlib,importlib.util,sys,math
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
P=pathlib.Path;D=P('/tmp/atelier-left1-props-source-v1');OUT=P('/tmp/atelier-left1-props-static-v1')
def sha(b):return hashlib.sha256(b).hexdigest()
def read(p,h):
 b=P(p).read_bytes();assert sha(b)==h,p;return b
def module(p,h,name):
 read(p,h);s=importlib.util.spec_from_file_location(name,p);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
def need(x,msg):
 if not x:raise ValueError(msg)
def write(p,r):p.write_text(json.dumps(r,indent=2,ensure_ascii=False,allow_nan=False)+'\n')
def main():
 need(sys.argv[sys.argv.index('--')+1:]==['--root-approved-static-only'],'explicit static flag')
 need(not OUT.exists(),'fresh output');OUT.mkdir()
 r={'terminal':'HOLD_LEFT1_STATIC','rendererAdmission':False,'nativeMutation':False,'stockContribution':0,'priceContribution':0,'physicalSupportVerified':False,'wholeVisualAdmission':False};write(OUT/'receipt.json',r)
 try:
  g=P('/tmp/atelier-xfx6-native-1317-v1-b-raw/offline-diagnostic.glb');read(g,'0da8929e82eaef8971205caad746eea4c17113836ab229694f3e69e6c78c85b0')
  source=module('/tmp/atelier-facility-raw-source/render-facility-same-camera.py','e38eb3ef1671f99ad831c02909175aa466bf89479a28a3c90c196756d658f76b','source')
  base=module('/tmp/W5-camera-static-lineage/static-bvh-probe.py','bb4bc13b0c6a9a15b17af6deff921c43b092b49e64e9fce793c17c4097966704','base')
  h=json.loads(read('/tmp/atelier-facility-xfx6-cg-actual-v1/receipt.json','10e712d1b445efd892b41cb8905993576548d3b7e9251b0cc908058f640cff3a'));hp=h['preflight']
  spec=json.loads(read('/tmp/atelier-garment-cg1-source/mesh-data.json','229127714805e42f100a915631cb024a20533b56ad9869336e4a5d903d11ba98'))
  props=json.loads(read('/tmp/atelier-garment-cg1-source/actual.json','92d39fb5af4f77e7cc7b0a8969044c04e5dc7b391bc3a43597612e75718e2152'))
  need(bpy.app.version_string=='4.3.2','Blender source version');bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(g));bpy.context.view_layer.update();scene=bpy.context.scene;native=list(scene.objects);meshes=[o for o in native if o.type=='MESH'];fp=base.digest(native);need(fp==hp['nativeFingerprint'],'exact native fingerprint')
  nt=source.build(meshes);need(nt[3]==55976 and len(nt[4])==19,'exact raw triangles/owners')
  delta=Vector((0,2.15,0));rays=[]
  for p in props['candidateProps']:
   x,y,z=p['positionWorldM'];need(z==5.345,'original source bar Z')
   for e,d,w in zip(([x,y,5.39],[x,y,5.30],[x,y-.065,5.345],[x,y+.065,5.345]),((0,0,-1),(0,0,1),(0,1,0),(0,-1,0)),p['barFourWitnesses']):
    res=source.hit(nt,Vector(e)+delta,Vector(d));expected=Vector(w['pointM'])+delta
    need(res and res['owner']=='fx-atelier-left1' and (Vector(res['pointM'])-expected).length<=2e-5,'exact translated left1 bar support ray')
    rays.append({'candidate':p['presentationId'],'rayOriginM':list(Vector(e)+delta),'direction':list(d),'expectedPointM':list(expected),'actual':res})
  need(len(rays)==16,'16 fresh target bar rays')
  def linear(c):return c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4
  def create(q,new):
   name=q['name'].replace('ATELIER_GARMENT_','ATELIER_LEFT1_GARMENT_') if new else q['name'];vs=np.asarray(q['verticesM'])+(np.asarray(delta)if new else 0)
   me=bpy.data.meshes.new(name);me.from_pydata(vs.tolist(),[],q['triangles']);me.update();me.calc_loop_triangles();need(len(me.loop_triangles)==len(q['triangles'])and np.max(abs(np.array([tuple(v.co)for v in me.vertices])-vs))<5e-7,'exact translated geometry')
   ob=bpy.data.objects.new(me.name,me);scene.collection.objects.link(ob);ob['cgOnly']=True;ob['visualHostFixtureId']='fx-atelier-left1'if new else'fx-atelier-left2';mat=bpy.data.materials.new(name+'_mat');mat.use_nodes=True;bs=mat.node_tree.nodes.get('Principled BSDF');ms=q['material'];c=ms['baseColorSrgb'];bs.inputs['Base Color'].default_value=tuple(linear(int(c[i:i+2],16)/255)for i in(1,3,5))+(1,);bs.inputs['Roughness'].default_value=ms['roughness'];bs.inputs['Metallic'].default_value=ms['metallic'];me.materials.append(mat);return ob
  old=[create(q,False)for q in spec['objects']];bpy.context.view_layer.update();baseline=native+old;basefp=base.digest(baseline);need(basefp==hp['allGeoFingerprint'],'exact existing garment geometry/material')
  bt=source.build(meshes+old);need(bt[3]==59736,'exact baseline triangles')
  added=[create(q,True)for q in spec['objects']];bpy.context.view_layer.update();at=source.build(meshes+old+added);need(at[3]==63496 and len(added)==16,'exact 3760 added triangles')
  def bv(o):return BVHTree.FromPolygons([o.matrix_world@v.co for v in o.data.vertices],[tuple(t.vertices)for t in o.data.loop_triangles],all_triangles=True)
  overlap=[];trees=[bv(o)for o in added]
  for o,t in zip(added,trees):
   pairs=t.overlap(bt[0]);unexpected=[(i,j,bt[1][j])for i,j in pairs if not(o.name.endswith('_hook')and bt[1][j]=='fx-atelier-left1')]
   need(not unexpected,'new mesh intersects non-support baseline geometry '+o.name)
   # Hook contact only within 22mm of bar center and target owner. Not physical load proof.
   if pairs:
    need(o.name.endswith('_hook'),'only hook-host intersection')
    for i,j in pairs:
     tri=o.data.loop_triangles[i];zs=[float((o.matrix_world@o.data.vertices[k].co).z)for k in tri.vertices];ys=[float((o.matrix_world@o.data.vertices[k].co).y)for k in tri.vertices];need(max(abs(z-5.345)for z in zs)<.022 and max(abs(y-1.415)for y in ys)<.022,'hook support intersection localized')
   overlap.append({'mesh':o.name,'overlapPairs':len(pairs),'allowedHostContactOnly':not unexpected})
  for i,(o,t)in enumerate(zip(added,trees)):
   for j in range(i):
    # Within one assembled garment, joins are intentional. Cross-garment intersections prohibited.
    if o.name.rsplit('_',1)[0].split('_GARMENT_')[-1].split('_')[0]==added[j].name.rsplit('_',1)[0].split('_GARMENT_')[-1].split('_')[0]:continue
    need(not t.overlap(trees[j]),'cross-garment intersection')
  cd=bpy.data.cameras.new('Fixed static camera');cam=bpy.data.objects.new(cd.name,cd);scene.collection.objects.link(cam);scene.camera=cam;cd.type='PERSP';cd.sensor_fit='HORIZONTAL';cd.sensor_width=36;cd.sensor_height=20.25;cd.clip_start=.05;cd.clip_end=1000;cd.lens=24
  sh=hp['camera'];cam.location=sh['cameraWorldM'];cam.rotation_mode='QUATERNION';cam.rotation_quaternion=sh['quaternion'];scene.render.resolution_x=640;scene.render.resolution_y=360;scene.render.resolution_percentage=100;bpy.context.view_layer.update();need(tuple(cam.rotation_quaternion)==tuple(sh['quaternion']),'exact source camera')
  # Pixel source owner and each new garment ownership from static BVH nearest hit, not image color.
  def roles(t):
   m=np.zeros((360,640),np.uint8);fr=cd.view_frame(scene=scene);xs=[p.x/-p.z for p in fr];ys=[p.y/-p.z for p in fr];l,rt=min(xs),max(xs);btm,top=min(ys),max(ys);mat=cam.matrix_world.to_3x3();e=cam.matrix_world.translation
   for y in range(360):
    for x in range(640):
     dr=mat@Vector((l+(x+.5)*(rt-l)/640,top-(y+.5)*(top-btm)/360,-1));p,n,i,d=t[0].ray_cast(e,dr.normalized(),100)
     if p is None:continue
     o=t[1][i]
     if o.startswith('CG_ONLY_ATELIER_LEFT1_GARMENT_'):
      k=int(o.split('_GARMENT_')[1].split('_')[0]);m[y,x]=(10+k if o.endswith('_cloth')else 20+k)
     else:m[y,x]=1 if o=='Shell_Floor'else 2 if o.startswith('wall-atelier-')else 3 if o.startswith('CG_ONLY_ATELIER_GARMENT_')and o.endswith('_cloth')else 4
   return m
  a=roles(bt);b=roles(at);hist=P('/tmp/atelier-facility-xfx6-cg-actual-v1/owner-mask.npz');read(hist,'eb480dca8b23b38371fbb0812b0321dc39f1bd7dd325dde277e6611f9c266d38');hm=np.load(hist,allow_pickle=False);need(np.array_equal(a,hm['owner']),'historical baseline owner exact')
  new=b>=10;need(np.array_equal(a[~new],b[~new]),'non-new ray owner unchanged')
  occ=[]
  for k in range(1,5):
   y,x=np.where(b==10+k);need(len(x)>=80,'each cloth >=80 visible source pixels');occ.append({'prop':k,'clothPixels':len(x),'bboxXYXY':[int(x.min()),int(y.min()),int(x.max())+1,int(y.max())+1]})
  need(int(np.sum((b>=11)&(b<=14)))>=500,'minimum four visible cloth area')
  need(not np.any(new&(a==3)),'no existing cloth pixels occluded')
  np.savez_compressed(OUT/'owner-masks.npz',baseline=a,candidate=b,new=new)
  need(base.digest(native)==fp and base.digest(baseline)==basefp,'native and baseline fingerprints unchanged')
  r.update({'terminal':'PASS_LEFT1_PRESENTATION_STATIC_SUPPORT_OWNERSHIP_ONLY','baselineFingerprint':basefp,'nativeFingerprint':fp,'candidateFingerprint':base.digest(baseline+added),'triangles':[59736,63496],'sourceSupportRays':rays,'meshOverlap':overlap,'clothOccupancy':occ,'newOwnerPixels':int(new.sum()),'oldClothPixels':int((a==3).sum()),'candidateOldClothPixels':int((b==3).sum()),'maskSha256':sha((OUT/'owner-masks.npz').read_bytes()),'imageRendered':False})
 except Exception as e:
  import traceback;r['failure']=str(e);r['traceback']=traceback.format_exc()
 write(OUT/'receipt.json',r);return 0 if r['terminal'].startswith('PASS')else 2
if __name__=='__main__':raise SystemExit(main())
