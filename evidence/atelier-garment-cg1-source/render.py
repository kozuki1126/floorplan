"""Root-only private actual same-camera A0/B/A1 wrapper of accepted exact ATELIER B. No native mutation."""
import pathlib,hashlib
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest()
p=P('/tmp/render-atelier-industry-1255-B.py');b=p.read_bytes();assert H(b)=='29e077b8bfcc93a4fc36a91cbb2afd24fc2238af80ac07aaf14460349e354fd2'
s=b.decode();a=s.index('  for sh in proof:\n   cam.location=');z=s.index("  need(H(a.glb.read_bytes())==GS",a)
replacement=r'''
  import numpy as np
  dd=P('/tmp/atelier-garment-cg1-source')
  spec=json.loads(read(dd/'mesh-data.json','229127714805e42f100a915631cb024a20533b56ad9869336e4a5d903d11ba98'))
  audit=json.loads(read(dd/'mesh-audit.json','886841d06cdff9a083db6ed236bbdf249515c8dde8c25d0a0c26edcc6538fbb1'))
  prop=json.loads(read(dd/'actual.json','92d39fb5af4f77e7cc7b0a8969044c04e5dc7b391bc3a43597612e75718e2152'))
  need(audit['terminal']=='PASS_ATELIER_GARMENT_RECIPE_GEOMETRY_CAMERA_ONLY'and all(audit['gates'].values())and spec['propCount']==4 and spec['meshCount']==16 and spec['triangleCount']==3760,'exact prereg static recipe gate')
  old=P('/tmp/atelier-industry-1255-B-stills/interior-side-and-sales.png');read(old,'181edba0025163ff67ab8b76ed0f11c0f8d56af112ca82af72638d55b36ebe3d')
  qp=P('/tmp/industry-native-quality-v1/quality.py');read(qp,'c677d9acc8eea35b95dfc33b1d19170c472c59fa9ad493929a9e9047c9127bda');ss=importlib.util.spec_from_file_location('fixed_png',qp);dec=importlib.util.module_from_spec(ss);ss.loader.exec_module(dec)
  oldRGB='ee3d991f473e1a9bae29710079d86767368193106f90d029e16d528c8c610b53';need(H(dec.png(old))==oldRGB,'historical source image decoded bytes')
  sh=next(x for x in proof if x['id']=='interior-side-and-sales');cam.location=sh['cameraWorldM'];cam.rotation_mode='QUATERNION';cam.rotation_quaternion=sh['quaternion'];cd.lens=sh['lens'];bpy.context.view_layer.update()
  def sig():return (tuple(map(tuple,cam.matrix_world)),cd.lens,cd.sensor_width,cd.sensor_height,cd.clip_start,scene.cycles.samples,scene.cycles.seed,scene.render.resolution_x,scene.render.resolution_y,scene.render.threads,scene.cycles.use_denoising,scene.cycles.use_adaptive_sampling,scene.view_settings.view_transform,scene.view_settings.exposure,scene.view_settings.gamma,tuple(bg.inputs[0].default_value),bg.inputs[1].default_value,tuple((o.name,tuple(o.location),tuple(o.rotation_euler),o.data.energy,o.data.size,tuple(o.data.color))for o in scene.objects if o.type=='LIGHT'))
  signature=sig()
  def guard(n):need(base.digest(native)==fp and sig()==signature and len([o for o in scene.objects if o.type=='MESH'])==len(meshes)+n,'native source camera lighting/profile exact')
  def linear(c):return c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4
  def add():
   col=bpy.data.collections.new('CG_ONLY_ATELIER_FICTIONAL_GARMENTS_NOT_STOCK');scene.collection.children.link(col);oo=[];mm=[]
   for o in spec['objects']:
    me=bpy.data.meshes.new(o['name']);me.from_pydata(o['verticesM'],[],o['triangles']);me.update();me.calc_loop_triangles();need(len(me.loop_triangles)==len(o['triangles']),'exact authored triangles')
    xyz=np.array([vec(v.co)for v in me.vertices]);need(np.max(abs(xyz-np.array(o['verticesM'])))<5e-7,'Float32 source-world recipe geometry')
    ob=bpy.data.objects.new(me.name,me);col.objects.link(ob);ob['cgOnly']=True;ob['visualHostFixtureId']='fx-atelier-left2';mat=bpy.data.materials.new(o['name']+'_mat');mat.use_nodes=True;bs=mat.node_tree.nodes.get('Principled BSDF');ms=o['material'];c=ms['baseColorSrgb'];bs.inputs['Base Color'].default_value=tuple(linear(int(c[i:i+2],16)/255)for i in (1,3,5))+(1,);bs.inputs['Roughness'].default_value=ms['roughness'];bs.inputs['Metallic'].default_value=ms['metallic'];me.materials.append(mat);oo.append(ob);mm.append(mat)
   bpy.context.view_layer.update();need(sum(len(o.data.loop_triangles)for o in oo)==3760,'exact 3760 new triangles')
   return col,oo,mm
  def remove(col,oo,mm):
   for o in oo:
    me=o.data;bpy.data.objects.remove(o,do_unlink=True);need(me.users==0,'private object removal');bpy.data.meshes.remove(me)
   bpy.data.collections.remove(col)
   for ma in mm:need(ma.users==0,'private material removal');bpy.data.materials.remove(ma)
   bpy.context.view_layer.update()
  # Original actual source support bar ray requalification before any new render.
  for q in prop['candidateProps']:
   x,y,_=q['positionWorldM']
   for e,dd0,w in zip(([x,y,5.39],[x,y,5.30],[x,y-.065,5.345],[x,y+.065,5.345]),((0,0,-1),(0,0,1),(0,1,0),(0,-1,0)),q['barFourWitnesses']):
    h=hit(tree,Vector(e),Vector(dd0));need(h and h['owner']=='fx-atelier-left2'and np.linalg.norm(np.array(h['pointM'])-np.array(w['pointM']))<=EPS,'16 actual source bar owner witnesses')
  ids=[x['presentationId']for x in prop['candidateProps']]
  def mask(oo):
   t0=build(meshes+oo);m=np.zeros((360,640),dtype=np.uint8);v=cd.view_frame(scene=scene);xs=[p.x/-p.z for p in v];ys=[p.y/-p.z for p in v];left,right=min(xs),max(xs);bottom,top=min(ys),max(ys);mat=cam.matrix_world.to_3x3();e=cam.matrix_world.translation
   for y in range(360):
    for x in range(640):
     dr=mat@Vector((left+(x+.5)*(right-left)/640,top-(y+.5)*(top-bottom)/360,-1));h=hit(t0,e,dr)
     if h:
      for k,id0 in enumerate(ids):
       if h['owner'].startswith(id0+'_'):m[y,x]=k+1;break
   return m
  # A0 actual historical pixels exact before any candidate object creation.
  guard(0);dst=a.out/'A0.png';scene.render.filepath=str(dst);t0=time.monotonic();bpy.ops.render.render(write_still=True);guard(0);dr=H(dec.png(dst));r['frames'].append({'id':'A0','file':dst.name,'sha256':H(dst.read_bytes()),'decodedRGBSHA':dr,'secondsObserved':time.monotonic()-t0});rec(a.out/'receipt.json',r);need(dr==oldRGB,'A0 historical decoded exact')
  co,oo,mm=add();guard(16);m=mask(oo);counts=[int((m==k).sum())for k in range(1,5)];np.save(a.out/'candidate-owner-mask.npy',m,allow_pickle=False);r['garmentScope']={'sourceMeshExact':True,'newMeshCount':16,'newPropCount':4,'newTriangles':3760,'oldBarActualWitnesses':16,'maskSHA':H((a.out/'candidate-owner-mask.npy').read_bytes()),'firstHitCounts':counts,'nativeMutation':False,'priceChanged':False,'stockChanged':False,'physicalSupportAdmission':False,'wholeQualityAdmission':False};rec(a.out/'receipt.json',r);need(sum(counts)>=1500 and min(counts)>=200,'actual rendered camera source mask visibility preflight')
  dst=a.out/'B.png';scene.render.filepath=str(dst);t0=time.monotonic();bpy.ops.render.render(write_still=True);guard(16);r['frames'].append({'id':'B','file':dst.name,'sha256':H(dst.read_bytes()),'decodedRGBSHA':H(dec.png(dst)),'secondsObserved':time.monotonic()-t0});rec(a.out/'receipt.json',r)
  remove(co,oo,mm);guard(0);dst=a.out/'A1.png';scene.render.filepath=str(dst);t0=time.monotonic();bpy.ops.render.render(write_still=True);guard(0);dr=H(dec.png(dst));r['frames'].append({'id':'A1','file':dst.name,'sha256':H(dst.read_bytes()),'decodedRGBSHA':dr,'secondsObserved':time.monotonic()-t0});rec(a.out/'receipt.json',r);need(dr==oldRGB,'A1 historical decoded exact')
'''
s=s[:a]+replacement+s[z:];s=s.replace("PASS_ATELIER_B_DIAGNOSTIC_STILLS_ONLY_UNKNOWN_BOUNDARIES_VISUAL_REVIEW_REQUIRED","PASS_ATELIER_GARMENT_ACTUAL_CAPTURE_ONLY_PENDING_INDEPENDENT_REVIEW")
exec(compile(s,str(p),'exec'),globals(),globals())
